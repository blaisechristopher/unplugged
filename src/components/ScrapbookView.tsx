import React, { useState } from 'react';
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
  MapPin,
} from 'lucide-react';
import { FIELD_STAMPS, MOOD_OPTIONS } from '../data/activities';
import type {
  BadgeId,
  BucketCategory,
  BucketItem,
  LandmarkStamp,
  MemoryEntry,
  OfflineStats,
  ProgressionState,
} from '../types/offscreen';
import {
  getStaggerDelay,
  PIXEL_EASE,
  PIXEL_HOVER,
  PIXEL_SPRING,
  PIXEL_TAP,
} from '../utils/motion';
import { formatDurationLabel, formatJournalDate, getRankProgress } from '../utils/offscreenLogic';
import { BucketListView } from './BucketListView';
import { AnimatedNumber } from './MotionPrimitives';

export type ScrapbookSubTab = 'journal' | 'bucket';

interface ScrapbookViewProps {
  memories: MemoryEntry[];
  stats: OfflineStats;
  progression: ProgressionState;
  landmarkStamps: LandmarkStamp[];
  bucketList: BucketItem[];
  activeSubTab?: ScrapbookSubTab;
  onChangeSubTab?: (tab: ScrapbookSubTab) => void;
  onDeleteMemory: (id: string) => void;
  onGoToQuest: () => void;
  onGoToExplore: () => void;
  onAddBucketItem: (title: string, category: BucketCategory) => Promise<void>;
  onCheckOffBucketItem: (item: BucketItem) => void;
  onDeleteBucketItem: (id: string) => void;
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
  landmarkStamps,
  bucketList,
  activeSubTab: controlledSubTab,
  onChangeSubTab,
  onDeleteMemory,
  onGoToQuest,
  onGoToExplore,
  onAddBucketItem,
  onCheckOffBucketItem,
  onDeleteBucketItem,
}) => {
  const [internalSubTab, setInternalSubTab] = useState<ScrapbookSubTab>('journal');
  const activeSubTab = controlledSubTab ?? internalSubTab;
  const setActiveSubTab = (tab: ScrapbookSubTab) => {
    setInternalSubTab(tab);
    onChangeSubTab?.(tab);
  };

  const rankInfo = getRankProgress(progression.xp);
  const unlockedCount = FIELD_STAMPS.filter((s) => Boolean(progression.unlockedBadges[s.id])).length;

  return (
    <section aria-labelledby="scrapbook-heading" className="space-y-8">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-2 min-w-0">
          <h1
            id="scrapbook-heading"
            className="font-editorial text-3xl sm:text-4xl font-semibold tracking-tight text-[#1C1B18]"
            style={{ textWrap: 'balance' }}
          >
            Reclaimed Life Scrapbook
          </h1>
          <p className="text-sm sm:text-base text-[#6E6A63] max-w-xl">
            Every hour spent away from your feed adds up to real memories, field ranks, Landmark Stamps, and your IRL Bucket List.
          </p>
        </div>

        {/* Clean Nested Sub-Tabs: Journal & Stamps | Bucket List */}
        <div
          role="tablist"
          aria-label="Scrapbook sections"
          className="no-native-scrollbar inline-flex items-center gap-1 p-1 rounded-xl bg-white border border-[#E8E4DC] shadow-[0_1px_4px_rgba(28,27,24,0.04)] self-start lg:self-auto lg:shrink-0"
        >
          {(
            [
              { id: 'journal', label: 'Journal & Stamps' },
              { id: 'bucket', label: `Bucket List (${bucketList.filter((b) => !b.completed).length})` },
            ] as { id: ScrapbookSubTab; label: string }[]
          ).map((tab) => {
            const active = activeSubTab === tab.id;
            return (
              <motion.button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                data-testid={`scrapbook-subtab-${tab.id}`}
                onClick={() => setActiveSubTab(tab.id)}
                whileTap={PIXEL_TAP}
                transition={PIXEL_SPRING}
                className={`relative min-h-[40px] px-3 sm:px-4 py-1.5 rounded-lg text-xs sm:text-sm font-medium whitespace-nowrap transition-colors duration-200 cursor-pointer shrink-0 ${
                  active ? 'text-[#FAF8F5]' : 'text-[#6E6A63] hover:text-[#1C1B18]'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="scrapbook-subtab-pill"
                    transition={PIXEL_SPRING}
                    className="absolute inset-0 rounded-lg bg-[#1C1B18]"
                    aria-hidden="true"
                  />
                )}
                <span className="relative z-10">{tab.label}</span>
              </motion.button>
            );
          })}
        </div>
      </div>

      {activeSubTab === 'bucket' ? (
        <BucketListView
          items={bucketList}
          onAddItem={onAddBucketItem}
          onCheckOffToMemory={onCheckOffBucketItem}
          onDeleteItem={onDeleteBucketItem}
        />
      ) : (
        <div className="space-y-8">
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

                          {mem.gymName && (
                            <p
                              data-testid="scrapbook-gym-tag"
                              className="text-xs font-medium text-[#D96B43] flex items-center gap-1.5 pt-0.5"
                            >
                              <MapPin className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                              <span className="truncate">
                                {mem.gymName} ({mem.gymCategory ?? 'Outpost'}) · +{mem.gymXpAwarded ?? 120} XP
                              </span>
                            </p>
                          )}

                          {mem.coopFriendNames && mem.coopFriendNames.length > 0 && (
                            <p
                              data-testid="scrapbook-coop-tag"
                              className="text-xs font-medium text-[#2D4F3E] flex items-center gap-1.5 pt-0.5"
                            >
                              <Users className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                              <span className="truncate">
                                With {mem.coopFriendNames.join(', ')}
                                {mem.coopBonusApplied ? ' · +25% Co-op XP' : ''}
                              </span>
                            </p>
                          )}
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

          {/* Collectible Landmark Stamps Section */}
          <div className="space-y-4 pt-2" data-testid="landmark-stamps-section">
            <div className="flex items-baseline justify-between gap-4">
              <h2 className="font-editorial text-2xl font-semibold text-[#1C1B18]">
                Landmark Stamps
              </h2>
              <span className="text-xs font-medium text-[#6E6A63] tabular-nums">
                {landmarkStamps.length} {landmarkStamps.length === 1 ? 'outpost claimed' : 'outposts claimed'}
              </span>
            </div>

            {landmarkStamps.length === 0 ? (
              <div className="bg-white border border-dashed border-[#E8E4DC] rounded-2xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <h3 className="font-editorial text-lg font-semibold text-[#1C1B18]">
                    Claim your first Local Outpost Stamp
                  </h3>
                  <p className="text-xs sm:text-sm text-[#6E6A63] max-w-lg">
                    Visit parks, libraries, museums, trails, or overlooks in the Explore map and check in offline to collect stamps here.
                  </p>
                </div>
                <motion.button
                  type="button"
                  onClick={onGoToExplore}
                  whileHover={PIXEL_HOVER}
                  whileTap={PIXEL_TAP}
                  transition={PIXEL_SPRING}
                  className="min-h-[44px] px-4 py-2 rounded-xl bg-[#D96B43] hover:bg-[#c55d37] text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-2 whitespace-nowrap cursor-pointer shrink-0 self-start sm:self-auto"
                >
                  <MapPin className="w-4 h-4" />
                  <span>Open Explore Map</span>
                </motion.button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {landmarkStamps.map((stamp, idx) => (
                  <motion.div
                    key={stamp.osmId}
                    data-testid={`landmark-stamp-card-${idx}`}
                    initial={{ opacity: 0, y: 10, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    transition={{
                      duration: 0.25,
                      delay: getStaggerDelay(idx, 0.03, 0.3),
                      ease: PIXEL_EASE,
                    }}
                    className="bg-white border-2 border-[#2D4F3E]/45 rounded-2xl p-4 sm:p-5 shadow-[0_2px_10px_rgba(28,27,24,0.04)] flex items-start gap-3.5"
                  >
                    <div className="w-12 h-12 rounded-full border-2 border-[#2D4F3E] bg-[#2D4F3E]/10 text-[#2D4F3E] flex items-center justify-center shrink-0">
                      <MapPin className="w-5 h-5" />
                    </div>
                    <div className="min-w-0 space-y-1 flex-1">
                      <div className="flex items-center justify-between gap-2 text-[11px] text-[#6E6A63]">
                        <span className="font-semibold text-[#2D4F3E]">{stamp.category}</span>
                        <span className="tabular-nums font-semibold text-[#D96B43]">+{stamp.xpAwarded} XP</span>
                      </div>
                      <h3 className="font-editorial text-base font-semibold text-[#1C1B18] leading-snug truncate">
                        {stamp.gymName}
                      </h3>
                      <p className="text-[11px] text-[#6E6A63] tabular-nums">
                        Claimed · {formatJournalDate(stamp.stampedAt)}
                      </p>
                    </div>
                  </motion.div>
                ))}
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
        </div>
      )}
    </section>
  );
};
