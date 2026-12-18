import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildFriendRequestId,
  buildPublicProfilePayload,
  computeWeeklyProfileMetrics,
  deriveFriendCode,
  formatLeaderboardMetricValue,
  getFriendshipRelation,
  getInitials,
  getIsoWeekKey,
  normalizeFriendCodeInput,
  normalizePublicProfile,
  rankLeaderboardProfiles,
  searchPublicProfiles,
} from './friendsLogic';
import type { FriendRequest, MemoryEntry, PublicProfile, UserProfile } from '../types/offscreen';

test('deriveFriendCode produces deterministic UNP-XXXX code without undefined and normalizes input', () => {
  const codeA = deriveFriendCode('user-abc-123');
  const codeB = deriveFriendCode('user-abc-123');
  const codeC = deriveFriendCode('user-xyz-999');

  assert.match(codeA, /^UNP-[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{4}$/);
  assert.equal(codeA, codeB);
  assert.notEqual(codeA, codeC);
  assert.equal(normalizeFriendCodeInput('  unp-4k92 '), 'UNP-4K92');
  assert.equal(normalizeFriendCodeInput('unp4k92'), 'UNP-4K92');
  assert.equal(normalizeFriendCodeInput('4k92'), 'UNP-4K92');

  for (let i = 0; i < 500; i += 1) {
    const code = deriveFriendCode(`firebase-uid-${i}-${i * 7919}`);
    assert.equal(code.length, 8);
    assert.match(code, /^UNP-[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{4}$/);
  }

  const repaired = normalizePublicProfile('uid-broken-test', {
    uid: 'uid-broken-test',
    displayName: 'Test User',
    friendCode: 'UNP-TundefinedAP',
    xp: 100,
  });
  assert.ok(repaired !== null);
  assert.equal(repaired.friendCode, deriveFriendCode('uid-broken-test'));
  assert.equal(repaired.friendCode.length, 8);
});

test('getIsoWeekKey and computeWeeklyProfileMetrics aggregate only current ISO week memories', () => {
  const now = new Date(2026, 11, 17, 10, 0, 0); // Dec 17, 2026 -> 2026-W51
  const currentWeek = getIsoWeekKey(now);
  assert.equal(currentWeek, '2026-W51');

  const memories: MemoryEntry[] = [
    {
      id: 'm1',
      activityTitle: 'Park sketch',
      where: 'Outside',
      vibe: 'Creative',
      durationMinutes: 30,
      mood: 'calm',
      note: 'Warm light.',
      completedAt: new Date(2026, 11, 16, 14, 0, 0).toISOString(),
    },
    {
      id: 'm2',
      activityTitle: 'Old week hike',
      where: 'Outside',
      vibe: 'Active',
      durationMinutes: 60,
      mood: 'energized',
      note: 'Last week.',
      completedAt: new Date(2026, 11, 8, 12, 0, 0).toISOString(),
    },
  ];

  const weekly = computeWeeklyProfileMetrics(memories, 2, now);
  assert.equal(weekly.weekKey, '2026-W51');
  assert.equal(weekly.weeklyMinutes, 30);
  assert.equal(weekly.weeklyQuests, 1);
  assert.equal(weekly.weeklyXp, 80); // 30m = 30 + 50 quest bonus
});

test('buildPublicProfilePayload includes only public fields and excludes email or private notes', () => {
  const now = new Date(2026, 11, 17, 10, 0, 0);
  const user: UserProfile = {
    uid: 'u1',
    displayName: 'Maya Lin',
    email: 'maya@private.example.com',
    photoURL: null,
    isDemo: false,
  };
  const payload = buildPublicProfilePayload({
    user,
    progression: {
      xp: 450,
      level: 3,
      unlockedBadges: { 'first-step': '2026-12-16T10:00:00Z' },
    },
    stats: {
      totalHours: 4.5,
      totalMinutes: 270,
      questsCompleted: 6,
      currentStreak: 3,
    },
    memories: [
      {
        id: 'm1',
        activityTitle: 'Read novel',
        where: 'At Home',
        vibe: 'Cozy Solo',
        durationMinutes: 40,
        mood: 'calm',
        note: 'Private memory note that must never be public',
        completedAt: new Date(2026, 11, 16, 18, 0, 0).toISOString(),
      },
    ],
    updatedAt: 1700000000,
    now,
  });

  const record = payload as unknown as Record<string, unknown>;
  assert.equal('email' in record, false);
  assert.equal('memories' in record, false);
  assert.equal('note' in record, false);
  assert.equal(payload.displayName, 'Maya Lin');
  assert.equal(payload.rankTitle, 'Sidewalk Wanderer');
  assert.equal(payload.weekKey, '2026-W51');
  assert.equal(payload.weeklyMinutes, 40);
  assert.equal(payload.weeklyQuests, 1);
  assert.ok(payload.weeklyXp > 0);
});

test('normalizePublicProfile zeroes stale week values when weekKey differs from current week', () => {
  const stale = normalizePublicProfile(
    'u2',
    {
      uid: 'u2',
      displayName: 'Leo Vance',
      xp: 500,
      weekKey: '2026-W49',
      weeklyXp: 400,
      weeklyMinutes: 180,
      weeklyQuests: 5,
    },
    '2026-W51',
  );
  assert.ok(stale !== null);
  assert.equal(stale.weekKey, '2026-W51');
  assert.equal(stale.weeklyXp, 0);
  assert.equal(stale.weeklyMinutes, 0);
  assert.equal(stale.weeklyQuests, 0);
});

test('searchPublicProfiles matches exact friend code and partial display name while excluding self', () => {
  const profiles: PublicProfile[] = [
    normalizePublicProfile('self', {
      uid: 'self',
      displayName: 'Demo Explorer',
      friendCode: 'UNP-1111',
      xp: 300,
    })!,
    normalizePublicProfile('f1', {
      uid: 'f1',
      displayName: 'Maya Lin',
      friendCode: 'UNP-8R3K',
      xp: 900,
    })!,
    normalizePublicProfile('f2', {
      uid: 'f2',
      displayName: 'Elena Brooks',
      friendCode: 'UNP-9C4T',
      xp: 500,
    })!,
  ];

  const byCode = searchPublicProfiles(profiles, 'unp-9c4t', 'self');
  assert.equal(byCode.length, 1);
  assert.equal(byCode[0].uid, 'f2');

  const byShortCode = searchPublicProfiles(profiles, '8R3K', 'self');
  assert.equal(byShortCode.length, 1);
  assert.equal(byShortCode[0].uid, 'f1');

  const byUnhyphenatedCode = searchPublicProfiles(profiles, 'unp8r3k', 'self');
  assert.equal(byUnhyphenatedCode.length, 1);
  assert.equal(byUnhyphenatedCode[0].uid, 'f1');

  const byName = searchPublicProfiles(profiles, 'maya', 'self');
  assert.equal(byName.length, 1);
  assert.equal(byName[0].uid, 'f1');

  const selfExcluded = searchPublicProfiles(profiles, 'Demo', 'self');
  assert.equal(selfExcluded.length, 0);
});

test('rankLeaderboardProfiles sorts by all metrics and timeframes accurately', () => {
  const week = '2026-W51';
  const p1 = normalizePublicProfile(
    'p1',
    {
      uid: 'p1',
      displayName: 'Alpha',
      xp: 2000,
      totalHours: 20,
      questsCompleted: 25,
      currentStreak: 2,
      weekKey: week,
      weeklyXp: 120,
      weeklyMinutes: 60,
      weeklyQuests: 1,
    },
    week,
  )!;
  const p2 = normalizePublicProfile(
    'p2',
    {
      uid: 'p2',
      displayName: 'Beta',
      xp: 900,
      totalHours: 9,
      questsCompleted: 10,
      currentStreak: 7,
      weekKey: week,
      weeklyXp: 350,
      weeklyMinutes: 150,
      weeklyQuests: 4,
    },
    week,
  )!;

  const allTimeXp = rankLeaderboardProfiles([p1, p2], 'xp', 'all-time', week);
  assert.equal(allTimeXp[0].profile.uid, 'p1');
  assert.equal(allTimeXp[0].formattedValue, '2,000 XP');

  const weeklyHours = rankLeaderboardProfiles([p1, p2], 'hours', 'this-week', week);
  assert.equal(weeklyHours[0].profile.uid, 'p2');
  assert.equal(weeklyHours[0].formattedValue, '2.5h');

  const streakSort = rankLeaderboardProfiles([p1, p2], 'streak', 'all-time', week);
  assert.equal(streakSort[0].profile.uid, 'p2');
  assert.equal(formatLeaderboardMetricValue(1, 'streak'), '1 day');
});

test('getFriendshipRelation resolves friend, incoming_pending, sent_pending, and none accurately', () => {
  const incoming: FriendRequest[] = [
    {
      id: buildFriendRequestId('u-in', 'me'),
      fromUid: 'u-in',
      toUid: 'me',
      status: 'pending',
      createdAt: '2026-12-17T10:00:00Z',
    },
  ];
  const sent: FriendRequest[] = [
    {
      id: buildFriendRequestId('me', 'u-out'),
      fromUid: 'me',
      toUid: 'u-out',
      status: 'pending',
      createdAt: '2026-12-17T10:00:00Z',
    },
  ];

  assert.equal(getFriendshipRelation('me', 'me', ['u-friend'], incoming, sent), 'self');
  assert.equal(getFriendshipRelation('u-friend', 'me', ['u-friend'], incoming, sent), 'friend');
  assert.equal(getFriendshipRelation('u-in', 'me', ['u-friend'], incoming, sent), 'incoming_pending');
  assert.equal(getFriendshipRelation('u-out', 'me', ['u-friend'], incoming, sent), 'sent_pending');
  assert.equal(getFriendshipRelation('u-other', 'me', ['u-friend'], incoming, sent), 'none');
  assert.equal(getInitials('Maya Lin'), 'ML');
});
