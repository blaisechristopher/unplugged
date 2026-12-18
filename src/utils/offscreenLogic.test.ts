import test from 'node:test';
import assert from 'node:assert/strict';
import { BUILT_IN_ACTIVITIES, FIELD_RANKS, FIELD_STAMPS } from '../data/activities';
import { QUESTS_BATCH_1 } from '../data/questsBatch1';
import {
  calculateSessionXp,
  calculateStreakDays,
  computeOfflineStats,
  deriveInitialProgression,
  evaluateUnlockedBadges,
  filterActivities,
  formatClockSeconds,
  formatDurationLabel,
  getDailyQuest,
  getLocalDateKey,
  getQuestEffortMeta,
  getRankProgress,
  isDailyQuestCompleted,
  isZeroGearQuest,
  pickRandomQuest,
  pickStopScrollingQuest,
  setDailyQuestCompleted,
  validateBucketItemInput,
  validateCustomIdeaInput,
  validateMemoryNote,
} from './offscreenLogic';
import type { MemoryEntry, VibeCategory, WhereLocation } from '../types/offscreen';

test('BUILT_IN_ACTIVITIES has 500 unique activities (including 250 in QUESTS_BATCH_1) with no car references and balanced Where x Vibe combos', () => {
  assert.equal(QUESTS_BATCH_1.length, 250, `Expected 250 in QUESTS_BATCH_1, got ${QUESTS_BATCH_1.length}`);
  assert.equal(BUILT_IN_ACTIVITIES.length, 500, `Expected 500 total, got ${BUILT_IN_ACTIVITIES.length}`);

  QUESTS_BATCH_1.forEach((q, idx) => {
    const expectedId = `b1-${String(idx + 1).padStart(3, '0')}`;
    assert.equal(q.id, expectedId);
    assert.equal(q.where, 'At Home');
    assert.ok(q.vibe === 'Creative' || q.vibe === 'Cozy Solo', `Unexpected vibe ${q.vibe} on ${q.id}`);
    assert.ok(q.durationMinutes >= 5 && q.durationMinutes <= 120);
  });

  const ids = new Set(BUILT_IN_ACTIVITIES.map((a) => a.id));
  assert.equal(ids.size, BUILT_IN_ACTIVITIES.length);

  const titles = new Set(BUILT_IN_ACTIVITIES.map((a) => a.title.toLowerCase()));
  assert.equal(titles.size, BUILT_IN_ACTIVITIES.length);

  const carPattern = /\b(car|cars|drive|driving|driver|traffic)\b/i;
  for (const a of BUILT_IN_ACTIVITIES) {
    assert.equal(carPattern.test(a.title), false, `Found car reference in "${a.title}"`);
  }

  const wheres: WhereLocation[] = ['At Home', 'Outside', 'With Friends'];
  const vibes: VibeCategory[] = ['Creative', 'Outdoors', 'Social', 'Cozy Solo', 'Active'];

  for (const w of wheres) {
    for (const v of vibes) {
      const count = filterActivities(BUILT_IN_ACTIVITIES, w, v).length;
      assert.ok(count >= 15, `Expected >= 15 activities for ${w} / ${v}, got ${count}`);
    }
  }
});

test('pickRandomQuest avoids repeating the active quest when alternatives exist', () => {
  const subset = filterActivities(BUILT_IN_ACTIVITIES, 'At Home', 'Creative');
  const first = subset[0];
  const next = pickRandomQuest(BUILT_IN_ACTIVITIES, 'At Home', 'Creative', first.id, () => 0);
  assert.ok(next !== null);
  assert.notEqual(next.id, first.id);
});

test('calculateStreakDays counts consecutive days including today or yesterday', () => {
  const refNow = new Date(2026, 11, 16, 14, 0, 0);
  const consecutive: Pick<MemoryEntry, 'completedAt'>[] = [
    { completedAt: new Date(2026, 11, 16, 10, 0, 0).toISOString() },
    { completedAt: new Date(2026, 11, 15, 18, 0, 0).toISOString() },
    { completedAt: new Date(2026, 11, 15, 9, 0, 0).toISOString() },
    { completedAt: new Date(2026, 11, 14, 12, 0, 0).toISOString() },
  ];
  assert.equal(calculateStreakDays(consecutive, refNow), 3);

  const broken: Pick<MemoryEntry, 'completedAt'>[] = [
    { completedAt: new Date(2026, 11, 13, 18, 0, 0).toISOString() },
  ];
  assert.equal(calculateStreakDays(broken, refNow), 0);
});

test('calculateSessionXp computes time XP, 50 XP bonus, and 1.25x streak multiplier', () => {
  const base20 = calculateSessionXp(20, 1);
  assert.equal(base20.timeXp, 20);
  assert.equal(base20.questBonusXp, 50);
  assert.equal(base20.streakBonusXp, 0);
  assert.equal(base20.totalXp, 70);

  const base45 = calculateSessionXp(45, 2);
  assert.equal(base45.timeXp, 50);
  assert.equal(base45.totalXp, 100);

  const streak20 = calculateSessionXp(20, 3);
  assert.equal(streak20.streakMultiplier, 1.25);
  assert.equal(streak20.totalXp, 88); // Math.round(70 * 1.25)
});

