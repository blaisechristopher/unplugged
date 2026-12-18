import test from 'node:test';
import assert from 'node:assert/strict';
import type { MemoryEntry, QuestMeetup } from '../types/offscreen.ts';
import {
  computeMeetupElapsedSeconds,
  getGoingParticipantUids,
  normalizeQuestMeetup,
  partitionMeetupsForUser,
  sanitizeInvitedFriendUids,
} from './meetupsLogic.ts';
import { calculateSessionXp, evaluateUnlockedBadges } from './offscreenLogic.ts';

test('sanitizeInvitedFriendUids filters out non-accepted strangers and always includes host', () => {
  const accepted = ['friend-1', 'friend-2'];
  const sanitized = sanitizeInvitedFriendUids(
    ['friend-1', 'stranger-99', 'friend-2'],
    accepted,
    'host-1',
  );
  assert.deepEqual(sanitized, ['host-1', 'friend-1', 'friend-2']);
});

test('computeMeetupElapsedSeconds computes lock-screen resilient delta from startedAt', () => {
  const start = 1_700_000_000_000;
  assert.equal(computeMeetupElapsedSeconds(null, start + 5000), 0);
  assert.equal(computeMeetupElapsedSeconds(start, start + 65_400), 65);
  assert.equal(computeMeetupElapsedSeconds(start + 1000, start), 0);
});

test('partitionMeetupsForUser separates activeSession, incomingInvites, upcomingMeetups, and pastMeetups', () => {
  const meetups: QuestMeetup[] = [
    {
      id: 'm-active',
      hostUid: 'friend-1',
      hostName: 'Maya',
      participantUids: ['friend-1', 'me'],
      rsvps: { 'friend-1': 'going', me: 'going' },
      status: 'active',
      scheduledFor: null,
      isRightNow: true,
      startedAt: 1_700_000_000_000,
      completedAt: null,
      durationGoalMinutes: 30,
      quest: { title: 'Walk', where: 'Outside', vibe: 'Outdoors', durationMinutes: 30 },
      note: 'Park bench',
      createdAt: '2026-12-17T10:00:00Z',
    },
    {
      id: 'm-invite',
      hostUid: 'friend-2',
      hostName: 'Leo',
      participantUids: ['friend-2', 'me'],
      rsvps: { 'friend-2': 'going' },
      status: 'planned',
      scheduledFor: '2026-12-17T18:00:00Z',
      isRightNow: false,
      startedAt: null,
      completedAt: null,
      durationGoalMinutes: 45,
      quest: { title: 'Sketch', where: 'Outside', vibe: 'Creative', durationMinutes: 45 },
      note: 'Creek bench',
      createdAt: '2026-12-17T09:00:00Z',
    },
    {
      id: 'm-past',
      hostUid: 'me',
      hostName: 'Demo',
      participantUids: ['me', 'friend-1'],
      rsvps: { me: 'going', 'friend-1': 'going' },
      status: 'completed',
      scheduledFor: null,
      isRightNow: false,
      startedAt: 1_699_900_000_000,
      completedAt: '2026-12-15T14:00:00Z',
      durationGoalMinutes: 30,
      quest: { title: 'Picnic', where: 'Outside', vibe: 'Social', durationMinutes: 30 },
      note: '',
      createdAt: '2026-12-15T13:00:00Z',
    },
  ];

  const partitioned = partitionMeetupsForUser(meetups, 'me');
  assert.equal(partitioned.activeSession?.id, 'm-active');
  assert.equal(partitioned.incomingInvites.map((m) => m.id).join(','), 'm-invite');
  assert.equal(partitioned.upcomingMeetups.map((m) => m.id).join(','), 'm-active');
  assert.equal(partitioned.pastMeetups.map((m) => m.id).join(','), 'm-past');
  assert.deepEqual(getGoingParticipantUids(meetups[0]), ['friend-1', 'me']);
});

test('normalizeQuestMeetup enforces host going RSVP and normalizes fields', () => {
  const normalized = normalizeQuestMeetup('m-1', {
    hostUid: 'host-1',
    hostName: 'Maya',
    participantUids: ['host-1', 'u-2'],
    rsvps: { 'u-2': 'maybe', 'u-3': 'invalid-value' },
    status: 'active',
    startedAt: 123456,
    quest: { title: 'Card games', where: 'At Home', vibe: 'Social', durationMinutes: 30 },
    note: 'Dining table',
  });
  assert.ok(normalized);
  assert.equal(normalized.rsvps['host-1'], 'going');
  assert.equal(normalized.rsvps['u-2'], 'maybe');
  assert.equal(normalized.rsvps['u-3'], undefined);
  assert.equal(normalized.note, 'Dining table');
});

test('Co-op +25% XP bonus and Squad Goals stamp progress work cleanly', () => {
  const solo = calculateSessionXp(30, 0, false);
  const coop = calculateSessionXp(30, 0, true);
  assert.equal(solo.coopBonusXp, 0);
  assert.equal(solo.totalXp, 80);
  assert.equal(coop.coopBonusXp, 20);
  assert.equal(coop.totalXp, 100);

  const coopMemories: MemoryEntry[] = Array.from({ length: 5 }, (_, i) => ({
    id: `m-${i}`,
    activityTitle: `Outdoor walk ${i}`,
    where: 'Outside',
    vibe: 'Outdoors',
    durationMinutes: 20,
    mood: 'connected',
    note: 'Great time together.',
    completedAt: '2026-12-17T12:00:00Z',
    coopMeetupId: `meetup-${i}`,
    coopFriendUids: ['friend-1'],
    coopFriendNames: ['Maya Lin'],
    coopBonusApplied: true,
  }));

  const { unlockedBadges } = evaluateUnlockedBadges({
    memories: coopMemories,
    bucketList: [],
    customActivities: [],
    existingUnlocked: {},
    nowIso: '2026-12-17T12:30:00Z',
  });
  assert.ok(unlockedBadges['squad-goals'], 'Expected 5 co-op memories to unlock Squad Goals');
});
