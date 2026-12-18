import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Shuffle,
  Play,
  Plus,
  RotateCcw,
  ChevronDown,
  Users,
  Calendar,
  CheckCircle2,
  Zap,
  Sparkles,
  Check,
} from 'lucide-react';
import type { Activity, MemoryEntry, TimeFilter, VibeFilter, WhereFilter } from '../types/offscreen';
import {
  getStaggerDelay,
  PIXEL_EASE,
  PIXEL_HOVER,
  PIXEL_SPRING,
  PIXEL_TAP,
} from '../utils/motion';
import {
  filterActivities,
  getDailyQuest,
  getLocalDateKey,
  getQuestEffortMeta,
  isDailyQuestCompleted,
  isZeroGearQuest,
  pickRandomQuest,
  pickStopScrollingQuest,
  setDailyQuestCompleted,
} from '../utils/offscreenLogic';
import { AnimatedNumber } from './MotionPrimitives';

interface QuestRouletteProps {
  activities: Activity[];
  activeQuest: Activity | null;
  whereFilter: WhereFilter;
  vibeFilter: VibeFilter;
  timeFilter: TimeFilter;
  zeroGearOnly?: boolean;
  onChangeWhere: (where: WhereFilter) => void;
  onChangeVibe: (vibe: VibeFilter) => void;
  onChangeTime: (time: TimeFilter) => void;
  onToggleZeroGear?: (value: boolean) => void;
  onResetFilters?: () => void;
  onSelectQuest: (quest: Activity) => void;
  onAcceptQuest: (quest: Activity) => void;
  onStartTogether?: (quest: Activity) => void;
  onOpenAddIdea: () => void;
  memories?: MemoryEntry[];
}

const WHERE_OPTIONS: WhereFilter[] = ['Anywhere', 'At Home', 'Outside', 'With Friends'];
const VIBE_OPTIONS: VibeFilter[] = ['All', 'Creative', 'Outdoors', 'Social', 'Cozy Solo', 'Active'];
const TIME_OPTIONS: { id: TimeFilter; label: string }[] = [
  { id: 'All', label: 'Any Time' },
  { id: 'very-quick', label: 'Very Quick · 5 to 10m' },
  { id: 'quick', label: 'Quick · 15 to 25m' },
  { id: 'standard', label: 'Standard · 30 to 45m' },
  { id: 'deep-dive', label: 'Deep Dive · 1h+' },
];

