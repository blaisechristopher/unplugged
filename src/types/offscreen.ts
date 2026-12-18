export type AppTab = 'quest' | 'explore' | 'timer' | 'scrapbook' | 'bucket' | 'friends';
export type ExploreRadiusMiles = 3 | 10 | 30 | 50;
export type GymCategory =
  | 'Park'
  | 'Library'
  | 'Museum'
  | 'Viewpoint'
  | 'Garden'
  | 'Waterfront'
  | 'Trail'
  | 'Nature Reserve';
export type FriendsSubTab = 'friends' | 'leaderboard' | 'hub' | 'meetups';
export type LeaderboardBoard = 'friends' | 'community';
export type LeaderboardSort = 'xp' | 'hours' | 'quests' | 'streak';
export type LeaderboardTimeframe = 'all-time' | 'this-week';

export type GroupSize = '2' | '3-5' | '6+';
export type GroupSizeFilter = 'all' | GroupSize;
export type HubSetting = 'Indoors' | 'Backyard / Park' | 'Walk / Bike' | 'Anywhere';
export type HubSettingFilter = 'Anywhere' | HubSetting;
export type HubTimeBucket = '15m' | '30-45m' | '1h+';
export type HubTimeFilter = 'all' | HubTimeBucket;
export type HubEnergy = 'Chill' | 'Creative' | 'Competitive' | 'Active';
export type HubEnergyFilter = 'all' | HubEnergy;

export type WhereLocation = 'At Home' | 'Outside' | 'With Friends';
export type WhereFilter = 'Anywhere' | WhereLocation;

export type VibeCategory = 'Creative' | 'Outdoors' | 'Social' | 'Cozy Solo' | 'Active';
export type VibeFilter = 'All' | VibeCategory;
export type TimeFilter = 'All' | 'very-quick' | 'quick' | 'standard' | 'deep-dive';

export type BucketCategory = 'Skill to Learn' | 'Book & Media' | 'Neighborhood' | 'Hangout';

export type MoodId = 'calm' | 'energized' | 'inspired' | 'connected' | 'proud';

export interface MoodOption {
  id: MoodId;
  emoji: string;
  label: string;
}

export interface Activity {
  id: string;
  title: string;
  where: WhereLocation;
  vibe: VibeCategory;
  durationMinutes: number;
  isCustom?: boolean;
  createdAt?: string;
}

export interface MemoryEntry {
  id: string;
  activityTitle: string;
  where: WhereLocation;
  vibe: VibeCategory;
  durationMinutes: number;
  mood: MoodId;
  note: string;
  completedAt: string; // ISO string
  isCustomQuest?: boolean;
  coopMeetupId?: string;
  coopFriendUids?: string[];
  coopFriendNames?: string[];
  coopBonusApplied?: boolean;
  gymOsmId?: string;
  gymName?: string;
  gymCategory?: GymCategory;
  gymXpAwarded?: number;
}

export interface BucketItem {
  id: string;
  title: string;
  category: BucketCategory;
  completed: boolean;
  createdAt: string;
  completedAt?: string;
}

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string | null;
  photoURL: string | null;
  isDemo: boolean;
}

export interface OfflineStats {
  totalHours: number;
  totalMinutes: number;
  questsCompleted: number;
  currentStreak: number;
}

export type BadgeId =
  | 'first-step'
  | 'hourglass'
  | 'ten-hour-club'
  | 'twenty-five-hour-club'
  | 'hat-trick'
  | 'unstoppable-week'
  | 'homebody-artist'
  | 'fresh-air-fan'
  | 'squad-goals'
  | 'cozy-soul'
  | 'quest-crafter'
  | 'bucket-lister';

export interface RankDefinition {
  level: number;
  title: string;
  minXp: number;
}

export interface BadgeDefinition {
  id: BadgeId;
  name: string;
  description: string;
  accent: 'sage' | 'terracotta';
}

export interface ProgressionState {
  xp: number;
  level: number;
  unlockedBadges: Partial<Record<BadgeId, string>>; // badgeId -> ISO unlockedAt
}

export interface XpBreakdown {
  timeXp: number;
  questBonusXp: number;
  streakMultiplier: number;
  streakBonusXp: number;
  coopBonusXp: number;
  totalXp: number;
}

export interface QuestEffortMeta {
  tierLabel: 'Very Quick' | 'Quick' | 'Standard' | 'Deep Dive';
  durationLabel: string;
  xpReward: number;
}

export type TimerPresetMinutes = 20 | 45 | 60 | 120 | null; // null = Open-Ended

export interface ActiveSessionGymReward {
  osmId: string;
  gymName: string;
  category: GymCategory;
  xpReward: number;
}

