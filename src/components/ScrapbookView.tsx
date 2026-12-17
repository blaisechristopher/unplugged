import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Trash2,
  Compass,
  Footprints,
  Hourglass,
  Clock,
  Award,
  Flame,
  CalendarCheck,
  Palette,
  Trees,
  Users,
  Coffee,
  Wrench,
  CheckSquare,
} from 'lucide-react';
import { FIELD_STAMPS, MOOD_OPTIONS } from '../data/activities';
import type { BadgeId, MemoryEntry, OfflineStats, ProgressionState } from '../types/offscreen';
import {
  getStaggerDelay,
  PIXEL_EASE,
  PIXEL_HOVER,
  PIXEL_SPRING,
  PIXEL_TAP,
} from '../utils/motion';
import { formatDurationLabel, formatJournalDate, getRankProgress } from '../utils/offscreenLogic';
import { AnimatedNumber } from './MotionPrimitives';

interface ScrapbookViewProps {
  memories: MemoryEntry[];
  stats: OfflineStats;
  progression: ProgressionState;
  onDeleteMemory: (id: string) => void;
  onGoToQuest: () => void;
}

const STAMP_ICONS: Record<BadgeId, React.ComponentType<{ className?: string }>> = {
  'first-step': Footprints,
  hourglass: Hourglass,
  'ten-hour-club': Clock,
  'twenty-five-hour-club': Award,
  'hat-trick': Flame,
  'unstoppable-week': CalendarCheck,
  'homebody-artist': Palette,
  'fresh-air-fan': Trees,
  'squad-goals': Users,
  'cozy-soul': Coffee,
  'quest-crafter': Wrench,
  'bucket-lister': CheckSquare,
};