test('getQuestEffortMeta classifies Very Quick, Quick, Standard, and Deep Dive', () => {
  assert.deepEqual(getQuestEffortMeta(5), {
    tierLabel: 'Very Quick',
    durationLabel: '5m',
    xpReward: 60,
  });
  assert.deepEqual(getQuestEffortMeta(20), {
    tierLabel: 'Quick',
    durationLabel: '20m',
    xpReward: 70,
  });
  assert.deepEqual(getQuestEffortMeta(45), {
    tierLabel: 'Standard',
    durationLabel: '45m',
    xpReward: 100,
  });
  assert.deepEqual(getQuestEffortMeta(60), {
    tierLabel: 'Deep Dive',
    durationLabel: '1h',
    xpReward: 110,
  });
});

test('filterActivities filters cleanly across all time buckets', () => {
  const veryQuick = filterActivities(BUILT_IN_ACTIVITIES, 'Anywhere', 'All', 'very-quick');
  const quick = filterActivities(BUILT_IN_ACTIVITIES, 'Anywhere', 'All', 'quick');
  const standard = filterActivities(BUILT_IN_ACTIVITIES, 'Anywhere', 'All', 'standard');
  const deepDive = filterActivities(BUILT_IN_ACTIVITIES, 'Anywhere', 'All', 'deep-dive');

  assert.ok(veryQuick.length >= 15);
  assert.ok(veryQuick.every((a) => a.durationMinutes <= 10));
  assert.ok(quick.every((a) => a.durationMinutes > 10 && a.durationMinutes <= 25));
  assert.ok(standard.every((a) => a.durationMinutes > 25 && a.durationMinutes < 60));
  assert.ok(deepDive.every((a) => a.durationMinutes >= 60));
  assert.equal(
    veryQuick.length + quick.length + standard.length + deepDive.length,
    BUILT_IN_ACTIVITIES.length,
  );
});

test('FIELD_RANKS has 8 ranks and getRankProgress resolves transitions accurately', () => {
  assert.equal(FIELD_RANKS.length, 8);
  assert.equal(getRankProgress(0).currentRank.title, 'Pocket-Check Beginner');
  assert.equal(getRankProgress(149).currentRank.level, 1);
  assert.equal(getRankProgress(150).currentRank.title, 'Porch Sitter');
  assert.equal(getRankProgress(400).currentRank.title, 'Sidewalk Wanderer');
  assert.equal(getRankProgress(4500).currentRank.title, 'IRL Legend');
  assert.equal(getRankProgress(4500).nextRank, null);
});

test('FIELD_STAMPS has 12 stamps and evaluateUnlockedBadges unlocks correctly', () => {
  assert.equal(FIELD_STAMPS.length, 12);
  const now = new Date(2026, 11, 16, 15, 0, 0);
  const memories: MemoryEntry[] = [
    {
      id: 'm1',
      activityTitle: 'My custom craft',
      where: 'At Home',
      vibe: 'Creative',
      durationMinutes: 65,
      mood: 'proud',
      note: 'Great afternoon.',
      completedAt: new Date(2026, 11, 16, 12, 0, 0).toISOString(),
      isCustomQuest: true,
    },
    {
      id: 'm2',
      activityTitle: 'Walk outside',
      where: 'Outside',
      vibe: 'Outdoors',
      durationMinutes: 30,
      mood: 'calm',
      note: 'Nice breeze.',
      completedAt: new Date(2026, 11, 15, 12, 0, 0).toISOString(),
    },
    {
      id: 'm3',
      activityTitle: 'Read',
      where: 'At Home',
      vibe: 'Cozy Solo',
      durationMinutes: 45,
      mood: 'calm',
      note: 'Cozy.',
      completedAt: new Date(2026, 11, 14, 12, 0, 0).toISOString(),
    },
  ];
  const bucketList = [
    { id: 'b1', title: '1', category: 'Hangout' as const, completed: true, createdAt: now.toISOString() },
    { id: 'b2', title: '2', category: 'Hangout' as const, completed: true, createdAt: now.toISOString() },
    { id: 'b3', title: '3', category: 'Hangout' as const, completed: true, createdAt: now.toISOString() },
  ];

  const { unlockedBadges, newlyUnlockedIds } = evaluateUnlockedBadges({
    memories,
    bucketList,
    customActivities: [],
    existingUnlocked: {},
    nowIso: now.toISOString(),
  });

  assert.ok(unlockedBadges['first-step']);
  assert.ok(unlockedBadges.hourglass);
  assert.ok(unlockedBadges['hat-trick']);
  assert.ok(unlockedBadges['quest-crafter']);
  assert.ok(unlockedBadges['bucket-lister']);
  assert.equal(newlyUnlockedIds.length, 5);

  const initProg = deriveInitialProgression(memories, bucketList, [], now);
  assert.ok(initProg.xp > 0);
  assert.ok(initProg.level >= 2);
});

