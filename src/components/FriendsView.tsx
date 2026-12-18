import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Check,
  Copy,
  Flame,
  Search,
  UserCheck,
  UserMinus,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import type {
  FriendRequest,
  FriendsSubTab,
  FriendWithProfile,
  GroupIdea,
  GroupPoll,
  GroupPollOption,
  HubSetting,
  LeaderboardSort,
  LeaderboardTimeframe,
  MeetupQuestInfo,
  MeetupRsvpStatus,
  PublicProfile,
  QuestMeetup,
} from '../types/offscreen';
import {
  getFriendshipRelation,
  getInitials,
  normalizeFriendCodeInput,
} from '../utils/friendsLogic';
import {
  getStaggerDelay,
  PIXEL_EASE,
  PIXEL_HOVER,
  PIXEL_SPRING,
  PIXEL_TAP,
} from '../utils/motion';
import { FriendProfileModal } from './FriendProfileModal';
import { HubView, type LaunchGroupQuestPayload } from './HubView';
import { LeaderboardView } from './LeaderboardView';
import { MeetupsView } from './MeetupsView';

interface FriendsViewProps {
  ownProfile: PublicProfile;
  isDemo: boolean;
  friends: FriendWithProfile[];
  incomingRequests: FriendRequest[];
  sentRequests: FriendRequest[];
  profilesMap: Record<string, PublicProfile>;
  onSearchProfiles: (query: string) => Promise<PublicProfile[]>;
  onSendRequest: (toUid: string) => Promise<void>;
  onRespondRequest: (request: FriendRequest, accept: boolean) => Promise<void>;
  onCancelRequest: (requestId: string) => Promise<void>;
  onRemoveFriend: (friendUid: string) => Promise<void>;
  onFetchCommunityProfiles: (
    sort: LeaderboardSort,
    timeframe: LeaderboardTimeframe,
  ) => Promise<PublicProfile[]>;
  hubPolls: GroupPoll[];
  hubIdeas: GroupIdea[];
  onCreatePoll: (question: string, options: GroupPollOption[]) => Promise<void>;
  onVotePoll: (pollId: string, optionId: string) => Promise<void>;
  onLockPollWinner: (pollId: string, winnerOptionId: string) => Promise<void>;
  onDeletePoll: (pollId: string) => Promise<void>;
  onAddHubIdea: (title: string, setting: HubSetting, durationMinutes?: number) => Promise<void>;
  onToggleHubIdeaLike: (ideaId: string, currentlyLiked: boolean) => Promise<void>;
  onDeleteHubIdea: (ideaId: string) => Promise<void>;
  onLaunchGroupQuest: (payload: LaunchGroupQuestPayload) => void;
  activeSubTab?: FriendsSubTab;
  onChangeSubTab?: (tab: FriendsSubTab) => void;
  meetups: QuestMeetup[];
  loggedMeetupIds: Set<string>;
  onOpenMeetupPlanner: (initialQuest?: MeetupQuestInfo | null) => void;
  onRsvpMeetup: (meetupId: string, rsvp: MeetupRsvpStatus) => Promise<void>;
  onStartMeetupSession: (meetupId: string) => Promise<void>;
  onFinishMeetupSession: (meetup: QuestMeetup) => Promise<void>;
  onLogPastMeetup: (meetup: QuestMeetup) => void;
  onDeleteMeetup: (meetupId: string) => Promise<void>;
  onStartTogether: (quest: MeetupQuestInfo) => void;
}

const SUB_TABS: { id: FriendsSubTab; label: string }[] = [
  { id: 'friends', label: 'Friends' },
  { id: 'leaderboard', label: 'Leaderboard' },
  { id: 'hub', label: 'Hub' },
  { id: 'meetups', label: 'Meetups' },
];

