/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  Activity,
  BookHeart,
  Brain,
  Camera,
  ChevronDown,
  ChevronLeft,
  ChevronUp,
  Circle,
  Cloud,
  CloudFog,
  CloudLightning,
  CloudRain,
  CloudSnow,
  Film,
  Fish,
  Flag,
  Gamepad2,
  Heart,
  Keyboard,
  Map as MapIcon,
  Maximize2,
  Menu,
  MessageSquare,
  MessageSquareOff,
  Mic,
  MicOff,
  Minimize2,
  Palette,
  Pause,
  Play,
  RotateCw,
  Send,
  Settings,
  Sliders,
  SlidersHorizontal,
  Smartphone,
  Snowflake,
  Sparkles,
  Square,
  Sun,
  Sunset,
  Swords,
  Trophy,
  Tv,
  Users,
  Video,
  Volume2,
  VolumeX,
  Wind,
  X,
} from 'lucide-react';
import { DashboardModal, type DashboardAction } from './components/DashboardModal';
import { Drawers, type DrawerType } from './components/Drawers';
import { OfflineIndicator, PWAInstallButton } from './components/PWAControls';
import { SmartMiniTvModal } from './components/SmartMiniTvModal';
import { ExploreActionPad, TacticalMinimap } from './components/TacticalMinimap';
import { TitleScreen } from './components/TitleScreen';
import { NpcChatModal, V4StudioDrawers, type MultiplayerTab, type V4DrawerType } from './components/V4StudioDrawers';
import {
  VIRTUAL_PHONE_CONTACTS,
  VirtualPhoneOverlay,
  type VirtualActiveCall,
  type VirtualPhoneAppId,
} from './components/VirtualPhoneOverlay';
import { VoiceUniverseDrawer } from './components/VoiceUniverseDrawer';
import {
  ACTIVITY_META,
  CAMERA_MODES,
  CITY_NPCS,
  createDefaultPlayerProfile,
  DEFAULT_AI_BRAINS,
  DEFAULT_AVATAR_CONFIG,
  DEFAULT_CUSTOM_CONTROLS,
  DEFAULT_VOICE_SETTINGS,
  detectVoiceMood,
  EMOTION_META,
  NPC_VOICE_MAP,
  OFFLINE_SCRIPTS,
  VOICE_MOOD_META,
  WEATHER_OPTIONS,
  WORLD_LOCATIONS,
} from './data/catalog';
import { auth, signInWithGoogle, signOutUser } from './firebase';
import { LivingWorldEngine } from './scene/LivingWorldEngine';
import { CozyAudioEngine } from './services/audioEngine';
import {
  deleteCloudSave,
  loadWorldFromCloud,
  saveWorldToCloud,
  syncUserProfile,
} from './services/cloudSave';
import { executeSafeDeviceAction, setVirtualPhoneBridge } from './services/deviceBridge';
import { MultiplayerClient, type MultiplayerStatus } from './services/multiplayerClient';
import {
  createSquadGroup,
  joinSquadGroupById,
  lookupPlayerByTag,
  publishPlayerTag,
  respondFriendRequest,
  sendFriendRequest,
  sendPrivateMessage,
  sendSquadGroupMessage,
  subscribeFriendships,
  subscribePrivateMessages,
  subscribeSquadGroups,
  subscribeSquadMessages,
} from './services/socialService';
import {
  clearWorldState,
  evolveAiBrain,
  loadWorldState,
  normalizeWeather,
  resolveCurrentTimeOfDay,
  saveWorldState,
} from './services/storage';
import { WebRtcVoiceManager } from './services/webrtcVoice';
import type {
  ActivityId,
  AutonomousResponse,
  AvatarCustomization,
  AwayTimelineEvent,
  CameraPreset,
  CharacterCustomization,
  CharacterId,
  CityEventKind,
  ConversationCategory,
  CustomVoiceCommand,
  DialogueTurn,
  DreamSequence,
  Emotion,
  FriendRecord,
  GameMode,
  GraphicsQuality,
  HeroVehicleVariant,
  HomeControlAction,
  HomeCustomConfig,
  HudTelemetry,
  InputMode,
  MemoryPrivacySettings,
  MultiplayerRole,
  MultiplayerRoomState,
  NpcProfile,
  PersistedWorldState,
  PersonalityTraits,
  PlayerProfile,
  SmartTvState,
  SquadGroup,
  SurpriseEvent,
  TaskPlanSnapshot,
  TimeOfDay,
  VoiceCommanderAction,
  VoiceMood,
  VoiceRoutine,
  VoiceSettings,
  VoiceShortcutSuggestion,
  VoiceSpeakerProfile,
  WeatherType,
  WorldSettings,
  ZoneId,
} from './types/world';
import {
  runAiCommander,
  type GameActionExecutors,
} from './voice/aiCommander';
import { TaskPlanner } from './voice/taskPlanner';
import { ContextualMemoryManager, VoiceLearningTracker } from './voice/voiceContext';
import {
  VoiceInputManager,
  watchMicPermissionState,
  type MicPermissionState,
  type VoiceStatusSnapshot,
} from './voice/voiceInputManager';

const QUICK_PROMPTS = [
  'आज क्या कर रहे हो?',
  'चलो दोनों डांस करो!',
  'मोटकी को एक प्यारी बात बोलो',
  'Tell me a funny joke',
];

