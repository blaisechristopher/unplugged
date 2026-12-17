import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowUp,
  Award,
  CheckCircle2,
  Clock,
  Flame,
  Globe,
  Sparkles,
  Users,
} from 'lucide-react';
import type {
  FriendWithProfile,
  LeaderboardBoard,
  LeaderboardSort,
  LeaderboardTimeframe,
  PublicProfile,
} from '../types/offscreen';
import {
  getInitials,
  getIsoWeekKey,
  rankLeaderboardProfiles,
  type RankedProfileEntry,
} from '../utils/friendsLogic';
import {
  getStaggerDelay,
  PIXEL_EASE,
  PIXEL_HOVER,
  PIXEL_SPRING,
  PIXEL_TAP,
} from '../utils/motion';

interface LeaderboardViewProps {
  ownProfile: PublicProfile;
  isDemo: boolean;
  friends: FriendWithProfile[];
  onFetchCommunityProfiles: (
    sort: LeaderboardSort,
    timeframe: LeaderboardTimeframe,
  ) => Promise<PublicProfile[]>;
  onSelectProfile: (profile: PublicProfile) => void;
}

const BOARD_OPTIONS: {
  id: LeaderboardBoard;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'friends', label: 'Friends Only', icon: Users },
  { id: 'community', label: 'Community (Top 50)', icon: Globe },
];

const TIMEFRAME_OPTIONS: { id: LeaderboardTimeframe; label: string }[] = [
  { id: 'all-time', label: 'All-Time' },
  { id: 'this-week', label: 'This Week' },
];

const SORT_OPTIONS: {
  id: LeaderboardSort;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'xp', label: 'Total XP', icon: Sparkles },
  { id: 'hours', label: 'Hours Unplugged', icon: Clock },
  { id: 'quests', label: 'Quests Completed', icon: CheckCircle2 },
  { id: 'streak', label: 'Current Streak', icon: Flame },
];

interface PodiumStyle {
  badgeLabel: string;
  ribbonBg: string;
  ribbonText: string;
  cardBorder: string;
  cardTint: string;
  avatarBg: string;
  avatarBorder: string;
  avatarText: string;
}

const PODIUM_STYLES: Record<1 | 2 | 3, PodiumStyle> = {
  1: {
    badgeLabel: '1st Place',
    ribbonBg: 'bg-[#D96B43]',
    ribbonText: 'text-white',
    cardBorder: 'border-[#D96B43]/45',
    cardTint: 'bg-[#D96B43]/[0.04]',
    avatarBg: 'bg-[#D96B43]/15',
    avatarBorder: 'border-[#D96B43]/35',
    avatarText: 'text-[#D96B43]',
  },
  2: {
    badgeLabel: '2nd Place',
    ribbonBg: 'bg-[#2D4F3E]',
    ribbonText: 'text-white',
    cardBorder: 'border-[#2D4F3E]/40',
    cardTint: 'bg-[#2D4F3E]/[0.04]',
    avatarBg: 'bg-[#2D4F3E]/12',
    avatarBorder: 'border-[#2D4F3E]/30',
    avatarText: 'text-[#2D4F3E]',
  },
  3: {
    badgeLabel: '3rd Place',
    ribbonBg: 'bg-[#6E6A63]',
    ribbonText: 'text-white',
    cardBorder: 'border-[#6E6A63]/35',
    cardTint: 'bg-[#FAF8F5]',
    avatarBg: 'bg-[#EFEAE0]',
    avatarBorder: 'border-[#6E6A63]/25',
    avatarText: 'text-[#6E6A63]',
  },
};