export const FriendsView: React.FC<FriendsViewProps> = ({
  ownProfile,
  isDemo,
  friends,
  incomingRequests,
  sentRequests,
  profilesMap,
  onSearchProfiles,
  onSendRequest,
  onRespondRequest,
  onCancelRequest,
  onRemoveFriend,
  onFetchCommunityProfiles,
  hubPolls,
  hubIdeas,
  onCreatePoll,
  onVotePoll,
  onLockPollWinner,
  onDeletePoll,
  onAddHubIdea,
  onToggleHubIdeaLike,
  onDeleteHubIdea,
  onLaunchGroupQuest,
  activeSubTab: controlledSubTab,
  onChangeSubTab,
  meetups,
  loggedMeetupIds,
  onOpenMeetupPlanner,
  onRsvpMeetup,
  onStartMeetupSession,
  onFinishMeetupSession,
  onLogPastMeetup,
  onDeleteMeetup,
  onStartTogether,
}) => {
  const [internalSubTab, setInternalSubTab] = useState<FriendsSubTab>('friends');
  const activeSubTab = controlledSubTab ?? internalSubTab;
  const setActiveSubTab = (tab: FriendsSubTab) => {
    setInternalSubTab(tab);
    onChangeSubTab?.(tab);
  };
  const [copiedCode, setCopiedCode] = useState(false);

  // Add Friend Search State
  const [searchQuery, setSearchQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [searchResults, setSearchResults] = useState<PublicProfile[]>([]);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [busyUid, setBusyUid] = useState<string | null>(null);
  const [confirmRemoveUid, setConfirmRemoveUid] = useState<string | null>(null);
  const [selectedFriendProfile, setSelectedFriendProfile] = useState<PublicProfile | null>(null);

  const friendUids = useMemo(
    () => new Set(friends.map((f) => f.connection.friendUid)),
    [friends],
  );

  const handleCopyCode = async () => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(ownProfile.friendCode);
      }
      setCopiedCode(true);
      window.setTimeout(() => setCopiedCode(false), 1800);
    } catch {
      setCopiedCode(true);
      window.setTimeout(() => setCopiedCode(false), 1800);
    }
  };

  const handleSearchSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = searchQuery.trim();
    if (clean.length < 2) {
      setSearchError('Enter a Friend Code (like UNP-9C4T) or at least 2 characters of a name.');
      return;
    }

    try {
      setSearching(true);
      setSearchError(null);
      const matches = await onSearchProfiles(clean);
      setSearchResults(matches);
      setHasSearched(true);
    } catch (err) {
      setSearchError(err instanceof Error ? err.message : 'Could not search profiles.');
    } finally {
      setSearching(false);
    }
  };

  const handleSend = async (targetUid: string) => {
    try {
      setBusyUid(targetUid);
      setSearchError(null);
      await onSendRequest(targetUid);
    } catch (err) {
      setSearchError(err instanceof Error ? err.message : 'Could not send friend request.');
    } finally {
      setBusyUid(null);
    }
  };

  const handleRespond = async (request: FriendRequest, accept: boolean) => {
    try {
      setBusyUid(request.id);
      await onRespondRequest(request, accept);
    } finally {
      setBusyUid(null);
    }
  };

  const handleCancel = async (requestId: string) => {
    try {
      setBusyUid(requestId);
      await onCancelRequest(requestId);
    } finally {
      setBusyUid(null);
    }
  };

  const handleRemove = async (friendUid: string) => {
    try {
      setBusyUid(friendUid);
      setConfirmRemoveUid(null);
      await onRemoveFriend(friendUid);
    } finally {
      setBusyUid(null);
    }
  };

  return (
    <section aria-labelledby="friends-heading" className="space-y-8">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-2 min-w-0">
          <h1
            id="friends-heading"
            className="font-editorial text-3xl sm:text-4xl font-semibold tracking-tight text-[#1C1B18]"
            style={{ textWrap: 'balance' }}
          >
            Social
          </h1>
          <p className="text-sm sm:text-base text-[#6E6A63] max-w-xl">
            Share your Friend Code to connect offline, celebrate Field Stamps, and keep each other accountable.
          </p>
        </div>

        {/* Clean Horizontal Sub-Tabs with Sliding Pixel Pill */}
        <div
          role="tablist"
          aria-label="Social sections"
          className="no-native-scrollbar scroll-smooth inline-flex max-w-full overflow-x-auto items-center gap-1 p-1 rounded-xl bg-white border border-[#E8E4DC] shadow-[0_1px_4px_rgba(28,27,24,0.04)] self-start lg:self-auto lg:shrink-0"
        >
          {SUB_TABS.map((tab) => {
            const active = activeSubTab === tab.id;
            return (
              <motion.button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveSubTab(tab.id)}
                whileTap={PIXEL_TAP}
                transition={PIXEL_SPRING}
                className={`relative min-h-[40px] px-2.5 sm:px-4 py-1.5 rounded-lg text-xs sm:text-sm font-medium whitespace-nowrap transition-colors duration-200 cursor-pointer shrink-0 ${
                  active ? 'text-[#FAF8F5]' : 'text-[#6E6A63] hover:text-[#1C1B18]'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="friends-subtab-pill"
                    transition={PIXEL_SPRING}
                    className="absolute inset-0 rounded-lg bg-[#1C1B18]"
                    aria-hidden="true"
                  />
                )}
                <span className="relative z-10">{tab.label}</span>
              </motion.button>
            );
          })}
        </div>
      </div>

      {activeSubTab === 'friends' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Column: Own Friend Code + Add Friend Search */}
          <div className="lg:col-span-5 space-y-6">
            {/* Your Friend Code Card */}
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.28, ease: PIXEL_EASE }}
              className="bg-white border border-[#E8E4DC] rounded-2xl p-5 sm:p-6 shadow-[0_2px_12px_rgba(28,27,24,0.04)] space-y-4"
            >
              <div className="space-y-1">
                <span className="block text-xs font-semibold text-[#6E6A63] tracking-wide">
                  Your Friend Code
                </span>
                <p className="text-xs text-[#6E6A63]">
                  {isDemo
                    ? 'Demo Mode uses sample friends stored privately in your browser.'
                    : 'Share this code so friends can add you without sharing your email.'}
                </p>
              </div>

              <div className="flex items-center justify-between gap-2.5 bg-[#FAF8F5] border border-[#E8E4DC] rounded-xl px-3.5 sm:px-4 py-3">
                <span
                  data-testid="own-friend-code"
                  className="font-editorial text-xl sm:text-2xl font-semibold tracking-wider text-[#1C1B18] tabular-nums whitespace-nowrap min-w-0 truncate"
                >
                  {ownProfile.friendCode}
                </span>

                <motion.button
                  type="button"
                  onClick={handleCopyCode}
                  whileHover={PIXEL_HOVER}
                  whileTap={PIXEL_TAP}
                  transition={PIXEL_SPRING}
                  className={`min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors duration-200 cursor-pointer ${
                    copiedCode
                      ? 'bg-[#2D4F3E] text-white'
                      : 'bg-white hover:bg-[#EFEAE0] border border-[#E8E4DC] text-[#1C1B18]'
                  }`}
                >
                  {copiedCode ? (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5 text-[#D96B43]" />
                      <span>Copy Code</span>
                    </>
                  )}
                </motion.button>
              </div>
            </motion.div>

            {/* Add Friend Card */}
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.28, delay: 0.04, ease: PIXEL_EASE }}
              className="bg-white border border-[#E8E4DC] rounded-2xl p-5 sm:p-6 shadow-[0_2px_12px_rgba(28,27,24,0.04)] space-y-4"
            >
              <div className="space-y-1">
                <h2 className="font-editorial text-xl font-semibold text-[#1C1B18]">
                  Add Friend
                </h2>
                <p className="text-xs text-[#6E6A63]">
                  Search by exact Friend Code (e.g. UNP-9C4T) or display name.
                </p>
              </div>

              <form onSubmit={handleSearchSubmit} className="flex flex-col sm:flex-row gap-2.5">
                <div className="relative flex-1">
                  <Search
                    className="w-4 h-4 text-[#6E6A63] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => {
                      setSearchQuery(e.target.value);
                      if (searchError) setSearchError(null);
                    }}
                    placeholder="Friend Code or name..."
                    aria-label="Search friends by Friend Code or display name"
                    className="w-full min-h-[48px] pl-10 pr-3.5 py-2.5 rounded-xl border border-[#E8E4DC] bg-[#FAF8F5] text-sm text-[#1C1B18] focus:outline-none focus:border-[#D96B43]"
                  />
                </div>
                <motion.button
                  type="submit"
                  disabled={searching}
                  whileHover={searching ? undefined : PIXEL_HOVER}
                  whileTap={searching ? undefined : PIXEL_TAP}
                  transition={PIXEL_SPRING}
                  className="min-h-[48px] px-5 py-2.5 rounded-xl bg-[#D96B43] hover:bg-[#c55d37] text-white text-sm font-semibold whitespace-nowrap cursor-pointer disabled:opacity-60 transition-colors"
                >
                  {searching ? 'Searching...' : 'Search'}
                </motion.button>
              </form>

              {searchError && (
                <p role="alert" className="text-xs font-medium text-[#D96B43]">
                  {searchError}
                </p>
              )}

              {hasSearched && (
                <div className="pt-3 border-t border-[#E8E4DC] space-y-2.5">
                  {searchResults.length === 0 ? (
                    <p className="text-xs text-[#6E6A63] py-2">
                      {normalizeFriendCodeInput(searchQuery) === ownProfile.friendCode
                        ? 'That is your own Friend Code. Share it with a friend so they can add you.'
                        : `No people found matching “${searchQuery.trim()}”.`}
                    </p>
                  ) : (
                    searchResults.map((result) => {
                      const relation = getFriendshipRelation(
                        result.uid,
                        ownProfile.uid,
                        friendUids,
                        incomingRequests,
                        sentRequests,
                      );
                      const incomingMatch = incomingRequests.find(
                        (r) => r.fromUid === result.uid,
                      );

                      return (
                        <div
                          key={result.uid}
                          className="bg-[#FAF8F5] border border-[#E8E4DC] rounded-xl p-3 flex items-center justify-between gap-3"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            {result.photoURL ? (
                              <img
                                src={result.photoURL}
                                alt={result.displayName}
                                referrerPolicy="no-referrer"
                                className="w-10 h-10 rounded-full object-cover border border-[#E8E4DC] shrink-0"
                              />
                            ) : (
                              <div className="w-10 h-10 rounded-full bg-[#2D4F3E]/12 border border-[#2D4F3E]/25 flex items-center justify-center text-[#2D4F3E] text-xs font-semibold shrink-0">
                                {getInitials(result.displayName)}
                              </div>
                            )}
                            <div className="min-w-0">
                              <p className="text-sm font-semibold text-[#1C1B18] truncate">
                                {result.displayName}
                              </p>
                              <p className="text-xs text-[#6E6A63] truncate tabular-nums">
                                {result.friendCode} · Lvl {result.level} {result.rankTitle}
                              </p>
                            </div>
                          </div>

                          {relation === 'none' && (
                            <motion.button
                              type="button"
                              disabled={busyUid === result.uid}
                              onClick={() => handleSend(result.uid)}
                              whileTap={PIXEL_TAP}
                              transition={PIXEL_SPRING}
                              className="min-h-[40px] px-3 py-1.5 rounded-xl bg-[#D96B43] hover:bg-[#c55d37] text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer shrink-0 disabled:opacity-60"
                            >
                              <UserPlus className="w-3.5 h-3.5" />
                              <span>Add</span>
                            </motion.button>
                          )}

                          {relation === 'sent_pending' && (
                            <span className="text-xs font-medium text-[#6E6A63] whitespace-nowrap shrink-0">
                              Request Sent
                            </span>
                          )}

                          {relation === 'incoming_pending' && incomingMatch && (
                            <motion.button
                              type="button"
                              disabled={busyUid === incomingMatch.id}
                              onClick={() => handleRespond(incomingMatch, true)}
                              whileTap={PIXEL_TAP}
                              transition={PIXEL_SPRING}
                              className="min-h-[40px] px-3 py-1.5 rounded-xl bg-[#2D4F3E] hover:bg-[#233f31] text-white text-xs font-semibold whitespace-nowrap cursor-pointer shrink-0"
                            >
                              Accept
                            </motion.button>
                          )}

                          {relation === 'friend' && (
                            <span className="text-xs font-semibold text-[#2D4F3E] inline-flex items-center gap-1 whitespace-nowrap shrink-0">
                              <UserCheck className="w-3.5 h-3.5" />
                              <span>Friends</span>
                            </span>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              )}
            </motion.div>
          </div>

          {/* Right Column: Incoming Requests, Friends List, Sent Requests */}
          <div className="lg:col-span-7 space-y-6">
            {/* Incoming Requests */}
            <AnimatePresence initial={false}>
              {incomingRequests.length > 0 && (
                <motion.div
                  key="incoming-requests-panel"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.24, ease: PIXEL_EASE }}
                  data-testid="incoming-requests-section"
                  className="bg-white border border-[#D96B43]/35 rounded-2xl p-5 sm:p-6 shadow-[0_2px_12px_rgba(28,27,24,0.04)] space-y-4"
                >
                  <div className="flex items-baseline justify-between gap-3">
                    <h2 className="font-editorial text-xl font-semibold text-[#1C1B18]">
                      Incoming Requests
                    </h2>
                    <span className="text-xs font-semibold text-[#D96B43] tabular-nums">
                      {incomingRequests.length} waiting
                    </span>
                  </div>

                  <div className="divide-y divide-[#E8E4DC]">
                    {incomingRequests.map((req) => {
                      const sender = profilesMap[req.fromUid];
                      const displayName = sender?.displayName ?? 'Unplugged Member';
                      return (
                        <div
                          key={req.id}
                          className="py-3.5 first:pt-1 last:pb-1 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            {sender?.photoURL ? (
                              <img
                                src={sender.photoURL}
                                alt={displayName}
                                referrerPolicy="no-referrer"
                                className="w-11 h-11 rounded-full object-cover border border-[#E8E4DC] shrink-0"
                              />
                            ) : (
                              <div className="w-11 h-11 rounded-full bg-[#D96B43]/12 border border-[#D96B43]/30 flex items-center justify-center text-[#D96B43] text-sm font-semibold shrink-0">
                                {getInitials(displayName)}
                              </div>
                            )}
                            <div className="min-w-0">
                              <p className="text-sm font-semibold text-[#1C1B18] truncate">
                                {displayName}
                              </p>
                              <p className="text-xs text-[#6E6A63] truncate tabular-nums">
                                {sender
                                  ? `${sender.friendCode} · Level ${sender.level} ${sender.rankTitle}`
                                  : 'Friend request'}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <motion.button
                              type="button"
                              disabled={busyUid === req.id}
                              onClick={() => handleRespond(req, true)}
                              whileHover={PIXEL_HOVER}
                              whileTap={PIXEL_TAP}
                              transition={PIXEL_SPRING}
                              className="min-h-[44px] px-4 py-2 rounded-xl bg-[#2D4F3E] hover:bg-[#233f31] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                            >
                              <Check className="w-3.5 h-3.5" />
                              <span>Accept</span>
                            </motion.button>
                            <motion.button
                              type="button"
                              disabled={busyUid === req.id}
                              onClick={() => handleRespond(req, false)}
                              whileHover={PIXEL_HOVER}
                              whileTap={PIXEL_TAP}
                              transition={PIXEL_SPRING}
                              className="min-h-[44px] px-3.5 py-2 rounded-xl border border-[#E8E4DC] bg-[#FAF8F5] hover:bg-[#EFEAE0] text-[#6E6A63] hover:text-[#1C1B18] text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                            >
                              <X className="w-3.5 h-3.5" />
                              <span>Decline</span>
                            </motion.button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Your Friends List */}
            <div className="bg-white border border-[#E8E4DC] rounded-2xl p-5 sm:p-6 shadow-[0_2px_12px_rgba(28,27,24,0.04)] space-y-4">
              <div className="flex items-baseline justify-between gap-3">
                <h2 className="font-editorial text-2xl font-semibold text-[#1C1B18]">
                  Your Friends
                </h2>
                <span className="text-xs font-medium text-[#6E6A63] tabular-nums">
                  {friends.length} {friends.length === 1 ? 'friend' : 'friends'}
                </span>
              </div>

              {friends.length === 0 ? (
                <div className="py-10 text-center space-y-2 border-t border-[#E8E4DC]">
                  <Users className="w-6 h-6 text-[#6E6A63]/70 mx-auto" aria-hidden="true" />
                  <p className="font-editorial text-lg text-[#1C1B18]">
                    Your friends list is ready.
                  </p>
                  <p className="text-sm text-[#6E6A63] max-w-md mx-auto">
                    Share your Friend Code on the left or search by Friend Code to connect.
                  </p>
                </div>
              ) : (
                <div data-testid="friends-list" className="divide-y divide-[#E8E4DC]">
                  <AnimatePresence initial={false}>
                    {friends.map(({ connection, profile }, idx) => {
                      const isConfirming = confirmRemoveUid === connection.friendUid;
                      return (
                        <motion.div
                          key={connection.friendUid}
                          layout
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, x: 16, height: 0, overflow: 'hidden' }}
                          transition={{
                            duration: 0.25,
                            delay: getStaggerDelay(idx, 0.03, 0.3),
                            ease: PIXEL_EASE,
                          }}
                          className="py-3.5 first:pt-1 last:pb-1 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                        >
                          <motion.button
                            type="button"
                            onClick={() => setSelectedFriendProfile(profile)}
                            whileHover={{ x: 2 }}
                            whileTap={{ scale: 0.99 }}
                            transition={PIXEL_SPRING}
                            className="flex items-center gap-3.5 min-w-0 flex-1 text-left cursor-pointer group rounded-xl py-1"
                          >
                            {profile.photoURL ? (
                              <img
                                src={profile.photoURL}
                                alt={profile.displayName}
                                referrerPolicy="no-referrer"
                                className="w-12 h-12 rounded-full object-cover border border-[#E8E4DC] shrink-0"
                              />
                            ) : (
                              <div className="w-12 h-12 rounded-full bg-[#2D4F3E]/12 border border-[#2D4F3E]/25 flex items-center justify-center text-[#2D4F3E] font-editorial text-base font-semibold shrink-0">
                                {getInitials(profile.displayName)}
                              </div>
                            )}

                            <div className="min-w-0 space-y-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="text-base font-semibold text-[#1C1B18] group-hover:text-[#D96B43] transition-colors truncate">
                                  {profile.displayName}
                                </span>
                                <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#D96B43] bg-[#FAF8F5] border border-[#E8E4DC] rounded-lg px-2 py-0.5 tabular-nums whitespace-nowrap">
                                  <Flame className="w-3 h-3" />
                                  {profile.currentStreak}d streak
                                </span>
                              </div>
                              <p className="text-xs text-[#6E6A63] truncate tabular-nums">
                                Level {profile.level} · {profile.rankTitle} · {profile.totalHours.toFixed(1)}h unplugged
                              </p>
                            </div>
                          </motion.button>

                          <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                            {isConfirming ? (
                              <>
                                <motion.button
                                  type="button"
                                  disabled={busyUid === connection.friendUid}
                                  onClick={() => handleRemove(connection.friendUid)}
                                  whileTap={PIXEL_TAP}
                                  transition={PIXEL_SPRING}
                                  className="min-h-[40px] px-3 py-1.5 rounded-xl bg-[#D96B43] text-white text-xs font-semibold cursor-pointer"
                                >
                                  Confirm
                                </motion.button>
                                <motion.button
                                  type="button"
                                  onClick={() => setConfirmRemoveUid(null)}
                                  whileTap={PIXEL_TAP}
                                  transition={PIXEL_SPRING}
                                  className="min-h-[40px] px-3 py-1.5 rounded-xl border border-[#E8E4DC] bg-[#FAF8F5] text-xs font-medium text-[#6E6A63] cursor-pointer"
                                >
                                  Keep
                                </motion.button>
                              </>
                            ) : (
                              <motion.button
                                type="button"
                                onClick={() => setConfirmRemoveUid(connection.friendUid)}
                                aria-label={`Remove ${profile.displayName} from friends`}
                                whileTap={PIXEL_TAP}
                                transition={PIXEL_SPRING}
                                className="min-h-[44px] px-3 py-2 rounded-xl border border-[#E8E4DC] bg-[#FAF8F5] hover:bg-[#EFEAE0] text-xs font-medium text-[#6E6A63] hover:text-[#1C1B18] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                              >
                                <UserMinus className="w-3.5 h-3.5" />
                                <span>Remove</span>
                              </motion.button>
                            )}
                          </div>
                        </motion.div>
                      );
                    })}
                  </AnimatePresence>
                </div>
              )}
            </div>

            {/* Sent Requests */}
            <AnimatePresence initial={false}>
              {sentRequests.length > 0 && (
                <motion.div
                  key="sent-requests-panel"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.24, ease: PIXEL_EASE }}
                  data-testid="sent-requests-section"
                  className="bg-white border border-[#E8E4DC] rounded-2xl p-5 sm:p-6 shadow-[0_2px_12px_rgba(28,27,24,0.04)] space-y-4"
                >
                  <div className="flex items-baseline justify-between gap-3">
                    <h2 className="font-editorial text-xl font-semibold text-[#1C1B18]">
                      Sent Requests
                    </h2>
                    <span className="text-xs font-medium text-[#6E6A63] tabular-nums">
                      {sentRequests.length} pending
                    </span>
                  </div>

                  <div className="divide-y divide-[#E8E4DC]">
                    {sentRequests.map((req) => {
                      const recipient = profilesMap[req.toUid];
                      const displayName = recipient?.displayName ?? 'Unplugged Member';
                      return (
                        <div
                          key={req.id}
                          className="py-3 first:pt-1 last:pb-1 flex items-center justify-between gap-3"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="w-10 h-10 rounded-full bg-[#FAF8F5] border border-[#E8E4DC] flex items-center justify-center text-[#6E6A63] text-xs font-semibold shrink-0">
                              {getInitials(displayName)}
                            </div>
                            <div className="min-w-0">
                              <p className="text-sm font-semibold text-[#1C1B18] truncate">
                                {displayName}
                              </p>
                              <p className="text-xs text-[#6E6A63] truncate tabular-nums">
                                {recipient ? `${recipient.friendCode} · Pending` : 'Pending response'}
                              </p>
                            </div>
                          </div>

                          <motion.button
                            type="button"
                            disabled={busyUid === req.id}
                            onClick={() => handleCancel(req.id)}
                            whileTap={PIXEL_TAP}
                            transition={PIXEL_SPRING}
                            className="min-h-[40px] px-3 py-1.5 rounded-xl border border-[#E8E4DC] bg-[#FAF8F5] hover:bg-[#EFEAE0] text-xs font-medium text-[#6E6A63] hover:text-[#1C1B18] cursor-pointer shrink-0 disabled:opacity-60"
                          >
                            Cancel
                          </motion.button>
                        </div>
                      );
                    })}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      )}

      {activeSubTab === 'leaderboard' && (
        <LeaderboardView
          ownProfile={ownProfile}
          isDemo={isDemo}
          friends={friends}
          onFetchCommunityProfiles={onFetchCommunityProfiles}
          onSelectProfile={setSelectedFriendProfile}
        />
      )}

      {activeSubTab === 'hub' && (
        <HubView
          ownProfile={ownProfile}
          isDemo={isDemo}
          friends={friends}
          polls={hubPolls}
          ideas={hubIdeas}
          onCreatePoll={onCreatePoll}
          onVotePoll={onVotePoll}
          onLockPollWinner={onLockPollWinner}
          onDeletePoll={onDeletePoll}
          onAddIdea={onAddHubIdea}
          onToggleIdeaLike={onToggleHubIdeaLike}
          onDeleteIdea={onDeleteHubIdea}
          onLaunchQuestSession={onLaunchGroupQuest}
          onStartTogether={onStartTogether}
        />
      )}

      {activeSubTab === 'meetups' && (
        <MeetupsView
          ownProfile={ownProfile}
          isDemo={isDemo}
          friends={friends}
          meetups={meetups}
          loggedMeetupIds={loggedMeetupIds}
          onOpenPlanner={() => onOpenMeetupPlanner(null)}
          onRsvpMeetup={onRsvpMeetup}
          onStartMeetupSession={onStartMeetupSession}
          onFinishMeetupSession={onFinishMeetupSession}
          onLogPastMeetup={onLogPastMeetup}
          onDeleteMeetup={onDeleteMeetup}
        />
      )}

      <FriendProfileModal
        profile={selectedFriendProfile}
        onClose={() => setSelectedFriendProfile(null)}
      />
    </section>
  );
};
