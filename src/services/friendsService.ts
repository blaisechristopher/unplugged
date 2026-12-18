import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import type {
  FriendConnection,
  FriendRequest,
  LeaderboardSort,
  LeaderboardTimeframe,
  PublicProfile,
} from '../types/offscreen';
import {
  buildFriendRequestId,
  getIsoWeekKey,
  looksLikeFriendCode,
  normalizeFriendCodeInput,
  normalizePublicProfile,
  searchPublicProfiles,
} from '../utils/friendsLogic';
import { sanitizeForFirestore } from '../utils/persistenceLogic';
import { DEMO_USER, formatFirestoreError, getFirebaseServices } from './firebaseClient';

const DEMO_FRIENDS_STORAGE_KEY = 'offscreen_demo_friends_v1';

export interface DemoFriendsStore {
  profiles: Record<string, PublicProfile>;
  friends: FriendConnection[];
  requests: FriendRequest[];
}

type SampleProfileSeed = Omit<PublicProfile, 'weekKey'>;

const SAMPLE_COMMUNITY_SEEDS: SampleProfileSeed[] = [
  {
    uid: 'demo-maya',
    displayName: 'Maya Lin',
    photoURL: null,
    friendCode: 'UNP-8R3K',
    xp: 920,
    level: 4,
    rankTitle: 'Analog Tinkerer',
    totalHours: 11.5,
    questsCompleted: 14,
    currentStreak: 5,
    weeklyXp: 340,
    weeklyMinutes: 215,
    weeklyQuests: 4,
    unlockedBadges: {
      'first-step': '2026-12-01T10:00:00Z',
      hourglass: '2026-12-03T15:00:00Z',
      'ten-hour-club': '2026-12-10T18:00:00Z',
      'hat-trick': '2026-12-14T19:00:00Z',
      'homebody-artist': '2026-12-15T17:00:00Z',
    },
    updatedAt: 1765800000000,
  },
  {
    uid: 'demo-leo',
    displayName: 'Leo Vance',
    photoURL: null,
    friendCode: 'UNP-2W9M',
    xp: 510,
    level: 3,
    rankTitle: 'Sidewalk Wanderer',
    totalHours: 6.2,
    questsCompleted: 8,
    currentStreak: 2,
    weeklyXp: 195,
    weeklyMinutes: 120,
    weeklyQuests: 3,
    unlockedBadges: {
      'first-step': '2026-12-04T12:00:00Z',
      'fresh-air-fan': '2026-12-11T16:30:00Z',
      'bucket-lister': '2026-12-14T11:00:00Z',
    },
    updatedAt: 1765790000000,
  },
  {
    uid: 'demo-sora',
    displayName: 'Sora Takahashi',
    photoURL: null,
    friendCode: 'UNP-5H7P',
    xp: 1680,
    level: 5,
    rankTitle: 'Golden Hour Chaser',
    totalHours: 18.4,
    questsCompleted: 23,
    currentStreak: 8,
    weeklyXp: 520,
    weeklyMinutes: 310,
    weeklyQuests: 6,
    unlockedBadges: {
      'first-step': '2026-11-28T09:00:00Z',
      hourglass: '2026-11-30T14:00:00Z',
      'ten-hour-club': '2026-12-08T18:00:00Z',
      'hat-trick': '2026-12-06T12:00:00Z',
      'unstoppable-week': '2026-12-13T20:00:00Z',
      'cozy-soul': '2026-12-15T21:00:00Z',
    },
    updatedAt: 1765810000000,
  },
  {
    uid: 'demo-elena',
    displayName: 'Elena Brooks',
    photoURL: null,
    friendCode: 'UNP-9C4T',
    xp: 260,
    level: 2,
    rankTitle: 'Porch Sitter',
    totalHours: 3.0,
    questsCompleted: 4,
    currentStreak: 1,
    weeklyXp: 130,
    weeklyMinutes: 75,
    weeklyQuests: 2,
    unlockedBadges: {
      'first-step': '2026-12-09T16:00:00Z',
      'squad-goals': '2026-12-15T19:30:00Z',
    },
    updatedAt: 1765780000000,
  },
  {
    uid: 'demo-sam',
    displayName: 'Samir Patel',
    photoURL: null,
    friendCode: 'UNP-6J4D',
    xp: 2380,
    level: 6,
    rankTitle: 'Deep Focus Naturalist',
    totalHours: 26.5,
    questsCompleted: 31,
    currentStreak: 4,
    weeklyXp: 610,
    weeklyMinutes: 390,
    weeklyQuests: 7,
    unlockedBadges: {
      'first-step': '2026-11-20T10:00:00Z',
      hourglass: '2026-11-22T14:00:00Z',
      'ten-hour-club': '2026-12-01T16:00:00Z',
      'twenty-five-hour-club': '2026-12-14T18:00:00Z',
      'hat-trick': '2026-12-12T18:00:00Z',
      'fresh-air-fan': '2026-12-10T15:00:00Z',
      'quest-crafter': '2026-12-07T11:00:00Z',
    },
    updatedAt: 1765820000000,
  },
  {
    uid: 'demo-mateo',
    displayName: 'Mateo Rivera',
    photoURL: null,
    friendCode: 'UNP-7Q2N',
    xp: 3140,
    level: 6,
    rankTitle: 'Deep Focus Naturalist',
    totalHours: 34.2,
    questsCompleted: 39,
    currentStreak: 12,
    weeklyXp: 780,
    weeklyMinutes: 460,
    weeklyQuests: 9,
    unlockedBadges: {
      'first-step': '2026-11-10T09:00:00Z',
      hourglass: '2026-11-14T11:00:00Z',
      'ten-hour-club': '2026-11-26T16:00:00Z',
      'twenty-five-hour-club': '2026-12-08T18:00:00Z',
      'hat-trick': '2026-12-01T14:00:00Z',
      'unstoppable-week': '2026-12-11T19:00:00Z',
      'fresh-air-fan': '2026-12-03T17:00:00Z',
    },
    updatedAt: 1765830000000,
  },
  {
    uid: 'demo-priya',
    displayName: 'Priya Nair',
    photoURL: null,
    friendCode: 'UNP-3F8B',
    xp: 1940,
    level: 5,
    rankTitle: 'Golden Hour Chaser',
    totalHours: 21.8,
    questsCompleted: 27,
    currentStreak: 9,
    weeklyXp: 460,
    weeklyMinutes: 275,
    weeklyQuests: 5,
    unlockedBadges: {
      'first-step': '2026-11-25T10:00:00Z',
      hourglass: '2026-11-27T13:00:00Z',
      'ten-hour-club': '2026-12-06T18:00:00Z',
      'hat-trick': '2026-12-08T12:00:00Z',
      'unstoppable-week': '2026-12-14T20:00:00Z',
      'homebody-artist': '2026-12-12T16:00:00Z',
    },
    updatedAt: 1765815000000,
  },
  {
    uid: 'demo-jonah',
    displayName: 'Jonah Kim',
    photoURL: null,
    friendCode: 'UNP-4V6Y',
    xp: 1320,
    level: 4,
    rankTitle: 'Analog Tinkerer',
    totalHours: 14.9,
    questsCompleted: 18,
    currentStreak: 6,
    weeklyXp: 390,
    weeklyMinutes: 240,
    weeklyQuests: 4,
    unlockedBadges: {
      'first-step': '2026-11-29T08:00:00Z',
      hourglass: '2026-12-02T15:00:00Z',
      'ten-hour-club': '2026-12-11T17:00:00Z',
      'hat-trick': '2026-12-13T19:00:00Z',
    },
    updatedAt: 1765805000000,
  },
  {
    uid: 'demo-clara',
    displayName: 'Clara Dubois',
    photoURL: null,
    friendCode: 'UNP-8L5X',
    xp: 1120,
    level: 4,
    rankTitle: 'Analog Tinkerer',
    totalHours: 13.1,
    questsCompleted: 16,
    currentStreak: 3,
    weeklyXp: 285,
    weeklyMinutes: 170,
    weeklyQuests: 3,
    unlockedBadges: {
      'first-step': '2026-12-01T11:00:00Z',
      hourglass: '2026-12-04T14:00:00Z',
      'ten-hour-club': '2026-12-13T18:00:00Z',
      'cozy-soul': '2026-12-15T20:00:00Z',
    },
    updatedAt: 1765798000000,
  },
  {
    uid: 'demo-noah',
    displayName: 'Noah Bennett',
    photoURL: null,
    friendCode: 'UNP-5Z9G',
    xp: 740,
    level: 3,
    rankTitle: 'Sidewalk Wanderer',
    totalHours: 8.6,
    questsCompleted: 11,
    currentStreak: 3,
    weeklyXp: 220,
    weeklyMinutes: 135,
    weeklyQuests: 3,
    unlockedBadges: {
      'first-step': '2026-12-03T12:00:00Z',
      hourglass: '2026-12-06T17:00:00Z',
      'hat-trick': '2026-12-14T18:00:00Z',
    },
    updatedAt: 1765794000000,
  },
  {
    uid: 'demo-ava',
    displayName: 'Ava Okafor',
    photoURL: null,
    friendCode: 'UNP-9D2W',
    xp: 410,
    level: 2,
    rankTitle: 'Porch Sitter',
    totalHours: 4.8,
    questsCompleted: 6,
    currentStreak: 2,
    weeklyXp: 155,
    weeklyMinutes: 95,
    weeklyQuests: 2,
    unlockedBadges: {
      'first-step': '2026-12-07T15:00:00Z',
      hourglass: '2026-12-12T16:00:00Z',
    },
    updatedAt: 1765786000000,
  },
];

