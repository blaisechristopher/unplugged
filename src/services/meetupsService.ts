import {
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  query,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import type {
  MeetupQuestInfo,
  MeetupRsvpStatus,
  PublicProfile,
  QuestMeetup,
} from '../types/offscreen';
import { normalizeQuestMeetup, sanitizeInvitedFriendUids } from '../utils/meetupsLogic';
import { sanitizeForFirestore } from '../utils/persistenceLogic';
import { DEMO_USER, formatFirestoreError, getFirebaseServices } from './firebaseClient';

const DEMO_MEETUPS_STORAGE_KEY = 'offscreen_demo_meetups_v1';

function createInitialDemoMeetups(ownProfile: PublicProfile): QuestMeetup[] {
  const now = Date.now();
  const inTwoHours = new Date(now + 2 * 3_600_000).toISOString();
  const tomorrowAfternoon = new Date(now + 26 * 3_600_000).toISOString();
  const twoDaysAgo = new Date(now - 48 * 3_600_000);

  return [
    {
      id: 'demo-meetup-invite-1',
      hostUid: 'demo-maya',
      hostName: 'Maya Lin',
      participantUids: ['demo-maya', ownProfile.uid, 'demo-leo'],
      rsvps: {
        'demo-maya': 'going',
        'demo-leo': 'going',
      },
      status: 'planned',
      scheduledFor: inTwoHours,
      isRightNow: false,
      startedAt: null,
      completedAt: null,
      durationGoalMinutes: 35,
      quest: {
        title: 'Little Free Library Treasure Walk',
        where: 'Outside',
        vibe: 'Outdoors',
        durationMinutes: 35,
      },
      note: 'Meet by the sunny corner oak bench',
      createdAt: new Date(now - 1_800_000).toISOString(),
    },
    {
      id: 'demo-meetup-upcoming-1',
      hostUid: 'demo-leo',
      hostName: 'Leo Vance',
      participantUids: ['demo-leo', ownProfile.uid, 'demo-maya'],
      rsvps: {
        'demo-leo': 'going',
        [ownProfile.uid]: 'going',
        'demo-maya': 'maybe',
      },
      status: 'planned',
      scheduledFor: tomorrowAfternoon,
      isRightNow: false,
      startedAt: null,
      completedAt: null,
      durationGoalMinutes: 45,
      quest: {
        title: 'Pinecone or Pebble Bocce Tournament',
        where: 'Outside',
        vibe: 'Active',
        durationMinutes: 45,
      },
      note: 'My backyard lawn (bring water!)',
      createdAt: new Date(now - 5_400_000).toISOString(),
    },
    {
      id: 'demo-meetup-past-1',
      hostUid: ownProfile.uid,
      hostName: ownProfile.displayName,
      participantUids: [ownProfile.uid, 'demo-maya', 'demo-leo'],
      rsvps: {
        [ownProfile.uid]: 'going',
        'demo-maya': 'going',
        'demo-leo': 'going',
      },
      status: 'completed',
      scheduledFor: twoDaysAgo.toISOString(),
      isRightNow: false,
      startedAt: twoDaysAgo.getTime() - 35 * 60_000,
      completedAt: twoDaysAgo.toISOString(),
      durationGoalMinutes: 35,
      quest: {
        title: 'Pass-the-Notebook Comic Strip Jam',
        where: 'At Home',
        vibe: 'Creative',
        durationMinutes: 35,
      },
      note: 'Kitchen table with herbal tea',
      createdAt: new Date(twoDaysAgo.getTime() - 7_200_000).toISOString(),
    },
  ];
}

function writeDemoMeetups(meetups: QuestMeetup[]): void {
  try {
    window.localStorage.setItem(
      DEMO_MEETUPS_STORAGE_KEY,
      JSON.stringify(sanitizeForFirestore(meetups)),
    );
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export function loadDemoMeetups(ownProfile: PublicProfile): QuestMeetup[] {
  try {
    const raw = window.localStorage.getItem(DEMO_MEETUPS_STORAGE_KEY);
    if (!raw) {
      const seeded = createInitialDemoMeetups(ownProfile);
      writeDemoMeetups(seeded);
      return seeded;
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      const seeded = createInitialDemoMeetups(ownProfile);
      writeDemoMeetups(seeded);
      return seeded;
    }
    const normalized = parsed
      .map((item, idx) =>
        normalizeQuestMeetup(
          typeof (item as QuestMeetup)?.id === 'string'
            ? (item as QuestMeetup).id
            : `demo-meetup-${idx}`,
          item,
        ),
      )
      .filter((m): m is QuestMeetup => m !== null)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

    writeDemoMeetups(normalized);
    return normalized;
  } catch {
    const seeded = createInitialDemoMeetups(ownProfile);
    writeDemoMeetups(seeded);
    return seeded;
  }
}

export interface CreateMeetupPayload {
  quest: MeetupQuestInfo;
  invitedFriendUids: string[];
  acceptedFriendUids: string[];
  isRightNow: boolean;
  scheduledFor: string | null;
  note: string;
  durationGoalMinutes: number;
  startImmediately?: boolean;
}

export function createDemoMeetup(
  ownProfile: PublicProfile,
  payload: CreateMeetupPayload,
): QuestMeetup[] {
  const meetups = loadDemoMeetups(ownProfile);
  const participantUids = sanitizeInvitedFriendUids(
    payload.invitedFriendUids,
    payload.acceptedFriendUids,
    ownProfile.uid,
  );
  const now = Date.now();
  const startNow = Boolean(payload.isRightNow && payload.startImmediately);

  const created: QuestMeetup = {
    id: `meetup-${now}`,
    hostUid: ownProfile.uid,
    hostName: ownProfile.displayName,
    participantUids,
    rsvps: {
      [ownProfile.uid]: 'going',
    },
    status: startNow ? 'active' : 'planned',
    scheduledFor: payload.isRightNow ? null : payload.scheduledFor,
    isRightNow: payload.isRightNow,
    startedAt: startNow ? now : null,
    completedAt: null,
    durationGoalMinutes: payload.durationGoalMinutes,
    quest: payload.quest,
    note: payload.note.trim(),
    createdAt: new Date(now).toISOString(),
  };

  const next = [created, ...meetups];
  writeDemoMeetups(next);
  return next;
}

export function rsvpDemoMeetup(
  ownProfile: PublicProfile,
  meetupId: string,
  rsvp: MeetupRsvpStatus,
): QuestMeetup[] {
  const meetups = loadDemoMeetups(ownProfile);
  const next = meetups.map((m) =>
    m.id === meetupId
      ? {
          ...m,
          rsvps: {
            ...m.rsvps,
            [ownProfile.uid]: rsvp,
          },
        }
      : m,
  );
  writeDemoMeetups(next);
  return next;
}

export function startDemoMeetupSession(
  ownProfile: PublicProfile,
  meetupId: string,
): QuestMeetup[] {
  const meetups = loadDemoMeetups(ownProfile);
  const now = Date.now();
  const next = meetups.map((m) =>
    m.id === meetupId
      ? {
          ...m,
          status: 'active' as const,
          startedAt: m.startedAt ?? now,
          rsvps: {
            ...m.rsvps,
            [ownProfile.uid]: 'going' as const,
          },
        }
      : m,
  );
  writeDemoMeetups(next);
  return next;
}

export function completeDemoMeetupSession(
  ownProfile: PublicProfile,
  meetupId: string,
): QuestMeetup[] {
  const meetups = loadDemoMeetups(ownProfile);
  const nowIso = new Date().toISOString();
  const next = meetups.map((m) =>
    m.id === meetupId
      ? {
          ...m,
          status: 'completed' as const,
          completedAt: m.completedAt ?? nowIso,
        }
      : m,
  );
  writeDemoMeetups(next);
  return next;
}

export function deleteDemoMeetup(
  ownProfile: PublicProfile,
  meetupId: string,
): QuestMeetup[] {
  const meetups = loadDemoMeetups(ownProfile);
  const next = meetups.filter((m) => m.id !== meetupId);
  writeDemoMeetups(next);
  return next;
}

// ============================================================================
// FIREBASE FIRESTORE QUEST MEETUPS SERVICE (REAL-TIME, FRIENDS-ONLY)
// ============================================================================

export function subscribeToFirebaseMeetups(
  uid: string,
  callbacks: {
    onMeetups: (meetups: QuestMeetup[]) => void;
    onError: (msg: string) => void;
  },
): () => void {
  if (uid === DEMO_USER.uid) {
    return () => {};
  }
  const { db } = getFirebaseServices();
  let active = true;

  const unsub = onSnapshot(
    query(
      collection(db, 'questMeetups'),
      where('participantUids', 'array-contains', uid),
      limit(50),
    ),
    (snap) => {
      if (!active) return;
      const meetups = snap.docs
        .map((d) => normalizeQuestMeetup(d.id, d.data()))
        .filter((m): m is QuestMeetup => m !== null)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      callbacks.onMeetups(meetups);
    },
    (err) => {
      if (!active) return;
      callbacks.onError(formatFirestoreError(err));
    },
  );

  return () => {
    active = false;
    unsub();
  };
}

export async function createFirebaseMeetup(
  ownProfile: PublicProfile,
  payload: CreateMeetupPayload,
): Promise<void> {
  const { db } = getFirebaseServices();
  const participantUids = sanitizeInvitedFriendUids(
    payload.invitedFriendUids,
    payload.acceptedFriendUids,
    ownProfile.uid,
  );
  const now = Date.now();
  const meetupId = `meetup-${now}-${ownProfile.uid.slice(0, 6)}`;
  const startNow = Boolean(payload.isRightNow && payload.startImmediately);

  const docPayload = sanitizeForFirestore({
    hostUid: ownProfile.uid,
    hostName: ownProfile.displayName,
    participantUids,
    rsvps: {
      [ownProfile.uid]: 'going',
    },
    status: startNow ? 'active' : 'planned',
    scheduledFor: payload.isRightNow ? null : payload.scheduledFor,
    isRightNow: payload.isRightNow,
    startedAt: startNow ? now : null,
    completedAt: null,
    durationGoalMinutes: payload.durationGoalMinutes,
    quest: payload.quest,
    note: payload.note.trim(),
    createdAt: new Date(now).toISOString(),
  });

  await setDoc(doc(db, 'questMeetups', meetupId), docPayload);
}

export async function rsvpFirebaseMeetup(
  meetupId: string,
  uid: string,
  rsvp: MeetupRsvpStatus,
): Promise<void> {
  const { db } = getFirebaseServices();
  await updateDoc(doc(db, 'questMeetups', meetupId), {
    [`rsvps.${uid}`]: rsvp,
  });
}

export async function startFirebaseMeetupSession(
  meetupId: string,
  uid: string,
): Promise<void> {
  const { db } = getFirebaseServices();
  await updateDoc(doc(db, 'questMeetups', meetupId), {
    status: 'active',
    startedAt: Date.now(),
    [`rsvps.${uid}`]: 'going',
  });
}

export async function completeFirebaseMeetupSession(meetupId: string): Promise<void> {
  const { db } = getFirebaseServices();
  await updateDoc(doc(db, 'questMeetups', meetupId), {
    status: 'completed',
    completedAt: new Date().toISOString(),
  });
}

export async function deleteFirebaseMeetup(meetupId: string): Promise<void> {
  const { db } = getFirebaseServices();
  await deleteDoc(doc(db, 'questMeetups', meetupId));
}
