import type {
  GroupIdea,
  GroupPoll,
  GroupPollOption,
  GroupQuest,
  GroupSizeFilter,
  HubEnergy,
  HubEnergyFilter,
  HubSetting,
  HubSettingFilter,
  HubTimeFilter,
  VibeCategory,
  WhereLocation,
} from '../types/offscreen';

export interface GroupQuestFilters {
  groupSize: GroupSizeFilter;
  setting: HubSettingFilter;
  timeBucket: HubTimeFilter;
  energy: HubEnergyFilter;
}

export function filterGroupQuests(
  quests: GroupQuest[],
  filters: GroupQuestFilters,
): GroupQuest[] {
  return quests.filter((q) => {
    if (filters.groupSize !== 'all' && !q.groupSizes.includes(filters.groupSize)) {
      return false;
    }
    if (
      filters.setting !== 'Anywhere' &&
      q.setting !== filters.setting &&
      q.setting !== 'Anywhere'
    ) {
      return false;
    }
    if (filters.timeBucket !== 'all' && q.timeBucket !== filters.timeBucket) {
      return false;
    }
    if (filters.energy !== 'all' && q.energy !== filters.energy) {
      return false;
    }
    return true;
  });
}

export function pickRandomGroupQuest(
  quests: GroupQuest[],
  filters: GroupQuestFilters,
  excludeId: string | null = null,
  rng: () => number = Math.random,
): GroupQuest | null {
  const pool = filterGroupQuests(quests, filters);
  if (pool.length === 0) return null;
  if (pool.length === 1) return pool[0];

  const candidates = excludeId ? pool.filter((q) => q.id !== excludeId) : pool;
  const activePool = candidates.length > 0 ? candidates : pool;
  const idx = Math.floor(rng() * activePool.length) % activePool.length;
  return activePool[idx];
}

export function mapHubSettingToWhere(setting: HubSetting): WhereLocation {
  switch (setting) {
    case 'Indoors':
      return 'At Home';
    case 'Backyard / Park':
    case 'Walk / Bike':
      return 'Outside';
    case 'Anywhere':
      return 'With Friends';
  }
}

export function mapHubEnergyToVibe(energy: HubEnergy): VibeCategory {
  switch (energy) {
    case 'Chill':
      return 'Social';
    case 'Creative':
      return 'Creative';
    case 'Competitive':
    case 'Active':
      return 'Active';
  }
}

export interface PollOptionTally {
  option: GroupPollOption;
  votes: number;
  voterUids: string[];
  percentage: number;
  isLeading: boolean;
}

export interface PollTallySummary {
  totalVotes: number;
  optionTallies: PollOptionTally[];
  leadingOption: GroupPollOption | null;
}

export function computePollTallies(poll: GroupPoll): PollTallySummary {
  const optionVoterMap = new Map<string, string[]>();
  for (const opt of poll.options) {
    optionVoterMap.set(opt.id, []);
  }

  let totalVotes = 0;
  for (const [uid, optionId] of Object.entries(poll.votesByUid)) {
    const voters = optionVoterMap.get(optionId);
    if (voters) {
      voters.push(uid);
      totalVotes += 1;
    }
  }

  let maxVotes = 0;
  for (const opt of poll.options) {
    const count = optionVoterMap.get(opt.id)?.length ?? 0;
    if (count > maxVotes) {
      maxVotes = count;
    }
  }

  let leadingOption: GroupPollOption | null = null;
  if (maxVotes > 0) {
    leadingOption =
      poll.options.find((opt) => (optionVoterMap.get(opt.id)?.length ?? 0) === maxVotes) ??
      null;
  }

  const optionTallies: PollOptionTally[] = poll.options.map((opt) => {
    const voterUids = optionVoterMap.get(opt.id) ?? [];
    const votes = voterUids.length;
    const percentage = totalVotes > 0 ? Math.round((votes / totalVotes) * 100) : 0;
    return {
      option: opt,
      votes,
      voterUids,
      percentage,
      isLeading: maxVotes > 0 && votes === maxVotes,
    };
  });

  return {
    totalVotes,
    optionTallies,
    leadingOption,
  };
}

export function resolveWinnerOption(poll: GroupPoll): GroupPollOption | null {
  if (poll.options.length === 0) return null;
  if (poll.winnerOptionId) {
    const locked = poll.options.find((opt) => opt.id === poll.winnerOptionId);
    if (locked) return locked;
  }
  const summary = computePollTallies(poll);
  return summary.leadingOption ?? poll.options[0];
}

