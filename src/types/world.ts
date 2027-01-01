export type CharacterId = 'motka' | 'motki' | 'choco' | 'jaggu';

export type Emotion =
  | 'Happy'
  | 'Excited'
  | 'Playful'
  | 'Curious'
  | 'Shy'
  | 'Sad'
  | 'Annoyed'
  | 'Angry'
  | 'Calm'
  | 'Caring'
  | 'Surprised';

export type ActivityId =
  | 'walk_together'
  | 'dance'
  | 'sing'
  | 'cook'
  | 'eat_food'
  | 'drink_coffee'
  | 'rest'
  | 'sleep'
  | 'read_book'
  | 'gaming'
  | 'music_jam'
  | 'swim_pool'
  | 'drive_car'
  | 'study'
  | 'train_ride'
  | 'play_game'
  | 'watch_tv'
  | 'shop_mall'
  | 'beach_chill'
  | 'prank'
  | 'surprise'
  | 'garden_talk'
  | 'rain_fun'
  | 'photo_shoot'
  | 'mini_contest'
  | 'cricket'
  | 'badminton'
  | 'boxing'
  | 'racing'
  | 'fishing'
  | 'propose'
  | 'hold_hands'
  | 'slap'
  | 'mela_ride'
  | 'airplane_tour'
  | 'space_galaxy';

export type ZoneId =
  | 'meadow'
  | 'house'
  | 'house_living'
  | 'house_bedroom'
  | 'house_guest'
  | 'house_kitchen'
  | 'house_dining'
  | 'house_bathroom'
  | 'house_gaming'
  | 'house_music'
  | 'house_cinema'
  | 'house_library'
  | 'house_rooftop'
  | 'house_garage'
  | 'house_pool'
  | 'tea_rug'
  | 'park'
  | 'city_skyline'
  | 'restaurant'
  | 'hotel'
  | 'mall'
  | 'hospital'
  | 'university'
  | 'railway_station'
  | 'airport'
  | 'petrol_station'
  | 'amusement_park'
  | 'stadium'
  | 'parking_building'
  | 'village'
  | 'cinema'
  | 'pond_pier'
  | 'beach'
  | 'waterfall'
  | 'forest'
  | 'garden_bench'
  | 'cook_corner'
  | 'tv_nook'
  | 'road'
  | 'boxing_ring'
  | 'race_track'
  | 'sky_tour'
  | 'outer_space';

export type ConversationCategory =
  | 'sweet_love'
  | 'funny_banter'
  | 'teasing'
  | 'cute_pout'
  | 'apology_makeup'
  | 'caring'
  | 'nostalgia'
  | 'fun_qa'
  | 'emotional'
  | 'compliments'
  | 'surprise'
  | 'quiet_moment';

export type TimeOfDay = 'morning' | 'afternoon' | 'evening' | 'night';

export type WeatherType =
  | 'sunny'
  | 'cloudy'
  | 'light_rain'
  | 'heavy_rain'
  | 'thunderstorm'
  | 'fog'
  | 'winter'
  | 'snowfall'
  | 'wind'
  | 'sunset'
  | 'rain'
  | 'breeze';

export type GraphicsQuality = 'low' | 'medium' | 'high' | 'ultra';

export type WorldPackId =
  | 'pack_1_city'
  | 'pack_2_house'
  | 'pack_3_vehicles'
  | 'pack_4_nature'
  | 'pack_5_animations'
  | 'pack_6_sfx'
  | 'pack_7_textures'
  | 'pack_8_locations'
  | 'pack_9_cinematic'
  | 'pack_10_objects';

export type HeroVehicleVariant =
  | 'sports'
  | 'luxury'
  | 'suv'
  | 'ev'
  | 'sedan'
  | 'police'
  | 'ambulance'
  | 'tractor'
  | 'moto'
  | 'scooter'
  | 'bicycle';