function getSampleCommunityProfiles(weekKey: string = getIsoWeekKey()): PublicProfile[] {
  return SAMPLE_COMMUNITY_SEEDS.map((seed) => ({
    ...seed,
    weekKey,
  }));
}

function createInitialDemoStore(ownProfile: PublicProfile): DemoFriendsStore {
  const weekKey = getIsoWeekKey();
  const profiles: Record<string, PublicProfile> = {
    [ownProfile.uid]: ownProfile,
  };
  for (const p of getSampleCommunityProfiles(weekKey)) {
    profiles[p.uid] = p;
  }

  return {
    profiles,
    friends: [
      { friendUid: 'demo-maya', createdAt: '2026-12-12T10:00:00Z' },
      { friendUid: 'demo-leo', createdAt: '2026-12-14T15:30:00Z' },
    ],
    requests: [
      {
        id: buildFriendRequestId('demo-sora', ownProfile.uid),
        fromUid: 'demo-sora',
        toUid: ownProfile.uid,
        status: 'pending',
        createdAt: '2026-12-16T18:20:00Z',
      },
    ],
  };
}

function writeDemoStore(store: DemoFriendsStore): void {
  try {
    window.localStorage.setItem(
      DEMO_FRIENDS_STORAGE_KEY,
      JSON.stringify(sanitizeForFirestore(store)),
    );
  } catch {
    // Ignore storage quota issues in restricted environments
  }
}

