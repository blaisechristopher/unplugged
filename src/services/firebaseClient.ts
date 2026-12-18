import { initializeApp, getApps, type FirebaseApp } from 'firebase/app';
import {
  browserLocalPersistence,
  createUserWithEmailAndPassword,
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  setPersistence,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  type Auth,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  getFirestore,
  initializeFirestore,
  onSnapshot,
  orderBy,
  persistentLocalCache,
  persistentMultipleTabManager,
  query,
  setDoc,
  type Firestore,
} from 'firebase/firestore';
import {
  DEMO_INITIAL_BUCKET_LIST,
  DEMO_INITIAL_MEMORIES,
} from '../data/activities';
import type {
  PersistedUserSnapshot,
  UserProfile,
} from '../types/offscreen';
import { deriveInitialProgression } from '../utils/offscreenLogic';
import {
  DEFAULT_WORKSPACE_STATE,
  normalizeActivities,
  normalizeBucketList,
  normalizeMemories,
  normalizeProgression,
  normalizeSnapshot,
  sanitizeForFirestore,
} from '../utils/persistenceLogic';

/**
 * ============================================================================
 * FIREBASE CONFIGURATION
 * ============================================================================
 */
export const firebaseConfig = {
  apiKey: 'AIzaSyCfbqTU9dnd_1-WsTedSh07f41x-_5MfmQ',
  authDomain: 'offscreen-48e51.firebaseapp.com',
  projectId: 'offscreen-48e51',
  storageBucket: 'offscreen-48e51.firebasestorage.app',
  messagingSenderId: '150838713037',
  appId: '1:150838713037:web:3e76eff8887fae0bdde784',
};

export function isFirebaseConfigured(): boolean {
  return (
    Boolean(firebaseConfig.apiKey) &&
    !firebaseConfig.apiKey.startsWith('YOUR_') &&
    Boolean(firebaseConfig.projectId) &&
    !firebaseConfig.projectId.startsWith('YOUR_')
  );
}

let appInstance: FirebaseApp | null = null;
let authInstance: Auth | null = null;
let dbInstance: Firestore | null = null;

function ensureFirebase(): { auth: Auth; db: Firestore } {
  if (!isFirebaseConfigured()) {
    throw new Error('Firebase credentials have not been configured yet.');
  }
  if (!appInstance) {
    appInstance = getApps().length > 0 ? getApps()[0] : initializeApp(firebaseConfig);
  }
  if (!authInstance) {
    authInstance = getAuth(appInstance);
    setPersistence(authInstance, browserLocalPersistence).catch(() => {
      // Fallback to default persistence if restricted by browser privacy settings
    });
  }
  if (!dbInstance) {
    try {
      dbInstance = initializeFirestore(appInstance, {
        localCache: persistentLocalCache({
          tabManager: persistentMultipleTabManager(),
        }),
        experimentalAutoDetectLongPolling: true,
      });
    } catch {
      try {
        dbInstance = initializeFirestore(appInstance, {
          experimentalAutoDetectLongPolling: true,
        });
      } catch {
        dbInstance = getFirestore(appInstance);
      }
    }
  }
  return { auth: authInstance, db: dbInstance };
}

export function getFirebaseServices(): { auth: Auth; db: Firestore } {
  return ensureFirebase();
}

export const DEMO_USER: UserProfile = {
  uid: 'demo-explorer',
  displayName: 'Demo Explorer',
  email: 'explorer@offscreen.local',
  photoURL: null,
  isDemo: true,
};

const LEGACY_DEMO_KEYS = {
  demoActive: 'offscreen_demo_active_v1',
  activities: 'offscreen_demo_activities_v1',
  memories: 'offscreen_demo_memories_v1',
  bucketList: 'offscreen_demo_bucket_v1',
  progression: 'offscreen_demo_progression_v1',
};

function getLocalSnapshotKey(uid: string): string {
  return `offscreen_user_snapshot_v2_${uid}`;
}

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) {
      return fallback;
    }
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeStorage<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota issues in restricted environments
  }
}

export function getDemoSessionActive(): boolean {
  try {
    return window.localStorage.getItem(LEGACY_DEMO_KEYS.demoActive) === '1';
  } catch {
    return false;
  }
}

