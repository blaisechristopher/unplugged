import type {
  Activity,
  AppTab,
  BucketCategory,
  BucketItem,
  GymCategory,
  LandmarkStamp,
  MemoryEntry,
  MoodId,
  PersistedUserSnapshot,
  PersistedWorkspaceState,
  ProgressionState,
  TimeFilter,
  TimerPresetMinutes,
  VibeCategory,
  VibeFilter,
  WhereFilter,
  WhereLocation,
} from '../types/offscreen';

const VALID_TABS: AppTab[] = ['quest', 'explore', 'timer', 'scrapbook', 'bucket', 'friends'];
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
const VALID_VIBES: VibeCategory[] = ['Creative', 'Outdoors', 'Social', 'Cozy Solo', 'Active'];
const VALID_TIME_FILTERS: TimeFilter[] = ['All', 'very-quick', 'quick', 'standard', 'deep-dive'];
const VALID_MOODS: MoodId[] = ['calm', 'energized', 'inspired', 'connected', 'proud'];
const VALID_BUCKET_CATEGORIES: BucketCategory[] = [
  'Skill to Learn',
  'Book & Media',
  'Neighborhood',
  'Hangout',
];
const VALID_GOALS: TimerPresetMinutes[] = [20, 45, 60, 120, null];

export const DEFAULT_WORKSPACE_STATE: PersistedWorkspaceState = {
  activeTab: 'quest',
  whereFilter: 'Anywhere',
  vibeFilter: 'All',
  timeFilter: 'All',
  selectedQuestId: null,
  timerQuestId: null,
  customSessionTitle: '',
  goalMinutes: 20,
  accumulatedSeconds: 0,
  isRunning: false,
  hasStarted: false,
  runStartMs: null,
};

export function normalizeWhereLocation(val: unknown): WhereLocation {
  if (val === 'Walk / Bike' || val === 'Outside') {
    return 'Outside';
  }
  if (val === 'With Friends') {
    return 'With Friends';
  }
  return 'At Home';
}

export function normalizeWhereFilter(val: unknown): WhereFilter {
  if (val === 'Anywhere') return 'Anywhere';
  if (val === 'At Home' || val === 'Outside' || val === 'Walk / Bike' || val === 'With Friends') {
    return normalizeWhereLocation(val);
  }
  return 'Anywhere';
}

function normalizeVibe(val: unknown): VibeCategory {
  return VALID_VIBES.includes(val as VibeCategory) ? (val as VibeCategory) : 'Creative';
}

function normalizeVibeFilter(val: unknown): VibeFilter {
  if (val === 'All') return 'All';
  return VALID_VIBES.includes(val as VibeCategory) ? (val as VibeCategory) : 'All';
}

function normalizeTimeFilter(val: unknown): TimeFilter {
  return VALID_TIME_FILTERS.includes(val as TimeFilter) ? (val as TimeFilter) : 'All';
}

function normalizeGoalMinutes(val: unknown): TimerPresetMinutes {
  if (val === null) return null;
  return VALID_GOALS.includes(val as TimerPresetMinutes) ? (val as TimerPresetMinutes) : 20;
}

/**
 * Recursively removes undefined fields so Firestore setDoc/addDoc never throws
 * "Unsupported field value: undefined".
 */
export function sanitizeForFirestore<T>(value: T): T {
  if (value === null || typeof value !== 'object') {
    return value;
  }
  if (Array.isArray(value)) {
    return value
      .filter((item) => item !== undefined)
      .map((item) => sanitizeForFirestore(item)) as unknown as T;
  }
  const result: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
    if (v !== undefined) {
      result[k] = sanitizeForFirestore(v);
    }
  }
  return result as T;
}

export function normalizeWorkspaceState(raw: unknown): PersistedWorkspaceState {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_WORKSPACE_STATE };
  }
  const obj = raw as Record<string, unknown>;
  const isRunning = Boolean(obj.isRunning);
  const runStartMs =
    typeof obj.runStartMs === 'number' && Number.isFinite(obj.runStartMs)
      ? obj.runStartMs
      : null;

  return {
    activeTab: VALID_TABS.includes(obj.activeTab as AppTab) ? (obj.activeTab as AppTab) : 'quest',
    whereFilter: normalizeWhereFilter(obj.whereFilter),
    vibeFilter: normalizeVibeFilter(obj.vibeFilter),
    timeFilter: normalizeTimeFilter(obj.timeFilter),
    selectedQuestId: typeof obj.selectedQuestId === 'string' ? obj.selectedQuestId : null,
    timerQuestId: typeof obj.timerQuestId === 'string' ? obj.timerQuestId : null,
    customSessionTitle: typeof obj.customSessionTitle === 'string' ? obj.customSessionTitle : '',
    goalMinutes: normalizeGoalMinutes(obj.goalMinutes),
    accumulatedSeconds:
      typeof obj.accumulatedSeconds === 'number' && Number.isFinite(obj.accumulatedSeconds)
        ? Math.max(0, Math.floor(obj.accumulatedSeconds))
        : 0,
    isRunning: isRunning && runStartMs !== null,
    hasStarted: Boolean(obj.hasStarted),
    runStartMs: isRunning ? runStartMs : null,
  };
}