const VALID_SETTINGS = new Set<HubSetting>([
  'Indoors',
  'Backyard / Park',
  'Walk / Bike',
  'Anywhere',
]);

const VALID_ENERGIES = new Set<HubEnergy>([
  'Chill',
  'Creative',
  'Competitive',
  'Active',
]);

export function normalizeGroupPoll(id: string, raw: unknown): GroupPoll | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const creatorUid = typeof obj.creatorUid === 'string' ? obj.creatorUid : '';
  const creatorName = typeof obj.creatorName === 'string' ? obj.creatorName : 'Unplugged Friend';
  if (!creatorUid || !Array.isArray(obj.options)) return null;

  const options: GroupPollOption[] = obj.options
    .map((item, idx): GroupPollOption | null => {
      if (!item || typeof item !== 'object') return null;
      const o = item as Record<string, unknown>;
      const title = typeof o.title === 'string' ? o.title.trim() : '';
      if (!title) return null;
      const setting = VALID_SETTINGS.has(o.setting as HubSetting)
        ? (o.setting as HubSetting)
        : 'Anywhere';
      const energy = VALID_ENERGIES.has(o.energy as HubEnergy)
        ? (o.energy as HubEnergy)
        : 'Chill';
      const durationMinutes =
        typeof o.durationMinutes === 'number' && Number.isFinite(o.durationMinutes)
          ? Math.max(5, Math.min(240, Math.round(o.durationMinutes)))
          : 30;
      return {
        id: typeof o.id === 'string' && o.id ? o.id : `opt-${idx}`,
        title,
        setting,
        energy,
        durationMinutes,
      };
    })
    .filter((o): o is GroupPollOption => o !== null);

  if (options.length < 2) return null;

  const participantUids = Array.isArray(obj.participantUids)
    ? obj.participantUids.filter((u): u is string => typeof u === 'string' && u.length > 0)
    : [creatorUid];

  const votesByUid: Record<string, string> = {};
  if (obj.votesByUid && typeof obj.votesByUid === 'object') {
    const validIds = new Set(options.map((o) => o.id));
    for (const [uid, optId] of Object.entries(obj.votesByUid as Record<string, unknown>)) {
      if (typeof optId === 'string' && validIds.has(optId)) {
        votesByUid[uid] = optId;
      }
    }
  }

  return {
    id,
    question:
      typeof obj.question === 'string' && obj.question.trim()
        ? obj.question.trim()
        : 'What should we do together?',
    creatorUid,
    creatorName,
    participantUids,
    options,
    votesByUid,
    status: obj.status === 'locked' ? 'locked' : 'open',
    winnerOptionId: typeof obj.winnerOptionId === 'string' ? obj.winnerOptionId : null,
    createdAt:
      typeof obj.createdAt === 'string' && obj.createdAt
        ? obj.createdAt
        : new Date().toISOString(),
  };
}

export function normalizeGroupIdea(id: string, raw: unknown): GroupIdea | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const title = typeof obj.title === 'string' ? obj.title.trim() : '';
  const authorUid = typeof obj.authorUid === 'string' ? obj.authorUid : '';
  if (!title || !authorUid) return null;

  const setting = VALID_SETTINGS.has(obj.setting as HubSetting)
    ? (obj.setting as HubSetting)
    : 'Anywhere';

  return {
    id,
    title,
    setting,
    durationMinutes:
      typeof obj.durationMinutes === 'number' && Number.isFinite(obj.durationMinutes)
        ? Math.max(5, Math.min(240, Math.round(obj.durationMinutes)))
        : 30,
    authorUid,
    authorName:
      typeof obj.authorName === 'string' && obj.authorName.trim()
        ? obj.authorName.trim()
        : 'Unplugged Friend',
    participantUids: Array.isArray(obj.participantUids)
      ? obj.participantUids.filter((u): u is string => typeof u === 'string' && u.length > 0)
      : [authorUid],
    likedByUids: Array.isArray(obj.likedByUids)
      ? Array.from(
          new Set(obj.likedByUids.filter((u): u is string => typeof u === 'string' && u.length > 0)),
        )
      : [],
    createdAt:
      typeof obj.createdAt === 'string' && obj.createdAt
        ? obj.createdAt
        : new Date().toISOString(),
  };
}
