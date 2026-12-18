import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  BookmarkPlus,
  Check,
  Lock,
  Play,
  Plus,
  RotateCcw,
  Shuffle,
  ThumbsUp,
  Trash2,
  Users,
  Vote,
} from 'lucide-react';
import { GROUP_QUESTS } from '../data/groupQuests';
import type {
  FriendWithProfile,
  GroupIdea,
  GroupPoll,
  GroupPollOption,
  GroupQuest,
  GroupSizeFilter,
  HubEnergyFilter,
  HubSetting,
  HubSettingFilter,
  HubTimeFilter,
  MeetupQuestInfo,
  PublicProfile,
  VibeCategory,
  WhereLocation,
} from '../types/offscreen';
import { getInitials } from '../utils/friendsLogic';
import {
  computePollTallies,
  filterGroupQuests,
  mapHubEnergyToVibe,
  mapHubSettingToWhere,
  pickRandomGroupQuest,
  resolveWinnerOption,
} from '../utils/hubLogic';
import {
  getStaggerDelay,
  PIXEL_EASE,
  PIXEL_HOVER,
  PIXEL_SPRING,
  PIXEL_TAP,
} from '../utils/motion';
import { formatJournalDate } from '../utils/offscreenLogic';
import { AnimatedNumber } from './MotionPrimitives';

export interface LaunchGroupQuestPayload {
  title: string;
  where: WhereLocation;
  vibe: VibeCategory;
  durationMinutes: number;
}

interface HubViewProps {
  ownProfile: PublicProfile;
  isDemo: boolean;
  friends: FriendWithProfile[];
  polls: GroupPoll[];
  ideas: GroupIdea[];
  onCreatePoll: (question: string, options: GroupPollOption[]) => Promise<void>;
  onVotePoll: (pollId: string, optionId: string) => Promise<void>;
  onLockPollWinner: (pollId: string, winnerOptionId: string) => Promise<void>;
  onDeletePoll: (pollId: string) => Promise<void>;
  onAddIdea: (title: string, setting: HubSetting, durationMinutes?: number) => Promise<void>;
  onToggleIdeaLike: (ideaId: string, currentlyLiked: boolean) => Promise<void>;
  onDeleteIdea: (ideaId: string) => Promise<void>;
  onLaunchQuestSession: (payload: LaunchGroupQuestPayload) => void;
  onStartTogether: (quest: MeetupQuestInfo) => void;
}

const SIZE_OPTIONS: { id: GroupSizeFilter; label: string }[] = [
  { id: 'all', label: 'Any Size' },
  { id: '2', label: '2 People' },
  { id: '3-5', label: '3 to 5 Friends' },
  { id: '6+', label: 'Big Group (6+)' },
];

const SETTING_OPTIONS: { id: HubSettingFilter; label: string }[] = [
  { id: 'Anywhere', label: 'Anywhere' },
  { id: 'Indoors', label: 'Indoors' },
  { id: 'Backyard / Park', label: 'Backyard / Park' },
  { id: 'Walk / Bike', label: 'Walk / Bike' },
];

const TIME_OPTIONS: { id: HubTimeFilter; label: string }[] = [
  { id: 'all', label: 'Any Time' },
  { id: '15m', label: '15m' },
  { id: '30-45m', label: '30 to 45m' },
  { id: '1h+', label: '1h+' },
];

const ENERGY_OPTIONS: { id: HubEnergyFilter; label: string }[] = [
  { id: 'all', label: 'Any Energy' },
  { id: 'Chill', label: 'Chill' },
  { id: 'Creative', label: 'Creative' },
  { id: 'Competitive', label: 'Competitive' },
  { id: 'Active', label: 'Active' },
];

const IDEA_SETTING_OPTIONS: HubSetting[] = [
  'Backyard / Park',
  'Indoors',
  'Walk / Bike',
  'Anywhere',
];

function formatGroupSizeSummary(sizes: GroupQuest['groupSizes']): string {
  if (sizes.length === 3) return '2 to 6+ friends';
  const labels = sizes.map((s) =>
    s === '2' ? '2 people' : s === '3-5' ? '3 to 5 friends' : '6+ group',
  );
  return labels.join(' · ');
}

function toPollOption(q: GroupQuest, index: number): GroupPollOption {
  return {
    id: `opt-${Date.now()}-${index}-${q.id}`,
    title: q.title,
    setting: q.setting,
    energy: q.energy,
    durationMinutes: q.durationMinutes,
  };
}