test('computeOfflineStats, formatting, and validation work accurately', () => {
  assert.equal(formatClockSeconds(3665), '1:01:05');
  assert.equal(formatDurationLabel(75), '1h 15m');
  assert.ok(validateCustomIdeaInput({ title: 'hi', durationMinutes: 20, where: 'At Home', vibe: 'Creative' }) !== null);
  assert.ok(validateMemoryNote('no') !== null);
  assert.ok(validateBucketItemInput('ab', 'Skill to Learn') !== null);
  const stats = computeOfflineStats([]);
  assert.equal(stats.questsCompleted, 0);
});

test('isZeroGearQuest correctly identifies zero-gear vs gear-needed activities', () => {
  // Gear needed:
  assert.equal(isZeroGearQuest({ title: 'Draw a portrait with a black pen on scrap paper' }), false);
  assert.equal(isZeroGearQuest({ title: 'Stack 5 coins as fast as you can' }), false);
  assert.equal(isZeroGearQuest({ title: 'Fold a paper airplane and test its glide' }), false);
  assert.equal(isZeroGearQuest({ title: 'Cut a cardboard bookmark with scissors' }), false);
  assert.equal(isZeroGearQuest({ title: 'Make toast with honey and sliced banana' }), false);
  assert.equal(isZeroGearQuest({ title: 'Balance a book on your head while walking' }), false);
  assert.equal(isZeroGearQuest({ title: 'Tie a knot with string' }), false);
  assert.equal(isZeroGearQuest({ title: 'Fill a cup with cold water' }), false);

  // Zero gear needed:
  assert.equal(isZeroGearQuest({ title: 'Balance on your left foot for 60 seconds with your eyes closed' }), true);
  assert.equal(isZeroGearQuest({ title: 'Step outside and identify 3 distinct bird calls' }), true);
  assert.equal(isZeroGearQuest({ title: 'Do 15 bodyweight squats and stretch your shoulders' }), true);
  assert.equal(isZeroGearQuest({ title: 'Stare out the window at the distant horizon for 3 minutes' }), true);
  assert.equal(isZeroGearQuest({ title: 'Hum your favorite song chorus backward' }), true);

  // Verify built-in activities has a healthy set of zero-gear options
  const zeroGearActivities = BUILT_IN_ACTIVITIES.filter((a) => isZeroGearQuest(a));
  assert.ok(zeroGearActivities.length >= 60, `Expected at least 60 zero gear activities, found ${zeroGearActivities.length}`);
});

test('getDailyQuest returns deterministic quest for any given date across array orders', () => {
  const d1 = new Date(2026, 11, 17, 12, 0, 0); // 2026-12-17
  const q1 = getDailyQuest(BUILT_IN_ACTIVITIES, d1);
  assert.ok(q1 !== null);

  // Shuffled copy of BUILT_IN_ACTIVITIES must produce the exact same daily quest
  const shuffled = [...BUILT_IN_ACTIVITIES].reverse();
  const q1Shuffled = getDailyQuest(shuffled, d1);
  assert.equal(q1?.id, q1Shuffled?.id);

  // Next day should produce a valid quest
  const d2 = new Date(2026, 11, 18, 12, 0, 0);
  const q2 = getDailyQuest(BUILT_IN_ACTIVITIES, d2);
  assert.ok(q2 !== null);
  assert.notEqual(q1?.id, q2?.id);
});

test('pickStopScrollingQuest picks Very Quick quest (<= 10m) preferring zero-gear', () => {
  for (let i = 0; i < 20; i += 1) {
    const picked = pickStopScrollingQuest(BUILT_IN_ACTIVITIES);
    assert.ok(picked !== null);
    assert.ok(picked.durationMinutes <= 10, `Expected duration <= 10, got ${picked.durationMinutes}`);
    // Check that it successfully finds zero-gear quests in the pool
    assert.ok(isZeroGearQuest(picked));
  }
});

test('isDailyQuestCompleted recognizes memory for today', () => {
  const today = new Date(2026, 11, 17, 14, 0, 0);
  const dailyQuest = getDailyQuest(BUILT_IN_ACTIVITIES, today);
  assert.ok(dailyQuest !== null);

  const memories: MemoryEntry[] = [
    {
      id: dailyQuest.id,
      activityTitle: dailyQuest.title,
      where: dailyQuest.where,
      vibe: dailyQuest.vibe,
      durationMinutes: dailyQuest.durationMinutes,
      mood: 'energized',
      note: 'Finished daily quest!',
      completedAt: '2026-12-17T10:00:00.000Z',
    },
  ];

  assert.equal(isDailyQuestCompleted(dailyQuest.id, today, memories), true);
  assert.equal(isDailyQuestCompleted('some-other-id', today, memories), false);
});