export function loadDemoFriendsStore(ownProfile: PublicProfile): DemoFriendsStore {
  const weekKey = getIsoWeekKey();
  try {
    const raw = window.localStorage.getItem(DEMO_FRIENDS_STORAGE_KEY);
    if (!raw) {
      const seeded = createInitialDemoStore(ownProfile);
      writeDemoStore(seeded);
      return seeded;
    }
    const parsed = JSON.parse(raw) as Partial<DemoFriendsStore>;
    const profiles: Record<string, PublicProfile> = {};
    for (const sample of getSampleCommunityProfiles(weekKey)) {
      profiles[sample.uid] = sample;
    }
    if (parsed.profiles && typeof parsed.profiles === 'object') {
      const sampleSeeds = new Map(getSampleCommunityProfiles(weekKey).map((s) => [s.uid, s]));
      for (const [uid, val] of Object.entries(parsed.profiles)) {
        const normalized = normalizePublicProfile(uid, val, weekKey);
        if (normalized) {
          const sampleFallback = sampleSeeds.get(uid);
          // Keep built-in sample weekly metrics populated if upgrading from pre-leaderboard localStorage
          if (sampleFallback && normalized.weeklyXp === 0 && sampleFallback.weeklyXp > 0) {
            profiles[uid] = sampleFallback;
          } else {
            profiles[uid] = normalized;
          }
        }
      }
    }
    profiles[ownProfile.uid] = ownProfile;

    const friends: FriendConnection[] = Array.isArray(parsed.friends)
      ? parsed.friends.filter(
          (f): f is FriendConnection =>
            Boolean(f && typeof f.friendUid === 'string' && typeof f.createdAt === 'string'),
        )
      : [];

    const requests: FriendRequest[] = Array.isArray(parsed.requests)
      ? parsed.requests.filter(
          (r): r is FriendRequest =>
            Boolean(
              r &&
                typeof r.id === 'string' &&
                typeof r.fromUid === 'string' &&
                typeof r.toUid === 'string' &&
                (r.status === 'pending' || r.status === 'accepted' || r.status === 'declined'),
            ),
        )
      : [];

    const store: DemoFriendsStore = { profiles, friends, requests };
    writeDemoStore(store);
    return store;
  } catch {
    const seeded = createInitialDemoStore(ownProfile);
    writeDemoStore(seeded);
    return seeded;
  }
}