export function setDemoSessionActive(active: boolean): void {
  try {
    if (active) {
      window.localStorage.setItem(LEGACY_DEMO_KEYS.demoActive, '1');
    } else {
      window.localStorage.removeItem(LEGACY_DEMO_KEYS.demoActive);
    }
  } catch {
    // Ignore
  }
}

export function createEmptySnapshot(): PersistedUserSnapshot {
  return {
    version: 2,
    updatedAt: 0,
    customActivities: [],
    memories: [],
    bucketList: [],
    progression: { xp: 0, level: 1, unlockedBadges: {} },
    workspace: { ...DEFAULT_WORKSPACE_STATE },
    landmarkStamps: [],
  };
}

export function loadLocalUserSnapshot(uid: string): PersistedUserSnapshot | null {
  try {
    const raw = window.localStorage.getItem(getLocalSnapshotKey(uid));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as unknown;
    return normalizeSnapshot(parsed);
  } catch {
    return null;
  }
}

export function saveLocalUserSnapshot(uid: string, snapshot: PersistedUserSnapshot): void {
  writeStorage(getLocalSnapshotKey(uid), sanitizeForFirestore(snapshot));
}

export function loadDemoSnapshot(): PersistedUserSnapshot {
  const existing = loadLocalUserSnapshot(DEMO_USER.uid);
  if (existing) {
    return existing;
  }

  const customActivities = normalizeActivities(readStorage<unknown>(LEGACY_DEMO_KEYS.activities, []));
  const rawMemories = readStorage<unknown>(LEGACY_DEMO_KEYS.memories, DEMO_INITIAL_MEMORIES);
  const memories = normalizeMemories(rawMemories);
  const rawBucket = readStorage<unknown>(LEGACY_DEMO_KEYS.bucketList, DEMO_INITIAL_BUCKET_LIST);
  const bucketList = normalizeBucketList(rawBucket);
  const fallbackProgression = deriveInitialProgression(memories, bucketList, customActivities);
  const progression = normalizeProgression(
    readStorage<unknown>(LEGACY_DEMO_KEYS.progression, fallbackProgression),
  );

  const seeded: PersistedUserSnapshot = {
    version: 2,
    updatedAt: Date.now(),
    customActivities,
    memories,
    bucketList,
    progression,
    workspace: { ...DEFAULT_WORKSPACE_STATE },
    landmarkStamps: [],
  };

  saveLocalUserSnapshot(DEMO_USER.uid, seeded);
  return seeded;
}

export function formatFirestoreError(err: unknown): string {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code ?? '')
      : '';
  const message =
    err instanceof Error
      ? err.message
      : typeof err === 'string'
        ? err
        : 'Unable to sync with Firebase.';

  if (code.includes('permission-denied') || message.includes('permission-denied')) {
    return 'Firebase Firestore blocked saving (permission-denied). Update your Firestore security rules in Firebase Console (offscreen-48e51) so signed-in users can read/write /users/{userId}.';
  }
  if (code.includes('not-found') || message.includes('NOT_FOUND')) {
    return 'Cloud Firestore database is not created yet in Firebase project offscreen-48e51. Enable Cloud Firestore in the Firebase Console to sync across devices.';
  }
  if (code.includes('unauthenticated')) {
    return 'Your Firebase sign-in session expired. Please sign in again.';
  }
  return message;
}

async function readLegacySubcollections(
  db: Firestore,
  uid: string,
): Promise<PersistedUserSnapshot | null> {
  try {
    const [actSnap, memSnap, bucketSnap, progSnap] = await Promise.all([
      getDocs(query(collection(db, 'users', uid, 'activities'), orderBy('createdAt', 'desc'))).catch(
        () => null,
      ),
      getDocs(query(collection(db, 'users', uid, 'memories'), orderBy('completedAt', 'desc'))).catch(
        () => null,
      ),
      getDocs(query(collection(db, 'users', uid, 'bucketList'), orderBy('createdAt', 'desc'))).catch(
        () => null,
      ),
      getDoc(doc(db, 'users', uid, 'profile', 'progression')).catch(() => null),
    ]);

    const customActivities = normalizeActivities(
      actSnap ? actSnap.docs.map((d) => ({ id: d.id, ...d.data() })) : [],
    );
    const memories = normalizeMemories(
      memSnap ? memSnap.docs.map((d) => ({ id: d.id, ...d.data() })) : [],
    );
    const bucketList = normalizeBucketList(
      bucketSnap ? bucketSnap.docs.map((d) => ({ id: d.id, ...d.data() })) : [],
    );
    const progression =
      progSnap && progSnap.exists()
        ? normalizeProgression(progSnap.data())
        : deriveInitialProgression(memories, bucketList, customActivities);

    const hasLegacyData =
      customActivities.length > 0 ||
      memories.length > 0 ||
      bucketList.length > 0 ||
      progression.xp > 0 ||
      Object.keys(progression.unlockedBadges).length > 0;

    if (!hasLegacyData) {
      return null;
    }

    return {
      version: 2,
      updatedAt: Date.now(),
      customActivities,
      memories,
      bucketList,
      progression,
      workspace: { ...DEFAULT_WORKSPACE_STATE },
    };
  } catch {
    return null;
  }
}

