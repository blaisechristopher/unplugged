import type {
  BadgeId,
  FriendRequest,
  LeaderboardSort,
  LeaderboardTimeframe,
  MemoryEntry,
  OfflineStats,
  ProgressionState,
  PublicProfile,
  UserProfile,
} from '../types/offscreen';
import { calculateSessionXp, getRankProgress } from './offscreenLogic';

const FRIEND_CODE_ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';

/**
 * Generates an ISO 8601 week key such as "2026-W51" based on local calendar date.
 */
export function getIsoWeekKey(date: Date = new Date()): string {
  const target = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const dayNum = target.getDay() || 7; // Sunday = 7, Monday = 1
  target.setDate(target.getDate() + 4 - dayNum); // Nearest Thursday decides ISO year
  const isoYear = target.getFullYear();
  const yearStart = new Date(isoYear, 0, 1);
  const diffDays = Math.floor((target.getTime() - yearStart.getTime()) / 86_400_000);
  const weekNum = Math.ceil((diffDays + 1) / 7);
  return `${isoYear}-W${String(weekNum).padStart(2, '0')}`;
}

export function computeWeeklyProfileMetrics(
  memories: MemoryEntry[],
  currentStreak: number,
  now: Date = new Date(),
): {
  weekKey: string;
  weeklyXp: number;
  weeklyMinutes: number;
  weeklyQuests: number;
} {
  const weekKey = getIsoWeekKey(now);
  let weeklyXp = 0;
  let weeklyMinutes = 0;
  let weeklyQuests = 0;

  for (const mem of memories) {
    const completedDate = new Date(mem.completedAt);
    if (Number.isNaN(completedDate.getTime())) continue;
    if (getIsoWeekKey(completedDate) === weekKey) {
      const isCoop = Boolean(
        mem.coopBonusApplied || (mem.coopFriendUids && mem.coopFriendUids.length > 0),
      );
      weeklyMinutes += Math.max(0, Math.round(mem.durationMinutes));
      weeklyXp += calculateSessionXp(mem.durationMinutes, currentStreak, isCoop).totalXp;
      weeklyQuests += 1;
    }
  }

  return { weekKey, weeklyXp, weeklyMinutes, weeklyQuests };
}

/**
 * Generates a short, readable, deterministic shareable Friend Code (e.g. UNP-4K92)
 * derived from the user's UID so it stays consistent across sessions and devices.
 */
export function deriveFriendCode(uid: string): string {
  const clean = uid.trim() || 'demo-explorer';
  let h1 = 2166136261;
  let h2 = 3735928559;
  for (let i = 0; i < clean.length; i += 1) {
    const c = clean.charCodeAt(i);
    h1 ^= c;
    h1 = Math.imul(h1, 16777619);
    h2 ^= c + i * 31;
    h2 = Math.imul(h2, 2246822519);
  }
  const len = FRIEND_CODE_ALPHABET.length;
  const i1 = (h1 >>> 0) % len;
  const i2 = (((h1 >>> 8) ^ (h2 >>> 0)) >>> 0) % len;
  const i3 = (((h2 >>> 8) ^ (h1 >>> 16)) >>> 0) % len;
  const i4 = (((h1 >>> 16) + (h2 >>> 16)) >>> 0) % len;
  const c1 = FRIEND_CODE_ALPHABET[i1] || FRIEND_CODE_ALPHABET[0];
  const c2 = FRIEND_CODE_ALPHABET[i2] || FRIEND_CODE_ALPHABET[1];
  const c3 = FRIEND_CODE_ALPHABET[i3] || FRIEND_CODE_ALPHABET[2];
  const c4 = FRIEND_CODE_ALPHABET[i4] || FRIEND_CODE_ALPHABET[3];
  return `UNP-${c1}${c2}${c3}${c4}`;
}

export function normalizeFriendCodeInput(raw: string): string {
  const cleaned = raw.trim().toUpperCase().replace(/[^A-Z0-9-]/g, '');
  const noHyphen = cleaned.replace(/-/g, '');
  if (/^UNP[A-Z0-9]{4}$/.test(noHyphen)) {
    return `UNP-${noHyphen.slice(3)}`;
  }
  if (/^[A-Z0-9]{4}$/.test(noHyphen)) {
    return `UNP-${noHyphen}`;
  }
  return cleaned;
}

export function isValidFriendCode(code: string): boolean {
  return /^UNP-[A-Z0-9]{4}$/.test(code);
}

export function looksLikeFriendCode(raw: string): boolean {
  const trimmed = raw.trim().toUpperCase();
  const normalized = normalizeFriendCodeInput(trimmed);
  if (/^UNP-[A-Z0-9]{4}$/.test(trimmed) || /^UNP[A-Z0-9]{4}$/.test(trimmed.replace(/\s+/g, ''))) {
    return true;
  }
  return /^[A-Z0-9]{4}$/.test(trimmed) && isValidFriendCode(normalized);
}

/**
 * Builds a strictly non-private PublicProfile payload (no email, no private memory notes).
 */