export function normalizeActivities(raw: unknown): Activity[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
    .map((item, idx) => ({
      id: typeof item.id === 'string' && item.id ? item.id : `custom-${idx}`,
      title: String(item.title ?? ''),
      where: normalizeWhereLocation(item.where),
      vibe: normalizeVibe(item.vibe),
      durationMinutes:
        typeof item.durationMinutes === 'number' && Number.isFinite(item.durationMinutes)
          ? Math.max(5, Math.min(480, Math.round(item.durationMinutes)))
          : 30,
      isCustom: true,
      createdAt:
        typeof item.createdAt === 'string' ? item.createdAt : new Date().toISOString(),
    }))
    .filter((item) => item.title.trim().length > 0);
}

export function normalizeMemories(raw: unknown): MemoryEntry[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
    .map((item, idx) => {
      const base: MemoryEntry = {
        id: typeof item.id === 'string' && item.id ? item.id : `mem-${idx}`,
        activityTitle: String(item.activityTitle ?? ''),
        where: normalizeWhereLocation(item.where),
        vibe: normalizeVibe(item.vibe),
        durationMinutes:
          typeof item.durationMinutes === 'number' && Number.isFinite(item.durationMinutes)
            ? Math.max(1, Math.round(item.durationMinutes))
            : 20,
        mood: VALID_MOODS.includes(item.mood as MoodId) ? (item.mood as MoodId) : 'calm',
        note: String(item.note ?? ''),
        completedAt:
          typeof item.completedAt === 'string' ? item.completedAt : new Date().toISOString(),
        isCustomQuest: Boolean(item.isCustomQuest),
      };
      if (typeof item.coopMeetupId === 'string' && item.coopMeetupId) {
        base.coopMeetupId = item.coopMeetupId;
      }
      if (Array.isArray(item.coopFriendUids)) {
        base.coopFriendUids = item.coopFriendUids.filter(
          (u): u is string => typeof u === 'string' && u.length > 0,
        );
      }
      if (Array.isArray(item.coopFriendNames)) {
        base.coopFriendNames = item.coopFriendNames.filter(
          (n): n is string => typeof n === 'string' && n.length > 0,
        );
      }
      if (item.coopBonusApplied === true) {
        base.coopBonusApplied = true;
      }
      if (typeof item.gymOsmId === 'string' && item.gymOsmId) {
        base.gymOsmId = item.gymOsmId;
      }
      if (typeof item.gymName === 'string' && item.gymName) {
        base.gymName = item.gymName;
      }
      if (VALID_GYM_CATEGORIES.includes(item.gymCategory as GymCategory)) {
        base.gymCategory = item.gymCategory as GymCategory;
      }
      if (typeof item.gymXpAwarded === 'number' && Number.isFinite(item.gymXpAwarded)) {
        base.gymXpAwarded = Math.max(0, Math.round(item.gymXpAwarded));
      }
      return base;
    })
    .filter((item) => item.activityTitle.trim().length > 0);
}

export function normalizeLandmarkStamps(raw: unknown): LandmarkStamp[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const result: LandmarkStamp[] = [];

  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const obj = item as Record<string, unknown>;
    const osmId = typeof obj.osmId === 'string' ? obj.osmId.trim() : '';
    const gymName = typeof obj.gymName === 'string' ? obj.gymName.trim() : '';
    if (!osmId || !gymName || seen.has(osmId)) continue;
    seen.add(osmId);
    result.push({
      osmId,
      gymName,
      category: VALID_GYM_CATEGORIES.includes(obj.category as GymCategory)
        ? (obj.category as GymCategory)
        : 'Park',
      xpAwarded:
        typeof obj.xpAwarded === 'number' && Number.isFinite(obj.xpAwarded)
          ? Math.max(50, Math.round(obj.xpAwarded))
          : 120,
      note: typeof obj.note === 'string' ? obj.note : '',
      stampedAt:
        typeof obj.stampedAt === 'string' && obj.stampedAt
          ? obj.stampedAt
          : new Date().toISOString(),
    });
  }
  return result;
}

