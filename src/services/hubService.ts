import {
  arrayRemove,
  arrayUnion,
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
  GroupIdea,
  GroupPoll,
  GroupPollOption,
  HubSetting,
  PublicProfile,
} from '../types/offscreen';
import { normalizeGroupIdea, normalizeGroupPoll } from '../utils/hubLogic';
import { sanitizeForFirestore } from '../utils/persistenceLogic';
import { DEMO_USER, formatFirestoreError, getFirebaseServices } from './firebaseClient';

const DEMO_HUB_STORAGE_KEY = 'offscreen_demo_hub_v1';

export interface DemoHubStore {
  polls: GroupPoll[];
  ideas: GroupIdea[];
}

function createInitialDemoHubStore(ownProfile: PublicProfile): DemoHubStore {
  const now = Date.now();
  const baseParticipants = [ownProfile.uid, 'demo-maya', 'demo-leo', 'demo-sora'];

  return {
    polls: [
      {
        id: 'demo-poll-1',
        question: 'Saturday afternoon hangout pick?',
        creatorUid: 'demo-maya',
        creatorName: 'Maya Lin',
        participantUids: baseParticipants,
        options: [
          {
            id: 'opt-1',
            title: 'Pinecone or Pebble Bocce Tournament',
            setting: 'Backyard / Park',
            energy: 'Competitive',
            durationMinutes: 30,
          },
          {
            id: 'opt-2',
            title: 'Little Free Library Treasure Walk',
            setting: 'Walk / Bike',
            energy: 'Chill',
            durationMinutes: 40,
          },
          {
            id: 'opt-3',
            title: 'Pass-the-Notebook Comic Strip Jam',
            setting: 'Indoors',
            energy: 'Creative',
            durationMinutes: 30,
          },
        ],
        votesByUid: {
          'demo-maya': 'opt-1',
          'demo-leo': 'opt-2',
        },
        status: 'open',
        winnerOptionId: null,
        createdAt: new Date(now - 3_600_000).toISOString(),
      },
    ],
    ideas: [
      {
        id: 'demo-idea-1',
        title: 'Sunset blanket picnic with homemade lemonade and card games',
        setting: 'Backyard / Park',
        durationMinutes: 60,
        authorUid: 'demo-maya',
        authorName: 'Maya Lin',
        participantUids: baseParticipants,
        likedByUids: ['demo-maya', 'demo-leo'],
        createdAt: new Date(now - 7_200_000).toISOString(),
      },
      {
        id: 'demo-idea-2',
        title: 'Bike loop to the riverside benches and sketch passing boats',
        setting: 'Walk / Bike',
        durationMinutes: 45,
        authorUid: 'demo-leo',
        authorName: 'Leo Vance',
        participantUids: baseParticipants,
        likedByUids: ['demo-leo'],
        createdAt: new Date(now - 14_400_000).toISOString(),
      },
      {
        id: 'demo-idea-3',
        title: 'Zero-budget zine making night with tea and scissors',
        setting: 'Indoors',
        durationMinutes: 60,
        authorUid: ownProfile.uid,
        authorName: ownProfile.displayName,
        participantUids: baseParticipants,
        likedByUids: [ownProfile.uid, 'demo-maya'],
        createdAt: new Date(now - 28_800_000).toISOString(),
      },
    ],
  };
}

function writeDemoHubStore(store: DemoHubStore): void {
  try {
    window.localStorage.setItem(
      DEMO_HUB_STORAGE_KEY,
      JSON.stringify(sanitizeForFirestore(store)),
    );
  } catch {
    // Ignore storage quota errors in restricted browsers
  }
}

export function loadDemoHubStore(ownProfile: PublicProfile): DemoHubStore {
  try {
    const raw = window.localStorage.getItem(DEMO_HUB_STORAGE_KEY);
    if (!raw) {
      const seeded = createInitialDemoHubStore(ownProfile);
      writeDemoHubStore(seeded);
      return seeded;
    }
    const parsed = JSON.parse(raw) as Partial<DemoHubStore>;
    const polls: GroupPoll[] = Array.isArray(parsed.polls)
      ? parsed.polls
          .map((p) => normalizeGroupPoll(typeof (p as GroupPoll)?.id === 'string' ? (p as GroupPoll).id : `poll-${Date.now()}`, p))
          .filter((p): p is GroupPoll => p !== null)
      : [];
    const ideas: GroupIdea[] = Array.isArray(parsed.ideas)
      ? parsed.ideas
          .map((i) => normalizeGroupIdea(typeof (i as GroupIdea)?.id === 'string' ? (i as GroupIdea).id : `idea-${Date.now()}`, i))
          .filter((i): i is GroupIdea => i !== null)
      : [];

    const store = { polls, ideas };
    writeDemoHubStore(store);
    return store;
  } catch {
    const seeded = createInitialDemoHubStore(ownProfile);
    writeDemoHubStore(seeded);
    return seeded;
  }
}

