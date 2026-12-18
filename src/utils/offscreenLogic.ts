import { FIELD_RANKS } from '../data/activities';
import type {
  Activity,
  BadgeId,
  BucketCategory,
  BucketItem,
  MemoryEntry,
  OfflineStats,
  ProgressionState,
  QuestEffortMeta,
  RankDefinition,
  TimeFilter,
  VibeCategory,
  VibeFilter,
  WhereFilter,
  WhereLocation,
  XpBreakdown,
} from '../types/offscreen';

export function matchesTimeFilter(durationMinutes: number, timeFilter: TimeFilter): boolean {
  switch (timeFilter) {
    case 'All':
      return true;
    case 'very-quick':
      return durationMinutes <= 10;
    case 'quick':
      return durationMinutes > 10 && durationMinutes <= 25;
    case 'standard':
      return durationMinutes > 25 && durationMinutes < 60;
    case 'deep-dive':
      return durationMinutes >= 60;
  }
}

export function filterActivities(
  activities: Activity[],
  where: WhereFilter,
  vibe: VibeFilter,
  timeFilter: TimeFilter = 'All',
  zeroGearOnly = false,
): Activity[] {
  return activities.filter((item) => {
    const matchesWhere = where === 'Anywhere' || item.where === where;
    const matchesVibe = vibe === 'All' || item.vibe === vibe;
    const matchesTime = matchesTimeFilter(item.durationMinutes, timeFilter);
    const matchesGear = !zeroGearOnly || isZeroGearQuest(item);
    return matchesWhere && matchesVibe && matchesTime && matchesGear;
  });
}

export function pickRandomQuest(
  activities: Activity[],
  where: WhereFilter,
  vibe: VibeFilter,
  excludeId?: string | null,
  randomFn: () => number = Math.random,
  timeFilter: TimeFilter = 'All',
  zeroGearOnly = false,
): Activity | null {
  const matching = filterActivities(activities, where, vibe, timeFilter, zeroGearOnly);
  if (matching.length === 0) {
    return null;
  }
  if (matching.length === 1) {
    return matching[0];
  }
  const pool = excludeId ? matching.filter((a) => a.id !== excludeId) : matching;
  const candidates = pool.length > 0 ? pool : matching;
  const index = Math.min(candidates.length - 1, Math.floor(randomFn() * candidates.length));
  return candidates[index];
}

function toLocalDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function calculateStreakDays(
  memories: Pick<MemoryEntry, 'completedAt'>[],
  now: Date = new Date(),
): number {
  if (memories.length === 0) {
    return 0;
  }

  const dayKeys = new Set<string>();
  for (const mem of memories) {
    const d = new Date(mem.completedAt);
    if (!Number.isNaN(d.getTime())) {
      dayKeys.add(toLocalDateKey(d));
    }
  }

  if (dayKeys.size === 0) {
    return 0;
  }

  const cursor = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const todayKey = toLocalDateKey(cursor);

  if (!dayKeys.has(todayKey)) {
    cursor.setDate(cursor.getDate() - 1);
    if (!dayKeys.has(toLocalDateKey(cursor))) {
      return 0;
    }
  }

  let streak = 0;
  while (dayKeys.has(toLocalDateKey(cursor))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

export function computeOfflineStats(
  memories: MemoryEntry[],
  now: Date = new Date(),
): OfflineStats {
  const totalMinutes = memories.reduce((sum, m) => sum + Math.max(0, m.durationMinutes), 0);
  const totalHours = Math.round((totalMinutes / 60) * 10) / 10;
  return {
    totalHours,
    totalMinutes,
    questsCompleted: memories.length,
    currentStreak: calculateStreakDays(memories, now),
  };
}

/**
 * XP Formula:
 * - 10 XP per 10 minutes offscreen (rounded up to nearest 10-min block for fair partial sessions, min 10 XP)
 * - +50 XP quest completion bonus
 * - 1.25x streak multiplier when on a 3+ day streak
 * - +25% Co-op group bonus when completing a friends-only meetup
 */
export function calculateSessionXp(
  durationMinutes: number,
  streakDays: number,
  isCoopSession = false,
): XpBreakdown {
  const safeMinutes = Math.max(1, Math.round(durationMinutes));
  const timeXp = Math.ceil(safeMinutes / 10) * 10;
  const questBonusXp = 50;
  const baseTotal = timeXp + questBonusXp;
  const hasStreakBonus = streakDays >= 3;
  const streakMultiplier = hasStreakBonus ? 1.25 : 1;
  const afterStreak = hasStreakBonus ? Math.round(baseTotal * 1.25) : baseTotal;
  const streakBonusXp = afterStreak - baseTotal;
  const coopBonusXp = isCoopSession ? Math.round(afterStreak * 0.25) : 0;
  const totalXp = afterStreak + coopBonusXp;

  return {
    timeXp,
    questBonusXp,
    streakMultiplier,
    streakBonusXp,
    coopBonusXp,
    totalXp,
  };
}

export function getQuestEffortMeta(durationMinutes: number): QuestEffortMeta {
  const safe = Math.max(5, Math.round(durationMinutes));
  const xpReward = Math.ceil(safe / 10) * 10 + 50;
  const tierLabel: QuestEffortMeta['tierLabel'] =
    safe <= 10 ? 'Very Quick' : safe < 30 ? 'Quick' : safe < 60 ? 'Standard' : 'Deep Dive';

  return {
    tierLabel,
    durationLabel: formatDurationLabel(safe),
    xpReward,
  };
}

export function getRankProgress(xp: number): {
  currentRank: RankDefinition;
  nextRank: RankDefinition | null;
  xpIntoLevel: number;
  xpForNextLevel: number;
  progressPercent: number;
} {
  const safeXp = Math.max(0, Math.floor(xp));
  let currentRank = FIELD_RANKS[0];
  let nextRank: RankDefinition | null = FIELD_RANKS[1] ?? null;

  for (let i = 0; i < FIELD_RANKS.length; i += 1) {
    if (safeXp >= FIELD_RANKS[i].minXp) {
      currentRank = FIELD_RANKS[i];
      nextRank = FIELD_RANKS[i + 1] ?? null;
    }
  }

  if (!nextRank) {
    return {
      currentRank,
      nextRank: null,
      xpIntoLevel: safeXp - currentRank.minXp,
      xpForNextLevel: 0,
      progressPercent: 100,
    };
  }

  const span = nextRank.minXp - currentRank.minXp;
  const xpIntoLevel = safeXp - currentRank.minXp;
  const progressPercent = Math.min(100, Math.max(0, Math.round((xpIntoLevel / span) * 100)));

  return {
    currentRank,
    nextRank,
    xpIntoLevel,
    xpForNextLevel: nextRank.minXp,
    progressPercent,
  };
}

export function evaluateUnlockedBadges(params: {
  memories: MemoryEntry[];
  bucketList: BucketItem[];
  customActivities: Activity[];
  existingUnlocked: Partial<Record<BadgeId, string>>;
  nowIso?: string;
}): {
  unlockedBadges: Partial<Record<BadgeId, string>>;
  newlyUnlockedIds: BadgeId[];
} {
  const {
    memories,
    bucketList,
    customActivities,
    existingUnlocked,
    nowIso = new Date().toISOString(),
  } = params;

  const stats = computeOfflineStats(memories, new Date(nowIso));
  const customTitles = new Set(customActivities.map((a) => a.title.trim().toLowerCase()));

  const creativeCount = memories.filter((m) => m.vibe === 'Creative').length;
  const freshAirCount = memories.filter(
    (m) => m.vibe === 'Outdoors' || m.where === 'Outside' || (m.where as string) === 'Walk / Bike',
  ).length;
  const socialCount = memories.filter(
    (m) =>
      m.where === 'With Friends' ||
      m.vibe === 'Social' ||
      Boolean(m.coopBonusApplied) ||
      Boolean(m.coopFriendUids && m.coopFriendUids.length > 0),
  ).length;
  const cozyCount = memories.filter((m) => m.vibe === 'Cozy Solo').length;
  const hasLongSession = memories.some((m) => m.durationMinutes >= 60);
  const completedCustomQuest = memories.some(
    (m) => m.isCustomQuest || customTitles.has(m.activityTitle.trim().toLowerCase()),
  );
  const completedBucketCount = bucketList.filter((b) => b.completed).length;

  const earnedChecks: Record<BadgeId, boolean> = {
    'first-step': memories.length >= 1,
    hourglass: hasLongSession,
    'ten-hour-club': stats.totalMinutes >= 600,
    'twenty-five-hour-club': stats.totalMinutes >= 1500,
    'hat-trick': stats.currentStreak >= 3,
    'unstoppable-week': stats.currentStreak >= 7,
    'homebody-artist': creativeCount >= 5,
    'fresh-air-fan': freshAirCount >= 5,
    'squad-goals': socialCount >= 5,
    'cozy-soul': cozyCount >= 5,
    'quest-crafter': completedCustomQuest,
    'bucket-lister': completedBucketCount >= 3,
  };

  const nextUnlocked: Partial<Record<BadgeId, string>> = { ...existingUnlocked };
  const newlyUnlockedIds: BadgeId[] = [];

  (Object.keys(earnedChecks) as BadgeId[]).forEach((badgeId) => {
    if (earnedChecks[badgeId] && !nextUnlocked[badgeId]) {
      nextUnlocked[badgeId] = nowIso;
      newlyUnlockedIds.push(badgeId);
    }
  });

  return {
    unlockedBadges: nextUnlocked,
    newlyUnlockedIds,
  };
}

export function deriveInitialProgression(
  memories: MemoryEntry[],
  bucketList: BucketItem[],
  customActivities: Activity[],
  now: Date = new Date(),
): ProgressionState {
  const streak = calculateStreakDays(memories, now);
  const totalXp = memories.reduce((sum, mem) => {
    const isCoop = Boolean(
      mem.coopBonusApplied || (mem.coopFriendUids && mem.coopFriendUids.length > 0),
    );
    return sum + calculateSessionXp(mem.durationMinutes, streak, isCoop).totalXp;
  }, 0);
  const rankInfo = getRankProgress(totalXp);
  const { unlockedBadges } = evaluateUnlockedBadges({
    memories,
    bucketList,
    customActivities,
    existingUnlocked: {},
    nowIso: now.toISOString(),
  });

  return {
    xp: totalXp,
    level: rankInfo.currentRank.level,
    unlockedBadges,
  };
}

export function formatClockSeconds(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const seconds = safe % 60;

  if (hours > 0) {
    return `${hours}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  }
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

export function formatDurationLabel(minutes: number): string {
  const safe = Math.max(1, Math.round(minutes));
  if (safe < 60) {
    return `${safe}m`;
  }
  const hrs = Math.floor(safe / 60);
  const rem = safe % 60;
  return rem === 0 ? `${hrs}h` : `${hrs}h ${rem}m`;
}

export function formatJournalDate(isoDate: string): string {
  const d = new Date(isoDate);
  if (Number.isNaN(d.getTime())) {
    return 'Recently';
  }
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function validateCustomIdeaInput(input: {
  title: string;
  durationMinutes: number;
  where: WhereLocation;
  vibe: VibeCategory;
}): string | null {
  const trimmed = input.title.trim();
  if (trimmed.length < 4) {
    return 'Please describe your activity in at least 4 characters.';
  }
  if (trimmed.length > 160) {
    return 'Keep your activity idea under 160 characters.';
  }
  if (!Number.isFinite(input.durationMinutes) || input.durationMinutes < 5 || input.durationMinutes > 480) {
    return 'Duration must be between 5 and 480 minutes.';
  }
  return null;
}

export function validateMemoryNote(note: string): string | null {
  const trimmed = note.trim();
  if (trimmed.length < 3) {
    return 'Write at least a brief 1-sentence note about your offline moment.';
  }
  if (trimmed.length > 400) {
    return 'Memory note must be 400 characters or fewer.';
  }
  return null;
}

export function validateBucketItemInput(title: string, category: BucketCategory): string | null {
  const trimmed = title.trim();
  if (trimmed.length < 3) {
    return 'Enter at least 3 characters for your bucket list goal.';
  }
  if (trimmed.length > 120) {
    return 'Keep bucket list goals under 120 characters.';
  }
  if (!category) {
    return 'Select a category.';
  }
  return null;
}

export const ZERO_GEAR_SUPPLY_PATTERN =
  /\b(paper|papers|pen|pens|pencil|pencils|marker|markers|chalk|chalks|tape|tapes|glue|glues|scissors|cardboard|box|boxes|bottle|bottles|cup|cups|bowl|bowls|spoon|spoons|fork|forks|coin|coins|card|cards|deck|decks|dice|die|sock|socks|string|strings|twine|rubber band|rubber bands|balloon|balloons|ball|balls|frisbee|frisbees|bike|bikes|bicycle|bicycles|flashlight|flashlights|mirror|mirrors|camera|cameras|timer|timers|ice|lemon|lemons|fruit|fruits|bread|toast|toasts|oat|oats|oatmeal|peanut butter|honey|flour|sugar|egg|eggs|milk|snack|snacks|food|foods|pantry|pantries|oven|ovens|microwave|microwaves|stove|stoves|fridge|fridges|refrigerator|refrigerators|herb|herbs|citrus|paint|paints|brush|brushes|sticky note|sticky notes|index card|index cards|ruler|rulers|book|books|towel|towels|pillow|pillows|blanket|blankets)\b/i;

export function isZeroGearQuest(quest: Pick<Activity, 'title'> | Activity | null | undefined): boolean {
  if (!quest || !quest.title) {
    return false;
  }
  return !ZERO_GEAR_SUPPLY_PATTERN.test(quest.title);
}

export function getLocalDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function hashString(value: string): number {
  let hash = 0;
  for (let i = 0; i < value.length; i += 1) {
    hash = (hash << 5) - hash + value.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash);
}

export function getDailyQuest(activities: Activity[], date: Date = new Date()): Activity | null {
  if (!activities || activities.length === 0) return null;
  const sorted = [...activities].sort((a, b) => a.id.localeCompare(b.id));
  const dateKey = getLocalDateKey(date);
  const hash = hashString(dateKey);
  const index = hash % sorted.length;
  return sorted[index] ?? null;
}

export function isDailyQuestCompleted(
  dailyQuestId: string,
  date: Date = new Date(),
  memories?: MemoryEntry[],
): boolean {
  const dateKey = getLocalDateKey(date);
  const storageKey = `unplugged_daily_quest_completed_${dateKey}`;

  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      const stored = window.localStorage.getItem(storageKey);
      if (stored === '1' || stored === 'true' || stored === dailyQuestId) {
        return true;
      }
    } catch {
      // Storage unavailable
    }
  }

  if (memories && memories.length > 0) {
    const matching = memories.some((m) => {
      if (!m.completedAt) return false;
      const memDateKey = m.completedAt.slice(0, 10);
      if (memDateKey !== dateKey) return false;
      return (
        m.id === dailyQuestId ||
        (m as unknown as { questId?: string }).questId === dailyQuestId ||
        (m as unknown as { activityId?: string }).activityId === dailyQuestId
      );
    });
    if (matching) return true;
  }

  return false;
}

export function setDailyQuestCompleted(dailyQuestId: string, date: Date = new Date()): void {
  const dateKey = getLocalDateKey(date);
  const storageKey = `unplugged_daily_quest_completed_${dateKey}`;
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      window.localStorage.setItem(storageKey, dailyQuestId);
    } catch {
      // Storage unavailable
    }
  }
}

export function pickStopScrollingQuest(
  activities: Activity[],
  excludeId?: string | null,
  randomFn: () => number = Math.random,
): Activity | null {
  if (!activities || activities.length === 0) return null;

  // Very Quick: durationMinutes <= 10
  const veryQuick = activities.filter((a) => a.durationMinutes <= 10);
  const targetPool = veryQuick.length > 0 ? veryQuick : activities;

  // Prefer zero-gear quests if any match
  const zeroGear = targetPool.filter((a) => isZeroGearQuest(a));
  const candidatePool = zeroGear.length > 0 ? zeroGear : targetPool;

  const filtered =
    excludeId && candidatePool.length > 1
      ? candidatePool.filter((a) => a.id !== excludeId)
      : candidatePool;

  const finalPool = filtered.length > 0 ? filtered : candidatePool;
  const index = Math.min(finalPool.length - 1, Math.floor(randomFn() * finalPool.length));
  return finalPool[index] ?? null;
}