export type GameMode =
  | 'auto'
  | 'movie'
  | 'talk_motka'
  | 'talk_motki'
  | 'talk_choco'
  | 'talk_jaggu'
  | 'talk_both'
  | 'talk_group';
export type InputMode = 'typing' | 'voice';

export type CameraPreset =
  | 'first_person'
  | 'third_person'
  | 'cinematic'
  | 'closeup'
  | 'free'
  | 'movie'
  | 'wide_city'
  | 'follow'
  | 'valley'
  | 'pond'
  | 'tea'
  | 'house'
  | 'living_room'
  | 'bedroom'
  | 'kitchen'
  | 'gaming_room'
  | 'rooftop'
  | 'pool'
  | 'park'
  | 'city_center'
  | 'restaurant'
  | 'mall'
  | 'hospital'
  | 'university'
  | 'station'
  | 'airport'
  | 'amusement_park'
  | 'stadium'
  | 'village'
  | 'forest'
  | 'cinema'
  | 'beach'
  | 'waterfall'
  | 'motka'
  | 'motki'
  | 'choco'
  | 'jaggu'
  | 'boxing_ring'
  | 'race_track'
  | 'airplane_cam'
  | 'space_cam';

export type VoiceMood =
  | 'Happy'
  | 'Romantic'
  | 'Angry'
  | 'Funny'
  | 'Sad'
  | 'Caring'
  | 'Surprise'
  | 'Laughing';

export type MotkaVoiceId = 'Charon' | 'Fenrir' | 'Puck';
export type MotkiVoiceId = 'Kore' | 'Zephyr';
export type CharacterVoiceId = MotkaVoiceId | MotkiVoiceId | 'Orus' | 'Aoede';

export interface DialogueTurn {
  id: string;
  speaker: CharacterId | 'player';
  text: string;
  emotion?: Emotion;
  voiceMood?: VoiceMood;
  category?: ConversationCategory;
  activityHint?: ActivityId;
  timestamp: number;
  voiceStyle?: string;
}

export interface MemoryItem {
  id: string;
  owner: CharacterId | 'shared';
  text: string;
  kind: 'moment' | 'grudge' | 'sweet' | 'player' | 'lesson' | 'fun';
  emotion: Emotion;
  importance: number; // 1-5
  timestamp: number;
}

export interface ActivityLogItem {
  id: string;
  activity: ActivityId;
  zone: ZoneId;
  summary: string;
  participants: CharacterId[];
  timestamp: number;
}

export interface PersonalityTraits {
  humor: number; // 0-100
  mischief: number; // 0-100
  affection: number; // 0-100
  stubbornness: number; // 0-100
  empathy: number; // 0-100
  chatteriness: number; // 0-100
}

export interface PersonalityEvolution {
  favoriteActivity: string;
  favoriteFood: string;
  favoriteHobby: string;
  favoriteEntertainment: string;
  conversationStyle: string;
  evolutionLevel: number;
  kindnessScore: number;
  adventureScore: number;
}

export interface NpcProfile {
  id: string;
  name: string;
  nameHi: string;
  occupation: string;
  personality: string;
  scheduleNote: string;
  homeZone: ZoneId;
  lastMemory?: string;
}

export interface PetAgentState {
  id: string;
  name: string;
  species: 'dog' | 'cat';
  mood: string;
  activity: 'roaming' | 'resting' | 'following' | 'playing';
  zone: ZoneId;
}

export interface SurpriseEvent {
  id: string;
  title: string;
  titleHi: string;
  description: string;
  zone: ZoneId;
  activity: ActivityId;
  rewardPts: number;
  kind: 'festival' | 'visitor' | 'popup' | 'weather' | 'discovery';
  createdAt: number;
}

export interface DreamSequence {
  id: string;
  dreamer: CharacterId;
  title: string;
  narrative: string;
  mood: Emotion;
  sceneCue: string;
  inspiredBy: string;
  createdAt: number;
}

