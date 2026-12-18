import type {
  MeetupRsvpStatus,
  MeetupStatus,
  QuestMeetup,
  VibeCategory,
  WhereLocation,
} from '../types/offscreen';
import { normalizeWhereLocation } from './persistenceLogic';

const VALID_VIBES = new Set<VibeCategory>([
  'Creative',
  'Outdoors',
  'Social',
  'Cozy Solo',
  'Active',
]);

export function sanitizeInvitedFriendUids(
  selectedUids: string[],
  acceptedFriendUids: Set<string> | string[],
  hostUid: string,
): string[] {
  const acceptedSet = Array.isArray(acceptedFriendUids)
    ? new Set(acceptedFriendUids)
    : acceptedFriendUids;
  const clean = new Set<string>([hostUid]);
  for (const uid of selectedUids) {
    if (uid !== hostUid && acceptedSet.has(uid)) {
      clean.add(uid);
    }
  }
  return Array.from(clean);
}

export function computeMeetupElapsedSeconds(
  startedAt: number | null,
  nowMs: number = Date.now(),
): number {
  if (startedAt === null || !Number.isFinite(startedAt)) return 0;
  return Math.max(0, Math.floor((nowMs - startedAt) / 1000));
}

export function getGoingParticipantUids(meetup: QuestMeetup): string[] {
  return meetup.participantUids.filter((uid) => meetup.rsvps[uid] === 'going');
}

export function partitionMeetupsForUser(
  meetups: QuestMeetup[],
  uid: string,
): {
  activeSession: QuestMeetup | null;
  incomingInvites: QuestMeetup[];
  upcomingMeetups: QuestMeetup[];
  pastMeetups: QuestMeetup[];
} {
  const activeSession =
    meetups.find((m) => m.status === 'active' && m.rsvps[uid] === 'going') ?? null;

  const incomingInvites: QuestMeetup[] = [];
  const upcomingMeetups: QuestMeetup[] = [];
  const pastMeetups: QuestMeetup[] = [];

  for (const m of meetups) {
    if (m.status === 'completed' || m.rsvps[uid] === 'declined') {
      pastMeetups.push(m);
      continue;
    }

    const myRsvp = m.rsvps[uid];
    if (m.hostUid !== uid && !myRsvp) {
      incomingInvites.push(m);
      continue;
    }

    upcomingMeetups.push(m);
  }

  return {
    activeSession,
    incomingInvites,
    upcomingMeetups,
    pastMeetups,
  };
}

export function formatMeetupScheduleLabel(meetup: QuestMeetup): string {
  if (meetup.isRightNow || !meetup.scheduledFor) {
    return 'Right Now';
  }
  const d = new Date(meetup.scheduledFor);
  if (Number.isNaN(d.getTime())) {
    return 'Scheduled';
  }
  return d.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function normalizeQuestMeetup(id: string, raw: unknown): QuestMeetup | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const hostUid = typeof obj.hostUid === 'string' ? obj.hostUid : '';
  if (!hostUid) return null;

  const rawQuest =
    obj.quest && typeof obj.quest === 'object'
      ? (obj.quest as Record<string, unknown>)
      : null;
  if (!rawQuest) return null;

  const questTitle = typeof rawQuest.title === 'string' ? rawQuest.title.trim() : '';
  if (!questTitle) return null;

  const where: WhereLocation = normalizeWhereLocation(rawQuest.where);
  const vibe: VibeCategory = VALID_VIBES.has(rawQuest.vibe as VibeCategory)
    ? (rawQuest.vibe as VibeCategory)
    : 'Social';
  const durationMinutes =
    typeof rawQuest.durationMinutes === 'number' && Number.isFinite(rawQuest.durationMinutes)
      ? Math.max(5, Math.min(480, Math.round(rawQuest.durationMinutes)))
      : 30;

  const participantUids = Array.isArray(obj.participantUids)
    ? Array.from(
        new Set(
          obj.participantUids.filter((u): u is string => typeof u === 'string' && u.length > 0),
        ),
      )
    : [hostUid];

  if (!participantUids.includes(hostUid)) {
    participantUids.unshift(hostUid);
  }

  const rsvps: Record<string, MeetupRsvpStatus> = {};
  if (obj.rsvps && typeof obj.rsvps === 'object') {
    for (const [uid, status] of Object.entries(obj.rsvps as Record<string, unknown>)) {
      if (status === 'going' || status === 'maybe' || status === 'declined') {
        rsvps[uid] = status;
      }
    }
  }
  if (!rsvps[hostUid]) {
    rsvps[hostUid] = 'going';
  }

  const status: MeetupStatus =
    obj.status === 'active' || obj.status === 'completed' ? obj.status : 'planned';

  return {
    id,
    hostUid,
    hostName:
      typeof obj.hostName === 'string' && obj.hostName.trim()
        ? obj.hostName.trim()
        : 'Unplugged Friend',
    participantUids,
    rsvps,
    status,
    scheduledFor: typeof obj.scheduledFor === 'string' && obj.scheduledFor ? obj.scheduledFor : null,
    isRightNow: Boolean(obj.isRightNow),
    startedAt:
      typeof obj.startedAt === 'number' && Number.isFinite(obj.startedAt)
        ? obj.startedAt
        : null,
    completedAt:
      typeof obj.completedAt === 'string' && obj.completedAt ? obj.completedAt : null,
    durationGoalMinutes:
      typeof obj.durationGoalMinutes === 'number' && Number.isFinite(obj.durationGoalMinutes)
        ? Math.max(5, Math.min(480, Math.round(obj.durationGoalMinutes)))
        : durationMinutes,
    quest: {
      title: questTitle,
      where,
      vibe,
      durationMinutes,
      isCustom: Boolean(rawQuest.isCustom),
    },
    note: typeof obj.note === 'string' ? obj.note.trim() : '',
    createdAt:
      typeof obj.createdAt === 'string' && obj.createdAt
        ? obj.createdAt
        : new Date().toISOString(),
  };
}
