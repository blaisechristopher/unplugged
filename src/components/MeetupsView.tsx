import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  HelpCircle,
  MapPin,
  Play,
  Plus,
  Sparkles,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import type {
  FriendWithProfile,
  MeetupRsvpStatus,
  PublicProfile,
  QuestMeetup,
} from '../types/offscreen';
import { getInitials } from '../utils/friendsLogic';
import {
  computeMeetupElapsedSeconds,
  formatMeetupScheduleLabel,
  getGoingParticipantUids,
  partitionMeetupsForUser,
} from '../utils/meetupsLogic';
import {
  buildWavyArcPath,
  getStaggerDelay,
  PIXEL_EASE,
  PIXEL_HOVER,
  PIXEL_SPRING,
  PIXEL_TAP,
} from '../utils/motion';
import { formatClockSeconds, formatDurationLabel, formatJournalDate } from '../utils/offscreenLogic';

interface MeetupsViewProps {
  ownProfile: PublicProfile;
  isDemo: boolean;
  friends: FriendWithProfile[];
  meetups: QuestMeetup[];
  loggedMeetupIds: Set<string>;
  onOpenPlanner: () => void;
  onRsvpMeetup: (meetupId: string, rsvp: MeetupRsvpStatus) => Promise<void>;
  onStartMeetupSession: (meetupId: string) => Promise<void>;
  onFinishMeetupSession: (meetup: QuestMeetup) => Promise<void>;
  onLogPastMeetup: (meetup: QuestMeetup) => void;
  onDeleteMeetup: (meetupId: string) => Promise<void>;
}

const JoinedAvatarRow: React.FC<{
  uids: string[];
  profilesByUid: Record<string, PublicProfile>;
  hostName: string;
  hostUid: string;
}> = ({ uids, profilesByUid, hostName, hostUid }) => {
  if (uids.length === 0) return null;
  return (
    <div className="flex items-center gap-2">
      <div className="flex -space-x-2">
        {uids.slice(0, 6).map((uid) => {
          const p = profilesByUid[uid];
          const displayName = p?.displayName ?? (uid === hostUid ? hostName : 'Friend');
          return p?.photoURL ? (
            <img
              key={uid}
              src={p.photoURL}
              alt={displayName}
              title={displayName}
              referrerPolicy="no-referrer"
              className="w-7 h-7 rounded-full object-cover border-2 border-white shrink-0"
            />
          ) : (
            <span
              key={uid}
              title={displayName}
              className="w-7 h-7 rounded-full bg-[#2D4F3E]/12 border-2 border-white text-[10px] font-semibold text-[#2D4F3E] flex items-center justify-center shrink-0"
            >
              {getInitials(displayName)}
            </span>
          );
        })}
      </div>
      <span className="text-xs text-[#6E6A63] tabular-nums">
        {uids.length} {uids.length === 1 ? 'person joined' : 'joined'}
      </span>
    </div>
  );
};

