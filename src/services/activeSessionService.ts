import { deleteDoc, doc, onSnapshot, setDoc } from 'firebase/firestore';
import type { ActiveSession } from '../types/offscreen';
import { normalizeActiveSession } from '../utils/activeSessionLogic';
import { sanitizeForFirestore } from '../utils/persistenceLogic';
import { formatFirestoreError, getFirebaseServices } from './firebaseClient';

function getLocalActiveSessionKey(uid: string): string {
  return `offscreen_active_session_v1_${uid}`;
}

export function loadLocalActiveSession(uid: string): ActiveSession | null {
  try {
    const raw = window.localStorage.getItem(getLocalActiveSessionKey(uid));
    if (!raw) return null;
    return normalizeActiveSession(JSON.parse(raw));
  } catch {
    return null;
  }
}

export function saveLocalActiveSession(uid: string, session: ActiveSession): void {
  try {
    window.localStorage.setItem(
      getLocalActiveSessionKey(uid),
      JSON.stringify(sanitizeForFirestore(session)),
    );
  } catch {
    // Ignore storage quota issues
  }
}

export function clearLocalActiveSession(uid: string): void {
  try {
    window.localStorage.removeItem(getLocalActiveSessionKey(uid));
  } catch {
    // Ignore storage errors
  }
}

export async function saveFirebaseActiveSession(
  uid: string,
  session: ActiveSession,
): Promise<void> {
  const { db } = getFirebaseServices();
  const payload = sanitizeForFirestore(session);
  await setDoc(doc(db, 'users', uid, 'meta', 'activeSession'), payload);
}

export async function deleteFirebaseActiveSession(uid: string): Promise<void> {
  const { db } = getFirebaseServices();
  await deleteDoc(doc(db, 'users', uid, 'meta', 'activeSession'));
}

export function subscribeToFirebaseActiveSession(
  uid: string,
  callbacks: {
    onSession: (session: ActiveSession | null, hasPendingWrites: boolean) => void;
    onError: (message: string) => void;
  },
): () => void {
  const { db } = getFirebaseServices();
  const ref = doc(db, 'users', uid, 'meta', 'activeSession');
  let active = true;

  const unsubscribe = onSnapshot(
    ref,
    (snap) => {
      if (!active) return;
      if (!snap.exists()) {
        callbacks.onSession(null, snap.metadata.hasPendingWrites);
        return;
      }
      callbacks.onSession(
        normalizeActiveSession(snap.data()),
        snap.metadata.hasPendingWrites,
      );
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