export default function App() {
  const canvasHostRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<LivingWorldEngine | null>(null);
  const audioRef = useRef<CozyAudioEngine | null>(null);

  const [worldState, setWorldState] = useState<PersistedWorldState>(() => loadWorldState());
  const worldStateRef = useRef<PersistedWorldState>(worldState);
  worldStateRef.current = worldState;

  const [screen, setScreen] = useState<'title' | 'playing'>('title');
  const [gameMode, setGameMode] = useState<GameMode>('auto');
  const [inputMode, setInputMode] = useState<InputMode>('typing');
  const [dockCollapsed, setDockCollapsed] = useState(true);
  const [menuOpen, setMenuOpen] = useState(false);
  const [toolsMenuOpen, setToolsMenuOpen] = useState(false);
  const [customizingControls, setCustomizingControls] = useState(false);
  const [cameraMenuOpen, setCameraMenuOpen] = useState(false);
  const [activeCameraMode, setActiveCameraMode] = useState<CameraPreset>('movie');
  const [drawer, setDrawer] = useState<DrawerType>(null);
  const [v4Drawer, setV4Drawer] = useState<V4DrawerType | null>(null);
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [cloudStatus, setCloudStatus] = useState<string | null>(null);
  const [activeNpc, setActiveNpc] = useState<NpcProfile | null>(null);
  const [smartTvState, setSmartTvState] = useState<SmartTvState>({
    open: false,
    mode: 'youtube',
    query: 'Motka Motki Hindi cartoon',
  });
  const [mpStatus, setMpStatus] = useState<MultiplayerStatus>('disconnected');
  const [mpRoom, setMpRoom] = useState<MultiplayerRoomState | null>(null);
  const [mpRole, setMpRole] = useState<MultiplayerRole>('motka');
  const [mpTab, setMpTab] = useState<MultiplayerTab>('room');
  const [rtcActive, setRtcActive] = useState(false);
  const [rtcMuted, setRtcMuted] = useState(false);
  const [rtcLocalSpeaking, setRtcLocalSpeaking] = useState(false);
  const [friends, setFriends] = useState<FriendRecord[]>([]);
  const [squads, setSquads] = useState<SquadGroup[]>([]);
  const mpClientRef = useRef<MultiplayerClient | null>(null);
  const webrtcRef = useRef<WebRtcVoiceManager | null>(null);
  const rtcMutedRef = useRef(false);
  const rtcLocalSpeakingRef = useRef(false);
  const isRemoteUpdateRef = useRef(false);
  const lastCloudSigRef = useRef('');

  const [activeTurn, setActiveTurn] = useState<{
    speaker: CharacterId | 'npc';
    npcId?: string;
    text: string;
    emotion: Emotion;
    voiceMood: VoiceMood;
  } | null>(null);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isThinking, setIsThinking] = useState(false);
  const [previewingVoice, setPreviewingVoice] = useState<string | null>(null);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [typedText, setTypedText] = useState('');
  const [exploreActive, setExploreActive] = useState(false);
  const [hudTelemetry, setHudTelemetry] = useState<HudTelemetry | null>(null);
  const [isTouchDevice] = useState(() =>
    typeof window !== 'undefined' && ('ontouchstart' in window || navigator.maxTouchPoints > 0),
  );
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [virtualPhone, setVirtualPhone] = useState<'off' | 'portrait' | 'landscape'>('off');
  const [virtualPhoneApp, setVirtualPhoneApp] = useState<VirtualPhoneAppId>('game');
  const [virtualPhoneRecentsOpen, setVirtualPhoneRecentsOpen] = useState(false);
  const [virtualPhoneRecentApps, setVirtualPhoneRecentApps] = useState<
    Exclude<VirtualPhoneAppId, 'home'>[]
  >(['game']);
  const [virtualPhoneActiveCall, setVirtualPhoneActiveCall] =
    useState<VirtualActiveCall | null>(null);
  const [virtualPhoneBrowserUrl, setVirtualPhoneBrowserUrl] = useState(
    'https://en.m.wikipedia.org/wiki/Main_Page',
  );
  const [virtualPhoneYoutubeQuery, setVirtualPhoneYoutubeQuery] = useState(
    'Motka Motki cartoon hindi',
  );

  // Voice Universe 5.0 state
  const [voiceDrawerOpen, setVoiceDrawerOpen] = useState(false);
  const [micConsentOpen, setMicConsentOpen] = useState(false);
  const [pendingMicAfterConsent, setPendingMicAfterConsent] = useState(false);
  const [micPermissionState, setMicPermissionState] = useState<MicPermissionState>('unknown');
  const [micPermissionError, setMicPermissionError] = useState<string | null>(null);
  const [voiceActionFeedback, setVoiceActionFeedback] = useState<string | null>(null);
  const [isWorldPaused, setIsWorldPaused] = useState(false);
  const [canUndoRoutine, setCanUndoRoutine] = useState(false);
  const [taskPlan, setTaskPlan] = useState<TaskPlanSnapshot | null>(null);
  const [shortcutSuggestions, setShortcutSuggestions] = useState<VoiceShortcutSuggestion[]>([]);
  const [voiceStatus, setVoiceStatus] = useState<VoiceStatusSnapshot>({
    active: false,
    recording: false,
    transcribing: false,
    stage: 'idle',
    vadLevel: 0,
    wakeWordArmed: false,
    interimText: '',
  });
  const voiceOverrideUntilRef = useRef(0);
  const manualHoldRef = useRef(false);
  const voiceManagerRef = useRef<VoiceInputManager | null>(null);
  const taskPlannerRef = useRef<TaskPlanner | null>(null);
  const contextMemoryRef = useRef<ContextualMemoryManager>(new ContextualMemoryManager());
  const learningTrackerRef = useRef<VoiceLearningTracker>(new VoiceLearningTracker());
  const handleVoiceTranscriptRef = useRef<(transcript: string) => void>(() => {});
  const isWorldPausedRef = useRef(isWorldPaused);
  isWorldPausedRef.current = isWorldPaused;
  const routineUndoSnapshotRef = useRef<{
    zone: ZoneId;
    activity: ActivityId;
    motkaZone: ZoneId;
    motkiZone: ZoneId;
    cameraPreset: CameraPreset;
  } | null>(null);

  if (!taskPlannerRef.current) {
    taskPlannerRef.current = new TaskPlanner((snap) => {
      if (mountedRef.current) setTaskPlan(snap);
    });
  }

  const [timeOfDay, setTimeOfDay] = useState<TimeOfDay>(() =>
    resolveCurrentTimeOfDay(worldState.settings.timeMode),
  );
  const [weather, setWeather] = useState<WeatherType>(() =>
    worldState.settings.weatherMode === 'auto'
      ? 'sunny'
      : normalizeWeather(worldState.settings.weatherMode),
  );

  const autoTimerRef = useRef<number | null>(null);
  const sequenceAbortRef = useRef(0);
  const mountedRef = useRef(true);
  const screenRef = useRef(screen);
  screenRef.current = screen;
  const gameModeRef = useRef(gameMode);
  gameModeRef.current = gameMode;
  const timeRef = useRef(timeOfDay);
  timeRef.current = timeOfDay;
  const weatherRef = useRef(weather);
  weatherRef.current = weather;
  const busyRef = useRef(false);
  const ttsCooldownUntilRef = useRef(0);
  const lastOfflineIdxRef = useRef(-1);
  const prefetchedSceneRef = useRef<Promise<AutonomousResponse | null> | null>(null);

  const applyProgressUpdate = useCallback(
    (
      prev: PersistedWorldState,
      opts: {
        zoneVisited?: ZoneId;
        activityStarted?: ActivityId;
        photoIncrement?: number;
        npcTalked?: boolean;
        surpriseTriggered?: boolean;
        homeDesigned?: boolean;
        dreamCreated?: boolean;
        playerChatted?: boolean;
      },
    ): PersistedWorldState => {
      const visitedZones =
        opts.zoneVisited && !prev.visitedZones.includes(opts.zoneVisited)
          ? [...prev.visitedZones, opts.zoneVisited].slice(-45)
          : prev.visitedZones;
      const photosTaken = prev.photosTaken + (opts.photoIncrement || 0);
      let bonusPts = 0;

      const missions = prev.missions.map((m) => {
        let nextProgress = m.progress;
        if (m.id === 'm_cricket' && opts.activityStarted === 'cricket') {
          nextProgress = Math.max(nextProgress, 1);
        } else if (m.id === 'm_photo' && opts.photoIncrement) {
          nextProgress = photosTaken;
        } else if (m.id === 'm_explore_zones') {
          nextProgress = visitedZones.length;
        } else if (m.id === 'm_npc_chat' && opts.npcTalked) {
          nextProgress = nextProgress + 1;
        } else if (m.id === 'm_surprise' && opts.surpriseTriggered) {
          nextProgress = Math.max(nextProgress, 1);
        }
        const nowDone = nextProgress >= m.target;
        if (nowDone && !m.completed) bonusPts += m.rewardPts;
        return { ...m, progress: nextProgress, completed: m.completed || nowDone };
      });

      const achievements = prev.achievements.map((a) => {
        if (a.unlocked) return a;
        let shouldUnlock = false;
        if (a.id === 'ach_first_chat' && opts.playerChatted) shouldUnlock = true;
        if (a.id === 'ach_world_explorer' && visitedZones.length >= 5) shouldUnlock = true;
        if (
          a.id === 'ach_cricket_star' &&
          (opts.activityStarted === 'cricket' || opts.activityStarted === 'badminton')
        ) {
          shouldUnlock = true;
        }
        if (a.id === 'ach_home_designer' && opts.homeDesigned) shouldUnlock = true;
        if (a.id === 'ach_dream_weaver' && opts.dreamCreated) shouldUnlock = true;
        if (a.id === 'ach_social_butterfly' && opts.npcTalked) shouldUnlock = true;
        if (!shouldUnlock) return a;
        bonusPts += 50;
        return { ...a, unlocked: true, unlockedAt: Date.now() };
      });

      return {
        ...prev,
        visitedZones,
        photosTaken,
        missions,
        achievements,
        playerPoints: prev.playerPoints + bonusPts,
      };
    },
    [],
  );

  // Persist world state locally whenever it changes
  useEffect(() => {
    saveWorldState(worldState);
  }, [worldState]);

  // Firebase Auth listener + initial Cloud Profile + Personal ID + Social subscriptions
  useEffect(() => {
    let unsubFriends: (() => void) | null = null;
    let unsubSquads: (() => void) | null = null;

    const unsub = onAuthStateChanged(auth, async (user) => {
      setAuthUser(user);
      setAuthReady(true);
      unsubFriends?.();
      unsubFriends = null;
      unsubSquads?.();
      unsubSquads = null;

      if (user && user.emailVerified) {
        const curProfile = worldStateRef.current.playerProfile || createDefaultPlayerProfile(user.displayName || 'Boss');
        const nextProfile: PlayerProfile = {
          ...curProfile,
          displayName:
            curProfile.displayName === 'Boss' && user.displayName
              ? user.displayName
              : curProfile.displayName,
        };
        setWorldState((prev) => ({ ...prev, playerProfile: nextProfile }));

        unsubFriends = subscribeFriendships(user.uid, setFriends);
        unsubSquads = subscribeSquadGroups(user.uid, setSquads);

        try {
          await syncUserProfile(
            user,
            mpRole,
            worldStateRef.current.memoryPrivacy.cloudSyncEnabled,
            nextProfile,
          );
          await publishPlayerTag(user, nextProfile);
          setCloudStatus('Synced');
        } catch {
          setCloudStatus('Auth active');
        }
      } else {
        setCloudStatus(null);
      }
    });
    return () => {
      unsub();
      unsubFriends?.();
      unsubSquads?.();
    };
  }, [mpRole]);

  // Debounced auto Cloud Save (respects quota & privacy opt-out)
  useEffect(() => {
    if (!authReady || !authUser || !authUser.emailVerified) return;
    if (!worldState.memoryPrivacy.cloudSyncEnabled) return;
    const sig = JSON.stringify({
      b: worldState.bondScore,
      p: worldState.playerPoints,
      ph: worldState.photosTaken,
      z: worldState.activeZone,
      a: worldState.activeActivity,
      h: worldState.homeCustom,
      vz: worldState.visitedZones.length,
      mc: worldState.memoriesMotka.length + worldState.memoriesMotki.length + worldState.sharedMemories.length,
    });
    if (sig === lastCloudSigRef.current) return;

    const timer = window.setTimeout(() => {
      void saveWorldToCloud(authUser, worldStateRef.current)
        .then((saved) => {
          if (saved) {
            lastCloudSigRef.current = sig;
            setCloudStatus('Cloud saved');
          }
        })
        .catch(() => {
          setCloudStatus('Cloud retry pending');
        });
    }, 8000);
    return () => window.clearTimeout(timer);
  }, [
    authReady,
    authUser,
    worldState.bondScore,
    worldState.playerPoints,
    worldState.photosTaken,
    worldState.activeZone,
    worldState.activeActivity,
    worldState.homeCustom,
    worldState.visitedZones.length,
    worldState.memoriesMotka.length,
    worldState.memoriesMotki.length,
    worldState.sharedMemories.length,
    worldState.memoryPrivacy.cloudSyncEnabled,
  ]);

  // Initialize WebRTC Live Voice Mesh Manager
  useEffect(() => {
    const rtc = new WebRtcVoiceManager({
      onSpeakingChange: (localSpk, peerIds) => {
        rtcLocalSpeakingRef.current = localSpk;
        setRtcLocalSpeaking(localSpk);
        engineRef.current?.setVoiceSpeakingPeers(localSpk, new Set(peerIds));
        mpClientRef.current?.sendVoiceState(localSpk, rtcMutedRef.current);
      },
    });
    webrtcRef.current = rtc;
    return () => {
      rtc.dispose();
      webrtcRef.current = null;
    };
  }, []);

  // Live WebSocket Multiplayer Client setup & room state sync
  useEffect(() => {
    const client = new MultiplayerClient({
      onStatus: setMpStatus,
      onRoomState: (room) => {
        setMpRoom(room);
        const myCid = mpClientRef.current?.getClientId() ?? null;
        engineRef.current?.applyRemoteMultiplayerState(room.members, myCid);

        if (myCid && webrtcRef.current?.isActive()) {
          const remoteIds = room.members
            .filter((m) => m.clientId !== myCid)
            .map((m) => m.clientId);
          void webrtcRef.current.syncPeers(remoteIds, myCid, (to, sigType, payload) => {
            mpClientRef.current?.sendRtcSignal(to, sigType, payload);
          });
        }

        const cur = worldStateRef.current;
        if (
          room.activeZone !== cur.activeZone ||
          room.activeActivity !== cur.activeActivity
        ) {
          isRemoteUpdateRef.current = true;
          engineRef.current?.setActivityAndZone(
            room.activeActivity,
            room.activeZone,
          );
          setWorldState((prev) => ({
            ...prev,
            activeZone: room.activeZone,
            activeActivity: room.activeActivity,
            motkaZone: room.activeZone,
            motkiZone: room.activeZone,
          }));
          window.setTimeout(() => {
            isRemoteUpdateRef.current = false;
          }, 120);
        }
      },
      onRtcSignal: (sig) => {
        void webrtcRef.current?.handleSignal(sig);
      },
      onDmRelay: (dm) => {
        setVoiceActionFeedback(`Private DM from ${dm.fromName}: ${dm.text.slice(0, 60)}`);
      },
      onLeftRoom: () => {
        setMpRoom(null);
        webrtcRef.current?.stopMic();
        setRtcActive(false);
        setRtcMuted(false);
      },
      onError: (msg) => setErrorBanner(msg),
    });
    mpClientRef.current = client;
    return () => {
      client.dispose();
      mpClientRef.current = null;
    };
  }, []);

  // Broadcast local multiplayer pose + customizable 3D avatar every 200ms while connected
  useEffect(() => {
    if (!mpRoom || mpStatus !== 'connected') return;
    const id = window.setInterval(() => {
      const pose = engineRef.current?.getLocalMultiplayerPose(mpRole);
      const prof = worldStateRef.current.playerProfile;
      if (pose) {
        mpClientRef.current?.sendPlayerState({
          ...pose,
          name: prof?.displayName || authUser?.displayName || 'Player',
          playerTag: prof?.playerTag,
          avatar: prof?.avatar,
          isSpeaking: rtcLocalSpeakingRef.current,
          isMuted: rtcMutedRef.current,
        });
      }
    }, 200);
    return () => window.clearInterval(id);
  }, [mpRoom?.roomCode, mpStatus, mpRole, authUser?.displayName]);

  // Persistent Server World Clock & Away Simulation sync
  useEffect(() => {
    let alive = true;
    const syncBoot = async () => {
      try {
        const res = await fetch('/api/world/persistent');
        if (!res.ok || !alive) return;
        const data = (await res.json()) as {
          worldDayCount?: number;
          offlineSummary?: string;
          awayTimeline?: AwayTimelineEvent[];
        };
        if (data.worldDayCount || data.offlineSummary || data.awayTimeline?.length) {
          setWorldState((prev) => ({
            ...prev,
            worldDayCount: Math.max(prev.worldDayCount || 1, data.worldDayCount || 1),
            offlineSummary: prev.offlineSummary || data.offlineSummary,
            awayTimeline:
              data.awayTimeline && data.awayTimeline.length > 0
                ? [...data.awayTimeline, ...(prev.awayTimeline || [])].slice(0, 10)
                : prev.awayTimeline,
          }));
        }
      } catch {
        // Offline safe
      }
    };
    void syncBoot();

    const saveTick = () => {
      const cur = worldStateRef.current;
      void fetch('/api/world/persistent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        keepalive: true,
        body: JSON.stringify({
          activeZone: cur.activeZone,
          activeActivity: cur.activeActivity,
          moodMotka: cur.moodMotka,
          moodMotki: cur.moodMotki,
          weather: weatherRef.current,
          timeOfDay: timeRef.current,
          worldDayCount: cur.worldDayCount || 1,
          aiBrains: cur.aiBrains,
        }),
      }).catch(() => {});
    };

    const interval = window.setInterval(saveTick, 45000);
    window.addEventListener('beforeunload', saveTick);
    return () => {
      alive = false;
      window.clearInterval(interval);
      window.removeEventListener('beforeunload', saveTick);
    };
  }, []);

  // Mount Three.js engine & CozyAudioEngine ONCE
  useEffect(() => {
    mountedRef.current = true;
    const host = canvasHostRef.current;
    if (!host) return;

    const audio = new CozyAudioEngine();
    audioRef.current = audio;

    const engine = new LivingWorldEngine(host, {
      onPickCharacter: (id) => {
        audioRef.current?.playSfx('pop');
        if (screenRef.current === 'title') {
          audioRef.current?.unlock();
          engine.setTitleMode(false);
          setScreen('playing');
        }
        const nextMode: GameMode =
          id === 'motka'
            ? 'talk_motka'
            : id === 'motki'
            ? 'talk_motki'
            : id === 'choco'
            ? 'talk_choco'
            : 'talk_jaggu';
        setGameMode(nextMode);
        setActiveCameraMode(id);
        engine.setCameraPreset(id);
        setDockCollapsed(false);
      },
      onPickNpc: (npcId: string) => {
        audioRef.current?.playSfx('pop');
        const found = CITY_NPCS.find((n) => n.id === npcId) || CITY_NPCS[0];
        setActiveNpc(found);
      },
      onPickPlayerAvatar: () => {
        audioRef.current?.playSfx('pop');
        setDrawer(null);
        setV4Drawer('multiplayer');
        setMpTab('avatar');
      },
      onPickZone: (zone: ZoneId) => {
        audioRef.current?.playSfx(
          zone === 'railway_station' || zone === 'airport' ? 'announcement' : 'chime',
        );
        const map: Record<ZoneId, ActivityId> = {
          meadow: 'walk_together',
          house: 'rest',
          house_living: 'rest',
          house_bedroom: 'sleep',
          house_kitchen: 'cook',
          house_dining: 'eat_food',
          house_guest: 'rest',
          house_bathroom: 'rest',
          house_gaming: 'gaming',
          house_music: 'music_jam',
          house_library: 'read_book',
          house_cinema: 'watch_tv',
          house_pool: 'swim_pool',
          house_rooftop: 'garden_talk',
          house_garage: 'drive_car',
          tea_rug: 'drink_coffee',
          park: 'badminton',
          city_skyline: 'walk_together',
          restaurant: 'eat_food',
          hotel: 'rest',
          mall: 'shop_mall',
          hospital: 'walk_together',
          university: 'study',
          railway_station: 'train_ride',
          airport: 'photo_shoot',
          petrol_station: 'drive_car',
          village: 'walk_together',
          cinema: 'watch_tv',
          amusement_park: 'mela_ride',
          stadium: 'cricket',
          boxing_ring: 'boxing',
          race_track: 'racing',
          parking_building: 'drive_car',
          pond_pier: 'fishing',
          beach: 'beach_chill',
          waterfall: 'photo_shoot',
          forest: 'walk_together',
          garden_bench: 'sing',
          cook_corner: 'cook',
          tv_nook: 'watch_tv',
          road: 'drive_car',
        };
        const act = map[zone] || 'walk_together';
        engine.setActivityAndZone(act, zone);
        if (!isRemoteUpdateRef.current) {
          mpClientRef.current?.sendWorldAction({ activeZone: zone, activeActivity: act });
        }
        setWorldState((prev) =>
          applyProgressUpdate(
            {
              ...prev,
              activeActivity: act,
              activeZone: zone,
              motkaZone: zone,
              motkiZone: zone,
              activityHistory: [
                {
                  id: `zone-${Date.now()}`,
                  activity: act,
                  zone,
                  summary: ACTIVITY_META[act].summary,
                  participants: ['motka', 'motki'] as CharacterId[],
                  timestamp: Date.now(),
                },
                ...prev.activityHistory,
              ].slice(0, 60),
            },
            { zoneVisited: zone, activityStarted: act },
          ),
        );
      },
      onThunder: () => {
        audioRef.current?.playSfx('thunder');
      },
      onJump: () => {
        audioRef.current?.unlock();
        audioRef.current?.playSfx('jump');
      },
      onHorn: () => {
        audioRef.current?.unlock();
        audioRef.current?.playSfx('horn');
      },
      onPickup: () => {
        audioRef.current?.unlock();
        audioRef.current?.playSfx('pickup');
      },
      onStunt: () => {
        audioRef.current?.unlock();
        audioRef.current?.playSfx('stunt');
      },
      onDriveState: (driving) => {
        if (!driving) {
          audioRef.current?.updateEngineAudio(false, 0, false);
        }
      },
      onOpenSmartTv: () => {
        audioRef.current?.playSfx('chime');
        setSmartTvState((prev) => ({ ...prev, open: true }));
      },
    });
    engine.setLipSyncGetter(() => audio.getLipSync());
    engine.setTitleMode(true);
    engine.setActivityAndZone(
      worldStateRef.current.activeActivity,
      worldStateRef.current.activeZone,
      worldStateRef.current.motkaZone,
      worldStateRef.current.motkiZone,
    );
    engine.setMoods(
      worldStateRef.current.moodMotka,
      worldStateRef.current.moodMotki,
      worldStateRef.current.moodChoco,
      worldStateRef.current.moodJaggu,
    );
    engine.setCustomizations(worldStateRef.current.customMotka, worldStateRef.current.customMotki);
    engine.setGraphicsSettings(
      worldStateRef.current.settings.graphicsQuality,
      worldStateRef.current.settings.resolutionScale,
      worldStateRef.current.settings.batterySaver,
    );
    engine.setCustomizationDetails({
      cameraFov: worldStateRef.current.settings.cameraFov ?? 46,
      characterScale: worldStateRef.current.settings.characterScale ?? 1,
      walkSpeedScale: worldStateRef.current.settings.walkSpeedScale ?? 1,
      crowdDensity: worldStateRef.current.settings.crowdDensity ?? 'medium',
      trafficDensity: worldStateRef.current.settings.trafficDensity ?? 'busy',
      detailLevel: worldStateRef.current.settings.detailLevel ?? 'ultra_rich',
      shadowDetail: worldStateRef.current.settings.shadowDetail ?? 'crisp',
      worldExposure: worldStateRef.current.settings.worldExposure ?? 0.88,
      bloomEnabled: worldStateRef.current.settings.bloomEnabled ?? true,
      dofEnabled: worldStateRef.current.settings.dofEnabled ?? false,
    });
    engine.applyPackVisibility(worldStateRef.current.settings.installedPacks);
    engine.setHeroVehicleVariant(worldStateRef.current.settings.heroVehicle || 'sports');
    engine.applyHomeCustomization(worldStateRef.current.homeCustom);
    const bootProfile = worldStateRef.current.playerProfile || createDefaultPlayerProfile('Boss');
    engine.setLocalPlayerProfile(
      bootProfile.displayName,
      bootProfile.playerTag,
      bootProfile.avatar || DEFAULT_AVATAR_CONFIG,
      true,
    );
    audio.setConfig({
      volume: worldStateRef.current.settings.masterVolume,
      musicEnabled: worldStateRef.current.settings.musicEnabled,
      sfxEnabled: worldStateRef.current.settings.sfxEnabled,
      ambienceEnabled: worldStateRef.current.settings.soundAmbienceEnabled ?? true,
    });
    engineRef.current = engine;

    return () => {
      mountedRef.current = false;
      sequenceAbortRef.current++;
      if (autoTimerRef.current) window.clearTimeout(autoTimerRef.current);
      engine.dispose();
      audio.dispose();
      engineRef.current = null;
      audioRef.current = null;
    };
  }, []);

  // Sync audio & engine visual settings
  useEffect(() => {
    audioRef.current?.setConfig({
      volume: worldState.settings.masterVolume,
      musicEnabled: worldState.settings.musicEnabled,
      sfxEnabled: worldState.settings.sfxEnabled,
      ambienceEnabled: worldState.settings.soundAmbienceEnabled ?? true,
    });
    engineRef.current?.setGraphicsSettings(
      worldState.settings.graphicsQuality,
      worldState.settings.resolutionScale,
      worldState.settings.batterySaver,
    );
  }, [
    worldState.settings.masterVolume,
    worldState.settings.musicEnabled,
    worldState.settings.sfxEnabled,
    worldState.settings.soundAmbienceEnabled,
    worldState.settings.batterySaver,
    worldState.settings.graphicsQuality,
    worldState.settings.resolutionScale,
  ]);

  // Sync modular downloadable pack visibility & hero garage vehicle in real time
  useEffect(() => {
    engineRef.current?.applyPackVisibility(worldState.settings.installedPacks);
  }, [worldState.settings.installedPacks]);

  useEffect(() => {
    engineRef.current?.setHeroVehicleVariant(worldState.settings.heroVehicle || 'sports');
  }, [worldState.settings.heroVehicle]);

  useEffect(() => {
    engineRef.current?.applyHomeCustomization(worldState.homeCustom);
  }, [worldState.homeCustom]);

  useEffect(() => {
    const p = worldState.playerProfile;
    if (!p) return;
    engineRef.current?.setLocalPlayerProfile(
      p.displayName,
      p.playerTag,
      p.avatar || DEFAULT_AVATAR_CONFIG,
      true,
    );
  }, [worldState.playerProfile]);

  // Sync live world realism, crowd density, FOV, character scale, exposure, HDR bloom, and Movie DOF
  useEffect(() => {
    engineRef.current?.setCustomizationDetails({
      cameraFov: worldState.settings.cameraFov ?? 46,
      characterScale: worldState.settings.characterScale ?? 1,
      walkSpeedScale: worldState.settings.walkSpeedScale ?? 1,
      crowdDensity: worldState.settings.crowdDensity ?? 'medium',
      trafficDensity: worldState.settings.trafficDensity ?? 'busy',
      detailLevel: worldState.settings.detailLevel ?? 'ultra_rich',
      shadowDetail: worldState.settings.shadowDetail ?? 'crisp',
      worldExposure: worldState.settings.worldExposure ?? 0.88,
      bloomEnabled: worldState.settings.bloomEnabled ?? true,
      dofEnabled: worldState.settings.dofEnabled ?? false,
    });
  }, [
    worldState.settings.cameraFov,
    worldState.settings.characterScale,
    worldState.settings.walkSpeedScale,
    worldState.settings.crowdDensity,
    worldState.settings.trafficDensity,
    worldState.settings.detailLevel,
    worldState.settings.shadowDetail,
    worldState.settings.worldExposure,
    worldState.settings.bloomEnabled,
    worldState.settings.dofEnabled,
  ]);

  // Live GTA/PUBG HUD Telemetry & Engine Sound Polling (~10 Hz while playing)
  useEffect(() => {
    if (screen !== 'playing') return;
    const poll = () => {
      const t = engineRef.current?.getHudTelemetry() ?? null;
      setHudTelemetry(t);
      if (t) {
        audioRef.current?.updateEngineAudio(t.isDriving, t.speedKmh, t.isBoosting);
      }
    };
    poll();
    const id = window.setInterval(poll, 100);
    return () => {
      window.clearInterval(id);
      audioRef.current?.updateEngineAudio(false, 0, false);
    };
  }, [screen]);

  // Keep WebGL aspect ratio sharp whenever the game viewport size (%) changes
  useEffect(() => {
    const raf = window.requestAnimationFrame(() => {
      window.dispatchEvent(new Event('resize'));
    });
    return () => window.cancelAnimationFrame(raf);
  }, [worldState.settings.gameScalePct]);

  useEffect(() => {
    engineRef.current?.setCustomizations(worldState.customMotka, worldState.customMotki);
  }, [worldState.customMotka, worldState.customMotki]);

  useEffect(() => {
    const resolvedTime = resolveCurrentTimeOfDay(worldState.settings.timeMode);
    setTimeOfDay(resolvedTime);
  }, [worldState.settings.timeMode]);

  useEffect(() => {
    if (worldState.settings.weatherMode !== 'auto') {
      setWeather(normalizeWeather(worldState.settings.weatherMode));
    }
  }, [worldState.settings.weatherMode]);

  // Automatic weather drift when in auto mode
  useEffect(() => {
    const id = window.setInterval(() => {
      const s = worldStateRef.current.settings;
      if (s.timeMode === 'auto') {
        setTimeOfDay(resolveCurrentTimeOfDay('auto'));
      }
      if (s.weatherMode === 'auto' && Math.random() < 0.25) {
        const opts: WeatherType[] = [
          'sunny',
          'sunny',
          'cloudy',
          'wind',
          'sunset',
          'light_rain',
          'heavy_rain',
          'thunderstorm',
          'fog',
          'winter',
          'snowfall',
        ];
        setWeather(opts[Math.floor(Math.random() * opts.length)]);
      }
    }, 60000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    engineRef.current?.setEnvironment(timeOfDay, weather);
    const anyRain =
      weather === 'rain' ||
      weather === 'light_rain' ||
      weather === 'heavy_rain' ||
      weather === 'thunderstorm';
    const heavy = weather === 'heavy_rain' || weather === 'thunderstorm';
    audioRef.current?.updateWeatherAmbience(anyRain, heavy);
  }, [timeOfDay, weather]);

  useEffect(() => {
    engineRef.current?.setMoods(
      worldState.moodMotka,
      worldState.moodMotki,
      worldState.moodChoco,
      worldState.moodJaggu,
    );
  }, [worldState.moodMotka, worldState.moodMotki, worldState.moodChoco, worldState.moodJaggu]);

  useEffect(() => {
    engineRef.current?.setMovieMode(gameMode === 'movie');
    if (gameMode === 'movie') {
      setActiveCameraMode('movie');
    }
  }, [gameMode]);

  // Fetch one synthesized WAV clip using the character's or NPC's Voice Identity
  const fetchVoiceClip = useCallback(
    async (turn: {
      speaker: CharacterId | 'npc';
      npcId?: string;
      text: string;
      emotion: Emotion;
      voiceMood: VoiceMood;
      voiceStyle?: string;
    }): Promise<string | null> => {
      const s = worldStateRef.current;
      if (Date.now() < ttsCooldownUntilRef.current) return null;
      const npcVoice = turn.npcId ? NPC_VOICE_MAP[turn.npcId]?.voiceId : undefined;
      const voiceId =
        turn.speaker === 'npc'
          ? npcVoice || 'Orus'
          : turn.speaker === 'motka'
          ? s.customMotka.voiceId
          : turn.speaker === 'motki'
          ? s.customMotki.voiceId
          : turn.speaker === 'choco'
          ? s.customChoco?.voiceId || 'Puck'
          : s.customJaggu?.voiceId || 'Orus';
      const controller = new AbortController();
      const timeoutId = window.setTimeout(() => controller.abort(), 14000);
      try {
        const ttsRes = await fetch('/api/tts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            text: turn.text,
            speaker: turn.speaker,
            npcId: turn.npcId,
            emotion: turn.emotion,
            voiceMood: turn.voiceMood,
            voiceStyle: turn.voiceStyle || '',
            voiceId,
            language: s.settings.languagePref,
          }),
        });
        if (ttsRes.status === 429) {
          ttsCooldownUntilRef.current = Date.now() + 3 * 60 * 1000;
          setErrorBanner('AI voice daily limit reached — Motka & Motki will keep talking smoothly with subtitles.');
          return null;
        }
        if (!ttsRes.ok) return null;
        const data = (await ttsRes.json()) as { audioBase64?: string };
        return data.audioBase64 || null;
      } catch {
        return null;
      } finally {
        window.clearTimeout(timeoutId);
      }
    },
    [],
  );

  // Play a sequence of dialogue turns with pre-fetched dual AI & NPC voices
  const playTurnSequence = useCallback(
    async (
      turns: Array<{
        speaker: CharacterId | 'npc';
        npcId?: string;
        text: string;
        emotion: Emotion;
        voiceMood?: VoiceMood;
        voiceStyle?: string;
      }>,
      category?: ConversationCategory,
    ) => {
      const runId = ++sequenceAbortRef.current;
      audioRef.current?.stopSpeaking();

      const resolvedTurns = turns.map((t) => ({
        ...t,
        voiceMood: t.voiceMood || detectVoiceMood(t.text, t.emotion, category),
      }));

      // Start pre-fetching ALL turns' TTS clips in parallel so speakers never pause mid-conversation!
      const shouldSpeak = () =>
        worldStateRef.current.settings.voiceEnabled && navigator.onLine && Date.now() >= ttsCooldownUntilRef.current;
      const clipPromises: Array<Promise<string | null> | null> = resolvedTurns.map((t) =>
        shouldSpeak() ? fetchVoiceClip(t) : null,
      );

      for (let i = 0; i < resolvedTurns.length; i++) {
        const turn = resolvedTurns[i];
        if (!mountedRef.current || sequenceAbortRef.current !== runId) return;

        const currentAudioPromise = clipPromises[i];

        setActiveTurn({
          speaker: turn.speaker,
          npcId: turn.npcId,
          text: turn.text,
          emotion: turn.emotion,
          voiceMood: turn.voiceMood,
        });

        setWorldState((prev) => {
          const npcName = turn.npcId
            ? CITY_NPCS.find((n) => n.id === turn.npcId)?.name || 'City Friend'
            : 'City Friend';
          const newEntry: DialogueTurn = {
            id: `t-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            speaker: turn.speaker === 'npc' ? 'motka' : turn.speaker,
            text: turn.speaker === 'npc' ? `[${npcName}]: ${turn.text}` : turn.text,
            emotion: turn.emotion,
            voiceMood: turn.voiceMood,
            category,
            timestamp: Date.now(),
          };
          return {
            ...prev,
            moodMotka: turn.speaker === 'motka' ? turn.emotion : prev.moodMotka,
            moodMotki: turn.speaker === 'motki' ? turn.emotion : prev.moodMotki,
            moodChoco: turn.speaker === 'choco' ? turn.emotion : prev.moodChoco,
            moodJaggu: turn.speaker === 'jaggu' ? turn.emotion : prev.moodJaggu,
            conversationHistory: [...prev.conversationHistory, newEntry].slice(-120),
          };
        });

        const sNow = worldStateRef.current;
        const voiceOsNow = sNow.settings.voiceOs || DEFAULT_VOICE_SETTINGS;
        const activeProf = (sNow.voiceProfiles || []).find((p) => p.id === voiceOsNow.activeProfileId);
        const custom =
          turn.speaker === 'motka'
            ? sNow.customMotka
            : turn.speaker === 'motki'
            ? sNow.customMotki
            : turn.speaker === 'choco'
            ? sNow.customChoco || sNow.customMotka
            : sNow.customJaggu || sNow.customMotka;
        const speed = Math.min(
          1.35,
          Math.max(
            0.7,
            (turn.speaker === 'npc' ? 1.0 : custom.voiceRate) *
              (voiceOsNow.speechSpeed ?? 1.0) *
              (activeProf?.speechSpeed ?? 1.0),
          ),
        );
        const pitch = Math.min(
          1.2,
          Math.max(0.8, (voiceOsNow.voicePitch ?? 1.0) * (activeProf?.voicePitch ?? 1.0)),
        );
        const vol = Math.min(
          1.0,
          Math.max(0.1, (turn.speaker === 'npc' ? 0.95 : custom.voiceVolume ?? 1.0) * (voiceOsNow.voiceVolume ?? 0.95)),
        );

        if (shouldSpeak()) {
          try {
            setIsSpeaking(true);
            voiceManagerRef.current?.setAgentSpeaking(true);
            const audioBase64 = currentAudioPromise ? await currentAudioPromise : null;
            if (sequenceAbortRef.current === runId) {
              await audioRef.current?.playVoiceWav(
                audioBase64 || '',
                turn.speaker,
                speed,
                vol,
                turn.text,
                pitch,
              );
            }
          } finally {
            voiceManagerRef.current?.setAgentSpeaking(false);
            if (sequenceAbortRef.current === runId) setIsSpeaking(false);
          }
        } else {
          voiceManagerRef.current?.setAgentSpeaking(true);
          try {
            audioRef.current?.playVoiceWav('', turn.speaker, speed, vol, turn.text, pitch);
            await new Promise((r) =>
              window.setTimeout(r, Math.min(3500, Math.max(1900, turn.text.length * 58))),
            );
          } finally {
            voiceManagerRef.current?.setAgentSpeaking(false);
          }
        }

        if (sequenceAbortRef.current !== runId) return;
        await new Promise((r) => window.setTimeout(r, 450));
      }
    },
    [fetchVoiceClip],
  );

  // One-tap emotional voice preview from Character Settings Voice Studio
  const handlePreviewVoice = useCallback(
    async (speaker: CharacterId, mood: VoiceMood) => {
      audioRef.current?.unlock();
      const key = `${speaker}:${mood}`;
      setPreviewingVoice(key);
      setErrorBanner(null);
      sequenceAbortRef.current++;
      audioRef.current?.stopSpeaking();

      const meta = VOICE_MOOD_META[mood];
      const text =
        speaker === 'motka'
          ? meta.sampleMotka
          : speaker === 'motki'
          ? meta.sampleMotki
          : speaker === 'choco'
          ? 'बॉस और दोस्तों! चोको और जग्गू हर मस्ती के लिए तैयार हैं!'
          : 'अरे वाह बॉस! आज मेले के ड्रैगन झूले, बॉक्सिंग रिंग या रेसिंग ट्रैक पर चलें?';
      const emotion: Emotion =
        mood === 'Angry'
          ? 'Angry'
          : mood === 'Sad'
          ? 'Sad'
          : mood === 'Romantic'
          ? 'Shy'
          : mood === 'Caring'
          ? 'Caring'
          : mood === 'Surprise'
          ? 'Surprised'
          : mood === 'Funny' || mood === 'Laughing'
          ? 'Playful'
          : 'Happy';

      try {
        setActiveTurn({ speaker, text, emotion, voiceMood: mood });
        setWorldState((prev) => ({
          ...prev,
          moodMotka: speaker === 'motka' ? emotion : prev.moodMotka,
          moodMotki: speaker === 'motki' ? emotion : prev.moodMotki,
          moodChoco: speaker === 'choco' ? emotion : prev.moodChoco,
          moodJaggu: speaker === 'jaggu' ? emotion : prev.moodJaggu,
        }));
        const audioBase64 = await fetchVoiceClip({ speaker, text, emotion, voiceMood: mood });
        if (audioBase64) {
          const custom =
            speaker === 'motka'
              ? worldStateRef.current.customMotka
              : speaker === 'motki'
              ? worldStateRef.current.customMotki
              : speaker === 'choco'
              ? worldStateRef.current.customChoco || worldStateRef.current.customMotka
              : worldStateRef.current.customJaggu || worldStateRef.current.customMotka;
          setIsSpeaking(true);
          voiceManagerRef.current?.setAgentSpeaking(true);
          await audioRef.current?.playVoiceWav(
            audioBase64,
            speaker,
            custom.voiceRate,
            custom.voiceVolume ?? 1.0,
            text,
          );
        } else {
          setErrorBanner('Could not synthesize voice preview right now.');
        }
      } finally {
        voiceManagerRef.current?.setAgentSpeaking(false);
        setIsSpeaking(false);
        setPreviewingVoice(null);
      }
    },
    [fetchVoiceClip],
  );

  // Autonomous Life Cycle step
  const runAutonomousStep = useCallback(
    async (forcedCategory?: ConversationCategory, forcedActivity?: ActivityId) => {
      if (busyRef.current || !mountedRef.current) return;
      if (
        !forcedCategory &&
        !forcedActivity &&
        (Date.now() < voiceOverrideUntilRef.current || manualHoldRef.current)
      ) {
        return;
      }
      busyRef.current = true;
      setIsThinking(true);
      setErrorBanner(null);

      try {
        const s = worldStateRef.current;

        const pickFallbackScript = () => {
          let idx = Math.floor(Math.random() * OFFLINE_SCRIPTS.length);
          if (OFFLINE_SCRIPTS.length > 1 && idx === lastOfflineIdxRef.current) {
            idx = (idx + 1) % OFFLINE_SCRIPTS.length;
          }
          lastOfflineIdxRef.current = idx;
          return OFFLINE_SCRIPTS[idx];
        };

        const runFallbackScene = async (note: string) => {
          const script = pickFallbackScript();
          const act = forcedActivity || script.activity;
          const zone = ACTIVITY_META[act].zone;
          engineRef.current?.setActivityAndZone(act, zone);
          setWorldState((prev) => ({
            ...prev,
            activeActivity: act,
            activeZone: zone,
            motkaZone: zone,
            motkiZone: zone,
            activityHistory: [
              {
                id: `off-${Date.now()}`,
                activity: act,
                zone,
                summary: `${ACTIVITY_META[act].summary} (${note})`,
                participants: ['motka', 'motki'] as CharacterId[],
                timestamp: Date.now(),
              },
              ...prev.activityHistory,
            ].slice(0, 60),
          }));
          await playTurnSequence(script.turns, forcedCategory || script.category);
        };

        const fetchAutonomousPayload = async (
          cat?: ConversationCategory,
          act?: ActivityId,
        ): Promise<AutonomousResponse | null> => {
          const cur = worldStateRef.current;
          const res = await fetch('/api/chat/autonomous', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              timeOfDay: timeRef.current,
              weather: weatherRef.current,
              activeActivity: act || cur.activeActivity,
              activeZone: act ? ACTIVITY_META[act].zone : cur.activeZone,
              moodMotka: cur.moodMotka,
              moodMotki: cur.moodMotki,
              moodChoco: cur.moodChoco,
              moodJaggu: cur.moodJaggu,
              bondScore: cur.bondScore,
              category: cat,
              pairFocus:
                cat === 'sweet_love' || act === 'propose' || act === 'hold_hands'
                  ? 'motka_motki'
                  : act === 'boxing' || act === 'racing'
                  ? 'choco_jaggu'
                  : 'all',
              languagePref: cur.settings.languagePref,
              recentHistory: cur.conversationHistory.slice(-10),
              memoriesMotka: cur.memoriesMotka.slice(-6),
              memoriesMotki: cur.memoriesMotki.slice(-6),
              sharedMemories: cur.sharedMemories.slice(-4),
              personalityMotka: cur.personalityMotka,
              personalityMotki: cur.personalityMotki,
              evolutionMotka: cur.evolutionMotka,
              evolutionMotki: cur.evolutionMotki,
              surprises: cur.surprises.slice(0, 2),
              nameMotka: cur.customMotka.name,
              nameMotki: cur.customMotki.name,
              nameChoco: cur.customChoco?.name || 'चोको',
              nameJaggu: cur.customJaggu?.name || 'जग्गू',
              aiBrains: cur.aiBrains,
              playerProfile: cur.playerProfile,
            }),
          });
          if (!res.ok) return null;
          return (await res.json()) as AutonomousResponse;
        };

        // Offline-only graceful simulation
        if (!navigator.onLine) {
          await runFallbackScene('offline mode');
          return;
        }

        // Reuse already-prefetched next conversation so there is ZERO wait between scenes!
        let data: AutonomousResponse | null = null;
        if (!forcedCategory && !forcedActivity && prefetchedSceneRef.current) {
          const pending = prefetchedSceneRef.current;
          prefetchedSceneRef.current = null;
          data = await pending;
        }
        if (!data) {
          data = await fetchAutonomousPayload(forcedCategory, forcedActivity);
        }

        if (!data || !Array.isArray(data.turns) || data.turns.length === 0) {
          await runFallbackScene('fallback');
          return;
        }

        const nextAct = forcedActivity || data.suggestedActivity || s.activeActivity;
        const nextZone = forcedActivity
          ? ACTIVITY_META[forcedActivity].zone
          : data.suggestedZone || ACTIVITY_META[nextAct].zone;
        const nextMotkaZone = forcedActivity ? nextZone : data.motkaZone || nextZone;
        const nextMotkiZone = forcedActivity ? nextZone : data.motkiZone || nextZone;

        engineRef.current?.setActivityAndZone(nextAct, nextZone, nextMotkaZone, nextMotkiZone);

        setWorldState((prev) => {
          const nextBond = Math.min(100, Math.max(0, prev.bondScore + (data.bondDelta || 0)));
          const memKind = data.memoryKind || 'moment';
          const allowMem = prev.memoryPrivacy.recordMemories;
          const memoriesMotka =
            allowMem && data.newMemoryMotka
              ? [
                  ...prev.memoriesMotka,
                  {
                    id: `mm-${Date.now()}`,
                    owner: 'motka' as const,
                    text: data.newMemoryMotka,
                    kind: memKind,
                    emotion: data.turns[0]?.emotion || 'Happy',
                    importance: 3,
                    timestamp: Date.now(),
                  },
                ].slice(-40)
              : prev.memoriesMotka;

          const memoriesMotki =
            allowMem && data.newMemoryMotki
              ? [
                  ...prev.memoriesMotki,
                  {
                    id: `mf-${Date.now()}`,
                    owner: 'motki' as const,
                    text: data.newMemoryMotki,
                    kind: memKind,
                    emotion: data.turns[data.turns.length - 1]?.emotion || 'Happy',
                    importance: 3,
                    timestamp: Date.now(),
                  },
                ].slice(-40)
              : prev.memoriesMotki;

          const nextMins = prev.totalMinutesTogether + 1;
          const evoLv = Math.max(1, 1 + Math.floor(nextMins / 12));
          let updatedBrains = prev.aiBrains || structuredClone(DEFAULT_AI_BRAINS);
          for (const t of data.turns) {
            if (t.speaker === 'motka' || t.speaker === 'motki' || t.speaker === 'choco' || t.speaker === 'jaggu') {
              updatedBrains = evolveAiBrain(
                updatedBrains,
                t.speaker,
                t.emotion,
                data.activitySummary || nextAct,
                t.text.slice(0, 120),
              );
            }
          }

          return applyProgressUpdate(
            {
              ...prev,
              bondScore: nextBond,
              activeActivity: nextAct,
              activeZone: nextZone,
              motkaZone: nextMotkaZone,
              motkiZone: nextMotkiZone,
              memoriesMotka,
              memoriesMotki,
              evolutionMotka: { ...prev.evolutionMotka, evolutionLevel: evoLv },
              evolutionMotki: { ...prev.evolutionMotki, evolutionLevel: evoLv },
              aiBrains: updatedBrains,
              totalMinutesTogether: nextMins,
              activityHistory: [
                {
                  id: `act-${Date.now()}`,
                  activity: nextAct,
                  zone: nextZone,
                  summary: data.activitySummary || ACTIVITY_META[nextAct].summary,
                  participants: ['motka', 'motki'] as CharacterId[],
                  timestamp: Date.now(),
                },
                ...prev.activityHistory,
              ].slice(0, 60),
            },
            { zoneVisited: nextZone, activityStarted: nextAct },
          );
        });

        // Start pre-fetching the NEXT scene in the background while the current scene plays!
        if (
          (gameModeRef.current === 'auto' || gameModeRef.current === 'movie') &&
          navigator.onLine &&
          !prefetchedSceneRef.current
        ) {
          prefetchedSceneRef.current = fetchAutonomousPayload().catch(() => null);
        }

        await playTurnSequence(data.turns, data.category);
      } catch {
        setErrorBanner('Network glitch — continuing smooth conversation.');
      } finally {
        busyRef.current = false;
        if (mountedRef.current) setIsThinking(false);
      }
    },
    [playTurnSequence],
  );

  // Automatic Life scheduler (runs while screen==='playing' && (gameMode==='auto' || gameMode==='movie') && !isWorldPaused)
  useEffect(() => {
    if (autoTimerRef.current) {
      window.clearTimeout(autoTimerRef.current);
      autoTimerRef.current = null;
    }
    if (screen !== 'playing' || isWorldPaused || (gameMode !== 'auto' && gameMode !== 'movie')) return;

    let cancelled = false;
    const schedule = (delayMs: number) => {
      autoTimerRef.current = window.setTimeout(async () => {
        if (cancelled || isWorldPausedRef.current) return;
        if (!document.hidden) {
          await runAutonomousStep();
        }
        if (!cancelled && !isWorldPausedRef.current) {
          const paceMs = Math.max(1, worldStateRef.current.settings.autoPaceSeconds) * 1000;
          schedule(paceMs);
        }
      }, delayMs);
    };

    // Start first lively exchange immediately right after pressing Start Game!
    schedule(0);
    return () => {
      cancelled = true;
      if (autoTimerRef.current) {
        window.clearTimeout(autoTimerRef.current);
        autoTimerRef.current = null;
      }
    };
  }, [screen, gameMode, isWorldPaused, runAutonomousStep]);

  // Global helpers for Voice Commander 5.0 & Manual UI
  const setPausedGame = useCallback((paused: boolean) => {
    setIsWorldPaused(paused);
    engineRef.current?.setPaused(paused);
    if (paused) {
      sequenceAbortRef.current++;
      audioRef.current?.stopSpeaking();
      voiceManagerRef.current?.setAgentSpeaking(false);
      setIsSpeaking(false);
    }
  }, []);

  const takeWorldPhoto = useCallback((): boolean => {
    audioRef.current?.unlock();
    audioRef.current?.playSfx('photo');
    const dataUrl = engineRef.current?.capturePhotoSnapshot();
    if (!dataUrl) return false;
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = `motka-motki-${Date.now()}.png`;
    link.click();
    setWorldState((prev) => applyProgressUpdate(prev, { photoIncrement: 1 }));
    return true;
  }, [applyProgressUpdate]);

  const applyVoiceSettingUpdate = useCallback(
    (key: NonNullable<VoiceCommanderAction['settingKey']>, value: string) => {
      const v = value.toLowerCase();
      if (key === 'weather') {
        const w = normalizeWeather(v as WeatherType);
        setWeather(w);
        setWorldState((prev) => ({
          ...prev,
          settings: { ...prev.settings, weatherMode: w },
        }));
      } else if (key === 'timeOfDay') {
        const t: TimeOfDay =
          v === 'morning' || v === 'afternoon' || v === 'evening' || v === 'night'
            ? v
            : 'evening';
        setTimeOfDay(t);
        setWorldState((prev) => ({
          ...prev,
          settings: { ...prev.settings, timeMode: t },
        }));
      } else if (key === 'languagePref') {
        const lang: WorldSettings['languagePref'] =
          v === 'hindi' || v === 'hinglish' || v === 'english' ? v : 'auto';
        setWorldState((prev) => ({
          ...prev,
          settings: { ...prev.settings, languagePref: lang },
        }));
      } else if (key === 'subtitles') {
        const show = v !== 'false' && v !== 'off';
        setWorldState((prev) => ({
          ...prev,
          settings: { ...prev.settings, showSubtitles: show },
        }));
      } else if (key === 'voiceEnabled') {
        const on = v !== 'false' && v !== 'off';
        setWorldState((prev) => ({
          ...prev,
          settings: { ...prev.settings, voiceEnabled: on },
        }));
      } else if (key === 'musicEnabled') {
        const on = v !== 'false' && v !== 'off';
        setWorldState((prev) => ({
          ...prev,
          settings: { ...prev.settings, musicEnabled: on },
        }));
      } else if (key === 'graphicsQuality') {
        const q: GraphicsQuality =
          v === 'low' || v === 'medium' || v === 'high' || v === 'ultra' ? v : 'high';
        setWorldState((prev) => ({
          ...prev,
          settings: { ...prev.settings, graphicsQuality: q },
        }));
      }
    },
    [],
  );

  // Initialize modular VoiceInputManager ONCE and keep callbacks fresh via ref
  useEffect(() => {
    const mgr = new VoiceInputManager({
      onStatusChange: (status) => {
        if (mountedRef.current) setVoiceStatus(status);
      },
      onVoiceActivityStart: () => {
        sequenceAbortRef.current++;
        audioRef.current?.stopSpeaking();
        voiceManagerRef.current?.setAgentSpeaking(false);
        if (mountedRef.current) setIsSpeaking(false);
      },
      onTranscriptReady: (transcript) => {
        handleVoiceTranscriptRef.current(transcript);
      },
      onError: (message) => {
        if (mountedRef.current) setErrorBanner(message);
      },
      onPermissionChange: (perm) => {
        if (!mountedRef.current) return;
        setMicPermissionState(perm);
        if (perm === 'granted') {
          setMicPermissionError(null);
        }
      },
      onPermissionDenied: (detail) => {
        if (!mountedRef.current) return;
        setMicPermissionError(detail);
        setMicConsentOpen(true);
      },
    });
    voiceManagerRef.current = mgr;
    const stopPermWatch = watchMicPermissionState((perm) => {
      if (!mountedRef.current) return;
      setMicPermissionState(perm);
      if (perm === 'granted') {
        setMicPermissionError(null);
      }
    });
    return () => {
      stopPermWatch();
      mgr.dispose();
      voiceManagerRef.current = null;
    };
  }, []);

  // Keep VoiceInputManager configured with live settings
  useEffect(() => {
    const voiceOs = worldState.settings.voiceOs || DEFAULT_VOICE_SETTINGS;
    voiceManagerRef.current?.configure({
      mode: voiceOs.listeningMode,
      wakeWord: voiceOs.wakeWord,
      sensitivity: voiceOs.micSensitivity,
      noiseSuppression: voiceOs.noiseSuppression,
      interruptOnSpeech: voiceOs.interruptOnSpeech,
      language: worldState.settings.languagePref,
    });
  }, [worldState.settings.voiceOs, worldState.settings.languagePref]);

  const updateVoiceOsSettings = useCallback((patch: Partial<VoiceSettings>) => {
    setWorldState((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        voiceOs: { ...(prev.settings.voiceOs || DEFAULT_VOICE_SETTINGS), ...patch },
      },
    }));
  }, []);

  const disableMicNow = useCallback(
    (revokeConsent = false) => {
      voiceManagerRef.current?.disableMicrophone();
      if (revokeConsent) {
        updateVoiceOsSettings({ micConsentGranted: false });
      }
    },
    [updateVoiceOsSettings],
  );

  const requestNativeMicPermission = useCallback(async () => {
    audioRef.current?.unlock();
    setErrorBanner(null);
    const result = await voiceManagerRef.current?.requestMicAccessExplicitly();
    if (!result) return false;
    setMicPermissionState(result.state);
    if (result.granted) {
      setMicPermissionError(null);
      updateVoiceOsSettings({ micConsentGranted: true });
      return true;
    }
    if (result.errorMessage) {
      setMicPermissionError(result.errorMessage);
      setMicConsentOpen(true);
    }
    return false;
  }, [updateVoiceOsSettings]);

  const startVoiceCaptureWithConsentCheck = useCallback(async () => {
    audioRef.current?.unlock();
    setErrorBanner(null);
    const voiceOs = worldStateRef.current.settings.voiceOs || DEFAULT_VOICE_SETTINGS;
    if (
      !voiceOs.micConsentGranted ||
      micPermissionState === 'denied' ||
      micPermissionState === 'unsupported'
    ) {
      setPendingMicAfterConsent(true);
      setMicConsentOpen(true);
      return;
    }
    sequenceAbortRef.current++;
    audioRef.current?.stopSpeaking();
    voiceManagerRef.current?.setAgentSpeaking(false);
    setIsSpeaking(false);

    if (voiceStatus.recording) {
      await voiceManagerRef.current?.togglePushToTalkRecording();
    } else if (voiceOs.listeningMode === 'push_to_talk') {
      await voiceManagerRef.current?.togglePushToTalkRecording();
    } else if (voiceStatus.active) {
      voiceManagerRef.current?.disableMicrophone();
    } else {
      await voiceManagerRef.current?.startContinuousListening();
    }
  }, [micPermissionState, voiceStatus.active, voiceStatus.recording]);

  // Undo last executed Voice Routine cleanly
  const handleUndoRoutine = useCallback(() => {
    const snap = routineUndoSnapshotRef.current;
    if (!snap) return;
    engineRef.current?.setActivityAndZone(snap.activity, snap.zone, snap.motkaZone, snap.motkiZone);
    engineRef.current?.setCameraPreset(snap.cameraPreset);
    setActiveCameraMode(snap.cameraPreset);
    setWorldState((prev) => ({
      ...prev,
      activeZone: snap.zone,
      activeActivity: snap.activity,
      motkaZone: snap.motkaZone,
      motkiZone: snap.motkiZone,
    }));
    routineUndoSnapshotRef.current = null;
    setCanUndoRoutine(false);
    setVoiceActionFeedback('Reverted last voice routine');
  }, []);

  // Unified Voice Commander 5.0 pipeline (for spoken voice AND typed chat/commands)
  const sendPlayerMessage = useCallback(
    async (rawMessage: string) => {
      const msg = rawMessage.trim();
      if (!msg) return;
      setTypedText('');
      setErrorBanner(null);
      audioRef.current?.unlock();
      audioRef.current?.playSfx('pop');

      // Interrupt current speech immediately so characters listen
      sequenceAbortRef.current++;
      audioRef.current?.stopSpeaking();
      setIsSpeaking(false);

      setWorldState((prev) => ({
        ...prev,
        conversationHistory: [
          ...prev.conversationHistory,
          {
            id: `pl-${Date.now()}`,
            speaker: 'player' as const,
            text: msg,
            timestamp: Date.now(),
          },
        ].slice(-120),
      }));

      setIsThinking(true);
      try {
        const s = worldStateRef.current;
        const voiceOs = s.settings.voiceOs || DEFAULT_VOICE_SETTINGS;
        const lowerMsg = msg.toLowerCase();
        let nextProfileId = voiceOs.activeProfileId;
        if (/(?:main|i am|this is|my name is|hum)\s+(?:guest|normal user|user|dost)/i.test(lowerMsg)) {
          const guestProf = (s.voiceProfiles || []).find(
            (p) => p.id === 'prof_guest' || p.permissionLevel === 'guest',
          );
          if (guestProf && guestProf.id !== nextProfileId) {
            nextProfileId = guestProf.id;
            updateVoiceOsSettings({ activeProfileId: guestProf.id });
          }
        } else if (/(?:main|i am|this is|my name is|hum)\s+(?:boss|बॉस)|\bboss\b|बॉस/i.test(lowerMsg)) {
          const bossProf = (s.voiceProfiles || []).find(
            (p) => p.id === 'prof_owner' || p.permissionLevel === 'full',
          );
          if (bossProf && bossProf.id !== nextProfileId) {
            nextProfileId = bossProf.id;
            updateVoiceOsSettings({ activeProfileId: bossProf.id });
          }
        }
        const activeProfile = (s.voiceProfiles || []).find((p) => p.id === nextProfileId);

        const cmdRes = await runAiCommander({
          transcript: msg,
          worldState: s,
          activeProfile,
          screen: screenRef.current,
          gameMode: gameModeRef.current,
          isPaused: isWorldPausedRef.current,
          isDriving: Boolean(engineRef.current?.getHudTelemetry().isDriving),
          timeOfDay: timeRef.current,
          weather: weatherRef.current,
          offlineFallbackEnabled: voiceOs.offlineFallbackEnabled,
          contextMemory: contextMemoryRef.current.getSnapshot(),
        });

        contextMemoryRef.current.updateFromTurn(msg, cmdRes);

        const executors: GameActionExecutors = {
          getFocusPosition: () => engineRef.current?.getFocusCoordinates() ?? { x: 0, z: 0 },
          getDistanceToZone: (zone) => engineRef.current?.getDistanceToZone(zone) ?? null,
          startGame: () => {
            if (screenRef.current === 'title') {
              engineRef.current?.setTitleMode(false);
              engineRef.current?.setMovieMode(false);
              setGameMode('auto');
              setScreen('playing');
              setWorldState((prev) => ({ ...prev, offlineSummary: undefined }));
            }
          },
          setPaused: (paused) => setPausedGame(paused),
          switchCharacterMode: (target) => {
            if (screenRef.current === 'title') {
              engineRef.current?.setTitleMode(false);
              setScreen('playing');
            }
            const nextMode: GameMode =
              target === 'motka'
                ? 'talk_motka'
                : target === 'motki'
                ? 'talk_motki'
                : target === 'choco'
                ? 'talk_choco'
                : target === 'jaggu'
                ? 'talk_jaggu'
                : target === 'all'
                ? 'talk_group'
                : 'talk_both';
            setGameMode(nextMode);
            engineRef.current?.setMovieMode(false);
            if (target === 'both' || target === 'all') engineRef.current?.focusOnPair();
            else {
              engineRef.current?.setCameraPreset(target);
              setActiveCameraMode(target);
            }
          },
          moveCharacters: (target, mode, opts) => {
            if (screenRef.current === 'title') {
              engineRef.current?.setTitleMode(false);
              setScreen('playing');
            }
            voiceOverrideUntilRef.current = Date.now() + 45_000;
            manualHoldRef.current = mode === 'stop' || mode === 'follow_me' || mode === 'sit' || mode === 'lie_down';
            return engineRef.current?.commandCharactersMove(target, mode, opts) ?? [];
          },
          visitZone: (zone, activity, cameraPreset) => {
            if (screenRef.current === 'title') {
              engineRef.current?.setTitleMode(false);
              setScreen('playing');
            }
            voiceOverrideUntilRef.current = Date.now() + 45_000;
            manualHoldRef.current = false;
            setExploreActive(false);
            engineRef.current?.setExploreMode(false);
            engineRef.current?.setActivityAndZone(activity, zone);
            setActiveCameraMode(cameraPreset);
            engineRef.current?.setCameraPreset(cameraPreset);
            mpClientRef.current?.sendWorldAction({ activeZone: zone, activeActivity: activity });
            setWorldState((prev) =>
              applyProgressUpdate(
                {
                  ...prev,
                  activeActivity: activity,
                  activeZone: zone,
                  motkaZone: zone,
                  motkiZone: zone,
                },
                { zoneVisited: zone, activityStarted: activity },
              ),
            );
          },
          triggerActivity: (activity, zoneOverride) => {
            if (screenRef.current === 'title') {
              engineRef.current?.setTitleMode(false);
              setScreen('playing');
            }
            voiceOverrideUntilRef.current = Date.now() + 45_000;
            manualHoldRef.current = false;
            const inPlaceActivities = new Set<ActivityId>([
              'dance',
              'sing',
              'garden_talk',
              'photo_shoot',
              'surprise',
              'prank',
              'rest',
              'play_game',
              'rain_fun',
              'propose',
              'hold_hands',
              'slap',
            ]);
            const zone =
              zoneOverride ||
              (inPlaceActivities.has(activity)
                ? worldStateRef.current.activeZone
                : ACTIVITY_META[activity].zone);
            engineRef.current?.setActivityAndZone(activity, zone);
            if (activity === 'propose') engineRef.current?.triggerPropose();
            if (activity === 'hold_hands') engineRef.current?.setHoldHands(true);
            if (activity === 'slap') engineRef.current?.triggerSlap('both');
            if (activity === 'rain_fun') setWeather('light_rain');
            if (activity === 'photo_shoot') audioRef.current?.playSfx('photo');
            mpClientRef.current?.sendWorldAction({ activeZone: zone, activeActivity: activity });
            setWorldState((prev) =>
              applyProgressUpdate(
                {
                  ...prev,
                  activeActivity: activity,
                  activeZone: zone,
                  motkaZone: zone,
                  motkiZone: zone,
                },
                { zoneVisited: zone, activityStarted: activity },
              ),
            );
          },
          setCameraPreset: (preset) => {
            setActiveCameraMode(preset);
            setCameraMenuOpen(false);
            engineRef.current?.setCameraPreset(preset);
          },
          adjustCamera: (adjust) => {
            engineRef.current?.adjustCameraByVoice(adjust);
          },
          controlVehicle: (action, variant, zone) => {
            if (screenRef.current === 'title') {
              engineRef.current?.setTitleMode(false);
              setScreen('playing');
            }
            if (variant) {
              engineRef.current?.setHeroVehicleVariant(variant);
              setWorldState((prev) => ({
                ...prev,
                settings: { ...prev.settings, heroVehicle: variant },
              }));
            }
            if (action === 'select') return;
            if (action === 'bring') {
              audioRef.current?.playSfx('horn');
              engineRef.current?.bringVehicleToPlayer();
              return;
            }
            if (action === 'park') {
              audioRef.current?.playSfx('chime');
              engineRef.current?.parkVehicleSafely();
              setExploreActive(false);
              engineRef.current?.setExploreMode(false);
              return;
            }
            if (action === 'drive_to' && zone) {
              audioRef.current?.playSfx('horn');
              setExploreActive(true);
              voiceOverrideUntilRef.current = Date.now() + 60_000;
              engineRef.current?.driveVehicleToZone(zone, (arrivedZone) => {
                setExploreActive(false);
                engineRef.current?.setExploreMode(false);
                const loc = WORLD_LOCATIONS.find((l) => l.id === arrivedZone);
                const act = loc?.defaultActivity || 'walk_together';
                engineRef.current?.setActivityAndZone(act, arrivedZone);
                setWorldState((prev) =>
                  applyProgressUpdate(
                    {
                      ...prev,
                      activeZone: arrivedZone,
                      activeActivity: act,
                      motkaZone: arrivedZone,
                      motkiZone: arrivedZone,
                    },
                    { zoneVisited: arrivedZone, activityStarted: act },
                  ),
                );
              });
              return;
            }
            setExploreActive(true);
            engineRef.current?.setExploreMode(true);
            window.setTimeout(() => {
              engineRef.current?.enterExitVehicleByVoice(action as 'enter' | 'exit' | 'toggle');
            }, 60);
          },
          triggerCityEvent: (kind: CityEventKind) => {
            if (screenRef.current === 'title') {
              engineRef.current?.setTitleMode(false);
              setScreen('playing');
            }
            voiceOverrideUntilRef.current = Date.now() + 50_000;
            manualHoldRef.current = false;
            audioRef.current?.playSfx('heart');
            engineRef.current?.triggerCityEventEffect(kind);

            const zone: ZoneId =
              kind === 'park_concert'
                ? 'park'
                : kind === 'food_festival'
                ? 'restaurant'
                : kind === 'fair_festival'
                ? 'amusement_park'
                : kind === 'night_party'
                ? 'city_skyline'
                : 'meadow';
            const activity: ActivityId =
              kind === 'food_festival'
                ? 'eat_food'
                : kind === 'park_concert'
                ? 'music_jam'
                : kind === 'fair_festival'
                ? 'mela_ride'
                : 'surprise';

            if (kind === 'sunset_cinematic') {
              setTimeOfDay('evening');
              setWeather('sunset');
            } else if (kind === 'night_party') {
              setTimeOfDay('night');
            }

            if (kind === 'fair_festival') {
              engineRef.current?.triggerMelaRide('all');
            } else {
              engineRef.current?.setActivityAndZone(activity, zone);
            }
            const cam = WORLD_LOCATIONS.find((l) => l.id === zone)?.cameraPreset || 'wide_city';
            setActiveCameraMode(cam);
            engineRef.current?.setCameraPreset(cam);

            const ev: SurpriseEvent = {
              id: `evt-${Date.now()}`,
              title:
                kind === 'fair_festival'
                  ? 'Mega City Grand Fair'
                  : kind === 'park_concert'
                  ? 'Park Live Concert'
                  : kind === 'food_festival'
                  ? 'City Food Festival'
                  : kind === 'night_party'
                  ? 'City Night Party'
                  : kind === 'sunset_cinematic'
                  ? 'Golden Sunset Evening'
                  : 'Mega City Surprise Event',
              titleHi:
                kind === 'fair_festival'
                  ? 'मेगा सिटी भव्य मेला'
                  : kind === 'park_concert'
                  ? 'पार्क लाइव कार्यक्रम'
                  : kind === 'food_festival'
                  ? 'शहर फूड फेस्टिवल'
                  : 'शहर का खास कार्यक्रम',
              description: 'Started via Voice Universe Control!',
              zone,
              activity,
              rewardPts: 60,
              kind: 'festival',
              createdAt: Date.now(),
            };

            setWorldState((prev) =>
              applyProgressUpdate(
                {
                  ...prev,
                  activeZone: zone,
                  activeActivity: activity,
                  motkaZone: zone,
                  motkiZone: zone,
                  surprises: [ev, ...prev.surprises].slice(0, 12),
                  playerPoints: prev.playerPoints + 60,
                },
                { zoneVisited: zone, activityStarted: activity, surpriseTriggered: true },
              ),
            );
          },
          controlHome: (homeAction: HomeControlAction, value?: string) => {
            if (screenRef.current === 'title') {
              engineRef.current?.setTitleMode(false);
              setScreen('playing');
            }
            voiceOverrideUntilRef.current = Date.now() + 45_000;
            audioRef.current?.playSfx('chime');
            const colorMap: Record<string, string> = {
              red: '#c8624d',
              blue: '#3b82f6',
              green: '#2b7a4b',
              pink: '#ec4899',
              gold: '#eab308',
              orange: '#ea580c',
              purple: '#8b5cf6',
              cream: '#e6ccb2',
            };
            let patch: Partial<HomeCustomConfig> = {};
            if (homeAction === 'decorate_villa') {
              patch = {
                layoutStyle: 'festive',
                lightingMood: 'warm',
                showFairylights: true,
                showIndoorPlants: true,
                sofaColor: '#c8624d',
              };
              engineRef.current?.setActivityAndZone('surprise', 'house_living');
              engineRef.current?.setCameraPreset('living_room');
              setActiveCameraMode('living_room');
            } else if (homeAction === 'lights_on') {
              patch = { lightingMood: 'warm', showFairylights: true };
            } else if (homeAction === 'lights_off') {
              patch = { lightingMood: 'cool', showFairylights: false };
            } else if (homeAction === 'party_lights') {
              patch = { lightingMood: 'party', layoutStyle: 'festive', showFairylights: true };
            } else if (homeAction === 'tv_on') {
              engineRef.current?.setActivityAndZone('watch_tv', 'house_living');
              engineRef.current?.setCameraPreset('living_room');
              setActiveCameraMode('living_room');
              setSmartTvState((prev) => ({ ...prev, open: true }));
            } else if (homeAction === 'smart_tv') {
              setSmartTvState((prev) => ({ ...prev, open: true }));
            } else if (homeAction === 'tv_off') {
              setSmartTvState((prev) => ({ ...prev, open: false }));
            } else if (homeAction === 'cook') {
              engineRef.current?.setActivityAndZone('cook', 'house_kitchen');
              engineRef.current?.setCameraPreset('kitchen');
              setActiveCameraMode('kitchen');
            } else if (homeAction === 'bedroom') {
              engineRef.current?.setActivityAndZone('sleep', 'house_bedroom');
              engineRef.current?.setCameraPreset('bedroom');
              setActiveCameraMode('bedroom');
            } else if (homeAction === 'sofa_color' && value) {
              const hex = colorMap[value.toLowerCase()] || value;
              patch = { sofaColor: hex };
            }

            if (Object.keys(patch).length > 0) {
              setWorldState((prev) =>
                applyProgressUpdate(
                  { ...prev, homeCustom: { ...prev.homeCustom, ...patch } },
                  { homeDesigned: true },
                ),
              );
            }
          },
          controlPlan: (op) => {
            const planner = taskPlannerRef.current;
            if (!planner) return false;
            if (op === 'cancel') {
              planner.cancelCurrentPlan();
              setVoiceActionFeedback('Plan cancelled');
              return true;
            }
            if (op === 'pause') {
              planner.pauseCurrentPlan();
              setVoiceActionFeedback('Plan paused');
              return true;
            }
            if (op === 'resume') {
              if (!planner.hasPausedPlan()) return false;
              void planner.resumePreviousPlan(
                activeProfile,
                worldStateRef.current.voiceRoutines || [],
                executors,
              );
              setVoiceActionFeedback('Resumed previous plan');
              return true;
            }
            return false;
          },
          takeScreenshot: () => takeWorldPhoto(),
          openDrawer: (uiDrawer) => {
            if (screenRef.current === 'title') {
              engineRef.current?.setTitleMode(false);
              setScreen('playing');
            }
            setMenuOpen(false);
            if (uiDrawer === 'smart_tv') {
              setDrawer(null);
              setV4Drawer(null);
              setVoiceDrawerOpen(false);
              setSmartTvState((prev) => ({ ...prev, open: true }));
            } else if (uiDrawer === 'voice_studio') {
              setDrawer(null);
              setV4Drawer(null);
              setVoiceDrawerOpen(true);
            } else if (
              uiDrawer === 'multiplayer' ||
              uiDrawer === 'home_designer' ||
              uiDrawer === 'ai_studio' ||
              uiDrawer === 'missions'
            ) {
              setDrawer(null);
              setVoiceDrawerOpen(false);
              setV4Drawer(uiDrawer);
            } else {
              setV4Drawer(null);
              setVoiceDrawerOpen(false);
              setDrawer(uiDrawer);
            }
          },
          openNpcChat: (npc) => {
            if (screenRef.current === 'title') {
              engineRef.current?.setTitleMode(false);
              setScreen('playing');
            }
            setActiveNpc(npc);
          },
          runRoutine: (routine) => {
            const cur = worldStateRef.current;
            routineUndoSnapshotRef.current = {
              zone: cur.activeZone,
              activity: cur.activeActivity,
              motkaZone: cur.motkaZone,
              motkiZone: cur.motkiZone,
              cameraPreset: activeCameraMode,
            };
            setCanUndoRoutine(true);
            if (screenRef.current === 'title') {
              engineRef.current?.setTitleMode(false);
              setScreen('playing');
            }
            const loc = WORLD_LOCATIONS.find((l) => l.id === routine.zone);
            const cam = routine.cameraPreset || loc?.cameraPreset || 'wide_city';
            engineRef.current?.setActivityAndZone(routine.activity, routine.zone);
            engineRef.current?.setCameraPreset(cam);
            setActiveCameraMode(cam);
            setWorldState((prev) =>
              applyProgressUpdate(
                {
                  ...prev,
                  activeActivity: routine.activity,
                  activeZone: routine.zone,
                  motkaZone: routine.target === 'motki' ? prev.motkaZone : routine.zone,
                  motkiZone: routine.target === 'motka' ? prev.motkiZone : routine.zone,
                },
                { zoneVisited: routine.zone, activityStarted: routine.activity },
              ),
            );
          },
          updateSettingFromVoice: applyVoiceSettingUpdate,
          executeDeviceAction: (deviceAction) => {
            const res = executeSafeDeviceAction(deviceAction);
            if (!res.executed) {
              setErrorBanner(res.message);
            }
            return res;
          },
          openSmartTv: (tvAction) => {
            if (screenRef.current === 'title') {
              engineRef.current?.setTitleMode(false);
              setScreen('playing');
            }
            audioRef.current?.playSfx('chime');
            setSmartTvState((prev) => ({
              ...prev,
              open: tvAction.open ?? true,
              mode: tvAction.mode || prev.mode,
              query: tvAction.query ?? prev.query,
              videoId: tvAction.videoId ?? (tvAction.query ? undefined : prev.videoId),
              url: tvAction.url ?? prev.url,
              appName: tvAction.appName ?? prev.appName,
            }));
          },
          triggerMelaRide: (rideKind) => {
            if (screenRef.current === 'title') {
              engineRef.current?.setTitleMode(false);
              setScreen('playing');
            }
            voiceOverrideUntilRef.current = Date.now() + 55_000;
            manualHoldRef.current = false;
            setExploreActive(false);
            audioRef.current?.playSfx('heart');
            engineRef.current?.triggerMelaRide(rideKind || 'all');
            setActiveCameraMode('amusement_park');
            mpClientRef.current?.sendWorldAction({
              activeZone: 'amusement_park',
              activeActivity: 'mela_ride',
            });
            setWorldState((prev) =>
              applyProgressUpdate(
                {
                  ...prev,
                  activeActivity: 'mela_ride',
                  activeZone: 'amusement_park',
                  motkaZone: 'amusement_park',
                  motkiZone: 'amusement_park',
                },
                { zoneVisited: 'amusement_park', activityStarted: 'mela_ride' },
              ),
            );
          },
        };

        // Record voice phrase for user-approved shortcut learning
        learningTrackerRef.current.recordCommand(msg, cmdRes.actions);
        setShortcutSuggestions(
          learningTrackerRef.current.getSuggestions(s.customVoiceCommands || []),
        );

        // Execute multi-step or single-step actions cleanly via TaskPlanner
        const hasPlanControlOnly =
          cmdRes.actions.length === 1 && cmdRes.actions[0].actionType === 'plan_control';
        let executedLabels: string[] = [];
        let blockedReasons: string[] = [];

        if (hasPlanControlOnly && cmdRes.actions[0].planControl && executors.controlPlan) {
          const ok = executors.controlPlan(cmdRes.actions[0].planControl);
          if (ok) executedLabels.push(`Plan ${cmdRes.actions[0].planControl}`);
          else blockedReasons.push('No active or paused plan to update.');
        } else if (cmdRes.actions.some((a) => a.actionType !== 'chat_only')) {
          const planPromise = taskPlannerRef.current!.enqueueAndRun({
            title: msg.slice(0, 42),
            actions: cmdRes.actions,
            profile: activeProfile,
            routines: s.voiceRoutines || [],
            exec: executors,
          });
          const speechPromise = playTurnSequence(cmdRes.responseTurns);
          const [planResult] = await Promise.all([planPromise, speechPromise]);
          executedLabels = planResult.executedLabels;
          blockedReasons = planResult.blockedReasons;
        } else {
          await playTurnSequence(cmdRes.responseTurns);
        }

        if (executedLabels.length > 0 || blockedReasons.length > 0) {
          const modeTag = cmdRes.source === 'offline' ? 'Offline Voice' : 'Voice OS';
          const parts = [...executedLabels, ...blockedReasons.map((r) => `Blocked: ${r}`)];
          setVoiceActionFeedback(`${modeTag}: ${parts.join(' · ')}`);
        }

        setWorldState((prev) => {
          const nextBond = Math.min(100, Math.max(0, prev.bondScore + (cmdRes.bondDelta || 0)));
          const mem = cmdRes.newMemory;
          let memoriesMotka = prev.memoriesMotka;
          let memoriesMotki = prev.memoriesMotki;
          let sharedMemories = prev.sharedMemories;

          if (mem?.text && prev.memoryPrivacy.recordMemories) {
            const item = {
              id: `vm-${Date.now()}`,
              owner: mem.owner,
              text: mem.text,
              kind: mem.kind || 'player',
              emotion: mem.emotion || 'Happy',
              importance: 4,
              timestamp: Date.now(),
            };
            if (mem.owner === 'motka') memoriesMotka = [...memoriesMotka, item].slice(-40);
            else if (mem.owner === 'motki') memoriesMotki = [...memoriesMotki, item].slice(-40);
            else sharedMemories = [...sharedMemories, item].slice(-30);
          }

          let nextBrains = prev.aiBrains || structuredClone(DEFAULT_AI_BRAINS);
          for (const t of cmdRes.responseTurns) {
            if (t.speaker === 'motka' || t.speaker === 'motki' || t.speaker === 'choco' || t.speaker === 'jaggu') {
              nextBrains = evolveAiBrain(
                nextBrains,
                t.speaker,
                t.emotion,
                msg.slice(0, 60),
                t.text.slice(0, 120),
              );
            }
          }

          return applyProgressUpdate(
            {
              ...prev,
              bondScore: nextBond,
              memoriesMotka,
              memoriesMotki,
              sharedMemories,
              aiBrains: nextBrains,
            },
            { playerChatted: true },
          );
        });
      } catch (err) {
        setErrorBanner(
          err instanceof Error ? err.message : 'Could not process voice command right now.',
        );
      } finally {
        if (mountedRef.current) setIsThinking(false);
      }
    },
    [activeCameraMode, applyProgressUpdate, applyVoiceSettingUpdate, playTurnSequence, setPausedGame, takeWorldPhoto],
  );

  handleVoiceTranscriptRef.current = (transcript: string) => {
    void sendPlayerMessage(transcript);
  };

  // Global keyboard shortcuts (H = hide dock, Esc = toggle menu)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const inInput = target?.tagName === 'INPUT' || target?.tagName === 'TEXTAREA';
      if (e.key === 'Escape') {
        if (micConsentOpen) setMicConsentOpen(false);
        else if (smartTvState.open) setSmartTvState((prev) => ({ ...prev, open: false }));
        else if (voiceDrawerOpen) setVoiceDrawerOpen(false);
        else if (activeNpc) setActiveNpc(null);
        else if (v4Drawer) setV4Drawer(null);
        else if (drawer) setDrawer(null);
        else if (menuOpen) setMenuOpen(false);
        else if (screenRef.current === 'playing') setMenuOpen(true);
      } else if ((e.key === 'h' || e.key === 'H') && !inInput && screenRef.current === 'playing') {
        setDockCollapsed((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [micConsentOpen, smartTvState.open, voiceDrawerOpen, activeNpc, v4Drawer, drawer, menuOpen]);

  // Keep fullscreen state synced with browser & phone rotation
  useEffect(() => {
    const syncFs = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', syncFs);
    return () => document.removeEventListener('fullscreenchange', syncFs);
  }, []);

  // Reflow WebGL canvas & HUD smoothly when toggling Virtual Phone frame or orientation
  useEffect(() => {
    const tid = window.setTimeout(() => window.dispatchEvent(new Event('resize')), 90);
    return () => window.clearTimeout(tid);
  }, [virtualPhone]);

  const openVirtualApp = useCallback((app: VirtualPhoneAppId) => {
    setVirtualPhoneRecentsOpen(false);
    setVirtualPhoneApp(app);
    if (app !== 'home') {
      setVirtualPhoneRecentApps((prev) => [app, ...prev.filter((a) => a !== app)]);
    }
  }, []);

  const handleVirtualPhoneHome = useCallback(() => {
    setVirtualPhoneRecentsOpen(false);
    setVirtualPhoneApp('home');
  }, []);

  const handleVirtualPhoneBack = useCallback(() => {
    if (virtualPhoneActiveCall) {
      setVirtualPhoneActiveCall(null);
      return;
    }
    if (virtualPhoneRecentsOpen) {
      setVirtualPhoneRecentsOpen(false);
      return;
    }
    if (virtualPhoneApp !== 'game' && virtualPhoneApp !== 'home') {
      setVirtualPhoneApp('home');
      return;
    }
    if (virtualPhoneApp === 'home') {
      setVirtualPhoneApp('game');
      return;
    }
    if (micConsentOpen) setMicConsentOpen(false);
    else if (smartTvState.open) setSmartTvState((prev) => ({ ...prev, open: false }));
    else if (voiceDrawerOpen) setVoiceDrawerOpen(false);
    else if (activeNpc) setActiveNpc(null);
    else if (v4Drawer) setV4Drawer(null);
    else if (drawer) setDrawer(null);
    else if (menuOpen) setMenuOpen(false);
    else if (screenRef.current === 'playing') setMenuOpen(true);
  }, [
    virtualPhoneActiveCall,
    virtualPhoneRecentsOpen,
    virtualPhoneApp,
    micConsentOpen,
    smartTvState.open,
    voiceDrawerOpen,
    activeNpc,
    v4Drawer,
    drawer,
    menuOpen,
  ]);

  // Register Virtual Android OS bridge whenever Virtual Phone simulator is active
  useEffect(() => {
    if (virtualPhone === 'off') {
      setVirtualPhoneBridge(null);
      return;
    }
    setVirtualPhoneBridge({
      openWhatsApp: () => {
        openVirtualApp('whatsapp');
        return true;
      },
      openUrl: (url) => {
        setVirtualPhoneBrowserUrl(url);
        openVirtualApp('chrome');
        return true;
      },
      makeCall: (phoneNumber) => {
        setVirtualPhoneActiveCall({
          name: phoneNumber,
          phone: phoneNumber,
          startedAt: Date.now(),
          status: 'ringing',
        });
        openVirtualApp('phone');
        return true;
      },
      callContact: (contactName) => {
        const q = contactName.trim().toLowerCase();
        const matches = VIRTUAL_PHONE_CONTACTS.filter(
          (c) =>
            c.name.toLowerCase().includes(q) ||
            c.aliases.some((a) => a === q || a.includes(q) || q.includes(a)),
        );
        if (matches.length === 0) {
          return JSON.stringify({
            status: 'not_found',
            message: `No contact named "${contactName}" found in Virtual Phone Contacts.`,
          });
        }
        if (matches.length > 1) {
          return JSON.stringify({
            status: 'ambiguous',
            matches: matches.map((m) => ({ name: m.name, phone: m.phone })),
            message: `Found ${matches.length} contacts matching "${contactName}" (${matches.map((m) => m.name).join(', ')}). Which one should I call?`,
          });
        }
        const match = matches[0];
        setVirtualPhoneActiveCall({
          name: match.name,
          phone: match.phone,
          startedAt: Date.now(),
          status: 'ringing',
        });
        openVirtualApp('phone');
        return JSON.stringify({
          status: 'ok',
          message: `Calling ${match.name} (${match.phone}) on Virtual Phone.`,
        });
      },
      openApp: (appName) => {
        const key = appName.trim().toLowerCase();
        if (key.includes('whatsapp')) openVirtualApp('whatsapp');
        else if (key.includes('youtube')) openVirtualApp('youtube');
        else if (key.includes('chrome') || key.includes('browser') || key.includes('google'))
          openVirtualApp('chrome');
        else if (key.includes('map')) openVirtualApp('maps');
        else if (key.includes('phone') || key.includes('dial')) openVirtualApp('phone');
        else if (key.includes('contact')) openVirtualApp('contacts');
        else if (key.includes('insta')) openVirtualApp('instagram');
        else if (key.includes('spotify') || key.includes('music')) openVirtualApp('spotify');
        else if (key.includes('gmail') || key.includes('mail')) openVirtualApp('gmail');
        else if (key.includes('setting')) openVirtualApp('settings');
        else if (key.includes('motka') || key.includes('game')) openVirtualApp('game');
        else {
          openVirtualApp('home');
          return false;
        }
        return true;
      },
    });
    return () => setVirtualPhoneBridge(null);
  }, [virtualPhone, openVirtualApp]);

  const toggleVirtualPhoneMode = useCallback(() => {
    setVirtualPhone((prev) => {
      const next = prev === 'off' ? 'portrait' : 'off';
      if (next !== 'off') {
        setVirtualPhoneApp('game');
        setVirtualPhoneRecentsOpen(false);
        setVirtualPhoneActiveCall(null);
        setExploreActive(true);
        engineRef.current?.setExploreMode(true);
        setWorldState((ws) => ({
          ...ws,
          settings: { ...ws.settings, showTouchControls: true },
        }));
      } else {
        setVirtualPhoneApp('game');
        setVirtualPhoneRecentsOpen(false);
        setVirtualPhoneActiveCall(null);
      }
      return next;
    });
  }, []);

  const toggleFullscreenLandscape = useCallback(async () => {
    try {
      const orient = (window.screen?.orientation ?? undefined) as
        | (ScreenOrientation & { lock?: (o: string) => Promise<void>; unlock?: () => void })
        | undefined;
      if (!document.fullscreenElement) {
        const el = document.documentElement as HTMLElement & {
          webkitRequestFullscreen?: () => Promise<void> | void;
        };
        if (el.requestFullscreen) await el.requestFullscreen();
        else if (el.webkitRequestFullscreen) await el.webkitRequestFullscreen();
        await orient?.lock?.('landscape').catch(() => {});
      } else {
        await document.exitFullscreen?.();
        orient?.unlock?.();
      }
    } catch {
      // Ignore unsupported fullscreen/orientation lock errors gracefully
    } finally {
      window.setTimeout(() => window.dispatchEvent(new Event('resize')), 140);
    }
  }, []);

  const handleStart = useCallback((mode: 'auto' | 'movie') => {
    audioRef.current?.unlock();
    audioRef.current?.playSfx('heart');
    engineRef.current?.setTitleMode(false);
    engineRef.current?.setMovieMode(mode === 'movie');
    setGameMode(mode);
    setScreen('playing');
    setWorldState((prev) => ({ ...prev, offlineSummary: undefined }));
  }, []);

  const handleVisitZone = useCallback(
    (zone: ZoneId, activity: ActivityId, cameraPreset: CameraPreset) => {
      audioRef.current?.unlock();
      audioRef.current?.playSfx(
        zone === 'railway_station' || zone === 'airport' ? 'announcement' : 'chime',
      );
      setExploreActive(false);
      engineRef.current?.setExploreMode(false);
      engineRef.current?.setActivityAndZone(activity, zone);
      if (gameModeRef.current !== 'movie') {
        setActiveCameraMode(cameraPreset);
        engineRef.current?.setCameraPreset(cameraPreset);
      }
      if (!isRemoteUpdateRef.current) {
        mpClientRef.current?.sendWorldAction({ activeZone: zone, activeActivity: activity });
      }
      setWorldState((prev) =>
        applyProgressUpdate(
          {
            ...prev,
            activeActivity: activity,
            activeZone: zone,
            motkaZone: zone,
            motkiZone: zone,
          },
          { zoneVisited: zone, activityStarted: activity },
        ),
      );
      if (!busyRef.current) {
        void runAutonomousStep(undefined, activity);
      }
    },
    [applyProgressUpdate, runAutonomousStep],
  );

  const handleDashboardAction = useCallback(
    (action: DashboardAction) => {
      setMenuOpen(false);
      audioRef.current?.unlock();
      if (screenRef.current === 'title') {
        engineRef.current?.setTitleMode(false);
        setScreen('playing');
      }
      switch (action) {
        case 'play_world':
          setGameMode('auto');
          engineRef.current?.setMovieMode(false);
          setExploreActive(true);
          engineRef.current?.setExploreMode(true);
          break;
        case 'voice_studio':
          setDrawer(null);
          setV4Drawer(null);
          setVoiceDrawerOpen(true);
          break;
        case 'multiplayer':
          setDrawer(null);
          setMpTab('room');
          setV4Drawer('multiplayer');
          break;
        case 'player_id':
          setDrawer(null);
          setMpTab('avatar');
          setV4Drawer('multiplayer');
          break;
        case 'home_designer':
          setDrawer(null);
          setV4Drawer('home_designer');
          break;
        case 'ai_studio':
          setDrawer(null);
          setV4Drawer('ai_studio');
          break;
        case 'missions':
          setDrawer(null);
          setV4Drawer('missions');
          break;
        case 'city_map':
          setDrawer('world_map');
          break;
        case 'motka_home':
          engineRef.current?.setCameraPreset('house');
          setActiveCameraMode('house');
          setDrawer('motka_home');
          break;
        case 'vehicles':
          setDrawer('vehicles');
          break;
        case 'shopping_mall':
          handleVisitZone('mall', 'shop_mall', 'mall');
          break;
        case 'restaurants':
          handleVisitZone('restaurant', 'eat_food', 'restaurant');
          break;
        case 'beach':
          handleVisitZone('beach', 'beach_chill', 'beach');
          break;
        case 'forest':
          handleVisitZone('forest', 'walk_together', 'forest');
          break;
        case 'ai_life':
          setExploreActive(false);
          engineRef.current?.setExploreMode(false);
          setGameMode('auto');
          engineRef.current?.setMovieMode(false);
          engineRef.current?.focusOnPair();
          void runAutonomousStep();
          break;
        case 'movie_mode':
          setExploreActive(false);
          engineRef.current?.setExploreMode(false);
          setGameMode('movie');
          engineRef.current?.setMovieMode(true);
          if (!busyRef.current) void runAutonomousStep();
          break;
        case 'character_customization':
          setDrawer('character_settings');
          break;
        case 'download_center':
          setDrawer('download_center');
          break;
        case 'graphics_settings':
          setDrawer('graphics_settings');
          break;
        case 'sound_settings':
          setDrawer('sound_settings');
          break;
        case 'talk_both':
          setExploreActive(false);
          engineRef.current?.setExploreMode(false);
          setGameMode('talk_both');
          engineRef.current?.focusOnPair();
          setDockCollapsed(false);
          break;
        case 'activities':
          setDrawer('activities');
          break;
        case 'memories':
          setDrawer('memories');
          break;
        case 'ai_personality':
          setDrawer('ai_personality');
          break;
        case 'customize_game':
          setDrawer('customize_game');
          break;
      }
    },
    [handleVisitZone, runAutonomousStep],
  );

  const applyCameraPreset = useCallback((preset: CameraPreset) => {
    setActiveCameraMode(preset);
    setCameraMenuOpen(false);
    engineRef.current?.setCameraPreset(preset);
  }, []);

  const handleSelectVehicle = useCallback((variant: HeroVehicleVariant) => {
    audioRef.current?.unlock();
    audioRef.current?.playSfx('chime');
    engineRef.current?.setHeroVehicleVariant(variant);
    setWorldState((prev) => ({
      ...prev,
      settings: { ...prev.settings, heroVehicle: variant },
    }));
  }, []);

  const handleDriveNow = useCallback((variant: HeroVehicleVariant) => {
    audioRef.current?.unlock();
    audioRef.current?.playSfx('horn');
    engineRef.current?.setHeroVehicleVariant(variant);
    setWorldState((prev) => ({
      ...prev,
      settings: { ...prev.settings, heroVehicle: variant },
    }));
    setGameMode('auto');
    engineRef.current?.setMovieMode(false);
    setExploreActive(true);
    engineRef.current?.setExploreMode(true);
    window.setTimeout(() => {
      if (engineRef.current && !engineRef.current.getHudTelemetry().isDriving) {
        engineRef.current.toggleDriveCar();
      }
    }, 60);
  }, []);

  const handleAutoDetectGraphics = useCallback(() => {
    const res = LivingWorldEngine.detectDeviceGraphicsQuality();
    setWorldState((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        graphicsQuality: res.quality,
        resolutionScale: res.resolution,
        batterySaver: res.quality === 'low',
        graphicsAutoDetected: true,
      },
    }));
    return res;
  }, []);

  const handleTriggerActivity = useCallback(
    (activity: ActivityId) => {
      audioRef.current?.unlock();
      const zone = ACTIVITY_META[activity].zone;
      engineRef.current?.setActivityAndZone(activity, zone);
      if (activity === 'rain_fun') setWeather('light_rain');
      if (activity === 'photo_shoot') audioRef.current?.playSfx('photo');
      else audioRef.current?.playSfx('heart');
      if (!isRemoteUpdateRef.current) {
        mpClientRef.current?.sendWorldAction({ activeZone: zone, activeActivity: activity });
      }
      setWorldState((prev) =>
        applyProgressUpdate(
          {
            ...prev,
            activeActivity: activity,
            activeZone: zone,
            motkaZone: zone,
            motkiZone: zone,
          },
          { zoneVisited: zone, activityStarted: activity },
        ),
      );
      void runAutonomousStep(undefined, activity);
    },
    [applyProgressUpdate, runAutonomousStep],
  );

  const cycleWeatherAndTime = useCallback(() => {
    audioRef.current?.playSfx('chime');
    const order: TimeOfDay[] = ['morning', 'afternoon', 'evening', 'night'];
    const next = order[(order.indexOf(timeRef.current) + 1) % order.length];
    setTimeOfDay(next);
    setWorldState((prev) => ({
      ...prev,
      settings: { ...prev.settings, timeMode: next },
    }));
  }, []);

  const toggleWeather = useCallback(() => {
    audioRef.current?.playSfx('chime');
    const order = WEATHER_OPTIONS.map((w) => w.id);
    const cur = normalizeWeather(weatherRef.current);
    const next = order[(order.indexOf(cur) + 1) % order.length];
    setWeather(next);
    setWorldState((prev) => ({
      ...prev,
      settings: { ...prev.settings, weatherMode: next },
    }));
  }, []);

  const updateCustom = useCallback(
    (id: 'motka' | 'motki' | 'choco' | 'jaggu', patch: Partial<CharacterCustomization>) => {
      setWorldState((prev) => {
        const key =
          id === 'motka'
            ? 'customMotka'
            : id === 'motki'
            ? 'customMotki'
            : id === 'choco'
            ? 'customChoco'
            : 'customJaggu';
        const fallback =
          id === 'choco'
            ? prev.customChoco || prev.customMotka
            : id === 'jaggu'
            ? prev.customJaggu || prev.customMotka
            : prev[key];
        return {
          ...prev,
          [key]: {
            ...fallback,
            ...patch,
          },
        };
      });
    },
    [],
  );

  const updatePersonality = useCallback(
    (id: 'motka' | 'motki', patch: Partial<PersonalityTraits>) => {
      setWorldState((prev) => ({
        ...prev,
        [id === 'motka' ? 'personalityMotka' : 'personalityMotki']: {
          ...(id === 'motka' ? prev.personalityMotka : prev.personalityMotki),
          ...patch,
        },
      }));
    },
    [],
  );

  const updateSettings = useCallback((patch: Partial<WorldSettings>) => {
    setWorldState((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...patch },
    }));
  }, []);

  const handleResetAll = useCallback(() => {
    const fresh = clearWorldState();
    setWorldState(fresh);
    setActiveTurn(null);
    engineRef.current?.setActivityAndZone(fresh.activeActivity, fresh.activeZone);
    engineRef.current?.setMoods(fresh.moodMotka, fresh.moodMotki, fresh.moodChoco, fresh.moodJaggu);
  }, []);

  const handleUpdateHomeCustom = useCallback(
    (patch: Partial<HomeCustomConfig>) => {
      setWorldState((prev) =>
        applyProgressUpdate(
          { ...prev, homeCustom: { ...prev.homeCustom, ...patch } },
          { homeDesigned: true },
        ),
      );
    },
    [applyProgressUpdate],
  );

  const handleUpdatePrivacy = useCallback((patch: Partial<MemoryPrivacySettings>) => {
    setWorldState((prev) => ({
      ...prev,
      memoryPrivacy: { ...prev.memoryPrivacy, ...patch },
    }));
  }, []);

  const handleDeleteMemory = useCallback(
    (owner: 'motka' | 'motki' | 'shared', id: string) => {
      setWorldState((prev) => ({
        ...prev,
        memoriesMotka:
          owner === 'motka' ? prev.memoriesMotka.filter((m) => m.id !== id) : prev.memoriesMotka,
        memoriesMotki:
          owner === 'motki' ? prev.memoriesMotki.filter((m) => m.id !== id) : prev.memoriesMotki,
        sharedMemories:
          owner === 'shared' ? prev.sharedMemories.filter((m) => m.id !== id) : prev.sharedMemories,
      }));
    },
    [],
  );

  const handleGenerateSurprise = useCallback(async (): Promise<SurpriseEvent | null> => {
    try {
      const s = worldStateRef.current;
      const res = await fetch('/api/ai/surprise', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          timeOfDay: timeRef.current,
          weather: weatherRef.current,
          activeZone: s.activeZone,
          bondScore: s.bondScore,
        }),
      });
      if (!res.ok) return null;
      const data = (await res.json()) as Omit<SurpriseEvent, 'id' | 'createdAt'>;
      const ev: SurpriseEvent = {
        ...data,
        id: `sur-${Date.now()}`,
        createdAt: Date.now(),
      };
      audioRef.current?.playSfx('heart');
      setWorldState((prev) =>
        applyProgressUpdate(
          {
            ...prev,
            surprises: [ev, ...prev.surprises].slice(0, 12),
            playerPoints: prev.playerPoints + (ev.rewardPts || 50),
          },
          { surpriseTriggered: true },
        ),
      );
      return ev;
    } catch {
      return null;
    }
  }, [applyProgressUpdate]);

  const handleGenerateDream = useCallback(
    async (dreamer: CharacterId): Promise<DreamSequence | null> => {
      try {
        const s = worldStateRef.current;
        const memories = dreamer === 'motka' ? s.memoriesMotka : s.memoriesMotki;
        const res = await fetch('/api/ai/dream', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            dreamer,
            memories: memories.slice(-5),
            bondScore: s.bondScore,
          }),
        });
        if (!res.ok) return null;
        const data = (await res.json()) as Omit<DreamSequence, 'id' | 'createdAt'>;
        const dr: DreamSequence = {
          ...data,
          dreamer,
          id: `drm-${Date.now()}`,
          createdAt: Date.now(),
        };
        audioRef.current?.playSfx('chime');
        setWorldState((prev) =>
          applyProgressUpdate(
            { ...prev, dreams: [dr, ...prev.dreams].slice(0, 12) },
            { dreamCreated: true },
          ),
        );
        return dr;
      } catch {
        return null;
      }
    },
    [applyProgressUpdate],
  );

  const handleSignInGoogle = useCallback(async () => {
    try {
      const user = await signInWithGoogle();
      const prof = worldStateRef.current.playerProfile || createDefaultPlayerProfile(user.displayName || 'Boss');
      await syncUserProfile(
        user,
        mpRole,
        worldStateRef.current.memoryPrivacy.cloudSyncEnabled,
        prof,
      );
      await publishPlayerTag(user, prof);
      setCloudStatus('Signed in');
    } catch {
      setErrorBanner('Google sign-in popup was cancelled or blocked.');
    }
  }, [mpRole]);

  const handleUpdatePlayerProfile = useCallback((patch: Partial<PlayerProfile>) => {
    setWorldState((prev) => {
      const base = prev.playerProfile || createDefaultPlayerProfile('Boss');
      return {
        ...prev,
        playerProfile: { ...base, ...patch, updatedAt: Date.now() },
      };
    });
  }, []);

  const handleUpdatePlayerAvatar = useCallback((patch: Partial<AvatarCustomization>) => {
    setWorldState((prev) => {
      const base = prev.playerProfile || createDefaultPlayerProfile('Boss');
      return {
        ...prev,
        playerProfile: {
          ...base,
          avatar: { ...base.avatar, ...patch },
          updatedAt: Date.now(),
        },
      };
    });
  }, []);

  const handleStartRtcVoice = useCallback(async () => {
    if (!mpRoom || !webrtcRef.current) return;
    try {
      await webrtcRef.current.startMic((to, sigType, payload) => {
        mpClientRef.current?.sendRtcSignal(to, sigType, payload);
      });
      setRtcActive(true);
      setRtcMuted(false);
      rtcMutedRef.current = false;
      const myCid = mpClientRef.current?.getClientId();
      if (myCid) {
        const remotes = mpRoom.members.filter((m) => m.clientId !== myCid).map((m) => m.clientId);
        await webrtcRef.current.syncPeers(remotes, myCid, (to, sigType, payload) => {
          mpClientRef.current?.sendRtcSignal(to, sigType, payload);
        });
      }
      mpClientRef.current?.sendVoiceState(false, false);
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Microphone permission required for live room voice.');
    }
  }, [mpRoom]);

  const handleToggleRtcMute = useCallback(() => {
    if (!webrtcRef.current) return;
    const nextMuted = !rtcMutedRef.current;
    rtcMutedRef.current = nextMuted;
    webrtcRef.current.setMuted(nextMuted);
    setRtcMuted(nextMuted);
    mpClientRef.current?.sendVoiceState(false, nextMuted);
  }, []);

  const handleStopRtcVoice = useCallback(() => {
    webrtcRef.current?.stopMic();
    setRtcActive(false);
    setRtcMuted(false);
    setRtcLocalSpeaking(false);
    rtcMutedRef.current = false;
    rtcLocalSpeakingRef.current = false;
    mpClientRef.current?.sendVoiceState(false, false);
  }, []);

  const handleCloudSaveNow = useCallback(async () => {
    if (!authUser) return;
    try {
      const saved = await saveWorldToCloud(authUser, worldStateRef.current);
      setCloudStatus(saved ? 'Saved to cloud' : 'Sync paused in Privacy');
    } catch {
      setErrorBanner('Cloud save failed. Please try again.');
    }
  }, [authUser]);

  const handleCloudRestore = useCallback(async () => {
    if (!authUser) return;
    try {
      const cloud = await loadWorldFromCloud(authUser);
      if (!cloud) {
        setCloudStatus('No cloud save found yet');
        return;
      }
      setWorldState((prev) => ({
        ...prev,
        ...cloud,
        homeCustom: cloud.homeCustom || prev.homeCustom,
        memoryPrivacy: cloud.memoryPrivacy || prev.memoryPrivacy,
        missions: cloud.missions || prev.missions,
        achievements: cloud.achievements || prev.achievements,
        visitedZones: cloud.visitedZones || prev.visitedZones,
      }));
      if (cloud.activeZone && cloud.activeActivity) {
        engineRef.current?.setActivityAndZone(cloud.activeActivity, cloud.activeZone);
      }
      setCloudStatus('Restored from cloud');
    } catch {
      setErrorBanner('Could not restore cloud save.');
    }
  }, [authUser]);

  const handleCloudDelete = useCallback(async () => {
    if (!authUser) return;
    try {
      await deleteCloudSave(authUser);
      setCloudStatus('Cloud save deleted');
    } catch {
      setErrorBanner('Could not delete cloud save.');
    }
  }, [authUser]);

  const memoriesCount = useMemo(
    () =>
      worldState.memoriesMotka.length +
      worldState.memoriesMotki.length +
      worldState.sharedMemories.length,
    [worldState.memoriesMotka.length, worldState.memoriesMotki.length, worldState.sharedMemories.length],
  );

  const speakerLabel =
    activeTurn?.speaker === 'motka'
      ? worldState.customMotka.name
      : activeTurn?.speaker === 'motki'
      ? worldState.customMotki.name
      : activeTurn?.speaker === 'choco'
      ? worldState.customChoco?.name || 'चोको'
      : activeTurn?.speaker === 'jaggu'
      ? worldState.customJaggu?.name || 'जग्गू'
      : activeTurn?.speaker === 'npc'
      ? CITY_NPCS.find((n) => n.id === activeTurn.npcId)?.name || 'City Friend'
      : '';

  const speakerMoodColor = activeTurn
    ? EMOTION_META[activeTurn.emotion]?.color || '#c8624d'
    : '#c8624d';

  const hudScale = Math.min(1.3, Math.max(0.75, worldState.settings.hudScale ?? 1));
  const subtitleScale = Math.min(1.4, Math.max(0.75, worldState.settings.subtitleScale ?? 1));
  const hudCompact = Boolean(worldState.settings.hudCompact);
  const gameScalePct = Math.min(100, Math.max(70, worldState.settings.gameScalePct ?? 100));

  return (
    <div className="relative flex h-[100dvh] w-[100dvw] flex-col items-center justify-center overflow-hidden bg-[#1e1612]">
      {virtualPhone !== 'off' && (
        <div className="z-50 mb-2 flex flex-wrap items-center justify-center gap-2 rounded-full border border-[#4a392f] bg-[#2a1e18]/95 px-3 py-1.5 text-[11px] font-semibold text-[#fff8f0] shadow-xl">
          <span className="flex items-center gap-1.5 text-[#fbbf24]">
            <Smartphone className="h-3.5 w-3.5" />
            Virtual Android ({virtualPhone === 'portrait' ? '390×844' : '844×390'})
          </span>
          <button
            type="button"
            onClick={() => setVirtualPhone((p) => (p === 'portrait' ? 'landscape' : 'portrait'))}
            className="flex cursor-pointer items-center gap-1 rounded-full bg-[#3f2e25] px-2.5 py-0.5 text-white hover:bg-[#543d31]"
          >
            <RotateCw className="h-3 w-3" />
            Rotate
          </button>
          <button
            type="button"
            onClick={() =>
              updateSettings({ showTouchControls: !(worldState.settings.showTouchControls ?? false) })
            }
            className="cursor-pointer rounded-full bg-[#3f2e25] px-2.5 py-0.5 text-white hover:bg-[#543d31]"
          >
            {worldState.settings.showTouchControls ? 'Touch Pad: ON' : 'Touch Pad: OFF'}
          </button>
          <button
            type="button"
            onClick={handleVirtualPhoneHome}
            className="cursor-pointer rounded-full bg-[#3f2e25] px-2.5 py-0.5 text-white hover:bg-[#543d31]"
          >
            {virtualPhoneApp === 'home' ? 'On Home' : 'Phone Home'}
          </button>
          <button
            type="button"
            onClick={() => toggleVirtualPhoneMode()}
            className="flex cursor-pointer items-center gap-1 rounded-full bg-[#c8624d] px-2.5 py-0.5 text-white hover:bg-[#b55440]"
          >
            <X className="h-3 w-3" />
            Exit Phone
          </button>
        </div>
      )}

      {/* Outer Phone Shell when testing in Virtual Phone, or Full Viewport normally */}
      <div
        className={
          virtualPhone === 'off'
            ? 'relative flex h-full w-full items-center justify-center overflow-hidden'
            : 'relative flex flex-col items-center rounded-[34px] border-[6px] border-[#332a25] bg-[#0e0b0a] p-2 shadow-[0_24px_70px_rgba(0,0,0,0.8)]'
        }
      >
        {virtualPhone !== 'off' && (
          <div className="mb-1.5 flex w-full items-center justify-between px-4 text-[10px] font-semibold text-[#e7d4be]">
            <span>9:41</span>
            <span className="h-2.5 w-2.5 rounded-full bg-[#24201e] ring-1 ring-[#4a403b]" aria-hidden="true" />
            <span>5G · 100%</span>
          </div>
        )}

        {/* transform-gpu creates a fixed containing block so all fixed HUDs & modals render inside the Virtual Phone screen */}
        <div
          className={
            virtualPhone === 'off'
              ? 'relative flex h-full w-full items-center justify-center overflow-hidden'
              : `relative flex transform-gpu items-center justify-center overflow-hidden rounded-[24px] bg-[#1e1612] ${
                  virtualPhone === 'portrait'
                    ? 'h-[min(800px,calc(100dvh-118px))] w-[min(390px,calc(100dvw-32px))]'
                    : 'h-[min(390px,calc(100dvh-118px))] w-[min(844px,calc(100dvw-32px))]'
                }`
          }
        >
      {/* Isolated WebGL canvas mount (fullscreen at 100% or cleanly framed at 70%-95%) */}
      <div
        className={`relative overflow-hidden transition-[width,height] duration-200 ${
          gameScalePct < 100
            ? 'rounded-2xl border border-[#4a3427] shadow-2xl'
            : 'h-full w-full'
        }`}
        style={{
          width: `${gameScalePct}%`,
          height: `${gameScalePct}%`,
        }}
      >
        <div ref={canvasHostRef} className="h-full w-full" />
      </div>

      {/* Title Screen */}
      {screen === 'title' && (
        <TitleScreen
          onStart={handleStart}
          onOpenMenu={() => setMenuOpen(true)}
          offlineSummary={worldState.offlineSummary}
          isFullscreen={isFullscreen}
          onToggleFullscreen={() => void toggleFullscreenLandscape()}
          virtualPhoneActive={virtualPhone !== 'off'}
          onToggleVirtualPhone={toggleVirtualPhoneMode}
        />
      )}

      {/* Active Playing HUD — zero backdrop-filter over WebGL, 85%+ unobstructed */}
      {screen === 'playing' && (
        <>
          {/* Non-blocking subtle Cinema Letterbox accent bars in Movie Mode */}
          {gameMode === 'movie' && (
            <>
              <div className="pointer-events-none fixed inset-x-0 top-0 z-10 h-2 bg-[#1a110d]/85" />
              <div className="pointer-events-none fixed inset-x-0 bottom-0 z-10 h-2 bg-[#1a110d]/85" />
            </>
          )}

          <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-3 pl-[max(0.75rem,env(safe-area-inset-left))] pr-[max(0.75rem,env(safe-area-inset-right))] pt-[max(0.5rem,env(safe-area-inset-top))] pb-[max(0.5rem,env(safe-area-inset-bottom))] sm:p-4 [@media(max-height:520px)]:p-2">
            {/* Top Perimeter Row */}
            <div className="flex items-start justify-between gap-2 sm:gap-3">
              {/* Top-Left Status + Live Tactical GPS Radar Minimap (GTA 5 / PUBG style) */}
              <div className="flex flex-col items-start gap-1.5 sm:gap-2 [@media(max-height:520px)]:gap-1">
                <div
                  className="pointer-events-auto rounded-xl border border-[#e7d4be]/80 bg-[#fff8f0]/92 px-3.5 py-2 text-[#3a261b] shadow-sm [@media(max-height:520px)]:px-2.5 [@media(max-height:520px)]:py-1"
                  style={{ transform: `scale(${hudScale})`, transformOrigin: 'top left' }}
                >
                  <div className="flex flex-wrap items-center gap-x-2 text-sm font-bold leading-tight [@media(max-height:520px)]:text-xs">
                    <span className="font-display">
                      {worldState.customMotka.name} {EMOTION_META[worldState.moodMotka]?.emoji}
                    </span>
                    <span className="text-[#c0a28a]" aria-hidden="true">·</span>
                    <span className="font-display">
                      {worldState.customMotki.name} {EMOTION_META[worldState.moodMotki]?.emoji}
                    </span>
                  </div>
                  {!hudCompact && (
                    <div className="mt-0.5 flex flex-wrap items-center gap-x-1.5 text-[11px] font-medium text-[#7c5d49] [@media(max-height:520px)]:hidden">
                      <span>
                        {WORLD_LOCATIONS.find((l) => l.id === worldState.activeZone)?.labelEn ||
                          'Daisy Meadow'}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{ACTIVITY_META[worldState.activeActivity]?.labelEn}</span>
                      <span aria-hidden="true">·</span>
                      <span className="capitalize">{timeOfDay}</span>
                      <span aria-hidden="true">·</span>
                      <span className="capitalize">{weather}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-num">Bond {worldState.bondScore}</span>
                    </div>
                  )}
                </div>

                {(worldState.settings.showMinimap ?? true) && hudTelemetry && (
                  <TacticalMinimap
                    telemetry={hudTelemetry}
                    zoneLabel={
                      WORLD_LOCATIONS.find((l) => l.id === worldState.activeZone)?.labelEn ||
                      'Open World'
                    }
                    hudScale={hudScale}
                    onOpenWorldMap={() => setDrawer('world_map')}
                  />
                )}
              </div>

              {/* Clean Crystal-Clear Top-Right Corner Cluster (Play, Voice, Tools) */}
              <div
                className="pointer-events-auto relative flex items-center justify-end gap-1.5 [@media(max-height:520px)]:gap-1"
                style={{ transform: `scale(${hudScale})`, transformOrigin: 'top right' }}
              >
                <button
                  type="button"
                  onClick={() => {
                    audioRef.current?.unlock();
                    const next = !exploreActive;
                    setExploreActive(next);
                    if (next && gameMode === 'movie') {
                      setGameMode('auto');
                      engineRef.current?.setMovieMode(false);
                    }
                    engineRef.current?.setExploreMode(next);
                  }}
                  title="Play & Drive Explore Mode"
                  aria-label="Toggle Play Explore Mode"
                  className={`flex h-10 cursor-pointer items-center gap-1.5 rounded-xl border px-3 text-xs font-bold shadow-sm transition-colors [@media(max-height:520px)]:h-8 [@media(max-height:520px)]:px-2 ${
                    exploreActive
                      ? 'border-[#38bdf8] bg-[#0f293d] text-[#e0f2fe]'
                      : 'border-[#e7d4be]/80 bg-[#fff8f0]/92 text-[#543929] hover:bg-white'
                  }`}
                >
                  <Gamepad2 className={`h-4 w-4 ${exploreActive ? 'text-[#38bdf8]' : 'text-[#c8624d]'}`} />
                  <span className="hidden sm:inline">{exploreActive ? 'Playing' : 'Play'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => void startVoiceCaptureWithConsentCheck()}
                  title="Speak to Motka, Motki, Choco & Jaggu"
                  aria-label="Voice Command"
                  className={`flex h-10 cursor-pointer items-center gap-1.5 rounded-xl border px-3 text-xs font-bold shadow-sm transition-colors [@media(max-height:520px)]:h-8 [@media(max-height:520px)]:px-2 ${
                    voiceStatus.recording || voiceStatus.active
                      ? 'border-[#2b7a4b] bg-[#215c38] text-white'
                      : 'border-[#e7d4be]/80 bg-[#fff8f0]/92 text-[#543929] hover:bg-white'
                  }`}
                >
                  {voiceStatus.recording || voiceStatus.active ? (
                    <Mic className="h-4 w-4" />
                  ) : (
                    <MicOff className="h-4 w-4 text-[#c8624d]" />
                  )}
                  <span className="hidden sm:inline">Voice</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setToolsMenuOpen((v) => !v);
                    setCameraMenuOpen(false);
                  }}
                  title="Corner Tools & Settings"
                  aria-label="Corner Tools & Settings"
                  className={`flex h-10 cursor-pointer items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold shadow-sm transition-colors [@media(max-height:520px)]:h-8 [@media(max-height:520px)]:px-2 ${
                    toolsMenuOpen
                      ? 'border-[#c8624d] bg-[#c8624d] text-white'
                      : 'border-[#e7d4be]/80 bg-[#fff8f0]/92 text-[#422c20] hover:bg-white'
                  }`}
                >
                  {toolsMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
                  <span className="hidden sm:inline">Tools</span>
                </button>

                {toolsMenuOpen && (
                  <div className="absolute top-12 right-0 z-30 w-64 max-h-[78dvh] overflow-y-auto rounded-2xl border border-[#e3ceb8] bg-[#fff8f0] p-2.5 text-xs text-[#3d291e] shadow-2xl [@media(max-height:520px)]:top-10">
                    <div className="mb-1.5 flex items-center justify-between px-1 text-[11px] font-bold text-[#7c5d49]">
                      <span>बॉस · Boss &amp; User Tools</span>
                      <div className="flex items-center gap-1">
                        {(['Boss', 'User'] as const).map((profileLabel) => {
                          const profiles = worldState.voiceProfiles || [];
                          const matched =
                            profiles.find((p) => p.name.toLowerCase() === profileLabel.toLowerCase()) ||
                            (profileLabel === 'Boss' ? profiles[0] : profiles[1]);
                          const isActive =
                            matched && worldState.settings.voiceOs?.activeProfileId === matched.id;
                          return (
                            <button
                              key={profileLabel}
                              type="button"
                              onClick={() => {
                                if (matched) {
                                  updateVoiceOsSettings({ activeProfileId: matched.id });
                                }
                              }}
                              className={`cursor-pointer rounded-md px-1.5 py-0.5 text-[10px] font-bold transition-colors ${
                                isActive
                                  ? 'bg-[#c8624d] text-white'
                                  : 'border border-[#e3ceb8] bg-white text-[#5a3d2d] hover:bg-[#f6e8da]'
                              }`}
                            >
                              {profileLabel}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setToolsMenuOpen(false);
                          setSmartTvState((prev) => ({ ...prev, open: true }));
                        }}
                        className="flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#e11d48]/30 bg-[#fff1f2] px-2.5 py-2 font-semibold text-[#be123c] hover:bg-[#ffe4e6]"
                      >
                        <Tv className="h-3.5 w-3.5 text-[#e11d48]" />
                        <span>Smart Mini TV</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setToolsMenuOpen(false);
                          engineRef.current?.triggerMelaRide('all');
                          setActiveCameraMode('amusement_park');
                          setWorldState((prev) =>
                            applyProgressUpdate(
                              {
                                ...prev,
                                activeActivity: 'mela_ride',
                                activeZone: 'amusement_park',
                                motkaZone: 'amusement_park',
                                motkiZone: 'amusement_park',
                              },
                              { zoneVisited: 'amusement_park', activityStarted: 'mela_ride' },
                            ),
                          );
                        }}
                        className="flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#d97706]/30 bg-[#fef3c7] px-2.5 py-2 font-semibold text-[#92400e] hover:bg-[#fde68a]"
                      >
                        <Sparkles className="h-3.5 w-3.5 text-[#d97706]" />
                        <span>Mela Rides</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setToolsMenuOpen(false);
                          toggleVirtualPhoneMode();
                        }}
                        className={`flex cursor-pointer items-center gap-1.5 rounded-xl border px-2.5 py-2 font-semibold ${
                          virtualPhone !== 'off'
                            ? 'border-[#38bdf8] bg-[#0f293d] text-[#e0f2fe]'
                            : 'border-[#ead7c3] bg-white hover:bg-[#f6e8da]'
                        }`}
                      >
                        <Smartphone className="h-3.5 w-3.5 text-[#c8624d]" />
                        <span>{virtualPhone !== 'off' ? 'Exit Phone' : 'Virtual Phone'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setToolsMenuOpen(false);
                          setMenuOpen(true);
                        }}
                        className="flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#ead7c3] bg-white px-2.5 py-2 font-semibold hover:bg-[#f6e8da]"
                      >
                        <Menu className="h-3.5 w-3.5 text-[#c8624d]" />
                        <span>Main Menu</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setToolsMenuOpen(false);
                          setDrawer('world_map');
                        }}
                        className="flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#ead7c3] bg-white px-2.5 py-2 font-semibold hover:bg-[#f6e8da]"
                      >
                        <MapIcon className="h-3.5 w-3.5 text-[#c8624d]" />
                        <span>World Map</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setToolsMenuOpen(false);
                          setExploreActive(true);
                          engineRef.current?.setExploreMode(true);
                          setCustomizingControls(true);
                        }}
                        className="flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#ead7c3] bg-white px-2.5 py-2 font-semibold hover:bg-[#f6e8da]"
                      >
                        <Sliders className="h-3.5 w-3.5 text-[#c8624d]" />
                        <span>Edit Buttons</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setToolsMenuOpen(false);
                          setDrawer('customize_game');
                        }}
                        className="flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#ead7c3] bg-white px-2.5 py-2 font-semibold hover:bg-[#f6e8da]"
                      >
                        <SlidersHorizontal className="h-3.5 w-3.5 text-[#c8624d]" />
                        <span>Customize</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setToolsMenuOpen(false);
                          void takeWorldPhoto();
                        }}
                        className="flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#ead7c3] bg-white px-2.5 py-2 font-semibold hover:bg-[#f6e8da]"
                      >
                        <Camera className="h-3.5 w-3.5 text-[#c8624d]" />
                        <span>Photo</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setCameraMenuOpen((v) => !v)}
                        className="flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#ead7c3] bg-white px-2.5 py-2 font-semibold hover:bg-[#f6e8da]"
                      >
                        <Video className="h-3.5 w-3.5 text-[#c8624d]" />
                        <span>8 Cameras</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (gameMode === 'movie') {
                            setGameMode('auto');
                            engineRef.current?.setMovieMode(false);
                          } else {
                            setGameMode('movie');
                            engineRef.current?.setMovieMode(true);
                            if (!busyRef.current) void runAutonomousStep();
                          }
                        }}
                        className={`flex cursor-pointer items-center gap-1.5 rounded-xl border px-2.5 py-2 font-semibold ${
                          gameMode === 'movie'
                            ? 'border-[#8f6041] bg-[#3f291d] text-white'
                            : 'border-[#ead7c3] bg-white hover:bg-[#f6e8da]'
                        }`}
                      >
                        <Film className="h-3.5 w-3.5" />
                        <span>{gameMode === 'movie' ? 'Movie On' : 'Movie Cam'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => void toggleFullscreenLandscape()}
                        className="flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#ead7c3] bg-white px-2.5 py-2 font-semibold hover:bg-[#f6e8da]"
                      >
                        {isFullscreen ? <Minimize2 className="h-3.5 w-3.5 text-[#c8624d]" /> : <Maximize2 className="h-3.5 w-3.5 text-[#c8624d]" />}
                        <span>{isFullscreen ? 'Exit Full' : 'Fullscreen'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={cycleWeatherAndTime}
                        className="flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#ead7c3] bg-white px-2.5 py-2 font-semibold hover:bg-[#f6e8da]"
                      >
                        <Sun className="h-3.5 w-3.5 text-[#c88c2c]" />
                        <span className="capitalize">{timeOfDay}</span>
                      </button>
                      <button
                        type="button"
                        onClick={toggleWeather}
                        className="flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#ead7c3] bg-white px-2.5 py-2 font-semibold hover:bg-[#f6e8da]"
                      >
                        <Cloud className="h-3.5 w-3.5 text-[#4a80a8]" />
                        <span className="truncate capitalize">{weather.replace('_', ' ')}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          updateSettings({
                            showSubtitles: !(worldState.settings.showSubtitles ?? true),
                          })
                        }
                        className="flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#ead7c3] bg-white px-2.5 py-2 font-semibold hover:bg-[#f6e8da]"
                      >
                        {(worldState.settings.showSubtitles ?? true) ? (
                          <MessageSquare className="h-3.5 w-3.5 text-[#c8624d]" />
                        ) : (
                          <MessageSquareOff className="h-3.5 w-3.5 text-[#a85548]" />
                        )}
                        <span>{(worldState.settings.showSubtitles ?? true) ? 'Subtitles On' : 'Subtitles Off'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          updateSettings({
                            voiceEnabled: !worldState.settings.voiceEnabled,
                            musicEnabled: !worldState.settings.voiceEnabled,
                          })
                        }
                        className="flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#ead7c3] bg-white px-2.5 py-2 font-semibold hover:bg-[#f6e8da]"
                      >
                        {worldState.settings.voiceEnabled ? (
                          <Volume2 className="h-3.5 w-3.5 text-[#2b7a4b]" />
                        ) : (
                          <VolumeX className="h-3.5 w-3.5 text-[#a85548]" />
                        )}
                        <span>{worldState.settings.voiceEnabled ? 'Audio On' : 'Audio Muted'}</span>
                      </button>
                    </div>
                    <div className="mt-2 flex items-center justify-between gap-2 border-t border-[#ead7c3] pt-2">
                      <PWAInstallButton variant="compact" />
                      <button
                        type="button"
                        onClick={() => {
                          setToolsMenuOpen(false);
                          setVoiceDrawerOpen(true);
                        }}
                        className="cursor-pointer rounded-lg bg-[#c8624d] px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-[#b55440]"
                      >
                        Voice OS
                      </button>
                    </div>
                    {cameraMenuOpen && (
                      <div className="mt-2 space-y-1 border-t border-[#ead7c3] pt-2">
                        {CAMERA_MODES.map((cam) => (
                          <button
                            key={cam.id}
                            type="button"
                            onClick={() => {
                              applyCameraPreset(cam.id);
                              setToolsMenuOpen(false);
                            }}
                            className={`flex w-full cursor-pointer items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs transition-colors ${
                              activeCameraMode === cam.id
                                ? 'bg-[#c8624d] font-semibold text-white'
                                : 'text-[#3d291e] hover:bg-[#f3e4d4]'
                            }`}
                          >
                            <span>{cam.label}</span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>

          {/* Bottom Unified Dock Zone */}
          <div className="flex flex-col items-center gap-2">
            {/* Gentle error notice if API failed */}
            {errorBanner && (
              <div className="pointer-events-auto flex max-w-md items-center gap-2 rounded-xl border border-[#dfa79c] bg-[#fff1ee] px-3.5 py-2 text-xs font-medium text-[#8a352b] shadow-sm">
                <span className="flex-1">{errorBanner}</span>
                <button
                  type="button"
                  onClick={() => setErrorBanner(null)}
                  className="cursor-pointer font-semibold underline"
                >
                  Dismiss
                </button>
              </div>
            )}

            {/* Floating Dialogue Subtitle (hidden when Audio-Only mode is active) */}
            {activeTurn && (worldState.settings.showSubtitles ?? true) && (
              <div
                className="pointer-events-auto max-w-xl rounded-2xl border border-[#e6d1ba] bg-[#fff9f2]/95 px-4 py-2.5 text-center shadow-lg [@media(max-height:520px)]:px-3 [@media(max-height:520px)]:py-1.5"
                style={{
                  maxWidth: 'min(580px, 92vw)',
                  transform: `scale(${subtitleScale})`,
                  transformOrigin: 'bottom center',
                }}
              >
                <div className="mb-0.5 flex flex-wrap items-center justify-center gap-x-2 gap-y-0.5 text-[11px] font-semibold [@media(max-height:520px)]:text-[10px]">
                  <span style={{ color: speakerMoodColor }}>{speakerLabel}</span>
                  <span className="text-[#c0a28a]" aria-hidden="true">·</span>
                  <span className="text-[#7c5d49]">
                    {VOICE_MOOD_META[activeTurn.voiceMood]?.labelEn || activeTurn.emotion}
                  </span>
                  <span className="text-[#c0a28a]" aria-hidden="true">·</span>
                  <span className="text-[#91725d]">
                    {EMOTION_META[activeTurn.emotion]?.labelHi}
                  </span>
                  {isSpeaking && (
                    <span className="text-[#b96d54]" aria-label="Speaking">
                      ♪
                    </span>
                  )}
                </div>
                <p className="text-sm font-medium leading-snug text-[#2f2018] sm:text-base [@media(max-height:520px)]:text-xs">
                  “{activeTurn.text}”
                </p>
              </div>
            )}

            {/* Interactive Typing / Voice Input Strip (only in Talk modes when dock open) */}
            {!dockCollapsed && gameMode !== 'auto' && gameMode !== 'movie' && (
              <div
                className="pointer-events-auto flex w-full flex-col gap-1.5 rounded-2xl border border-[#e5cfb8] bg-[#fff8f0]/95 p-2.5 shadow-lg [@media(max-height:520px)]:gap-1 [@media(max-height:520px)]:p-1.5"
                style={{ maxWidth: 'min(680px, 94vw)' }}
              >
                <div className="flex flex-wrap items-center gap-1.5 px-1 [@media(max-height:520px)]:hidden">
                  <span className="text-[11px] font-semibold text-[#7c5d49]">
                    Talking to{' '}
                    {gameMode === 'talk_motka'
                      ? worldState.customMotka.name
                      : gameMode === 'talk_motki'
                      ? worldState.customMotki.name
                      : gameMode === 'talk_choco'
                      ? worldState.customChoco?.name || 'चोको'
                      : gameMode === 'talk_jaggu'
                      ? worldState.customJaggu?.name || 'जग्गू'
                      : gameMode === 'talk_group'
                      ? 'Everyone (All 4)'
                      : 'Both'}
                  </span>
                  <span className="text-[#c7ab95]" aria-hidden="true">·</span>
                  {QUICK_PROMPTS.map((qp) => (
                    <button
                      key={qp}
                      type="button"
                      onClick={() => void sendPlayerMessage(qp)}
                      className="cursor-pointer rounded-md border border-[#e8d5c0] bg-white px-2 py-0.5 text-[11px] text-[#5a3d2d] hover:bg-[#f6e8da]"
                    >
                      {qp}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void startVoiceCaptureWithConsentCheck()}
                    disabled={isThinking || voiceStatus.transcribing}
                    aria-label={voiceStatus.recording || voiceStatus.active ? 'Stop voice listening' : 'Speak with microphone'}
                    className={`flex h-10 shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition-colors ${
                      voiceStatus.transcribing
                        ? 'border-[#d49b35] bg-[#d49b35] text-white'
                        : voiceStatus.recording || voiceStatus.active
                        ? 'border-[#b94444] bg-[#c94e4e] text-white'
                        : 'border-[#dec7b0] bg-white text-[#543929] hover:bg-[#f6e8da]'
                    }`}
                  >
                    {voiceStatus.transcribing ? (
                      <>
                        <Sparkles className="h-3.5 w-3.5" />
                        <span>Samajh raha hoon...</span>
                      </>
                    ) : voiceStatus.recording || voiceStatus.active ? (
                      <>
                        <Square className="h-3.5 w-3.5 fill-current" />
                        <span>
                          {voiceStatus.stage === 'hearing_speech'
                            ? 'Sun raha hoon...'
                            : voiceStatus.recording
                            ? 'Bolein...'
                            : 'Listening'}
                        </span>
                      </>
                    ) : (
                      <>
                        <Mic className="h-3.5 w-3.5 text-[#c8624d]" />
                        <span className="hidden sm:inline">Speak</span>
                      </>
                    )}
                  </button>

                  <form
                    className="flex flex-1 items-center gap-2"
                    onSubmit={(e) => {
                      e.preventDefault();
                      void sendPlayerMessage(typedText);
                    }}
                  >
                    <input
                      type="text"
                      value={typedText}
                      onChange={(e) => setTypedText(e.target.value)}
                      placeholder="हिंदी, Hinglish या English में लिखें..."
                      className="h-10 flex-1 rounded-xl border border-[#dec7b0] bg-white px-3.5 text-sm text-[#34241b] placeholder:text-[#a68a76] focus:border-[#c8624d] focus:outline-none"
                    />
                    <button
                      type="submit"
                      disabled={!typedText.trim() || isThinking}
                      aria-label="Send message"
                      className="flex h-10 shrink-0 cursor-pointer items-center gap-1.5 rounded-xl bg-[#c8624d] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#b55440] disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <Send className="h-3.5 w-3.5" />
                      <span className="hidden sm:inline">Send</span>
                    </button>
                  </form>
                </div>
              </div>
            )}

            {/* Multi-Step AI Task Plan Progress Strip (only when active multi-step plan runs) */}
            {taskPlan && taskPlan.tasks.length > 1 && taskPlan.status !== 'idle' && (
              <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-2 rounded-xl border border-[#e3ceb8] bg-[#fff8f0]/95 px-3 py-1.5 text-[11px] font-semibold text-[#4d3426] shadow-md">
                <span className="text-[#c8624d]">
                  Step {Math.min(taskPlan.tasks.length, taskPlan.currentIndex + 1)}/{taskPlan.tasks.length}
                </span>
                <span className="max-w-[200px] truncate text-[#3a261b]">
                  {taskPlan.tasks[taskPlan.currentIndex]?.label || taskPlan.title}
                </span>
                <span className="rounded bg-[#f1e1d0] px-1.5 py-0.5 text-[10px] uppercase text-[#6d4f3d]">
                  {taskPlan.status}
                </span>
                {taskPlan.status === 'running' && (
                  <>
                    <button
                      type="button"
                      onClick={() => taskPlannerRef.current?.pauseCurrentPlan()}
                      className="cursor-pointer rounded border border-[#dec7b0] bg-white px-2 py-0.5 text-[10px] hover:bg-[#f6e8da]"
                    >
                      Pause Plan
                    </button>
                    <button
                      type="button"
                      onClick={() => taskPlannerRef.current?.cancelCurrentPlan()}
                      className="cursor-pointer rounded border border-[#dfa79c] bg-[#fff1ee] px-2 py-0.5 text-[10px] text-[#8a352b] hover:bg-[#fde2dc]"
                    >
                      Cancel
                    </button>
                  </>
                )}
              </div>
            )}

            {/* Compact Voice Universe 5.0 Live Status Strip */}
            <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-1.5 rounded-full border border-[#e5cfb8] bg-[#fff8f0]/95 px-3 py-1 text-[11px] font-medium text-[#4d3426] shadow-md">
              <button
                type="button"
                onClick={() => void startVoiceCaptureWithConsentCheck()}
                className="flex cursor-pointer items-center gap-1 rounded-full px-1.5 py-0.5 font-semibold hover:bg-[#f3e4d4]"
              >
                {voiceStatus.active || voiceStatus.recording || voiceStatus.transcribing ? (
                  <Mic className="h-3.5 w-3.5 text-[#2b7a4b]" />
                ) : (
                  <MicOff className="h-3.5 w-3.5 text-[#8c6b56]" />
                )}
                <span>
                  {voiceStatus.transcribing
                    ? 'Transcribing...'
                    : voiceStatus.stage === 'hearing_speech'
                    ? 'Hearing you...'
                    : voiceStatus.recording
                    ? 'Speak now...'
                    : voiceStatus.active
                    ? voiceStatus.wakeWordArmed
                      ? `Say "${(worldState.settings.voiceOs || DEFAULT_VOICE_SETTINGS).wakeWord}"`
                      : 'Voice Active'
                    : micPermissionState === 'denied'
                    ? 'Mic Blocked (Tap)'
                    : !(worldState.settings.voiceOs || DEFAULT_VOICE_SETTINGS).micConsentGranted ||
                      micPermissionState === 'prompt'
                    ? 'Allow Mic'
                    : 'Mic Ready'}
                </span>
              </button>

              {(voiceStatus.active || voiceStatus.recording) && (
                <>
                  <div className="h-1.5 w-12 overflow-hidden rounded-full bg-[#ead7c3]">
                    <div
                      className="h-full bg-[#2b7a4b] transition-all duration-100"
                      style={{ width: `${Math.round(Math.min(1, voiceStatus.vadLevel) * 100)}%` }}
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => disableMicNow(false)}
                    className="cursor-pointer rounded-full border border-[#dfa79c] bg-[#fff1ee] px-2 py-0.5 text-[10px] font-semibold text-[#8a352b] hover:bg-[#fde2dc]"
                  >
                    Mute Mic
                  </button>
                </>
              )}

              <span className="text-[#c9b09a]" aria-hidden="true">·</span>

              <button
                type="button"
                onClick={() => setPausedGame(!isWorldPaused)}
                className={`flex cursor-pointer items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                  isWorldPaused
                    ? 'bg-[#c8624d] text-white'
                    : 'border border-[#e3ceb8] bg-white text-[#543929] hover:bg-[#f6e8da]'
                }`}
              >
                {isWorldPaused ? <Play className="h-3 w-3" /> : <Pause className="h-3 w-3" />}
                <span>{isWorldPaused ? 'Paused (Resume)' : 'Pause'}</span>
              </button>

              {voiceStatus.interimText && (
                <span className="max-w-[160px] truncate text-[10px] italic text-[#7c5d49]">
                  “{voiceStatus.interimText}”
                </span>
              )}

              {voiceActionFeedback && !voiceStatus.interimText && (
                <span className="max-w-[220px] truncate text-[10px] font-semibold text-[#215c38]">
                  ✓ {voiceActionFeedback}
                </span>
              )}
            </div>

            {/* Collapsible Dock Toggle + Main Bottom Control Dock */}
            <div
              className="pointer-events-auto flex flex-col items-center"
              style={{ transform: `scale(${hudScale})`, transformOrigin: 'bottom center' }}
            >
              <button
                type="button"
                onClick={() => setDockCollapsed((v) => !v)}
                className="mb-1 flex cursor-pointer items-center gap-1 rounded-full border border-[#e7d4be]/90 bg-[#fff8f0]/92 px-3 py-1 text-[11px] font-semibold text-[#5a3d2d] shadow-sm hover:bg-white"
              >
                {dockCollapsed ? (
                  <>
                    <ChevronUp className="h-3.5 w-3.5" />
                    <span>Show Controls</span>
                  </>
                ) : (
                  <>
                    <ChevronDown className="h-3.5 w-3.5" />
                    <span>Hide</span>
                  </>
                )}
              </button>

              {!dockCollapsed && (
                <div
                  className="flex flex-nowrap items-center justify-start gap-1 overflow-x-auto rounded-2xl border border-[#e5cfb8] bg-[#fff8f0]/95 p-1.5 shadow-xl sm:flex-wrap sm:justify-center [@media(max-height:520px)]:p-1"
                  style={{ maxWidth: 'min(980px, 96vw)' }}
                >
                  <button
                    type="button"
                    onClick={() => {
                      audioRef.current?.unlock();
                      const next = !exploreActive;
                      setExploreActive(next);
                      if (next) {
                        setGameMode('auto');
                        engineRef.current?.setMovieMode(false);
                      }
                      engineRef.current?.setExploreMode(next);
                    }}
                    className={`flex cursor-pointer items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold whitespace-nowrap transition-colors ${
                      exploreActive
                        ? 'bg-[#0f293d] text-[#e0f2fe]'
                        : 'text-[#4d3426] hover:bg-[#f2e2d2]'
                    }`}
                  >
                    <Gamepad2 className="h-3.5 w-3.5" />
                    <span>{exploreActive ? 'Exit Play' : 'Play / Drive'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      voiceOverrideUntilRef.current = 0;
                      manualHoldRef.current = false;
                      setExploreActive(false);
                      engineRef.current?.setExploreMode(false);
                      setGameMode('auto');
                      engineRef.current?.setMovieMode(false);
                      engineRef.current?.focusOnPair();
                    }}
                    className={`flex cursor-pointer items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold whitespace-nowrap transition-colors ${
                      gameMode === 'auto' && !exploreActive
                        ? 'bg-[#c8624d] text-white'
                        : 'text-[#4d3426] hover:bg-[#f2e2d2]'
                    }`}
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    <span>Auto Life</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      voiceOverrideUntilRef.current = 0;
                      manualHoldRef.current = false;
                      setExploreActive(false);
                      engineRef.current?.setExploreMode(false);
                      setGameMode('movie');
                      engineRef.current?.setMovieMode(true);
                      if (!busyRef.current) void runAutonomousStep();
                    }}
                    className={`flex cursor-pointer items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold whitespace-nowrap transition-colors ${
                      gameMode === 'movie'
                        ? 'bg-[#3f291d] text-[#fff6ea]'
                        : 'text-[#4d3426] hover:bg-[#f2e2d2]'
                    }`}
                  >
                    <Film className="h-3.5 w-3.5" />
                    <span>Movie</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setGameMode('talk_motka');
                      engineRef.current?.setMovieMode(false);
                      engineRef.current?.setCameraPreset('motka');
                    }}
                    className={`cursor-pointer rounded-xl px-3 py-2 text-xs font-semibold whitespace-nowrap transition-colors ${
                      gameMode === 'talk_motka'
                        ? 'bg-[#8f6041] text-white'
                        : 'text-[#4d3426] hover:bg-[#f2e2d2]'
                    }`}
                  >
                    {worldState.customMotka.name}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setGameMode('talk_motki');
                      engineRef.current?.setMovieMode(false);
                      engineRef.current?.setCameraPreset('motki');
                    }}
                    className={`cursor-pointer rounded-xl px-3 py-2 text-xs font-semibold whitespace-nowrap transition-colors ${
                      gameMode === 'talk_motki'
                        ? 'bg-[#b35c74] text-white'
                        : 'text-[#4d3426] hover:bg-[#f2e2d2]'
                    }`}
                  >
                    {worldState.customMotki.name}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setGameMode('talk_both');
                      engineRef.current?.setMovieMode(false);
                      engineRef.current?.focusOnPair();
                    }}
                    className={`flex cursor-pointer items-center gap-1 rounded-xl px-3 py-2 text-xs font-semibold whitespace-nowrap transition-colors ${
                      gameMode === 'talk_both'
                        ? 'bg-[#c8624d] text-white'
                        : 'text-[#4d3426] hover:bg-[#f2e2d2]'
                    }`}
                  >
                    <Users className="h-3.5 w-3.5" />
                    <span>Both</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setGameMode('talk_choco');
                      engineRef.current?.setMovieMode(false);
                      engineRef.current?.setCameraPreset('choco');
                    }}
                    className={`cursor-pointer rounded-xl px-3 py-2 text-xs font-semibold whitespace-nowrap transition-colors ${
                      gameMode === 'talk_choco'
                        ? 'bg-[#b45309] text-white'
                        : 'text-[#4d3426] hover:bg-[#f2e2d2]'
                    }`}
                  >
                    {worldState.customChoco?.name || 'चोको'}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setGameMode('talk_jaggu');
                      engineRef.current?.setMovieMode(false);
                      engineRef.current?.setCameraPreset('jaggu');
                    }}
                    className={`cursor-pointer rounded-xl px-3 py-2 text-xs font-semibold whitespace-nowrap transition-colors ${
                      gameMode === 'talk_jaggu'
                        ? 'bg-[#0e7490] text-white'
                        : 'text-[#4d3426] hover:bg-[#f2e2d2]'
                    }`}
                  >
                    {worldState.customJaggu?.name || 'जग्गू'}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      handleTriggerActivity('propose');
                      audioRef.current?.playSfx('heart');
                    }}
                    className="flex cursor-pointer items-center gap-1 rounded-xl px-3 py-2 text-xs font-semibold text-[#9d174d] whitespace-nowrap hover:bg-[#fce7f3]"
                  >
                    <Heart className="h-3.5 w-3.5" />
                    <span>Love Story</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleVisitZone('boxing_ring', 'boxing', 'boxing_ring')}
                    className="flex cursor-pointer items-center gap-1 rounded-xl px-3 py-2 text-xs font-semibold text-[#991b1b] whitespace-nowrap hover:bg-[#fee2e2]"
                  >
                    <Swords className="h-3.5 w-3.5" />
                    <span>Boxing</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleVisitZone('race_track', 'racing', 'race_track')}
                    className="flex cursor-pointer items-center gap-1 rounded-xl px-3 py-2 text-xs font-semibold text-[#1e40af] whitespace-nowrap hover:bg-[#dbeafe]"
                  >
                    <Flag className="h-3.5 w-3.5" />
                    <span>Racing</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleVisitZone('pond_pier', 'fishing', 'pond')}
                    className="flex cursor-pointer items-center gap-1 rounded-xl px-3 py-2 text-xs font-semibold text-[#065f46] whitespace-nowrap hover:bg-[#d1fae5]"
                  >
                    <Fish className="h-3.5 w-3.5" />
                    <span>Fishing</span>
                  </button>

                  <span className="mx-0.5 hidden h-5 w-px bg-[#e3ccb5] sm:block" aria-hidden="true" />

                  <button
                    type="button"
                    onClick={() => {
                      if (gameMode === 'auto' || gameMode === 'movie') {
                        setGameMode('talk_both');
                        engineRef.current?.setMovieMode(false);
                      }
                      setInputMode('voice');
                      void startVoiceCaptureWithConsentCheck();
                    }}
                    className={`flex cursor-pointer items-center gap-1 rounded-xl px-3 py-2 text-xs font-semibold whitespace-nowrap transition-colors ${
                      voiceStatus.recording || voiceStatus.active
                        ? 'bg-[#2b7a4b] text-white'
                        : 'text-[#4d3426] hover:bg-[#f2e2d2]'
                    }`}
                  >
                    <Mic className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">Voice</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setVoiceDrawerOpen(true)}
                    className="flex cursor-pointer items-center gap-1 rounded-xl px-3 py-2 text-xs font-semibold text-[#4d3426] whitespace-nowrap hover:bg-[#f2e2d2]"
                  >
                    <Sparkles className="h-3.5 w-3.5 text-[#c8624d]" />
                    <span className="hidden sm:inline">Voice OS</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      if (gameMode === 'auto' || gameMode === 'movie') {
                        setGameMode('talk_both');
                        engineRef.current?.setMovieMode(false);
                      }
                      setInputMode('typing');
                    }}
                    className={`flex cursor-pointer items-center gap-1 rounded-xl px-3 py-2 text-xs font-semibold whitespace-nowrap transition-colors ${
                      inputMode === 'typing' && gameMode !== 'auto' && gameMode !== 'movie'
                        ? 'bg-[#f2e2d2] text-[#3d291e]'
                        : 'text-[#4d3426] hover:bg-[#f2e2d2]'
                    }`}
                  >
                    <Keyboard className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">Type</span>
                  </button>

                  <span className="mx-0.5 hidden h-5 w-px bg-[#e3ccb5] sm:block" aria-hidden="true" />

                  <button
                    type="button"
                    onClick={() => setDrawer('world_map')}
                    className="flex cursor-pointer items-center gap-1 rounded-xl px-3 py-2 text-xs font-semibold text-[#4d3426] whitespace-nowrap hover:bg-[#f2e2d2]"
                  >
                    <MapIcon className="h-3.5 w-3.5 text-[#c4604a]" />
                    <span className="hidden md:inline">Map</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setDrawer('activities')}
                    className="flex cursor-pointer items-center gap-1 rounded-xl px-3 py-2 text-xs font-semibold text-[#4d3426] whitespace-nowrap hover:bg-[#f2e2d2]"
                  >
                    <Activity className="h-3.5 w-3.5 text-[#c4604a]" />
                    <span className="hidden md:inline">Activities</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setDrawer('memories')}
                    className="flex cursor-pointer items-center gap-1 rounded-xl px-3 py-2 text-xs font-semibold text-[#4d3426] whitespace-nowrap hover:bg-[#f2e2d2]"
                  >
                    <BookHeart className="h-3.5 w-3.5 text-[#c4604a]" />
                    <span className="hidden md:inline">Memories</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setDrawer('customize_game')}
                    className="flex cursor-pointer items-center gap-1 rounded-xl px-3 py-2 text-xs font-semibold text-[#4d3426] whitespace-nowrap hover:bg-[#f2e2d2]"
                  >
                    <SlidersHorizontal className="h-3.5 w-3.5 text-[#c4604a]" />
                    {!hudCompact && <span className="hidden md:inline">Customize</span>}
                  </button>

                  <button
                    type="button"
                    onClick={() => setV4Drawer('ai_studio')}
                    className="flex cursor-pointer items-center gap-1 rounded-xl px-3 py-2 text-xs font-semibold text-[#4d3426] whitespace-nowrap hover:bg-[#f2e2d2]"
                  >
                    <Brain className="h-3.5 w-3.5 text-[#c4604a]" />
                    {!hudCompact && <span className="hidden md:inline">AI 4.0</span>}
                  </button>

                  <button
                    type="button"
                    onClick={() => setV4Drawer('missions')}
                    className="flex cursor-pointer items-center gap-1 rounded-xl px-3 py-2 text-xs font-semibold text-[#4d3426] whitespace-nowrap hover:bg-[#f2e2d2]"
                  >
                    <Trophy className="h-3.5 w-3.5 text-[#c4604a]" />
                    {!hudCompact && <span className="hidden md:inline">Missions</span>}
                  </button>

                  <button
                    type="button"
                    onClick={() => setV4Drawer('multiplayer')}
                    className={`flex cursor-pointer items-center gap-1 rounded-xl px-3 py-2 text-xs font-semibold whitespace-nowrap ${
                      mpRoom ? 'bg-[#3b945e] text-white' : 'text-[#4d3426] hover:bg-[#f2e2d2]'
                    }`}
                  >
                    <Cloud className={`h-3.5 w-3.5 ${mpRoom ? 'text-white' : 'text-[#c4604a]'}`} />
                    {!hudCompact && (
                      <span className="hidden md:inline">{mpRoom ? mpRoom.roomCode : 'Co-op'}</span>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => setV4Drawer('home_designer')}
                    className="flex cursor-pointer items-center gap-1 rounded-xl px-3 py-2 text-xs font-semibold text-[#4d3426] whitespace-nowrap hover:bg-[#f2e2d2]"
                  >
                    <Palette className="h-3.5 w-3.5 text-[#c4604a]" />
                    {!hudCompact && <span className="hidden lg:inline">Villa</span>}
                  </button>

                  <button
                    type="button"
                    onClick={() => setDrawer('game_settings')}
                    className="flex cursor-pointer items-center gap-1 rounded-xl px-3 py-2 text-xs font-semibold text-[#4d3426] whitespace-nowrap hover:bg-[#f2e2d2]"
                  >
                    <Settings className="h-3.5 w-3.5 text-[#c4604a]" />
                    {!hudCompact && <span className="hidden md:inline">Settings</span>}
                  </button>
                </div>
              )}
            </div>
          </div>
          </div>

          {/* Playable GTA / PUBG Touch Analog Stick & Customizable Action Pad */}
          {(exploreActive || customizingControls) && (hudTelemetry || engineRef.current) && (
            <ExploreActionPad
              telemetry={hudTelemetry || engineRef.current!.getHudTelemetry()}
              showTouchPad={(worldState.settings.showTouchControls ?? false) || isTouchDevice}
              currentZone={worldState.activeZone}
              customControls={worldState.settings.customControls || DEFAULT_CUSTOM_CONTROLS}
              isCustomizing={customizingControls}
              onUpdateCustomControls={(next) => updateSettings({ customControls: next })}
              onDoneCustomizing={() => setCustomizingControls(false)}
              onJoystick={(mx, my, sprint) => engineRef.current?.setTouchControlsInput(mx, my, sprint)}
              onJump={() => {
                audioRef.current?.unlock();
                engineRef.current?.triggerJump();
              }}
              onFlip={() => {
                audioRef.current?.unlock();
                engineRef.current?.triggerFlip('both');
              }}
              onAction={() => {
                audioRef.current?.unlock();
                if (worldState.activeZone === 'boxing_ring') {
                  handleTriggerActivity('boxing');
                } else if (worldState.activeZone === 'pond_pier' || worldState.activeZone === 'beach') {
                  handleTriggerActivity('fishing');
                } else if (worldState.activeZone === 'race_track') {
                  handleTriggerActivity('racing');
                } else {
                  engineRef.current?.triggerPropose();
                  audioRef.current?.playSfx('heart');
                }
              }}
              onToggleDrive={() => {
                audioRef.current?.unlock();
                engineRef.current?.toggleDriveCar();
              }}
              onHorn={() => {
                audioRef.current?.unlock();
                audioRef.current?.playSfx('horn');
              }}
              onBoost={(active) => {
                audioRef.current?.unlock();
                if (active) audioRef.current?.playSfx('boost');
                engineRef.current?.triggerNitro(active);
              }}
            />
          )}
        </>
      )}

      {/* 12-Button Dashboard Modal */}
      <DashboardModal
        open={menuOpen}
        onClose={() => setMenuOpen(false)}
        onAction={handleDashboardAction}
        bondScore={worldState.bondScore}
        totalMinutes={worldState.totalMinutesTogether}
        memoriesCount={memoriesCount}
      />

      {/* Feature Drawers */}
      <Drawers
        active={drawer}
        onClose={() => setDrawer(null)}
        onSwitchDrawer={setDrawer}
        worldState={worldState}
        activeCamera={activeCameraMode}
        onTriggerActivity={handleTriggerActivity}
        onTriggerCategory={(cat) => void runAutonomousStep(cat)}
        onVisitZone={handleVisitZone}
        onPreviewVoice={(sp, mood) => void handlePreviewVoice(sp, mood)}
        previewingVoice={previewingVoice}
        onUpdateCustom={updateCustom}
        onUpdatePersonality={updatePersonality}
        onUpdateSettings={updateSettings}
        onCameraPreset={applyCameraPreset}
        onSelectVehicle={handleSelectVehicle}
        onDriveNow={handleDriveNow}
        onAutoDetectGraphics={handleAutoDetectGraphics}
        onUpdatePrivacy={handleUpdatePrivacy}
        onDeleteMemory={handleDeleteMemory}
        micPermissionState={micPermissionState}
        micPermissionError={micPermissionError}
        onRequestMicPermission={() => void requestNativeMicPermission()}
        onCustomizeTouchControls={() => {
          setExploreActive(true);
          engineRef.current?.setExploreMode(true);
          setCustomizingControls(true);
        }}
        onResetAll={handleResetAll}
      />

      {/* 4.0 Multiplayer, Personal ID, 3D Avatar, Friends, Villa Designer, AI Brain 4.0 Studio & Missions Drawers */}
      <V4StudioDrawers
        active={v4Drawer}
        onClose={() => setV4Drawer(null)}
        worldState={worldState}
        mpTab={mpTab}
        onChangeMpTab={setMpTab}
        authUser={authUser}
        authReady={authReady}
        cloudStatus={cloudStatus}
        onSignInGoogle={() => void handleSignInGoogle()}
        onSignOut={() => void signOutUser()}
        onCloudSaveNow={() => void handleCloudSaveNow()}
        onCloudRestore={() => void handleCloudRestore()}
        onCloudDelete={() => void handleCloudDelete()}
        mpStatus={mpStatus}
        mpRoom={mpRoom}
        mpRole={mpRole}
        onChangeMpRole={setMpRole}
        onCreateRoom={(isPriv) => {
          const prof = worldState.playerProfile;
          mpClientRef.current?.createRoom({
            name: prof?.displayName || authUser?.displayName || 'Player',
            uid: authUser?.uid,
            playerTag: prof?.playerTag,
            avatar: prof?.avatar,
            role: mpRole,
            isPrivate: isPriv,
            activeZone: worldState.activeZone,
            activeActivity: worldState.activeActivity,
            weather,
            timeOfDay,
          });
        }}
        onJoinRoom={(code) => {
          const prof = worldState.playerProfile;
          mpClientRef.current?.joinRoom({
            roomCode: code,
            name: prof?.displayName || authUser?.displayName || 'Player',
            uid: authUser?.uid,
            playerTag: prof?.playerTag,
            avatar: prof?.avatar,
            role: mpRole,
          });
        }}
        onLeaveRoom={() => {
          handleStopRtcVoice();
          mpClientRef.current?.leaveRoom();
        }}
        onSendRoomChat={(text) => mpClientRef.current?.sendChat(text)}
        rtcActive={rtcActive}
        rtcMuted={rtcMuted}
        rtcLocalSpeaking={rtcLocalSpeaking}
        onStartRtcVoice={() => void handleStartRtcVoice()}
        onToggleRtcMute={handleToggleRtcMute}
        onStopRtcVoice={handleStopRtcVoice}
        onUpdatePlayerProfile={handleUpdatePlayerProfile}
        onUpdatePlayerAvatar={handleUpdatePlayerAvatar}
        onPublishTagCard={async () => {
          if (!authUser) {
            setErrorBanner('Sign in with Google first to sync your Personal ID card.');
            return;
          }
          const prof = worldStateRef.current.playerProfile;
          if (!prof) return;
          await publishPlayerTag(authUser, prof);
          await syncUserProfile(authUser, mpRole, worldStateRef.current.memoryPrivacy.cloudSyncEnabled, prof);
          setCloudStatus('ID Card Synced');
        }}
        friends={friends}
        squads={squads}
        onLookupTag={(tag) => lookupPlayerByTag(tag)}
        onSendFriendRequest={async (target) => {
          if (!authUser) throw new Error('Sign in with Google first to send friend requests.');
          const prof = worldStateRef.current.playerProfile || createDefaultPlayerProfile(authUser.displayName || 'Boss');
          await sendFriendRequest(authUser, prof, target);
        }}
        onRespondFriend={(pairId, accept) => respondFriendRequest(pairId, accept)}
        onSubscribePrivateChat={(pairId, cb) => subscribePrivateMessages(pairId, cb)}
        onSendPrivateMessage={async (friend, text) => {
          const prof = worldStateRef.current.playerProfile;
          const uid = authUser?.uid || 'local';
          const peerUid = friend.uidA === uid ? friend.uidB : friend.uidA;
          mpClientRef.current?.sendDmRelay(peerUid, text);
          await sendPrivateMessage(
            friend.pairId,
            uid,
            prof?.displayName || authUser?.displayName || 'Player',
            prof?.playerTag || 'MM-LOCAL',
            text,
          );
        }}
        onCreateSquadGroup={async (name) => {
          if (!authUser) {
            setErrorBanner('Sign in with Google first to create a squad.');
            return null;
          }
          return createSquadGroup(authUser, name);
        }}
        onJoinSquadGroup={async (groupId) => {
          if (!authUser) {
            setErrorBanner('Sign in with Google first to join a squad.');
            return null;
          }
          return joinSquadGroupById(authUser, groupId);
        }}
        onSubscribeSquadChat={(groupId, cb) => subscribeSquadMessages(groupId, cb)}
        onSendSquadMessage={async (groupId, text) => {
          const prof = worldStateRef.current.playerProfile;
          await sendSquadGroupMessage(
            groupId,
            authUser?.uid || 'local',
            prof?.displayName || authUser?.displayName || 'Player',
            prof?.playerTag || 'MM-LOCAL',
            text,
          );
        }}
        onUpdateHomeCustom={handleUpdateHomeCustom}
        onGenerateSurprise={handleGenerateSurprise}
        onGenerateDream={handleGenerateDream}
        onGoToZone={(z, a) => {
          const loc = WORLD_LOCATIONS.find((l) => l.id === z);
          handleVisitZone(z, a, loc?.cameraPreset || 'wide_city');
        }}
        onOpenNpcChat={(npc) => {
          setV4Drawer(null);
          setActiveNpc(npc);
        }}
      />

      <NpcChatModal
        npc={activeNpc}
        memoryNote={activeNpc ? worldState.npcMemoryNotes[activeNpc.id] || '' : ''}
        timeOfDay={timeOfDay}
        playerName={
          worldState.settings.voiceOs?.activeProfileId === 'prof_guest'
            ? 'User'
            : worldState.playerProfile?.displayName || 'Boss'
        }
        onClose={() => setActiveNpc(null)}
        onSpeakNpcReply={(npc, replyText) => {
          void playTurnSequence([
            {
              speaker: 'npc',
              npcId: npc.id,
              text: replyText,
              emotion: 'Happy',
              voiceMood: 'Happy',
            },
          ]);
        }}
        onMemoryUpdated={(npcId, note) => {
          setWorldState((prev) =>
            applyProgressUpdate(
              {
                ...prev,
                npcMemoryNotes: { ...prev.npcMemoryNotes, [npcId]: note },
              },
              { npcTalked: true },
            ),
          );
        }}
      />

      <SmartMiniTvModal
        tvState={smartTvState}
        onUpdateTv={(patch) => setSmartTvState((prev) => ({ ...prev, ...patch }))}
        onClose={() => setSmartTvState((prev) => ({ ...prev, open: false }))}
        onQuickWorldAction={(act) => {
          if (screenRef.current === 'title') {
            engineRef.current?.setTitleMode(false);
            setScreen('playing');
          }
          if (act === 'mela') {
            engineRef.current?.triggerMelaRide('all');
            setActiveCameraMode('amusement_park');
          } else if (act === 'dragon') {
            engineRef.current?.triggerMelaRide('dragon');
            setActiveCameraMode('amusement_park');
          } else if (act === 'boxing') {
            engineRef.current?.setActivityAndZone('boxing', 'boxing_ring');
            engineRef.current?.setCameraPreset('boxing_ring');
            setActiveCameraMode('boxing_ring');
          } else if (act === 'racing') {
            engineRef.current?.setActivityAndZone('racing', 'race_track');
            engineRef.current?.setCameraPreset('race_track');
            setActiveCameraMode('race_track');
          } else if (act === 'house') {
            engineRef.current?.setActivityAndZone('watch_tv', 'house_living');
            engineRef.current?.setCameraPreset('living_room');
            setActiveCameraMode('living_room');
          }
        }}
      />

      {/* Voice Universe 5.0 Studio Drawer */}
      <VoiceUniverseDrawer
        open={voiceDrawerOpen}
        onClose={() => setVoiceDrawerOpen(false)}
        worldState={worldState}
        micActive={voiceStatus.active}
        micRecording={voiceStatus.recording}
        vadLevel={voiceStatus.vadLevel}
        micPermissionState={micPermissionState}
        micPermissionError={micPermissionError}
        lastActionFeedback={voiceActionFeedback}
        canUndoRoutine={canUndoRoutine}
        onUndoRoutine={handleUndoRoutine}
        onUpdateVoiceSettings={updateVoiceOsSettings}
        onUpdateWorldSettings={updateSettings}
        onRequestMicToggle={() => void startVoiceCaptureWithConsentCheck()}
        onRequestNativeMicPermission={() => void requestNativeMicPermission()}
        onDisableMicNow={() => disableMicNow(true)}
        onPreviewVoice={(sp, mood) => void handlePreviewVoice(sp, mood)}
        onAddProfile={(prof: VoiceSpeakerProfile) =>
          setWorldState((prev) => ({
            ...prev,
            voiceProfiles: [...(prev.voiceProfiles || []), prof],
            settings: {
              ...prev.settings,
              voiceOs: {
                ...(prev.settings.voiceOs || DEFAULT_VOICE_SETTINGS),
                activeProfileId: prof.id,
              },
            },
          }))
        }
        onDeleteProfile={(id) =>
          setWorldState((prev) => ({
            ...prev,
            voiceProfiles: (prev.voiceProfiles || []).filter((p) => p.id !== id),
            settings: {
              ...prev.settings,
              voiceOs: {
                ...(prev.settings.voiceOs || DEFAULT_VOICE_SETTINGS),
                activeProfileId:
                  prev.settings.voiceOs?.activeProfileId === id
                    ? 'prof_owner'
                    : prev.settings.voiceOs?.activeProfileId || 'prof_owner',
              },
            },
          }))
        }
        onAddRoutine={(r: VoiceRoutine) =>
          setWorldState((prev) => ({
            ...prev,
            voiceRoutines: [r, ...(prev.voiceRoutines || [])].slice(0, 20),
          }))
        }
        onDeleteRoutine={(id) =>
          setWorldState((prev) => ({
            ...prev,
            voiceRoutines: (prev.voiceRoutines || []).filter((r) => r.id !== id),
          }))
        }
        onRunRoutine={(r) => {
          setVoiceDrawerOpen(false);
          void sendPlayerMessage(r.triggerPhrase);
        }}
        onAddCustomCommand={(cmd: CustomVoiceCommand) =>
          setWorldState((prev) => ({
            ...prev,
            customVoiceCommands: [cmd, ...(prev.customVoiceCommands || [])].slice(0, 25),
          }))
        }
        onEditCustomCommand={(updated: CustomVoiceCommand) =>
          setWorldState((prev) => ({
            ...prev,
            customVoiceCommands: (prev.customVoiceCommands || []).map((c) =>
              c.id === updated.id ? updated : c,
            ),
          }))
        }
        onDeleteCustomCommand={(id) =>
          setWorldState((prev) => ({
            ...prev,
            customVoiceCommands: (prev.customVoiceCommands || []).filter((c) => c.id !== id),
          }))
        }
        shortcutSuggestions={shortcutSuggestions}
        onApproveSuggestion={(sugg) => {
          const newCmd: CustomVoiceCommand = {
            id: `cmd-${Date.now()}`,
            phrase: sugg.phrase,
            actionType: sugg.actionType,
            param: sugg.param,
            target: 'both',
          };
          setWorldState((prev) => ({
            ...prev,
            customVoiceCommands: [newCmd, ...(prev.customVoiceCommands || [])].slice(0, 25),
          }));
          learningTrackerRef.current.dismissSuggestion(sugg.phrase);
          setShortcutSuggestions((prev) => prev.filter((s) => s.phrase !== sugg.phrase));
        }}
        onDismissSuggestion={(phrase) => {
          learningTrackerRef.current.dismissSuggestion(phrase);
          setShortcutSuggestions((prev) => prev.filter((s) => s.phrase !== phrase));
        }}
        onOpenMemories={() => {
          setVoiceDrawerOpen(false);
          setDrawer('memories');
        }}
      />

      {/* Explicit Microphone Consent & Phone Permission Recovery Modal */}
      {micConsentOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#231812]/65 p-4"
          onClick={() => {
            setPendingMicAfterConsent(false);
            setMicConsentOpen(false);
          }}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-[#e3ceb8] bg-[#fff8f0] p-5 text-[#34241b] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-2 text-[#3d291e]">
              <Mic className="h-5 w-5 text-[#c8624d]" />
              <h3 className="font-display text-lg font-bold">
                {micPermissionState === 'denied' || micPermissionError
                  ? 'Phone Microphone Permission Needed'
                  : 'Enable Voice Control?'}
              </h3>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-[#5c4030]">
              {micPermissionError
                ? micPermissionError
                : 'Motka & Motki Voice Universe 5.0 uses your microphone only while voice listening is enabled so you can speak in Hindi, Hinglish, or English. No raw audio recordings are permanently stored, and you can mute or revoke consent anytime.'}
            </p>
            {(micPermissionState === 'denied' || micPermissionError) && (
              <div className="mt-3 rounded-xl border border-[#eab8b0] bg-[#fdf1ef] p-3 text-[11px] leading-relaxed text-[#7a2820]">
                <p className="font-bold">Phone par Microphone Permission kaise chalu karein:</p>
                <ul className="mt-1 list-disc space-y-1 pl-4">
                  <li>
                    <strong>Android Installed App / APK:</strong> Phone Settings → Apps → Motka &amp; Motki → Permissions → Microphone → <strong>Allow</strong>.
                  </li>
                  <li>
                    <strong>Chrome PWA (Web App):</strong> Address bar ke Lock / Tune icon ya Chrome Settings → Site Settings → Microphone → is site ko <strong>Allow</strong> karein.
                  </li>
                  <li>
                    <strong>iPhone / iPad Safari:</strong> Settings → Safari → Microphone → <strong>Ask / Allow</strong>.
                  </li>
                </ul>
              </div>
            )}
            <div className="mt-4 flex flex-wrap justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setPendingMicAfterConsent(false);
                  setMicConsentOpen(false);
                }}
                className="cursor-pointer rounded-xl border border-[#dec7b0] bg-white px-4 py-2 text-xs font-semibold text-[#543929] hover:bg-[#f6e8da]"
              >
                Keep Muted
              </button>
              <button
                type="button"
                onClick={() => {
                  audioRef.current?.unlock();
                  updateVoiceOsSettings({ micConsentGranted: true });
                  setMicPermissionError(null);
                  const shouldStartCapture = pendingMicAfterConsent;
                  setPendingMicAfterConsent(false);
                  setMicConsentOpen(false);
                  const mode =
                    (worldStateRef.current.settings.voiceOs || DEFAULT_VOICE_SETTINGS).listeningMode;
                  // Call getUserMedia synchronously inside click handler so Android WebAPK/Safari preserves user gesture!
                  if (shouldStartCapture) {
                    if (mode === 'push_to_talk') {
                      void voiceManagerRef.current?.togglePushToTalkRecording();
                    } else {
                      void voiceManagerRef.current?.startContinuousListening();
                    }
                  } else {
                    void requestNativeMicPermission();
                  }
                }}
                className="cursor-pointer rounded-xl bg-[#c8624d] px-4 py-2 text-xs font-semibold text-white hover:bg-[#b55440]"
              >
                {micPermissionState === 'denied' || micPermissionError
                  ? 'Retry Mic Permission'
                  : 'Allow Microphone'}
              </button>
            </div>
          </div>
        </div>
      )}

      {virtualPhone !== 'off' && (
        <VirtualPhoneOverlay
          activeApp={virtualPhoneApp}
          recentsOpen={virtualPhoneRecentsOpen}
          recentApps={virtualPhoneRecentApps}
          activeCall={virtualPhoneActiveCall}
          browserUrl={virtualPhoneBrowserUrl}
          youtubeQuery={virtualPhoneYoutubeQuery}
          orientation={virtualPhone}
          touchPadEnabled={Boolean(worldState.settings.showTouchControls)}
          onSelectApp={openVirtualApp}
          onCloseRecents={() => setVirtualPhoneRecentsOpen(false)}
          onRemoveRecent={(appId) => {
            setVirtualPhoneRecentApps((prev) => prev.filter((a) => a !== appId));
            if (virtualPhoneApp === appId) setVirtualPhoneApp('home');
          }}
          onClearRecents={() => {
            setVirtualPhoneRecentApps(['game']);
            if (virtualPhoneApp !== 'game') setVirtualPhoneApp('home');
          }}
          onStartCall={(name, phone) =>
            setVirtualPhoneActiveCall({
              name,
              phone,
              startedAt: Date.now(),
              status: 'ringing',
            })
          }
          onEndCall={() => setVirtualPhoneActiveCall(null)}
          onToggleOrientation={() =>
            setVirtualPhone((p) => (p === 'portrait' ? 'landscape' : 'portrait'))
          }
          onToggleTouchPad={() =>
            updateSettings({ showTouchControls: !(worldState.settings.showTouchControls ?? false) })
          }
          onExitPhone={toggleVirtualPhoneMode}
          onUpdateBrowserUrl={setVirtualPhoneBrowserUrl}
          onUpdateYoutubeQuery={setVirtualPhoneYoutubeQuery}
        />
      )}

      <OfflineIndicator />
        </div>
        {virtualPhone !== 'off' && (
          <div className="mt-1.5 flex w-full max-w-[260px] items-center justify-around px-4 py-0.5 text-[#d6c2ad]">
            <button
              type="button"
              onClick={handleVirtualPhoneBack}
              aria-label="Virtual Phone Back"
              title="Back"
              className="flex h-7 w-12 cursor-pointer items-center justify-center rounded-full hover:bg-white/10 active:scale-90"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={handleVirtualPhoneHome}
              aria-label="Virtual Phone Home"
              title="Home"
              className={`flex h-7 w-14 cursor-pointer items-center justify-center rounded-full transition-colors active:scale-90 ${
                virtualPhoneApp === 'home' ? 'bg-white/15 text-white' : 'hover:bg-white/10'
              }`}
            >
              <Circle className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setVirtualPhoneRecentsOpen((v) => !v)}
              aria-label="Virtual Phone Recents"
              title="Recent Apps"
              className={`flex h-7 w-12 cursor-pointer items-center justify-center rounded-full transition-colors active:scale-90 ${
                virtualPhoneRecentsOpen ? 'bg-white/15 text-white' : 'hover:bg-white/10'
              }`}
            >
              <Square className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
