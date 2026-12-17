import test from 'node:test';
import assert from 'node:assert/strict';
import {
  chooseLatestSnapshot,
  computeElapsedFromWorkspace,
  DEFAULT_WORKSPACE_STATE,
  normalizeSnapshot,
  sanitizeForFirestore,
} from './persistenceLogic';
import type { PersistedUserSnapshot } from '../types/offscreen';

test('sanitizeForFirestore strips undefined values recursively while preserving null and primitives', () => {
  const dirty = {
    title: 'Walk',
    goalMinutes: null,
    completedAt: undefined,
    nested: {
      a: 1,
      b: undefined,
      c: null,
    },
    list: [{ id: '1', completedAt: undefined }, { id: '2', completedAt: '2026-12-16T00:00:00Z' }],
  };

  const clean = sanitizeForFirestore(dirty) as Record<string, unknown>;
  assert.equal('completedAt' in clean, false);
  assert.equal(clean.goalMinutes, null);
  assert.deepEqual(clean.nested, { a: 1, c: null });
  assert.deepEqual(clean.list, [
    { id: '1' },
    { id: '2', completedAt: '2026-12-16T00:00:00Z' },
  ]);
});

test('normalizeSnapshot migrates legacy Walk / Bike locations and restores valid defaults', () => {
  const snap = normalizeSnapshot({
    updatedAt: 12345,
    customActivities: [
      { id: 'c1', title: 'Sketch bridge', where: 'Walk / Bike', vibe: 'Creative', durationMinutes: 20 },
    ],
    memories: [
      {
        id: 'm1',
        activityTitle: 'Walked the trail',
        where: 'Walk / Bike',
        vibe: 'Outdoors',
        durationMinutes: 30,
        mood: 'calm',
        note: 'Great air.',
        completedAt: '2026-12-16T10:00:00Z',
      },
    ],
    bucketList: [
      { id: 'b1', title: 'Origami', category: 'Skill to Learn', completed: false, createdAt: '2026-12-16T10:00:00Z' },
    ],
    progression: { xp: 200, level: 2, unlockedBadges: { 'first-step': '2026-12-16T10:00:00Z' } },
    workspace: {
      activeTab: 'timer',
      whereFilter: 'Walk / Bike',
      vibeFilter: 'Outdoors',
      timeFilter: 'very-quick',
      selectedQuestId: 'act-vq-hc',
      timerQuestId: 'act-vq-hc',
      customSessionTitle: 'Porch reading',
      goalMinutes: 45,
      accumulatedSeconds: 120,
      isRunning: true,
      hasStarted: true,
      runStartMs: 1000,
    },
  });

  assert.ok(snap !== null);
  assert.equal(snap.customActivities[0].where, 'Outside');
  assert.equal(snap.memories[0].where, 'Outside');
  assert.equal(snap.workspace.whereFilter, 'Outside');
  assert.equal(snap.workspace.activeTab, 'timer');
  assert.equal(snap.workspace.goalMinutes, 45);
});

test('chooseLatestSnapshot prefers newer timestamp and flags when local should sync to cloud', () => {
  const base: PersistedUserSnapshot = {
    version: 2,
    updatedAt: 100,
    customActivities: [],
    memories: [],
    bucketList: [],
    progression: { xp: 0, level: 1, unlockedBadges: {} },
    workspace: { ...DEFAULT_WORKSPACE_STATE },
  };
  const newerLocal: PersistedUserSnapshot = { ...base, updatedAt: 200 };
  const newerCloud: PersistedUserSnapshot = { ...base, updatedAt: 300 };

  assert.deepEqual(chooseLatestSnapshot(newerLocal, base), {
    winner: newerLocal,
    shouldPushLocalToCloud: true,
  });
  assert.deepEqual(chooseLatestSnapshot(newerLocal, newerCloud), {
    winner: newerCloud,
    shouldPushLocalToCloud: false,
  });
  assert.deepEqual(chooseLatestSnapshot(newerLocal, null), {
    winner: newerLocal,
    shouldPushLocalToCloud: true,
  });
});

test('computeElapsedFromWorkspace accurately adds live running seconds across reload', () => {
  const running = {
    ...DEFAULT_WORKSPACE_STATE,
    accumulatedSeconds: 90,
    isRunning: true,
    hasStarted: true,
    runStartMs: 10_000,
  };
  assert.equal(computeElapsedFromWorkspace(running, 25_400), 105);

  const paused = { ...running, isRunning: false, runStartMs: null };
  assert.equal(computeElapsedFromWorkspace(paused, 25_400), 90);
});
