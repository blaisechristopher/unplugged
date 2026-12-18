import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Calendar, Check, Clock, MapPin, Users, X } from 'lucide-react';
import { GROUP_QUESTS } from '../data/groupQuests';
import type {
  Activity,
  FriendWithProfile,
  MeetupQuestInfo,
  VibeCategory,
  WhereLocation,
} from '../types/offscreen';
import { getInitials } from '../utils/friendsLogic';
import { PIXEL_EASE, PIXEL_HOVER, PIXEL_SPRING, PIXEL_TAP } from '../utils/motion';
import { useIsMobileViewport } from './MotionPrimitives';

export interface PlanMeetupSubmitPayload {
  quest: MeetupQuestInfo;
  invitedFriendUids: string[];
  isRightNow: boolean;
  scheduledFor: string | null;
  note: string;
  durationGoalMinutes: number;
  startImmediately: boolean;
}

interface PlanMeetupModalProps {
  isOpen: boolean;
  initialQuest: MeetupQuestInfo | null;
  activities: Activity[];
  friends: FriendWithProfile[];
  onClose: () => void;
  onSubmit: (payload: PlanMeetupSubmitPayload) => Promise<void>;
}

const DURATION_PRESETS = [15, 20, 30, 45, 60, 90, 120];
const WHERE_CHOICES: WhereLocation[] = ['With Friends', 'Outside', 'At Home'];
const VIBE_CHOICES: VibeCategory[] = ['Social', 'Outdoors', 'Creative', 'Active', 'Cozy Solo'];