export const HubView: React.FC<HubViewProps> = ({
  ownProfile,
  isDemo,
  friends,
  polls,
  ideas,
  onCreatePoll,
  onVotePoll,
  onLockPollWinner,
  onDeletePoll,
  onAddIdea,
  onToggleIdeaLike,
  onDeleteIdea,
  onLaunchQuestSession,
  onStartTogether,
}) => {
  // 1. Group Quest Finder state
  const [groupSize, setGroupSize] = useState<GroupSizeFilter>('all');
  const [settingFilter, setSettingFilter] = useState<HubSettingFilter>('Anywhere');
  const [timeFilter, setTimeFilter] = useState<HubTimeFilter>('all');
  const [energyFilter, setEnergyFilter] = useState<HubEnergyFilter>('all');
  const [pickedQuestId, setPickedQuestId] = useState<string | null>(GROUP_QUESTS[0]?.id ?? null);
  const [spinNonce, setSpinNonce] = useState(0);
  const [finderFeedback, setFinderFeedback] = useState<string | null>(null);

  // 2. Quick Poll creator state
  const [isCreatingPoll, setIsCreatingPoll] = useState(false);
  const [pollQuestion, setPollQuestion] = useState('What should we do right now?');
  const [draftCandidates, setDraftCandidates] = useState<GroupQuest[]>(() => [
    GROUP_QUESTS[16],
    GROUP_QUESTS[29],
    GROUP_QUESTS[1],
  ].filter(Boolean));
  const [pollBusyId, setPollBusyId] = useState<string | null>(null);
  const [pollError, setPollError] = useState<string | null>(null);

  // 3. Shared Group Ideas Board state
  const [ideaTitle, setIdeaTitle] = useState('');
  const [ideaSetting, setIdeaSetting] = useState<HubSetting>('Backyard / Park');
  const [ideaSubmitting, setIdeaSubmitting] = useState(false);
  const [ideaError, setIdeaError] = useState<string | null>(null);
  const [busyIdeaId, setBusyIdeaId] = useState<string | null>(null);

  const filters = useMemo(
    () => ({
      groupSize,
      setting: settingFilter,
      timeBucket: timeFilter,
      energy: energyFilter,
    }),
    [groupSize, settingFilter, timeFilter, energyFilter],
  );

  const matchingQuests = useMemo(
    () => filterGroupQuests(GROUP_QUESTS, filters),
    [filters],
  );

  const activeQuest = useMemo(() => {
    if (pickedQuestId) {
      const found = matchingQuests.find((q) => q.id === pickedQuestId);
      if (found) return found;
    }
    return matchingQuests[0] ?? null;
  }, [matchingQuests, pickedQuestId]);

  const hasActiveFilters =
    groupSize !== 'all' ||
    settingFilter !== 'Anywhere' ||
    timeFilter !== 'all' ||
    energyFilter !== 'all';

  const profilesByUid = useMemo(() => {
    const map: Record<string, PublicProfile> = {
      [ownProfile.uid]: ownProfile,
    };
    for (const f of friends) {
      map[f.connection.friendUid] = f.profile;
    }
    return map;
  }, [ownProfile, friends]);

  const handlePickForUs = () => {
    const next = pickRandomGroupQuest(GROUP_QUESTS, filters, activeQuest?.id ?? null);
    if (next) {
      setPickedQuestId(next.id);
      setSpinNonce((n) => n + 1);
      setFinderFeedback(null);
    }
  };

  const handleResetFinder = () => {
    setGroupSize('all');
    setSettingFilter('Anywhere');
    setTimeFilter('all');
    setEnergyFilter('all');
    setSpinNonce((n) => n + 1);
    const next = pickRandomGroupQuest(
      GROUP_QUESTS,
      { groupSize: 'all', setting: 'Anywhere', timeBucket: 'all', energy: 'all' },
      activeQuest?.id ?? null,
    );
    if (next) setPickedQuestId(next.id);
  };

  const handleAddQuestToPollDraft = (quest: GroupQuest) => {
    setIsCreatingPoll(true);
    setDraftCandidates((prev) => {
      if (prev.some((q) => q.id === quest.id)) {
        setFinderFeedback('Already in your poll lineup');
        return prev;
      }
      const next = prev.length >= 3 ? [...prev.slice(1), quest] : [...prev, quest];
      setFinderFeedback(`Added to Poll (${next.length}/3)`);
      return next;
    });
    window.setTimeout(() => setFinderFeedback(null), 2200);
  };

  const handleSaveQuestToBoard = async (quest: GroupQuest) => {
    try {
      setIdeaError(null);
      await onAddIdea(quest.title, quest.setting, quest.durationMinutes);
      setFinderFeedback('Saved to Group Ideas Board');
      window.setTimeout(() => setFinderFeedback(null), 2200);
    } catch (err) {
      setIdeaError(err instanceof Error ? err.message : 'Could not save idea.');
    }
  };

  const handleShufflePollDraft = () => {
    const source = matchingQuests.length >= 3 ? matchingQuests : GROUP_QUESTS;
    const shuffled = [...source].sort(() => Math.random() - 0.5).slice(0, 3);
    setDraftCandidates(shuffled);
    setPollError(null);
  };

  const handleSubmitCreatePoll = async (e: React.FormEvent) => {
    e.preventDefault();
    if (draftCandidates.length !== 3) {
      setPollError('Pick 3 candidate quests to start a Group Poll.');
      return;
    }
    try {
      setPollBusyId('create');
      setPollError(null);
      const options = draftCandidates.map((q, idx) => toPollOption(q, idx));
      await onCreatePoll(pollQuestion.trim() || 'What should we do right now?', options);
      setIsCreatingPoll(false);
    } catch (err) {
      setPollError(err instanceof Error ? err.message : 'Could not create poll.');
    } finally {
      setPollBusyId(null);
    }
  };

  const handleVote = async (pollId: string, optionId: string) => {
    try {
      setPollBusyId(pollId);
      setPollError(null);
      await onVotePoll(pollId, optionId);
    } catch (err) {
      setPollError(err instanceof Error ? err.message : 'Could not record vote.');
    } finally {
      setPollBusyId(null);
    }
  };

  const handleLockWinner = async (poll: GroupPoll) => {
    const winner = resolveWinnerOption(poll);
    if (!winner) return;
    try {
      setPollBusyId(poll.id);
      setPollError(null);
      await onLockPollWinner(poll.id, winner.id);
      onLaunchQuestSession({
        title: winner.title,
        where: mapHubSettingToWhere(winner.setting),
        vibe: mapHubEnergyToVibe(winner.energy),
        durationMinutes: winner.durationMinutes,
      });
    } catch (err) {
      setPollError(err instanceof Error ? err.message : 'Could not lock poll winner.');
    } finally {
      setPollBusyId(null);
    }
  };

  const handleAddIdeaSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = ideaTitle.trim();
    if (clean.length < 3) {
      setIdeaError('Write a short hangout idea first (at least 3 characters).');
      return;
    }
    try {
      setIdeaSubmitting(true);
      setIdeaError(null);
      await onAddIdea(clean, ideaSetting, 45);
      setIdeaTitle('');
    } catch (err) {
      setIdeaError(err instanceof Error ? err.message : 'Could not post idea.');
    } finally {
      setIdeaSubmitting(false);
    }
  };

  const handleToggleLike = async (idea: GroupIdea) => {
    const liked = idea.likedByUids.includes(ownProfile.uid);
    try {
      setBusyIdeaId(idea.id);
      await onToggleIdeaLike(idea.id, liked);
    } finally {
      setBusyIdeaId(null);
    }
  };

  return (
    <div className="space-y-8">
      {/* 1. Group Quest Finder ("What Should We Do?") */}
      <div
        data-testid="hub-quest-finder"
        className="space-y-4"
      >
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h2 className="font-editorial text-2xl font-semibold text-[#1C1B18]">
              What Should We Do?
            </h2>
            <p className="text-xs sm:text-sm text-[#6E6A63]">
              All-ages, free, zero-car hangouts you and your friends can start right now.
            </p>
          </div>
          <span className="text-xs font-medium text-[#6E6A63] tabular-nums" data-testid="hub-matching-count">
            <AnimatedNumber value={matchingQuests.length} /> matching{' '}
            {matchingQuests.length === 1 ? 'quest' : 'quests'}
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Left: 4-axis Group Quest Filters */}
          <div className="lg:col-span-5 bg-white border border-[#E8E4DC] rounded-2xl p-5 sm:p-6 shadow-[0_2px_12px_rgba(28,27,24,0.04)] space-y-4">
            {/* Group Size */}
            <div className="space-y-2">
              <span className="block text-xs font-semibold text-[#6E6A63] tracking-wide">
                Group Size
              </span>
              <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter by group size">
                {SIZE_OPTIONS.map((opt) => {
                  const active = groupSize === opt.id;
                  return (
                    <motion.button
                      key={opt.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setGroupSize(opt.id)}
                      whileTap={PIXEL_TAP}
                      transition={PIXEL_SPRING}
                      className={`relative min-h-[40px] px-3 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap cursor-pointer transition-colors ${
                        active
                          ? 'text-[#FAF8F5]'
                          : 'bg-[#FAF8F5] text-[#6E6A63] hover:text-[#1C1B18] border border-[#E8E4DC]'
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="hub-size-pill"
                          transition={PIXEL_SPRING}
                          className="absolute inset-0 rounded-xl bg-[#1C1B18]"
                          aria-hidden="true"
                        />
                      )}
                      <span className="relative z-10">{opt.label}</span>
                    </motion.button>
                  );
                })}
              </div>
            </div>

            {/* Setting */}
            <div className="space-y-2 pt-3 border-t border-[#E8E4DC]">
              <span className="block text-xs font-semibold text-[#6E6A63] tracking-wide">
                Setting
              </span>
              <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter by setting">
                {SETTING_OPTIONS.map((opt) => {
                  const active = settingFilter === opt.id;
                  return (
                    <motion.button
                      key={opt.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setSettingFilter(opt.id)}
                      whileTap={PIXEL_TAP}
                      transition={PIXEL_SPRING}
                      className={`relative min-h-[40px] px-3 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap cursor-pointer transition-colors ${
                        active
                          ? 'text-white'
                          : 'bg-[#FAF8F5] text-[#6E6A63] hover:text-[#1C1B18] border border-[#E8E4DC]'
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="hub-setting-pill"
                          transition={PIXEL_SPRING}
                          className="absolute inset-0 rounded-xl bg-[#2D4F3E]"
                          aria-hidden="true"
                        />
                      )}
                      <span className="relative z-10">{opt.label}</span>
                    </motion.button>
                  );
                })}
              </div>
            </div>

            {/* Time */}
            <div className="space-y-2 pt-3 border-t border-[#E8E4DC]">
              <span className="block text-xs font-semibold text-[#6E6A63] tracking-wide">
                Time
              </span>
              <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter by time">
                {TIME_OPTIONS.map((opt) => {
                  const active = timeFilter === opt.id;
                  return (
                    <motion.button
                      key={opt.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setTimeFilter(opt.id)}
                      whileTap={PIXEL_TAP}
                      transition={PIXEL_SPRING}
                      className={`relative min-h-[40px] px-3 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap cursor-pointer transition-colors ${
                        active
                          ? 'text-white'
                          : 'bg-[#FAF8F5] text-[#6E6A63] hover:text-[#1C1B18] border border-[#E8E4DC]'
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="hub-time-pill"
                          transition={PIXEL_SPRING}
                          className="absolute inset-0 rounded-xl bg-[#D96B43]"
                          aria-hidden="true"
                        />
                      )}
                      <span className="relative z-10">{opt.label}</span>
                    </motion.button>
                  );
                })}
              </div>
            </div>

            {/* Energy */}
            <div className="space-y-2 pt-3 border-t border-[#E8E4DC]">
              <div className="flex items-center justify-between gap-2">
                <span className="block text-xs font-semibold text-[#6E6A63] tracking-wide">
                  Energy
                </span>
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={handleResetFinder}
                    className="text-xs font-medium text-[#D96B43] hover:underline inline-flex items-center gap-1 cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Reset</span>
                  </button>
                )}
              </div>
              <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter by energy">
                {ENERGY_OPTIONS.map((opt) => {
                  const active = energyFilter === opt.id;
                  return (
                    <motion.button
                      key={opt.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setEnergyFilter(opt.id)}
                      whileTap={PIXEL_TAP}
                      transition={PIXEL_SPRING}
                      className={`relative min-h-[40px] px-3 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap cursor-pointer transition-colors ${
                        active
                          ? 'text-[#FAF8F5]'
                          : 'bg-[#FAF8F5] text-[#6E6A63] hover:text-[#1C1B18] border border-[#E8E4DC]'
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="hub-energy-pill"
                          transition={PIXEL_SPRING}
                          className="absolute inset-0 rounded-xl bg-[#1C1B18]"
                          aria-hidden="true"
                        />
                      )}
                      <span className="relative z-10">{opt.label}</span>
                    </motion.button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right: Spin / Slide Picked Quest Card */}
          <motion.div
            whileHover={{ y: -2 }}
            animate={
              spinNonce > 0
                ? {
                    borderColor: ['#D96B43', '#E8E4DC'],
                    boxShadow: [
                      '0 10px 30px rgba(217,107,67,0.14)',
                      '0 6px 24px rgba(28,27,24,0.05)',
                    ],
                  }
                : undefined
            }
            transition={
              spinNonce > 0 ? { duration: 0.45, ease: PIXEL_EASE } : PIXEL_SPRING
            }
            style={{ perspective: 900 }}
            className="lg:col-span-7 bg-white border border-[#E8E4DC] rounded-2xl p-6 sm:p-7 shadow-[0_6px_24px_rgba(28,27,24,0.05)] flex flex-col justify-between gap-6 overflow-hidden"
          >
            {activeQuest ? (
              <>
                <AnimatePresence mode="wait" initial={false}>
                  <motion.div
                    key={`${activeQuest.id}-${spinNonce}`}
                    initial={{ opacity: 0, y: 16, rotateX: -8, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, rotateX: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -10, rotateX: 6, scale: 0.97 }}
                    transition={PIXEL_SPRING}
                    className="space-y-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#6E6A63]">
                      <div className="flex flex-wrap items-center gap-2 font-medium">
                        <span>{activeQuest.setting}</span>
                        <span aria-hidden="true">·</span>
                        <span>{activeQuest.energy}</span>
                        <span aria-hidden="true">·</span>
                        <span>{formatGroupSizeSummary(activeQuest.groupSizes)}</span>
                      </div>
                      <span className="font-semibold text-[#D96B43] tabular-nums whitespace-nowrap">
                        {activeQuest.durationMinutes} min · Free · Zero Car
                      </span>
                    </div>

                    <h3
                      data-testid="hub-picked-quest-title"
                      className="font-editorial text-2xl sm:text-3xl leading-[1.22] text-[#1C1B18]"
                      style={{ textWrap: 'balance' }}
                    >
                      {activeQuest.title}
                    </h3>

                    <p className="text-sm sm:text-base text-[#6E6A63] leading-relaxed">
                      {activeQuest.description}
                    </p>
                  </motion.div>
                </AnimatePresence>

                <div className="space-y-3 pt-4 border-t border-[#E8E4DC]">
                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                    <motion.button
                      type="button"
                      onClick={handlePickForUs}
                      data-testid="pick-for-us-btn"
                      whileHover={PIXEL_HOVER}
                      whileTap={PIXEL_TAP}
                      transition={PIXEL_SPRING}
                      className="min-h-[48px] px-5 py-3 rounded-xl bg-[#D96B43] hover:bg-[#c55d37] text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer flex-1"
                    >
                      <motion.span
                        animate={{ rotate: spinNonce * 180 }}
                        transition={PIXEL_SPRING}
                        className="inline-flex items-center justify-center"
                      >
                        <Shuffle className="w-4 h-4" />
                      </motion.span>
                      <span>Pick For Us</span>
                    </motion.button>

                    <motion.button
                      type="button"
                      onClick={() =>
                        onLaunchQuestSession({
                          title: activeQuest.title,
                          where: mapHubSettingToWhere(activeQuest.setting),
                          vibe: mapHubEnergyToVibe(activeQuest.energy),
                          durationMinutes: activeQuest.durationMinutes,
                        })
                      }
                      whileHover={PIXEL_HOVER}
                      whileTap={PIXEL_TAP}
                      transition={PIXEL_SPRING}
                      className="min-h-[48px] px-5 py-3 rounded-xl bg-[#2D4F3E] hover:bg-[#233f31] text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer flex-1"
                    >
                      <Play className="w-4 h-4" />
                      <span>Start Quest</span>
                    </motion.button>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex flex-wrap items-center gap-2">
                      <motion.button
                        type="button"
                        onClick={() =>
                          onStartTogether({
                            title: activeQuest.title,
                            where: mapHubSettingToWhere(activeQuest.setting),
                            vibe: mapHubEnergyToVibe(activeQuest.energy),
                            durationMinutes: activeQuest.durationMinutes,
                          })
                        }
                        data-testid="hub-start-together-btn"
                        whileTap={PIXEL_TAP}
                        transition={PIXEL_SPRING}
                        className="min-h-[40px] px-3 py-1.5 rounded-xl bg-[#FAF8F5] hover:bg-[#EFEAE0] border border-[#E8E4DC] text-[#1C1B18] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Users className="w-3.5 h-3.5 text-[#D96B43]" />
                        <span>Start Together</span>
                      </motion.button>

                      <motion.button
                        type="button"
                        onClick={() => handleAddQuestToPollDraft(activeQuest)}
                        whileTap={PIXEL_TAP}
                        transition={PIXEL_SPRING}
                        className="min-h-[40px] px-3 py-1.5 rounded-xl bg-[#FAF8F5] hover:bg-[#EFEAE0] border border-[#E8E4DC] text-[#1C1B18] font-medium inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Vote className="w-3.5 h-3.5 text-[#D96B43]" />
                        <span>Add to Poll</span>
                      </motion.button>

                      <motion.button
                        type="button"
                        onClick={() => handleSaveQuestToBoard(activeQuest)}
                        whileTap={PIXEL_TAP}
                        transition={PIXEL_SPRING}
                        className="min-h-[40px] px-3 py-1.5 rounded-xl bg-[#FAF8F5] hover:bg-[#EFEAE0] border border-[#E8E4DC] text-[#1C1B18] font-medium inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <BookmarkPlus className="w-3.5 h-3.5 text-[#2D4F3E]" />
                        <span>Save to Ideas</span>
                      </motion.button>
                    </div>

                    {finderFeedback && (
                      <span className="font-semibold text-[#2D4F3E]">{finderFeedback}</span>
                    )}
                  </div>
                </div>
              </>
            ) : (
              <div className="py-10 text-center space-y-3">
                <p className="font-editorial text-xl text-[#1C1B18]">
                  No group quests match that exact filter combination yet.
                </p>
                <p className="text-sm text-[#6E6A63]">
                  Broaden one filter or reset to see all free, zero-car hangouts.
                </p>
                <motion.button
                  type="button"
                  onClick={handleResetFinder}
                  whileTap={PIXEL_TAP}
                  transition={PIXEL_SPRING}
                  className="min-h-[44px] px-4 py-2 rounded-xl bg-[#D96B43] text-white text-sm font-semibold cursor-pointer"
                >
                  Show All Group Quests
                </motion.button>
              </div>
            )}
          </motion.div>
        </div>
      </div>

      {/* Bottom Split: 2. Vote on a Quest Quick Poll + 3. Shared Group Ideas Board */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Vote on a Quest Quick Poll */}
        <div
          data-testid="hub-poll-section"
          className="lg:col-span-6 bg-white border border-[#E8E4DC] rounded-2xl p-5 sm:p-6 shadow-[0_2px_12px_rgba(28,27,24,0.04)] space-y-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-editorial text-2xl font-semibold text-[#1C1B18]">
                Vote on a Quest
              </h2>
              <p className="text-xs text-[#6E6A63]">
                {isDemo
                  ? 'Pick 3 quests and test real-time voting with sample friends.'
                  : 'Create a 3-quest quick poll your accepted friends can vote on live.'}
              </p>
            </div>

            <motion.button
              type="button"
              onClick={() => {
                setIsCreatingPoll((prev) => !prev);
                setPollError(null);
              }}
              data-testid="toggle-poll-creator-btn"
              whileHover={PIXEL_HOVER}
              whileTap={PIXEL_TAP}
              transition={PIXEL_SPRING}
              className="min-h-[44px] px-3.5 py-2 rounded-xl bg-[#FAF8F5] hover:bg-[#EFEAE0] border border-[#E8E4DC] text-xs font-semibold text-[#1C1B18] inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5 text-[#D96B43]" />
              <span>{isCreatingPoll ? 'Close Builder' : 'New 3-Quest Poll'}</span>
            </motion.button>
          </div>

          {/* 3-Candidate Poll Builder */}
          <AnimatePresence initial={false}>
            {isCreatingPoll && (
              <motion.form
                key="poll-builder-form"
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.25, ease: PIXEL_EASE }}
                onSubmit={handleSubmitCreatePoll}
                className="overflow-hidden"
              >
                <div className="bg-[#FAF8F5] border border-[#E8E4DC] rounded-xl p-4 space-y-4">
                  <div className="space-y-1.5">
                    <label
                      htmlFor="poll-question-input"
                      className="block text-xs font-semibold text-[#6E6A63]"
                    >
                      Poll Prompt
                    </label>
                    <input
                      id="poll-question-input"
                      type="text"
                      value={pollQuestion}
                      onChange={(e) => setPollQuestion(e.target.value)}
                      maxLength={80}
                      placeholder="What should we do tonight?"
                      className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#E8E4DC] bg-white text-sm text-[#1C1B18] focus:outline-none focus:border-[#D96B43]"
                    />
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-[#6E6A63] tabular-nums">
                        Selected Candidates ({draftCandidates.length}/3)
                      </span>
                      <button
                        type="button"
                        onClick={handleShufflePollDraft}
                        className="text-xs font-semibold text-[#D96B43] hover:underline inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Shuffle className="w-3 h-3" />
                        <span>Shuffle 3 Quests</span>
                      </button>
                    </div>

                    <div className="space-y-2">
                      {draftCandidates.map((cand, idx) => (
                        <div
                          key={cand.id}
                          className="bg-white border border-[#E8E4DC] rounded-xl px-3 py-2.5 flex items-center justify-between gap-2"
                        >
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-[#1C1B18] truncate">
                              {idx + 1}. {cand.title}
                            </p>
                            <p className="text-[11px] text-[#6E6A63]">
                              {cand.setting} · {cand.energy} · {cand.durationMinutes}m
                            </p>
                          </div>
                          <select
                            aria-label={`Change candidate ${idx + 1}`}
                            value={cand.id}
                            onChange={(e) => {
                              const picked = GROUP_QUESTS.find((q) => q.id === e.target.value);
                              if (!picked) return;
                              setDraftCandidates((prev) =>
                                prev.map((item, i) => (i === idx ? picked : item)),
                              );
                            }}
                            className="max-w-[140px] min-h-[36px] px-2 py-1 rounded-lg border border-[#E8E4DC] bg-[#FAF8F5] text-xs text-[#1C1B18] cursor-pointer"
                          >
                            {GROUP_QUESTS.map((q) => (
                              <option key={q.id} value={q.id}>
                                {q.title}
                              </option>
                            ))}
                          </select>
                        </div>
                      ))}
                    </div>
                  </div>

                  {pollError && (
                    <p role="alert" className="text-xs font-medium text-[#D96B43]">
                      {pollError}
                    </p>
                  )}

                  <motion.button
                    type="submit"
                    disabled={pollBusyId === 'create'}
                    whileHover={PIXEL_HOVER}
                    whileTap={PIXEL_TAP}
                    transition={PIXEL_SPRING}
                    className="w-full min-h-[46px] px-4 py-2.5 rounded-xl bg-[#D96B43] hover:bg-[#c55d37] text-white text-sm font-semibold cursor-pointer disabled:opacity-60"
                  >
                    {pollBusyId === 'create' ? 'Publishing Poll...' : 'Launch Group Poll'}
                  </motion.button>
                </div>
              </motion.form>
            )}
          </AnimatePresence>

          {/* Active & Recent Polls */}
          {polls.length === 0 ? (
            <div className="py-8 text-center space-y-2 border-t border-[#E8E4DC]">
              <Vote className="w-6 h-6 text-[#6E6A63]/70 mx-auto" aria-hidden="true" />
              <p className="font-editorial text-lg text-[#1C1B18]">
                No group polls open right now.
              </p>
              <p className="text-xs text-[#6E6A63]">
                Hit &ldquo;New 3-Quest Poll&rdquo; above or click &ldquo;Add to Poll&rdquo; on any quest.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {polls.map((poll, pollIdx) => {
                const summary = computePollTallies(poll);
                const myVoteOptionId = poll.votesByUid[ownProfile.uid];
                const winner = resolveWinnerOption(poll);
                const isLocked = poll.status === 'locked';
                const canDelete = poll.creatorUid === ownProfile.uid || isDemo;

                return (
                  <motion.div
                    key={poll.id}
                    data-testid={`group-poll-card-${pollIdx}`}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{
                      duration: 0.25,
                      delay: getStaggerDelay(pollIdx, 0.04, 0.2),
                      ease: PIXEL_EASE,
                    }}
                    className="border border-[#E8E4DC] rounded-2xl p-4 sm:p-5 bg-[#FAF8F5]/65 space-y-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="space-y-0.5 min-w-0">
                        <h3 className="font-editorial text-lg font-semibold text-[#1C1B18]">
                          {poll.question}
                        </h3>
                        <p className="text-xs text-[#6E6A63] tabular-nums">
                          By {poll.creatorName} · {summary.totalVotes}{' '}
                          {summary.totalVotes === 1 ? 'vote' : 'votes'}
                          {isLocked ? ' · Locked In' : ' · Open'}
                        </p>
                      </div>

                      {canDelete && (
                        <button
                          type="button"
                          onClick={() => onDeletePoll(poll.id)}
                          aria-label={`Delete poll ${poll.question}`}
                          className="min-h-[36px] min-w-[36px] rounded-lg flex items-center justify-center text-[#6E6A63] hover:text-[#D96B43] hover:bg-white transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>

                    {/* Options with Animated Terracotta / Sage Progress Bars */}
                    <div className="space-y-2.5">
                      {summary.optionTallies.map((tally) => {
                        const isMyVote = myVoteOptionId === tally.option.id;
                        const isWinner = isLocked && poll.winnerOptionId === tally.option.id;
                        const useTerracotta = isWinner || tally.isLeading || isMyVote;

                        return (
                          <motion.button
                            key={tally.option.id}
                            type="button"
                            disabled={isLocked || pollBusyId === poll.id}
                            onClick={() => handleVote(poll.id, tally.option.id)}
                            whileTap={isLocked ? undefined : { scale: 0.99 }}
                            transition={PIXEL_SPRING}
                            data-testid={`poll-option-${tally.option.id}`}
                            className={`relative w-full text-left rounded-xl border overflow-hidden p-3 transition-colors ${
                              isLocked ? 'cursor-default' : 'cursor-pointer hover:border-[#D96B43]/60'
                            } ${
                              isWinner
                                ? 'border-[#2D4F3E] bg-white'
                                : isMyVote
                                  ? 'border-[#D96B43] bg-white'
                                  : 'border-[#E8E4DC] bg-white'
                            }`}
                          >
                            {/* Animated Vote Progress Fill */}
                            <motion.div
                              initial={{ width: 0 }}
                              animate={{ width: `${tally.percentage}%` }}
                              transition={{ duration: 0.45, ease: PIXEL_EASE }}
                              className={`absolute inset-y-0 left-0 pointer-events-none ${
                                useTerracotta ? 'bg-[#D96B43]/15' : 'bg-[#2D4F3E]/12'
                              }`}
                              aria-hidden="true"
                            />

                            <div className="relative z-10 flex items-center justify-between gap-3">
                              <div className="min-w-0 space-y-0.5">
                                <div className="flex items-center gap-2">
                                  {(isMyVote || isWinner) && (
                                    <Check
                                      className={`w-3.5 h-3.5 shrink-0 ${
                                        isWinner ? 'text-[#2D4F3E]' : 'text-[#D96B43]'
                                      }`}
                                    />
                                  )}
                                  <span className="text-sm font-semibold text-[#1C1B18] truncate">
                                    {tally.option.title}
                                  </span>
                                </div>
                                <p className="text-[11px] text-[#6E6A63]">
                                  {tally.option.setting} · {tally.option.durationMinutes}m
                                </p>
                              </div>

                              <div className="flex items-center gap-2 shrink-0">
                                {tally.voterUids.length > 0 && (
                                  <div className="hidden sm:flex -space-x-1.5">
                                    {tally.voterUids.slice(0, 3).map((vUid) => {
                                      const p = profilesByUid[vUid];
                                      const label = p ? getInitials(p.displayName) : 'U';
                                      return (
                                        <span
                                          key={vUid}
                                          title={p?.displayName ?? 'Friend'}
                                          className="w-6 h-6 rounded-full bg-[#FAF8F5] border border-[#E8E4DC] text-[10px] font-semibold text-[#1C1B18] flex items-center justify-center"
                                        >
                                          {label}
                                        </span>
                                      );
                                    })}
                                  </div>
                                )}

                                <span
                                  className={`text-xs font-semibold tabular-nums whitespace-nowrap ${
                                    useTerracotta ? 'text-[#D96B43]' : 'text-[#2D4F3E]'
                                  }`}
                                >
                                  {tally.votes} ({tally.percentage}%)
                                </span>
                              </div>
                            </div>
                          </motion.button>
                        );
                      })}
                    </div>

                    {/* Lock In Winner / Start Winner CTA */}
                    {winner && (
                      <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                        {isLocked ? (
                          <>
                            <span className="text-xs font-semibold text-[#2D4F3E] inline-flex items-center gap-1.5">
                              <Lock className="w-3.5 h-3.5" />
                              <span>Winner: {winner.title}</span>
                            </span>
                            <motion.button
                              type="button"
                              onClick={() =>
                                onLaunchQuestSession({
                                  title: winner.title,
                                  where: mapHubSettingToWhere(winner.setting),
                                  vibe: mapHubEnergyToVibe(winner.energy),
                                  durationMinutes: winner.durationMinutes,
                                })
                              }
                              whileHover={PIXEL_HOVER}
                              whileTap={PIXEL_TAP}
                              transition={PIXEL_SPRING}
                              className="min-h-[42px] px-4 py-2 rounded-xl bg-[#2D4F3E] hover:bg-[#233f31] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                            >
                              <Play className="w-3.5 h-3.5" />
                              <span>Start Winning Quest</span>
                            </motion.button>
                          </>
                        ) : (
                          <>
                            <span className="text-xs text-[#6E6A63] truncate">
                              Tap an option to vote · Leading: {winner.title}
                            </span>
                            <motion.button
                              type="button"
                              disabled={pollBusyId === poll.id}
                              onClick={() => handleLockWinner(poll)}
                              data-testid={`lock-in-winner-btn-${pollIdx}`}
                              whileHover={PIXEL_HOVER}
                              whileTap={PIXEL_TAP}
                              transition={PIXEL_SPRING}
                              className="min-h-[44px] px-4 py-2 rounded-xl bg-[#2D4F3E] hover:bg-[#233f31] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer shrink-0 disabled:opacity-60"
                            >
                              <Lock className="w-3.5 h-3.5" />
                              <span>Lock In Winner</span>
                            </motion.button>
                          </>
                        )}
                      </div>
                    )}
                  </motion.div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right Column: Shared Group Ideas Board */}
        <div
          data-testid="hub-ideas-section"
          className="lg:col-span-6 bg-white border border-[#E8E4DC] rounded-2xl p-5 sm:p-6 shadow-[0_2px_12px_rgba(28,27,24,0.04)] space-y-5"
        >
          <div>
            <h2 className="font-editorial text-2xl font-semibold text-[#1C1B18]">
              Want to Try Together
            </h2>
            <p className="text-xs text-[#6E6A63]">
              A shared board for hangout ideas with your friends. React and launch anytime.
            </p>
          </div>

          <form onSubmit={handleAddIdeaSubmit} className="space-y-2.5">
            <input
              type="text"
              value={ideaTitle}
              onChange={(e) => {
                setIdeaTitle(e.target.value);
                if (ideaError) setIdeaError(null);
              }}
              maxLength={120}
              placeholder="Add a hangout idea for the group..."
              aria-label="New group hangout idea"
              className="w-full min-h-[46px] px-3.5 py-2 rounded-xl border border-[#E8E4DC] bg-[#FAF8F5] text-sm text-[#1C1B18] focus:outline-none focus:border-[#D96B43]"
            />

            <div className="flex items-center justify-between gap-2">
              <select
                aria-label="Hangout idea setting"
                value={ideaSetting}
                onChange={(e) => setIdeaSetting(e.target.value as HubSetting)}
                className="min-h-[44px] px-3 py-2 rounded-xl border border-[#E8E4DC] bg-[#FAF8F5] text-xs font-medium text-[#1C1B18] cursor-pointer"
              >
                {IDEA_SETTING_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
              <motion.button
                type="submit"
                disabled={ideaSubmitting}
                whileHover={PIXEL_HOVER}
                whileTap={PIXEL_TAP}
                transition={PIXEL_SPRING}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-[#D96B43] hover:bg-[#c55d37] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer disabled:opacity-60"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{ideaSubmitting ? 'Saving...' : 'Share Idea'}</span>
              </motion.button>
            </div>

            {ideaError && (
              <p role="alert" className="text-xs font-medium text-[#D96B43]">
                {ideaError}
              </p>
            )}
          </form>

          {ideas.length === 0 ? (
            <div className="py-8 text-center space-y-2 border-t border-[#E8E4DC]">
              <BookmarkPlus className="w-6 h-6 text-[#6E6A63]/70 mx-auto" aria-hidden="true" />
              <p className="font-editorial text-lg text-[#1C1B18]">
                Your shared ideas board is open.
              </p>
              <p className="text-xs text-[#6E6A63]">
                Post an idea above or save a quest from &ldquo;What Should We Do?&rdquo;.
              </p>
            </div>
          ) : (
            <div data-testid="hub-ideas-list" className="divide-y divide-[#E8E4DC]">
              <AnimatePresence initial={false}>
                {ideas.map((idea, idx) => {
                  const hasLiked = idea.likedByUids.includes(ownProfile.uid);
                  const canDelete = idea.authorUid === ownProfile.uid || isDemo;

                  return (
                    <motion.div
                      key={idea.id}
                      layout
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, x: 14, height: 0, overflow: 'hidden' }}
                      transition={{
                        duration: 0.24,
                        delay: getStaggerDelay(idx, 0.03, 0.25),
                        ease: PIXEL_EASE,
                      }}
                      className="py-3.5 first:pt-1 last:pb-1 space-y-2.5"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="space-y-1 min-w-0">
                          <p className="text-sm sm:text-base font-medium text-[#1C1B18] leading-snug">
                            {idea.title}
                          </p>
                          <p className="text-xs text-[#6E6A63]">
                            {idea.setting} · {idea.durationMinutes}m · Suggested by{' '}
                            {idea.authorUid === ownProfile.uid ? 'you' : idea.authorName} ·{' '}
                            {formatJournalDate(idea.createdAt)}
                          </p>
                        </div>

                        {canDelete && (
                          <button
                            type="button"
                            onClick={() => onDeleteIdea(idea.id)}
                            aria-label={`Remove idea ${idea.title}`}
                            className="min-h-[36px] min-w-[36px] rounded-lg flex items-center justify-center text-[#6E6A63] hover:text-[#D96B43] hover:bg-[#FAF8F5] transition-colors cursor-pointer shrink-0"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>

                      <div className="flex items-center justify-between gap-2">
                        <motion.button
                          type="button"
                          disabled={busyIdeaId === idea.id}
                          onClick={() => handleToggleLike(idea)}
                          aria-pressed={hasLiked}
                          data-testid={`idea-like-btn-${idx}`}
                          whileTap={PIXEL_TAP}
                          transition={PIXEL_SPRING}
                          className={`min-h-[38px] px-3 py-1.5 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer tabular-nums ${
                            hasLiked
                              ? 'bg-[#D96B43]/12 border-[#D96B43]/40 text-[#D96B43]'
                              : 'bg-[#FAF8F5] border-[#E8E4DC] text-[#6E6A63] hover:text-[#1C1B18]'
                          }`}
                        >
                          <ThumbsUp className="w-3.5 h-3.5" />
                          <span>{idea.likedByUids.length}</span>
                        </motion.button>

                        <motion.button
                          type="button"
                          onClick={() =>
                            onLaunchQuestSession({
                              title: idea.title,
                              where: mapHubSettingToWhere(idea.setting),
                              vibe: 'Social',
                              durationMinutes: idea.durationMinutes,
                            })
                          }
                          whileHover={PIXEL_HOVER}
                          whileTap={PIXEL_TAP}
                          transition={PIXEL_SPRING}
                          className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-[#FAF8F5] hover:bg-[#2D4F3E] hover:text-white border border-[#E8E4DC] text-xs font-semibold text-[#1C1B18] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                        >
                          <Play className="w-3.5 h-3.5" />
                          <span>Launch Quest</span>
                        </motion.button>
                      </div>
                    </motion.div>
                  );
                })}
              </AnimatePresence>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