export const ScrapbookView: React.FC<ScrapbookViewProps> = ({
  memories,
  stats,
  progression,
  onDeleteMemory,
  onGoToQuest,
}) => {
  const rankInfo = getRankProgress(progression.xp);
  const unlockedCount = FIELD_STAMPS.filter((s) => Boolean(progression.unlockedBadges[s.id])).length;

  return (
    <section aria-labelledby="scrapbook-heading" className="space-y-8">
      <div className="space-y-2">
        <h1
          id="scrapbook-heading"
          className="font-editorial text-3xl sm:text-4xl font-semibold tracking-tight text-[#1C1B18]"
          style={{ textWrap: 'balance' }}
        >
          Reclaimed Life Scrapbook
        </h1>
        <p className="text-sm sm:text-base text-[#6E6A63] max-w-xl">
          Every hour spent away from your feed adds up to real memories, field ranks, and stamped milestones.
        </p>
      </div>

      {/* Field Journal Level Progress Card */}
      <motion.div
        data-testid="level-progress-card"
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, ease: PIXEL_EASE }}
        className="bg-white border border-[#E8E4DC] rounded-2xl p-5 sm:p-6 shadow-[0_2px_12px_rgba(28,27,24,0.04)] space-y-4"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="space-y-0.5">
            <span className="text-xs font-semibold text-[#D96B43] tracking-wide">
              Field Journal Rank · Level {rankInfo.currentRank.level}
            </span>
            <h2 className="font-editorial text-2xl font-semibold text-[#1C1B18]">
              {rankInfo.currentRank.title}
            </h2>
          </div>

          <div className="text-left sm:text-right">
            <span className="font-editorial text-xl font-semibold text-[#1C1B18] tabular-nums">
              <AnimatedNumber value={progression.xp} formatLocale suffix=" XP" />
            </span>
            {rankInfo.nextRank ? (
              <p className="text-xs text-[#6E6A63] tabular-nums">
                {rankInfo.nextRank.minXp.toLocaleString()} XP for Lvl {rankInfo.nextRank.level} ({rankInfo.nextRank.title})
              </p>
            ) : (
              <p className="text-xs font-medium text-[#2D4F3E]">Top Field Journal Rank Reached</p>
            )}
          </div>
        </div>

        <div
          role="progressbar"
          aria-valuenow={rankInfo.progressPercent}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Progress to next Field Journal rank"
          className="w-full h-3 rounded-full bg-[#FAF8F5] border border-[#E8E4DC] overflow-hidden"
        >
          <motion.div
            className="h-full bg-[#D96B43] rounded-full"
            initial={{ width: 0 }}
            animate={{ width: `${rankInfo.progressPercent}%` }}
            transition={{ duration: 0.75, ease: PIXEL_EASE }}
          />
        </div>
      </motion.div>

      {/* Three Offline Stat Summary Cards */}
      <div className="grid grid-cols-3 gap-2.5 sm:gap-4">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.28, delay: 0.03, ease: PIXEL_EASE }}
          whileHover={PIXEL_HOVER}
          className="bg-white border border-[#E8E4DC] rounded-2xl p-3.5 sm:p-5 shadow-[0_2px_10px_rgba(28,27,24,0.03)]"
        >
          <span className="block text-[11px] sm:text-xs font-medium text-[#6E6A63] leading-snug">
            Total Hours Unplugged
          </span>
          <p
            data-testid="stat-total-hours"
            className="font-editorial text-2xl sm:text-3xl font-semibold tabular-nums text-[#1C1B18] mt-1"
          >
            <AnimatedNumber value={stats.totalHours} decimals={1} suffix="h" />
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.28, delay: 0.06, ease: PIXEL_EASE }}
          whileHover={PIXEL_HOVER}
          className="bg-white border border-[#E8E4DC] rounded-2xl p-3.5 sm:p-5 shadow-[0_2px_10px_rgba(28,27,24,0.03)]"
        >
          <span className="block text-[11px] sm:text-xs font-medium text-[#6E6A63] leading-snug">
            Quests Completed
          </span>
          <p
            data-testid="stat-quests-completed"
            className="font-editorial text-2xl sm:text-3xl font-semibold tabular-nums text-[#2D4F3E] mt-1"
          >
            <AnimatedNumber value={stats.questsCompleted} />
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.28, delay: 0.09, ease: PIXEL_EASE }}
          whileHover={PIXEL_HOVER}
          className="bg-white border border-[#E8E4DC] rounded-2xl p-3.5 sm:p-5 shadow-[0_2px_10px_rgba(28,27,24,0.03)]"
        >
          <span className="block text-[11px] sm:text-xs font-medium text-[#6E6A63] leading-snug">
            Current Streak
          </span>
          <p
            data-testid="stat-current-streak"
            className="font-editorial text-2xl sm:text-3xl font-semibold tabular-nums text-[#D96B43] mt-1"
          >
            <AnimatedNumber value={stats.currentStreak} />{' '}
            {stats.currentStreak === 1 ? 'day' : 'days'}
          </p>
        </motion.div>
      </div>

      {/* Memory Feed Index Cards */}
      <div className="space-y-4">
        <h2 className="font-editorial text-2xl font-semibold text-[#1C1B18]">
          Memory Feed
        </h2>

        {memories.length === 0 ? (
          <div className="bg-white border border-[#E8E4DC] rounded-2xl p-10 text-center space-y-4 shadow-[0_2px_12px_rgba(28,27,24,0.03)]">
            <h3 className="font-editorial text-2xl text-[#1C1B18]">
              Your scrapbook is ready for its first entry.
            </h3>
            <p className="text-sm text-[#6E6A63] max-w-md mx-auto">
              Pick a side quest or start a Present Mode timer, then log how the offline time felt.
            </p>
            <motion.button
              type="button"
              onClick={onGoToQuest}
              whileHover={PIXEL_HOVER}
              whileTap={PIXEL_TAP}
              transition={PIXEL_SPRING}
              className="min-h-[48px] px-5 py-2.5 rounded-xl bg-[#D96B43] hover:bg-[#c55d37] text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
            >
              <Compass className="w-4 h-4" />
              <span>Find a Side Quest</span>
            </motion.button>
          </div>
        ) : (
          <div
            data-testid="memory-feed"
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5"
          >
            <AnimatePresence initial={false} mode="popLayout">
              {memories.map((mem, idx) => {
                const moodInfo = MOOD_OPTIONS.find((m) => m.id === mem.mood) ?? MOOD_OPTIONS[0];
                return (
                  <motion.article
                    key={mem.id}
                    layout
                    initial={{ opacity: 0, y: 14, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.94, y: -8 }}
                    transition={{
                      duration: 0.28,
                      delay: getStaggerDelay(idx, 0.03, 0.36),
                      ease: PIXEL_EASE,
                    }}
                    whileHover={PIXEL_HOVER}
                    className="bg-white border border-[#E8E4DC] rounded-2xl p-6 shadow-[0_2px_12px_rgba(28,27,24,0.04)] flex flex-col justify-between gap-4 transition-shadow duration-200 hover:shadow-[0_6px_20px_rgba(28,27,24,0.07)]"
                  >
                    <div className="space-y-3">
                      {/* Ruled Index Card Top Meta */}
                      <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-[#E8E4DC]">
                        <span className="text-xs font-medium text-[#6E6A63] tabular-nums">
                          {formatJournalDate(mem.completedAt)} · {formatDurationLabel(mem.durationMinutes)}
                        </span>
                        <span className="text-xs font-medium text-[#2D4F3E] whitespace-nowrap">
                          <span aria-hidden="true">{moodInfo.emoji} </span>
                          {moodInfo.label}
                        </span>
                      </div>

                      <h3 className="font-editorial text-lg leading-snug text-[#1C1B18]">
                        {mem.activityTitle}
                      </h3>

                      <p className="text-sm text-[#6E6A63] leading-relaxed">
                        “{mem.note}”
                      </p>
                    </div>

                    <div className="pt-3 border-t border-[#E8E4DC] flex items-center justify-between text-xs text-[#6E6A63]">
                      <span>
                        {mem.where} · {mem.vibe}
                      </span>
                      <motion.button
                        type="button"
                        onClick={() => onDeleteMemory(mem.id)}
                        aria-label={`Delete memory "${mem.activityTitle}"`}
                        whileTap={PIXEL_TAP}
                        transition={PIXEL_SPRING}
                        className="min-h-[36px] min-w-[36px] -mr-1.5 rounded-lg flex items-center justify-center text-[#6E6A63] hover:text-[#D96B43] hover:bg-[#FAF8F5] transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </motion.button>
                    </div>
                  </motion.article>
                );
              })}
            </AnimatePresence>
          </div>
        )}
      </div>

      {/* Collectible Field Stamps Grid */}
      <div className="space-y-4 pt-2" data-testid="field-stamps-section">
        <div className="flex items-baseline justify-between gap-4">
          <h2 className="font-editorial text-2xl font-semibold text-[#1C1B18]">
            Field Stamps
          </h2>
          <span className="text-xs font-medium text-[#6E6A63] tabular-nums">
            {unlockedCount} of {FIELD_STAMPS.length} stamped
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5">
          {FIELD_STAMPS.map((stamp, idx) => {
            const unlockedAt = progression.unlockedBadges[stamp.id];
            const isEarned = Boolean(unlockedAt);
            const Icon = STAMP_ICONS[stamp.id];
            const isSage = stamp.accent === 'sage';

            return (
              <motion.div
                key={stamp.id}
                data-earned={isEarned ? 'true' : 'false'}
                initial={{ opacity: 0, y: 12, scale: 0.96 }}
                animate={{ opacity: isEarned ? 1 : 0.75, y: 0, scale: 1 }}
                transition={{
                  duration: 0.28,
                  delay: getStaggerDelay(idx, 0.03, 0.36),
                  ease: PIXEL_EASE,
                }}
                whileHover={isEarned ? { y: -3, rotate: -1.5, scale: 1.02 } : undefined}
                className={`rounded-2xl p-4 flex flex-col items-center text-center justify-between gap-3 transition-colors duration-200 ${
                  isEarned
                    ? `bg-white border-2 ${
                        isSage ? 'border-[#2D4F3E]/55' : 'border-[#D96B43]/55'
                      } shadow-[0_2px_12px_rgba(28,27,24,0.04)]`
                    : 'bg-[#FAF8F5]/70 border-2 border-dashed border-[#E8E4DC]'
                }`}
              >
                {/* Ink Stamp Ring */}
                <div
                  className={`w-14 h-14 rounded-full border-2 flex items-center justify-center ${
                    isEarned
                      ? isSage
                        ? 'border-[#2D4F3E] bg-[#2D4F3E]/10 text-[#2D4F3E]'
                        : 'border-[#D96B43] bg-[#D96B43]/10 text-[#D96B43]'
                      : 'border-dashed border-[#6E6A63]/35 text-[#6E6A63]/55'
                  }`}
                >
                  <Icon className="w-6 h-6" />
                </div>

                <div className="space-y-1">
                  <h3
                    className={`font-editorial text-base font-semibold leading-tight ${
                      isEarned ? 'text-[#1C1B18]' : 'text-[#6E6A63]'
                    }`}
                  >
                    {stamp.name}
                  </h3>
                  <p className="text-xs text-[#6E6A63] leading-snug">
                    {stamp.description}
                  </p>
                </div>

                <span
                  className={`text-[11px] font-medium tabular-nums ${
                    isEarned
                      ? isSage
                        ? 'text-[#2D4F3E]'
                        : 'text-[#D96B43]'
                      : 'text-[#6E6A63]/80'
                  }`}
                >
                  {isEarned && unlockedAt ? `Stamped · ${formatJournalDate(unlockedAt)}` : 'Unstamped'}
                </span>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