export const LeaderboardView: React.FC<LeaderboardViewProps> = ({
  ownProfile,
  isDemo,
  friends,
  onFetchCommunityProfiles,
  onSelectProfile,
}) => {
  const [board, setBoard] = useState<LeaderboardBoard>('friends');
  const [timeframe, setTimeframe] = useState<LeaderboardTimeframe>('all-time');
  const [sort, setSort] = useState<LeaderboardSort>('xp');

  const [communityPool, setCommunityPool] = useState<PublicProfile[]>([]);
  const [loadingCommunity, setLoadingCommunity] = useState(false);
  const [communityError, setCommunityError] = useState<string | null>(null);

  const [myRowNode, setMyRowNode] = useState<HTMLElement | null>(null);
  const [isMyRowVisible, setIsMyRowVisible] = useState(true);

  const attachMyRowRef = useCallback((el: HTMLElement | null) => {
    setMyRowNode(el);
  }, []);

  useEffect(() => {
    if (board !== 'community') return;
    let cancelled = false;
    setLoadingCommunity(true);
    setCommunityError(null);

    onFetchCommunityProfiles(sort, timeframe)
      .then((profiles) => {
        if (!cancelled) {
          setCommunityPool(profiles);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setCommunityError(
            err instanceof Error ? err.message : 'Unable to load community leaderboard.',
          );
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoadingCommunity(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [board, sort, timeframe, onFetchCommunityProfiles]);

  const currentWeekKey = getIsoWeekKey();

  const rankedEntries = useMemo<RankedProfileEntry[]>(() => {
    const pool =
      board === 'friends'
        ? [ownProfile, ...friends.map((f) => f.profile)]
        : communityPool.length > 0
          ? communityPool
          : [ownProfile];

    return rankLeaderboardProfiles(pool, sort, timeframe, currentWeekKey, 50);
  }, [board, ownProfile, friends, communityPool, sort, timeframe, currentWeekKey]);

  const podiumEntries = useMemo(() => rankedEntries.slice(0, 3), [rankedEntries]);
  const listEntries = useMemo(() => rankedEntries.slice(3), [rankedEntries]);

  const myEntry = useMemo(
    () => rankedEntries.find((e) => e.profile.uid === ownProfile.uid) ?? null,
    [rankedEntries, ownProfile.uid],
  );

  // Observe whether the current user's podium card or ranked row is within the viewport
  useEffect(() => {
    if (!myRowNode || typeof IntersectionObserver === 'undefined') {
      setIsMyRowVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        setIsMyRowVisible(entry.isIntersecting);
      },
      { threshold: 0.15 },
    );

    observer.observe(myRowNode);
    return () => observer.disconnect();
  }, [myRowNode, rankedEntries]);

  const handleScrollToMyRank = () => {
    if (!myRowNode) return;
    myRowNode.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  // Visual podium ordering on desktop/tablet: 2nd (left), 1st (center elevated), 3rd (right)
  // On mobile: stack cleanly 1st, 2nd, 3rd
  const podiumDisplayEntries = useMemo(() => {
    if (podiumEntries.length === 3) {
      return [
        { entry: podiumEntries[1], orderClass: 'order-2 sm:order-1 sm:mt-4' },
        { entry: podiumEntries[0], orderClass: 'order-1 sm:order-2' },
        { entry: podiumEntries[2], orderClass: 'order-3 sm:order-3 sm:mt-6' },
      ];
    }
    return podiumEntries.map((entry) => ({ entry, orderClass: '' }));
  }, [podiumEntries]);

  const animationSeed = `${board}-${timeframe}-${sort}`;
  const showStickyMyRank = Boolean(myEntry && !isMyRowVisible);

  return (
    <div className="space-y-6">
      {/* Controls Bar */}
      <div className="bg-white border border-[#E8E4DC] rounded-2xl p-4 sm:p-5 shadow-[0_2px_12px_rgba(28,27,24,0.04)] space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          {/* Board Switcher */}
          <div
            role="tablist"
            aria-label="Leaderboard scope"
            className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#FAF8F5] border border-[#E8E4DC] self-start"
          >
            {BOARD_OPTIONS.map((opt) => {
              const Icon = opt.icon;
              const active = board === opt.id;
              return (
                <motion.button
                  key={opt.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setBoard(opt.id)}
                  whileTap={PIXEL_TAP}
                  transition={PIXEL_SPRING}
                  className={`relative min-h-[40px] px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-medium inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors ${
                    active ? 'text-white' : 'text-[#6E6A63] hover:text-[#1C1B18]'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="leaderboard-board-pill"
                      transition={PIXEL_SPRING}
                      className="absolute inset-0 rounded-lg bg-[#2D4F3E]"
                      aria-hidden="true"
                    />
                  )}
                  <Icon className="relative z-10 w-3.5 h-3.5" />
                  <span className="relative z-10">{opt.label}</span>
                </motion.button>
              );
            })}
          </div>

          {/* Timeframe Toggle */}
          <div
            role="tablist"
            aria-label="Leaderboard timeframe"
            className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#FAF8F5] border border-[#E8E4DC] self-start md:self-auto"
          >
            {TIMEFRAME_OPTIONS.map((opt) => {
              const active = timeframe === opt.id;
              return (
                <motion.button
                  key={opt.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setTimeframe(opt.id)}
                  whileTap={PIXEL_TAP}
                  transition={PIXEL_SPRING}
                  className={`relative min-h-[40px] px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-medium whitespace-nowrap cursor-pointer transition-colors ${
                    active ? 'text-white' : 'text-[#6E6A63] hover:text-[#1C1B18]'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="leaderboard-timeframe-pill"
                      transition={PIXEL_SPRING}
                      className="absolute inset-0 rounded-lg bg-[#D96B43]"
                      aria-hidden="true"
                    />
                  )}
                  <span className="relative z-10">{opt.label}</span>
                </motion.button>
              );
            })}
          </div>
        </div>

        {/* Sort Metric Filters */}
        <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-[#E8E4DC]">
          <span className="text-xs font-semibold text-[#6E6A63] mr-1">Rank by:</span>
          {SORT_OPTIONS.map((opt) => {
            const Icon = opt.icon;
            const active = sort === opt.id;
            return (
              <motion.button
                key={opt.id}
                type="button"
                aria-pressed={active}
                onClick={() => setSort(opt.id)}
                whileTap={PIXEL_TAP}
                transition={PIXEL_SPRING}
                className={`relative min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors border ${
                  active
                    ? 'border-[#1C1B18] text-[#FAF8F5]'
                    : 'border-[#E8E4DC] bg-[#FAF8F5] text-[#6E6A63] hover:text-[#1C1B18]'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="leaderboard-sort-pill"
                    transition={PIXEL_SPRING}
                    className="absolute inset-0 rounded-[11px] bg-[#1C1B18]"
                    aria-hidden="true"
                  />
                )}
                <Icon className="relative z-10 w-3.5 h-3.5" />
                <span className="relative z-10">{opt.label}</span>
              </motion.button>
            );
          })}
          {timeframe === 'this-week' && (
            <span className="ml-auto text-[11px] font-medium text-[#6E6A63] tabular-nums">
              Week {currentWeekKey}
            </span>
          )}
        </div>
      </div>

      {communityError && board === 'community' && (
        <div
          role="alert"
          className="p-4 rounded-xl bg-[#D96B43]/10 border border-[#D96B43]/30 text-sm text-[#1C1B18]"
        >
          {communityError}
        </div>
      )}

      {board === 'community' && loadingCommunity && communityPool.length === 0 ? (
        <div className="bg-white border border-[#E8E4DC] rounded-2xl p-10 text-center text-sm text-[#6E6A63]">
          Gathering the community field journal standings...
        </div>
      ) : (
        <div key={animationSeed} className="space-y-6">
          {/* Top 3 Warm Paper Ribbon Podium */}
          {podiumEntries.length > 0 && (
            <div
              data-testid="leaderboard-podium"
              className="bg-white border border-[#E8E4DC] rounded-2xl p-5 sm:p-6 shadow-[0_2px_12px_rgba(28,27,24,0.04)] space-y-5"
            >
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Award className="w-5 h-5 text-[#D96B43]" aria-hidden="true" />
                  <h2 className="font-editorial text-2xl font-semibold text-[#1C1B18]">
                    {board === 'friends' ? 'Friends Podium' : 'Community Top 3'}
                  </h2>
                </div>
                <span className="text-xs text-[#6E6A63]">
                  {isDemo && board === 'community'
                    ? 'Demo Community Rankings'
                    : timeframe === 'this-week'
                      ? 'This Week Standings'
                      : 'All-Time Standings'}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-stretch">
                {podiumDisplayEntries.map(({ entry, orderClass }, idx) => {
                  const style = PODIUM_STYLES[entry.rank as 1 | 2 | 3];
                  const isMe = entry.profile.uid === ownProfile.uid;

                  return (
                    <motion.button
                      key={entry.profile.uid}
                      ref={isMe ? attachMyRowRef : undefined}
                      type="button"
                      onClick={() => onSelectProfile(entry.profile)}
                      data-testid={`podium-card-${entry.rank}`}
                      initial={{ opacity: 0, y: 14 }}
                      animate={{ opacity: 1, y: 0 }}
                      whileHover={PIXEL_HOVER}
                      whileTap={PIXEL_TAP}
                      transition={{
                        duration: 0.28,
                        delay: getStaggerDelay(idx, 0.04, 0.2),
                        ease: PIXEL_EASE,
                      }}
                      className={`relative text-left rounded-2xl border p-4 sm:p-5 flex flex-col justify-between gap-4 cursor-pointer transition-shadow hover:shadow-[0_6px_20px_rgba(28,27,24,0.06)] ${orderClass} ${style.cardBorder} ${style.cardTint} ${
                        isMe ? 'ring-2 ring-[#D96B43]/35 ring-offset-2 ring-offset-white' : ''
                      }`}
                    >
                      {/* Warm Paper Ribbon Banner */}
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`inline-flex items-center px-2.5 py-1 rounded-md text-[11px] font-semibold tracking-wide ${style.ribbonBg} ${style.ribbonText}`}
                        >
                          {style.badgeLabel}
                        </span>
                        {isMe && (
                          <span className="text-[11px] font-semibold text-[#D96B43]">
                            You
                          </span>
                        )}
                      </div>

                      {/* Identity */}
                      <div className="flex items-center gap-3 min-w-0">
                        {entry.profile.photoURL ? (
                          <img
                            src={entry.profile.photoURL}
                            alt={entry.profile.displayName}
                            referrerPolicy="no-referrer"
                            className="w-12 h-12 rounded-full object-cover border border-[#E8E4DC] shrink-0"
                          />
                        ) : (
                          <div
                            className={`w-12 h-12 rounded-full border flex items-center justify-center font-editorial text-base font-semibold shrink-0 ${style.avatarBg} ${style.avatarBorder} ${style.avatarText}`}
                          >
                            {getInitials(entry.profile.displayName)}
                          </div>
                        )}

                        <div className="min-w-0">
                          <p className="font-semibold text-base text-[#1C1B18] truncate">
                            {entry.profile.displayName}
                          </p>
                          <p className="text-xs text-[#6E6A63] truncate">
                            Lvl {entry.profile.level} · {entry.profile.rankTitle}
                          </p>
                        </div>
                      </div>

                      {/* Selected Metric Readout */}
                      <div className="pt-3 border-t border-[#E8E4DC]/80 flex items-baseline justify-between gap-2">
                        <span className="text-xs text-[#6E6A63]">
                          {SORT_OPTIONS.find((s) => s.id === sort)?.label}
                        </span>
                        <span className="font-editorial text-xl font-semibold text-[#1C1B18] tabular-nums">
                          {entry.formattedValue}
                        </span>
                      </div>
                    </motion.button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Ranked Rows (#4+) */}
          <div className="bg-white border border-[#E8E4DC] rounded-2xl p-5 sm:p-6 shadow-[0_2px_12px_rgba(28,27,24,0.04)] space-y-4">
            <div className="flex items-baseline justify-between gap-3">
              <h3 className="font-editorial text-xl font-semibold text-[#1C1B18]">
                {board === 'friends' ? 'Friends Standings' : 'Full Standings'}
              </h3>
              <span className="text-xs font-medium text-[#6E6A63] tabular-nums">
                {rankedEntries.length} {rankedEntries.length === 1 ? 'explorer' : 'explorers'}
              </span>
            </div>

            {rankedEntries.length === 0 ? (
              <p className="text-sm text-[#6E6A63] py-6 text-center">
                No unplugged sessions recorded yet for this view.
              </p>
            ) : listEntries.length === 0 ? (
              <p className="text-sm text-[#6E6A63] py-4 border-t border-[#E8E4DC]">
                {board === 'friends'
                  ? 'Add more friends in the Friends tab to expand your circle leaderboard.'
                  : 'All active community explorers are shown on the podium above.'}
              </p>
            ) : (
              <div data-testid="leaderboard-rows" className="divide-y divide-[#E8E4DC]">
                {listEntries.map((entry, idx) => {
                  const isMe = entry.profile.uid === ownProfile.uid;
                  return (
                    <motion.button
                      key={entry.profile.uid}
                      ref={isMe ? attachMyRowRef : undefined}
                      type="button"
                      onClick={() => onSelectProfile(entry.profile)}
                      data-testid={isMe ? 'leaderboard-my-row' : `leaderboard-row-${entry.rank}`}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      whileHover={{ x: 2 }}
                      whileTap={{ scale: 0.99 }}
                      transition={{
                        duration: 0.24,
                        delay: getStaggerDelay(idx, 0.03, 0.36),
                        ease: PIXEL_EASE,
                      }}
                      className={`w-full py-3.5 px-3 -mx-3 rounded-xl flex items-center justify-between gap-3 text-left cursor-pointer transition-colors ${
                        isMe
                          ? 'bg-[#D96B43]/10 border border-[#D96B43]/35 my-1'
                          : 'hover:bg-[#FAF8F5]'
                      }`}
                    >
                      <div className="flex items-center gap-3 sm:gap-4 min-w-0">
                        <span
                          className={`w-8 text-center font-editorial text-base font-semibold tabular-nums shrink-0 ${
                            isMe ? 'text-[#D96B43]' : 'text-[#6E6A63]'
                          }`}
                        >
                          #{entry.rank}
                        </span>

                        {entry.profile.photoURL ? (
                          <img
                            src={entry.profile.photoURL}
                            alt={entry.profile.displayName}
                            referrerPolicy="no-referrer"
                            className="w-10 h-10 rounded-full object-cover border border-[#E8E4DC] shrink-0"
                          />
                        ) : (
                          <div
                            className={`w-10 h-10 rounded-full border flex items-center justify-center text-xs font-semibold shrink-0 ${
                              isMe
                                ? 'bg-[#D96B43]/15 border-[#D96B43]/35 text-[#D96B43]'
                                : 'bg-[#2D4F3E]/10 border-[#2D4F3E]/20 text-[#2D4F3E]'
                            }`}
                          >
                            {getInitials(entry.profile.displayName)}
                          </div>
                        )}

                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-sm sm:text-base font-semibold text-[#1C1B18] truncate">
                              {entry.profile.displayName}
                            </span>
                            {isMe && (
                              <span className="text-[11px] font-semibold text-[#D96B43] shrink-0">
                                You
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-[#6E6A63] truncate">
                            Lvl {entry.profile.level} · {entry.profile.rankTitle}
                          </p>
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <span className="font-editorial text-base sm:text-lg font-semibold text-[#1C1B18] tabular-nums">
                          {entry.formattedValue}
                        </span>
                      </div>
                    </motion.button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Sticky "Your Rank" Pill when scrolled past current user's row */}
      <AnimatePresence>
        {showStickyMyRank && myEntry && (
          <motion.div
            key="sticky-your-rank"
            initial={{ opacity: 0, y: 18, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 14, scale: 0.96 }}
            transition={PIXEL_SPRING}
            className="sticky bottom-20 md:bottom-4 z-20 flex justify-center pointer-events-none"
          >
            <motion.button
              type="button"
              data-testid="sticky-your-rank-pill"
              onClick={handleScrollToMyRank}
              whileHover={PIXEL_HOVER}
              whileTap={PIXEL_TAP}
              transition={PIXEL_SPRING}
              className="pointer-events-auto inline-flex items-center gap-3 px-4 py-2.5 rounded-full bg-[#1C1B18] text-[#FAF8F5] border border-[#D96B43]/50 shadow-[0_10px_28px_rgba(28,27,24,0.24)] cursor-pointer text-xs sm:text-sm"
            >
              <span className="font-semibold text-[#D96B43] tabular-nums">
                Your Rank · #{myEntry.rank}
              </span>
              <span className="text-[#FAF8F5]/60" aria-hidden="true">
                |
              </span>
              <span className="font-medium truncate max-w-[140px]">
                {ownProfile.displayName}
              </span>
              <span className="font-editorial font-semibold tabular-nums">
                {myEntry.formattedValue}
              </span>
              <ArrowUp className="w-3.5 h-3.5 text-[#FAF8F5]/80" aria-hidden="true" />
            </motion.button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