export const QuestRoulette: React.FC<QuestRouletteProps> = ({
  activities,
  activeQuest,
  whereFilter,
  vibeFilter,
  timeFilter,
  zeroGearOnly: zeroGearOnlyProp,
  onChangeWhere,
  onChangeVibe,
  onChangeTime,
  onToggleZeroGear,
  onResetFilters,
  onSelectQuest,
  onAcceptQuest,
  onStartTogether,
  onOpenAddIdea,
  memories = [],
}) => {
  const [showAllMatching, setShowAllMatching] = useState(false);
  const [spinNonce, setSpinNonce] = useState(0);
  const [internalZeroGear, setInternalZeroGear] = useState(false);
  const [panicRolledQuest, setPanicRolledQuest] = useState<Activity | null>(null);

  const isZeroGear = zeroGearOnlyProp !== undefined ? zeroGearOnlyProp : internalZeroGear;

  const setZeroGear = (val: boolean) => {
    setInternalZeroGear(val);
    onToggleZeroGear?.(val);
  };

  const todayDate = useMemo(() => new Date(), []);
  const formattedTodayDate = useMemo(() => {
    return todayDate.toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
    });
  }, [todayDate]);

  const dailyQuest = useMemo(() => getDailyQuest(activities, todayDate), [activities, todayDate]);

  const [localDailyDone, setLocalDailyDone] = useState(() => {
    if (!dailyQuest) return false;
    return isDailyQuestCompleted(dailyQuest.id, todayDate, memories);
  });

  useEffect(() => {
    if (dailyQuest && isDailyQuestCompleted(dailyQuest.id, todayDate, memories)) {
      setLocalDailyDone(true);
    }
  }, [dailyQuest, todayDate, memories]);

  const handleManualMarkDailyCompleted = () => {
    if (!dailyQuest) return;
    setDailyQuestCompleted(dailyQuest.id, todayDate);
    setLocalDailyDone(true);
  };

  const matchingActivities = useMemo(
    () => filterActivities(activities, whereFilter, vibeFilter, timeFilter, isZeroGear),
    [activities, whereFilter, vibeFilter, timeFilter, isZeroGear],
  );

  const displayedQuest = useMemo(() => {
    if (activeQuest && matchingActivities.some((a) => a.id === activeQuest.id)) {
      return activeQuest;
    }
    return matchingActivities[0] ?? null;
  }, [activeQuest, matchingActivities]);

  const displayedEffort = useMemo(
    () => (displayedQuest ? getQuestEffortMeta(displayedQuest.durationMinutes) : null),
    [displayedQuest],
  );

  const hasActiveFilters =
    whereFilter !== 'Anywhere' || vibeFilter !== 'All' || timeFilter !== 'All' || isZeroGear;

  const handleSpinRoulette = () => {
    const next = pickRandomQuest(
      activities,
      whereFilter,
      vibeFilter,
      displayedQuest?.id ?? null,
      Math.random,
      timeFilter,
      isZeroGear,
    );
    if (next) {
      setSpinNonce((n) => n + 1);
      onSelectQuest(next);
    }
  };

  const handleResetFilters = () => {
    setZeroGear(false);
    if (onResetFilters) {
      setSpinNonce((n) => n + 1);
      onResetFilters();
      return;
    }
    onChangeWhere('Anywhere');
    onChangeVibe('All');
    onChangeTime('All');
    const next = pickRandomQuest(
      activities,
      'Anywhere',
      'All',
      displayedQuest?.id ?? null,
      Math.random,
      'All',
      false,
    );
    if (next) {
      setSpinNonce((n) => n + 1);
      onSelectQuest(next);
    }
  };

  const handleStopScrollingPanic = () => {
    const picked = pickStopScrollingQuest(activities, displayedQuest?.id ?? null);
    if (!picked) return;
    setPanicRolledQuest(picked);
    setSpinNonce((n) => n + 1);
    onSelectQuest(picked);
  };

  return (
    <section aria-labelledby="roulette-heading" className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-2">
          <h1
            id="roulette-heading"
            className="font-editorial text-3xl sm:text-4xl font-semibold tracking-tight text-[#1C1B18]"
            style={{ textWrap: 'balance' }}
          >
            Side Quest Roulette
          </h1>
          <p className="text-sm sm:text-base text-[#6E6A63] max-w-xl">
            Every activity is all-ages, free, and easy to start right now. Pick your setting and roll a quest.
          </p>
        </div>

        <motion.button
          type="button"
          onClick={onOpenAddIdea}
          whileHover={PIXEL_HOVER}
          whileTap={PIXEL_TAP}
          transition={PIXEL_SPRING}
          className="min-h-[48px] px-4 py-2.5 rounded-xl bg-white hover:bg-[#FAF8F5] border border-[#E8E4DC] text-sm font-medium text-[#1C1B18] flex items-center justify-center gap-2 transition-colors duration-200 whitespace-nowrap shrink-0 cursor-pointer shadow-[0_2px_8px_rgba(28,27,24,0.03)]"
        >
          <Plus className="w-4 h-4 text-[#D96B43]" />
          <span>Add My Own Idea</span>
        </motion.button>
      </div>

      {/* Quest of the Day and Stop Me From Scrolling Panic Section */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Quest of the Day Card */}
        {dailyQuest && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.24, ease: PIXEL_EASE }}
            className="bg-white border border-[#E8E4DC] rounded-2xl p-5 shadow-[0_2px_12px_rgba(28,27,24,0.04)] flex flex-col justify-between gap-3 relative"
          >
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[#1C1B18]">
                  <Calendar className="w-4 h-4 text-[#D96B43]" />
                  <span>Quest of the Day</span>
                  <span className="text-[#6E6A63] font-normal">· {formattedTodayDate}</span>
                </div>
                {localDailyDone ? (
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#2D4F3E] bg-[#2D4F3E]/10 border border-[#2D4F3E]/20 px-2 py-0.5 rounded-full">
                    <CheckCircle2 className="w-3 h-3" />
                    <span>Daily Completed</span>
                  </span>
                ) : null}
              </div>

              <h3
                className="font-editorial text-lg sm:text-xl font-medium text-[#1C1B18] leading-snug line-clamp-2"
                style={{ textWrap: 'balance' }}
              >
                {dailyQuest.title}
              </h3>

              <div className="flex flex-wrap items-center gap-2 text-xs text-[#6E6A63]">
                <span>{dailyQuest.where}</span>
                <span aria-hidden="true">·</span>
                <span>{dailyQuest.vibe}</span>
                <span aria-hidden="true">·</span>
                <span className="font-semibold text-[#D96B43]">
                  {getQuestEffortMeta(dailyQuest.durationMinutes).durationLabel} • +
                  {getQuestEffortMeta(dailyQuest.durationMinutes).xpReward} XP
                </span>
                {isZeroGearQuest(dailyQuest) && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="text-[#2D4F3E] font-medium">Nothing Needed</span>
                  </>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2 pt-2 border-t border-[#E8E4DC]">
              <motion.button
                type="button"
                onClick={() => onAcceptQuest(dailyQuest)}
                whileHover={PIXEL_HOVER}
                whileTap={PIXEL_TAP}
                transition={PIXEL_SPRING}
                className="flex-1 min-h-[40px] px-3.5 py-2 rounded-xl bg-[#2D4F3E] hover:bg-[#233f31] text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <Play className="w-3.5 h-3.5" />
                <span>{localDailyDone ? 'Do Quest Again' : 'Accept Daily Quest'}</span>
              </motion.button>

              <motion.button
                type="button"
                onClick={() => {
                  onSelectQuest(dailyQuest);
                  setSpinNonce((n) => n + 1);
                }}
                whileHover={PIXEL_HOVER}
                whileTap={PIXEL_TAP}
                transition={PIXEL_SPRING}
                className="min-h-[40px] px-3 py-2 rounded-xl bg-[#FAF8F5] hover:bg-[#EFEAE0] border border-[#E8E4DC] text-xs font-medium text-[#1C1B18] transition-colors cursor-pointer"
              >
                View in Wheel
              </motion.button>

              {!localDailyDone && (
                <motion.button
                  type="button"
                  onClick={handleManualMarkDailyCompleted}
                  title="Mark finished offline"
                  whileHover={PIXEL_HOVER}
                  whileTap={PIXEL_TAP}
                  transition={PIXEL_SPRING}
                  className="min-h-[40px] px-2.5 py-2 rounded-xl bg-[#FAF8F5] hover:bg-[#2D4F3E]/10 border border-[#E8E4DC] text-xs font-medium text-[#2D4F3E] transition-colors cursor-pointer flex items-center justify-center"
                >
                  <Check className="w-3.5 h-3.5" />
                </motion.button>
              )}
            </div>
          </motion.div>
        )}

        {/* Stop Me From Scrolling Panic Button Card */}
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.24, delay: 0.05, ease: PIXEL_EASE }}
          className="bg-white border-2 border-[#D96B43]/25 hover:border-[#D96B43]/60 rounded-2xl p-5 shadow-[0_2px_12px_rgba(217,107,67,0.05)] flex flex-col justify-between gap-3 relative transition-colors duration-200"
        >
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#D96B43]">
                <Zap className="w-4 h-4 fill-[#D96B43] text-[#D96B43]" />
                <span>Panic Button</span>
              </span>
              <span className="text-[11px] font-semibold text-[#D96B43] bg-[#FAF8F5] border border-[#E8E4DC] px-2 py-0.5 rounded-full tabular-nums">
                5 to 10m
              </span>
            </div>

            <h3 className="font-editorial text-lg sm:text-xl font-semibold text-[#1C1B18] leading-tight">
              Stop Me From Scrolling
            </h3>
            <p className="text-xs sm:text-sm text-[#6E6A63] font-medium">
              Instant 5 to 10m quest
            </p>
          </div>

          <div className="space-y-2 pt-2 border-t border-[#E8E4DC]">
            <motion.button
              type="button"
              onClick={handleStopScrollingPanic}
              whileHover={PIXEL_HOVER}
              whileTap={PIXEL_TAP}
              transition={PIXEL_SPRING}
              className="w-full min-h-[42px] px-4 py-2.5 rounded-xl bg-[#D96B43] hover:bg-[#c55d37] text-white font-semibold text-xs sm:text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer shadow-[0_2px_8px_rgba(217,107,67,0.22)]"
            >
              <Zap className="w-4 h-4 fill-white text-white" />
              <span>Roll Instant Quick Quest</span>
            </motion.button>
          </div>
        </motion.div>
      </div>

      {/* Emergency Rolled Quest Toast Banner */}
      <AnimatePresence>
        {panicRolledQuest && (
          <motion.div
            initial={{ opacity: 0, y: -8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.98 }}
            transition={PIXEL_SPRING}
            className="bg-[#FAF8F5] border border-[#D96B43] rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-[0_4px_16px_rgba(217,107,67,0.12)]"
          >
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-[#D96B43] text-white flex items-center justify-center shrink-0 mt-0.5">
                <Zap className="w-4 h-4 fill-white" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-[#D96B43] tracking-wide uppercase">
                    Stop Scrolling Quest Rolled
                  </span>
                  <span className="text-xs text-[#6E6A63]">· {panicRolledQuest.durationMinutes}m</span>
                </div>
                <p className="text-sm font-semibold text-[#1C1B18] mt-0.5">
                  {panicRolledQuest.title}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <motion.button
                type="button"
                onClick={() => onAcceptQuest(panicRolledQuest)}
                whileHover={PIXEL_HOVER}
                whileTap={PIXEL_TAP}
                transition={PIXEL_SPRING}
                className="min-h-[40px] px-4 py-2 rounded-xl bg-[#2D4F3E] hover:bg-[#233f31] text-white text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Play className="w-3.5 h-3.5" />
                <span>Accept & Start Timer</span>
              </motion.button>
              <button
                type="button"
                onClick={() => setPanicRolledQuest(null)}
                className="min-h-[40px] px-3 py-2 text-xs font-medium text-[#6E6A63] hover:text-[#1C1B18] transition-colors cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Centerpiece Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Filters Panel (Left on Desktop, Top on Mobile) */}
        <div className="lg:col-span-5 bg-white border border-[#E8E4DC] rounded-2xl p-5 sm:p-6 shadow-[0_2px_12px_rgba(28,27,24,0.04)] space-y-5">
          <div className="space-y-2.5">
            <span className="block text-xs font-semibold text-[#6E6A63] tracking-wide">
              Where are you?
            </span>
            <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by location">
              {WHERE_OPTIONS.map((opt) => {
                const active = whereFilter === opt;
                return (
                  <motion.button
                    key={opt}
                    type="button"
                    aria-pressed={active}
                    onClick={() => onChangeWhere(opt)}
                    whileHover={PIXEL_HOVER}
                    whileTap={PIXEL_TAP}
                    transition={PIXEL_SPRING}
                    className={`relative min-h-[44px] px-3.5 py-2 rounded-xl text-sm font-medium whitespace-nowrap transition-colors duration-200 cursor-pointer ${
                      active
                        ? 'text-[#FAF8F5]'
                        : 'bg-[#FAF8F5] text-[#6E6A63] hover:text-[#1C1B18] border border-[#E8E4DC]'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="where-filter-pill"
                        transition={PIXEL_SPRING}
                        className="absolute inset-0 rounded-xl bg-[#1C1B18]"
                        aria-hidden="true"
                      />
                    )}
                    <span className="relative z-10">{opt}</span>
                  </motion.button>
                );
              })}
            </div>
          </div>

          <div className="space-y-2.5 pt-2 border-t border-[#E8E4DC]">
            <span className="block text-xs font-semibold text-[#6E6A63] tracking-wide">
              What&apos;s the vibe?
            </span>
            <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by vibe">
              {VIBE_OPTIONS.map((opt) => {
                const active = vibeFilter === opt;
                return (
                  <motion.button
                    key={opt}
                    type="button"
                    aria-pressed={active}
                    onClick={() => onChangeVibe(opt)}
                    whileHover={PIXEL_HOVER}
                    whileTap={PIXEL_TAP}
                    transition={PIXEL_SPRING}
                    className={`relative min-h-[44px] px-3.5 py-2 rounded-xl text-sm font-medium whitespace-nowrap transition-colors duration-200 cursor-pointer ${
                      active
                        ? 'text-[#FAF8F5]'
                        : 'bg-[#FAF8F5] text-[#6E6A63] hover:text-[#1C1B18] border border-[#E8E4DC]'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="vibe-filter-pill"
                        transition={PIXEL_SPRING}
                        className="absolute inset-0 rounded-xl bg-[#2D4F3E]"
                        aria-hidden="true"
                      />
                    )}
                    <span className="relative z-10">{opt}</span>
                  </motion.button>
                );
              })}
            </div>
          </div>

          <div className="space-y-2.5 pt-2 border-t border-[#E8E4DC]">
            <span className="block text-xs font-semibold text-[#6E6A63] tracking-wide">
              How much time?
            </span>
            <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by duration">
              {TIME_OPTIONS.map((opt) => {
                const active = timeFilter === opt.id;
                return (
                  <motion.button
                    key={opt.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => onChangeTime(opt.id)}
                    whileHover={PIXEL_HOVER}
                    whileTap={PIXEL_TAP}
                    transition={PIXEL_SPRING}
                    className={`relative min-h-[44px] px-3.5 py-2 rounded-xl text-sm font-medium whitespace-nowrap transition-colors duration-200 cursor-pointer ${
                      active
                        ? 'text-[#FAF8F5]'
                        : 'bg-[#FAF8F5] text-[#6E6A63] hover:text-[#1C1B18] border border-[#E8E4DC]'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="time-filter-pill"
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

          <div className="space-y-2.5 pt-2 border-t border-[#E8E4DC]">
            <div className="flex items-center justify-between">
              <span className="block text-xs font-semibold text-[#6E6A63] tracking-wide">
                Supplies needed
              </span>
              {isZeroGear && (
                <span className="text-[11px] font-semibold text-[#2D4F3E] bg-[#2D4F3E]/10 px-2 py-0.5 rounded-full">
                  Zero gear only
                </span>
              )}
            </div>
            <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by supplies needed">
              <motion.button
                type="button"
                aria-pressed={isZeroGear}
                onClick={() => setZeroGear(!isZeroGear)}
                whileHover={PIXEL_HOVER}
                whileTap={PIXEL_TAP}
                transition={PIXEL_SPRING}
                className={`relative min-h-[44px] px-3.5 py-2 rounded-xl text-sm font-medium whitespace-nowrap transition-colors duration-200 cursor-pointer flex items-center gap-2 ${
                  isZeroGear
                    ? 'text-[#FAF8F5]'
                    : 'bg-[#FAF8F5] text-[#6E6A63] hover:text-[#1C1B18] border border-[#E8E4DC]'
                }`}
              >
                {isZeroGear && (
                  <motion.span
                    layoutId="zero-gear-filter-pill"
                    transition={PIXEL_SPRING}
                    className="absolute inset-0 rounded-xl bg-[#2D4F3E]"
                    aria-hidden="true"
                  />
                )}
                <Sparkles className={`w-3.5 h-3.5 relative z-10 ${isZeroGear ? 'text-white' : 'text-[#2D4F3E]'}`} />
                <span className="relative z-10">Nothing Needed</span>
              </motion.button>
            </div>
          </div>

          <div className="pt-2 border-t border-[#E8E4DC] flex items-center justify-between text-xs text-[#6E6A63] min-h-[36px]">
            <span className="tabular-nums" data-testid="matching-quest-count">
              <AnimatedNumber value={matchingActivities.length} />{' '}
              {matchingActivities.length === 1 ? 'quest' : 'quests'} matching
            </span>
            <AnimatePresence initial={false}>
              {hasActiveFilters && (
                <motion.button
                  key="reset-filters-btn"
                  type="button"
                  onClick={handleResetFilters}
                  initial={{ opacity: 0, x: 6, scale: 0.96 }}
                  animate={{ opacity: 1, x: 0, scale: 1 }}
                  exit={{ opacity: 0, x: 6, scale: 0.96 }}
                  whileTap={PIXEL_TAP}
                  transition={PIXEL_SPRING}
                  className="text-[#D96B43] hover:underline font-medium flex items-center gap-1 cursor-pointer min-h-[36px]"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset filters</span>
                </motion.button>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* Hero Roulette Card (Right on Desktop) */}
        <motion.div
          whileHover={{ y: -2 }}
          animate={
            spinNonce > 0
              ? {
                  borderColor: ['#D96B43', '#E8E4DC'],
                  boxShadow: [
                    '0 10px 32px rgba(217,107,67,0.14)',
                    '0 6px 28px rgba(28,27,24,0.05)',
                  ],
                }
              : undefined
          }
          transition={
            spinNonce > 0
              ? { duration: 0.5, ease: PIXEL_EASE }
              : PIXEL_SPRING
          }
          style={{ perspective: 900 }}
          className="lg:col-span-7 bg-white border border-[#E8E4DC] rounded-2xl p-6 sm:p-8 shadow-[0_6px_28px_rgba(28,27,24,0.05)] flex flex-col justify-between min-h-[310px] space-y-6 overflow-hidden"
        >
          {displayedQuest && displayedEffort ? (
            <>
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={`${displayedQuest.id}-${spinNonce}`}
                  initial={{ opacity: 0, y: 14, rotateX: -8, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, rotateX: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -10, rotateX: 6, scale: 0.97 }}
                  transition={PIXEL_SPRING}
                  className="space-y-4"
                >
                  <motion.div
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.2, ease: PIXEL_EASE }}
                    className="flex flex-wrap items-center justify-between gap-2"
                  >
                    <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[#6E6A63]">
                      <span>{displayedQuest.where}</span>
                      <span aria-hidden="true">·</span>
                      <span>{displayedQuest.vibe}</span>
                      {displayedQuest.isCustom && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-[#2D4F3E] font-semibold">Your Idea</span>
                        </>
                      )}
                      {isZeroGearQuest(displayedQuest) && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-[#2D4F3E] font-medium flex items-center gap-1">
                            <Sparkles className="w-3 h-3 text-[#2D4F3E]" />
                            <span>Nothing Needed</span>
                          </span>
                        </>
                      )}
                    </div>

                    <motion.span
                      key={displayedEffort.tierLabel + displayedEffort.durationLabel}
                      initial={{ scale: 0.94, opacity: 0.85 }}
                      animate={{ scale: 1, opacity: 1 }}
                      transition={PIXEL_SPRING}
                      data-testid="active-quest-effort"
                      className="text-xs font-semibold text-[#D96B43] bg-[#FAF8F5] border border-[#E8E4DC] rounded-lg px-2.5 py-1 tabular-nums whitespace-nowrap"
                    >
                      {displayedEffort.tierLabel} • {displayedEffort.durationLabel} • +{displayedEffort.xpReward} XP
                    </motion.span>
                  </motion.div>

                  <motion.h2
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.24, delay: 0.03, ease: PIXEL_EASE }}
                    data-testid="active-quest-title"
                    className="font-editorial text-2xl sm:text-3xl leading-[1.25] text-[#1C1B18]"
                    style={{ textWrap: 'balance' }}
                  >
                    {displayedQuest.title}
                  </motion.h2>
                </motion.div>
              </AnimatePresence>

              <div className="pt-4 border-t border-[#E8E4DC] space-y-2.5">
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                  <motion.button
                    type="button"
                    onClick={handleSpinRoulette}
                    whileHover={PIXEL_HOVER}
                    whileTap={PIXEL_TAP}
                    transition={PIXEL_SPRING}
                    className="min-h-[48px] px-5 py-3 rounded-xl bg-[#D96B43] hover:bg-[#c55d37] text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors duration-200 cursor-pointer flex-1"
                  >
                    <motion.span
                      animate={{ rotate: spinNonce * 180 }}
                      transition={PIXEL_SPRING}
                      className="inline-flex items-center justify-center"
                    >
                      <Shuffle className="w-4 h-4" />
                    </motion.span>
                    <span>Give Me a Side Quest</span>
                  </motion.button>

                  <motion.button
                    type="button"
                    onClick={() => onAcceptQuest(displayedQuest)}
                    whileHover={PIXEL_HOVER}
                    whileTap={PIXEL_TAP}
                    transition={PIXEL_SPRING}
                    className="min-h-[48px] px-5 py-3 rounded-xl bg-[#2D4F3E] hover:bg-[#233f31] text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors duration-200 cursor-pointer flex-1"
                  >
                    <Play className="w-4 h-4" />
                    <span>Accept Quest</span>
                  </motion.button>
                </div>

                {onStartTogether && (
                  <motion.button
                    type="button"
                    onClick={() => onStartTogether(displayedQuest)}
                    data-testid="roulette-start-together-btn"
                    whileHover={PIXEL_HOVER}
                    whileTap={PIXEL_TAP}
                    transition={PIXEL_SPRING}
                    className="w-full min-h-[42px] px-4 py-2 rounded-xl bg-[#FAF8F5] hover:bg-[#EFEAE0] border border-[#E8E4DC] text-xs font-semibold text-[#1C1B18] flex items-center justify-center gap-2 transition-colors cursor-pointer"
                  >
                    <Users className="w-3.5 h-3.5 text-[#D96B43]" />
                    <span>Start Together with Friends (+25% Co-op XP)</span>
                  </motion.button>
                )}
              </div>
            </>
          ) : (
            <div className="py-8 text-center space-y-4">
              <p className="font-editorial text-2xl text-[#1C1B18]">
                No quests match that exact combo yet.
              </p>
              <p className="text-sm text-[#6E6A63]">
                Try broadening one filter or add your own idea for this setting.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                <motion.button
                  type="button"
                  onClick={handleResetFilters}
                  whileHover={PIXEL_HOVER}
                  whileTap={PIXEL_TAP}
                  transition={PIXEL_SPRING}
                  className="min-h-[48px] px-5 py-2.5 rounded-xl bg-[#D96B43] text-white text-sm font-semibold cursor-pointer"
                >
                  Show All Quests
                </motion.button>
                <motion.button
                  type="button"
                  onClick={onOpenAddIdea}
                  whileHover={PIXEL_HOVER}
                  whileTap={PIXEL_TAP}
                  transition={PIXEL_SPRING}
                  className="min-h-[48px] px-5 py-2.5 rounded-xl border border-[#E8E4DC] bg-[#FAF8F5] text-[#1C1B18] text-sm font-medium cursor-pointer"
                >
                  Add My Own Idea
                </motion.button>
              </div>
            </div>
          )}
        </motion.div>
      </div>

      {/* Expandable Full Matching Deck */}
      {matchingActivities.length > 0 && (
        <div className="pt-2">
          <motion.button
            type="button"
            onClick={() => setShowAllMatching((prev) => !prev)}
            aria-expanded={showAllMatching}
            whileTap={PIXEL_TAP}
            transition={PIXEL_SPRING}
            className="min-h-[44px] inline-flex items-center gap-2 text-sm font-medium text-[#6E6A63] hover:text-[#1C1B18] transition-colors cursor-pointer"
          >
            <motion.span
              animate={{ rotate: showAllMatching ? 180 : 0 }}
              transition={PIXEL_SPRING}
              className="inline-flex items-center justify-center"
            >
              <ChevronDown className="w-4 h-4" />
            </motion.span>
            <span>
              {showAllMatching ? 'Hide' : 'Browse'} all {matchingActivities.length} matching ideas
            </span>
          </motion.button>

          <AnimatePresence initial={false}>
            {showAllMatching && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.28, ease: PIXEL_EASE }}
                className="overflow-hidden"
              >
                <div className="pt-4 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {matchingActivities.map((item, idx) => {
                    const isSelected = displayedQuest?.id === item.id;
                    const effort = getQuestEffortMeta(item.durationMinutes);
                    return (
                      <motion.div
                        key={item.id}
                        initial={{ opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{
                          duration: 0.26,
                          delay: getStaggerDelay(idx, 0.02, 0.24),
                          ease: PIXEL_EASE,
                        }}
                        whileHover={PIXEL_HOVER}
                        className={`bg-white border rounded-2xl p-5 flex flex-col justify-between gap-4 transition-colors duration-200 ${
                          isSelected
                            ? 'border-[#D96B43] shadow-[0_4px_16px_rgba(217,107,67,0.12)]'
                            : 'border-[#E8E4DC] shadow-[0_2px_8px_rgba(28,27,24,0.03)]'
                        }`}
                      >
                        <div className="space-y-2.5">
                          <div className="flex items-center justify-between gap-2 text-xs text-[#6E6A63]">
                            <span>
                              {item.where} · {item.vibe}
                            </span>
                            <span className="font-semibold text-[#D96B43] tabular-nums whitespace-nowrap">
                              {effort.durationLabel} • +{effort.xpReward} XP
                            </span>
                          </div>
                          <p className="text-sm font-medium text-[#1C1B18] leading-snug">
                            {item.title}
                          </p>
                        </div>
                        <motion.button
                          type="button"
                          onClick={() => onAcceptQuest(item)}
                          whileHover={PIXEL_HOVER}
                          whileTap={PIXEL_TAP}
                          transition={PIXEL_SPRING}
                          className="min-h-[44px] w-full px-3 py-2 rounded-xl bg-[#FAF8F5] hover:bg-[#2D4F3E] hover:text-white border border-[#E8E4DC] text-xs font-semibold text-[#1C1B18] transition-colors duration-200 cursor-pointer"
                        >
                          Start This Quest
                        </motion.button>
                      </motion.div>
                    );
                  })}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}
    </section>
  );
};
