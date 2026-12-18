import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeActiveSessionElapsedMs,
  computeActiveSessionElapsedSeconds,
  createActiveSession,
  formatHoursMinutesLong,
  isFourHourNoticeActive,
  isRunawayTimerSession,
  normalizeActiveSession,
  pauseActiveSession,
  resumeActiveSession,
} from './activeSessionLogic';

test('computeActiveSessionElapsedMs handles running, paused, and resumed intervals with zero drift', () => {
  const t0 = 1_700_000_000_000;
  const session = createActiveSession(
    {
      questId: 'act-hc-1',
      questTitle: 'Flipbook animation',
      vibe: 'Creative',
      where: 'At Home',
      isCustom: false,
      goalMinutes: 45,
    },
    t0,
  );

  // 15 minutes running
  assert.equal(computeActiveSessionElapsedMs(session, t0 + 15 * 60_000), 15 * 60_000);
  assert.equal(computeActiveSessionElapsedSeconds(session, t0 + 15 * 60_000), 900);

  // Pause at +15m, remain paused until +40m (25m paused)
  const paused = pauseActiveSession(session, t0 + 15 * 60_000);
  assert.equal(paused.isPaused, true);
  assert.equal(paused.pausedAt, t0 + 15 * 60_000);
  assert.equal(computeActiveSessionElapsedMs(paused, t0 + 40 * 60_000), 15 * 60_000);

  // Resume at +40m, run another 10m until +50m -> 25m total elapsed
  const resumed = resumeActiveSession(paused, t0 + 40 * 60_000);
  assert.equal(resumed.isPaused, false);
  assert.equal(resumed.pausedAt, null);
  assert.equal(resumed.totalPausedMs, 25 * 60_000);
  assert.equal(computeActiveSessionElapsedMs(resumed, t0 + 50 * 60_000), 25 * 60_000);
});

test('isRunawayTimerSession triggers over 4h OR >2x goal when at least 1h past goal', () => {
  // Open-ended: triggers only > 4h
  assert.equal(isRunawayTimerSession(4 * 3_600_000, null), false);
  assert.equal(isRunawayTimerSession(4 * 3_600_000 + 60_000, null), true);

  // 4h notice banner activates at >= 4h
  assert.equal(isFourHourNoticeActive(4 * 3_600_000 - 1000), false);
  assert.equal(isFourHourNoticeActive(4 * 3_600_000), true);

  // 20m goal: 2x is 40m, 1h past goal is 80m -> 75m does NOT trigger, 85m DOES trigger
  assert.equal(isRunawayTimerSession(75 * 60_000, 20), false);
  assert.equal(isRunawayTimerSession(85 * 60_000, 20), true);

  // 45m goal: 2x is 90m, 1h past goal is 105m -> 100m does NOT trigger, 110m DOES trigger
  assert.equal(isRunawayTimerSession(100 * 60_000, 45), false);
  assert.equal(isRunawayTimerSession(110 * 60_000, 45), true);

  // 60m goal: 2x is 120m (1h past goal) -> 120m does NOT trigger, 125m DOES trigger
  assert.equal(isRunawayTimerSession(120 * 60_000, 60), false);
  assert.equal(isRunawayTimerSession(125 * 60_000, 60), true);
});

test('normalizeActiveSession and formatHoursMinutesLong normalize fields cleanly', () => {
  assert.equal(formatHoursMinutesLong((4 * 60 + 18) * 60_000), '4h 18m');
  assert.equal(formatHoursMinutesLong(95 * 60_000), '1h 35m');

  const normalized = normalizeActiveSession({
    questId: 'b1-001',
    questTitle: 'Contour drawing',
    vibe: 'Creative',
    where: 'At Home',
    isCustom: false,
    goalMinutes: 20,
    startedAt: 1_700_000_000_000,
    isPaused: false,
    pausedAt: null,
    totalPausedMs: 0,
    updatedAt: 1_700_000_000_000,
  });

  assert.ok(normalized !== null);
  assert.equal(normalized.questTitle, 'Contour drawing');
  assert.equal(normalized.goalMinutes, 20);
  assert.equal(normalizeActiveSession({}), null);
});
