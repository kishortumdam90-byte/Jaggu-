import React, { useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  Award,
  Brain,
  Check,
  CheckCircle2,
  Clock,
  Cloud,
  CloudDownload,
  CloudUpload,
  Compass,
  Copy,
  Dog,
  Home,
  Loader2,
  LogIn,
  LogOut,
  MessageCircle,
  Mic,
  MicOff,
  Moon,
  Palette,
  PhoneOff,
  Radio,
  Search,
  Send,
  Shield,
  Shirt,
  Sparkles,
  Trash2,
  Trophy,
  UserCheck,
  UserPlus,
  Users,
  Volume2,
  X,
} from 'lucide-react';
import {
  CITY_NPCS,
  DEFAULT_AVATAR_CONFIG,
  DEFAULT_HOME_CUSTOM,
  WORLD_LOCATIONS,
  WORLD_PETS,
} from '../data/catalog';
import { safeFetchJson } from '../services/apiBase';
import type { MultiplayerStatus } from '../services/multiplayerClient';
import type { PublicPlayerTagDoc } from '../services/socialService';
import type {
  ActivityId,
  AvatarAccessory,
  AvatarCustomization,
  AvatarHairStyle,
  AvatarShirtStyle,
  CharacterId,
  DreamSequence,
  FriendRecord,
  HomeCustomConfig,
  MultiplayerRole,
  MultiplayerRoomState,
  NpcProfile,
  PersistedWorldState,
  PlayerProfile,
  PrivateChatMessage,
  SquadGroup,
  SquadGroupMessage,
  SurpriseEvent,
  ZoneId,
} from '../types/world';

export type V4DrawerType = 'multiplayer' | 'home_designer' | 'ai_studio' | 'missions';
export type MultiplayerTab = 'room' | 'avatar' | 'friends' | 'chats';

interface PublicRoomSummary {
  roomCode: string;
  memberCount: number;
  activeZone: string;
  activeActivity: string;
}

interface V4StudioDrawersProps {
  active: V4DrawerType | null;
  onClose: () => void;
  worldState: PersistedWorldState;
  mpTab?: MultiplayerTab;
  onChangeMpTab?: (tab: MultiplayerTab) => void;
  // Auth & Cloud Save
  authUser: User | null;
  authReady: boolean;
  cloudStatus: string | null;
  onSignInGoogle: () => void;
  onSignOut: () => void;
  onCloudSaveNow: () => void;
  onCloudRestore: () => void;
  onCloudDelete: () => void;
  // Multiplayer + Live WebRTC Voice
  mpStatus: MultiplayerStatus;
  mpRoom: MultiplayerRoomState | null;
  mpRole: MultiplayerRole;
  onChangeMpRole: (role: MultiplayerRole) => void;
  onCreateRoom: (isPrivate: boolean) => void;
  onJoinRoom: (code: string) => void;
  onLeaveRoom: () => void;
  onSendRoomChat: (text: string) => void;
  rtcActive?: boolean;
  rtcMuted?: boolean;
  rtcLocalSpeaking?: boolean;
  onStartRtcVoice?: () => void;
  onToggleRtcMute?: () => void;
  onStopRtcVoice?: () => void;
  // Personal ID & 3D Player Avatar
  onUpdatePlayerProfile?: (patch: Partial<PlayerProfile>) => void;
  onUpdatePlayerAvatar?: (patch: Partial<AvatarCustomization>) => void;
  onPublishTagCard?: () => Promise<void>;
  // Friends, Private DM & Squad Groups
  friends?: FriendRecord[];
  squads?: SquadGroup[];
  onLookupTag?: (tag: string) => Promise<PublicPlayerTagDoc | null>;
  onSendFriendRequest?: (target: PublicPlayerTagDoc) => Promise<void>;
  onRespondFriend?: (pairId: string, accept: boolean) => Promise<void>;
  onSubscribePrivateChat?: (pairId: string, cb: (msgs: PrivateChatMessage[]) => void) => () => void;
  onSendPrivateMessage?: (friend: FriendRecord, text: string) => Promise<void>;
  onCreateSquadGroup?: (name: string) => Promise<SquadGroup | null>;
  onJoinSquadGroup?: (groupId: string) => Promise<SquadGroup | null>;
  onSubscribeSquadChat?: (groupId: string, cb: (msgs: SquadGroupMessage[]) => void) => () => void;
  onSendSquadMessage?: (groupId: string, text: string) => Promise<void>;
  // Home Designer
  onUpdateHomeCustom: (patch: Partial<HomeCustomConfig>) => void;
  // AI Studio
  onGenerateSurprise: () => Promise<SurpriseEvent | null>;
  onGenerateDream: (dreamer: CharacterId) => Promise<DreamSequence | null>;
  onGoToZone: (zone: ZoneId, activity: ActivityId) => void;
  onOpenNpcChat: (npc: NpcProfile) => void;
}

const SOFA_SWATCHES = ['#d9806c', '#5b7fa6', '#5c8d76', '#a46fa0', '#c4934f', '#3f3b3a'];
const RUG_SWATCHES = ['#e9d3bd', '#d4e2d4', '#dce6f2', '#f3d9dc', '#e7dec3', '#c8b8a8'];
const WALL_SWATCHES = ['#fbf6ef', '#eef4f7', '#f7eff4', '#f3f6ee', '#f2e8dc'];

const SHIRT_COLORS = ['#d86c58', '#4278b8', '#499874', '#8e5ea2', '#d29342', '#2f3542', '#f1f2f6'];
const PANTS_COLORS = ['#2e3a4d', '#242429', '#5a4636', '#3d5a50', '#63536b'];
const SKIN_TONES = ['#f2c2a2', '#e0a984', '#c98860', '#9c6442', '#6b422b'];
const HAIR_COLORS = ['#2b2019', '#4a3322', '#7a4f2b', '#1b1b22', '#a87d44', '#b8424c'];