export const MeetupsView: React.FC<MeetupsViewProps> = ({
  ownProfile,
  isDemo,
  friends,
  meetups,
  loggedMeetupIds,
  onOpenPlanner,
  onRsvpMeetup,
  onStartMeetupSession,
  onFinishMeetupSession,
  onLogPastMeetup,
  onDeleteMeetup,
}) => {
  const [busyId, setBusyId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());

  const profilesByUid = useMemo(() => {
    const map: Record<string, PublicProfile> = {
      [ownProfile.uid]: ownProfile,
    };
    for (const f of friends) {
      map[f.connection.friendUid] = f.profile;
    }
    return map;
  }, [ownProfile, friends]);

  const { activeSession, incomingInvites, upcomingMeetups, pastMeetups } = useMemo(
    () => partitionMeetupsForUser(meetups, ownProfile.uid),
    [meetups, ownProfile.uid],
  );

  // Synced wall-clock ticker driven strictly by startedAt timestamp (phone lock-resilient)
  useEffect(() => {
    if (!activeSession || !activeSession.startedAt) return;
    setNowMs(Date.now());
    const id = window.setInterval(() => {
      setNowMs(Date.now());
    }, 500);
    return () => window.clearInterval(id);
  }, [activeSession]);

  const elapsedSeconds = useMemo(() => {
    if (!activeSession) return 0;
    return computeMeetupElapsedSeconds(activeSession.startedAt, nowMs);
  }, [activeSession, nowMs]);

  const goalSeconds = activeSession ? activeSession.durationGoalMinutes * 60 : 1800;
  const remainingSeconds = Math.max(0, goalSeconds - elapsedSeconds);
  const progressRatio = Math.min(1, elapsedSeconds / Math.max(1, goalSeconds));
  const isGoalReached = elapsedSeconds >= goalSeconds;
  const ringPath = buildWavyArcPath({
    cx: 56,
    cy: 56,
    radius: 46,
    progress: Math.max(0.08, progressRatio),
    amplitude: 2.2,
    phase: (elapsedSeconds % 12) * 0.52,
    waves: 14,
  });

  const runAction = async (id: string, fn: () => Promise<void>) => {
    try {
      setBusyId(id);
      setActionError(null);
      await fn();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Unable to update meetup.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-7">
      {/* Header Row with "Plan a Quest Together" CTA */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white border border-[#E8E4DC] rounded-2xl p-5 sm:p-6 shadow-[0_2px_12px_rgba(28,27,24,0.04)]">
        <div className="space-y-1">
          <h2 className="font-editorial text-2xl font-semibold text-[#1C1B18]">
            Co-op Quest Meetups
          </h2>
          <p className="text-xs sm:text-sm text-[#6E6A63]">
            Invite accepted friends only, sync your Present Mode clock, and earn a +25% Co-op XP bonus together.
          </p>
        </div>

        <motion.button
          type="button"
          onClick={onOpenPlanner}
          data-testid="plan-meetup-btn"
          whileHover={PIXEL_HOVER}
          whileTap={PIXEL_TAP}
          transition={PIXEL_SPRING}
          className="min-h-[48px] px-5 py-2.5 rounded-xl bg-[#D96B43] hover:bg-[#c55d37] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
        >
          <Plus className="w-4 h-4" />
          <span>Plan a Quest Together</span>
        </motion.button>
      </div>

      {actionError && (
        <div
          role="alert"
          className="p-4 rounded-xl bg-[#D96B43]/10 border border-[#D96B43]/30 text-sm text-[#1C1B18]"
        >
          {actionError}
        </div>
      )}

      {/* Synced Active Co-op Session Timer Card */}
      <AnimatePresence initial={false}>
        {activeSession && (
          <motion.div
            key={`active-coop-${activeSession.id}`}
            initial={{ opacity: 0, y: 12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8 }}
            transition={PIXEL_SPRING}
            data-testid="active-coop-session-card"
            className="bg-white border-2 border-[#2D4F3E]/55 rounded-2xl p-6 sm:p-7 shadow-[0_8px_28px_rgba(45,79,62,0.08)]"
          >
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div className="flex items-center gap-5">
                {/* Synced Compact Progress Dial */}
                <div className="relative w-28 h-28 flex items-center justify-center shrink-0">
                  <svg className="w-full h-full -rotate-90" viewBox="0 0 112 112" aria-hidden="true">
                    <circle
                      cx="56"
                      cy="56"
                      r={46}
                      fill="none"
                      stroke="#E8E4DC"
                      strokeWidth="6"
                    />
                    <path
                      d={ringPath}
                      fill="none"
                      stroke={isGoalReached ? '#2D4F3E' : '#D96B43'}
                      strokeWidth="6"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                    <span className="text-[10px] font-semibold text-[#6E6A63]">
                      {isGoalReached ? 'Goal Met' : 'Synced'}
                    </span>
                    <span
                      data-testid="coop-timer-display"
                      className="font-editorial text-xl font-semibold text-[#1C1B18] tabular-nums"
                    >
                      {isGoalReached
                        ? formatClockSeconds(elapsedSeconds)
                        : formatClockSeconds(remainingSeconds)}
                    </span>
                  </div>
                </div>

                <div className="space-y-2 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[#2D4F3E]">
                    <span className="inline-flex items-center gap-1">
                      <Sparkles className="w-3.5 h-3.5 text-[#D96B43]" />
                      <span>Present Mode · Co-op Active</span>
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="text-[#D96B43] tabular-nums">
                      +25% Co-op XP
                    </span>
                  </div>

                  <h3 className="font-editorial text-2xl font-semibold text-[#1C1B18] leading-snug">
                    {activeSession.quest.title}
                  </h3>

                  <div className="flex flex-wrap items-center gap-3 text-xs text-[#6E6A63]">
                    <span>
                      Goal: {formatDurationLabel(activeSession.durationGoalMinutes)}
                    </span>
                    {activeSession.note && (
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-[#2D4F3E]" />
                        {activeSession.note}
                      </span>
                    )}
                  </div>

                  <JoinedAvatarRow
                    uids={getGoingParticipantUids(activeSession)}
                    profilesByUid={profilesByUid}
                    hostName={activeSession.hostName}
                    hostUid={activeSession.hostUid}
                  />
                </div>
              </div>

              <div className="flex flex-col sm:flex-row md:flex-col items-stretch sm:items-center md:items-end gap-2.5 shrink-0">
                <motion.button
                  type="button"
                  disabled={busyId === activeSession.id}
                  onClick={() =>
                    runAction(activeSession.id, () => onFinishMeetupSession(activeSession))
                  }
                  data-testid="finish-coop-session-btn"
                  whileHover={PIXEL_HOVER}
                  whileTap={PIXEL_TAP}
                  transition={PIXEL_SPRING}
                  className="min-h-[48px] px-5 py-3 rounded-xl bg-[#2D4F3E] hover:bg-[#233f31] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer disabled:opacity-60"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Finish Co-op Session</span>
                </motion.button>
                <span className="text-[11px] text-[#6E6A63] text-center md:text-right">
                  Phone lock safe · synced from start time
                </span>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Grid: Incoming Invites + Upcoming Meetups */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Incoming Invites */}
        <div
          data-testid="incoming-meetup-invites"
          className="lg:col-span-5 bg-white border border-[#E8E4DC] rounded-2xl p-5 sm:p-6 shadow-[0_2px_12px_rgba(28,27,24,0.04)] space-y-4"
        >
          <div className="flex items-baseline justify-between gap-2">
            <h3 className="font-editorial text-xl font-semibold text-[#1C1B18]">
              Incoming Invites
            </h3>
            <span className="text-xs font-semibold text-[#D96B43] tabular-nums">
              {incomingInvites.length} awaiting RSVP
            </span>
          </div>

          {incomingInvites.length === 0 ? (
            <div className="py-8 text-center space-y-2 border-t border-[#E8E4DC]">
              <Users className="w-6 h-6 text-[#6E6A63]/70 mx-auto" aria-hidden="true" />
              <p className="text-sm font-medium text-[#1C1B18]">No pending meetup invites.</p>
              <p className="text-xs text-[#6E6A63]">
                {isDemo
                  ? 'RSVP to invites or plan a new quest hangout with friends.'
                  : 'Invites from your accepted friends will appear here in real time.'}
              </p>
            </div>
          ) : (
            <div className="space-y-3.5">
              {incomingInvites.map((meetup, idx) => {
                const goingUids = getGoingParticipantUids(meetup);
                return (
                  <motion.div
                    key={meetup.id}
                    data-testid={`meetup-invite-card-${idx}`}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{
                      duration: 0.24,
                      delay: getStaggerDelay(idx, 0.03, 0.2),
                      ease: PIXEL_EASE,
                    }}
                    className="bg-[#FAF8F5] border border-[#D96B43]/35 rounded-xl p-4 space-y-3"
                  >
                    <div className="space-y-1">
                      <p className="text-xs font-semibold text-[#D96B43]">
                        Invited by {meetup.hostName}
                        {meetup.status === 'active' ? ' · Live Now!' : ''}
                      </p>
                      <h4 className="font-editorial text-lg font-semibold text-[#1C1B18] leading-snug">
                        {meetup.quest.title}
                      </h4>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#6E6A63]">
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5 text-[#D96B43]" />
                        {formatMeetupScheduleLabel(meetup)}
                      </span>
                      <span className="inline-flex items-center gap-1 tabular-nums">
                        <Clock className="w-3.5 h-3.5 text-[#2D4F3E]" />
                        {formatDurationLabel(meetup.durationGoalMinutes)}
                      </span>
                      {meetup.note && (
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5 text-[#2D4F3E]" />
                          {meetup.note}
                        </span>
                      )}
                    </div>

                    <JoinedAvatarRow
                      uids={goingUids}
                      profilesByUid={profilesByUid}
                      hostName={meetup.hostName}
                      hostUid={meetup.hostUid}
                    />

                    <div className="grid grid-cols-3 gap-2 pt-1">
                      <motion.button
                        type="button"
                        disabled={busyId === meetup.id}
                        onClick={() =>
                          runAction(meetup.id, () => onRsvpMeetup(meetup.id, 'going'))
                        }
                        data-testid={`rsvp-going-btn-${idx}`}
                        whileTap={PIXEL_TAP}
                        transition={PIXEL_SPRING}
                        className="min-h-[42px] px-2.5 py-2 rounded-xl bg-[#2D4F3E] hover:bg-[#233f31] text-white text-xs font-semibold inline-flex items-center justify-center gap-1 cursor-pointer disabled:opacity-60"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>Going</span>
                      </motion.button>
                      <motion.button
                        type="button"
                        disabled={busyId === meetup.id}
                        onClick={() =>
                          runAction(meetup.id, () => onRsvpMeetup(meetup.id, 'maybe'))
                        }
                        data-testid={`rsvp-maybe-btn-${idx}`}
                        whileTap={PIXEL_TAP}
                        transition={PIXEL_SPRING}
                        className="min-h-[42px] px-2.5 py-2 rounded-xl bg-white hover:bg-[#EFEAE0] border border-[#E8E4DC] text-[#1C1B18] text-xs font-semibold inline-flex items-center justify-center gap-1 cursor-pointer disabled:opacity-60"
                      >
                        <HelpCircle className="w-3.5 h-3.5 text-[#D96B43]" />
                        <span>Maybe</span>
                      </motion.button>
                      <motion.button
                        type="button"
                        disabled={busyId === meetup.id}
                        onClick={() =>
                          runAction(meetup.id, () => onRsvpMeetup(meetup.id, 'declined'))
                        }
                        data-testid={`rsvp-decline-btn-${idx}`}
                        whileTap={PIXEL_TAP}
                        transition={PIXEL_SPRING}
                        className="min-h-[42px] px-2.5 py-2 rounded-xl bg-white hover:bg-[#EFEAE0] border border-[#E8E4DC] text-[#6E6A63] text-xs font-medium inline-flex items-center justify-center gap-1 cursor-pointer disabled:opacity-60"
                      >
                        <X className="w-3.5 h-3.5" />
                        <span>Decline</span>
                      </motion.button>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right Column: Upcoming Meetups */}
        <div
          data-testid="upcoming-meetups-section"
          className="lg:col-span-7 bg-white border border-[#E8E4DC] rounded-2xl p-5 sm:p-6 shadow-[0_2px_12px_rgba(28,27,24,0.04)] space-y-4"
        >
          <div className="flex items-baseline justify-between gap-2">
            <h3 className="font-editorial text-xl font-semibold text-[#1C1B18]">
              Upcoming Meetups
            </h3>
            <span className="text-xs font-medium text-[#6E6A63] tabular-nums">
              {upcomingMeetups.length} scheduled
            </span>
          </div>

          {upcomingMeetups.length === 0 ? (
            <div className="py-10 text-center space-y-3 border-t border-[#E8E4DC]">
              <Calendar className="w-6 h-6 text-[#6E6A63]/70 mx-auto" aria-hidden="true" />
              <p className="font-editorial text-lg text-[#1C1B18]">
                No upcoming meetups yet.
              </p>
              <p className="text-xs text-[#6E6A63] max-w-md mx-auto">
                Click &ldquo;Plan a Quest Together&rdquo; above or tap &ldquo;Start Together&rdquo; on any Roulette or Hub quest.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {upcomingMeetups.map((meetup, idx) => {
                const myRsvp = meetup.rsvps[ownProfile.uid];
                const goingUids = getGoingParticipantUids(meetup);
                const canStart = meetup.status === 'planned';
                const canDelete = meetup.hostUid === ownProfile.uid || isDemo;

                return (
                  <motion.div
                    key={meetup.id}
                    data-testid={`upcoming-meetup-card-${idx}`}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{
                      duration: 0.25,
                      delay: getStaggerDelay(idx, 0.03, 0.24),
                      ease: PIXEL_EASE,
                    }}
                    className="border border-[#E8E4DC] rounded-2xl p-4 sm:p-5 bg-[#FAF8F5]/65 space-y-3.5"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2 text-xs text-[#6E6A63]">
                          <span className="font-semibold text-[#1C1B18]">
                            Host: {meetup.hostUid === ownProfile.uid ? 'You' : meetup.hostName}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{formatMeetupScheduleLabel(meetup)}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-semibold text-[#2D4F3E] capitalize">
                            {myRsvp === 'going' ? 'You: Going' : myRsvp === 'maybe' ? 'You: Maybe' : 'Open'}
                          </span>
                        </div>

                        <h4 className="font-editorial text-xl font-semibold text-[#1C1B18] leading-snug">
                          {meetup.quest.title}
                        </h4>
                      </div>

                      {canDelete && (
                        <button
                          type="button"
                          onClick={() => runAction(meetup.id, () => onDeleteMeetup(meetup.id))}
                          aria-label={`Cancel meetup ${meetup.quest.title}`}
                          className="min-h-[36px] min-w-[36px] rounded-lg flex items-center justify-center text-[#6E6A63] hover:text-[#D96B43] hover:bg-white transition-colors cursor-pointer shrink-0"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-[#6E6A63]">
                      <span className="inline-flex items-center gap-1 tabular-nums">
                        <Clock className="w-3.5 h-3.5 text-[#D96B43]" />
                        Goal: {formatDurationLabel(meetup.durationGoalMinutes)}
                      </span>
                      <span>
                        {meetup.quest.where} · {meetup.quest.vibe}
                      </span>
                      {meetup.note && (
                        <span className="inline-flex items-center gap-1 text-[#1C1B18]">
                          <MapPin className="w-3.5 h-3.5 text-[#2D4F3E]" />
                          {meetup.note}
                        </span>
                      )}
                    </div>

                    <div className="pt-2 border-t border-[#E8E4DC] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <JoinedAvatarRow
                        uids={goingUids}
                        profilesByUid={profilesByUid}
                        hostName={meetup.hostName}
                        hostUid={meetup.hostUid}
                      />

                      <div className="flex flex-wrap items-center gap-2">
                        {meetup.hostUid !== ownProfile.uid && myRsvp === 'maybe' && (
                          <button
                            type="button"
                            disabled={busyId === meetup.id}
                            onClick={() =>
                              runAction(meetup.id, () => onRsvpMeetup(meetup.id, 'going'))
                            }
                            className="min-h-[40px] px-3 py-1.5 rounded-xl border border-[#2D4F3E]/35 bg-white text-xs font-semibold text-[#2D4F3E] cursor-pointer"
                          >
                            Switch to Going
                          </button>
                        )}

                        {canStart && (myRsvp === 'going' || meetup.hostUid === ownProfile.uid) && (
                          <motion.button
                            type="button"
                            disabled={busyId === meetup.id}
                            onClick={() =>
                              runAction(meetup.id, () => onStartMeetupSession(meetup.id))
                            }
                            data-testid={`start-coop-btn-${idx}`}
                            whileHover={PIXEL_HOVER}
                            whileTap={PIXEL_TAP}
                            transition={PIXEL_SPRING}
                            className="min-h-[42px] px-4 py-2 rounded-xl bg-[#2D4F3E] hover:bg-[#233f31] text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer disabled:opacity-60"
                          >
                            <Play className="w-3.5 h-3.5" />
                            <span>Start Co-op Timer</span>
                          </motion.button>
                        )}
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Past Hangouts */}
      <div
        data-testid="past-hangouts-section"
        className="bg-white border border-[#E8E4DC] rounded-2xl p-5 sm:p-6 shadow-[0_2px_12px_rgba(28,27,24,0.04)] space-y-4"
      >
        <div className="flex items-baseline justify-between gap-2">
          <h3 className="font-editorial text-xl font-semibold text-[#1C1B18]">
            Past Hangouts
          </h3>
          <span className="text-xs font-medium text-[#6E6A63] tabular-nums">
            {pastMeetups.length} {pastMeetups.length === 1 ? 'hangout' : 'hangouts'}
          </span>
        </div>

        {pastMeetups.length === 0 ? (
          <p className="text-sm text-[#6E6A63] py-4 border-t border-[#E8E4DC]">
            Completed co-op quests with friends will appear here.
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {pastMeetups.map((meetup) => {
              const goingUids = getGoingParticipantUids(meetup);
              const myRsvp = meetup.rsvps[ownProfile.uid];
              const alreadyLogged = loggedMeetupIds.has(meetup.id);
              const wasDeclined = myRsvp === 'declined';

              return (
                <div
                  key={meetup.id}
                  className="bg-[#FAF8F5] border border-[#E8E4DC] rounded-xl p-4 flex flex-col justify-between gap-3"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-xs text-[#6E6A63]">
                      <span>
                        {formatJournalDate(meetup.completedAt ?? meetup.createdAt)} ·{' '}
                        {formatDurationLabel(meetup.durationGoalMinutes)}
                      </span>
                      <span
                        className={`font-semibold ${
                          wasDeclined ? 'text-[#6E6A63]' : 'text-[#2D4F3E]'
                        }`}
                      >
                        {wasDeclined ? 'Declined' : 'Completed'}
                      </span>
                    </div>

                    <h4 className="font-editorial text-lg font-semibold text-[#1C1B18] leading-snug">
                      {meetup.quest.title}
                    </h4>

                    {meetup.note && (
                      <p className="text-xs text-[#6E6A63] inline-flex items-center gap-1">
                        <MapPin className="w-3 h-3 text-[#2D4F3E]" />
                        {meetup.note}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#E8E4DC]">
                    <JoinedAvatarRow
                      uids={goingUids}
                      profilesByUid={profilesByUid}
                      hostName={meetup.hostName}
                      hostUid={meetup.hostUid}
                    />

                    {!wasDeclined && myRsvp === 'going' && !alreadyLogged && (
                      <button
                        type="button"
                        onClick={() => onLogPastMeetup(meetup)}
                        className="min-h-[36px] px-3 py-1 rounded-lg bg-white hover:bg-[#EFEAE0] border border-[#E8E4DC] text-xs font-semibold text-[#D96B43] cursor-pointer whitespace-nowrap"
                      >
                        Log Moment (+25% XP)
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
