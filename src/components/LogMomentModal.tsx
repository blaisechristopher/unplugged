import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Award, Clock, MapPin, Sparkles, Users, X } from 'lucide-react';
import { MOOD_OPTIONS } from '../data/activities';
import type {
  BadgeDefinition,
  GymCategory,
  MoodId,
  TimerPresetMinutes,
  VibeCategory,
  WhereLocation,
} from '../types/offscreen';
import { formatHoursMinutesLong } from '../utils/activeSessionLogic';
import { PIXEL_EASE, PIXEL_HOVER, PIXEL_SPRING, PIXEL_TAP } from '../utils/motion';
import {
  calculateSessionXp,
  formatDurationLabel,
  validateMemoryNote,
} from '../utils/offscreenLogic';
import { useIsMobileViewport } from './MotionPrimitives';

export interface SaveMemoryResult {
  xpEarned: number;
  previousLevel: number;
  newLevel: number;
  newRankTitle: string;
  newlyUnlockedBadges: BadgeDefinition[];
}

interface CoopFriendTag {
  uid: string;
  displayName: string;
}

interface GymRewardInfo {
  osmId: string;
  gymName: string;
  category: GymCategory;
  xpReward: number;
}

interface RunawayCheckInfo {
  rawElapsedMs: number;
  goalMinutes: TimerPresetMinutes;
}

interface LogMomentModalProps {
  isOpen: boolean;
  activityTitle: string;
  where: WhereLocation;
  vibe: VibeCategory;
  suggestedMinutes: number;
  currentStreak: number;
  coopFriends?: CoopFriendTag[];
  gymReward?: GymRewardInfo;
  runawayInfo?: RunawayCheckInfo;
  onClose: () => void;
  onSave: (payload: {
    activityTitle: string;
    where: WhereLocation;
    vibe: VibeCategory;
    durationMinutes: number;
    mood: MoodId;
    note: string;
  }) => Promise<SaveMemoryResult>;
  onFinishCelebration: () => void;
}