export function syncDemoOwnProfile(ownProfile: PublicProfile): DemoFriendsStore {
  const store = loadDemoFriendsStore(ownProfile);
  const next: DemoFriendsStore = {
    ...store,
    profiles: {
      ...store.profiles,
      [ownProfile.uid]: ownProfile,
    },
  };
  writeDemoStore(next);
  return next;
}

export function searchDemoProfiles(
  ownProfile: PublicProfile,
  rawQuery: string,
): PublicProfile[] {
  const store = loadDemoFriendsStore(ownProfile);
  return searchPublicProfiles(Object.values(store.profiles), rawQuery, ownProfile.uid);
}

export function sendDemoFriendRequest(
  ownProfile: PublicProfile,
  toUid: string,
): DemoFriendsStore {
  const store = loadDemoFriendsStore(ownProfile);
  if (toUid === ownProfile.uid) return store;

  // If incoming pending exists from target, accept immediately
  const reverseReq = store.requests.find(
    (r) => r.fromUid === toUid && r.toUid === ownProfile.uid && r.status === 'pending',
  );
  if (reverseReq) {
    return respondDemoFriendRequest(ownProfile, reverseReq.id, true);
  }

  if (store.friends.some((f) => f.friendUid === toUid)) {
    return store;
  }

  const reqId = buildFriendRequestId(ownProfile.uid, toUid);
  const nextRequest: FriendRequest = {
    id: reqId,
    fromUid: ownProfile.uid,
    toUid,
    status: 'pending',
    createdAt: new Date().toISOString(),
  };

  const next: DemoFriendsStore = {
    ...store,
    requests: [
      nextRequest,
      ...store.requests.filter((r) => r.id !== reqId),
    ],
  };
  writeDemoStore(next);
  return next;
}

export function respondDemoFriendRequest(
  ownProfile: PublicProfile,
  requestId: string,
  accept: boolean,
): DemoFriendsStore {
  const store = loadDemoFriendsStore(ownProfile);
  const target = store.requests.find((r) => r.id === requestId);
  if (!target) return store;

  const nextRequests = store.requests.map((r) =>
    r.id === requestId
      ? { ...r, status: (accept ? 'accepted' : 'declined') as FriendRequest['status'] }
      : r,
  );

  let nextFriends = store.friends;
  if (accept) {
    const friendUid = target.fromUid === ownProfile.uid ? target.toUid : target.fromUid;
    if (!nextFriends.some((f) => f.friendUid === friendUid)) {
      nextFriends = [
        { friendUid, createdAt: new Date().toISOString() },
        ...nextFriends,
      ];
    }
  }

  const next: DemoFriendsStore = {
    ...store,
    friends: nextFriends,
    requests: nextRequests,
  };
  writeDemoStore(next);
  return next;
}

export function cancelDemoFriendRequest(
  ownProfile: PublicProfile,
  requestId: string,
): DemoFriendsStore {
  const store = loadDemoFriendsStore(ownProfile);
  const next: DemoFriendsStore = {
    ...store,
    requests: store.requests.filter((r) => r.id !== requestId),
  };
  writeDemoStore(next);
  return next;
}