export function buildPublicProfilePayload(params: {
  user: UserProfile;
  progression: ProgressionState;
  stats: OfflineStats;
  memories?: MemoryEntry[];
  existingFriendCode?: string;
  updatedAt?: number;
  now?: Date;
}): PublicProfile {
  const {
    user,
    progression,
    stats,
    memories = [],
    existingFriendCode,
    updatedAt = Date.now(),
    now = new Date(),
  } = params;
  const rankInfo = getRankProgress(progression.xp);
  const weekly = computeWeeklyProfileMetrics(memories, stats.currentStreak, now);

  const safeBadges: Partial<Record<BadgeId, string>> = {};
  for (const [k, v] of Object.entries(progression.unlockedBadges)) {
    if (typeof v === 'string' && v) {
      safeBadges[k as BadgeId] = v;
    }
  }

  return {
    uid: user.uid,
    displayName: user.displayName.trim() || 'Unplugged Explorer',
    photoURL: user.photoURL ?? null,
    friendCode: existingFriendCode || deriveFriendCode(user.uid),
    xp: Math.max(0, Math.floor(progression.xp)),
    level: rankInfo.currentRank.level,
    rankTitle: rankInfo.currentRank.title,
    totalHours: stats.totalHours,
    questsCompleted: stats.questsCompleted,
    currentStreak: stats.currentStreak,
    weekKey: weekly.weekKey,
    weeklyXp: weekly.weeklyXp,
    weeklyMinutes: weekly.weeklyMinutes,
    weeklyQuests: weekly.weeklyQuests,
    unlockedBadges: safeBadges,
    updatedAt,
  };
}

export function normalizePublicProfile(
  uid: string,
  raw: unknown,
  currentWeekKey: string = getIsoWeekKey(),
): PublicProfile | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const displayName = typeof obj.displayName === 'string' ? obj.displayName.trim() : '';
  if (!displayName) return null;

  const xp = typeof obj.xp === 'number' && Number.isFinite(obj.xp) ? Math.max(0, Math.floor(obj.xp)) : 0;
  const rankInfo = getRankProgress(xp);
  const safeBadges: Partial<Record<BadgeId, string>> = {};
  if (obj.unlockedBadges && typeof obj.unlockedBadges === 'object') {
    for (const [k, v] of Object.entries(obj.unlockedBadges as Record<string, unknown>)) {
      if (typeof v === 'string' && v) {
        safeBadges[k as BadgeId] = v;
      }
    }
  }

  const rawWeekKey = typeof obj.weekKey === 'string' ? obj.weekKey : '';
  const isCurrentWeek = rawWeekKey === currentWeekKey;

  const parsedCode =
    typeof obj.friendCode === 'string' && obj.friendCode
      ? normalizeFriendCodeInput(obj.friendCode)
      : '';
  const safeFriendCode = isValidFriendCode(parsedCode) ? parsedCode : deriveFriendCode(uid);

  return {
    uid: typeof obj.uid === 'string' && obj.uid ? obj.uid : uid,
    displayName,
    photoURL: typeof obj.photoURL === 'string' ? obj.photoURL : null,
    friendCode: safeFriendCode,
    xp,
    level:
      typeof obj.level === 'number' && Number.isFinite(obj.level)
        ? Math.max(1, Math.floor(obj.level))
        : rankInfo.currentRank.level,
    rankTitle:
      typeof obj.rankTitle === 'string' && obj.rankTitle
        ? obj.rankTitle
        : rankInfo.currentRank.title,
    totalHours:
      typeof obj.totalHours === 'number' && Number.isFinite(obj.totalHours)
        ? Math.max(0, obj.totalHours)
        : 0,
    questsCompleted:
      typeof obj.questsCompleted === 'number' && Number.isFinite(obj.questsCompleted)
        ? Math.max(0, Math.floor(obj.questsCompleted))
        : 0,
    currentStreak:
      typeof obj.currentStreak === 'number' && Number.isFinite(obj.currentStreak)
        ? Math.max(0, Math.floor(obj.currentStreak))
        : 0,
    weekKey: isCurrentWeek ? rawWeekKey : currentWeekKey,
    weeklyXp:
      isCurrentWeek && typeof obj.weeklyXp === 'number' && Number.isFinite(obj.weeklyXp)
        ? Math.max(0, Math.floor(obj.weeklyXp))
        : 0,
    weeklyMinutes:
      isCurrentWeek && typeof obj.weeklyMinutes === 'number' && Number.isFinite(obj.weeklyMinutes)
        ? Math.max(0, Math.round(obj.weeklyMinutes))
        : 0,
    weeklyQuests:
      isCurrentWeek && typeof obj.weeklyQuests === 'number' && Number.isFinite(obj.weeklyQuests)
        ? Math.max(0, Math.floor(obj.weeklyQuests))
        : 0,
    unlockedBadges: safeBadges,
    updatedAt:
      typeof obj.updatedAt === 'number' && Number.isFinite(obj.updatedAt) ? obj.updatedAt : 0,
  };
}