export async function signInWithGoogle(): Promise<UserProfile> {
  const { auth } = ensureFirebase();
  const provider = new GoogleAuthProvider();
  const result = await signInWithPopup(auth, provider);
  return {
    uid: result.user.uid,
    displayName: result.user.displayName || result.user.email || 'Unplugged Member',
    email: result.user.email,
    photoURL: result.user.photoURL,
    isDemo: false,
  };
}

export async function signInWithEmail(
  email: string,
  password: string,
  isSignUp: boolean,
): Promise<UserProfile> {
  const { auth } = ensureFirebase();
  const cred = isSignUp
    ? await createUserWithEmailAndPassword(auth, email, password)
    : await signInWithEmailAndPassword(auth, email, password);

  return {
    uid: cred.user.uid,
    displayName: cred.user.displayName || cred.user.email?.split('@')[0] || 'Unplugged Member',
    email: cred.user.email,
    photoURL: cred.user.photoURL,
    isDemo: false,
  };
}

export async function signOutAccount(isDemo: boolean): Promise<void> {
  if (isDemo || !isFirebaseConfigured()) {
    setDemoSessionActive(false);
    return;
  }
  const { auth } = ensureFirebase();
  await signOut(auth);
}

export function subscribeToFirebaseAuth(
  onUser: (user: UserProfile | null) => void,
): () => void {
  if (!isFirebaseConfigured()) {
    return () => {};
  }
  const { auth } = ensureFirebase();
  return onAuthStateChanged(auth, (fbUser) => {
    if (!fbUser) {
      onUser(null);
      return;
    }
    onUser({
      uid: fbUser.uid,
      displayName: fbUser.displayName || fbUser.email?.split('@')[0] || 'Unplugged Member',
      email: fbUser.email,
      photoURL: fbUser.photoURL,
      isDemo: false,
    });
  });
}

export function subscribeToFirebaseUserSnapshot(
  uid: string,
  callbacks: {
    onSnapshot: (snapshot: PersistedUserSnapshot | null, isMigratedLegacy: boolean) => void;
    onError: (msg: string) => void;
  },
): () => void {
  const { db } = ensureFirebase();
  const userDocRef = doc(db, 'users', uid);
  let active = true;
  let checkedLegacy = false;

  const unsubscribe = onSnapshot(
    userDocRef,
    async (snap) => {
      if (!active) return;
      if (snap.exists()) {
        const normalized = normalizeSnapshot(snap.data());
        callbacks.onSnapshot(normalized, false);
        return;
      }

      if (!checkedLegacy) {
        checkedLegacy = true;
        const legacy = await readLegacySubcollections(db, uid);
        if (!active) return;
        if (legacy) {
          callbacks.onSnapshot(legacy, true);
          return;
        }
      }

      callbacks.onSnapshot(null, false);
    },
    (err) => {
      if (!active) return;
      callbacks.onError(formatFirestoreError(err));
    },
  );

  return () => {
    active = false;
    unsubscribe();
  };
}

export async function saveFirebaseUserSnapshot(
  uid: string,
  snapshot: PersistedUserSnapshot,
): Promise<void> {
  const { db } = ensureFirebase();
  const payload = sanitizeForFirestore({
    ...snapshot,
    version: 2,
    updatedAt: snapshot.updatedAt || Date.now(),
  });
  await setDoc(doc(db, 'users', uid), payload, { merge: true });
}