export function removeDemoFriend(
  ownProfile: PublicProfile,
  friendUid: string,
): DemoFriendsStore {
  const store = loadDemoFriendsStore(ownProfile);
  const next: DemoFriendsStore = {
    ...store,
    friends: store.friends.filter((f) => f.friendUid !== friendUid),
    requests: store.requests.filter(
      (r) =>
        !(
          (r.fromUid === ownProfile.uid && r.toUid === friendUid) ||
          (r.fromUid === friendUid && r.toUid === ownProfile.uid)
        ),
    ),
  };
  writeDemoStore(next);
  return next;
}

export function fetchDemoCommunityProfiles(ownProfile: PublicProfile): PublicProfile[] {
  const store = loadDemoFriendsStore(ownProfile);
  return Object.values(store.profiles);
}

// ============================================================================
// FIREBASE FIRESTORE FRIENDS SERVICE
// ============================================================================

export async function syncFirebasePublicProfile(profile: PublicProfile): Promise<void> {
  if (profile.uid === DEMO_USER.uid) return;
  const { db } = getFirebaseServices();
  const payload = sanitizeForFirestore({
    uid: profile.uid,
    displayName: profile.displayName,
    photoURL: profile.photoURL ?? null,
    friendCode: profile.friendCode,
    xp: profile.xp,
    level: profile.level,
    rankTitle: profile.rankTitle,
    totalHours: profile.totalHours,
    questsCompleted: profile.questsCompleted,
    currentStreak: profile.currentStreak,
    weekKey: profile.weekKey,
    weeklyXp: profile.weeklyXp,
    weeklyMinutes: profile.weeklyMinutes,
    weeklyQuests: profile.weeklyQuests,
    unlockedBadges: profile.unlockedBadges ?? {},
    updatedAt: profile.updatedAt || Date.now(),
  });
  await setDoc(doc(db, 'publicProfiles', profile.uid), payload, { merge: true });
}

export async function fetchFirebaseCommunityProfiles(
  sort: LeaderboardSort,
  timeframe: LeaderboardTimeframe,
  ownProfile: PublicProfile,
): Promise<PublicProfile[]> {
  const { db } = getFirebaseServices();
  const colRef = collection(db, 'publicProfiles');
  const currentWeekKey = getIsoWeekKey();

  let snap;
  if (timeframe === 'this-week' && sort !== 'streak') {
    snap = await getDocs(
      query(colRef, where('weekKey', '==', currentWeekKey), limit(100)),
    );
  } else {
    const orderField =
      sort === 'hours'
        ? 'totalHours'
        : sort === 'quests'
          ? 'questsCompleted'
          : sort === 'streak'
            ? 'currentStreak'
            : 'xp';
    snap = await getDocs(query(colRef, orderBy(orderField, 'desc'), limit(50)));
  }

  const pool = new Map<string, PublicProfile>();
  pool.set(ownProfile.uid, ownProfile);
  for (const d of snap.docs) {
    const normalized = normalizePublicProfile(d.id, d.data(), currentWeekKey);
    if (normalized) {
      pool.set(normalized.uid, normalized);
    }
  }
  return Array.from(pool.values());
}