export function searchPublicProfiles(
  profiles: PublicProfile[],
  rawQuery: string,
  currentUid: string,
): PublicProfile[] {
  const trimmed = rawQuery.trim();
  if (trimmed.length < 2) return [];

  const normalizedCode = normalizeFriendCodeInput(trimmed);
  const rawUpper = trimmed.toUpperCase().replace(/\s+/g, '');
  const lowerNameQuery = trimmed.toLowerCase();

  return profiles
    .filter((p) => p.uid !== currentUid)
    .filter((p) => {
      const profileCode = p.friendCode.toUpperCase();
      if (profileCode === normalizedCode || profileCode === rawUpper) {
        return true;
      }
      if (rawUpper.length >= 4 && profileCode.replace('-', '') === rawUpper.replace('-', '')) {
        return true;
      }
      return p.displayName.toLowerCase().includes(lowerNameQuery);
    })
    .sort((a, b) => {
      const aExactCode = a.friendCode.toUpperCase() === normalizedCode ? 1 : 0;
      const bExactCode = b.friendCode.toUpperCase() === normalizedCode ? 1 : 0;
      if (aExactCode !== bExactCode) return bExactCode - aExactCode;

      const aExactName = a.displayName.toLowerCase() === lowerNameQuery ? 1 : 0;
      const bExactName = b.displayName.toLowerCase() === lowerNameQuery ? 1 : 0;
      if (aExactName !== bExactName) return bExactName - aExactName;

      return b.xp - a.xp;
    });
}

export function buildFriendRequestId(fromUid: string, toUid: string): string {
  return `${fromUid}__${toUid}`;
}

export type FriendshipRelation =
  | 'self'
  | 'friend'
  | 'incoming_pending'
  | 'sent_pending'
  | 'none';

export function getFriendshipRelation(
  targetUid: string,
  currentUid: string,
  friendUids: Set<string> | string[],
  incomingPending: FriendRequest[],
  sentPending: FriendRequest[],
): FriendshipRelation {
  if (targetUid === currentUid) return 'self';
  const friendSet = Array.isArray(friendUids) ? new Set(friendUids) : friendUids;
  if (friendSet.has(targetUid)) return 'friend';
  if (incomingPending.some((r) => r.status === 'pending' && r.fromUid === targetUid)) {
    return 'incoming_pending';
  }
  if (sentPending.some((r) => r.status === 'pending' && r.toUid === targetUid)) {
    return 'sent_pending';
  }
  return 'none';
}

export function getInitials(displayName: string): string {
  const parts = displayName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'U';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export interface RankedProfileEntry {
  rank: number;
  profile: PublicProfile;
  value: number;
  formattedValue: string;
}

export function getLeaderboardMetricValue(
  profile: PublicProfile,
  sort: LeaderboardSort,
  timeframe: LeaderboardTimeframe,
  currentWeekKey: string = getIsoWeekKey(),
): number {
  const sameWeek = profile.weekKey === currentWeekKey;
  if (timeframe === 'this-week') {
    switch (sort) {
      case 'xp':
        return sameWeek ? profile.weeklyXp : 0;
      case 'hours':
        return sameWeek ? Math.round((profile.weeklyMinutes / 60) * 10) / 10 : 0;
      case 'quests':
        return sameWeek ? profile.weeklyQuests : 0;
      case 'streak':
        return profile.currentStreak;
    }
  }

  switch (sort) {
    case 'xp':
      return profile.xp;
    case 'hours':
      return profile.totalHours;
    case 'quests':
      return profile.questsCompleted;
    case 'streak':
      return profile.currentStreak;
  }
}

export function formatLeaderboardMetricValue(
  value: number,
  sort: LeaderboardSort,
): string {
  switch (sort) {
    case 'xp':
      return `${Math.round(value).toLocaleString()} XP`;
    case 'hours':
      return `${value.toFixed(1)}h`;
    case 'quests': {
      const q = Math.round(value);
      return `${q} ${q === 1 ? 'quest' : 'quests'}`;
    }
    case 'streak': {
      const d = Math.round(value);
      return `${d} ${d === 1 ? 'day' : 'days'}`;
    }
  }
}

export function rankLeaderboardProfiles(
  profiles: PublicProfile[],
  sort: LeaderboardSort,
  timeframe: LeaderboardTimeframe,
  currentWeekKey: string = getIsoWeekKey(),
  limitCount = 50,
): RankedProfileEntry[] {
  const uniqueByUid = new Map<string, PublicProfile>();
  for (const p of profiles) {
    uniqueByUid.set(p.uid, p);
  }

  return Array.from(uniqueByUid.values())
    .map((profile) => {
      const value = getLeaderboardMetricValue(profile, sort, timeframe, currentWeekKey);
      return {
        profile,
        value,
        formattedValue: formatLeaderboardMetricValue(value, sort),
      };
    })
    .sort((a, b) => {
      if (b.value !== a.value) return b.value - a.value;
      if (b.profile.xp !== a.profile.xp) return b.profile.xp - a.profile.xp;
      if (b.profile.questsCompleted !== a.profile.questsCompleted) {
        return b.profile.questsCompleted - a.profile.questsCompleted;
      }
      return a.profile.displayName.localeCompare(b.profile.displayName);
    })
    .slice(0, limitCount)
    .map((entry, idx) => ({
      rank: idx + 1,
      ...entry,
    }));
}
