import type {
  ActiveSession,
  ActiveSessionGymReward,
  GymCategory,
  TimerPresetMinutes,
  VibeCategory,
  WhereLocation,
} from '../types/offscreen';
import { normalizeWhereLocation } from './persistenceLogic';

export const FOUR_HOURS_MS = 4 * 3_600_000;
const ONE_HOUR_MS = 3_600_000;

const VALID_VIBES: VibeCategory[] = ['Creative', 'Outdoors', 'Social', 'Cozy Solo', 'Active'];
const VALID_GOALS: TimerPresetMinutes[] = [20, 45, 60, 120, null];
const VALID_GYM_CATEGORIES: GymCategory[] = [
  'Park',
  'Library',
  'Museum',
  'Viewpoint',
  'Garden',
  'Waterfront',
  'Trail',
  'Nature Reserve',
];

/**
 * Pure timestamp elapsed math — never increments a counter on interval ticks.
 */
export function computeActiveSessionElapsedMs(
  session: Pick<ActiveSession, 'startedAt' | 'isPaused' | 'pausedAt' | 'totalPausedMs'> | null,
  nowMs: number = Date.now(),
): number {
  if (!session) return 0;
  const anchor = session.isPaused && session.pausedAt ? session.pausedAt : nowMs;
  return Math.max(0, anchor - session.startedAt - session.totalPausedMs);
}

export function computeActiveSessionElapsedSeconds(
  session: Pick<ActiveSession, 'startedAt' | 'isPaused' | 'pausedAt' | 'totalPausedMs'> | null,
  nowMs: number = Date.now(),
): number {
  return Math.floor(computeActiveSessionElapsedMs(session, nowMs) / 1000);
}

export function createActiveSession(
  params: {
    questId: string | null;
    questTitle: string;
    vibe: VibeCategory;
    where: WhereLocation;
    isCustom: boolean;
    goalMinutes: TimerPresetMinutes;
    meetupId?: string;
    gymReward?: ActiveSessionGymReward;
  },
  nowMs: number = Date.now(),
): ActiveSession {
  const session: ActiveSession = {
    questId: params.questId,
    questTitle: params.questTitle.trim() || 'Unplugged offline session',
    vibe: params.vibe,
    where: params.where,
    isCustom: params.isCustom,
    goalMinutes: params.goalMinutes,
    startedAt: nowMs,
    isPaused: false,
    pausedAt: null,
    totalPausedMs: 0,
    updatedAt: nowMs,
  };
  if (params.meetupId) {
    session.meetupId = params.meetupId;
  }
  if (params.gymReward) {
    session.gymReward = params.gymReward;
  }
  return session;
}

export function pauseActiveSession(
  session: ActiveSession,
  nowMs: number = Date.now(),
): ActiveSession {
  if (session.isPaused) return session;
  return {
    ...session,
    isPaused: true,
    pausedAt: nowMs,
    updatedAt: nowMs,
  };
}

export function resumeActiveSession(
  session: ActiveSession,
  nowMs: number = Date.now(),
): ActiveSession {
  if (!session.isPaused) return session;
  const pauseDeltaMs = session.pausedAt ? Math.max(0, nowMs - session.pausedAt) : 0;
  return {
    ...session,
    isPaused: false,
    pausedAt: null,
    totalPausedMs: session.totalPausedMs + pauseDeltaMs,
    updatedAt: nowMs,
  };
}

export function isFourHourNoticeActive(elapsedMs: number): boolean {
  return elapsedMs >= FOUR_HOURS_MS;
}

/**
 * Triggers the warm "Forgot to Stop" duration confirmation inside Log This Moment when:
 * - elapsedMs > 4 hours total, OR
 * - goalMinutes is set AND elapsedMs > 2x goal AND at least 1 hour past the goal.
 */
export function isRunawayTimerSession(
  elapsedMs: number,
  goalMinutes: TimerPresetMinutes,
): boolean {
  if (elapsedMs > FOUR_HOURS_MS) {
    return true;
  }
  if (goalMinutes !== null && goalMinutes > 0) {
    const goalMs = goalMinutes * 60_000;
    const overtimeMs = elapsedMs - goalMs;
    if (elapsedMs > goalMs * 2 && overtimeMs >= ONE_HOUR_MS) {
      return true;
    }
  }
  return false;
}

export function formatHoursMinutesLong(elapsedMs: number): string {
  const totalMinutes = Math.max(1, Math.round(elapsedMs / 60_000));
  const hours = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  if (hours === 0) return `${mins}m`;
  if (mins === 0) return `${hours}h 0m`;
  return `${hours}h ${mins}m`;
}

export function normalizeActiveSession(raw: unknown): ActiveSession | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;

  if (typeof obj.startedAt !== 'number' || !Number.isFinite(obj.startedAt) || obj.startedAt <= 0) {
    return null;
  }

  const isPaused = Boolean(obj.isPaused);
  const pausedAt =
    isPaused && typeof obj.pausedAt === 'number' && Number.isFinite(obj.pausedAt)
      ? obj.pausedAt
      : null;

  const goalVal = obj.goalMinutes;
  const goalMinutes: TimerPresetMinutes =
    goalVal === null
      ? null
      : VALID_GOALS.includes(goalVal as TimerPresetMinutes)
        ? (goalVal as TimerPresetMinutes)
        : 20;

  let gymReward: ActiveSessionGymReward | undefined;
  if (obj.gymReward && typeof obj.gymReward === 'object') {
    const gr = obj.gymReward as Record<string, unknown>;
    if (typeof gr.osmId === 'string' && gr.osmId && typeof gr.gymName === 'string' && gr.gymName) {
      gymReward = {
        osmId: gr.osmId,
        gymName: gr.gymName,
        category: VALID_GYM_CATEGORIES.includes(gr.category as GymCategory)
          ? (gr.category as GymCategory)
          : 'Park',
        xpReward:
          typeof gr.xpReward === 'number' && Number.isFinite(gr.xpReward)
            ? Math.max(50, Math.round(gr.xpReward))
            : 120,
      };
    }
  }

  const session: ActiveSession = {
    questId: typeof obj.questId === 'string' && obj.questId ? obj.questId : null,
    questTitle:
      typeof obj.questTitle === 'string' && obj.questTitle.trim()
        ? obj.questTitle.trim()
        : 'Unplugged offline session',
    vibe: VALID_VIBES.includes(obj.vibe as VibeCategory)
      ? (obj.vibe as VibeCategory)
      : 'Creative',
    where: normalizeWhereLocation(obj.where),
    isCustom: Boolean(obj.isCustom),
    goalMinutes,
    startedAt: obj.startedAt,
    isPaused: isPaused && pausedAt !== null,
    pausedAt,
    totalPausedMs:
      typeof obj.totalPausedMs === 'number' && Number.isFinite(obj.totalPausedMs)
        ? Math.max(0, obj.totalPausedMs)
        : 0,
    updatedAt:
      typeof obj.updatedAt === 'number' && Number.isFinite(obj.updatedAt)
        ? obj.updatedAt
        : obj.startedAt,
  };

  if (typeof obj.meetupId === 'string' && obj.meetupId) {
    session.meetupId = obj.meetupId;
  }
  if (gymReward) {
    session.gymReward = gymReward;
  }

  return session;
}
