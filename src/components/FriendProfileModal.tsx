import React, { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Award,
  CalendarCheck,
  CheckSquare,
  Clock,
  Coffee,
  Flame,
  Footprints,
  Hourglass,
  Trees,
  Users,
  Wrench,
  Palette,
  X,
} from 'lucide-react';
import { FIELD_STAMPS } from '../data/activities';
import type { BadgeId, PublicProfile } from '../types/offscreen';
import { getInitials } from '../utils/friendsLogic';
import { getStaggerDelay, PIXEL_EASE, PIXEL_SPRING, PIXEL_TAP } from '../utils/motion';
import { formatJournalDate, getRankProgress } from '../utils/offscreenLogic';
import { useIsMobileViewport } from './MotionPrimitives';

interface FriendProfileModalProps {
  profile: PublicProfile | null;
  onClose: () => void;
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

export const FriendProfileModal: React.FC<FriendProfileModalProps> = ({
  profile,
  onClose,
}) => {
  const isMobile = useIsMobileViewport();

  useEffect(() => {
    if (!profile) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [profile, onClose]);

  const rankInfo = profile ? getRankProgress(profile.xp) : null;
  const earnedStamps = profile
    ? FIELD_STAMPS.filter((s) => Boolean(profile.unlockedBadges[s.id]))
    : [];

  return (
    <AnimatePresence>
      {profile && rankInfo && (
        <motion.div
          key="friend-profile-backdrop"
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
          aria-labelledby="friend-profile-title"
          data-testid="friend-profile-modal"
        >
          <motion.div
            key="friend-profile-sheet"
            initial={isMobile ? { y: '100%' } : { opacity: 0, scale: 0.94, y: 14 }}
            animate={isMobile ? { y: 0 } : { opacity: 1, scale: 1, y: 0 }}
            exit={isMobile ? { y: '100%' } : { opacity: 0, scale: 0.95, y: 8 }}
            transition={PIXEL_SPRING}
            className="w-full sm:max-w-lg bg-white border border-[#E8E4DC] rounded-t-3xl sm:rounded-2xl p-6 sm:p-7 shadow-[0_16px_48px_rgba(28,27,24,0.16)] space-y-5 max-h-[90vh] overflow-y-auto"
          >
            <div className="sm:hidden w-10 h-1 rounded-full bg-[#E8E4DC] mx-auto -mt-2 mb-1" aria-hidden="true" />

            {/* Header: Avatar + Name + Friend Code */}
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3.5 min-w-0">
                {profile.photoURL ? (
                  <img
                    src={profile.photoURL}
                    alt={profile.displayName}
                    referrerPolicy="no-referrer"
                    className="w-14 h-14 rounded-full object-cover border border-[#E8E4DC] shrink-0"
                  />
                ) : (
                  <div className="w-14 h-14 rounded-full bg-[#2D4F3E]/12 border border-[#2D4F3E]/25 flex items-center justify-center text-[#2D4F3E] font-editorial text-lg font-semibold shrink-0">
                    {getInitials(profile.displayName)}
                  </div>
                )}

                <div className="min-w-0 space-y-0.5">
                  <h2
                    id="friend-profile-title"
                    className="font-editorial text-2xl font-semibold text-[#1C1B18] truncate"
                  >
                    {profile.displayName}
                  </h2>
                  <p className="text-xs text-[#6E6A63] tabular-nums">
                    {profile.friendCode} · Level {profile.level} {profile.rankTitle}
                  </p>
                </div>
              </div>

              <motion.button
                type="button"
                onClick={onClose}
                aria-label="Close friend profile"
                whileTap={PIXEL_TAP}
                transition={PIXEL_SPRING}
                className="min-h-[44px] min-w-[44px] -mr-2 -mt-2 rounded-xl flex items-center justify-center text-[#6E6A63] hover:text-[#1C1B18] hover:bg-[#FAF8F5] transition-colors cursor-pointer shrink-0"
              >
                <X className="w-5 h-5" />
              </motion.button>
            </div>

            {/* XP Progress Bar */}
            <div className="bg-[#FAF8F5] border border-[#E8E4DC] rounded-xl p-4 space-y-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-[#D96B43]">
                  Level {rankInfo.currentRank.level} · {profile.rankTitle}
                </span>
                <span className="font-semibold text-[#1C1B18] tabular-nums">
                  {profile.xp.toLocaleString()} XP
                </span>
              </div>
              <div className="w-full h-2 rounded-full bg-[#E8E4DC] overflow-hidden">
                <motion.div
                  className="h-full bg-[#D96B43] rounded-full"
                  initial={{ width: 0 }}
                  animate={{ width: `${rankInfo.progressPercent}%` }}
                  transition={{ duration: 0.65, ease: PIXEL_EASE }}
                />
              </div>
            </div>

            {/* 3 Public Stat Cards */}
            <div className="grid grid-cols-3 gap-2.5">
              <div className="bg-[#FAF8F5] border border-[#E8E4DC] rounded-xl p-3">
                <span className="block text-[11px] font-medium text-[#6E6A63]">
                  Hours Unplugged
                </span>
                <p className="font-editorial text-xl font-semibold text-[#1C1B18] tabular-nums mt-0.5">
                  {profile.totalHours.toFixed(1)}h
                </p>
              </div>
              <div className="bg-[#FAF8F5] border border-[#E8E4DC] rounded-xl p-3">
                <span className="block text-[11px] font-medium text-[#6E6A63]">
                  Quests Done
                </span>
                <p className="font-editorial text-xl font-semibold text-[#2D4F3E] tabular-nums mt-0.5">
                  {profile.questsCompleted}
                </p>
              </div>
              <div className="bg-[#FAF8F5] border border-[#E8E4DC] rounded-xl p-3">
                <span className="block text-[11px] font-medium text-[#6E6A63]">
                  Streak
                </span>
                <p className="font-editorial text-xl font-semibold text-[#D96B43] tabular-nums mt-0.5">
                  {profile.currentStreak} {profile.currentStreak === 1 ? 'day' : 'days'}
                </p>
              </div>
            </div>

            {/* Earned Field Stamps */}
            <div className="space-y-3 pt-1">
              <div className="flex items-baseline justify-between">
                <h3 className="font-editorial text-lg font-semibold text-[#1C1B18]">
                  Earned Field Stamps
                </h3>
                <span className="text-xs text-[#6E6A63] tabular-nums">
                  {earnedStamps.length} of {FIELD_STAMPS.length}
                </span>
              </div>

              {earnedStamps.length === 0 ? (
                <p className="text-sm text-[#6E6A63] bg-[#FAF8F5] border border-[#E8E4DC] rounded-xl p-4">
                  No Field Stamps earned yet — their first quest stamp will appear here.
                </p>
              ) : (
                <div className="grid grid-cols-2 gap-2.5">
                  {earnedStamps.map((stamp, idx) => {
                    const Icon = STAMP_ICONS[stamp.id];
                    const isSage = stamp.accent === 'sage';
                    const unlockedAt = profile.unlockedBadges[stamp.id];
                    return (
                      <motion.div
                        key={stamp.id}
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{
                          duration: 0.24,
                          delay: getStaggerDelay(idx, 0.03, 0.24),
                          ease: PIXEL_EASE,
                        }}
                        className="bg-[#FAF8F5] border border-[#E8E4DC] rounded-xl p-3 flex items-center gap-2.5"
                      >
                        <div
                          className={`w-9 h-9 rounded-full border flex items-center justify-center shrink-0 ${
                            isSage
                              ? 'border-[#2D4F3E] bg-[#2D4F3E]/10 text-[#2D4F3E]'
                              : 'border-[#D96B43] bg-[#D96B43]/10 text-[#D96B43]'
                          }`}
                        >
                          <Icon className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-[#1C1B18] truncate">
                            {stamp.name}
                          </p>
                          <p className="text-[11px] text-[#6E6A63] truncate">
                            {unlockedAt ? formatJournalDate(unlockedAt) : 'Stamped'}
                          </p>
                        </div>
                      </motion.div>
                    );
                  })}
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
