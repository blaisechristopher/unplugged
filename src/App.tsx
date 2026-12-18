import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import { AddIdeaModal } from './components/AddIdeaModal';
import { AuthLanding } from './components/AuthLanding';
import { ExploreView } from './components/ExploreView';
import { FriendsView } from './components/FriendsView';
import { type LaunchGroupQuestPayload } from './components/HubView';
import { LogMomentModal, type SaveMemoryResult } from './components/LogMomentModal';
import { Navigation } from './components/Navigation';
import { PlanMeetupModal, type PlanMeetupSubmitPayload } from './components/PlanMeetupModal';
import { PresentTimer, type TimerPresetMinutes } from './components/PresentTimer';
import { QuestRoulette } from './components/QuestRoulette';
import { ScrapbookView, type ScrapbookSubTab } from './components/ScrapbookView';
import { BUILT_IN_ACTIVITIES, FIELD_STAMPS } from './data/activities';
import {
  DEMO_USER,
  createEmptySnapshot,
  formatFirestoreError,
  getDemoSessionActive,
  isFirebaseConfigured,
  loadDemoSnapshot,
  loadLocalUserSnapshot,
  saveFirebaseUserSnapshot,
  saveLocalUserSnapshot,
  setDemoSessionActive,
  signInWithEmail,
  signInWithGoogle,
  signOutAccount,
  subscribeToFirebaseAuth,
  subscribeToFirebaseUserSnapshot,
} from './services/firebaseClient';
import {
  clearLocalActiveSession,
  deleteFirebaseActiveSession,
  loadLocalActiveSession,
  saveFirebaseActiveSession,
  saveLocalActiveSession,
  subscribeToFirebaseActiveSession,
} from './services/activeSessionService';
import {
  recordDemoGymCheckIn,
  recordFirebaseGymCheckIn,
} from './services/exploreService';
import {
  cancelDemoFriendRequest,
  cancelFirebaseFriendRequest,
  fetchDemoCommunityProfiles,
  fetchFirebaseCommunityProfiles,
  loadDemoFriendsStore,
  removeDemoFriend,
  removeFirebaseFriend,
  respondDemoFriendRequest,
  respondFirebaseFriendRequest,
  searchDemoProfiles,
  searchFirebasePublicProfiles,
  sendDemoFriendRequest,
  sendFirebaseFriendRequest,
  subscribeToFirebaseFriendsState,
  syncDemoOwnProfile,
  syncFirebasePublicProfile,
  type DemoFriendsStore,
} from './services/friendsService';
import {
  createDemoGroupIdea,
  createDemoGroupPoll,
  createFirebaseGroupIdea,
  createFirebaseGroupPoll,
  deleteDemoGroupIdea,
  deleteDemoGroupPoll,
  deleteFirebaseGroupIdea,
  deleteFirebaseGroupPoll,
  loadDemoHubStore,
  lockDemoGroupPoll,
  lockFirebaseGroupPoll,
  subscribeToFirebaseHubState,
  toggleDemoGroupIdeaLike,
  toggleFirebaseGroupIdeaLike,
  voteDemoGroupPoll,
  voteFirebaseGroupPoll,
} from './services/hubService';
import {
  completeDemoMeetupSession,
  completeFirebaseMeetupSession,
  createDemoMeetup,
  createFirebaseMeetup,
  deleteDemoMeetup,
  deleteFirebaseMeetup,
  loadDemoMeetups,
  rsvpDemoMeetup,
  rsvpFirebaseMeetup,
  startDemoMeetupSession,
  startFirebaseMeetupSession,
  subscribeToFirebaseMeetups,
} from './services/meetupsService';
import type {
  ActiveSession,
  Activity,
  AppTab,
  BucketCategory,
  BucketItem,
  FriendConnection,
  FriendRequest,
  FriendsSubTab,
  FriendWithProfile,
  GroupIdea,
  GroupPoll,
  GroupPollOption,
  GymCategory,
  HubSetting,
  LandmarkStamp,
  LeaderboardSort,
  LeaderboardTimeframe,
  MeetupQuestInfo,
  MeetupRsvpStatus,
  MemoryEntry,
  MoodId,
  OutpostGym,
  PersistedUserSnapshot,
  PersistedWorkspaceState,
  ProgressionState,
  PublicProfile,
  QuestMeetup,
  TimeFilter,
  UserProfile,
  VibeCategory,
  VibeFilter,
  WhereFilter,
  WhereLocation,
} from './types/offscreen';
import {
  computeActiveSessionElapsedMs,
  createActiveSession,
  isRunawayTimerSession,
  pauseActiveSession,
  resumeActiveSession,
} from './utils/activeSessionLogic';
import { mapGymCategoryToWhereAndVibe } from './utils/exploreLogic';
import {
  buildPublicProfilePayload,
  deriveFriendCode,
  getIsoWeekKey,
} from './utils/friendsLogic';
import {
  computeMeetupElapsedSeconds,
  getGoingParticipantUids,
} from './utils/meetupsLogic';
import { PIXEL_EASE, getTabDirection } from './utils/motion';
import {
  calculateSessionXp,
  computeOfflineStats,
  evaluateUnlockedBadges,
  getRankProgress,
  pickRandomQuest,
} from './utils/offscreenLogic';
import {
  DEFAULT_WORKSPACE_STATE,
  chooseLatestSnapshot,
  computeElapsedFromWorkspace,
} from './utils/persistenceLogic';

interface PendingLogContext {
  activityTitle: string;
  where: WhereLocation;
  vibe: VibeCategory;
  suggestedMinutes: number;
  bucketItemId?: string;
  isCustomQuest?: boolean;
  coopMeetupId?: string;
  coopFriends?: { uid: string; displayName: string }[];
  gymReward?: {
    osmId: string;
    gymName: string;
    category: GymCategory;
    xpReward: number;
  };
  runawayInfo?: {
    rawElapsedMs: number;
    goalMinutes: TimerPresetMinutes;
  };
}

const DISMISSED_COOP_LOGS_KEY = 'offscreen_dismissed_coop_logs_v1';