export function normalizeBucketList(raw: unknown): BucketItem[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
    .map((item, idx) => {
      const base: BucketItem = {
        id: typeof item.id === 'string' && item.id ? item.id : `buck-${idx}`,
        title: String(item.title ?? ''),
        category: VALID_BUCKET_CATEGORIES.includes(item.category as BucketCategory)
          ? (item.category as BucketCategory)
          : 'Skill to Learn',
        completed: Boolean(item.completed),
        createdAt:
          typeof item.createdAt === 'string' ? item.createdAt : new Date().toISOString(),
      };
      if (typeof item.completedAt === 'string' && item.completedAt) {
        base.completedAt = item.completedAt;
      }
      return base;
    })
    .filter((item) => item.title.trim().length > 0);
}

export function normalizeProgression(raw: unknown): ProgressionState {
  if (!raw || typeof raw !== 'object') {
    return { xp: 0, level: 1, unlockedBadges: {} };
  }
  const obj = raw as Record<string, unknown>;
  const unlockedBadges: ProgressionState['unlockedBadges'] = {};
  if (obj.unlockedBadges && typeof obj.unlockedBadges === 'object') {
    for (const [key, val] of Object.entries(obj.unlockedBadges as Record<string, unknown>)) {
      if (typeof val === 'string' && val) {
        unlockedBadges[key as keyof ProgressionState['unlockedBadges']] = val;
      }
    }
  }
  return {
    xp: typeof obj.xp === 'number' && Number.isFinite(obj.xp) ? Math.max(0, Math.floor(obj.xp)) : 0,
    level:
      typeof obj.level === 'number' && Number.isFinite(obj.level)
        ? Math.max(1, Math.floor(obj.level))
        : 1,
    unlockedBadges,
  };
}

export function normalizeSnapshot(
  raw: unknown,
  fallback?: Partial<PersistedUserSnapshot>,
): PersistedUserSnapshot | null {
  if (!raw || typeof raw !== 'object') {
    return null;
  }
  const obj = raw as Record<string, unknown>;
  const hasAnyDomainField =
    'customActivities' in obj ||
    'memories' in obj ||
    'bucketList' in obj ||
    'progression' in obj ||
    'workspace' in obj;

  if (!hasAnyDomainField) {
    return null;
  }

  return {
    version: 2,
    updatedAt:
      typeof obj.updatedAt === 'number' && Number.isFinite(obj.updatedAt) ? obj.updatedAt : 0,
    customActivities:
      'customActivities' in obj
        ? normalizeActivities(obj.customActivities)
        : (fallback?.customActivities ?? []),
    memories:
      'memories' in obj ? normalizeMemories(obj.memories) : (fallback?.memories ?? []),
    bucketList:
      'bucketList' in obj ? normalizeBucketList(obj.bucketList) : (fallback?.bucketList ?? []),
    progression:
      'progression' in obj
        ? normalizeProgression(obj.progression)
        : (fallback?.progression ?? { xp: 0, level: 1, unlockedBadges: {} }),
    workspace:
      'workspace' in obj
        ? normalizeWorkspaceState(obj.workspace)
        : (fallback?.workspace ?? { ...DEFAULT_WORKSPACE_STATE }),
    landmarkStamps:
      'landmarkStamps' in obj
        ? normalizeLandmarkStamps(obj.landmarkStamps)
        : (fallback?.landmarkStamps ?? []),
  };
}

export function chooseLatestSnapshot(
  local: PersistedUserSnapshot | null,
  cloud: PersistedUserSnapshot | null,
): {
  winner: PersistedUserSnapshot | null;
  shouldPushLocalToCloud: boolean;
} {
  if (!local && !cloud) {
    return { winner: null, shouldPushLocalToCloud: false };
  }
  if (local && !cloud) {
    return { winner: local, shouldPushLocalToCloud: true };
  }
  if (!local && cloud) {
    return { winner: cloud, shouldPushLocalToCloud: false };
  }
  // Both exist: prefer strictly newer local edits so unsynced changes are never wiped
  if (local!.updatedAt > cloud!.updatedAt) {
    return { winner: local!, shouldPushLocalToCloud: true };
  }
  return { winner: cloud!, shouldPushLocalToCloud: false };
}

export function computeElapsedFromWorkspace(
  workspace: PersistedWorkspaceState,
  nowMs: number,
): number {
  if (!workspace.isRunning || workspace.runStartMs === null) {
    return workspace.accumulatedSeconds;
  }
  const delta = Math.max(0, Math.floor((nowMs - workspace.runStartMs) / 1000));
  return workspace.accumulatedSeconds + delta;
}