export const LogMomentModal: React.FC<LogMomentModalProps> = ({
  isOpen,
  activityTitle,
  where,
  vibe,
  suggestedMinutes,
  currentStreak,
  coopFriends,
  gymReward,
  runawayInfo,
  onClose,
  onSave,
  onFinishCelebration,
}) => {
  const isMobile = useIsMobileViewport();
  const [mood, setMood] = useState<MoodId>('calm');
  const [note, setNote] = useState('');
  const [durationMinutes, setDurationMinutes] = useState(suggestedMinutes);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [celebration, setCelebration] = useState<SaveMemoryResult | null>(null);

  useEffect(() => {
    if (isOpen) {
      setMood('calm');
      setNote('');
      setDurationMinutes(Math.max(5, suggestedMinutes));
      setError(null);
      setCelebration(null);
    }
  }, [isOpen, suggestedMinutes]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (celebration) {
          onFinishCelebration();
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, celebration, onClose, onFinishCelebration]);

  const isCoopSession = Boolean(coopFriends && coopFriends.length > 0);

  const xpPreview = useMemo(
    () => calculateSessionXp(durationMinutes, currentStreak, isCoopSession),
    [durationMinutes, currentStreak, isCoopSession],
  );
  const effectiveTotalXp = gymReward
    ? Math.max(xpPreview.totalXp, gymReward.xpReward)
    : xpPreview.totalXp;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const validationErr = validateMemoryNote(note);
    if (validationErr) {
      setError(validationErr);
      return;
    }

    try {
      setSaving(true);
      const result = await onSave({
        activityTitle,
        where,
        vibe,
        durationMinutes: Math.max(5, Math.min(720, Math.round(durationMinutes))),
        mood,
        note: note.trim(),
      });

      if (result.newLevel > result.previousLevel || result.newlyUnlockedBadges.length > 0) {
        setCelebration(result);
      } else {
        onFinishCelebration();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save your memory.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="log-moment-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2, ease: PIXEL_EASE }}
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              if (celebration) onFinishCelebration();
              else onClose();
            }
          }}
          className="fixed inset-0 z-50 bg-[#1C1B18]/45 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="log-moment-title"
        >
          <motion.div
            key="log-moment-sheet"
            initial={
              isMobile
                ? { y: '100%' }
                : { opacity: 0, scale: 0.94, y: 14 }
            }
            animate={
              isMobile
                ? { y: 0 }
                : { opacity: 1, scale: 1, y: 0 }
            }
            exit={
              isMobile
                ? { y: '100%' }
                : { opacity: 0, scale: 0.95, y: 8 }
            }
            transition={PIXEL_SPRING}
            className="w-full sm:max-w-lg bg-white border border-[#E8E4DC] rounded-t-3xl sm:rounded-2xl p-6 sm:p-7 shadow-[0_16px_48px_rgba(28,27,24,0.16)] space-y-5 max-h-[90vh] overflow-y-auto"
          >
            <div className="sm:hidden w-10 h-1 rounded-full bg-[#E8E4DC] mx-auto -mt-2 mb-1" aria-hidden="true" />

            {celebration ? (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.26, ease: PIXEL_EASE }}
                className="space-y-5"
                data-testid="celebration-banner"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="space-y-1">
                    <p className="text-xs font-semibold text-[#2D4F3E] tracking-wide">
                      Field Journal Updated
                    </p>
                    <h2
                      id="log-moment-title"
                      className="font-editorial text-2xl sm:text-3xl font-semibold text-[#1C1B18]"
                    >
                      Moment Saved!
                    </h2>
                  </div>
                  <motion.button
                    type="button"
                    onClick={onFinishCelebration}
                    aria-label="Close celebration dialog"
                    whileTap={PIXEL_TAP}
                    transition={PIXEL_SPRING}
                    className="min-h-[44px] min-w-[44px] -mr-2 -mt-2 rounded-xl flex items-center justify-center text-[#6E6A63] hover:text-[#1C1B18] hover:bg-[#FAF8F5] cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </motion.button>
                </div>

                <div className="bg-[#FAF8F5] border border-[#E8E4DC] rounded-2xl p-4 flex items-center justify-between">
                  <span className="text-sm font-medium text-[#1C1B18]">Experience Earned</span>
                  <span className="font-editorial text-2xl font-semibold text-[#D96B43] tabular-nums">
                    +{celebration.xpEarned} XP
                  </span>
                </div>

                {celebration.newLevel > celebration.previousLevel && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.96 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={PIXEL_SPRING}
                    className="bg-[#D96B43]/10 border border-[#D96B43]/35 rounded-2xl p-4 space-y-1"
                  >
                    <div className="flex items-center gap-2 text-[#D96B43] text-xs font-semibold">
                      <Sparkles className="w-4 h-4" />
                      <span>Rank Up</span>
                    </div>
                    <p className="font-editorial text-xl font-semibold text-[#1C1B18]">
                      Level {celebration.newLevel}: {celebration.newRankTitle}
                    </p>
                  </motion.div>
                )}

                {celebration.newlyUnlockedBadges.length > 0 && (
                  <div className="bg-[#2D4F3E]/8 border border-[#2D4F3E]/30 rounded-2xl p-4 space-y-3">
                    <div className="flex items-center gap-2 text-[#2D4F3E] text-xs font-semibold">
                      <Award className="w-4 h-4" />
                      <span>
                        New Field {celebration.newlyUnlockedBadges.length === 1 ? 'Stamp' : 'Stamps'} Unlocked
                      </span>
                    </div>
                    <div className="space-y-2">
                      {celebration.newlyUnlockedBadges.map((badge, idx) => (
                        <motion.div
                          key={badge.id}
                          initial={{ opacity: 0, y: 8 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ duration: 0.25, delay: idx * 0.04, ease: PIXEL_EASE }}
                          className="bg-white border border-[#E8E4DC] rounded-xl p-3 flex items-center justify-between gap-3"
                        >
                          <div>
                            <p className="text-sm font-semibold text-[#1C1B18]">{badge.name}</p>
                            <p className="text-xs text-[#6E6A63]">{badge.description}</p>
                          </div>
                          <span
                            className={`text-[11px] font-semibold px-2 py-0.5 rounded-md border ${
                              badge.accent === 'sage'
                                ? 'text-[#2D4F3E] border-[#2D4F3E]/40'
                                : 'text-[#D96B43] border-[#D96B43]/40'
                            }`}
                          >
                            Stamped
                          </span>
                        </motion.div>
                      ))}
                    </div>
                  </div>
                )}

                <motion.button
                  type="button"
                  onClick={onFinishCelebration}
                  whileHover={PIXEL_HOVER}
                  whileTap={PIXEL_TAP}
                  transition={PIXEL_SPRING}
                  className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-[#2D4F3E] hover:bg-[#233f31] text-white text-sm font-semibold cursor-pointer transition-colors"
                >
                  View in Scrapbook
                </motion.button>
              </motion.div>
            ) : (
              <>
                <div className="flex items-start justify-between gap-4">
                  <div className="space-y-1">
                    <h2
                      id="log-moment-title"
                      className="font-editorial text-2xl font-semibold text-[#1C1B18]"
                    >
                      Log This Moment
                    </h2>
                    <p className="text-xs text-[#6E6A63]">
                      {where} · {vibe} · {formatDurationLabel(durationMinutes)}
                    </p>
                  </div>
                  <motion.button
                    type="button"
                    onClick={onClose}
                    aria-label="Close Log This Moment dialog"
                    whileTap={PIXEL_TAP}
                    transition={PIXEL_SPRING}
                    className="min-h-[44px] min-w-[44px] -mr-2 -mt-2 rounded-xl flex items-center justify-center text-[#6E6A63] hover:text-[#1C1B18] hover:bg-[#FAF8F5] transition-colors cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </motion.button>
                </div>

                <div className="bg-[#FAF8F5] border border-[#E8E4DC] rounded-xl p-3.5 space-y-2">
                  <p className="text-sm font-medium text-[#1C1B18]">{activityTitle}</p>
                  {gymReward && (
                    <p
                      data-testid="log-moment-gym-badge"
                      className="text-xs font-medium text-[#2D4F3E] flex items-center gap-1.5"
                    >
                      <MapPin className="w-3.5 h-3.5 shrink-0" />
                      <span>
                        Outpost Gym: {gymReward.gymName} ({gymReward.category} Landmark Stamp)
                      </span>
                    </p>
                  )}
                  {coopFriends && coopFriends.length > 0 && (
                    <p
                      data-testid="log-moment-coop-friends"
                      className="text-xs font-medium text-[#2D4F3E] flex items-center gap-1.5"
                    >
                      <Users className="w-3.5 h-3.5 shrink-0" />
                      <span>
                        Co-op Hangout with {coopFriends.map((f) => f.displayName).join(', ')}
                      </span>
                    </p>
                  )}
                </div>

                {/* +XP Earned Breakdown */}
                <div
                  data-testid="xp-breakdown"
                  className="bg-[#FAF8F5] border border-[#E8E4DC] rounded-xl p-3.5 space-y-1.5 text-xs"
                >
                  <div className="flex items-center justify-between text-[#6E6A63]">
                    <span>Time unplugged ({durationMinutes}m)</span>
                    <span className="tabular-nums font-medium text-[#1C1B18]">+{xpPreview.timeXp} XP</span>
                  </div>
                  <div className="flex items-center justify-between text-[#6E6A63]">
                    <span>Quest completion bonus</span>
                    <span className="tabular-nums font-medium text-[#1C1B18]">+{xpPreview.questBonusXp} XP</span>
                  </div>
                  {xpPreview.streakBonusXp > 0 && (
                    <div className="flex items-center justify-between text-[#2D4F3E] font-medium">
                      <span>3+ day streak bonus (1.25x)</span>
                      <span className="tabular-nums">+{xpPreview.streakBonusXp} XP</span>
                    </div>
                  )}
                  {xpPreview.coopBonusXp > 0 && (
                    <div
                      data-testid="coop-xp-bonus-row"
                      className="flex items-center justify-between text-[#D96B43] font-semibold"
                    >
                      <span>Co-op group bonus (+25%)</span>
                      <span className="tabular-nums">+{xpPreview.coopBonusXp} XP</span>
                    </div>
                  )}
                  {gymReward && effectiveTotalXp > xpPreview.totalXp && (
                    <div className="flex items-center justify-between text-[#2D4F3E] font-semibold">
                      <span>Outpost Gym Stamp bonus</span>
                      <span className="tabular-nums">+{effectiveTotalXp - xpPreview.totalXp} XP</span>
                    </div>
                  )}
                  <div className="pt-1.5 border-t border-[#E8E4DC] flex items-center justify-between font-semibold text-[#D96B43]">
                    <span>XP Earned</span>
                    <span className="tabular-nums text-sm">+{effectiveTotalXp} XP</span>
                  </div>
                </div>

                <form onSubmit={handleSubmit} className="space-y-5">
                  <div className="space-y-2">
                    <span className="block text-xs font-semibold text-[#6E6A63]">
                      How did that offline time feel?
                    </span>
                    <div className="grid grid-cols-5 gap-2" role="radiogroup" aria-label="Select mood">
                      {MOOD_OPTIONS.map((opt) => {
                        const selected = mood === opt.id;
                        return (
                          <motion.button
                            key={opt.id}
                            type="button"
                            role="radio"
                            aria-checked={selected}
                            onClick={() => setMood(opt.id)}
                            whileHover={PIXEL_HOVER}
                            whileTap={PIXEL_TAP}
                            animate={{ scale: selected ? 1.02 : 1 }}
                            transition={PIXEL_SPRING}
                            className={`min-h-[60px] px-1.5 py-2 rounded-xl border flex flex-col items-center justify-center gap-1 transition-colors duration-150 cursor-pointer ${
                              selected
                                ? 'bg-[#2D4F3E] text-white border-[#2D4F3E]'
                                : 'bg-[#FAF8F5] text-[#1C1B18] border-[#E8E4DC] hover:border-[#6E6A63]'
                            }`}
                          >
                            <span className="text-lg leading-none" aria-hidden="true">
                              {opt.emoji}
                            </span>
                            <span className="text-[11px] font-medium leading-none">{opt.label}</span>
                          </motion.button>
                        );
                      })}
                    </div>
                  </div>

                  {runawayInfo ? (
                    <div
                      data-testid="runaway-duration-check"
                      className="rounded-xl border border-[#D96B43]/35 bg-[#D96B43]/8 p-4 space-y-3"
                    >
                      <div className="flex items-start gap-2.5">
                        <Clock className="w-4 h-4 text-[#D96B43] shrink-0 mt-0.5" aria-hidden="true" />
                        <p className="text-xs sm:text-sm font-medium text-[#1C1B18] leading-snug">
                          Looks like this ran for{' '}
                          <span className="font-semibold text-[#D96B43]">
                            {formatHoursMinutesLong(runawayInfo.rawElapsedMs)}
                          </span>{' '}
                          — how long were you actually doing this?
                        </p>
                      </div>

                      <div className="flex flex-wrap gap-1.5">
                        {runawayInfo.goalMinutes !== null && (
                          <button
                            type="button"
                            data-testid="runaway-btn-goal"
                            onClick={() => setDurationMinutes(runawayInfo.goalMinutes!)}
                            className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                              durationMinutes === runawayInfo.goalMinutes
                                ? 'bg-[#1C1B18] text-white'
                                : 'bg-white border border-[#E8E4DC] text-[#1C1B18] hover:border-[#D96B43]'
                            }`}
                          >
                            Use Goal Time ({formatDurationLabel(runawayInfo.goalMinutes)})
                          </button>
                        )}
                        {[
                          { label: '30m', minutes: 30 },
                          { label: '1h', minutes: 60 },
                          { label: '2h', minutes: 120 },
                        ].map((preset) => (
                          <button
                            key={preset.label}
                            type="button"
                            data-testid={`runaway-btn-${preset.minutes}`}
                            onClick={() => setDurationMinutes(preset.minutes)}
                            className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                              durationMinutes === preset.minutes
                                ? 'bg-[#1C1B18] text-white'
                                : 'bg-white border border-[#E8E4DC] text-[#1C1B18] hover:border-[#D96B43]'
                            }`}
                          >
                            {preset.label}
                          </button>
                        ))}
                      </div>

                      <div className="grid grid-cols-2 gap-3 pt-1">
                        <div className="space-y-1">
                          <label htmlFor="memory-hours" className="block text-[11px] font-semibold text-[#6E6A63]">
                            Hours
                          </label>
                          <input
                            id="memory-hours"
                            type="number"
                            min={0}
                            max={12}
                            value={Math.floor(durationMinutes / 60)}
                            onChange={(e) => {
                              const hrs = Math.max(0, Math.min(12, Math.floor(Number(e.target.value) || 0)));
                              const mins = durationMinutes % 60;
                              setDurationMinutes(Math.max(5, Math.min(720, hrs * 60 + mins)));
                            }}
                            className="w-full min-h-[42px] px-3 py-1.5 rounded-xl border border-[#E8E4DC] bg-white text-sm tabular-nums text-[#1C1B18] focus:outline-none focus:border-[#D96B43]"
                          />
                        </div>
                        <div className="space-y-1">
                          <label htmlFor="memory-minutes" className="block text-[11px] font-semibold text-[#6E6A63]">
                            Minutes
                          </label>
                          <input
                            id="memory-minutes"
                            type="number"
                            min={0}
                            max={59}
                            value={durationMinutes % 60}
                            onChange={(e) => {
                              const hrs = Math.floor(durationMinutes / 60);
                              const mins = Math.max(0, Math.min(59, Math.floor(Number(e.target.value) || 0)));
                              setDurationMinutes(Math.max(5, Math.min(720, hrs * 60 + mins)));
                            }}
                            className="w-full min-h-[42px] px-3 py-1.5 rounded-xl border border-[#E8E4DC] bg-white text-sm tabular-nums text-[#1C1B18] focus:outline-none focus:border-[#D96B43]"
                          />
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-1.5">
                      <label htmlFor="memory-duration" className="block text-xs font-semibold text-[#6E6A63]">
                        Time spent unplugged (minutes)
                      </label>
                      <input
                        id="memory-duration"
                        type="number"
                        min={5}
                        max={480}
                        value={durationMinutes}
                        onChange={(e) => setDurationMinutes(Number(e.target.value) || 5)}
                        className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#E8E4DC] bg-[#FAF8F5] text-sm tabular-nums text-[#1C1B18] focus:outline-none focus:border-[#D96B43]"
                      />
                    </div>
                  )}

                  <div className="space-y-1.5">
                    <label htmlFor="memory-note" className="block text-xs font-semibold text-[#6E6A63]">
                      Quick memory note (1–2 sentences)
                    </label>
                    <textarea
                      id="memory-note"
                      rows={3}
                      value={note}
                      onChange={(e) => {
                        setNote(e.target.value);
                        if (error) setError(null);
                      }}
                      placeholder="What did you notice, make, or enjoy?"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8E4DC] bg-[#FAF8F5] text-sm text-[#1C1B18] focus:outline-none focus:border-[#D96B43] resize-none"
                    />
                  </div>

                  {error && (
                    <p role="alert" className="text-xs font-medium text-[#D96B43]">
                      {error}
                    </p>
                  )}

                  <div className="flex items-center gap-3 pt-1">
                    <motion.button
                      type="button"
                      onClick={onClose}
                      whileHover={PIXEL_HOVER}
                      whileTap={PIXEL_TAP}
                      transition={PIXEL_SPRING}
                      className="min-h-[48px] px-4 py-2.5 rounded-xl border border-[#E8E4DC] bg-white text-sm font-medium text-[#6E6A63] hover:text-[#1C1B18] cursor-pointer"
                    >
                      Cancel
                    </motion.button>
                    <motion.button
                      type="submit"
                      disabled={saving}
                      whileHover={saving ? undefined : PIXEL_HOVER}
                      whileTap={saving ? undefined : PIXEL_TAP}
                      transition={PIXEL_SPRING}
                      className="min-h-[48px] flex-1 px-5 py-2.5 rounded-xl bg-[#D96B43] hover:bg-[#c55d37] text-white text-sm font-semibold transition-colors duration-200 cursor-pointer disabled:opacity-60"
                    >
                      {saving ? 'Saving...' : 'Save Memory'}
                    </motion.button>
                  </div>
                </form>
              </>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
