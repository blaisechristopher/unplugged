import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import { AddIdeaModal } from './components/AddIdeaModal';
import { AuthLanding } from './components/AuthLanding';
import { BucketListView } from './components/BucketListView';
import { FriendsView } from './components/FriendsView';
import { type LaunchGroupQuestPayload } from './components/HubView';
import { LogMomentModal, type SaveMemoryResult } from './components/LogMomentModal';
import { Navigation } from './components/Navigation';
import { PresentTimer, type TimerPresetMinutes } from './components/PresentTimer';
import { QuestRoulette } from './components/QuestRoulette';
import { ScrapbookView } from './components/ScrapbookView';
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
import type {
  Activity,
  AppTab,
  BucketCategory,
  BucketItem,
  FriendConnection,
  FriendRequest,
  FriendWithProfile,
  GroupIdea,
  GroupPoll,
  GroupPollOption,
  HubSetting,
  LeaderboardSort,
  LeaderboardTimeframe,
  MemoryEntry,
  MoodId,
  PersistedUserSnapshot,
  PersistedWorkspaceState,
  ProgressionState,
  PublicProfile,
  TimeFilter,
  UserProfile,
  VibeCategory,
  VibeFilter,
  WhereFilter,
  WhereLocation,
} from './types/offscreen';
import {
  buildPublicProfilePayload,
  deriveFriendCode,
  getIsoWeekKey,
} from './utils/friendsLogic';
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

  // Modals
  const [isAddIdeaOpen, setIsAddIdeaOpen] = useState(false);
  const [pendingLog, setPendingLog] = useState<PendingLogContext | null>(null);

  // Synchronous snapshot ref prevents stale closures and ensures every action persists immediately
  const snapshotRef = useRef<PersistedUserSnapshot>(createEmptySnapshot());
  const userRef = useRef<UserProfile | null>(user);
  userRef.current = user;

  const cloudDebounceRef = useRef<number | null>(null);
  const pendingCloudSnapshotRef = useRef<PersistedUserSnapshot | null>(null);

  const applySnapshotToState = useCallback((snap: PersistedUserSnapshot) => {
    snapshotRef.current = snap;
    setCustomActivities(snap.customActivities);
    setMemories(snap.memories);
    setBucketList(snap.bucketList);
    setProgression(snap.progression);
    setWorkspace(snap.workspace);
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

  // Timer interval while running
  useEffect(() => {
    if (!workspace.isRunning) return;
    setTickNowMs(Date.now());
    const id = window.setInterval(() => {
      setTickNowMs(Date.now());
    }, 500);
    return () => window.clearInterval(id);
  }, [workspace.isRunning]);

  const elapsedSeconds = useMemo(
    () => computeElapsedFromWorkspace(workspace, tickNowMs),
    [workspace, tickNowMs],
  );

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

  // Keep publicProfiles/{uid} (or Demo profile) synced whenever user signs in or logs memories
  useEffect(() => {
    if (!user || !ownPublicProfile) return;

    if (user.isDemo || !firebaseReady) {
      const store = syncDemoOwnProfile(ownPublicProfile);
      applyDemoFriendsStore(store, user.uid);
      return;
    }

    syncFirebasePublicProfile(ownPublicProfile).catch(() => {
      // Surface critical errors only on direct user actions or listener failures
    });
  }, [user, ownPublicProfile, firebaseReady, applyDemoFriendsStore]);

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
    const currentTab = snapshotRef.current.workspace.activeTab;
    if (nextTab === currentTab) return;
    setTabDirection(getTabDirection(currentTab, nextTab));
    persistWorkspacePatch({ activeTab: nextTab });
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
    persistWorkspacePatch({ goalMinutes: minutes });
  };

  const handleStartOrResumeTimer = () => {
    const now = Date.now();
    setTickNowMs(now);
    persistWorkspacePatch({
      runStartMs: now,
      isRunning: true,
      hasStarted: true,
    });
  };

  const handlePauseTimer = () => {
    const ws = snapshotRef.current.workspace;
    const total = computeElapsedFromWorkspace(ws, Date.now());
    persistWorkspacePatch({
      accumulatedSeconds: total,
      isRunning: false,
      runStartMs: null,
    });
  };

  const handleResetTimer = () => {
    persistWorkspacePatch({
      accumulatedSeconds: 0,
      isRunning: false,
      hasStarted: false,
      runStartMs: null,
    });
  };

  const handleCompleteSession = () => {
    const current = snapshotRef.current;
    const ws = current.workspace;
    const finalSeconds = computeElapsedFromWorkspace(ws, Date.now());

    if (ws.isRunning) {
      persistWorkspacePatch({
        accumulatedSeconds: finalSeconds,
        isRunning: false,
        runStartMs: null,
      });
    }

    const activeTimerQuest = ws.timerQuestId
      ? allActivities.find((a) => a.id === ws.timerQuestId) ?? null
      : null;

    const activeTitle =
      activeTimerQuest?.title ||
      ws.customSessionTitle.trim() ||
      'Unplugged offline session';

    const elapsedMinutes = Math.round(finalSeconds / 60);
    const suggested =
      elapsedMinutes >= 5
        ? elapsedMinutes
        : ws.goalMinutes ?? activeTimerQuest?.durationMinutes ?? 20;

    setPendingLog({
      activityTitle: activeTitle,
      where: activeTimerQuest?.where ?? launchedGroupMeta?.where ?? 'With Friends',
      vibe: activeTimerQuest?.vibe ?? launchedGroupMeta?.vibe ?? 'Social',
      suggestedMinutes: suggested,
      isCustomQuest: Boolean(activeTimerQuest?.isCustom),
    });
    setLaunchedGroupMeta(null);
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

    const newMemory: MemoryEntry = {
      id: `mem-${Date.now()}`,
      ...payload,
      completedAt,
      isCustomQuest,
    };

    const nextMemories = [newMemory, ...current.memories];
    const nextBucketList = pendingLog?.bucketItemId
      ? current.bucketList.map((b) =>
          b.id === pendingLog.bucketItemId ? { ...b, completed: true, completedAt } : b,
        )
      : current.bucketList;

    const currentStats = computeOfflineStats(current.memories);
    const xpEarnedInfo = calculateSessionXp(payload.durationMinutes, currentStats.currentStreak);
    const previousLevel = current.progression.level;
    const nextXp = current.progression.xp + xpEarnedInfo.totalXp;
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

    const newlyUnlockedBadges = FIELD_STAMPS.filter((b) => newlyUnlockedIds.includes(b.id));
    return {
      xpEarned: xpEarnedInfo.totalXp,
      previousLevel,
      newLevel: nextRankInfo.currentRank.level,
      newRankTitle: nextRankInfo.currentRank.title,
      newlyUnlockedBadges,
    };
  };

  const handleFinishCelebration = () => {
    setPendingLog(null);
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
            activeTab={workspace.activeTab}
            onSelectTab={handleSwitchTab}
            user={user}
            onSignOut={handleSignOut}
            timerRunning={workspace.isRunning}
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
                key={workspace.activeTab}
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
                    onOpenAddIdea={() => setIsAddIdeaOpen(true)}
                  />
                )}

                {workspace.activeTab === 'timer' && (
                  <PresentTimer
                    quest={timerQuest}
                    customSessionTitle={workspace.customSessionTitle}
                    onChangeCustomTitle={handleChangeCustomTitle}
                    goalMinutes={workspace.goalMinutes}
                    onSelectGoal={handleSelectGoal}
                    elapsedSeconds={elapsedSeconds}
                    isRunning={workspace.isRunning}
                    hasStarted={workspace.hasStarted}
                    onStartOrResume={handleStartOrResumeTimer}
                    onPause={handlePauseTimer}
                    onReset={handleResetTimer}
                    onCompleteSession={handleCompleteSession}
                    onPickQuestFromRoulette={() => handleSwitchTab('quest')}
                  />
                )}

                {workspace.activeTab === 'scrapbook' && (
                  <ScrapbookView
                    memories={memories}
                    stats={stats}
                    progression={progression}
                    onDeleteMemory={handleDeleteMemory}
                    onGoToQuest={() => handleSwitchTab('quest')}
                  />
                )}

                {workspace.activeTab === 'bucket' && (
                  <BucketListView
                    items={bucketList}
                    onAddItem={handleAddBucketItem}
                    onCheckOffToMemory={handleCheckOffBucketItem}
                    onDeleteItem={handleDeleteBucketItem}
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

          <LogMomentModal
            isOpen={pendingLog !== null}
            activityTitle={pendingLog?.activityTitle ?? ''}
            where={pendingLog?.where ?? 'At Home'}
            vibe={pendingLog?.vibe ?? 'Cozy Solo'}
            suggestedMinutes={pendingLog?.suggestedMinutes ?? 20}
            currentStreak={stats.currentStreak}
            onClose={() => setPendingLog(null)}
            onSave={handleSaveMemory}
            onFinishCelebration={handleFinishCelebration}
          />
        </div>
      )}
    </MotionConfig>
  );
}