export async function searchFirebasePublicProfiles(
  rawQuery: string,
  currentUid: string,
): Promise<PublicProfile[]> {
  const trimmed = rawQuery.trim();
  if (trimmed.length < 2) return [];

  const { db } = getFirebaseServices();
  const colRef = collection(db, 'publicProfiles');
  const resultsMap = new Map<string, PublicProfile>();

  const executeWithTimeout = async <T>(promise: Promise<T>, ms = 8000): Promise<T> => {
    return Promise.race([
      promise,
      new Promise<T>((_, reject) =>
        setTimeout(() => reject(new Error('Search request timed out. Please check your connection.')), ms),
      ),
    ]);
  };

  if (looksLikeFriendCode(trimmed)) {
    const code = normalizeFriendCodeInput(trimmed);
    try {
      const codeSnap = await executeWithTimeout(
        getDocs(query(colRef, where('friendCode', '==', code), limit(10))),
      );
      for (const d of codeSnap.docs) {
        const normalized = normalizePublicProfile(d.id, d.data());
        if (normalized && normalized.uid !== currentUid) {
          resultsMap.set(normalized.uid, normalized);
        }
      }
      if (resultsMap.size > 0) {
        return Array.from(resultsMap.values());
      }
    } catch {
      // If exact where-clause fails, fall through to bounded scan
    }
  }

  try {
    const allSnap = await executeWithTimeout(getDocs(query(colRef, limit(250))));
    const pool: PublicProfile[] = [];
    for (const d of allSnap.docs) {
      const normalized = normalizePublicProfile(d.id, d.data());
      if (normalized) {
        pool.push(normalized);
      }
    }
    return searchPublicProfiles(pool, trimmed, currentUid);
  } catch (err) {
    if (resultsMap.size > 0) return Array.from(resultsMap.values());
    throw err;
  }
}

export async function sendFirebaseFriendRequest(
  fromUid: string,
  toUid: string,
): Promise<void> {
  if (fromUid === toUid) return;
  const { db } = getFirebaseServices();

  // If the target user already sent us a pending request, accept it mutually
  const reverseId = buildFriendRequestId(toUid, fromUid);
  const reverseRef = doc(db, 'friendRequests', reverseId);
  const reverseSnap = await getDoc(reverseRef).catch(() => null);
  if (reverseSnap && reverseSnap.exists() && reverseSnap.data().status === 'pending') {
    await respondFirebaseFriendRequest(reverseId, fromUid, toUid, true);
    return;
  }

  const requestId = buildFriendRequestId(fromUid, toUid);
  const payload = sanitizeForFirestore({
    fromUid,
    toUid,
    status: 'pending',
    createdAt: new Date().toISOString(),
  });
  await setDoc(doc(db, 'friendRequests', requestId), payload);
}

export async function respondFirebaseFriendRequest(
  requestId: string,
  currentUid: string,
  otherUid: string,
  accept: boolean,
): Promise<void> {
  const { db } = getFirebaseServices();
  const nowIso = new Date().toISOString();

  await updateDoc(doc(db, 'friendRequests', requestId), {
    status: accept ? 'accepted' : 'declined',
  });

  if (accept) {
    await setDoc(doc(db, 'users', currentUid, 'friends', otherUid), {
      friendUid: otherUid,
      createdAt: nowIso,
    });
    // Best-effort mutual write; sender's listener also reconciles accepted requests
    await setDoc(doc(db, 'users', otherUid, 'friends', currentUid), {
      friendUid: currentUid,
      createdAt: nowIso,
    }).catch(() => {});
  }
}

export async function cancelFirebaseFriendRequest(requestId: string): Promise<void> {
  const { db } = getFirebaseServices();
  await deleteDoc(doc(db, 'friendRequests', requestId));
}

export async function removeFirebaseFriend(
  currentUid: string,
  friendUid: string,
): Promise<void> {
  const { db } = getFirebaseServices();
  await deleteDoc(doc(db, 'users', currentUid, 'friends', friendUid));
  await Promise.all([
    deleteDoc(doc(db, 'users', friendUid, 'friends', currentUid)).catch(() => {}),
    deleteDoc(doc(db, 'friendRequests', buildFriendRequestId(currentUid, friendUid))).catch(() => {}),
    deleteDoc(doc(db, 'friendRequests', buildFriendRequestId(friendUid, currentUid))).catch(() => {}),
  ]);
}