function getDefaultDateTimeInput(): string {
  const d = new Date(Date.now() + 60 * 60 * 1000);
  d.setMinutes(0, 0, 0);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export const PlanMeetupModal: React.FC<PlanMeetupModalProps> = ({
  isOpen,
  initialQuest,
  activities,
  friends,
  onClose,
  onSubmit,
}) => {
  const isMobile = useIsMobileViewport();

  const libraryOptions = useMemo<MeetupQuestInfo[]>(() => {
    const groupMapped: MeetupQuestInfo[] = GROUP_QUESTS.map((gq) => ({
      title: gq.title,
      where: gq.setting === 'Indoors' ? 'At Home' : gq.setting === 'Anywhere' ? 'With Friends' : 'Outside',
      vibe: gq.energy === 'Creative' ? 'Creative' : gq.energy === 'Chill' ? 'Social' : 'Active',
      durationMinutes: gq.durationMinutes,
    }));
    const soloMapped: MeetupQuestInfo[] = activities.slice(0, 60).map((a) => ({
      title: a.title,
      where: a.where,
      vibe: a.vibe,
      durationMinutes: a.durationMinutes,
      isCustom: a.isCustom,
    }));
    return [...groupMapped, ...soloMapped];
  }, [activities]);

  const [questMode, setQuestMode] = useState<'library' | 'custom'>('library');
  const [selectedLibraryTitle, setSelectedLibraryTitle] = useState('');
  const [customTitle, setCustomTitle] = useState('');
  const [customWhere, setCustomWhere] = useState<WhereLocation>('With Friends');
  const [customVibe, setCustomVibe] = useState<VibeCategory>('Social');

  const [selectedFriendUids, setSelectedFriendUids] = useState<string[]>([]);
  const [scheduleMode, setScheduleMode] = useState<'right-now' | 'scheduled'>('right-now');
  const [scheduledLocal, setScheduledLocal] = useState(getDefaultDateTimeInput);
  const [startImmediately, setStartImmediately] = useState(false);
  const [note, setNote] = useState('');
  const [durationGoal, setDurationGoal] = useState(30);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const wasOpenRef = useRef(false);

  useEffect(() => {
    if (!isOpen) {
      wasOpenRef.current = false;
      return;
    }
    if (wasOpenRef.current) return;
    wasOpenRef.current = true;

    if (initialQuest) {
      const exactMatch = libraryOptions.find(
        (opt) => opt.title.toLowerCase() === initialQuest.title.toLowerCase(),
      );
      if (exactMatch) {
        setQuestMode('library');
        setSelectedLibraryTitle(exactMatch.title);
      } else {
        setQuestMode('custom');
        setCustomTitle(initialQuest.title);
        setCustomWhere(initialQuest.where);
        setCustomVibe(initialQuest.vibe);
      }
      setDurationGoal(
        DURATION_PRESETS.includes(initialQuest.durationMinutes)
          ? initialQuest.durationMinutes
          : initialQuest.durationMinutes <= 22
            ? 20
            : initialQuest.durationMinutes <= 38
              ? 30
              : initialQuest.durationMinutes <= 52
                ? 45
                : 60,
      );
    } else {
      setQuestMode('library');
      setSelectedLibraryTitle(libraryOptions[0]?.title ?? '');
      setCustomTitle('');
      setCustomWhere('With Friends');
      setCustomVibe('Social');
      setDurationGoal(30);
    }

    // Pre-select first friend cleanly if available so inviting is 1 tap
    setSelectedFriendUids(friends.length > 0 ? [friends[0].connection.friendUid] : []);
    setScheduleMode('right-now');
    setScheduledLocal(getDefaultDateTimeInput());
    setStartImmediately(false);
    setNote('');
    setError(null);
  }, [isOpen, initialQuest, libraryOptions, friends]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const toggleFriend = (uid: string) => {
    setSelectedFriendUids((prev) =>
      prev.includes(uid) ? prev.filter((id) => id !== uid) : [...prev, uid],
    );
    if (error) setError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    let resolvedQuest: MeetupQuestInfo | null = null;
    if (questMode === 'library') {
      const found = libraryOptions.find((opt) => opt.title === selectedLibraryTitle);
      resolvedQuest = found
        ? { ...found, durationMinutes: durationGoal }
        : null;
    } else {
      const clean = customTitle.trim();
      if (clean.length < 3) {
        setError('Enter a quest title (at least 3 characters).');
        return;
      }
      resolvedQuest = {
        title: clean,
        where: customWhere,
        vibe: customVibe,
        durationMinutes: durationGoal,
        isCustom: true,
      };
    }

    if (!resolvedQuest) {
      setError('Pick a quest for the meetup.');
      return;
    }

    if (selectedFriendUids.length === 0) {
      setError('Invite at least one accepted friend so the meetup stays friends-only.');
      return;
    }

    let scheduledIso: string | null = null;
    if (scheduleMode === 'scheduled') {
      const d = new Date(scheduledLocal);
      if (Number.isNaN(d.getTime())) {
        setError('Choose a valid date and time for your meetup.');
        return;
      }
      scheduledIso = d.toISOString();
    }

    try {
      setSubmitting(true);
      setError(null);
      await onSubmit({
        quest: resolvedQuest,
        invitedFriendUids: selectedFriendUids,
        isRightNow: scheduleMode === 'right-now',
        scheduledFor: scheduledIso,
        note: note.trim(),
        durationGoalMinutes: durationGoal,
        startImmediately: scheduleMode === 'right-now' && startImmediately,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create meetup.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="plan-meetup-backdrop"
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
          aria-labelledby="plan-meetup-title"
          data-testid="plan-meetup-modal"
        >
          <motion.div
            key="plan-meetup-sheet"
            initial={isMobile ? { y: '100%' } : { opacity: 0, scale: 0.94, y: 14 }}
            animate={isMobile ? { y: 0 } : { opacity: 1, scale: 1, y: 0 }}
            exit={isMobile ? { y: '100%' } : { opacity: 0, scale: 0.95, y: 8 }}
            transition={PIXEL_SPRING}
            className="w-full sm:max-w-lg bg-white border border-[#E8E4DC] rounded-t-3xl sm:rounded-2xl p-6 sm:p-7 shadow-[0_16px_48px_rgba(28,27,24,0.16)] space-y-5 max-h-[90vh] overflow-y-auto"
          >
            <div className="sm:hidden w-10 h-1 rounded-full bg-[#E8E4DC] mx-auto -mt-2 mb-1" aria-hidden="true" />

            <div className="flex items-start justify-between gap-4">
              <div className="space-y-1">
                <h2
                  id="plan-meetup-title"
                  className="font-editorial text-2xl font-semibold text-[#1C1B18]"
                >
                  Plan a Quest Together
                </h2>
                <p className="text-xs text-[#6E6A63]">
                  Friends-only co-op invite · +25% Co-op XP bonus when you finish together.
                </p>
              </div>
              <motion.button
                type="button"
                onClick={onClose}
                aria-label="Close meetup planner"
                whileTap={PIXEL_TAP}
                transition={PIXEL_SPRING}
                className="min-h-[44px] min-w-[44px] -mr-2 -mt-2 rounded-xl flex items-center justify-center text-[#6E6A63] hover:text-[#1C1B18] hover:bg-[#FAF8F5] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </motion.button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
              {/* 1. Quest Selector (Library or Custom) */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#6E6A63]">Choose a Quest</span>
                  <div className="inline-flex items-center gap-1 p-0.5 rounded-lg bg-[#FAF8F5] border border-[#E8E4DC]">
                    <button
                      type="button"
                      onClick={() => setQuestMode('library')}
                      className={`px-2.5 py-1 rounded-md text-xs font-medium cursor-pointer transition-colors ${
                        questMode === 'library'
                          ? 'bg-[#1C1B18] text-white'
                          : 'text-[#6E6A63] hover:text-[#1C1B18]'
                      }`}
                    >
                      Library
                    </button>
                    <button
                      type="button"
                      onClick={() => setQuestMode('custom')}
                      className={`px-2.5 py-1 rounded-md text-xs font-medium cursor-pointer transition-colors ${
                        questMode === 'custom'
                          ? 'bg-[#1C1B18] text-white'
                          : 'text-[#6E6A63] hover:text-[#1C1B18]'
                      }`}
                    >
                      Custom
                    </button>
                  </div>
                </div>

                {questMode === 'library' ? (
                  <select
                    aria-label="Select quest from library"
                    value={selectedLibraryTitle}
                    onChange={(e) => {
                      setSelectedLibraryTitle(e.target.value);
                      const match = libraryOptions.find((o) => o.title === e.target.value);
                      if (match && DURATION_PRESETS.includes(match.durationMinutes)) {
                        setDurationGoal(match.durationMinutes);
                      }
                    }}
                    className="w-full min-h-[46px] px-3.5 py-2 rounded-xl border border-[#E8E4DC] bg-[#FAF8F5] text-sm text-[#1C1B18] cursor-pointer focus:outline-none focus:border-[#D96B43]"
                  >
                    {libraryOptions.map((opt) => (
                      <option key={opt.title} value={opt.title}>
                        {opt.title} ({opt.durationMinutes}m)
                      </option>
                    ))}
                  </select>
                ) : (
                  <div className="space-y-2.5">
                    <input
                      type="text"
                      value={customTitle}
                      onChange={(e) => {
                        setCustomTitle(e.target.value);
                        if (error) setError(null);
                      }}
                      maxLength={140}
                      placeholder="e.g., Sunset bike ride & sketch at the overlook"
                      aria-label="Custom meetup quest title"
                      className="w-full min-h-[46px] px-3.5 py-2 rounded-xl border border-[#E8E4DC] bg-[#FAF8F5] text-sm text-[#1C1B18] focus:outline-none focus:border-[#D96B43]"
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <select
                        aria-label="Custom quest setting"
                        value={customWhere}
                        onChange={(e) => setCustomWhere(e.target.value as WhereLocation)}
                        className="min-h-[40px] px-3 py-1.5 rounded-xl border border-[#E8E4DC] bg-[#FAF8F5] text-xs font-medium text-[#1C1B18] cursor-pointer"
                      >
                        {WHERE_CHOICES.map((w) => (
                          <option key={w} value={w}>
                            {w}
                          </option>
                        ))}
                      </select>
                      <select
                        aria-label="Custom quest vibe"
                        value={customVibe}
                        onChange={(e) => setCustomVibe(e.target.value as VibeCategory)}
                        className="min-h-[40px] px-3 py-1.5 rounded-xl border border-[#E8E4DC] bg-[#FAF8F5] text-xs font-medium text-[#1C1B18] cursor-pointer"
                      >
                        {VIBE_CHOICES.map((v) => (
                          <option key={v} value={v}>
                            {v}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                )}
              </div>

              {/* 2. Accepted Friends Selector (Strictly Friends-Only) */}
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#6E6A63] inline-flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5 text-[#2D4F3E]" />
                    <span>Invite Accepted Friends</span>
                  </span>
                  <span className="text-[11px] text-[#6E6A63] tabular-nums">
                    {selectedFriendUids.length} selected
                  </span>
                </div>

                {friends.length === 0 ? (
                  <p className="text-xs text-[#6E6A63] bg-[#FAF8F5] border border-[#E8E4DC] rounded-xl p-3">
                    You don&apos;t have any accepted friends yet. Add friends in the Friends tab first to invite them.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-40 overflow-y-auto pr-0.5">
                    {friends.map(({ connection, profile }) => {
                      const picked = selectedFriendUids.includes(connection.friendUid);
                      return (
                        <button
                          key={connection.friendUid}
                          type="button"
                          aria-pressed={picked}
                          onClick={() => toggleFriend(connection.friendUid)}
                          className={`min-h-[44px] px-3 py-2 rounded-xl border text-left flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                            picked
                              ? 'bg-[#2D4F3E]/10 border-[#2D4F3E] text-[#1C1B18]'
                              : 'bg-[#FAF8F5] border-[#E8E4DC] text-[#6E6A63] hover:text-[#1C1B18]'
                          }`}
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            {profile.photoURL ? (
                              <img
                                src={profile.photoURL}
                                alt={profile.displayName}
                                referrerPolicy="no-referrer"
                                className="w-7 h-7 rounded-full object-cover border border-[#E8E4DC] shrink-0"
                              />
                            ) : (
                              <span className="w-7 h-7 rounded-full bg-white border border-[#E8E4DC] flex items-center justify-center text-[11px] font-semibold text-[#2D4F3E] shrink-0">
                                {getInitials(profile.displayName)}
                              </span>
                            )}
                            <span className="text-xs font-semibold text-[#1C1B18] truncate">
                              {profile.displayName}
                            </span>
                          </div>
                          {picked && <Check className="w-4 h-4 text-[#2D4F3E] shrink-0" />}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* 3. Date & Time or Right Now */}
              <div className="space-y-2.5">
                <span className="block text-xs font-semibold text-[#6E6A63] inline-flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-[#D96B43]" />
                  <span>When</span>
                </span>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setScheduleMode('right-now')}
                    className={`min-h-[42px] px-3 py-2 rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
                      scheduleMode === 'right-now'
                        ? 'bg-[#D96B43] border-[#D96B43] text-white'
                        : 'bg-[#FAF8F5] border-[#E8E4DC] text-[#6E6A63]'
                    }`}
                  >
                    Right Now
                  </button>
                  <button
                    type="button"
                    onClick={() => setScheduleMode('scheduled')}
                    className={`min-h-[42px] px-3 py-2 rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
                      scheduleMode === 'scheduled'
                        ? 'bg-[#D96B43] border-[#D96B43] text-white'
                        : 'bg-[#FAF8F5] border-[#E8E4DC] text-[#6E6A63]'
                    }`}
                  >
                    Pick Date &amp; Time
                  </button>
                </div>

                {scheduleMode === 'right-now' ? (
                  <label className="flex items-center gap-2.5 bg-[#FAF8F5] border border-[#E8E4DC] rounded-xl px-3.5 py-2.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={startImmediately}
                      onChange={(e) => setStartImmediately(e.target.checked)}
                      className="w-4 h-4 accent-[#2D4F3E] cursor-pointer"
                    />
                    <span className="text-xs font-medium text-[#1C1B18]">
                      Start synced Co-op Timer right away
                    </span>
                  </label>
                ) : (
                  <input
                    type="datetime-local"
                    aria-label="Meetup date and time"
                    value={scheduledLocal}
                    onChange={(e) => setScheduledLocal(e.target.value)}
                    className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#E8E4DC] bg-[#FAF8F5] text-sm text-[#1C1B18] focus:outline-none focus:border-[#D96B43]"
                  />
                )}
              </div>

              {/* 4. Casual Spot Note (Free Text Only, NO GPS) */}
              <div className="space-y-1.5">
                <label
                  htmlFor="meetup-spot-note"
                  className="block text-xs font-semibold text-[#6E6A63] inline-flex items-center gap-1.5"
                >
                  <MapPin className="w-3.5 h-3.5 text-[#2D4F3E]" />
                  <span>Casual Spot Note (optional)</span>
                </label>
                <input
                  id="meetup-spot-note"
                  type="text"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  maxLength={100}
                  placeholder="My backyard, Local library, On a call / park bench..."
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#E8E4DC] bg-[#FAF8F5] text-sm text-[#1C1B18] focus:outline-none focus:border-[#D96B43]"
                />
                <p className="text-[11px] text-[#6E6A63]">
                  Simple text note only. Never shares live GPS or street coordinates.
                </p>
              </div>

              {/* 5. Duration Goal */}
              <div className="space-y-2">
                <span className="block text-xs font-semibold text-[#6E6A63] inline-flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-[#D96B43]" />
                  <span>Duration Goal</span>
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {DURATION_PRESETS.map((mins) => {
                    const active = durationGoal === mins;
                    return (
                      <button
                        key={mins}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setDurationGoal(mins)}
                        className={`min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-semibold tabular-nums transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#1C1B18] text-white'
                            : 'bg-[#FAF8F5] border border-[#E8E4DC] text-[#6E6A63] hover:text-[#1C1B18]'
                        }`}
                      >
                        {mins >= 60 ? `${mins / 60}h` : `${mins}m`}
                      </button>
                    );
                  })}
                </div>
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
                  whileTap={PIXEL_TAP}
                  transition={PIXEL_SPRING}
                  className="min-h-[48px] px-4 py-2.5 rounded-xl border border-[#E8E4DC] bg-white text-sm font-medium text-[#6E6A63] hover:text-[#1C1B18] cursor-pointer"
                >
                  Cancel
                </motion.button>
                <motion.button
                  type="submit"
                  disabled={submitting || friends.length === 0}
                  whileHover={submitting ? undefined : PIXEL_HOVER}
                  whileTap={submitting ? undefined : PIXEL_TAP}
                  transition={PIXEL_SPRING}
                  className="min-h-[48px] flex-1 px-5 py-2.5 rounded-xl bg-[#2D4F3E] hover:bg-[#233f31] text-white text-sm font-semibold transition-colors cursor-pointer disabled:opacity-60"
                >
                  {submitting
                    ? 'Sending Invites...'
                    : scheduleMode === 'right-now' && startImmediately
                      ? 'Send Invites & Start Timer'
                      : 'Send Friend Invites'}
                </motion.button>
              </div>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