function loadDismissedCoopLogIds(): Set<string> {
  try {
    const raw = window.localStorage.getItem(DISMISSED_COOP_LOGS_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return new Set();
    return new Set(parsed.filter((v): v is string => typeof v === 'string'));
  } catch {
    return new Set();
  }
}

function saveDismissedCoopLogIds(ids: Set<string>): void {
  try {
    window.localStorage.setItem(DISMISSED_COOP_LOGS_KEY, JSON.stringify([...ids].slice(-50)));
  } catch {
    // Ignore storage quota errors
  }
}

function mapBucketCategoryToQuestMeta(category: BucketCategory): {
  where: WhereLocation;
  vibe: VibeCategory;
} {
  switch (category) {
    case 'Skill to Learn':
      return { where: 'At Home', vibe: 'Creative' };
    case 'Book & Media':
      return { where: 'At Home', vibe: 'Cozy Solo' };
    case 'Neighborhood':
      return { where: 'Outside', vibe: 'Outdoors' };
    case 'Hangout':
      return { where: 'With Friends', vibe: 'Social' };
  }
}

export default function App() {
  const firebaseReady = isFirebaseConfigured();

  const [user, setUser] = useState<UserProfile | null>(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1' || getDemoSessionActive()) {
      setDemoSessionActive(true);
      return DEMO_USER;
    }
    return null;
  });

  const [tabDirection, setTabDirection] = useState(0);
  const [customActivities, setCustomActivities] = useState<Activity[]>([]);
  const [memories, setMemories] = useState<MemoryEntry[]>([]);
  const [bucketList, setBucketList] = useState<BucketItem[]>([]);
  const [landmarkStamps, setLandmarkStamps] = useState<LandmarkStamp[]>([]);
  const [progression, setProgression] = useState<ProgressionState>({
    xp: 0,
    level: 1,
    unlockedBadges: {},
  });
  const [workspace, setWorkspace] = useState<PersistedWorkspaceState>({
    ...DEFAULT_WORKSPACE_STATE,
  });
  const [syncError, setSyncError] = useState<string | null>(null);
  const [tickNowMs, setTickNowMs] = useState(() => Date.now());

  // Friends state
  const [friendConnections, setFriendConnections] = useState<FriendConnection[]>([]);
  const [incomingFriendRequests, setIncomingFriendRequests] = useState<FriendRequest[]>([]);
  const [sentFriendRequests, setSentFriendRequests] = useState<FriendRequest[]>([]);
  const [friendProfilesMap, setFriendProfilesMap] = useState<Record<string, PublicProfile>>({});

  // Friend Hub state (polls + shared ideas + optional launched group quest meta)
  const [hubPolls, setHubPolls] = useState<GroupPoll[]>([]);
  const [hubIdeas, setHubIdeas] = useState<GroupIdea[]>([]);
  const [launchedGroupMeta, setLaunchedGroupMeta] = useState<{
    where: WhereLocation;
    vibe: VibeCategory;
  } | null>(null);
  const [launchedGymMeta, setLaunchedGymMeta] = useState<{
    osmId: string;
    gymName: string;
    category: GymCategory;
    xpReward: number;
    where: WhereLocation;
    vibe: VibeCategory;
  } | null>(null);

  // Sub-tabs & Meetups
  const [socialSubTab, setSocialSubTab] = useState<FriendsSubTab>('friends');
  const [scrapbookSubTab, setScrapbookSubTab] = useState<ScrapbookSubTab>('journal');
  const [meetups, setMeetups] = useState<QuestMeetup[]>([]);
  const [isPlanMeetupOpen, setIsPlanMeetupOpen] = useState(false);
  const [meetupDraftQuest, setMeetupDraftQuest] = useState<MeetupQuestInfo | null>(null);
  const [dismissedCoopLogIds, setDismissedCoopLogIds] = useState<Set<string>>(
    loadDismissedCoopLogIds,
  );

  // Active Timer Session & Modals
  const [activeSession, setActiveSession] = useState<ActiveSession | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [isAddIdeaOpen, setIsAddIdeaOpen] = useState(false);
  const [pendingLog, setPendingLog] = useState<PendingLogContext | null>(null);

  // Synchronous refs prevent stale closures and keep activeSession race-free
  const snapshotRef = useRef<PersistedUserSnapshot>(createEmptySnapshot());
  const activeSessionRef = useRef<ActiveSession | null>(null);
  const hadRemoteActiveSessionRef = useRef(false);
  const toastTimerRef = useRef<number | null>(null);
  const userRef = useRef<UserProfile | null>(user);
  userRef.current = user;

  const showToast = useCallback((message: string) => {
    setToastMessage(message);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
      toastTimerRef.current = null;
    }, 5000);
  }, []);

  const cloudDebounceRef = useRef<number | null>(null);
  const pendingCloudSnapshotRef = useRef<PersistedUserSnapshot | null>(null);

  const applySnapshotToState = useCallback((snap: PersistedUserSnapshot) => {
    snapshotRef.current = snap;
    setCustomActivities(snap.customActivities);
    setMemories(snap.memories);
    setBucketList(snap.bucketList);
    setLandmarkStamps(snap.landmarkStamps ?? []);
    setProgression(snap.progression);
    setWorkspace(snap.workspace);
    if (snap.workspace.activeTab === 'bucket') {
      setScrapbookSubTab('bucket');
    }
    setTickNowMs(Date.now());
  }, []);

  const flushPendingCloudSync = useCallback(async () => {
    if (cloudDebounceRef.current !== null) {
      window.clearTimeout(cloudDebounceRef.current);
      cloudDebounceRef.current = null;
    }
    const pending = pendingCloudSnapshotRef.current;
    const activeUser = userRef.current;
    pendingCloudSnapshotRef.current = null;

    if (!pending || !activeUser || activeUser.isDemo || !firebaseReady) {
      return;
    }

    try {
      await saveFirebaseUserSnapshot(activeUser.uid, pending);
      setSyncError(null);
    } catch (err) {
      setSyncError(formatFirestoreError(err));
    }
  }, [firebaseReady]);

  const persistSnapshot = useCallback(
    async (
      nextSnap: PersistedUserSnapshot,
      options?: { debounceCloudMs?: number; awaitCloud?: boolean },
    ) => {
      const activeUser = userRef.current;
      if (!activeUser) return;

      const monotonicUpdatedAt = Math.max(Date.now(), snapshotRef.current.updatedAt + 1);
      const stamped: PersistedUserSnapshot = {
        ...nextSnap,
        version: 2,
        updatedAt: monotonicUpdatedAt,
      };

      applySnapshotToState(stamped);
      saveLocalUserSnapshot(activeUser.uid, stamped);

      if (activeUser.isDemo || !firebaseReady) {
        return;
      }

      if (cloudDebounceRef.current !== null) {
        window.clearTimeout(cloudDebounceRef.current);
        cloudDebounceRef.current = null;
      }

      if (options?.debounceCloudMs && options.debounceCloudMs > 0) {
        pendingCloudSnapshotRef.current = stamped;
        cloudDebounceRef.current = window.setTimeout(() => {
          void flushPendingCloudSync();
        }, options.debounceCloudMs);
        return;
      }

      pendingCloudSnapshotRef.current = null;
      let timedOut = false;

      const cloudWrite = saveFirebaseUserSnapshot(activeUser.uid, stamped)
        .then(() => {
          setSyncError(null);
        })
        .catch((err) => {
          const msg = formatFirestoreError(err);
          setSyncError(msg);
          if (options?.awaitCloud && !timedOut) {
            throw new Error(msg);
          }
        });

      if (!options?.awaitCloud) {
        return;
      }

      await Promise.race([
        cloudWrite,
        new Promise<void>((resolve) => {
          window.setTimeout(() => {
            timedOut = true;
            resolve();
          }, 2200);
        }),
      ]);
    },
    [applySnapshotToState, firebaseReady, flushPendingCloudSync],
  );

  const persistWorkspacePatch = useCallback(
    (
      patch: Partial<PersistedWorkspaceState>,
      options?: { debounceCloudMs?: number; awaitCloud?: boolean },
    ) => {
      const current = snapshotRef.current;
      void persistSnapshot(
        {
          ...current,
          workspace: {
            ...current.workspace,
            ...patch,
          },
        },
        options,
      );
    },
    [persistSnapshot],
  );

  // Flush any debounced writes if user hides/closes/reloads page
  useEffect(() => {
    const handlePageHide = () => {
      void flushPendingCloudSync();
    };
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        void flushPendingCloudSync();
      }
    };
    window.addEventListener('pagehide', handlePageHide);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      window.removeEventListener('pagehide', handlePageHide);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [flushPendingCloudSync]);

  // Subscribe to Firebase Auth if configured
  useEffect(() => {
    if (!firebaseReady) return;
    return subscribeToFirebaseAuth((fbUser) => {
      if (fbUser) {
        setDemoSessionActive(false);
        setUser(fbUser);
      } else if (!getDemoSessionActive()) {
        setUser(null);
      }
    });
  }, [firebaseReady]);

  // Hydrate immediately from local cache and subscribe to atomic Firebase user document
  useEffect(() => {
    if (!user) {
      if (cloudDebounceRef.current !== null) {
        window.clearTimeout(cloudDebounceRef.current);
        cloudDebounceRef.current = null;
      }
      pendingCloudSnapshotRef.current = null;
      applySnapshotToState(createEmptySnapshot());
      return;
    }

    if (user.isDemo || !firebaseReady) {
      const demoSnap = loadDemoSnapshot();
      applySnapshotToState(demoSnap);
      return;
    }

    // Instant local hydration before cloud stream responds
    const initialLocal = loadLocalUserSnapshot(user.uid);
    if (initialLocal) {
      applySnapshotToState(initialLocal);
    } else {
      applySnapshotToState(createEmptySnapshot());
    }

    return subscribeToFirebaseUserSnapshot(user.uid, {
      onSnapshot: (cloudSnap, isMigratedLegacy) => {
        const currentLocal =
          snapshotRef.current.updatedAt > 0
            ? snapshotRef.current
            : loadLocalUserSnapshot(user.uid);
        const { winner, shouldPushLocalToCloud } = chooseLatestSnapshot(
          currentLocal,
          cloudSnap,
        );

        if (!winner) return;

        applySnapshotToState(winner);
        saveLocalUserSnapshot(user.uid, winner);

        if (shouldPushLocalToCloud || isMigratedLegacy) {
          saveFirebaseUserSnapshot(user.uid, winner)
            .then(() => setSyncError(null))
            .catch((err) => setSyncError(formatFirestoreError(err)));
        }
      },
      onError: (msg) => setSyncError(msg),
    });
  }, [user, firebaseReady, applySnapshotToState]);

  // Hydrate activeSession from localStorage and subscribe to Firestore users/{uid}/meta/activeSession
  useEffect(() => {
    if (!user) {
      activeSessionRef.current = null;
      hadRemoteActiveSessionRef.current = false;
      setActiveSession(null);
      return;
    }

    const localActive = loadLocalActiveSession(user.uid);
    activeSessionRef.current = localActive;
    hadRemoteActiveSessionRef.current = false;
    setActiveSession(localActive);
    setTickNowMs(Date.now());

    if (user.isDemo || !firebaseReady) {
      return;
    }

    return subscribeToFirebaseActiveSession(user.uid, {
      onSession: (remoteSession, hasPendingWrites) => {
        const currentLocal = activeSessionRef.current;

        if (remoteSession) {
          hadRemoteActiveSessionRef.current = true;
          if (!currentLocal || remoteSession.updatedAt >= currentLocal.updatedAt) {
            activeSessionRef.current = remoteSession;
            setActiveSession(remoteSession);
            saveLocalActiveSession(user.uid, remoteSession);
            setTickNowMs(Date.now());
          } else if (currentLocal.updatedAt > remoteSession.updatedAt && !hasPendingWrites) {
            saveFirebaseActiveSession(user.uid, currentLocal).catch((err) => {
              showToast(`Could not sync timer session: ${formatFirestoreError(err)}`);
            });
          }
          return;
        }

        // Cloud document does not exist
        if (currentLocal && !hasPendingWrites) {
          if (hadRemoteActiveSessionRef.current) {
            // Another device explicitly completed/reset the session
            activeSessionRef.current = null;
            setActiveSession(null);
            clearLocalActiveSession(user.uid);
          } else {
            // Push offline/local-only active session up to Firestore
            saveFirebaseActiveSession(user.uid, currentLocal).catch((err) => {
              showToast(`Could not sync timer session: ${formatFirestoreError(err)}`);
            });
          }
        }
      },
      onError: (msg) => {
        showToast(msg);
      },
    });
  }, [user, firebaseReady, showToast]);

  // Zero-drift interval + immediate recalculation on phone unlock / tab focus / pageshow
  const timerIsRunning = activeSession ? !activeSession.isPaused : workspace.isRunning;
  const timerHasStarted = Boolean(activeSession) || workspace.hasStarted;

  useEffect(() => {
    const syncClock = () => setTickNowMs(Date.now());
    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        syncClock();
      }
    };

    window.addEventListener('focus', syncClock);
    window.addEventListener('pageshow', syncClock);
    document.addEventListener('visibilitychange', onVisibilityChange);

    let intervalId: number | null = null;
    if (timerIsRunning) {
      syncClock();
      intervalId = window.setInterval(syncClock, 500);
    }

    return () => {
      window.removeEventListener('focus', syncClock);
      window.removeEventListener('pageshow', syncClock);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      if (intervalId !== null) {
        window.clearInterval(intervalId);
      }
    };
  }, [timerIsRunning]);

  const elapsedMs = useMemo(() => {
    if (activeSession) {
      return computeActiveSessionElapsedMs(activeSession, tickNowMs);
    }
    return computeElapsedFromWorkspace(workspace, tickNowMs) * 1000;
  }, [activeSession, workspace, tickNowMs]);

  const elapsedSeconds = Math.floor(elapsedMs / 1000);

  const allActivities = useMemo(
    () => [...customActivities, ...BUILT_IN_ACTIVITIES],
    [customActivities],
  );

  const selectedQuest = useMemo(() => {
    if (workspace.selectedQuestId) {
      const found = allActivities.find((a) => a.id === workspace.selectedQuestId);
      if (found) return found;
    }
    return BUILT_IN_ACTIVITIES[0] ?? null;
  }, [allActivities, workspace.selectedQuestId]);

  const timerQuest = useMemo(() => {
    if (!workspace.timerQuestId) return null;
    return allActivities.find((a) => a.id === workspace.timerQuestId) ?? null;
  }, [allActivities, workspace.timerQuestId]);

  const stats = useMemo(() => computeOfflineStats(memories), [memories]);

  const ownPublicProfile = useMemo<PublicProfile | null>(() => {
    if (!user) return null;
    return buildPublicProfilePayload({
      user,
      progression,
      stats,
      memories,
    });
  }, [user, progression, stats, memories]);

  const applyDemoFriendsStore = useCallback((store: DemoFriendsStore, uid: string) => {
    setFriendConnections(store.friends);
    setIncomingFriendRequests(
      store.requests.filter((r) => r.toUid === uid && r.status === 'pending'),
    );
    setSentFriendRequests(
      store.requests.filter((r) => r.fromUid === uid && r.status === 'pending'),
    );
    setFriendProfilesMap(store.profiles);
  }, []);

  // Subscribe to Friends, Friend Requests, and Friends' Public Profiles
  useEffect(() => {
    if (!user) {
      setFriendConnections([]);
      setIncomingFriendRequests([]);
      setSentFriendRequests([]);
      setFriendProfilesMap({});
      return;
    }

    if (user.isDemo || !firebaseReady) {
      const seededProfile = buildPublicProfilePayload({
        user,
        progression: snapshotRef.current.progression,
        stats: computeOfflineStats(snapshotRef.current.memories),
        memories: snapshotRef.current.memories,
      });
      const store = loadDemoFriendsStore(seededProfile);
      applyDemoFriendsStore(store, user.uid);
      return;
    }

    return subscribeToFirebaseFriendsState(user.uid, {
      onFriends: setFriendConnections,
      onIncomingRequests: setIncomingFriendRequests,
      onSentRequests: setSentFriendRequests,
      onProfilesMap: setFriendProfilesMap,
      onError: (msg) => setSyncError(msg),
    });
  }, [user, firebaseReady, applyDemoFriendsStore]);

  // Subscribe to Friend Hub Group Polls and Shared Ideas Board
  useEffect(() => {
    if (!user) {
      setHubPolls([]);
      setHubIdeas([]);
      return;
    }

    if (user.isDemo || !firebaseReady) {
      const seededProfile = buildPublicProfilePayload({
        user,
        progression: snapshotRef.current.progression,
        stats: computeOfflineStats(snapshotRef.current.memories),
        memories: snapshotRef.current.memories,
      });
      const hubStore = loadDemoHubStore(seededProfile);
      setHubPolls(hubStore.polls);
      setHubIdeas(hubStore.ideas);
      return;
    }

    return subscribeToFirebaseHubState(user.uid, {
      onPolls: setHubPolls,
      onIdeas: setHubIdeas,
      onError: (msg) => setSyncError(msg),
    });
  }, [user, firebaseReady]);

  // Subscribe to Quest Meetups (invites, upcoming, live co-op, past hangouts)
  useEffect(() => {
    if (!user) {
      setMeetups([]);
      return;
    }

    if (user.isDemo || !firebaseReady) {
      const seededProfile = buildPublicProfilePayload({
        user,
        progression: snapshotRef.current.progression,
        stats: computeOfflineStats(snapshotRef.current.memories),
        memories: snapshotRef.current.memories,
      });
      setMeetups(loadDemoMeetups(seededProfile));
      return;
    }

    return subscribeToFirebaseMeetups(user.uid, {
      onMeetups: setMeetups,
      onError: (msg) => setSyncError(msg),
    });
  }, [user, firebaseReady]);

  // Keep publicProfiles/{uid} (or Demo profile) synced whenever user signs in or logs memories
  useEffect(() => {
    if (!user || !ownPublicProfile) return;

    if (user.isDemo || !firebaseReady) {
      const store = syncDemoOwnProfile(ownPublicProfile);
      applyDemoFriendsStore(store, user.uid);
      return;
    }

    syncFirebasePublicProfile(ownPublicProfile).catch((err) => {
      const code = (err as { code?: string })?.code ?? '';
      if (code === 'permission-denied' || code === 'unauthenticated') {
        setSyncError(formatFirestoreError(err));
      }
    });
  }, [user, ownPublicProfile, firebaseReady, applyDemoFriendsStore]);

  const loggedMeetupIds = useMemo(() => {
    const ids = new Set<string>();
    for (const m of memories) {
      if (m.coopMeetupId) ids.add(m.coopMeetupId);
    }
    return ids;
  }, [memories]);

  const openCoopLogModal = useCallback(
    (meetup: QuestMeetup) => {
      if (!user) return;
      const goingOthers = getGoingParticipantUids(meetup).filter((uid) => uid !== user.uid);
      const fallbackOthers =
        goingOthers.length > 0
          ? goingOthers
          : meetup.participantUids.filter(
              (uid) => uid !== user.uid && meetup.rsvps[uid] !== 'declined',
            );

      const coopFriends = fallbackOthers.map((uid) => ({
        uid,
        displayName:
          friendProfilesMap[uid]?.displayName ??
          (uid === meetup.hostUid ? meetup.hostName : 'Friend'),
      }));

      const completedMs = meetup.completedAt ? Date.parse(meetup.completedAt) : Date.now();
      const elapsedSeconds = computeMeetupElapsedSeconds(
        meetup.startedAt,
        Number.isNaN(completedMs) ? Date.now() : completedMs,
      );
      const elapsedMinutes = Math.round(elapsedSeconds / 60);
      const suggestedMinutes =
        elapsedMinutes >= 5
          ? elapsedMinutes
          : meetup.durationGoalMinutes || meetup.quest.durationMinutes || 30;

      setPendingLog({
        activityTitle: meetup.quest.title,
        where: meetup.quest.where,
        vibe: meetup.quest.vibe,
        suggestedMinutes,
        isCustomQuest: meetup.quest.isCustom,
        coopMeetupId: meetup.id,
        coopFriends,
      });
    },
    [user, friendProfilesMap],
  );

  // Trigger "Log This Moment" for every Going participant when a Co-op meetup completes recently
  useEffect(() => {
    if (!user || pendingLog) return;
    const now = Date.now();
    const RECENT_COMPLETION_WINDOW_MS = 6 * 3_600_000;

    const candidate = meetups.find((m) => {
      if (m.status !== 'completed') return false;
      if (m.rsvps[user.uid] !== 'going') return false;
      if (loggedMeetupIds.has(m.id)) return false;
      if (dismissedCoopLogIds.has(m.id)) return false;
      const completedAtMs = m.completedAt ? Date.parse(m.completedAt) : 0;
      return !Number.isNaN(completedAtMs) && now - completedAtMs < RECENT_COMPLETION_WINDOW_MS;
    });

    if (candidate) {
      openCoopLogModal(candidate);
    }
  }, [user, meetups, loggedMeetupIds, dismissedCoopLogIds, pendingLog, openCoopLogModal]);

  const friendsWithProfiles = useMemo<FriendWithProfile[]>(() => {
    return friendConnections.map((connection) => {
      const profile = friendProfilesMap[connection.friendUid];
      return {
        connection,
        profile: profile ?? {
          uid: connection.friendUid,
          displayName: 'Unplugged Member',
          photoURL: null,
          friendCode: deriveFriendCode(connection.friendUid),
          xp: 0,
          level: 1,
          rankTitle: 'Pocket-Check Beginner',
          totalHours: 0,
          questsCompleted: 0,
          currentStreak: 0,
          weekKey: getIsoWeekKey(),
          weeklyXp: 0,
          weeklyMinutes: 0,
          weeklyQuests: 0,
          unlockedBadges: {},
          updatedAt: 0,
        },
      };
    });
  }, [friendConnections, friendProfilesMap]);

  const handleSwitchTab = (nextTab: AppTab) => {
    const resolvedTab: AppTab = nextTab === 'bucket' ? 'scrapbook' : nextTab;
    if (nextTab === 'bucket') {
      setScrapbookSubTab('bucket');
    }
    const currentTabRaw = snapshotRef.current.workspace.activeTab;
    const currentTab: AppTab = currentTabRaw === 'bucket' ? 'scrapbook' : currentTabRaw;
    if (resolvedTab === currentTab) return;
    setTabDirection(getTabDirection(currentTab, resolvedTab));
    persistWorkspacePatch({ activeTab: resolvedTab });
  };

  const handleEnterDemoMode = () => {
    setDemoSessionActive(true);
    setUser(DEMO_USER);
    setSyncError(null);
  };

  const handleGoogleLogin = async () => {
    const profile = await signInWithGoogle();
    setDemoSessionActive(false);
    setUser(profile);
    setSyncError(null);
  };

  const handleEmailLogin = async (email: string, password: string, isSignUp: boolean) => {
    const profile = await signInWithEmail(email, password, isSignUp);
    setDemoSessionActive(false);
    setUser(profile);
    setSyncError(null);
  };

  const handleSignOut = async () => {
    if (!user) return;
    await flushPendingCloudSync();
    await signOutAccount(user.isDemo);
    setUser(null);
    setTabDirection(0);
    setSyncError(null);
  };

  const handleChangeWhere = (where: WhereFilter) => {
    const ws = snapshotRef.current.workspace;
    const next = pickRandomQuest(
      allActivities,
      where,
      ws.vibeFilter,
      null,
      Math.random,
      ws.timeFilter,
    );
    persistWorkspacePatch({
      whereFilter: where,
      selectedQuestId: next ? next.id : ws.selectedQuestId,
    });
  };

  const handleChangeVibe = (vibe: VibeFilter) => {
    const ws = snapshotRef.current.workspace;
    const next = pickRandomQuest(
      allActivities,
      ws.whereFilter,
      vibe,
      null,
      Math.random,
      ws.timeFilter,
    );
    persistWorkspacePatch({
      vibeFilter: vibe,
      selectedQuestId: next ? next.id : ws.selectedQuestId,
    });
  };

  const handleChangeTime = (time: TimeFilter) => {
    const ws = snapshotRef.current.workspace;
    const next = pickRandomQuest(
      allActivities,
      ws.whereFilter,
      ws.vibeFilter,
      null,
      Math.random,
      time,
    );
    persistWorkspacePatch({
      timeFilter: time,
      selectedQuestId: next ? next.id : ws.selectedQuestId,
    });
  };

  const handleResetFilters = () => {
    const ws = snapshotRef.current.workspace;
    const next = pickRandomQuest(
      allActivities,
      'Anywhere',
      'All',
      ws.selectedQuestId,
      Math.random,
      'All',
    );
    persistWorkspacePatch({
      whereFilter: 'Anywhere',
      vibeFilter: 'All',
      timeFilter: 'All',
      selectedQuestId: next ? next.id : ws.selectedQuestId,
    });
  };

  const handleSelectQuest = (quest: Activity) => {
    persistWorkspacePatch({ selectedQuestId: quest.id });
  };

  const syncActiveSessionWrite = useCallback(
    (nextSession: ActiveSession | null) => {
      const activeUser = userRef.current;
      activeSessionRef.current = nextSession;
      setActiveSession(nextSession);

      if (!activeUser) return;

      if (nextSession) {
        saveLocalActiveSession(activeUser.uid, nextSession);
        if (!activeUser.isDemo && firebaseReady) {
          saveFirebaseActiveSession(activeUser.uid, nextSession).catch((err) => {
            showToast(`Timer saved locally; cloud sync failed: ${formatFirestoreError(err)}`);
          });
        }
      } else {
        hadRemoteActiveSessionRef.current = false;
        clearLocalActiveSession(activeUser.uid);
        if (!activeUser.isDemo && firebaseReady) {
          deleteFirebaseActiveSession(activeUser.uid).catch((err) => {
            showToast(`Could not clear cloud timer session: ${formatFirestoreError(err)}`);
          });
        }
      }
    },
    [firebaseReady, showToast],
  );

  const handleAcceptQuest = (quest: Activity) => {
    const snapped: TimerPresetMinutes =
      quest.durationMinutes <= 25
        ? 20
        : quest.durationMinutes <= 50
          ? 45
          : quest.durationMinutes <= 75
            ? 60
            : 120;

    setLaunchedGroupMeta(null);
    setLaunchedGymMeta(null);
    syncActiveSessionWrite(null);
    setTabDirection(getTabDirection(snapshotRef.current.workspace.activeTab, 'timer'));
    persistWorkspacePatch({
      timerQuestId: quest.id,
      goalMinutes: snapped,
      accumulatedSeconds: 0,
      isRunning: false,
      hasStarted: false,
      runStartMs: null,
      activeTab: 'timer',
    });
  };

  const handleChangeCustomTitle = (title: string) => {
    persistWorkspacePatch({ customSessionTitle: title }, { debounceCloudMs: 350 });
  };

  const handleSelectGoal = (minutes: TimerPresetMinutes) => {
    if (activeSessionRef.current) {
      const now = Date.now();
      syncActiveSessionWrite({
        ...activeSessionRef.current,
        goalMinutes: minutes,
        updatedAt: now,
      });
    }
    persistWorkspacePatch({ goalMinutes: minutes });
  };

  const handleStartOrResumeTimer = () => {
    const now = Date.now();
    setTickNowMs(now);
    const existing = activeSessionRef.current;

    if (existing) {
      if (existing.isPaused) {
        const resumed = resumeActiveSession(existing, now);
        syncActiveSessionWrite(resumed);
      }
    } else {
      const ws = snapshotRef.current.workspace;
      const activeTimerQuest = ws.timerQuestId
        ? allActivities.find((a) => a.id === ws.timerQuestId) ?? null
        : null;
      const title =
        activeTimerQuest?.title ||
        ws.customSessionTitle.trim() ||
        'Unplugged offline session';
      const where: WhereLocation =
        activeTimerQuest?.where ??
        launchedGymMeta?.where ??
        launchedGroupMeta?.where ??
        'At Home';
      const vibe: VibeCategory =
        activeTimerQuest?.vibe ??
        launchedGymMeta?.vibe ??
        launchedGroupMeta?.vibe ??
        'Cozy Solo';

      const nextSession = createActiveSession(
        {
          questId: activeTimerQuest?.id ?? null,
          questTitle: title,
          vibe,
          where,
          isCustom: Boolean(activeTimerQuest?.isCustom || !activeTimerQuest),
          goalMinutes: ws.goalMinutes,
          ...(launchedGymMeta
            ? {
                gymReward: {
                  osmId: launchedGymMeta.osmId,
                  gymName: launchedGymMeta.gymName,
                  category: launchedGymMeta.category,
                  xpReward: launchedGymMeta.xpReward,
                },
              }
            : {}),
        },
        now,
      );
      syncActiveSessionWrite(nextSession);
    }

    persistWorkspacePatch({
      runStartMs: now,
      isRunning: true,
      hasStarted: true,
    });
  };

  const handlePauseTimer = () => {
    const now = Date.now();
    setTickNowMs(now);
    const existing = activeSessionRef.current;
    let totalSeconds = 0;

    if (existing) {
      const paused = pauseActiveSession(existing, now);
      syncActiveSessionWrite(paused);
      totalSeconds = Math.floor(computeActiveSessionElapsedMs(paused, now) / 1000);
    } else {
      totalSeconds = computeElapsedFromWorkspace(snapshotRef.current.workspace, now);
    }

    persistWorkspacePatch({
      accumulatedSeconds: totalSeconds,
      isRunning: false,
      runStartMs: null,
    });
  };

  const handleResetTimer = () => {
    syncActiveSessionWrite(null);
    persistWorkspacePatch({
      accumulatedSeconds: 0,
      isRunning: false,
      hasStarted: false,
      runStartMs: null,
    });
  };

  const handleCompleteSession = () => {
    const now = Date.now();
    setTickNowMs(now);
    const current = snapshotRef.current;
    const ws = current.workspace;
    const currentSession = activeSessionRef.current;

    const finalMs = currentSession
      ? computeActiveSessionElapsedMs(currentSession, now)
      : computeElapsedFromWorkspace(ws, now) * 1000;
    const finalSeconds = Math.floor(finalMs / 1000);

    const activeTimerQuest = (currentSession?.questId ?? ws.timerQuestId)
      ? allActivities.find((a) => a.id === (currentSession?.questId ?? ws.timerQuestId)) ?? null
      : null;

    const activeTitle =
      currentSession?.questTitle ||
      activeTimerQuest?.title ||
      ws.customSessionTitle.trim() ||
      'Unplugged offline session';

    const effectiveGoal = currentSession ? currentSession.goalMinutes : ws.goalMinutes;
    const runaway = isRunawayTimerSession(finalMs, effectiveGoal);

    const elapsedMinutes = Math.round(finalSeconds / 60);
    const suggested = runaway
      ? effectiveGoal ?? activeTimerQuest?.durationMinutes ?? 45
      : elapsedMinutes >= 5
        ? elapsedMinutes
        : effectiveGoal ?? activeTimerQuest?.durationMinutes ?? 20;

    const gymReward =
      currentSession?.gymReward ??
      (launchedGymMeta
        ? {
            osmId: launchedGymMeta.osmId,
            gymName: launchedGymMeta.gymName,
            category: launchedGymMeta.category,
            xpReward: launchedGymMeta.xpReward,
          }
        : undefined);

    setPendingLog({
      activityTitle: activeTitle,
      where:
        currentSession?.where ??
        activeTimerQuest?.where ??
        launchedGymMeta?.where ??
        launchedGroupMeta?.where ??
        'With Friends',
      vibe:
        currentSession?.vibe ??
        activeTimerQuest?.vibe ??
        launchedGymMeta?.vibe ??
        launchedGroupMeta?.vibe ??
        'Social',
      suggestedMinutes: suggested,
      isCustomQuest: Boolean(currentSession?.isCustom ?? activeTimerQuest?.isCustom),
      ...(gymReward ? { gymReward } : {}),
      ...(runaway ? { runawayInfo: { rawElapsedMs: finalMs, goalMinutes: effectiveGoal } } : {}),
    });
  };

  const handleAddCustomIdea = async (payload: {
    title: string;
    where: WhereLocation;
    vibe: VibeCategory;
    durationMinutes: number;
  }) => {
    if (!user) return;
    const current = snapshotRef.current;
    const newActivity: Activity = {
      id: `custom-${Date.now()}`,
      ...payload,
      isCustom: true,
      createdAt: new Date().toISOString(),
    };

    await persistSnapshot(
      {
        ...current,
        customActivities: [newActivity, ...current.customActivities],
        workspace: {
          ...current.workspace,
          whereFilter: 'Anywhere',
          vibeFilter: 'All',
          timeFilter: 'All',
          selectedQuestId: newActivity.id,
        },
      },
      { awaitCloud: true },
    );
  };

  const handleSaveMemory = async (payload: {
    activityTitle: string;
    where: WhereLocation;
    vibe: VibeCategory;
    durationMinutes: number;
    mood: MoodId;
    note: string;
  }): Promise<SaveMemoryResult> => {
    if (!user) {
      throw new Error('No active user session.');
    }

    const current = snapshotRef.current;
    const completedAt = new Date().toISOString();
    const isCustomQuest = Boolean(pendingLog?.isCustomQuest);
    const coopFriends = pendingLog?.coopFriends ?? [];
    const isCoopSession = Boolean(pendingLog?.coopMeetupId || coopFriends.length > 0);
    const gymReward = pendingLog?.gymReward;

    const newMemory: MemoryEntry = {
      id: `mem-${Date.now()}`,
      ...payload,
      completedAt,
      isCustomQuest,
      ...(pendingLog?.coopMeetupId ? { coopMeetupId: pendingLog.coopMeetupId } : {}),
      ...(coopFriends.length > 0
        ? {
            coopFriendUids: coopFriends.map((f) => f.uid),
            coopFriendNames: coopFriends.map((f) => f.displayName),
          }
        : {}),
      ...(isCoopSession ? { coopBonusApplied: true } : {}),
      ...(gymReward
        ? {
            gymOsmId: gymReward.osmId,
            gymName: gymReward.gymName,
            gymCategory: gymReward.category,
            gymXpAwarded: gymReward.xpReward,
          }
        : {}),
    };

    const nextMemories = [newMemory, ...current.memories];
    const nextBucketList = pendingLog?.bucketItemId
      ? current.bucketList.map((b) =>
          b.id === pendingLog.bucketItemId ? { ...b, completed: true, completedAt } : b,
        )
      : current.bucketList;

    const existingStamps = current.landmarkStamps ?? [];
    const nextLandmarkStamps: LandmarkStamp[] = gymReward
      ? [
          {
            osmId: gymReward.osmId,
            gymName: gymReward.gymName,
            category: gymReward.category,
            xpAwarded: gymReward.xpReward,
            note: payload.note,
            stampedAt: completedAt,
          },
          ...existingStamps.filter((s) => s.osmId !== gymReward.osmId),
        ]
      : existingStamps;

    const currentStats = computeOfflineStats(current.memories);
    const xpEarnedInfo = calculateSessionXp(
      payload.durationMinutes,
      currentStats.currentStreak,
      isCoopSession,
    );
    const totalXpAwarded = gymReward
      ? Math.max(xpEarnedInfo.totalXp, gymReward.xpReward)
      : xpEarnedInfo.totalXp;
    const previousLevel = current.progression.level;
    const nextXp = current.progression.xp + totalXpAwarded;
    const nextRankInfo = getRankProgress(nextXp);

    const { unlockedBadges, newlyUnlockedIds } = evaluateUnlockedBadges({
      memories: nextMemories,
      bucketList: nextBucketList,
      customActivities: current.customActivities,
      existingUnlocked: current.progression.unlockedBadges,
      nowIso: completedAt,
    });

    const nextProgression: ProgressionState = {
      xp: nextXp,
      level: nextRankInfo.currentRank.level,
      unlockedBadges,
    };

    await persistSnapshot(
      {
        ...current,
        memories: nextMemories,
        bucketList: nextBucketList,
        landmarkStamps: nextLandmarkStamps,
        progression: nextProgression,
        workspace: {
          ...current.workspace,
          accumulatedSeconds: 0,
          isRunning: false,
          hasStarted: false,
          runStartMs: null,
          customSessionTitle: '',
        },
      },
      { awaitCloud: true },
    );

    // Only clear activeSession from Firestore & localStorage AFTER the new memory save succeeds
    if (!pendingLog?.coopMeetupId && !pendingLog?.bucketItemId) {
      syncActiveSessionWrite(null);
      setLaunchedGroupMeta(null);
      setLaunchedGymMeta(null);
    }

    if (gymReward && ownPublicProfile) {
      if (user.isDemo || !firebaseReady) {
        recordDemoGymCheckIn(ownPublicProfile, {
          osmId: gymReward.osmId,
          name: gymReward.gymName,
          category: gymReward.category,
        });
      } else {
        recordFirebaseGymCheckIn(ownPublicProfile, {
          osmId: gymReward.osmId,
          name: gymReward.gymName,
          category: gymReward.category,
        }).catch(() => {
          // Non-fatal if aggregate gym count sync fails
        });
      }
    }

    const newlyUnlockedBadges = FIELD_STAMPS.filter((b) => newlyUnlockedIds.includes(b.id));
    return {
      xpEarned: totalXpAwarded,
      previousLevel,
      newLevel: nextRankInfo.currentRank.level,
      newRankTitle: nextRankInfo.currentRank.title,
      newlyUnlockedBadges,
    };
  };

  const handleFinishCelebration = () => {
    setPendingLog(null);
    setScrapbookSubTab('journal');
    handleSwitchTab('scrapbook');
  };

  const handleDeleteMemory = async (id: string) => {
    if (!user) return;
    const current = snapshotRef.current;
    await persistSnapshot({
      ...current,
      memories: current.memories.filter((m) => m.id !== id),
    });
  };

  const handleAddBucketItem = async (title: string, category: BucketCategory) => {
    if (!user) return;
    const current = snapshotRef.current;
    const newItem: BucketItem = {
      id: `buck-${Date.now()}`,
      title,
      category,
      completed: false,
      createdAt: new Date().toISOString(),
    };
    await persistSnapshot({
      ...current,
      bucketList: [newItem, ...current.bucketList],
    });
  };

  const handleCheckOffBucketItem = (item: BucketItem) => {
    const meta = mapBucketCategoryToQuestMeta(item.category);
    setPendingLog({
      activityTitle: item.title,
      where: meta.where,
      vibe: meta.vibe,
      suggestedMinutes: 30,
      bucketItemId: item.id,
    });
  };

  const handleDeleteBucketItem = async (id: string) => {
    if (!user) return;
    const current = snapshotRef.current;
    await persistSnapshot({
      ...current,
      bucketList: current.bucketList.filter((b) => b.id !== id),
    });
  };

  const handleSearchFriends = async (query: string): Promise<PublicProfile[]> => {
    if (!user || !ownPublicProfile) return [];
    if (user.isDemo || !firebaseReady) {
      return searchDemoProfiles(ownPublicProfile, query);
    }
    try {
      return await searchFirebasePublicProfiles(query, user.uid);
    } catch (err) {
      throw new Error(formatFirestoreError(err));
    }
  };

  const handleSendFriendRequest = async (toUid: string): Promise<void> => {
    if (!user || !ownPublicProfile) return;
    if (user.isDemo || !firebaseReady) {
      const store = sendDemoFriendRequest(ownPublicProfile, toUid);
      applyDemoFriendsStore(store, user.uid);
      return;
    }
    try {
      await sendFirebaseFriendRequest(user.uid, toUid);
    } catch (err) {
      throw new Error(formatFirestoreError(err));
    }
  };

  const handleRespondFriendRequest = async (
    request: FriendRequest,
    accept: boolean,
  ): Promise<void> => {
    if (!user || !ownPublicProfile) return;
    if (user.isDemo || !firebaseReady) {
      const store = respondDemoFriendRequest(ownPublicProfile, request.id, accept);
      applyDemoFriendsStore(store, user.uid);
      return;
    }
    try {
      await respondFirebaseFriendRequest(request.id, user.uid, request.fromUid, accept);
    } catch (err) {
      setSyncError(formatFirestoreError(err));
    }
  };

  const handleCancelFriendRequest = async (requestId: string): Promise<void> => {
    if (!user || !ownPublicProfile) return;
    if (user.isDemo || !firebaseReady) {
      const store = cancelDemoFriendRequest(ownPublicProfile, requestId);
      applyDemoFriendsStore(store, user.uid);
      return;
    }
    try {
      await cancelFirebaseFriendRequest(requestId);
    } catch (err) {
      setSyncError(formatFirestoreError(err));
    }
  };

  const handleRemoveFriend = async (friendUid: string): Promise<void> => {
    if (!user || !ownPublicProfile) return;
    if (user.isDemo || !firebaseReady) {
      const store = removeDemoFriend(ownPublicProfile, friendUid);
      applyDemoFriendsStore(store, user.uid);
      return;
    }
    try {
      await removeFirebaseFriend(user.uid, friendUid);
    } catch (err) {
      setSyncError(formatFirestoreError(err));
    }
  };

  const handleFetchCommunityProfiles = useCallback(
    async (
      sort: LeaderboardSort,
      timeframe: LeaderboardTimeframe,
    ): Promise<PublicProfile[]> => {
      if (!user || !ownPublicProfile) return [];
      if (user.isDemo || !firebaseReady) {
        return fetchDemoCommunityProfiles(ownPublicProfile);
      }
      try {
        return await fetchFirebaseCommunityProfiles(sort, timeframe, ownPublicProfile);
      } catch (err) {
        throw new Error(formatFirestoreError(err));
      }
    },
    [user, ownPublicProfile, firebaseReady],
  );

  const handleCreateHubPoll = async (
    question: string,
    options: GroupPollOption[],
  ): Promise<void> => {
    if (!user || !ownPublicProfile) return;
    const friendUids = friendConnections.map((f) => f.friendUid);
    if (user.isDemo || !firebaseReady) {
      const store = createDemoGroupPoll(ownPublicProfile, friendUids, question, options);
      setHubPolls(store.polls);
      return;
    }
    try {
      await createFirebaseGroupPoll(ownPublicProfile, friendUids, question, options);
    } catch (err) {
      throw new Error(formatFirestoreError(err));
    }
  };

  const handleVoteHubPoll = async (pollId: string, optionId: string): Promise<void> => {
    if (!user || !ownPublicProfile) return;
    if (user.isDemo || !firebaseReady) {
      const store = voteDemoGroupPoll(ownPublicProfile, pollId, optionId);
      setHubPolls(store.polls);
      return;
    }
    try {
      await voteFirebaseGroupPoll(pollId, user.uid, optionId);
    } catch (err) {
      throw new Error(formatFirestoreError(err));
    }
  };

  const handleLockHubPollWinner = async (
    pollId: string,
    winnerOptionId: string,
  ): Promise<void> => {
    if (!user || !ownPublicProfile) return;
    if (user.isDemo || !firebaseReady) {
      const store = lockDemoGroupPoll(ownPublicProfile, pollId, winnerOptionId);
      setHubPolls(store.polls);
      return;
    }
    try {
      await lockFirebaseGroupPoll(pollId, winnerOptionId);
    } catch (err) {
      throw new Error(formatFirestoreError(err));
    }
  };

  const handleDeleteHubPoll = async (pollId: string): Promise<void> => {
    if (!user || !ownPublicProfile) return;
    if (user.isDemo || !firebaseReady) {
      const store = deleteDemoGroupPoll(ownPublicProfile, pollId);
      setHubPolls(store.polls);
      return;
    }
    try {
      await deleteFirebaseGroupPoll(pollId);
    } catch (err) {
      setSyncError(formatFirestoreError(err));
    }
  };

  const handleAddHubIdea = async (
    title: string,
    setting: HubSetting,
    durationMinutes = 30,
  ): Promise<void> => {
    if (!user || !ownPublicProfile) return;
    const friendUids = friendConnections.map((f) => f.friendUid);
    if (user.isDemo || !firebaseReady) {
      const store = createDemoGroupIdea(
        ownPublicProfile,
        friendUids,
        title,
        setting,
        durationMinutes,
      );
      setHubIdeas(store.ideas);
      return;
    }
    try {
      await createFirebaseGroupIdea(
        ownPublicProfile,
        friendUids,
        title,
        setting,
        durationMinutes,
      );
    } catch (err) {
      throw new Error(formatFirestoreError(err));
    }
  };

  const handleToggleHubIdeaLike = async (
    ideaId: string,
    currentlyLiked: boolean,
  ): Promise<void> => {
    if (!user || !ownPublicProfile) return;
    if (user.isDemo || !firebaseReady) {
      const store = toggleDemoGroupIdeaLike(ownPublicProfile, ideaId);
      setHubIdeas(store.ideas);
      return;
    }
    try {
      await toggleFirebaseGroupIdeaLike(ideaId, user.uid, currentlyLiked);
    } catch (err) {
      setSyncError(formatFirestoreError(err));
    }
  };

  const handleDeleteHubIdea = async (ideaId: string): Promise<void> => {
    if (!user || !ownPublicProfile) return;
    if (user.isDemo || !firebaseReady) {
      const store = deleteDemoGroupIdea(ownPublicProfile, ideaId);
      setHubIdeas(store.ideas);
      return;
    }
    try {
      await deleteFirebaseGroupIdea(ideaId);
    } catch (err) {
      setSyncError(formatFirestoreError(err));
    }
  };

  const handleLaunchGroupQuest = (payload: LaunchGroupQuestPayload) => {
    const snapped: TimerPresetMinutes =
      payload.durationMinutes <= 25
        ? 20
        : payload.durationMinutes <= 50
          ? 45
          : payload.durationMinutes <= 75
            ? 60
            : 120;

    setLaunchedGroupMeta({ where: payload.where, vibe: payload.vibe });
    setLaunchedGymMeta(null);
    syncActiveSessionWrite(null);
    setTabDirection(getTabDirection(snapshotRef.current.workspace.activeTab, 'timer'));
    persistWorkspacePatch({
      timerQuestId: null,
      customSessionTitle: payload.title,
      goalMinutes: snapped,
      accumulatedSeconds: 0,
      isRunning: false,
      hasStarted: false,
      runStartMs: null,
      activeTab: 'timer',
    });
  };

  const handleStartGymTimer = (gym: OutpostGym) => {
    const snapped: TimerPresetMinutes =
      gym.suggestedMinutes <= 25
        ? 20
        : gym.suggestedMinutes <= 50
          ? 45
          : gym.suggestedMinutes <= 75
            ? 60
            : 120;
    const { where, vibe } = mapGymCategoryToWhereAndVibe(gym.category);
    setLaunchedGroupMeta(null);
    setLaunchedGymMeta({
      osmId: gym.osmId,
      gymName: gym.name,
      category: gym.category,
      xpReward: gym.xpReward,
      where,
      vibe,
    });
    syncActiveSessionWrite(null);
    setTabDirection(getTabDirection(snapshotRef.current.workspace.activeTab, 'timer'));
    persistWorkspacePatch({
      timerQuestId: null,
      customSessionTitle: gym.questPrompt,
      goalMinutes: snapped,
      accumulatedSeconds: 0,
      isRunning: false,
      hasStarted: false,
      runStartMs: null,
      activeTab: 'timer',
    });
  };

  const handleCompleteInstantGymCheckIn = async (payload: {
    gym: OutpostGym;
    mood: MoodId;
    note: string;
    durationMinutes: number;
  }): Promise<void> => {
    if (!user) {
      throw new Error('No active user session.');
    }

    const current = snapshotRef.current;
    const completedAt = new Date().toISOString();
    const { where, vibe } = mapGymCategoryToWhereAndVibe(payload.gym.category);

    const newMemory: MemoryEntry = {
      id: `mem-${Date.now()}`,
      activityTitle: `${payload.gym.name}: ${payload.gym.questPrompt}`,
      where,
      vibe,
      durationMinutes: payload.durationMinutes,
      mood: payload.mood,
      note: payload.note,
      completedAt,
      gymOsmId: payload.gym.osmId,
      gymName: payload.gym.name,
      gymCategory: payload.gym.category,
      gymXpAwarded: payload.gym.xpReward,
    };

    const nextMemories = [newMemory, ...current.memories];
    const existingStamps = current.landmarkStamps ?? [];
    const nextLandmarkStamps: LandmarkStamp[] = [
      {
        osmId: payload.gym.osmId,
        gymName: payload.gym.name,
        category: payload.gym.category,
        xpAwarded: payload.gym.xpReward,
        note: payload.note,
        stampedAt: completedAt,
      },
      ...existingStamps.filter((s) => s.osmId !== payload.gym.osmId),
    ];

    const currentStats = computeOfflineStats(current.memories);
    const xpEarnedInfo = calculateSessionXp(
      payload.durationMinutes,
      currentStats.currentStreak,
      false,
    );
    const totalXpAwarded = Math.max(xpEarnedInfo.totalXp, payload.gym.xpReward);
    const nextXp = current.progression.xp + totalXpAwarded;
    const nextRankInfo = getRankProgress(nextXp);

    const { unlockedBadges } = evaluateUnlockedBadges({
      memories: nextMemories,
      bucketList: current.bucketList,
      customActivities: current.customActivities,
      existingUnlocked: current.progression.unlockedBadges,
      nowIso: completedAt,
    });

    await persistSnapshot(
      {
        ...current,
        memories: nextMemories,
        landmarkStamps: nextLandmarkStamps,
        progression: {
          xp: nextXp,
          level: nextRankInfo.currentRank.level,
          unlockedBadges,
        },
      },
      { awaitCloud: true },
    );
  };

  const handleOpenMeetupPlanner = (initialQuest: MeetupQuestInfo | null = null) => {
    setMeetupDraftQuest(initialQuest);
    setIsPlanMeetupOpen(true);
  };

  const handleStartTogetherFromRoulette = (quest: Activity) => {
    handleOpenMeetupPlanner({
      title: quest.title,
      where: quest.where,
      vibe: quest.vibe,
      durationMinutes: quest.durationMinutes,
      isCustom: quest.isCustom,
    });
  };

  const handleStartTogetherFromHub = (quest: MeetupQuestInfo) => {
    handleOpenMeetupPlanner(quest);
  };

  const handleCreateMeetup = async (payload: PlanMeetupSubmitPayload): Promise<void> => {
    if (!user || !ownPublicProfile) return;
    const acceptedFriendUids = friendConnections.map((f) => f.friendUid);
    if (user.isDemo || !firebaseReady) {
      const next = createDemoMeetup(ownPublicProfile, {
        ...payload,
        acceptedFriendUids,
      });
      setMeetups(next);
    } else {
      try {
        await createFirebaseMeetup(ownPublicProfile, {
          ...payload,
          acceptedFriendUids,
        });
      } catch (err) {
        throw new Error(formatFirestoreError(err));
      }
    }

    setSocialSubTab('meetups');
    if (snapshotRef.current.workspace.activeTab !== 'friends') {
      handleSwitchTab('friends');
    }
  };

  const handleRsvpMeetup = async (
    meetupId: string,
    rsvp: MeetupRsvpStatus,
  ): Promise<void> => {
    if (!user || !ownPublicProfile) return;
    if (user.isDemo || !firebaseReady) {
      setMeetups(rsvpDemoMeetup(ownPublicProfile, meetupId, rsvp));
      return;
    }
    try {
      await rsvpFirebaseMeetup(meetupId, user.uid, rsvp);
    } catch (err) {
      throw new Error(formatFirestoreError(err));
    }
  };

  const handleStartMeetupSession = async (meetupId: string): Promise<void> => {
    if (!user || !ownPublicProfile) return;
    if (user.isDemo || !firebaseReady) {
      setMeetups(startDemoMeetupSession(ownPublicProfile, meetupId));
      return;
    }
    try {
      await startFirebaseMeetupSession(meetupId, user.uid);
    } catch (err) {
      throw new Error(formatFirestoreError(err));
    }
  };

  const handleFinishMeetupSession = async (meetup: QuestMeetup): Promise<void> => {
    if (!user || !ownPublicProfile) return;
    const completedAtIso = new Date().toISOString();
    if (user.isDemo || !firebaseReady) {
      const next = completeDemoMeetupSession(ownPublicProfile, meetup.id);
      setMeetups(next);
      const updated = next.find((m) => m.id === meetup.id) ?? {
        ...meetup,
        status: 'completed' as const,
        completedAt: completedAtIso,
      };
      if (updated.rsvps[user.uid] === 'going' && !loggedMeetupIds.has(updated.id)) {
        openCoopLogModal(updated);
      }
      return;
    }

    try {
      await completeFirebaseMeetupSession(meetup.id);
      if (meetup.rsvps[user.uid] === 'going' && !loggedMeetupIds.has(meetup.id)) {
        openCoopLogModal({
          ...meetup,
          status: 'completed',
          completedAt: completedAtIso,
        });
      }
    } catch (err) {
      throw new Error(formatFirestoreError(err));
    }
  };

  const handleDeleteMeetup = async (meetupId: string): Promise<void> => {
    if (!user || !ownPublicProfile) return;
    if (user.isDemo || !firebaseReady) {
      setMeetups(deleteDemoMeetup(ownPublicProfile, meetupId));
      return;
    }
    try {
      await deleteFirebaseMeetup(meetupId);
    } catch (err) {
      throw new Error(formatFirestoreError(err));
    }
  };

  const handleCloseLogMomentModal = () => {
    if (pendingLog?.coopMeetupId) {
      const next = new Set(dismissedCoopLogIds);
      next.add(pendingLog.coopMeetupId);
      setDismissedCoopLogIds(next);
      saveDismissedCoopLogIds(next);
    }
    setPendingLog(null);
  };

  return (
    <MotionConfig reducedMotion="user">
      {!user ? (
        <AuthLanding
          firebaseReady={firebaseReady}
          onDemoLogin={handleEnterDemoMode}
          onGoogleLogin={handleGoogleLogin}
          onEmailLogin={handleEmailLogin}
        />
      ) : (
        <div className="min-h-screen bg-[#FAF8F5] text-[#1C1B18] flex flex-col">
          <Navigation
            activeTab={workspace.activeTab === 'bucket' ? 'scrapbook' : workspace.activeTab}
            onSelectTab={handleSwitchTab}
            user={user}
            onSignOut={handleSignOut}
            timerRunning={timerIsRunning}
            progression={progression}
            pendingFriendRequestsCount={incomingFriendRequests.length}
          />

          <main className="flex-1 w-full max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 sm:pt-10 pb-28 md:pb-14">
            {syncError && (
              <div
                role="alert"
                className="mb-6 p-4 rounded-xl bg-[#D96B43]/10 border border-[#D96B43]/30 text-sm text-[#1C1B18] flex items-center justify-between gap-4"
              >
                <span>{syncError}</span>
                <button
                  type="button"
                  onClick={() => setSyncError(null)}
                  className="text-xs font-semibold underline cursor-pointer"
                >
                  Dismiss
                </button>
              </div>
            )}

            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={workspace.activeTab === 'bucket' ? 'scrapbook' : workspace.activeTab}
                initial={{ opacity: 0, y: 10, x: tabDirection * 10 }}
                animate={{ opacity: 1, y: 0, x: 0 }}
                exit={{ opacity: 0, y: -6, x: tabDirection * -8 }}
                transition={{ duration: 0.22, ease: PIXEL_EASE }}
              >
                {workspace.activeTab === 'quest' && (
                  <QuestRoulette
                    activities={allActivities}
                    activeQuest={selectedQuest}
                    whereFilter={workspace.whereFilter}
                    vibeFilter={workspace.vibeFilter}
                    timeFilter={workspace.timeFilter}
                    onChangeWhere={handleChangeWhere}
                    onChangeVibe={handleChangeVibe}
                    onChangeTime={handleChangeTime}
                    onResetFilters={handleResetFilters}
                    onSelectQuest={handleSelectQuest}
                    onAcceptQuest={handleAcceptQuest}
                    onStartTogether={handleStartTogetherFromRoulette}
                    onOpenAddIdea={() => setIsAddIdeaOpen(true)}
                    memories={memories}
                  />
                )}

                {workspace.activeTab === 'explore' && ownPublicProfile && (
                  <ExploreView
                    ownProfile={ownPublicProfile}
                    isDemo={user.isDemo || !firebaseReady}
                    landmarkStamps={landmarkStamps}
                    onStartGymTimer={handleStartGymTimer}
                    onCompleteGymCheckIn={handleCompleteInstantGymCheckIn}
                  />
                )}

                {workspace.activeTab === 'timer' && (
                  <PresentTimer
                    quest={timerQuest}
                    activeSession={activeSession}
                    customSessionTitle={workspace.customSessionTitle}
                    onChangeCustomTitle={handleChangeCustomTitle}
                    goalMinutes={workspace.goalMinutes}
                    onSelectGoal={handleSelectGoal}
                    elapsedSeconds={elapsedSeconds}
                    isRunning={timerIsRunning}
                    hasStarted={timerHasStarted}
                    onStartOrResume={handleStartOrResumeTimer}
                    onPause={handlePauseTimer}
                    onReset={handleResetTimer}
                    onCompleteSession={handleCompleteSession}
                    onPickQuestFromRoulette={() => handleSwitchTab('quest')}
                  />
                )}

                {(workspace.activeTab === 'scrapbook' || workspace.activeTab === 'bucket') && (
                  <ScrapbookView
                    memories={memories}
                    stats={stats}
                    progression={progression}
                    landmarkStamps={landmarkStamps}
                    bucketList={bucketList}
                    activeSubTab={scrapbookSubTab}
                    onChangeSubTab={setScrapbookSubTab}
                    onDeleteMemory={handleDeleteMemory}
                    onGoToQuest={() => handleSwitchTab('quest')}
                    onGoToExplore={() => handleSwitchTab('explore')}
                    onAddBucketItem={handleAddBucketItem}
                    onCheckOffBucketItem={handleCheckOffBucketItem}
                    onDeleteBucketItem={handleDeleteBucketItem}
                  />
                )}

                {workspace.activeTab === 'friends' && ownPublicProfile && (
                  <FriendsView
                    ownProfile={ownPublicProfile}
                    isDemo={user.isDemo || !firebaseReady}
                    friends={friendsWithProfiles}
                    incomingRequests={incomingFriendRequests}
                    sentRequests={sentFriendRequests}
                    profilesMap={friendProfilesMap}
                    onSearchProfiles={handleSearchFriends}
                    onSendRequest={handleSendFriendRequest}
                    onRespondRequest={handleRespondFriendRequest}
                    onCancelRequest={handleCancelFriendRequest}
                    onRemoveFriend={handleRemoveFriend}
                    onFetchCommunityProfiles={handleFetchCommunityProfiles}
                    hubPolls={hubPolls}
                    hubIdeas={hubIdeas}
                    onCreatePoll={handleCreateHubPoll}
                    onVotePoll={handleVoteHubPoll}
                    onLockPollWinner={handleLockHubPollWinner}
                    onDeletePoll={handleDeleteHubPoll}
                    onAddHubIdea={handleAddHubIdea}
                    onToggleHubIdeaLike={handleToggleHubIdeaLike}
                    onDeleteHubIdea={handleDeleteHubIdea}
                    onLaunchGroupQuest={handleLaunchGroupQuest}
                    activeSubTab={socialSubTab}
                    onChangeSubTab={setSocialSubTab}
                    meetups={meetups}
                    loggedMeetupIds={loggedMeetupIds}
                    onOpenMeetupPlanner={handleOpenMeetupPlanner}
                    onRsvpMeetup={handleRsvpMeetup}
                    onStartMeetupSession={handleStartMeetupSession}
                    onFinishMeetupSession={handleFinishMeetupSession}
                    onLogPastMeetup={openCoopLogModal}
                    onDeleteMeetup={handleDeleteMeetup}
                    onStartTogether={handleStartTogetherFromHub}
                  />
                )}
              </motion.div>
            </AnimatePresence>
          </main>

          <AddIdeaModal
            isOpen={isAddIdeaOpen}
            onClose={() => setIsAddIdeaOpen(false)}
            onAdd={handleAddCustomIdea}
          />

          <PlanMeetupModal
            isOpen={isPlanMeetupOpen}
            initialQuest={meetupDraftQuest}
            activities={allActivities}
            friends={friendsWithProfiles}
            onClose={() => setIsPlanMeetupOpen(false)}
            onSubmit={handleCreateMeetup}
          />

          <LogMomentModal
            isOpen={pendingLog !== null}
            activityTitle={pendingLog?.activityTitle ?? ''}
            where={pendingLog?.where ?? 'At Home'}
            vibe={pendingLog?.vibe ?? 'Cozy Solo'}
            suggestedMinutes={pendingLog?.suggestedMinutes ?? 20}
            currentStreak={stats.currentStreak}
            coopFriends={pendingLog?.coopFriends}
            gymReward={pendingLog?.gymReward}
            runawayInfo={pendingLog?.runawayInfo}
            onClose={handleCloseLogMomentModal}
            onSave={handleSaveMemory}
            onFinishCelebration={handleFinishCelebration}
          />

          <AnimatePresence>
            {toastMessage && (
              <motion.div
                key="app-toast"
                role="status"
                data-testid="sync-toast"
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 12 }}
                transition={{ duration: 0.2, ease: PIXEL_EASE }}
                className="fixed bottom-20 md:bottom-6 right-4 sm:right-6 z-50 max-w-sm rounded-xl border border-[#D96B43]/35 bg-white px-4 py-3 shadow-[0_10px_28px_rgba(28,27,24,0.14)] flex items-center justify-between gap-3 text-xs text-[#1C1B18]"
              >
                <span>{toastMessage}</span>
                <button
                  type="button"
                  onClick={() => setToastMessage(null)}
                  className="font-semibold text-[#D96B43] hover:underline cursor-pointer shrink-0"
                >
                  Dismiss
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}
    </MotionConfig>
  );
}