export function createDemoGroupPoll(
  ownProfile: PublicProfile,
  friendUids: string[],
  question: string,
  options: GroupPollOption[],
): DemoHubStore {
  const store = loadDemoHubStore(ownProfile);
  const participantUids = Array.from(new Set([ownProfile.uid, ...friendUids]));
  const poll: GroupPoll = {
    id: `poll-${Date.now()}`,
    question: question.trim() || 'What should we do together?',
    creatorUid: ownProfile.uid,
    creatorName: ownProfile.displayName,
    participantUids,
    options,
    votesByUid: {},
    status: 'open',
    winnerOptionId: null,
    createdAt: new Date().toISOString(),
  };
  const next: DemoHubStore = {
    ...store,
    polls: [poll, ...store.polls],
  };
  writeDemoHubStore(next);
  return next;
}

export function voteDemoGroupPoll(
  ownProfile: PublicProfile,
  pollId: string,
  optionId: string,
): DemoHubStore {
  const store = loadDemoHubStore(ownProfile);
  const next: DemoHubStore = {
    ...store,
    polls: store.polls.map((poll) =>
      poll.id === pollId && poll.status === 'open'
        ? {
            ...poll,
            votesByUid: {
              ...poll.votesByUid,
              [ownProfile.uid]: optionId,
            },
          }
        : poll,
    ),
  };
  writeDemoHubStore(next);
  return next;
}

export function lockDemoGroupPoll(
  ownProfile: PublicProfile,
  pollId: string,
  winnerOptionId: string,
): DemoHubStore {
  const store = loadDemoHubStore(ownProfile);
  const next: DemoHubStore = {
    ...store,
    polls: store.polls.map((poll) =>
      poll.id === pollId
        ? {
            ...poll,
            status: 'locked',
            winnerOptionId,
          }
        : poll,
    ),
  };
  writeDemoHubStore(next);
  return next;
}

export function deleteDemoGroupPoll(
  ownProfile: PublicProfile,
  pollId: string,
): DemoHubStore {
  const store = loadDemoHubStore(ownProfile);
  const next: DemoHubStore = {
    ...store,
    polls: store.polls.filter((poll) => poll.id !== pollId),
  };
  writeDemoHubStore(next);
  return next;
}

export function createDemoGroupIdea(
  ownProfile: PublicProfile,
  friendUids: string[],
  title: string,
  setting: HubSetting,
  durationMinutes = 30,
): DemoHubStore {
  const store = loadDemoHubStore(ownProfile);
  const participantUids = Array.from(new Set([ownProfile.uid, ...friendUids]));
  const idea: GroupIdea = {
    id: `idea-${Date.now()}`,
    title: title.trim(),
    setting,
    durationMinutes,
    authorUid: ownProfile.uid,
    authorName: ownProfile.displayName,
    participantUids,
    likedByUids: [ownProfile.uid],
    createdAt: new Date().toISOString(),
  };
  const next: DemoHubStore = {
    ...store,
    ideas: [idea, ...store.ideas],
  };
  writeDemoHubStore(next);
  return next;
}

export function toggleDemoGroupIdeaLike(
  ownProfile: PublicProfile,
  ideaId: string,
): DemoHubStore {
  const store = loadDemoHubStore(ownProfile);
  const next: DemoHubStore = {
    ...store,
    ideas: store.ideas.map((idea) => {
      if (idea.id !== ideaId) return idea;
      const alreadyLiked = idea.likedByUids.includes(ownProfile.uid);
      return {
        ...idea,
        likedByUids: alreadyLiked
          ? idea.likedByUids.filter((u) => u !== ownProfile.uid)
          : [...idea.likedByUids, ownProfile.uid],
      };
    }),
  };
  writeDemoHubStore(next);
  return next;
}

export function deleteDemoGroupIdea(
  ownProfile: PublicProfile,
  ideaId: string,
): DemoHubStore {
  const store = loadDemoHubStore(ownProfile);
  const next: DemoHubStore = {
    ...store,
    ideas: store.ideas.filter((idea) => idea.id !== ideaId),
  };
  writeDemoHubStore(next);
  return next;
}

// ============================================================================
// FIREBASE FIRESTORE HUB SERVICE (REAL-TIME)
// ============================================================================