export interface ActiveSession {
  questId: string | null;
  questTitle: string;
  vibe: VibeCategory;
  where: WhereLocation;
  isCustom: boolean;
  goalMinutes: TimerPresetMinutes;
  meetupId?: string;
  gymReward?: ActiveSessionGymReward;
  startedAt: number; // UTC epoch ms
  isPaused: boolean;
  pausedAt: number | null; // UTC epoch ms or null
  totalPausedMs: number;
  updatedAt: number; // UTC epoch ms
}

export interface PersistedWorkspaceState {
  activeTab: AppTab;
  whereFilter: WhereFilter;
  vibeFilter: VibeFilter;
  timeFilter: TimeFilter;
  selectedQuestId: string | null;
  timerQuestId: string | null;
  customSessionTitle: string;
  goalMinutes: TimerPresetMinutes;
  accumulatedSeconds: number;
  isRunning: boolean;
  hasStarted: boolean;
  runStartMs: number | null;
}

export interface LandmarkStamp {
  osmId: string;
  gymName: string;
  category: GymCategory;
  xpAwarded: number;
  note: string;
  stampedAt: string; // ISO string — no coordinates ever saved
}

export interface PersistedUserSnapshot {
  version: 2;
  updatedAt: number;
  customActivities: Activity[];
  memories: MemoryEntry[];
  bucketList: BucketItem[];
  progression: ProgressionState;
  workspace: PersistedWorkspaceState;
  landmarkStamps?: LandmarkStamp[];
}

export interface PublicProfile {
  uid: string;
  displayName: string;
  photoURL: string | null;
  friendCode: string;
  xp: number;
  level: number;
  rankTitle: string;
  totalHours: number;
  questsCompleted: number;
  currentStreak: number;
  weekKey: string;
  weeklyXp: number;
  weeklyMinutes: number;
  weeklyQuests: number;
  unlockedBadges: Partial<Record<BadgeId, string>>;
  updatedAt: number;
}

export type FriendRequestStatus = 'pending' | 'accepted' | 'declined';

export interface FriendRequest {
  id: string;
  fromUid: string;
  toUid: string;
  status: FriendRequestStatus;
  createdAt: string;
}

export interface FriendConnection {
  friendUid: string;
  createdAt: string;
}

export interface FriendWithProfile {
  connection: FriendConnection;
  profile: PublicProfile;
}

export interface GroupQuest {
  id: string;
  title: string;
  description: string;
  groupSizes: GroupSize[];
  setting: HubSetting;
  timeBucket: HubTimeBucket;
  durationMinutes: number;
  energy: HubEnergy;
}

export interface GroupPollOption {
  id: string;
  title: string;
  setting: HubSetting;
  energy: HubEnergy;
  durationMinutes: number;
}

export interface GroupPoll {
  id: string;
  question: string;
  creatorUid: string;
  creatorName: string;
  participantUids: string[];
  options: GroupPollOption[];
  votesByUid: Record<string, string>;
  status: 'open' | 'locked';
  winnerOptionId: string | null;
  createdAt: string;
}

export interface GroupIdea {
  id: string;
  title: string;
  setting: HubSetting;
  durationMinutes: number;
  authorUid: string;
  authorName: string;
  participantUids: string[];
  likedByUids: string[];
  createdAt: string;
}

export type MeetupRsvpStatus = 'going' | 'maybe' | 'declined';
export type MeetupStatus = 'planned' | 'active' | 'completed';

export interface MeetupQuestInfo {
  title: string;
  where: WhereLocation;
  vibe: VibeCategory;
  durationMinutes: number;
  isCustom?: boolean;
}

export interface QuestMeetup {
  id: string;
  hostUid: string;
  hostName: string;
  participantUids: string[];
  rsvps: Record<string, MeetupRsvpStatus>;
  status: MeetupStatus;
  scheduledFor: string | null;
  isRightNow: boolean;
  startedAt: number | null;
  completedAt: string | null;
  durationGoalMinutes: number;
  quest: MeetupQuestInfo;
  note: string;
  createdAt: string;
}

export interface OutpostGym {
  osmId: string;
  name: string;
  category: GymCategory;
  /** Kept strictly in client memory for map rendering & distance calculation only */
  lat: number;
  lng: number;
  distanceMiles: number;
  questPrompt: string;
  suggestedMinutes: number;
  xpReward: number;
  difficultyLabel: 'Easy Stroll' | 'Standard Quest' | 'Expedition';
  isFallback?: boolean;
}

export interface GymPublicRecord {
  osmId: string;
  name: string;
  category: GymCategory;
  totalCheckIns: number;
  topExplorerName: string | null;
  topExplorerUid: string | null;
  updatedAt: number;
}