export interface HomeCustomConfig {
  sofaColor: string;
  rugColor: string;
  wallTone: string;
  lightingMood: 'warm' | 'cool' | 'sunset' | 'party';
  layoutStyle: 'cozy' | 'minimal' | 'festive';
  showFairylights: boolean;
  showIndoorPlants: boolean;
}

export interface MissionItem {
  id: string;
  title: string;
  titleHi: string;
  description: string;
  category: 'daily' | 'explore' | 'photo' | 'drive' | 'social' | 'sport';
  target: number;
  progress: number;
  completed: boolean;
  rewardPts: number;
}

export interface AchievementItem {
  id: string;
  title: string;
  description: string;
  unlocked: boolean;
  unlockedAt?: number;
}

export interface MemoryPrivacySettings {
  recordMemories: boolean;
  cloudSyncEnabled: boolean;
}

export type MultiplayerRole = 'motka' | 'motki' | 'observer';

export type AvatarShirtStyle = 'tshirt' | 'hoodie' | 'jacket' | 'kurta' | 'sport';
export type AvatarHairStyle = 'short' | 'spiky' | 'bob' | 'bun' | 'long' | 'bald';
export type AvatarAccessory = 'none' | 'cap' | 'glasses' | 'headphones' | 'crown';

export interface AvatarCustomization {
  skinTone: string;
  hairStyle: AvatarHairStyle;
  hairColor: string;
  shirtStyle: AvatarShirtStyle;
  shirtColor: string;
  pantsColor: string;
  shoesColor: string;
  accessory: AvatarAccessory;
}

export interface PlayerProfile {
  uid: string;
  playerTag: string; // e.g. MM-8K4P2X
  displayName: string;
  bio: string;
  avatar: AvatarCustomization;
  updatedAt: number;
}

export interface AiBrainState {
  characterId: CharacterId;
  mood: Emotion;
  energy: number; // 0 - 100
  curiosity: number; // 0 - 100
  affection: number; // 0 - 100
  social: number; // 0 - 100
  currentGoal: string;
  lastThought: string;
  autonomousTopic: ConversationCategory;
  updatedAt: number;
}

export interface AwayTimelineEvent {
  id: string;
  characterId: CharacterId | 'world';
  title: string;
  summary: string;
  zone: ZoneId;
  activity: ActivityId;
  timestamp: number;
}