export function subscribeToFirebaseHubState(
  uid: string,
  callbacks: {
    onPolls: (polls: GroupPoll[]) => void;
    onIdeas: (ideas: GroupIdea[]) => void;
    onError: (msg: string) => void;
  },
): () => void {
  if (uid === DEMO_USER.uid) {
    return () => {};
  }
  const { db } = getFirebaseServices();
  let active = true;

  const unsubPolls = onSnapshot(
    query(
      collection(db, 'groupPolls'),
      where('participantUids', 'array-contains', uid),
      limit(40),
    ),
    (snap) => {
      if (!active) return;
      const polls = snap.docs
        .map((d) => normalizeGroupPoll(d.id, d.data()))
        .filter((p): p is GroupPoll => p !== null)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      callbacks.onPolls(polls);
    },
    (err) => {
      if (!active) return;
      callbacks.onError(formatFirestoreError(err));
    },
  );

  const unsubIdeas = onSnapshot(
    query(
      collection(db, 'groupIdeas'),
      where('participantUids', 'array-contains', uid),
      limit(50),
    ),
    (snap) => {
      if (!active) return;
      const ideas = snap.docs
        .map((d) => normalizeGroupIdea(d.id, d.data()))
        .filter((i): i is GroupIdea => i !== null)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      callbacks.onIdeas(ideas);
    },
    (err) => {
      if (!active) return;
      callbacks.onError(formatFirestoreError(err));
    },
  );

  return () => {
    active = false;
    unsubPolls();
    unsubIdeas();
  };
}

export async function createFirebaseGroupPoll(
  ownProfile: PublicProfile,
  friendUids: string[],
  question: string,
  options: GroupPollOption[],
): Promise<void> {
  const { db } = getFirebaseServices();
  const pollId = `poll-${Date.now()}-${ownProfile.uid.slice(0, 6)}`;
  const participantUids = Array.from(new Set([ownProfile.uid, ...friendUids]));
  const payload = sanitizeForFirestore({
    question: question.trim() || 'What should we do together?',
    creatorUid: ownProfile.uid,
    creatorName: ownProfile.displayName,
    participantUids,
    options,
    votesByUid: {},
    status: 'open',
    winnerOptionId: null,
    createdAt: new Date().toISOString(),
  });
  await setDoc(doc(db, 'groupPolls', pollId), payload);
}

export async function voteFirebaseGroupPoll(
  pollId: string,
  uid: string,
  optionId: string,
): Promise<void> {
  const { db } = getFirebaseServices();
  await updateDoc(doc(db, 'groupPolls', pollId), {
    [`votesByUid.${uid}`]: optionId,
  });
}

export async function lockFirebaseGroupPoll(
  pollId: string,
  winnerOptionId: string,
): Promise<void> {
  const { db } = getFirebaseServices();
  await updateDoc(doc(db, 'groupPolls', pollId), {
    status: 'locked',
    winnerOptionId,
  });
}

export async function deleteFirebaseGroupPoll(pollId: string): Promise<void> {
  const { db } = getFirebaseServices();
  await deleteDoc(doc(db, 'groupPolls', pollId));
}

export async function createFirebaseGroupIdea(
  ownProfile: PublicProfile,
  friendUids: string[],
  title: string,
  setting: HubSetting,
  durationMinutes = 30,
): Promise<void> {
  const { db } = getFirebaseServices();
  const ideaId = `idea-${Date.now()}-${ownProfile.uid.slice(0, 6)}`;
  const participantUids = Array.from(new Set([ownProfile.uid, ...friendUids]));
  const payload = sanitizeForFirestore({
    title: title.trim(),
    setting,
    durationMinutes,
    authorUid: ownProfile.uid,
    authorName: ownProfile.displayName,
    participantUids,
    likedByUids: [ownProfile.uid],
    createdAt: new Date().toISOString(),
  });
  await setDoc(doc(db, 'groupIdeas', ideaId), payload);
}

export async function toggleFirebaseGroupIdeaLike(
  ideaId: string,
  uid: string,
  currentlyLiked: boolean,
): Promise<void> {
  const { db } = getFirebaseServices();
  await updateDoc(doc(db, 'groupIdeas', ideaId), {
    likedByUids: currentlyLiked ? arrayRemove(uid) : arrayUnion(uid),
  });
}

export async function deleteFirebaseGroupIdea(ideaId: string): Promise<void> {
  const { db } = getFirebaseServices();
  await deleteDoc(doc(db, 'groupIdeas', ideaId));
}