export const V4StudioDrawers: React.FC<V4StudioDrawersProps> = ({
  active,
  onClose,
  worldState,
  mpTab: controlledMpTab,
  onChangeMpTab,
  authUser,
  authReady,
  cloudStatus,
  onSignInGoogle,
  onSignOut,
  onCloudSaveNow,
  onCloudRestore,
  onCloudDelete,
  mpStatus,
  mpRoom,
  mpRole,
  onChangeMpRole,
  onCreateRoom,
  onJoinRoom,
  onLeaveRoom,
  onSendRoomChat,
  rtcActive = false,
  rtcMuted = false,
  rtcLocalSpeaking = false,
  onStartRtcVoice,
  onToggleRtcMute,
  onStopRtcVoice,
  onUpdatePlayerProfile,
  onUpdatePlayerAvatar,
  onPublishTagCard,
  friends = [],
  squads = [],
  onLookupTag,
  onSendFriendRequest,
  onRespondFriend,
  onSubscribePrivateChat,
  onSendPrivateMessage,
  onCreateSquadGroup,
  onJoinSquadGroup,
  onSubscribeSquadChat,
  onSendSquadMessage,
  onUpdateHomeCustom,
  onGenerateSurprise,
  onGenerateDream,
  onGoToZone,
  onOpenNpcChat,
}) => {
  const [internalMpTab, setInternalMpTab] = useState<MultiplayerTab>('room');
  const mpTab = controlledMpTab ?? internalMpTab;
  const setMpTab = onChangeMpTab ?? setInternalMpTab;

  const [joinCode, setJoinCode] = useState('');
  const [isPrivateRoom, setIsPrivateRoom] = useState(false);
  const [publicRooms, setPublicRooms] = useState<PublicRoomSummary[]>([]);
  const [loadingRooms, setLoadingRooms] = useState(false);
  const [roomChatText, setRoomChatText] = useState('');
  const [generatingSurprise, setGeneratingSurprise] = useState(false);
  const [generatingDream, setGeneratingDream] = useState<CharacterId | null>(null);
  const [confirmCloudDelete, setConfirmCloudDelete] = useState(false);
  const [copiedId, setCopiedId] = useState(false);
  const [savingTag, setSavingTag] = useState(false);

  // Friends & Squads state
  const [searchTagInput, setSearchTagInput] = useState('');
  const [searchingTag, setSearchingTag] = useState(false);
  const [foundPlayer, setFoundPlayer] = useState<PublicPlayerTagDoc | null>(null);
  const [friendStatusMsg, setFriendStatusMsg] = useState<string | null>(null);
  const [newSquadName, setNewSquadName] = useState('');
  const [joinSquadCode, setJoinSquadCode] = useState('');

  // Private DM & Squad Chat state
  const [chatMode, setChatMode] = useState<'dm' | 'squad'>('dm');
  const [selectedPairId, setSelectedPairId] = useState<string>('');
  const [selectedSquadId, setSelectedSquadId] = useState<string>('');
  const [dmMessages, setDmMessages] = useState<PrivateChatMessage[]>([]);
  const [squadMessages, setSquadMessages] = useState<SquadGroupMessage[]>([]);
  const [directChatInput, setDirectChatInput] = useState('');
  const [npcFilter, setNpcFilter] = useState('');

  const refreshPublicRooms = async () => {
    setLoadingRooms(true);
    try {
      const res = await safeFetchJson<{ rooms?: PublicRoomSummary[] }>('/api/multiplayer/rooms');
      if (res.ok && Array.isArray(res.data?.rooms)) {
        setPublicRooms(res.data.rooms);
      }
    } catch {
      // Ignore transient network errors
    } finally {
      setLoadingRooms(false);
    }
  };

  useEffect(() => {
    if (active === 'multiplayer' && !mpRoom && mpTab === 'room') {
      void refreshPublicRooms();
    }
  }, [active, mpRoom, mpTab]);

  // Subscribe to selected Private DM chat
  useEffect(() => {
    if (active !== 'multiplayer' || mpTab !== 'chats' || chatMode !== 'dm' || !selectedPairId) {
      return;
    }
    if (!onSubscribePrivateChat) return;
    return onSubscribePrivateChat(selectedPairId, setDmMessages);
  }, [active, mpTab, chatMode, selectedPairId, onSubscribePrivateChat]);

  // Subscribe to selected Squad Group chat
  useEffect(() => {
    if (active !== 'multiplayer' || mpTab !== 'chats' || chatMode !== 'squad' || !selectedSquadId) {
      return;
    }
    if (!onSubscribeSquadChat) return;
    return onSubscribeSquadChat(selectedSquadId, setSquadMessages);
  }, [active, mpTab, chatMode, selectedSquadId, onSubscribeSquadChat]);

  if (!active) return null;

  const profile = worldState.playerProfile;
  const avatar = profile?.avatar || DEFAULT_AVATAR_CONFIG;
  const acceptedFriends = friends.filter((f) => f.status === 'accepted');
  const incomingRequests = friends.filter(
    (f) => f.status === 'pending' && authUser && f.requestedBy !== authUser.uid,
  );
  const outgoingRequests = friends.filter(
    (f) => f.status === 'pending' && authUser && f.requestedBy === authUser.uid,
  );
  const activeFriend = acceptedFriends.find((f) => f.pairId === selectedPairId) || acceptedFriends[0] || null;
  const activeSquad = squads.find((s) => s.groupId === selectedSquadId) || squads[0] || null;
  const getFriendPeer = (fr: FriendRecord) => {
    const myUid = authUser?.uid || '';
    const isA = myUid ? fr.uidA === myUid : false;
    return isA
      ? { uid: fr.uidB, name: fr.nameB || 'Friend', tag: fr.tagB || 'MM-FRIEND' }
      : { uid: fr.uidA, name: fr.nameA || 'Friend', tag: fr.tagA || 'MM-FRIEND' };
  };

  const titles: Record<V4DrawerType, { en: string; hi: string }> = {
    multiplayer: {
      en: 'Multiplayer, Personal ID, 3D Avatar & Friends',
      hi: 'लाइव वॉइस रूम, पर्सनल ID, 3D कपड़े, दोस्त व प्राइवेट/ग्रुप चैट',
    },
    home_designer: {
      en: 'Luxury Villa Interior Designer',
      hi: 'सोफ़ा, कालीन, दीवारें, लाइटिंग और पौधे लाइव बदलें',
    },
    ai_studio: {
      en: 'Super AI Brain 4.0 · Autonomous Minds & 24 Citizens',
      hi: 'मोटका-मोटकी AI दिमाग, गैर-हाज़िरी टाइमलाइन और 24 शहरी नागरिक',
    },
    missions: {
      en: 'Missions, Challenges & Badges',
      hi: 'दैनिक मिशन, क्रिकेट/बैडमिंटन चैलेंज और रिवॉर्ड पॉइंट्स',
    },
  };

  const filteredNpcs = CITY_NPCS.filter((n) => {
    const q = npcFilter.trim().toLowerCase();
    if (!q) return true;
    return (
      n.name.toLowerCase().includes(q) ||
      n.nameHi.toLowerCase().includes(q) ||
      n.occupation.toLowerCase().includes(q)
    );
  });

  return (
    <div
      className="fixed inset-0 z-40 flex items-end justify-center bg-[#231812]/55 p-0 sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="flex max-h-[90dvh] w-full max-w-2xl flex-col rounded-t-2xl border border-[#e3ceb8] bg-[#fff8f0] text-[#34241b] shadow-2xl sm:max-h-[88dvh] sm:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex shrink-0 items-center justify-between border-b border-[#ead7c3] px-6 py-4">
          <div>
            <h2 className="font-display text-xl font-bold text-[#3d291e]">{titles[active].en}</h2>
            <p className="text-xs text-[#866651]">{titles[active].hi}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close panel"
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-[#e3ceb8] bg-white text-[#5a3d2d] hover:bg-[#f6e8da]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="cozy-scroll flex-1 overflow-y-auto p-5 sm:p-6 space-y-4">
          {/* 1. ONLINE MULTIPLAYER, PERSONAL ID, 3D AVATAR, LIVE VOICE & SOCIAL */}
          {active === 'multiplayer' && (
            <>
              {/* Google Auth & Cloud Save Card */}
              <div className="rounded-xl border border-[#ead7c3] bg-white p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <Cloud className="h-5 w-5 text-[#c8624d]" />
                    <div>
                      <div className="flex flex-wrap items-center gap-2 text-sm font-bold text-[#3d291e]">
                        <span>{profile?.displayName || authUser?.displayName || 'Player'}</span>
                        {profile?.playerTag && (
                          <button
                            type="button"
                            onClick={() => {
                              void navigator.clipboard?.writeText(profile.playerTag);
                              setCopiedId(true);
                              window.setTimeout(() => setCopiedId(false), 1800);
                            }}
                            className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-[#dfb899] bg-[#fff1e2] px-2 py-0.5 font-mono text-[11px] font-bold text-[#c8624d]"
                            title="Copy Personal ID"
                          >
                            {profile.playerTag}
                            {copiedId ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                          </button>
                        )}
                      </div>
                      <div className="text-[11px] text-[#866651]">
                        {!authReady
                          ? 'Checking session...'
                          : authUser
                          ? `${authUser.email} · Cross-device Sync & Friends Ready`
                          : 'Sign in with Google for Cloud Save, Personal ID Friends & Chats'}
                      </div>
                    </div>
                  </div>
                  {authUser ? (
                    <button
                      type="button"
                      onClick={onSignOut}
                      className="flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#dec7b0] bg-[#fffaf4] px-3 py-1.5 text-xs font-semibold text-[#5a3d2d] hover:bg-[#f6e8da]"
                    >
                      <LogOut className="h-3.5 w-3.5" />
                      Sign Out
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={onSignInGoogle}
                      className="flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#c8624d] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#b55440]"
                    >
                      <LogIn className="h-3.5 w-3.5" />
                      Google Sign In
                    </button>
                  )}
                </div>

                {authUser && (
                  <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-[#f0e0d0] pt-3">
                    <button
                      type="button"
                      onClick={onCloudSaveNow}
                      className="flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#c8624d] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#b55440]"
                    >
                      <CloudUpload className="h-3.5 w-3.5" />
                      Save Now
                    </button>
                    <button
                      type="button"
                      onClick={onCloudRestore}
                      className="flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#dec7b0] bg-[#fffaf4] px-3 py-1.5 text-xs font-semibold text-[#4d3426] hover:bg-[#f6e8da]"
                    >
                      <CloudDownload className="h-3.5 w-3.5" />
                      Restore Save
                    </button>
                    {confirmCloudDelete ? (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            onCloudDelete();
                            setConfirmCloudDelete(false);
                          }}
                          className="cursor-pointer rounded-lg bg-[#c44b4b] px-2.5 py-1.5 text-xs font-semibold text-white"
                        >
                          Confirm Delete
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmCloudDelete(false)}
                          className="cursor-pointer rounded-lg border border-[#dec7b0] px-2.5 py-1.5 text-xs text-[#5a3d2d]"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmCloudDelete(true)}
                        className="flex cursor-pointer items-center gap-1 rounded-lg border border-[#dfa99e] bg-[#fdf2f0] px-2.5 py-1.5 text-xs font-semibold text-[#b34444]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Delete Cloud Save
                      </button>
                    )}
                    {cloudStatus && (
                      <span className="ml-auto text-[11px] font-medium text-[#6e503d]">
                        {cloudStatus}
                      </span>
                    )}
                  </div>
                )}
              </div>

              {/* Multiplayer & Social Sub-Tabs */}
              <div className="grid grid-cols-4 gap-1.5 rounded-xl border border-[#ead7c3] bg-[#f7ecdf] p-1">
                {(
                  [
                    ['room', 'Live Room & Voice', Users],
                    ['avatar', 'My ID & 3D Outfit', Shirt],
                    ['friends', `Friends (${acceptedFriends.length})`, UserPlus],
                    ['chats', 'Private & Squad Chat', MessageCircle],
                  ] as Array<[MultiplayerTab, string, React.ComponentType<{ className?: string }>]>
                ).map(([tabKey, label, Icon]) => (
                  <button
                    key={tabKey}
                    type="button"
                    onClick={() => setMpTab(tabKey)}
                    className={`flex cursor-pointer items-center justify-center gap-1.5 rounded-lg px-2 py-2 text-[11px] font-bold transition-colors ${
                      mpTab === tabKey
                        ? 'bg-[#c8624d] text-white shadow-sm'
                        : 'text-[#5a3d2d] hover:bg-white/70'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">{label}</span>
                  </button>
                ))}
              </div>

              {/* TAB A: LIVE ROOM & WEBRTC VOICE */}
              {mpTab === 'room' && (
                <div className="rounded-xl border border-[#ead7c3] bg-white p-4 space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="flex items-center gap-1.5 text-sm font-bold text-[#3d291e]">
                      <Users className="h-4 w-4 text-[#c8624d]" />
                      Real-Time Multiplayer & Live WebRTC Voice
                    </h3>
                    <span className="rounded-md bg-[#f5e9dc] px-2 py-0.5 text-[11px] font-semibold capitalize text-[#5a3d2d]">
                      {mpStatus}
                    </span>
                  </div>

                  {!mpRoom ? (
                    <>
                      <div>
                        <div className="mb-1.5 text-xs font-semibold text-[#5a3d2d]">
                          Choose Your Role in Room
                        </div>
                        <div className="grid grid-cols-3 gap-2">
                          {(
                            [
                              ['motka', 'Play as Motka'],
                              ['motki', 'Play as Motki'],
                              ['observer', '3D Custom Avatar'],
                            ] as Array<[MultiplayerRole, string]>
                          ).map(([r, label]) => (
                            <button
                              key={r}
                              type="button"
                              onClick={() => onChangeMpRole(r)}
                              className={`cursor-pointer rounded-lg border py-2 text-xs font-semibold transition-colors ${
                                mpRole === r
                                  ? 'border-[#b95a45] bg-[#c8624d] text-white'
                                  : 'border-[#e8d5c0] bg-[#fffaf4] text-[#4d3426]'
                              }`}
                            >
                              {label}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#ead7c3] bg-[#fffaf4] p-3">
                        <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-[#4d3426]">
                          <input
                            type="checkbox"
                            checked={isPrivateRoom}
                            onChange={(e) => setIsPrivateRoom(e.target.checked)}
                            className="h-4 w-4 accent-[#c8624d]"
                          />
                          Private Room (Invite Code Only)
                        </label>
                        <button
                          type="button"
                          onClick={() => onCreateRoom(isPrivateRoom)}
                          className="cursor-pointer rounded-lg bg-[#c8624d] px-4 py-2 text-xs font-bold text-white hover:bg-[#b55440]"
                        >
                          Create Live Room
                        </button>
                      </div>

                      <form
                        className="flex gap-2"
                        onSubmit={(e) => {
                          e.preventDefault();
                          if (joinCode.trim()) onJoinRoom(joinCode.trim());
                        }}
                      >
                        <input
                          type="text"
                          maxLength={8}
                          value={joinCode}
                          onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                          placeholder="Enter 6-char Room Code (e.g. MK4A2B)"
                          className="flex-1 rounded-lg border border-[#dec7b0] bg-[#fffaf4] px-3 py-2 text-xs uppercase text-[#34241b] focus:border-[#c8624d] focus:outline-none"
                        />
                        <button
                          type="submit"
                          disabled={joinCode.trim().length < 4}
                          className="cursor-pointer rounded-lg border border-[#b95a45] bg-[#c8624d] px-4 py-2 text-xs font-bold text-white disabled:opacity-50"
                        >
                          Join Room
                        </button>
                      </form>

                      <div>
                        <div className="mb-2 flex items-center justify-between text-xs font-semibold text-[#5a3d2d]">
                          <span>Open Public Rooms ({publicRooms.length})</span>
                          <button
                            type="button"
                            onClick={() => void refreshPublicRooms()}
                            className="cursor-pointer text-[11px] font-semibold text-[#c8624d] underline"
                          >
                            {loadingRooms ? 'Refreshing...' : 'Refresh'}
                          </button>
                        </div>
                        {publicRooms.length === 0 ? (
                          <p className="rounded-lg border border-dashed border-[#dec7b0] bg-[#fffaf4] px-3 py-3 text-center text-xs text-[#866651]">
                            No active public rooms yet — click Create Live Room to host one!
                          </p>
                        ) : (
                          <div className="space-y-1.5">
                            {publicRooms.map((r) => (
                              <div
                                key={r.roomCode}
                                className="flex items-center justify-between rounded-lg border border-[#ead7c3] bg-[#fffaf4] px-3 py-2 text-xs"
                              >
                                <div>
                                  <span className="font-mono-num font-bold text-[#3d291e]">
                                    {r.roomCode}
                                  </span>
                                  <span className="mx-2 text-[#c0a28a]">·</span>
                                  <span className="text-[#6e503d]">{r.memberCount} players</span>
                                  <span className="mx-2 text-[#c0a28a]">·</span>
                                  <span className="capitalize text-[#866651]">{r.activeZone}</span>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => onJoinRoom(r.roomCode)}
                                  className="cursor-pointer rounded-md bg-[#c8624d] px-3 py-1 text-[11px] font-semibold text-white"
                                >
                                  Join
                                </button>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </>
                  ) : (
                    <div className="space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#dfb899] bg-[#fff1e2] p-3">
                        <div>
                          <div className="text-xs font-bold text-[#3d291e]">
                            Room Code:{' '}
                            <span className="font-mono-num text-sm tracking-wider text-[#c8624d]">
                              {mpRoom.roomCode}
                            </span>
                          </div>
                          <div className="text-[11px] text-[#7c5d49]">
                            {mpRoom.isPrivate ? 'Private Room' : 'Public Room'} · {mpRoom.members.length}{' '}
                            connected · Role: {mpRole}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={onLeaveRoom}
                          className="cursor-pointer rounded-lg border border-[#dfa99e] bg-white px-3 py-1.5 text-xs font-semibold text-[#b34444]"
                        >
                          Leave Room
                        </button>
                      </div>

                      {/* Live WebRTC Voice Call Controls */}
                      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#d6e4d6] bg-[#f4faf4] p-3">
                        <div className="flex items-center gap-2">
                          <Radio className={`h-4 w-4 ${rtcActive ? 'text-[#2f8f53]' : 'text-[#866651]'}`} />
                          <div>
                            <div className="text-xs font-bold text-[#2b4d38]">
                              Live Player Voice (WebRTC Audio Mesh)
                            </div>
                            <div className="text-[10px] text-[#5c7465]">
                              {rtcActive
                                ? rtcMuted
                                  ? 'Mic connected · Muted'
                                  : rtcLocalSpeaking
                                  ? 'Live · Speaking now...'
                                  : 'Live · Listening & transmitting'
                                : 'Start mic to talk live with friends in this room'}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5">
                          {!rtcActive ? (
                            <button
                              type="button"
                              onClick={onStartRtcVoice}
                              className="flex cursor-pointer items-center gap-1 rounded-lg bg-[#2f8f53] px-3 py-1.5 text-xs font-bold text-white"
                            >
                              <Mic className="h-3.5 w-3.5" />
                              Start Voice
                            </button>
                          ) : (
                            <>
                              <button
                                type="button"
                                onClick={onToggleRtcMute}
                                className={`flex cursor-pointer items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold ${
                                  rtcMuted
                                    ? 'border border-[#e3b56c] bg-[#fff4dd] text-[#8f6019]'
                                    : 'bg-[#2f8f53] text-white'
                                }`}
                              >
                                {rtcMuted ? <MicOff className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5" />}
                                {rtcMuted ? 'Unmute' : 'Mute'}
                              </button>
                              <button
                                type="button"
                                onClick={onStopRtcVoice}
                                className="flex cursor-pointer items-center gap-1 rounded-lg border border-[#dfa99e] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#b34444]"
                              >
                                <PhoneOff className="h-3.5 w-3.5" />
                                End
                              </button>
                            </>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-1.5">
                        {mpRoom.members.map((m) => (
                          <span
                            key={m.clientId}
                            className={`flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-medium ${
                              m.isSpeaking
                                ? 'border-[#3b945e] bg-[#ecfaef] text-[#1f6a3c]'
                                : 'border-[#e8d5c0] bg-[#fffaf4] text-[#3d291e]'
                            }`}
                          >
                            {m.isSpeaking && <span className="h-2 w-2 rounded-full bg-[#3b945e]" />}
                            {m.name} {m.playerTag ? `· ${m.playerTag}` : ''} ({m.role})
                          </span>
                        ))}
                      </div>

                      <div className="max-h-40 space-y-1.5 overflow-y-auto rounded-xl border border-[#ead7c3] bg-[#fffaf4] p-3">
                        {mpRoom.chat.length === 0 ? (
                          <p className="text-center text-xs text-[#866651]">
                            Say hello to friends in your shared 3D world!
                          </p>
                        ) : (
                          mpRoom.chat.map((c) => (
                            <div key={c.id} className="text-xs">
                              <strong className="text-[#8f6041]">{c.senderName}:</strong>{' '}
                              <span className="text-[#34241b]">{c.text}</span>
                            </div>
                          ))
                        )}
                      </div>

                      <form
                        className="flex gap-2"
                        onSubmit={(e) => {
                          e.preventDefault();
                          if (!roomChatText.trim()) return;
                          onSendRoomChat(roomChatText);
                          setRoomChatText('');
                        }}
                      >
                        <input
                          type="text"
                          value={roomChatText}
                          onChange={(e) => setRoomChatText(e.target.value)}
                          placeholder="Send room chat message..."
                          className="flex-1 rounded-lg border border-[#dec7b0] bg-[#fffaf4] px-3 py-2 text-xs text-[#34241b] focus:border-[#c8624d] focus:outline-none"
                        />
                        <button
                          type="submit"
                          className="flex cursor-pointer items-center gap-1 rounded-lg bg-[#c8624d] px-3.5 py-2 text-xs font-semibold text-white"
                        >
                          <Send className="h-3.5 w-3.5" />
                          Send
                        </button>
                      </form>
                    </div>
                  )}
                </div>
              )}

              {/* TAB B: PERSONAL ID & CUSTOM 3D AVATAR */}
              {mpTab === 'avatar' && profile && (
                <div className="rounded-xl border border-[#ead7c3] bg-white p-4 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#f0e0d0] pb-3">
                    <div>
                      <h3 className="flex items-center gap-1.5 text-sm font-bold text-[#3d291e]">
                        <Shirt className="h-4 w-4 text-[#c8624d]" />
                        Personal ID & Live 3D Avatar Wardrobe
                      </h3>
                      <p className="text-[11px] text-[#866651]">
                        Your 3D Avatar stands live in the world and updates immediately as you customize!
                      </p>
                    </div>
                    {onPublishTagCard && (
                      <button
                        type="button"
                        disabled={savingTag}
                        onClick={async () => {
                          setSavingTag(true);
                          try {
                            await onPublishTagCard();
                          } finally {
                            setSavingTag(false);
                          }
                        }}
                        className="cursor-pointer rounded-lg bg-[#c8624d] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#b55440] disabled:opacity-50"
                      >
                        {savingTag ? 'Syncing...' : 'Sync ID Card'}
                      </button>
                    )}
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-[11px] font-bold text-[#5a3d2d]">
                        Display Name
                      </label>
                      <input
                        type="text"
                        maxLength={32}
                        value={profile.displayName}
                        onChange={(e) => onUpdatePlayerProfile?.({ displayName: e.target.value })}
                        placeholder="Boss"
                        className="w-full rounded-lg border border-[#dec7b0] bg-[#fffaf4] px-3 py-2 text-xs text-[#34241b] focus:border-[#c8624d] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-bold text-[#5a3d2d]">
                        Your Unique Personal ID (Share to Add Friends)
                      </label>
                      <div className="flex items-center gap-2 rounded-lg border border-[#dfb899] bg-[#fff1e2] px-3 py-2">
                        <span className="font-mono text-xs font-bold text-[#c8624d]">
                          {profile.playerTag}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            void navigator.clipboard?.writeText(profile.playerTag);
                            setCopiedId(true);
                            window.setTimeout(() => setCopiedId(false), 1800);
                          }}
                          className="ml-auto flex cursor-pointer items-center gap-1 text-[11px] font-semibold text-[#5a3d2d]"
                        >
                          {copiedId ? <Check className="h-3.5 w-3.5 text-[#2f8f53]" /> : <Copy className="h-3.5 w-3.5" />}
                          {copiedId ? 'Copied' : 'Copy'}
                        </button>
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="mb-1 block text-[11px] font-bold text-[#5a3d2d]">
                      Bio / Status
                    </label>
                    <input
                      type="text"
                      maxLength={120}
                      value={profile.bio}
                      onChange={(e) => onUpdatePlayerProfile?.({ bio: e.target.value })}
                      placeholder="Exploring Mega City with Motka & Motki!"
                      className="w-full rounded-lg border border-[#dec7b0] bg-[#fffaf4] px-3 py-2 text-xs text-[#34241b] focus:border-[#c8624d] focus:outline-none"
                    />
                  </div>

                  {/* Outfit Style */}
                  <div>
                    <div className="mb-1.5 text-xs font-semibold text-[#3d291e]">Outfit Style</div>
                    <div className="grid grid-cols-5 gap-1.5">
                      {(['tshirt', 'hoodie', 'jacket', 'kurta', 'sport'] as AvatarShirtStyle[]).map((st) => (
                        <button
                          key={st}
                          type="button"
                          onClick={() => onUpdatePlayerAvatar?.({ shirtStyle: st })}
                          className={`cursor-pointer rounded-lg border py-2 text-[11px] font-semibold capitalize ${
                            avatar.shirtStyle === st
                              ? 'border-[#b95a45] bg-[#c8624d] text-white'
                              : 'border-[#e8d5c0] bg-[#fffaf4] text-[#4d3426]'
                          }`}
                        >
                          {st}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Color Swatches */}
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <div className="mb-1.5 text-xs font-semibold text-[#3d291e]">Top / Shirt Color</div>
                      <div className="flex flex-wrap gap-1.5">
                        {SHIRT_COLORS.map((hex) => (
                          <button
                            key={hex}
                            type="button"
                            onClick={() => onUpdatePlayerAvatar?.({ shirtColor: hex })}
                            style={{ backgroundColor: hex }}
                            className={`h-7 w-7 cursor-pointer rounded-full border-2 ${
                              avatar.shirtColor === hex ? 'border-[#3d291e] ring-2 ring-[#c8624d]' : 'border-white shadow'
                            }`}
                          />
                        ))}
                      </div>
                    </div>
                    <div>
                      <div className="mb-1.5 text-xs font-semibold text-[#3d291e]">Pants Color</div>
                      <div className="flex flex-wrap gap-1.5">
                        {PANTS_COLORS.map((hex) => (
                          <button
                            key={hex}
                            type="button"
                            onClick={() => onUpdatePlayerAvatar?.({ pantsColor: hex })}
                            style={{ backgroundColor: hex }}
                            className={`h-7 w-7 cursor-pointer rounded-full border-2 ${
                              avatar.pantsColor === hex ? 'border-[#3d291e] ring-2 ring-[#c8624d]' : 'border-white shadow'
                            }`}
                          />
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <div className="mb-1.5 text-xs font-semibold text-[#3d291e]">Skin Tone</div>
                      <div className="flex flex-wrap gap-1.5">
                        {SKIN_TONES.map((hex) => (
                          <button
                            key={hex}
                            type="button"
                            onClick={() => onUpdatePlayerAvatar?.({ skinTone: hex })}
                            style={{ backgroundColor: hex }}
                            className={`h-7 w-7 cursor-pointer rounded-full border-2 ${
                              avatar.skinTone === hex ? 'border-[#3d291e] ring-2 ring-[#c8624d]' : 'border-white shadow'
                            }`}
                          />
                        ))}
                      </div>
                    </div>
                    <div>
                      <div className="mb-1.5 text-xs font-semibold text-[#3d291e]">Hair Color</div>
                      <div className="flex flex-wrap gap-1.5">
                        {HAIR_COLORS.map((hex) => (
                          <button
                            key={hex}
                            type="button"
                            onClick={() => onUpdatePlayerAvatar?.({ hairColor: hex })}
                            style={{ backgroundColor: hex }}
                            className={`h-7 w-7 cursor-pointer rounded-full border-2 ${
                              avatar.hairColor === hex ? 'border-[#3d291e] ring-2 ring-[#c8624d]' : 'border-white shadow'
                            }`}
                          />
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Hair Style & Accessory */}
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <div className="mb-1.5 text-xs font-semibold text-[#3d291e]">Hair Style</div>
                      <div className="grid grid-cols-3 gap-1.5">
                        {(['short', 'spiky', 'bob', 'bun', 'long', 'bald'] as AvatarHairStyle[]).map((hs) => (
                          <button
                            key={hs}
                            type="button"
                            onClick={() => onUpdatePlayerAvatar?.({ hairStyle: hs })}
                            className={`cursor-pointer rounded-lg border py-1.5 text-[11px] font-semibold capitalize ${
                              avatar.hairStyle === hs
                                ? 'border-[#b95a45] bg-[#c8624d] text-white'
                                : 'border-[#e8d5c0] bg-[#fffaf4] text-[#4d3426]'
                            }`}
                          >
                            {hs}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div>
                      <div className="mb-1.5 text-xs font-semibold text-[#3d291e]">Accessory</div>
                      <div className="grid grid-cols-3 gap-1.5">
                        {(['none', 'cap', 'glasses', 'headphones', 'crown'] as AvatarAccessory[]).map((acc) => (
                          <button
                            key={acc}
                            type="button"
                            onClick={() => onUpdatePlayerAvatar?.({ accessory: acc })}
                            className={`cursor-pointer rounded-lg border py-1.5 text-[11px] font-semibold capitalize ${
                              avatar.accessory === acc
                                ? 'border-[#b95a45] bg-[#c8624d] text-white'
                                : 'border-[#e8d5c0] bg-[#fffaf4] text-[#4d3426]'
                            }`}
                          >
                            {acc}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB C: FRIENDS & SQUAD GROUPS */}
              {mpTab === 'friends' && (
                <div className="space-y-4">
                  {/* Search Personal ID */}
                  <div className="rounded-xl border border-[#ead7c3] bg-white p-4 space-y-3">
                    <h3 className="flex items-center gap-1.5 text-sm font-bold text-[#3d291e]">
                      <Search className="h-4 w-4 text-[#c8624d]" />
                      Find Friend by Personal ID (MM-XXXXXX)
                    </h3>
                    <form
                      className="flex gap-2"
                      onSubmit={async (e) => {
                        e.preventDefault();
                        if (!searchTagInput.trim() || !onLookupTag) return;
                        setSearchingTag(true);
                        setFriendStatusMsg(null);
                        try {
                          const docRes = await onLookupTag(searchTagInput);
                          setFoundPlayer(docRes);
                          if (!docRes) {
                            setFriendStatusMsg('No player found with that Personal ID. Ask them to Sign In & Sync ID Card.');
                          }
                        } catch (err) {
                          setFriendStatusMsg(err instanceof Error ? err.message : 'Lookup failed.');
                        } finally {
                          setSearchingTag(false);
                        }
                      }}
                    >
                      <input
                        type="text"
                        value={searchTagInput}
                        onChange={(e) => setSearchTagInput(e.target.value.toUpperCase())}
                        placeholder="Enter Personal ID e.g. MM-7K9P2A"
                        className="flex-1 rounded-lg border border-[#dec7b0] bg-[#fffaf4] px-3 py-2 text-xs uppercase text-[#34241b] focus:border-[#c8624d] focus:outline-none"
                      />
                      <button
                        type="submit"
                        disabled={searchingTag || !searchTagInput.trim()}
                        className="cursor-pointer rounded-lg bg-[#c8624d] px-4 py-2 text-xs font-bold text-white disabled:opacity-50"
                      >
                        {searchingTag ? '...' : 'Find'}
                      </button>
                    </form>

                    {friendStatusMsg && (
                      <div className="rounded-lg border border-[#ead7c3] bg-[#fffaf4] px-3 py-2 text-xs text-[#6e503d]">
                        {friendStatusMsg}
                      </div>
                    )}

                    {foundPlayer && (
                      <div className="flex items-center justify-between gap-2 rounded-xl border border-[#dfb899] bg-[#fff1e2] p-3">
                        <div>
                          <div className="text-xs font-bold text-[#3d291e]">
                            {foundPlayer.displayName}{' '}
                            <span className="font-mono text-[#c8624d]">({foundPlayer.playerTag})</span>
                          </div>
                          <div className="text-[11px] text-[#7c5d49]">{foundPlayer.bio || 'Ready to explore!'}</div>
                        </div>
                        <button
                          type="button"
                          onClick={async () => {
                            if (!onSendFriendRequest) return;
                            try {
                              await onSendFriendRequest(foundPlayer);
                              setFriendStatusMsg(`Friend request sent to ${foundPlayer.displayName}!`);
                              setFoundPlayer(null);
                            } catch (err) {
                              setFriendStatusMsg(err instanceof Error ? err.message : 'Request failed.');
                            }
                          }}
                          className="cursor-pointer rounded-lg bg-[#c8624d] px-3 py-1.5 text-xs font-bold text-white"
                        >
                          Add Friend
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Pending Incoming Requests */}
                  {incomingRequests.length > 0 && (
                    <div className="rounded-xl border border-[#e3b56c] bg-[#fff9eb] p-4 space-y-2">
                      <div className="text-xs font-bold text-[#7c5412]">
                        Incoming Friend Requests ({incomingRequests.length})
                      </div>
                      {incomingRequests.map((req) => {
                        const peer = getFriendPeer(req);
                        return (
                        <div
                          key={req.pairId}
                          className="flex items-center justify-between gap-2 rounded-lg border border-[#ebd7a8] bg-white px-3 py-2"
                        >
                          <div className="text-xs">
                            <strong>{peer.name}</strong>{' '}
                            <span className="font-mono text-[#866651]">({peer.tag})</span>
                          </div>
                          <div className="flex gap-1.5">
                            <button
                              type="button"
                              onClick={() => void onRespondFriend?.(req.pairId, true)}
                              className="cursor-pointer rounded-md bg-[#2f8f53] px-2.5 py-1 text-[11px] font-bold text-white"
                            >
                              Accept
                            </button>
                            <button
                              type="button"
                              onClick={() => void onRespondFriend?.(req.pairId, false)}
                              className="cursor-pointer rounded-md border border-[#dec7b0] px-2.5 py-1 text-[11px] text-[#5a3d2d]"
                            >
                              Decline
                            </button>
                          </div>
                        </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Accepted Friends List */}
                  <div className="rounded-xl border border-[#ead7c3] bg-white p-4 space-y-2.5">
                    <div className="text-xs font-bold text-[#3d291e]">
                      Friends ({acceptedFriends.length})
                      {outgoingRequests.length > 0 && (
                        <span className="ml-2 text-[11px] font-normal text-[#866651]">
                          · {outgoingRequests.length} pending sent
                        </span>
                      )}
                    </div>
                    {acceptedFriends.length === 0 ? (
                      <p className="rounded-lg border border-dashed border-[#dec7b0] bg-[#fffaf4] p-3 text-center text-xs text-[#866651]">
                        No accepted friends yet — share your Personal ID ({profile?.playerTag}) with friends or guests!
                      </p>
                    ) : (
                      <div className="space-y-1.5">
                        {acceptedFriends.map((fr) => {
                          const peer = getFriendPeer(fr);
                          return (
                          <div
                            key={fr.pairId}
                            className="flex items-center justify-between gap-2 rounded-lg border border-[#ead7c3] bg-[#fffaf4] px-3 py-2"
                          >
                            <div className="text-xs">
                              <strong className="text-[#3d291e]">{peer.name}</strong>{' '}
                              <span className="font-mono text-[11px] text-[#866651]">{peer.tag}</span>
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                setChatMode('dm');
                                setSelectedPairId(fr.pairId);
                                setMpTab('chats');
                              }}
                              className="cursor-pointer rounded-md bg-[#c8624d] px-3 py-1 text-[11px] font-semibold text-white"
                            >
                              Private Chat
                            </button>
                          </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Squad Groups */}
                  <div className="rounded-xl border border-[#ead7c3] bg-white p-4 space-y-3">
                    <h3 className="text-xs font-bold text-[#3d291e]">
                      Friend Squads & Persistent Group Chat ({squads.length})
                    </h3>
                    <div className="grid gap-2 sm:grid-cols-2">
                      <form
                        className="flex gap-1.5"
                        onSubmit={async (e) => {
                          e.preventDefault();
                          if (!newSquadName.trim() || !onCreateSquadGroup) return;
                          const created = await onCreateSquadGroup(newSquadName.trim());
                          setNewSquadName('');
                          if (created) {
                            setSelectedSquadId(created.groupId);
                          }
                        }}
                      >
                        <input
                          type="text"
                          value={newSquadName}
                          onChange={(e) => setNewSquadName(e.target.value)}
                          placeholder="New Squad Name..."
                          className="flex-1 rounded-lg border border-[#dec7b0] bg-[#fffaf4] px-2.5 py-1.5 text-xs"
                        />
                        <button
                          type="submit"
                          className="cursor-pointer rounded-lg bg-[#c8624d] px-3 py-1.5 text-xs font-bold text-white"
                        >
                          Create
                        </button>
                      </form>
                      <form
                        className="flex gap-1.5"
                        onSubmit={async (e) => {
                          e.preventDefault();
                          if (!joinSquadCode.trim() || !onJoinSquadGroup) return;
                          const joined = await onJoinSquadGroup(joinSquadCode.trim());
                          setJoinSquadCode('');
                          if (joined) {
                            setSelectedSquadId(joined.groupId);
                          } else {
                            setFriendStatusMsg('Squad code not found.');
                          }
                        }}
                      >
                        <input
                          type="text"
                          value={joinSquadCode}
                          onChange={(e) => setJoinSquadCode(e.target.value.toUpperCase())}
                          placeholder="Squad ID (SQ-...)"
                          className="flex-1 rounded-lg border border-[#dec7b0] bg-[#fffaf4] px-2.5 py-1.5 text-xs uppercase"
                        />
                        <button
                          type="submit"
                          className="cursor-pointer rounded-lg border border-[#dec7b0] bg-white px-3 py-1.5 text-xs font-bold text-[#5a3d2d]"
                        >
                          Join
                        </button>
                      </form>
                    </div>
                    {squads.length > 0 && (
                      <div className="space-y-1.5">
                        {squads.map((sq) => (
                          <div
                            key={sq.groupId}
                            className="flex items-center justify-between rounded-lg border border-[#ead7c3] bg-[#fffaf4] px-3 py-2 text-xs"
                          >
                            <div>
                              <strong className="text-[#3d291e]">{sq.name}</strong>{' '}
                              <span className="font-mono text-[11px] text-[#c8624d]">{sq.groupId}</span>{' '}
                              <span className="text-[11px] text-[#866651]">
                                · {sq.memberUids.length} members
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                setChatMode('squad');
                                setSelectedSquadId(sq.groupId);
                                setMpTab('chats');
                              }}
                              className="cursor-pointer rounded-md bg-[#c8624d] px-2.5 py-1 text-[11px] font-semibold text-white"
                            >
                              Group Chat
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* TAB D: PRIVATE 1-TO-1 & SQUAD GROUP CHATS */}
              {mpTab === 'chats' && (
                <div className="rounded-xl border border-[#ead7c3] bg-white p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => setChatMode('dm')}
                        className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-bold ${
                          chatMode === 'dm'
                            ? 'bg-[#c8624d] text-white'
                            : 'border border-[#dec7b0] bg-[#fffaf4] text-[#5a3d2d]'
                        }`}
                      >
                        Private 1-to-1 Chat
                      </button>
                      <button
                        type="button"
                        onClick={() => setChatMode('squad')}
                        className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-bold ${
                          chatMode === 'squad'
                            ? 'bg-[#c8624d] text-white'
                            : 'border border-[#dec7b0] bg-[#fffaf4] text-[#5a3d2d]'
                        }`}
                      >
                        Squad Group Chat
                      </button>
                    </div>
                  </div>

                  {chatMode === 'dm' ? (
                    acceptedFriends.length === 0 ? (
                      <p className="rounded-lg border border-dashed border-[#dec7b0] bg-[#fffaf4] p-4 text-center text-xs text-[#866651]">
                        Add & accept a friend in the Friends tab to unlock private 1-to-1 chat!
                      </p>
                    ) : (
                      <>
                        <div className="flex flex-wrap gap-1.5">
                          {acceptedFriends.map((fr) => (
                            <button
                              key={fr.pairId}
                              type="button"
                              onClick={() => setSelectedPairId(fr.pairId)}
                              className={`cursor-pointer rounded-lg border px-2.5 py-1 text-xs font-semibold ${
                                activeFriend?.pairId === fr.pairId
                                  ? 'border-[#b95a45] bg-[#fff1e2] text-[#c8624d]'
                                  : 'border-[#ead7c3] bg-[#fffaf4] text-[#5a3d2d]'
                              }`}
                            >
                              {getFriendPeer(fr).name}
                            </button>
                          ))}
                        </div>
                        <div className="max-h-56 space-y-1.5 overflow-y-auto rounded-xl border border-[#ead7c3] bg-[#fffaf4] p-3">
                          {dmMessages.length === 0 ? (
                            <p className="text-center text-xs text-[#866651]">
                              Start a private conversation with {activeFriend ? getFriendPeer(activeFriend).name : 'your friend'}!
                            </p>
                          ) : (
                            dmMessages.map((m) => (
                              <div
                                key={m.id}
                                className={`rounded-lg px-3 py-1.5 text-xs ${
                                  authUser && m.senderUid === authUser.uid
                                    ? 'ml-8 bg-[#c8624d] text-white'
                                    : 'mr-8 border border-[#ead7c3] bg-white text-[#34241b]'
                                }`}
                              >
                                <div className="text-[10px] font-bold opacity-80">{m.senderName}</div>
                                <div>{m.text}</div>
                              </div>
                            ))
                          )}
                        </div>
                        <form
                          className="flex gap-2"
                          onSubmit={async (e) => {
                            e.preventDefault();
                            if (!directChatInput.trim() || !activeFriend || !onSendPrivateMessage) return;
                            const txt = directChatInput;
                            setDirectChatInput('');
                            await onSendPrivateMessage(activeFriend, txt);
                          }}
                        >
                          <input
                            type="text"
                            value={directChatInput}
                            onChange={(e) => setDirectChatInput(e.target.value)}
                            placeholder={`Message ${activeFriend ? getFriendPeer(activeFriend).name : 'friend'} privately...`}
                            className="flex-1 rounded-lg border border-[#dec7b0] bg-[#fffaf4] px-3 py-2 text-xs text-[#34241b]"
                          />
                          <button
                            type="submit"
                            className="flex cursor-pointer items-center gap-1 rounded-lg bg-[#c8624d] px-3.5 py-2 text-xs font-semibold text-white"
                          >
                            <Send className="h-3.5 w-3.5" />
                            Send
                          </button>
                        </form>
                      </>
                    )
                  ) : squads.length === 0 ? (
                    <p className="rounded-lg border border-dashed border-[#dec7b0] bg-[#fffaf4] p-4 text-center text-xs text-[#866651]">
                      Create or join a Squad Group in the Friends tab to chat with your group!
                    </p>
                  ) : (
                    <>
                      <div className="flex flex-wrap gap-1.5">
                        {squads.map((sq) => (
                          <button
                            key={sq.groupId}
                            type="button"
                            onClick={() => setSelectedSquadId(sq.groupId)}
                            className={`cursor-pointer rounded-lg border px-2.5 py-1 text-xs font-semibold ${
                              activeSquad?.groupId === sq.groupId
                                ? 'border-[#b95a45] bg-[#fff1e2] text-[#c8624d]'
                                : 'border-[#ead7c3] bg-[#fffaf4] text-[#5a3d2d]'
                            }`}
                          >
                            {sq.name} ({sq.groupId})
                          </button>
                        ))}
                      </div>
                      <div className="max-h-56 space-y-1.5 overflow-y-auto rounded-xl border border-[#ead7c3] bg-[#fffaf4] p-3">
                        {squadMessages.length === 0 ? (
                          <p className="text-center text-xs text-[#866651]">
                            No squad messages yet — say hi to {activeSquad?.name}!
                          </p>
                        ) : (
                          squadMessages.map((m) => (
                            <div
                              key={m.id}
                              className={`rounded-lg px-3 py-1.5 text-xs ${
                                authUser && m.senderUid === authUser.uid
                                  ? 'ml-8 bg-[#c8624d] text-white'
                                  : 'mr-8 border border-[#ead7c3] bg-white text-[#34241b]'
                              }`}
                            >
                              <div className="text-[10px] font-bold opacity-80">
                                {m.senderName} {m.senderTag ? `(${m.senderTag})` : ''}
                              </div>
                              <div>{m.text}</div>
                            </div>
                          ))
                        )}
                      </div>
                      <form
                        className="flex gap-2"
                        onSubmit={async (e) => {
                          e.preventDefault();
                          if (!directChatInput.trim() || !activeSquad || !onSendSquadMessage) return;
                          const txt = directChatInput;
                          setDirectChatInput('');
                          await onSendSquadMessage(activeSquad.groupId, txt);
                        }}
                      >
                        <input
                          type="text"
                          value={directChatInput}
                          onChange={(e) => setDirectChatInput(e.target.value)}
                          placeholder={`Message ${activeSquad?.name || 'squad'}...`}
                          className="flex-1 rounded-lg border border-[#dec7b0] bg-[#fffaf4] px-3 py-2 text-xs text-[#34241b]"
                        />
                        <button
                          type="submit"
                          className="flex cursor-pointer items-center gap-1 rounded-lg bg-[#c8624d] px-3.5 py-2 text-xs font-semibold text-white"
                        >
                          <Send className="h-3.5 w-3.5" />
                          Send
                        </button>
                      </form>
                    </>
                  )}
                </div>
              )}
            </>
          )}

          {/* 2. LUXURY VILLA INTERIOR DESIGNER */}
          {active === 'home_designer' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between rounded-xl border border-[#dfb899] bg-[#fff1e2] p-4">
                <div>
                  <div className="flex items-center gap-1.5 text-sm font-bold text-[#3d291e]">
                    <Palette className="h-4 w-4 text-[#c8624d]" />
                    Customize Motka &amp; Motki&apos;s 3D Villa
                  </div>
                  <p className="mt-0.5 text-[11px] text-[#7c5d49]">
                    Changes apply live to the 3D furniture, walls, lighting mood, plants, and garland!
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onUpdateHomeCustom(DEFAULT_HOME_CUSTOM)}
                  className="cursor-pointer rounded-lg border border-[#dec7b0] bg-white px-3 py-1.5 text-xs font-semibold text-[#5a3d2d] hover:bg-[#f6e8da]"
                >
                  Reset
                </button>
              </div>

              <div className="space-y-4 rounded-xl border border-[#ead7c3] bg-white p-4">
                <div>
                  <div className="mb-2 text-xs font-semibold text-[#3d291e]">Sofa Velvet Color</div>
                  <div className="flex flex-wrap gap-2">
                    {SOFA_SWATCHES.map((hex) => (
                      <button
                        key={hex}
                        type="button"
                        onClick={() => onUpdateHomeCustom({ sofaColor: hex })}
                        style={{ backgroundColor: hex }}
                        aria-label={`Sofa color ${hex}`}
                        className={`h-8 w-8 cursor-pointer rounded-full border-2 transition-transform ${
                          worldState.homeCustom.sofaColor === hex
                            ? 'scale-110 border-[#3d291e] ring-2 ring-[#c8624d]'
                            : 'border-white shadow'
                        }`}
                      />
                    ))}
                  </div>
                </div>

                <div>
                  <div className="mb-2 text-xs font-semibold text-[#3d291e]">Living Room Rug</div>
                  <div className="flex flex-wrap gap-2">
                    {RUG_SWATCHES.map((hex) => (
                      <button
                        key={hex}
                        type="button"
                        onClick={() => onUpdateHomeCustom({ rugColor: hex })}
                        style={{ backgroundColor: hex }}
                        aria-label={`Rug color ${hex}`}
                        className={`h-8 w-8 cursor-pointer rounded-full border-2 transition-transform ${
                          worldState.homeCustom.rugColor === hex
                            ? 'scale-110 border-[#3d291e] ring-2 ring-[#c8624d]'
                            : 'border-[#dec7b0] shadow'
                        }`}
                      />
                    ))}
                  </div>
                </div>

                <div>
                  <div className="mb-2 text-xs font-semibold text-[#3d291e]">Interior Wall Tone</div>
                  <div className="flex flex-wrap gap-2">
                    {WALL_SWATCHES.map((hex) => (
                      <button
                        key={hex}
                        type="button"
                        onClick={() => onUpdateHomeCustom({ wallTone: hex })}
                        style={{ backgroundColor: hex }}
                        aria-label={`Wall color ${hex}`}
                        className={`h-8 w-8 cursor-pointer rounded-full border-2 transition-transform ${
                          worldState.homeCustom.wallTone === hex
                            ? 'scale-110 border-[#3d291e] ring-2 ring-[#c8624d]'
                            : 'border-[#dec7b0] shadow'
                        }`}
                      />
                    ))}
                  </div>
                </div>

                <div>
                  <div className="mb-2 text-xs font-semibold text-[#3d291e]">Lighting Mood</div>
                  <div className="grid grid-cols-4 gap-2">
                    {(['warm', 'cool', 'sunset', 'party'] as const).map((mood) => (
                      <button
                        key={mood}
                        type="button"
                        onClick={() => onUpdateHomeCustom({ lightingMood: mood })}
                        className={`cursor-pointer rounded-lg border py-2 text-xs font-semibold capitalize ${
                          worldState.homeCustom.lightingMood === mood
                            ? 'border-[#b95a45] bg-[#c8624d] text-white'
                            : 'border-[#e8d5c0] bg-[#fffaf4] text-[#4d3426]'
                        }`}
                      >
                        {mood}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="mb-2 text-xs font-semibold text-[#3d291e]">Villa Style Theme</div>
                  <div className="grid grid-cols-3 gap-2">
                    {(['cozy', 'minimal', 'festive'] as const).map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => onUpdateHomeCustom({ layoutStyle: st })}
                        className={`cursor-pointer rounded-lg border py-2 text-xs font-semibold capitalize ${
                          worldState.homeCustom.layoutStyle === st
                            ? 'border-[#b95a45] bg-[#c8624d] text-white'
                            : 'border-[#e8d5c0] bg-[#fffaf4] text-[#4d3426]'
                        }`}
                      >
                        {st}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2.5 border-t border-[#f0e0d0] pt-3 text-sm text-[#3c291f]">
                  <label className="flex cursor-pointer items-center justify-between">
                    <span>Golden Fairy Light Garland</span>
                    <input
                      type="checkbox"
                      checked={worldState.homeCustom.showFairylights}
                      onChange={(e) => onUpdateHomeCustom({ showFairylights: e.target.checked })}
                      className="h-4 w-4 accent-[#c8624d]"
                    />
                  </label>
                  <label className="flex cursor-pointer items-center justify-between">
                    <span>Indoor Tropical Villa Plants</span>
                    <input
                      type="checkbox"
                      checked={worldState.homeCustom.showIndoorPlants}
                      onChange={(e) => onUpdateHomeCustom({ showIndoorPlants: e.target.checked })}
                      className="h-4 w-4 accent-[#c8624d]"
                    />
                  </label>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    onGoToZone('house_living', 'rest');
                    onClose();
                  }}
                  className="flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#c8624d] py-2.5 text-xs font-bold text-white hover:bg-[#b55440]"
                >
                  <Home className="h-4 w-4" />
                  Step Inside Living Room to View
                </button>
              </div>
            </div>
          )}

          {/* 3. SUPER AI BRAIN 4.0 STUDIO */}
          {active === 'ai_studio' && (
            <div className="space-y-5">
              {/* Independent Living AI Brains */}
              {worldState.aiBrains && (
                <div className="rounded-xl border border-[#ead7c3] bg-white p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="flex items-center gap-1.5 text-sm font-bold text-[#3d291e]">
                      <Brain className="h-4 w-4 text-[#c8624d]" />
                      Independent Living AI Brains (Day {worldState.worldDayCount || 1})
                    </h3>
                    <span className="text-[11px] font-semibold text-[#866651]">
                      Real-Time Emotions & Goals
                    </span>
                  </div>
                  <div className="grid gap-2.5 sm:grid-cols-2">
                    {(['motka', 'motki', 'choco', 'jaggu'] as CharacterId[]).map((cid) => {
                      const b = worldState.aiBrains?.[cid];
                      if (!b) return null;
                      return (
                        <div
                          key={cid}
                          className="rounded-xl border border-[#ead7c3] bg-[#fffaf4] p-3 text-xs space-y-1.5"
                        >
                          <div className="flex items-center justify-between font-bold text-[#3d291e]">
                            <span className="capitalize">{cid}</span>
                            <span className="rounded bg-[#f5e9dc] px-1.5 py-0.5 text-[10px] text-[#c8624d]">
                              {b.mood}
                            </span>
                          </div>
                          <div className="text-[11px] text-[#5a3d2d]">
                            Goal: <strong>{b.currentGoal}</strong>
                          </div>
                          <div className="text-[11px] italic text-[#7c5d49]">
                            &ldquo;{b.lastThought}&rdquo;
                          </div>
                          <div className="grid grid-cols-3 gap-1 pt-1 text-[10px] text-[#6e503d]">
                            <span>Energy: {Math.round(b.energy)}</span>
                            <span>Curiosity: {Math.round(b.curiosity)}</span>
                            <span>Bond: {Math.round(b.affection)}</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Persistent World Away Timeline */}
              {worldState.awayTimeline && worldState.awayTimeline.length > 0 && (
                <div className="rounded-xl border border-[#e3ceb8] bg-[#fff9ef] p-4 space-y-2">
                  <div className="flex items-center gap-1.5 text-sm font-bold text-[#3d291e]">
                    <Clock className="h-4 w-4 text-[#c8624d]" />
                    While You Were Away — Persistent Living World Log
                  </div>
                  <div className="space-y-1.5">
                    {worldState.awayTimeline.slice(0, 4).map((ev) => (
                      <div
                        key={ev.id}
                        className="rounded-lg border border-[#ead7c3] bg-white px-3 py-2 text-xs text-[#4d3426]"
                      >
                        <strong className="text-[#c8624d]">{ev.title}:</strong> {ev.summary}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Surprise Event Generator */}
              <div className="rounded-xl border border-[#ead7c3] bg-white p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="flex items-center gap-1.5 text-sm font-bold text-[#3d291e]">
                      <Sparkles className="h-4 w-4 text-[#c8624d]" />
                      Dynamic City Surprise Generator
                    </h3>
                    <p className="text-[11px] text-[#866651]">
                      Ask AI to spawn a live event in the Mega City
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={generatingSurprise}
                    onClick={async () => {
                      setGeneratingSurprise(true);
                      try {
                        await onGenerateSurprise();
                      } finally {
                        setGeneratingSurprise(false);
                      }
                    }}
                    className="flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#c8624d] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#b55440] disabled:opacity-60"
                  >
                    {generatingSurprise ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Sparkles className="h-3.5 w-3.5" />
                    )}
                    New Surprise
                  </button>
                </div>

                {worldState.surprises.slice(0, 2).map((s) => (
                  <div
                    key={s.id}
                    className="flex items-start justify-between gap-3 rounded-xl border border-[#e8cfa8] bg-[#fff9ef] p-3"
                  >
                    <div>
                      <div className="text-xs font-bold text-[#3d291e]">
                        {s.title} · {s.titleHi}
                      </div>
                      <p className="mt-0.5 text-[11px] text-[#6e503d]">{s.description}</p>
                      <div className="mt-1 text-[10px] font-semibold text-[#c8624d]">
                        +{s.rewardPts} pts ·{' '}
                        {WORLD_LOCATIONS.find((l) => l.id === s.zone)?.labelEn || s.zone}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        onGoToZone(s.zone, s.activity);
                        onClose();
                      }}
                      className="shrink-0 cursor-pointer rounded-lg bg-[#c8624d] px-2.5 py-1.5 text-[11px] font-semibold text-white"
                    >
                      Go There
                    </button>
                  </div>
                ))}
              </div>

              {/* Dream Sequence Studio */}
              <div className="rounded-xl border border-[#ead7c3] bg-white p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="flex items-center gap-1.5 text-sm font-bold text-[#3d291e]">
                      <Moon className="h-4 w-4 text-[#6d59a8]" />
                      AI Dream Sequence Studio
                    </h3>
                    <p className="text-[11px] text-[#866651]">
                      Generate poetic dreams shaped by Motka &amp; Motki&apos;s saved memories
                    </p>
                  </div>
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      disabled={generatingDream !== null}
                      onClick={async () => {
                        setGeneratingDream('motka');
                        try {
                          await onGenerateDream('motka');
                        } finally {
                          setGeneratingDream(null);
                        }
                      }}
                      className="cursor-pointer rounded-lg border border-[#dec7b0] bg-[#fffaf4] px-2.5 py-1.5 text-xs font-semibold text-[#8f6041] hover:bg-[#f6e8da]"
                    >
                      {generatingDream === 'motka' ? 'Dreaming...' : `${worldState.customMotka.nickname} Dream`}
                    </button>
                    <button
                      type="button"
                      disabled={generatingDream !== null}
                      onClick={async () => {
                        setGeneratingDream('motki');
                        try {
                          await onGenerateDream('motki');
                        } finally {
                          setGeneratingDream(null);
                        }
                      }}
                      className="cursor-pointer rounded-lg border border-[#dec7b0] bg-[#fffaf4] px-2.5 py-1.5 text-xs font-semibold text-[#b35c74] hover:bg-[#f6e8da]"
                    >
                      {generatingDream === 'motki' ? 'Dreaming...' : `${worldState.customMotki.nickname} Dream`}
                    </button>
                  </div>
                </div>

                {worldState.dreams.slice(0, 2).map((d) => (
                  <div key={d.id} className="rounded-xl border border-[#dfd8f0] bg-[#f8f5ff] p-3">
                    <div className="flex items-center justify-between text-xs font-bold text-[#3f316b]">
                      <span>{d.title}</span>
                      <span className="capitalize text-[10px]">{d.dreamer}</span>
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-[#433961]">{d.narrative}</p>
                    <div className="mt-1 text-[10px] text-[#6d59a8]">Scene: {d.sceneCue}</div>
                  </div>
                ))}
              </div>

              {/* Personality Evolution */}
              <div className="rounded-xl border border-[#ead7c3] bg-white p-4 space-y-3">
                <h3 className="flex items-center gap-1.5 text-sm font-bold text-[#3d291e]">
                  <Brain className="h-4 w-4 text-[#c8624d]" />
                  Personality Evolution (Auto-Learned Habits)
                </h3>
                <div className="grid gap-3 sm:grid-cols-2">
                  {(
                    [
                      ['Motka', worldState.evolutionMotka, '#8f6041'],
                      ['Motki', worldState.evolutionMotki, '#b35c74'],
                    ] as const
                  ).map(([label, evo, color]) => (
                    <div key={label} className="rounded-xl border border-[#ead7c3] bg-[#fffaf4] p-3 text-xs space-y-1">
                      <div className="flex items-center justify-between font-bold" style={{ color }}>
                        <span>{label}</span>
                        <span>Lv {evo.evolutionLevel}</span>
                      </div>
                      <div className="text-[11px] text-[#5a3d2d]">Activity: {evo.favoriteActivity}</div>
                      <div className="text-[11px] text-[#5a3d2d]">Food: {evo.favoriteFood}</div>
                      <div className="text-[11px] text-[#5a3d2d]">Hobby: {evo.favoriteHobby}</div>
                      <div className="text-[11px] text-[#866651]">Style: {evo.conversationStyle}</div>
                    </div>
                  ))}
                </div>
              </div>

              {/* All 24 Named City AI Citizens + Autonomous Pets */}
              <div className="rounded-xl border border-[#ead7c3] bg-white p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="flex items-center gap-1.5 text-sm font-bold text-[#3d291e]">
                    <UserCheck className="h-4 w-4 text-[#c8624d]" />
                    All {CITY_NPCS.length} AI City Citizens (Tap in 3D or Talk Here)
                  </h3>
                  <input
                    type="text"
                    value={npcFilter}
                    onChange={(e) => setNpcFilter(e.target.value)}
                    placeholder="Filter citizens..."
                    className="rounded-lg border border-[#dec7b0] bg-[#fffaf4] px-2.5 py-1 text-xs"
                  />
                </div>
                <div className="grid max-h-72 grid-cols-1 gap-2 overflow-y-auto pr-1 sm:grid-cols-2">
                  {filteredNpcs.map((npc) => (
                    <div
                      key={npc.id}
                      className="flex items-center justify-between gap-2 rounded-xl border border-[#ead7c3] bg-[#fffaf4] p-2.5"
                    >
                      <div className="min-w-0">
                        <div className="truncate text-xs font-bold text-[#3d291e]">
                          {npc.name} ({npc.nameHi})
                        </div>
                        <div className="truncate text-[11px] text-[#7c5d49]">{npc.occupation}</div>
                        <div className="truncate text-[10px] text-[#9b7a63]">{npc.scheduleNote}</div>
                        {worldState.npcMemoryNotes[npc.id] && (
                          <div className="truncate text-[10px] text-[#c8624d]">
                            Remembers: {worldState.npcMemoryNotes[npc.id]}
                          </div>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => onOpenNpcChat(npc)}
                        className="shrink-0 cursor-pointer rounded-lg bg-[#c8624d] px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-[#b55440]"
                      >
                        Talk
                      </button>
                    </div>
                  ))}
                </div>

                <div className="border-t border-[#f0e0d0] pt-3">
                  <div className="mb-2 flex items-center gap-1.5 text-xs font-bold text-[#3d291e]">
                    <Dog className="h-3.5 w-3.5 text-[#c8624d]" />
                    Living 3D Pets Roaming the World
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    {WORLD_PETS.map((pet) => (
                      <div
                        key={pet.id}
                        className="rounded-lg border border-[#ead7c3] bg-[#fffaf4] px-3 py-2 text-[11px]"
                      >
                        <div className="font-bold text-[#3d291e]">{pet.name}</div>
                        <div className="text-[#866651] capitalize">
                          {pet.activity} · {pet.zone.replace('_', ' ')}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 4. MISSIONS & ACHIEVEMENTS */}
          {active === 'missions' && (
            <div className="space-y-5">
              <div className="flex items-center justify-between rounded-xl border border-[#dfb899] bg-[#fff1e2] p-4">
                <div className="flex items-center gap-2.5">
                  <Trophy className="h-6 w-6 text-[#c8624d]" />
                  <div>
                    <div className="text-sm font-bold text-[#3d291e]">
                      World Score: <span className="font-mono-num">{worldState.playerPoints} pts</span>
                    </div>
                    <div className="text-[11px] text-[#7c5d49]">
                      Visited {worldState.visitedZones.length} zones · {worldState.photosTaken} photos
                    </div>
                  </div>
                </div>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      onGoToZone('stadium', 'cricket');
                      onClose();
                    }}
                    className="cursor-pointer rounded-lg bg-[#c8624d] px-3 py-1.5 text-xs font-semibold text-white"
                  >
                    Play Cricket
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onGoToZone('park', 'badminton');
                      onClose();
                    }}
                    className="cursor-pointer rounded-lg border border-[#dec7b0] bg-white px-3 py-1.5 text-xs font-semibold text-[#5a3d2d]"
                  >
                    Badminton
                  </button>
                </div>
              </div>

              <div className="space-y-2.5">
                <h3 className="flex items-center gap-1.5 text-xs font-bold text-[#5a3d2d]">
                  <Compass className="h-3.5 w-3.5 text-[#c8624d]" />
                  Active Missions
                </h3>
                {worldState.missions.map((m) => {
                  const pct = Math.min(100, Math.round((m.progress / Math.max(1, m.target)) * 100));
                  return (
                    <div
                      key={m.id}
                      className={`rounded-xl border p-3.5 ${
                        m.completed
                          ? 'border-[#b7dfb7] bg-[#f2fbf2]'
                          : 'border-[#ead7c3] bg-white'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <div className="text-xs font-bold text-[#3d291e]">
                            {m.title} · {m.titleHi}
                          </div>
                          <div className="text-[11px] text-[#7c5d49]">{m.description}</div>
                        </div>
                        <span className="font-mono-num shrink-0 rounded-md bg-[#f5e9dc] px-2 py-1 text-[11px] font-bold text-[#c8624d]">
                          +{m.rewardPts}
                        </span>
                      </div>
                      <div className="mt-2 flex items-center gap-2">
                        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#ead7c3]">
                          <div
                            className={`h-full transition-all ${
                              m.completed ? 'bg-[#3b945e]' : 'bg-[#c8624d]'
                            }`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <span className="font-mono-num text-[11px] font-semibold text-[#5a3d2d]">
                          {Math.min(m.progress, m.target)}/{m.target}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="space-y-2">
                <h3 className="flex items-center gap-1.5 text-xs font-bold text-[#5a3d2d]">
                  <Award className="h-3.5 w-3.5 text-[#c8624d]" />
                  Achievements ({worldState.achievements.filter((a) => a.unlocked).length}/
                  {worldState.achievements.length})
                </h3>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {worldState.achievements.map((a) => (
                    <div
                      key={a.id}
                      className={`flex items-start gap-2.5 rounded-xl border p-3 ${
                        a.unlocked
                          ? 'border-[#e8cfa8] bg-[#fff9ef]'
                          : 'border-[#ead7c3] bg-white opacity-70'
                      }`}
                    >
                      {a.unlocked ? (
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#3b945e]" />
                      ) : (
                        <Shield className="mt-0.5 h-4 w-4 shrink-0 text-[#c0a28a]" />
                      )}
                      <div>
                        <div className="text-xs font-bold text-[#3d291e]">{a.title}</div>
                        <div className="text-[11px] text-[#7c5d49]">{a.description}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

interface NpcChatModalProps {
  npc: NpcProfile | null;
  memoryNote: string;
  timeOfDay: string;
  playerName?: string;
  onClose: () => void;
  onMemoryUpdated: (npcId: string, note: string) => void;
  onSpeakNpcReply?: (npc: NpcProfile, replyText: string) => void;
}

export const NpcChatModal: React.FC<NpcChatModalProps> = ({
  npc,
  memoryNote,
  timeOfDay,
  playerName = 'User',
  onClose,
  onMemoryUpdated,
  onSpeakNpcReply,
}) => {
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [listening, setListening] = useState(false);
  const [messages, setMessages] = useState<Array<{ who: string; text: string }>>([]);

  useEffect(() => {
    if (npc) {
      setMessages([
        {
          who: npc.name,
          text: memoryNote
            ? `नमस्ते ${playerName}! मुझे याद है: ${memoryNote}`
            : `नमस्ते ${playerName}! मैं ${npc.name} (${npc.occupation}) हूँ। बोलिए या लिखिए, आज क्या बात है?`,
        },
      ]);
    }
    setListening(false);
  }, [npc, memoryNote, playerName]);

  if (!npc) return null;

  const sendMessageText = async (rawMsg: string) => {
    const msg = rawMsg.trim();
    if (!msg || loading) return;
    setInput('');
    setMessages((prev) => [...prev, { who: playerName || 'You', text: msg }]);
    setLoading(true);
    try {
      const res = await safeFetchJson<{ reply?: string; updatedMemory?: string }>(
        '/api/npc/chat',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            npcName: npc.name,
            occupation: npc.occupation,
            personality: npc.personality,
            memoryNote,
            userMessage: `${playerName}: ${msg}`,
            timeOfDay,
          }),
        },
        14000,
      );
      if (res.ok && res.data?.reply) {
        setMessages((prev) => [...prev, { who: npc.name, text: res.data!.reply! }]);
        onSpeakNpcReply?.(npc, res.data.reply);
      } else {
        const localReply = `नमस्ते ${playerName || 'Boss'}! मैं ${npc.name} (${npc.occupation}) हूँ — "${msg}" सुनकर बहुत अच्छा लगा! हमारे शहर और मेले में घूमते रहिए!`;
        setMessages((prev) => [...prev, { who: npc.name, text: localReply }]);
        onSpeakNpcReply?.(npc, localReply);
      }
      if (res.ok && res.data?.updatedMemory) {
        onMemoryUpdated(npc.id, res.data.updatedMemory);
      }
    } catch {
      const fallback = `नमस्ते ${playerName || 'Boss'}! अभी थोड़ा काम कर रहा हूँ — बताओ क्या मदद करूँ?`;
      setMessages((prev) => [...prev, { who: npc.name, text: fallback }]);
      onSpeakNpcReply?.(npc, fallback);
    } finally {
      setLoading(false);
    }
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    await sendMessageText(input);
  };

  const handleVoiceTalk = () => {
    const SpeechRec =
      (window as unknown as {
        SpeechRecognition?: new () => {
          lang: string;
          interimResults: boolean;
          maxAlternatives: number;
          onresult: ((ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
          onerror: (() => void) | null;
          onend: (() => void) | null;
          start: () => void;
          stop: () => void;
        };
        webkitSpeechRecognition?: new () => {
          lang: string;
          interimResults: boolean;
          maxAlternatives: number;
          onresult: ((ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
          onerror: (() => void) | null;
          onend: (() => void) | null;
          start: () => void;
          stop: () => void;
        };
      }).SpeechRecognition ||
      (window as unknown as {
        webkitSpeechRecognition?: new () => {
          lang: string;
          interimResults: boolean;
          maxAlternatives: number;
          onresult: ((ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
          onerror: (() => void) | null;
          onend: (() => void) | null;
          start: () => void;
          stop: () => void;
        };
      }).webkitSpeechRecognition;

    if (!SpeechRec || listening || loading) return;
    try {
      const rec = new SpeechRec();
      rec.lang = 'hi-IN';
      rec.interimResults = false;
      rec.maxAlternatives = 1;
      setListening(true);
      rec.onresult = (ev) => {
        const spoken = ev.results?.[0]?.[0]?.transcript?.trim();
        setListening(false);
        if (spoken) {
          void sendMessageText(spoken);
        }
      };
      rec.onerror = () => setListening(false);
      rec.onend = () => setListening(false);
      rec.start();
    } catch {
      setListening(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#231812]/55 p-4"
      onClick={onClose}
    >
      <div
        className="flex w-full max-w-md flex-col rounded-2xl border border-[#e3ceb8] bg-[#fff8f0] text-[#34241b] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#ead7c3] px-5 py-3.5">
          <div>
            <h3 className="flex items-center gap-1.5 font-display text-base font-bold text-[#3d291e]">
              <MessageCircle className="h-4 w-4 text-[#c8624d]" />
              {npc.name} · {npc.nameHi}
            </h3>
            <p className="text-[11px] text-[#866651]">
              {npc.occupation} · {npc.scheduleNote}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close NPC chat"
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-[#e3ceb8] bg-white text-[#5a3d2d]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-64 space-y-2.5 overflow-y-auto p-4">
          {messages.map((m, idx) => {
            const isSelf = m.who === (playerName || 'You');
            return (
              <div
                key={idx}
                className={`rounded-xl px-3.5 py-2 text-xs leading-relaxed ${
                  isSelf
                    ? 'ml-6 bg-[#c8624d] text-white'
                    : 'mr-6 border border-[#ead7c3] bg-white text-[#34241b]'
                }`}
              >
                <div className="mb-0.5 flex items-center justify-between gap-2 text-[10px] font-bold opacity-80">
                  <span>{m.who}</span>
                  {!isSelf && onSpeakNpcReply && (
                    <button
                      type="button"
                      onClick={() => onSpeakNpcReply(npc, m.text)}
                      title="Listen in Voice"
                      className="cursor-pointer rounded p-0.5 text-[#c8624d] hover:bg-[#f6e8da]"
                    >
                      <Volume2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
                <div>{m.text}</div>
              </div>
            );
          })}
        </div>

        <form onSubmit={(e) => void handleSend(e)} className="flex items-center gap-1.5 border-t border-[#ead7c3] p-3">
          <button
            type="button"
            onClick={handleVoiceTalk}
            disabled={loading}
            title="Speak to NPC (Hindi/Hinglish/English)"
            className={`flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl border transition-colors ${
              listening
                ? 'animate-pulse border-[#dc2626] bg-[#dc2626] text-white'
                : 'border-[#dec7b0] bg-white text-[#c8624d] hover:bg-[#f6e8da]'
            }`}
          >
            {listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
          </button>
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={listening ? 'सुन रहे हैं... बोलिए' : 'बोलें या लिखें (Hindi/Hinglish/English)...'}
            className="flex-1 rounded-xl border border-[#dec7b0] bg-white px-3 py-2 text-xs text-[#34241b] focus:border-[#c8624d] focus:outline-none"
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="cursor-pointer rounded-xl bg-[#c8624d] px-3.5 py-2 text-xs font-semibold text-white disabled:opacity-50"
          >
            {loading ? '...' : 'Send'}
          </button>
        </form>
      </div>
    </div>
  );
};