export interface FriendRecord {
  pairId: string;
  uidA: string;
  uidB: string;
  tagA: string;
  tagB: string;
  nameA: string;
  nameB: string;
  avatarA?: AvatarCustomization;
  avatarB?: AvatarCustomization;
  requestedBy: string;
  status: 'pending' | 'accepted';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface PrivateChatMessage {
  id: string;
  pairId: string;
  senderUid: string;
  senderName: string;
  senderTag: string;
  text: string;
  timestamp: number;
  offlineQueued?: boolean;
}

export interface SquadGroup {
  groupId: string;
  name: string;
  ownerUid: string;
  memberUids: string[];
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface SquadGroupMessage {
  id: string;
  groupId: string;
  senderUid: string;
  senderName: string;
  senderTag: string;
  text: string;
  timestamp: number;
}

export type DeviceActionKind =
  | 'open_whatsapp'
  | 'open_app'
  | 'open_url'
  | 'make_call'
  | 'call_contact';

export interface SmartTvState {
  open: boolean;
  mode: 'youtube' | 'apps' | 'browser';
  query: string;
  videoId?: string;
  videoTitle?: string;
  channelTitle?: string;
  url?: string;
  appName?: string;
}

export interface MultiplayerMember {
  clientId: string;
  name: string;
  uid?: string;
  playerTag?: string;
  role: MultiplayerRole;
  avatar?: AvatarCustomization;
  x: number;
  z: number;
  yaw: number;
  activity: ActivityId;
  isDriving: boolean;
  isSpeaking?: boolean;
  isMuted?: boolean;
  updatedAt: number;
}

export interface MultiplayerChatMessage {
  id: string;
  senderName: string;
  senderTag?: string;
  role: MultiplayerRole;
  text: string;
  timestamp: number;
}

export interface MultiplayerRoomState {
  roomCode: string;
  isPrivate: boolean;
  hostClientId: string;
  members: MultiplayerMember[];
  activeZone: ZoneId;
  activeActivity: ActivityId;
  weather: WeatherType;
  timeOfDay: TimeOfDay;
  chat: MultiplayerChatMessage[];
}

export interface CharacterCustomization {
  name: string;
  nickname: string;
  showFlowerCrown: boolean; // Motka
  showPinkBow: boolean; // Motki
  showScarf: boolean; // Motki
  showBouquet: boolean; // Motki
  voiceId: CharacterVoiceId; // Locked voice identity
  voiceRate: number; // 0.85 - 1.2
  voiceVolume: number; // 0.2 - 1.0
}

export type CrowdDensity = 'none' | 'low' | 'medium' | 'high';
export type TrafficDensity = 'off' | 'light' | 'busy';
export type DetailLevel = 'minimal' | 'balanced' | 'ultra_rich';
export type ShadowDetail = 'off' | 'soft' | 'crisp';

export type VoiceListeningMode =
  | 'push_to_talk'
  | 'wake_word'
  | 'active_conversation'
  | 'temporary_session'
  | 'hands_free';

export interface VoiceSpeakerProfile {
  id: string;
  name: string;
  preferredLanguage: 'auto' | 'hindi' | 'hinglish' | 'english';
  permissionLevel: 'full' | 'guest';
  speechSpeed: number; // 0.8 - 1.25
  voicePitch: number; // 0.85 - 1.15
  consentGranted: boolean;
  createdAt: number;
}

export interface VoiceRoutine {
  id: string;
  name: string;
  triggerPhrase: string;
  target: 'motka' | 'motki' | 'both' | 'all';
  zone: ZoneId;
  activity: ActivityId;
  cameraPreset?: CameraPreset;
  announcement: string;
  createdAt: number;
}

export interface CustomVoiceCommand {
  id: string;
  phrase: string;
  actionType:
    | 'navigate_zone'
    | 'start_activity'
    | 'move_character'
    | 'camera_control'
    | 'vehicle_control'
    | 'open_ui'
    | 'take_screenshot';
  target: 'motka' | 'motki' | 'both' | 'all' | 'system';
  param: string;
}

export interface VoiceSettings {
  listeningMode: VoiceListeningMode;
  wakeWord: string;
  micSensitivity: number; // 0.1 - 1.0
  noiseSuppression: boolean;
  interruptOnSpeech: boolean;
  speechSpeed: number; // 0.75 - 1.25
  voicePitch: number; // 0.85 - 1.15
  voiceVolume: number; // 0.2 - 1.0
  offlineFallbackEnabled: boolean;
  micConsentGranted: boolean;
  activeProfileId: string;
}

export type VoiceActionType =
  | 'start_game'
  | 'pause_game'
  | 'resume_game'
  | 'switch_character'
  | 'move_character'
  | 'group_command'
  | 'navigate_zone'
  | 'find_nearest'
  | 'start_activity'
  | 'camera_control'
  | 'vehicle_control'
  | 'city_event'
  | 'home_control'
  | 'take_screenshot'
  | 'open_ui'
  | 'npc_interact'
  | 'run_routine'
  | 'update_setting'
  | 'plan_control'
  | 'device_action'
  | 'tv_play'
  | 'chat_only';

export type VoiceMoveMode =
  | 'come_here'
  | 'follow_me'
  | 'stop'
  | 'return_home'
  | 'gather_house'
  | 'go_zone'
  | 'jump'
  | 'sit'
  | 'stand'
  | 'wave'
  | 'walk'
  | 'run'
  | 'call_companion'
  | 'introduce'
  | 'daily_routine'
  | 'divide_teams'
  | 'lie_down'
  | 'flip'
  | 'hold_hands'
  | 'slap'
  | 'propose'
  | 'pair_chat';

export type CityEventKind =
  | 'fair_festival'
  | 'park_concert'
  | 'food_festival'
  | 'sunset_cinematic'
  | 'night_party'
  | 'ai_surprise';

export type HomeControlAction =
  | 'decorate_villa'
  | 'lights_on'
  | 'lights_off'
  | 'party_lights'
  | 'tv_on'
  | 'smart_tv'
  | 'tv_off'
  | 'cook'
  | 'bedroom'
  | 'sofa_color';

export interface VoiceCommanderAction {
  actionType: VoiceActionType;
  target?: CharacterId | 'both' | 'choco_jaggu' | 'all' | 'player' | 'system' | string;
  moveMode?: VoiceMoveMode;
  exceptions?: Array<CharacterId>;
  zone?: ZoneId;
  nearestQuery?: string;
  activity?: ActivityId;
  cameraPreset?: CameraPreset;
  cameraAdjust?: 'rotate_left' | 'rotate_right' | 'zoom_in' | 'zoom_out' | 'reset';
  vehicleAction?: 'enter' | 'exit' | 'toggle' | 'select' | 'bring' | 'park' | 'drive_to';
  vehicleVariant?: HeroVehicleVariant;
  cityEventKind?: CityEventKind;
  homeAction?: HomeControlAction;
  homeValue?: string;
  npcId?: string;
  routineId?: string;
  planControl?: 'cancel' | 'pause' | 'resume';
  planPriority?: 'normal' | 'urgent';
  uiDrawer?:
    | 'world_map'
    | 'activities'
    | 'memories'
    | 'character_settings'
    | 'ai_personality'
    | 'customize_game'
    | 'game_settings'
    | 'vehicles'
    | 'voice_studio'
    | 'multiplayer'
    | 'home_designer'
    | 'ai_studio'
    | 'missions'
    | 'smart_tv';
  settingKey?:
    | 'weather'
    | 'timeOfDay'
    | 'languagePref'
    | 'subtitles'
    | 'voiceEnabled'
    | 'musicEnabled'
    | 'graphicsQuality';
  settingValue?: string;
  rideKind?: 'ferris' | 'dragon' | 'carousel' | 'all';
  flightTarget?: FlightTargetId;
  tvAction?: {
    open?: boolean;
    mode?: 'youtube' | 'apps' | 'browser';
    query?: string;
    videoId?: string;
    appName?: string;
    url?: string;
  };
  deviceAction?: {
    kind: DeviceActionKind;
    appName?: string;
    phoneNumber?: string;
    contactName?: string;
    url?: string;
  };
}

export interface VoiceResponseTurn {
  speaker: CharacterId | 'npc';
  npcId?: string;
  text: string;
  emotion: Emotion;
  voiceMood?: VoiceMood;
  voiceStyle?: string;
}

export type TaskExecutionState =
  | 'queued'
  | 'in_progress'
  | 'paused'
  | 'completed'
  | 'failed'
  | 'cancelled';

export interface PlannedTask {
  taskId: string;
  label: string;
  targetCharacter: string;
  destination?: ZoneId;
  action: VoiceCommanderAction;
  priority: 'normal' | 'urgent';
  requiredResources: Array<'vehicle' | 'companion' | 'npc' | 'world_admin'>;
  executionState: TaskExecutionState;
  completionStatus: string;
  waitMs: number;
}

export interface TaskPlanSnapshot {
  planId: string;
  title: string;
  status: 'idle' | 'running' | 'paused' | 'completed' | 'cancelled' | 'failed';
  currentIndex: number;
  tasks: PlannedTask[];
  hasPausedPrevious: boolean;
}

export interface PendingVoiceClarification {
  kind: 'pick_character_for_zone' | 'pick_zone_for_character' | 'confirm_destructive';
  questionText?: string;
  pendingZone?: ZoneId;
  pendingActivity?: ActivityId;
  pendingCharacter?: CharacterId | 'both' | 'choco_jaggu' | 'all';
}

export interface VoiceContextMemory {
  lastMentionedCharacter: CharacterId | 'both' | 'choco_jaggu' | 'all' | null;
  lastDestination: ZoneId | null;
  lastActivity: ActivityId | null;
  lastNpcId: string | null;
  pendingClarification: PendingVoiceClarification | null;
}

export interface VoiceShortcutSuggestion {
  phrase: string;
  count: number;
  actionType: CustomVoiceCommand['actionType'];
  param: string;
  label: string;
}

export interface VoiceCommanderResponse {
  detectedLanguage: 'hindi' | 'hinglish' | 'english' | 'mixed';
  actions: VoiceCommanderAction[];
  responseTurns: VoiceResponseTurn[];
  clarificationNeeded?: boolean;
  pendingClarification?: PendingVoiceClarification;
  newMemory?: {
    owner: CharacterId | 'shared';
    text: string;
    kind: MemoryItem['kind'];
    emotion: Emotion;
  };
  bondDelta: number;
  source?: 'online' | 'offline';
}

export type CustomButtonId = 'joystick' | 'run' | 'jump' | 'flip' | 'drive' | 'action';

export interface CustomControlSlot {
  xPct: number; // 0 - 100
  yPct: number; // 0 - 100
  scale: number; // 0.7 - 1.4
  visible: boolean;
}

export interface WorldSettings {
  timeMode: 'auto' | TimeOfDay;
  weatherMode: 'auto' | WeatherType;
  languagePref: 'auto' | 'hindi' | 'hinglish' | 'english';
  autoPaceSeconds: number; // 2 - 15
  voiceEnabled: boolean;
  showSubtitles: boolean; // Audio-only toggle when false
  musicEnabled: boolean;
  sfxEnabled: boolean;
  masterVolume: number; // 0 - 1
  backgroundSimEnabled: boolean;
  batterySaver: boolean;
  graphicsQuality: GraphicsQuality;
  resolutionScale: '1080p' | '2k' | '4k';
  installedPacks: WorldPackId[];
  // UI & Game Size + Realism Detail Customization
  hudScale: number; // 0.75 - 1.35
  subtitleScale: number; // 0.8 - 1.4
  hudCompact: boolean;
  gameScalePct: number; // 70 - 100
  cameraFov: number; // 32 - 65
  characterScale: number; // 0.75 - 1.35
  walkSpeedScale: number; // 0.6 - 1.6
  crowdDensity: CrowdDensity;
  trafficDensity: TrafficDensity;
  detailLevel: DetailLevel;
  shadowDetail: ShadowDetail;
  worldExposure: number; // 0.8 - 1.35
  bloomEnabled: boolean;
  dofEnabled?: boolean;
  graphicsAutoDetected?: boolean;
  soundAmbienceEnabled?: boolean;
  heroVehicle?: HeroVehicleVariant;
  showMinimap: boolean;
  showTouchControls: boolean;
  customControls?: Record<CustomButtonId, CustomControlSlot>;
  voiceOs?: VoiceSettings;
}

export interface HudTelemetry {
  playerX: number;
  playerZ: number;
  motkaX: number;
  motkaZ: number;
  motkiX: number;
  motkiZ: number;
  chocoX?: number;
  chocoZ?: number;
  jagguX?: number;
  jagguZ?: number;
  carX: number;
  carZ: number;
  heliX: number;
  heliZ: number;
  yawRad: number;
  speedKmh: number;
  isDriving: boolean;
  isBoosting: boolean;
  isAirborne: boolean;
  staminaPct: number;
  nitroPct: number;
  scorePts: number;
  exploreActive: boolean;
  nearCar: boolean;
  vehicles: Array<{ x: number; z: number }>;
  citizens: Array<{ x: number; z: number }>;
  orbs: Array<{ x: number; z: number }>;
  crates: Array<{ x: number; z: number }>;
  flight?: FlightTelemetry;
}

export type FlightTargetId =
  | 'city'
  | 'beach'
  | 'mela'
  | 'stratosphere'
  | 'earth'
  | 'moon'
  | 'mars'
  | 'saturn'
  | 'jupiter'
  | 'galaxy';

export interface FlightControlState {
  manualMode: boolean;
  steer: number;
  pitch: number;
  throttle: number;
  boost: boolean;
  targetBody: FlightTargetId;
}

export interface FlightTelemetry {
  mode: 'airplane' | 'rocket';
  altitudeM: number;
  speedKmh: number;
  headingDeg: number;
  targetBody: FlightTargetId;
  manualMode: boolean;
  boost: boolean;
}

export interface PersistedWorldState {
  version: number;
  bondScore: number; // 0 - 100
  moodMotka: Emotion;
  moodMotki: Emotion;
  moodChoco?: Emotion;
  moodJaggu?: Emotion;
  energyMotka: number;
  energyMotki: number;
  activeActivity: ActivityId;
  activeZone: ZoneId;
  motkaZone: ZoneId;
  motkiZone: ZoneId;
  lastSavedAt: number;
  totalMinutesTogether: number;
  conversationHistory: DialogueTurn[];
  memoriesMotka: MemoryItem[];
  memoriesMotki: MemoryItem[];
  sharedMemories: MemoryItem[];
  activityHistory: ActivityLogItem[];
  personalityMotka: PersonalityTraits;
  personalityMotki: PersonalityTraits;
  evolutionMotka: PersonalityEvolution;
  evolutionMotki: PersonalityEvolution;
  npcMemoryNotes: Record<string, string>;
  homeCustom: HomeCustomConfig;
  missions: MissionItem[];
  achievements: AchievementItem[];
  surprises: SurpriseEvent[];
  dreams: DreamSequence[];
  memoryPrivacy: MemoryPrivacySettings;
  visitedZones: ZoneId[];
  photosTaken: number;
  playerPoints: number;
  customMotka: CharacterCustomization;
  customMotki: CharacterCustomization;
  customChoco?: CharacterCustomization;
  customJaggu?: CharacterCustomization;
  settings: WorldSettings;
  voiceProfiles?: VoiceSpeakerProfile[];
  voiceRoutines?: VoiceRoutine[];
  customVoiceCommands?: CustomVoiceCommand[];
  offlineSummary?: string;
  playerProfile?: PlayerProfile;
  aiBrains?: Record<CharacterId, AiBrainState>;
  awayTimeline?: AwayTimelineEvent[];
  worldDayCount?: number;
  activeCityEvent?: CityEventKind | null;
}

export interface AutonomousResponse {
  turns: Array<{
    speaker: CharacterId;
    text: string;
    emotion: Emotion;
    voiceMood?: VoiceMood;
    voiceStyle: string;
  }>;
  category: ConversationCategory;
  suggestedActivity: ActivityId;
  suggestedZone: ZoneId;
  motkaZone?: ZoneId;
  motkiZone?: ZoneId;
  activitySummary: string;
  newMemoryMotka?: string;
  newMemoryMotki?: string;
  memoryKind?: MemoryItem['kind'];
  bondDelta: number;
}

export interface PlayerChatResponse {
  turns: Array<{
    speaker: CharacterId;
    text: string;
    emotion: Emotion;
    voiceMood?: VoiceMood;
    voiceStyle: string;
  }>;
  detectedLanguage: 'hindi' | 'hinglish' | 'english';
  suggestedActivity?: ActivityId;
  suggestedZone?: ZoneId;
  newMemory?: {
    owner: CharacterId | 'shared';
    text: string;
    kind: MemoryItem['kind'];
    emotion: Emotion;
  };
  bondDelta: number;
}
