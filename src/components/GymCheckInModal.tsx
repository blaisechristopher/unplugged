import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Award, Check, Clock, MapPin, Play, ShieldCheck, Sparkles, Timer, Users, X } from 'lucide-react';
import { MOOD_OPTIONS } from '../data/activities';
import type { GymPublicRecord, MoodId, OutpostGym } from '../types/offscreen';
import { formatMilesDistance } from '../utils/exploreLogic';
import { PIXEL_EASE, PIXEL_HOVER, PIXEL_SPRING, PIXEL_TAP } from '../utils/motion';
import { useIsMobileViewport } from './MotionPrimitives';

interface GymCheckInModalProps {
  gym: OutpostGym | null;
  record: GymPublicRecord | undefined;
  isAlreadyStamped: boolean;
  onClose: () => void;
  onStartGymTimer: (gym: OutpostGym) => void;
  onCompleteInstantCheckIn: (payload: {
    gym: OutpostGym;
    mood: MoodId;
    note: string;
    durationMinutes: number;
  }) => Promise<void>;
}

export const GymCheckInModal: React.FC<GymCheckInModalProps> = ({
  gym,
  record,
  isAlreadyStamped,
  onClose,
  onStartGymTimer,
  onCompleteInstantCheckIn,
}) => {
  const isMobile = useIsMobileViewport();
  const [instantMode, setInstantMode] = useState(false);
  const [mood, setMood] = useState<MoodId>('inspired');
  const [note, setNote] = useState('');
  const [durationMinutes, setDurationMinutes] = useState(20);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [completedBanner, setCompletedBanner] = useState<{
    gymName: string;
    xpAwarded: number;
    isNewStamp: boolean;
  } | null>(null);

  useEffect(() => {
    if (!gym) return;
    setInstantMode(false);
    setMood('inspired');
    setNote('');
    setDurationMinutes(gym.suggestedMinutes);
    setError(null);
    setCompletedBanner(null);
  }, [gym]);

  useEffect(() => {
    if (!gym) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [gym, onClose]);

  const handleInstantSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!gym) return;
    const cleanNote = note.trim() || `Visited ${gym.name} (${gym.category} Outpost).`;

    try {
      setSubmitting(true);
      setError(null);
      await onCompleteInstantCheckIn({
        gym,
        mood,
        note: cleanNote,
        durationMinutes: Math.max(5, Math.min(240, Math.round(durationMinutes))),
      });
      setCompletedBanner({
        gymName: gym.name,
        xpAwarded: gym.xpReward,
        isNewStamp: !isAlreadyStamped,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not complete check-in.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      {gym && (
        <motion.div
          key="gym-checkin-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2, ease: PIXEL_EASE }}
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
          className="fixed inset-0 z-50 bg-[#1C1B18]/45 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="gym-checkin-title"
          data-testid="gym-checkin-modal"
        >
          <motion.div
            key="gym-checkin-sheet"
            initial={isMobile ? { y: '100%' } : { opacity: 0, scale: 0.94, y: 14 }}
            animate={isMobile ? { y: 0 } : { opacity: 1, scale: 1, y: 0 }}
            exit={isMobile ? { y: '100%' } : { opacity: 0, scale: 0.95, y: 8 }}
            transition={PIXEL_SPRING}
            className="w-full sm:max-w-lg bg-white border border-[#E8E4DC] rounded-t-3xl sm:rounded-2xl p-6 sm:p-7 shadow-[0_16px_48px_rgba(28,27,24,0.16)] space-y-5 max-h-[90vh] overflow-y-auto"
          >
            <div className="sm:hidden w-10 h-1 rounded-full bg-[#E8E4DC] mx-auto -mt-2 mb-1" aria-hidden="true" />

            {completedBanner ? (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className="space-y-5"
                data-testid="gym-checkin-success"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="space-y-1">
                    <p className="text-xs font-semibold text-[#2D4F3E] tracking-wide">
                      {completedBanner.isNewStamp ? 'New Landmark Stamp Earned' : 'Outpost Check-In Logged'}
                    </p>
                    <h2
                      id="gym-checkin-title"
                      className="font-editorial text-2xl sm:text-3xl font-semibold text-[#1C1B18]"
                    >
                      {completedBanner.gymName}
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={onClose}
                    aria-label="Close gym confirmation"
                    className="min-h-[44px] min-w-[44px] -mr-2 -mt-2 rounded-xl flex items-center justify-center text-[#6E6A63] hover:text-[#1C1B18] hover:bg-[#FAF8F5] cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="bg-[#2D4F3E]/8 border border-[#2D4F3E]/30 rounded-2xl p-4 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-full bg-[#2D4F3E] text-white flex items-center justify-center shrink-0">
                      <Award className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-[#1C1B18]">
                        {completedBanner.isNewStamp ? 'Added to Scrapbook Stamps' : 'Scrapbook Updated'}
                      </p>
                      <p className="text-xs text-[#6E6A63]">
                        Community outpost visit count incremented
                      </p>
                    </div>
                  </div>
                  <span className="font-editorial text-2xl font-semibold text-[#D96B43] tabular-nums shrink-0">
                    +{completedBanner.xpAwarded} XP
                  </span>
                </div>

                <motion.button
                  type="button"
                  onClick={onClose}
                  whileHover={PIXEL_HOVER}
                  whileTap={PIXEL_TAP}
                  transition={PIXEL_SPRING}
                  className="w-full min-h-[48px] px-5 py-2.5 rounded-xl bg-[#2D4F3E] hover:bg-[#233f31] text-white text-sm font-semibold cursor-pointer"
                >
                  Back to Outpost Map
                </motion.button>
              </motion.div>
            ) : (
              <>
                <div className="flex items-start justify-between gap-4">
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#6E6A63]">
                      <span className="font-semibold text-[#2D4F3E]">{gym.category} Outpost</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{formatMilesDistance(gym.distanceMiles)}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-semibold text-[#D96B43] tabular-nums">+{gym.xpReward} XP</span>
                    </div>
                    <h2
                      id="gym-checkin-title"
                      className="font-editorial text-2xl font-semibold text-[#1C1B18] leading-snug"
                    >
                      {gym.name}
                    </h2>
                  </div>

                  <button
                    type="button"
                    onClick={onClose}
                    aria-label="Close Outpost Gym modal"
                    className="min-h-[44px] min-w-[44px] -mr-2 -mt-2 rounded-xl flex items-center justify-center text-[#6E6A63] hover:text-[#1C1B18] hover:bg-[#FAF8F5] cursor-pointer shrink-0"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="bg-[#FAF8F5] border border-[#E8E4DC] rounded-xl p-4 space-y-2.5">
                  <p className="text-xs font-semibold text-[#D96B43] inline-flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Outpost Quest ({gym.difficultyLabel})</span>
                  </p>
                  <p className="text-sm text-[#1C1B18] leading-relaxed">{gym.questPrompt}</p>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#6E6A63] pt-1">
                    <span className="inline-flex items-center gap-1 tabular-nums">
                      <Clock className="w-3.5 h-3.5 text-[#2D4F3E]" />
                      Suggested: {gym.suggestedMinutes}m
                    </span>
                    <span className="inline-flex items-center gap-1 tabular-nums">
                      <Users className="w-3.5 h-3.5 text-[#D96B43]" />
                      {record?.totalCheckIns ?? 0}{' '}
                      {(record?.totalCheckIns ?? 0) === 1 ? 'community check-in' : 'community check-ins'}
                    </span>
                    {record?.topExplorerName && (
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-[#2D4F3E]" />
                        Top Explorer: {record.topExplorerName}
                      </span>
                    )}
                  </div>
                </div>

                {isAlreadyStamped && (
                  <div className="flex items-center gap-2 text-xs font-medium text-[#2D4F3E] bg-[#2D4F3E]/8 border border-[#2D4F3E]/25 rounded-xl px-3.5 py-2.5">
                    <ShieldCheck className="w-4 h-4 shrink-0" />
                    <span>
                      You already unlocked this Landmark Stamp. Visiting again still logs a new Scrapbook entry and increments community check-ins.
                    </span>
                  </div>
                )}

                {!instantMode ? (
                  <div className="space-y-3 pt-1">
                    <motion.button
                      type="button"
                      onClick={() => onStartGymTimer(gym)}
                      data-testid="start-gym-timer-btn"
                      whileHover={PIXEL_HOVER}
                      whileTap={PIXEL_TAP}
                      transition={PIXEL_SPRING}
                      className="w-full min-h-[48px] px-5 py-2.5 rounded-xl bg-[#D96B43] hover:bg-[#c55d37] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Timer className="w-4 h-4" />
                      <span>Start Offline Gym Timer (+{gym.xpReward} XP)</span>
                    </motion.button>

                    <motion.button
                      type="button"
                      onClick={() => setInstantMode(true)}
                      data-testid="open-instant-checkin-btn"
                      whileHover={PIXEL_HOVER}
                      whileTap={PIXEL_TAP}
                      transition={PIXEL_SPRING}
                      className="w-full min-h-[46px] px-5 py-2.5 rounded-xl border border-[#2D4F3E]/35 bg-[#FAF8F5] hover:bg-[#EFEAE0] text-[#2D4F3E] text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Check className="w-4 h-4" />
                      <span>Already Here — Log Check-In Now</span>
                    </motion.button>
                  </div>
                ) : (
                  <form onSubmit={handleInstantSubmit} className="space-y-4 pt-1 border-t border-[#E8E4DC]">
                    <div className="space-y-1.5">
                      <span className="block text-xs font-semibold text-[#6E6A63]">
                        How did the visit feel?
                      </span>
                      <div className="grid grid-cols-5 gap-1.5">
                        {MOOD_OPTIONS.map((opt) => {
                          const active = mood === opt.id;
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              aria-pressed={active}
                              onClick={() => setMood(opt.id)}
                              className={`min-h-[48px] p-1.5 rounded-xl border flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium cursor-pointer transition-colors ${
                                active
                                  ? 'bg-[#2D4F3E] border-[#2D4F3E] text-white'
                                  : 'bg-[#FAF8F5] border-[#E8E4DC] text-[#6E6A63] hover:text-[#1C1B18]'
                              }`}
                            >
                              <span aria-hidden="true" className="text-sm">{opt.emoji}</span>
                              <span>{opt.label}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label htmlFor="gym-visit-minutes" className="block text-xs font-semibold text-[#6E6A63]">
                        Minutes spent unplugged
                      </label>
                      <input
                        id="gym-visit-minutes"
                        type="number"
                        min={5}
                        max={240}
                        value={durationMinutes}
                        onChange={(e) => setDurationMinutes(Number(e.target.value) || 15)}
                        className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#E8E4DC] bg-[#FAF8F5] text-sm text-[#1C1B18] tabular-nums focus:outline-none focus:border-[#D96B43]"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label htmlFor="gym-visit-note" className="block text-xs font-semibold text-[#6E6A63]">
                        Brief note (optional — stays private in your Scrapbook)
                      </label>
                      <textarea
                        id="gym-visit-note"
                        rows={2}
                        maxLength={160}
                        value={note}
                        onChange={(e) => setNote(e.target.value)}
                        placeholder={`What did you spot or enjoy at ${gym.name}?`}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8E4DC] bg-[#FAF8F5] text-sm text-[#1C1B18] focus:outline-none focus:border-[#D96B43]"
                      />
                    </div>

                    {error && (
                      <p role="alert" className="text-xs font-medium text-[#D96B43]">
                        {error}
                      </p>
                    )}

                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => setInstantMode(false)}
                        className="min-h-[46px] px-4 py-2 rounded-xl border border-[#E8E4DC] bg-white text-sm font-medium text-[#6E6A63] cursor-pointer"
                      >
                        Back
                      </button>
                      <motion.button
                        type="submit"
                        disabled={submitting}
                        data-testid="confirm-gym-checkin-btn"
                        whileHover={submitting ? undefined : PIXEL_HOVER}
                        whileTap={submitting ? undefined : PIXEL_TAP}
                        transition={PIXEL_SPRING}
                        className="flex-1 min-h-[46px] px-5 py-2 rounded-xl bg-[#2D4F3E] hover:bg-[#233f31] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                      >
                        <Play className="w-3.5 h-3.5" />
                        <span>{submitting ? 'Claiming Stamp...' : `Complete & Claim Stamp (+${gym.xpReward} XP)`}</span>
                      </motion.button>
                    </div>
                  </form>
                )}
              </>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