export function subscribeToFirebaseFriendsState(
  uid: string,
  callbacks: {
    onFriends: (friends: FriendConnection[]) => void;
    onIncomingRequests: (requests: FriendRequest[]) => void;
    onSentRequests: (requests: FriendRequest[]) => void;
    onProfilesMap: (profiles: Record<string, PublicProfile>) => void;
    onError: (msg: string) => void;
  },
): () => void {
  const { db } = getFirebaseServices();
  let active = true;

  let currentFriends: FriendConnection[] = [];
  let currentIncoming: FriendRequest[] = [];
  let currentSent: FriendRequest[] = [];

  const profileUnsubs = new Map<string, () => void>();
  const profilesCache: Record<string, PublicProfile> = {};

  const syncProfileWatchers = () => {
    if (!active) return;
    const neededUids = new Set<string>();
    for (const f of currentFriends) neededUids.add(f.friendUid);
    for (const r of currentIncoming) neededUids.add(r.fromUid);
    for (const r of currentSent) neededUids.add(r.toUid);

    for (const [watchedUid, unsub] of profileUnsubs.entries()) {
      if (!neededUids.has(watchedUid)) {
        unsub();
        profileUnsubs.delete(watchedUid);
      }
    }

    for (const targetUid of neededUids) {
      if (profileUnsubs.has(targetUid)) continue;
      const unsub = onSnapshot(
        doc(db, 'publicProfiles', targetUid),
        (snap) => {
          if (!active) return;
          if (snap.exists()) {
            const normalized = normalizePublicProfile(snap.id, snap.data());
            if (normalized) {
              profilesCache[targetUid] = normalized;
              callbacks.onProfilesMap({ ...profilesCache });
            }
          }
        },
        () => {
          // Ignore individual profile listener errors silently
        },
      );
      profileUnsubs.set(targetUid, unsub);
    }
  };

  const unsubFriends = onSnapshot(
    collection(db, 'users', uid, 'friends'),
    (snap) => {
      if (!active) return;
      currentFriends = snap.docs.map((d) => {
        const data = d.data();
        return {
          friendUid: typeof data.friendUid === 'string' && data.friendUid ? data.friendUid : d.id,
          createdAt: typeof data.createdAt === 'string' ? data.createdAt : new Date().toISOString(),
        };
      });
      callbacks.onFriends(currentFriends);
      syncProfileWatchers();
    },
    (err) => {
      if (!active) return;
      callbacks.onError(formatFirestoreError(err));
    },
  );

  const unsubIncoming = onSnapshot(
    query(
      collection(db, 'friendRequests'),
      where('toUid', '==', uid),
      where('status', '==', 'pending'),
    ),
    (snap) => {
      if (!active) return;
      currentIncoming = snap.docs
        .map((d) => {
          const data = d.data();
          return {
            id: d.id,
            fromUid: String(data.fromUid ?? ''),
            toUid: String(data.toUid ?? ''),
            status: 'pending' as const,
            createdAt: typeof data.createdAt === 'string' ? data.createdAt : new Date().toISOString(),
          };
        })
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      callbacks.onIncomingRequests(currentIncoming);
      syncProfileWatchers();
    },
    (err) => {
      if (!active) return;
      callbacks.onError(formatFirestoreError(err));
    },
  );

  const unsubSent = onSnapshot(
    query(collection(db, 'friendRequests'), where('fromUid', '==', uid)),
    (snap) => {
      if (!active) return;
      const allSent: FriendRequest[] = snap.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          fromUid: String(data.fromUid ?? ''),
          toUid: String(data.toUid ?? ''),
          status:
            data.status === 'accepted' || data.status === 'declined'
              ? data.status
              : 'pending',
          createdAt: typeof data.createdAt === 'string' ? data.createdAt : new Date().toISOString(),
        };
      });

      // Reconcile any accepted outgoing request into users/{uid}/friends/{toUid}
      for (const req of allSent) {
        if (
          req.status === 'accepted' &&
          req.toUid &&
          !currentFriends.some((f) => f.friendUid === req.toUid)
        ) {
          setDoc(doc(db, 'users', uid, 'friends', req.toUid), {
            friendUid: req.toUid,
            createdAt: req.createdAt || new Date().toISOString(),
          }).catch(() => {});
        }
      }

      currentSent = allSent
        .filter((r) => r.status === 'pending')
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      callbacks.onSentRequests(currentSent);
      syncProfileWatchers();
    },
    (err) => {
      if (!active) return;
      callbacks.onError(formatFirestoreError(err));
    },
  );

  return () => {
    active = false;
    unsubFriends();
    unsubIncoming();
    unsubSent();
    for (const unsub of profileUnsubs.values()) {
      unsub();
    }
    profileUnsubs.clear();
  };
}
