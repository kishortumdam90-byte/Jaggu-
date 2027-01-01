import React, { useState } from 'react';
import {
  AlertCircle,
  Armchair,
  Award,
  BedDouble,
  BookOpen,
  Camera,
  Car,
  CheckCircle2,
  Cloud,
  CloudFog,
  CloudLightning,
  CloudRain,
  CloudSnow,
  Coffee,
  Cpu,
  Download,
  Film,
  Fish,
  Flag,
  Gamepad2,
  Gift,
  GraduationCap,
  Hand,
  HardDrive,
  Heart,
  HeartHandshake,
  Home,
  MapPin,
  Maximize2,
  Mic,
  Monitor,
  Music,
  Plane,
  Play,
  RefreshCw,
  Rocket,
  Shield,
  ShoppingBag,
  Sliders,
  SlidersHorizontal,
  Snowflake,
  Sparkles,
  Sun,
  Sunset,
  Swords,
  TrainFront,
  Trash2,
  Trophy,
  Umbrella,
  Users,
  Utensils,
  UtensilsCrossed,
  Video,
  Volume2,
  Waves,
  Wind,
  X,
  Zap,
} from 'lucide-react';
import { OfflineHdBundleCard, PWAInstallButton } from './PWAControls';
import {
  ACTIVITY_META,
  CAMERA_MODES,
  CONVERSATION_CATEGORIES,
  EMOTION_META,
  GRAPHICS_PRESETS,
  HERO_VEHICLE_CATALOG,
  MOTKA_VOICES,
  MOTKI_VOICES,
  OPTIONAL_WORLD_PACKS,
  VOICE_MOOD_META,
  WEATHER_OPTIONS,
  WORLD_LOCATIONS,
} from '../data/catalog';
import {
  downloadWorldPack,
  getDeviceStorageReport,
  getInstalledPackRecord,
  getInstalledPackSizeMb,
  removeWorldPackCache,
  type DeviceStorageReport,
} from '../services/worldPacks';
import type {
  ActivityId,
  CameraPreset,
  CharacterCustomization,
  CharacterId,
  ConversationCategory,
  CrowdDensity,
  DetailLevel,
  GraphicsQuality,
  HeroVehicleVariant,
  MemoryPrivacySettings,
  MotkaVoiceId,
  MotkiVoiceId,
  PersistedWorldState,
  PersonalityTraits,
  ShadowDetail,
  TimeOfDay,
  TrafficDensity,
  VoiceMood,
  WeatherType,
  WorldPackId,
  WorldSettings,
  ZoneId,
} from '../types/world';
import type { MicPermissionState } from '../voice/voiceInputManager';

export type DrawerType =
  | null
  | 'world_map'
  | 'activities'
  | 'memories'
  | 'character_settings'
  | 'ai_personality'
  | 'customize_game'
  | 'game_settings'
  | 'motka_home'
  | 'vehicles'
  | 'download_center'
  | 'graphics_settings'
  | 'sound_settings';

interface DrawersProps {
  active: DrawerType;
  onClose: () => void;
  onSwitchDrawer?: (drawer: DrawerType) => void;
  worldState: PersistedWorldState;
  activeCamera?: CameraPreset;
  onTriggerActivity: (activity: ActivityId) => void;
  onVisitZone: (zone: ZoneId, activity: ActivityId, cameraPreset: CameraPreset) => void;
  onTriggerCategory: (category: ConversationCategory) => void;
  onPreviewVoice: (speaker: CharacterId, mood: VoiceMood) => void;
  previewingVoice: string | null;
  onUpdateCustom: (id: 'motka' | 'motki' | 'choco' | 'jaggu', patch: Partial<CharacterCustomization>) => void;
  onUpdatePersonality: (id: 'motka' | 'motki', patch: Partial<PersonalityTraits>) => void;
  onUpdateSettings: (patch: Partial<WorldSettings>) => void;
  onCameraPreset: (preset: CameraPreset) => void;
  onSelectVehicle?: (variant: HeroVehicleVariant) => void;
  onDriveNow?: (variant: HeroVehicleVariant) => void;
  onAutoDetectGraphics?: () => {
    quality: GraphicsQuality;
    resolution: '1080p' | '2k' | '4k';
    reason: string;
  } | null;
  onUpdatePrivacy?: (patch: Partial<MemoryPrivacySettings>) => void;
  onDeleteMemory?: (owner: 'motka' | 'motki' | 'shared', id: string) => void;
  micPermissionState?: MicPermissionState;
  micPermissionError?: string | null;
  onRequestMicPermission?: () => void;
  onCustomizeTouchControls?: () => void;
  onResetAll: () => void;
}

const ACTIVITY_ICONS: Record<ActivityId, React.ComponentType<{ className?: string }>> = {
  walk_together: Users,
  dance: Music,
  sing: Music,
  cook: UtensilsCrossed,
  eat_food: Utensils,
  drink_coffee: Coffee,
  rest: Armchair,
  sleep: BedDouble,
  read_book: BookOpen,
  gaming: Gamepad2,
  music_jam: Music,
  swim_pool: Waves,
  drive_car: Car,
  study: GraduationCap,
  train_ride: TrainFront,
  play_game: Play,
  watch_tv: Film,
  shop_mall: ShoppingBag,
  beach_chill: Umbrella,
  prank: Zap,
  surprise: Gift,
  garden_talk: Coffee,
  rain_fun: CloudRain,
  photo_shoot: Camera,
  mini_contest: Zap,
  cricket: Trophy,
  badminton: Award,
  boxing: Swords,
  racing: Flag,
  fishing: Fish,
  propose: Heart,
  hold_hands: HeartHandshake,
  slap: Hand,
  mela_ride: Sparkles,
  airplane_tour: Plane,
  space_galaxy: Rocket,
};

const WEATHER_ICONS: Record<
  Exclude<WeatherType, 'rain' | 'breeze'>,
  React.ComponentType<{ className?: string }>
> = {
  sunny: Sun,
  cloudy: Cloud,
  light_rain: CloudRain,
  heavy_rain: CloudRain,
  thunderstorm: CloudLightning,
  fog: CloudFog,
  winter: Snowflake,
  snowfall: CloudSnow,
  wind: Wind,
  sunset: Sunset,
};

const TRAIT_LABELS: Array<{ key: keyof PersonalityTraits; en: string; hi: string }> = [
  { key: 'humor', en: 'Humor', hi: 'मजाकिया' },
  { key: 'mischief', en: 'Mischief', hi: 'शरारत' },
  { key: 'affection', en: 'Affection', hi: 'प्यार' },
  { key: 'stubbornness', en: 'Stubbornness', hi: 'रूठना / ज़िद' },
  { key: 'empathy', en: 'Empathy', hi: 'चिंता व समझ' },
  { key: 'chatteriness', en: 'Chatteriness', hi: 'बातूनीपन' },
];

export const Drawers: React.FC<DrawersProps> = ({
  active,
  onClose,
  onSwitchDrawer,
  worldState,
  activeCamera,
  onTriggerActivity,
  onVisitZone,
  onTriggerCategory,
  onPreviewVoice,
  previewingVoice,
  onUpdateCustom,
  onUpdatePersonality,
  onUpdateSettings,
  onCameraPreset,
  onSelectVehicle,
  onDriveNow,
  onAutoDetectGraphics,
  onUpdatePrivacy,
  onDeleteMemory,
  micPermissionState = 'unknown',
  micPermissionError = null,
  onRequestMicPermission,
  onCustomizeTouchControls,
  onResetAll,
}) => {
  const [memTab, setMemTab] = useState<'motka' | 'motki' | 'shared' | 'history' | 'activities'>('shared');
  const [persTab, setPersTab] = useState<'motka' | 'motki'>('motka');
  const [mapFilter, setMapFilter] = useState<'all' | 'house' | 'city' | 'transit' | 'nature'>('all');
  const [downloadingPack, setDownloadingPack] = useState<{
    id: WorldPackId;
    pct: number;
    status?: string;
  } | null>(null);
  const [packError, setPackError] = useState<{ id: WorldPackId; message: string } | null>(null);
  const [downloadingAll, setDownloadingAll] = useState(false);
  const [storageReport, setStorageReport] = useState<DeviceStorageReport | null>(null);
  const [detectBanner, setDetectBanner] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  React.useEffect(() => {
    if (active !== 'download_center' && active !== 'game_settings') return;
    let cancelled = false;
    void getDeviceStorageReport(worldState.settings.installedPacks).then((rep) => {
      if (!cancelled) setStorageReport(rep);
    });
    return () => {
      cancelled = true;
    };
  }, [active, worldState.settings.installedPacks]);

  if (!active) return null;

  const handleDownloadPack = async (packId: WorldPackId) => {
    setPackError(null);
    setDownloadingPack({ id: packId, pct: 4, status: 'Connecting...' });
    try {
      await downloadWorldPack(packId, (pct, status) =>
        setDownloadingPack({ id: packId, pct, status }),
      );
      setDownloadingPack(null);
      onUpdateSettings({
        installedPacks: Array.from(new Set([...worldState.settings.installedPacks, packId])),
      });
    } catch (err) {
      setDownloadingPack(null);
      setPackError({
        id: packId,
        message: err instanceof Error ? err.message : 'Download failed. Please retry.',
      });
    }
  };

  const handleDownloadAllPending = async () => {
    if (downloadingAll || downloadingPack) return;
    setDownloadingAll(true);
    setPackError(null);
    let current = [...worldState.settings.installedPacks];
    let activePackId: WorldPackId = OPTIONAL_WORLD_PACKS[0].id;
    try {
      for (const pack of OPTIONAL_WORLD_PACKS) {
        if (current.includes(pack.id)) continue;
        activePackId = pack.id;
        setDownloadingPack({ id: pack.id, pct: 4, status: `Queue: ${pack.titleEn}` });
        await downloadWorldPack(pack.id, (pct, status) =>
          setDownloadingPack({ id: pack.id, pct, status }),
        );
        current = Array.from(new Set([...current, pack.id]));
        onUpdateSettings({ installedPacks: current });
      }
    } catch (err) {
      setPackError({
        id: activePackId,
        message: err instanceof Error ? err.message : 'Batch download interrupted. Retry pending pack.',
      });
    } finally {
      setDownloadingPack(null);
      setDownloadingAll(false);
    }
  };

  const titles: Record<Exclude<DrawerType, null>, { en: string; hi: string }> = {
    world_map: { en: 'Open World Map', hi: 'ओपन वर्ल्ड नक्शा · कहीं भी चलें' },
    activities: { en: 'Activities & Themes', hi: 'गतिविधियां और बातचीत विषय' },
    memories: { en: 'Memories & World History', hi: 'यादें और बातचीत का इतिहास' },
    character_settings: { en: 'Character & Voice Studio', hi: 'किरदार और आवाज़ सेटिंग्स' },
    ai_personality: { en: 'AI Personality Brain', hi: 'AI पर्सनैलिटी' },
    customize_game: {
      en: 'Customize Game, Size & Details',
      hi: 'गेम, फ़ंक्शन साइज, पब्लिक व रियलिज़्म सेटिंग्स',
    },
    game_settings: { en: 'World & Game Settings', hi: 'दुनिया और गेम सेटिंग्स' },
    motka_home: {
      en: 'Motka & Motki Luxury Home',
      hi: 'आलीशान घर · 11+ कमरे, होम सिनेमा, रूफटॉप और गैराज',
    },
    vehicles: {
      en: 'Vehicles Garage & Fleet',
      hi: '10 ड्राइवेबल वाहन · स्पोर्ट्स कार, पुलिस, एम्बुलेंस, बाइक व स्कूटर',
    },
    download_center: {
      en: 'HD World Packs & Storage Manager',
      hi: '54.2 MB बेस ऐप + 10 डाउनलोड योग्य HD पैक',
    },
    graphics_settings: {
      en: 'Graphics & Hardware Settings',
      hi: 'ऑटो हार्डवेयर डिटेक्ट, 4K, HDR ब्लूम व सिनेमैटिक DOF',
    },
    sound_settings: {
      en: 'Sound, Voices & Ambience',
      hi: 'ड्यूल हिंदी AI आवाज़ें, म्यूज़िक, SFX व शहर एम्बिएंस',
    },
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-end justify-center bg-[#231812]/50 p-0 sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="flex max-h-[90dvh] w-full max-w-2xl flex-col rounded-t-2xl border border-[#e3ceb8] bg-[#fff8f0] text-[#34241b] shadow-2xl sm:max-h-[88dvh] sm:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex shrink-0 items-center justify-between border-b border-[#ead7c3] px-6 py-4 [@media(max-height:520px)]:px-4 [@media(max-height:520px)]:py-2.5">
          <div>
            <h2 className="font-display text-xl font-bold text-[#3d291e] [@media(max-height:520px)]:text-base">{titles[active].en}</h2>
            <p className="text-xs text-[#866651] [@media(max-height:520px)]:text-[11px]">{titles[active].hi}</p>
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

        <div className="cozy-scroll flex-1 overflow-y-auto p-6 [@media(max-height:520px)]:p-4">
          {/* OPEN WORLD MAP */}
          {active === 'world_map' && (() => {
            const filteredLocations =
              mapFilter === 'all'
                ? WORLD_LOCATIONS
                : WORLD_LOCATIONS.filter((l) => l.category === mapFilter);
            const resolvePin = (z: ZoneId) =>
              WORLD_LOCATIONS.find((l) => l.id === z) ||
              WORLD_LOCATIONS.find((l) => l.id === worldState.activeZone) ||
              WORLD_LOCATIONS.find((l) => l.id === 'meadow')!;
            const motkaPin = resolvePin(worldState.motkaZone || worldState.activeZone);
            const motkiPin = resolvePin(worldState.motkiZone || worldState.activeZone);
            const sameSpot = motkaPin.id === motkiPin.id;

            return (
              <div className="space-y-4">
                {/* Interactive Live World Map Canvas */}
                <div className="relative h-72 w-full overflow-hidden rounded-2xl border border-[#dfc8af] bg-gradient-to-br from-[#cde4a8] via-[#bfdca0] to-[#98cfe0] shadow-inner">
                  {/* Main City North-South Highway & East-West Avenue */}
                  <div className="absolute top-0 bottom-0 left-[58%] w-3.5 -translate-x-1/2 bg-[#575b63]" />
                  <div className="absolute top-0 bottom-0 left-[58%] w-0.5 -translate-x-1/2 border-l border-dashed border-[#ffd166]" />
                  <div className="absolute top-[49%] right-0 left-0 h-3 -translate-y-1/2 bg-[#575b63]" />
                  <div className="absolute top-[49%] right-0 left-0 h-0.5 -translate-y-1/2 border-t border-dashed border-[#ffd166]" />
                  {/* Railway Track */}
                  <div className="absolute right-0 bottom-[16%] left-0 h-2 bg-[#4a423c]/75" />
                  {/* Mountain River & Lagoon */}
                  <div className="absolute top-[20%] right-0 h-[55%] w-[21%] rounded-l-full bg-[#4ca3cc]/85" />
                  <div className="absolute top-0 right-[8%] h-[32%] w-5 rounded-b-full bg-[#64bde2]/80" />

                  {filteredLocations.map((loc) => {
                    const isHere =
                      worldState.activeZone === loc.id ||
                      (worldState.activeZone === 'tv_nook' && loc.id === 'cinema');
                    return (
                      <button
                        key={loc.id}
                        type="button"
                        onClick={() => {
                          onVisitZone(loc.id, loc.defaultActivity, loc.cameraPreset);
                          onClose();
                        }}
                        style={{ left: `${loc.mapX}%`, top: `${loc.mapY}%` }}
                        className={`absolute flex -translate-x-1/2 -translate-y-1/2 cursor-pointer items-center gap-1 rounded-lg border px-1.5 py-0.5 text-[9px] font-semibold whitespace-nowrap shadow-sm transition-transform hover:z-20 hover:scale-105 ${
                          isHere
                            ? 'z-10 border-[#8f3828] bg-[#c8624d] text-white'
                            : 'border-[#dec7b0] bg-[#fffaf4]/95 text-[#3d291e] hover:bg-white'
                        }`}
                      >
                        <MapPin className="h-2.5 w-2.5 shrink-0" />
                        <span>{loc.labelEn}</span>
                      </button>
                    );
                  })}

                  {/* Live Motka Pin */}
                  <div
                    style={{
                      left: `${Math.max(5, Math.min(95, motkaPin.mapX - (sameSpot ? 2.5 : 0)))}%`,
                      top: `${Math.max(8, motkaPin.mapY - 5)}%`,
                    }}
                    title={`${worldState.customMotka.name} is at ${motkaPin.labelEn}`}
                    className="pointer-events-none absolute z-30 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white bg-[#8f6041] px-1.5 py-0.5 text-[9px] font-bold text-white shadow-md"
                  >
                    {worldState.customMotka.nickname}
                  </div>
                  {/* Live Motki Pin */}
                  <div
                    style={{
                      left: `${Math.max(5, Math.min(95, motkiPin.mapX + (sameSpot ? 2.5 : 0)))}%`,
                      top: `${Math.max(8, motkiPin.mapY - 5)}%`,
                    }}
                    title={`${worldState.customMotki.name} is at ${motkiPin.labelEn}`}
                    className="pointer-events-none absolute z-30 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white bg-[#b35c74] px-1.5 py-0.5 text-[9px] font-bold text-white shadow-md"
                  >
                    {worldState.customMotki.nickname}
                  </div>
                </div>

                {/* Live Location Status + Category Filter */}
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#ead7c3] bg-white px-3.5 py-2.5 text-xs">
                  <div className="flex flex-wrap items-center gap-3 text-[#4d3426]">
                    <span>
                      <strong className="text-[#8f6041]">{worldState.customMotka.name}:</strong>{' '}
                      {motkaPin.labelEn}
                    </span>
                    <span className="text-[#d3bda6]" aria-hidden="true">·</span>
                    <span>
                      <strong className="text-[#b35c74]">{worldState.customMotki.name}:</strong>{' '}
                      {motkiPin.labelEn}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {(
                      [
                        ['all', 'All'],
                        ['house', 'Luxury House'],
                        ['city', 'City'],
                        ['transit', 'Transit'],
                        ['nature', 'Nature'],
                      ] as const
                    ).map(([cat, label]) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setMapFilter(cat)}
                        className={`cursor-pointer rounded-md px-2 py-1 text-[11px] font-semibold transition-colors ${
                          mapFilter === cat
                            ? 'bg-[#c8624d] text-white'
                            : 'bg-[#f5e9dc] text-[#5a3d2d] hover:bg-[#ead8c6]'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {filteredLocations.map((loc) => {
                    const isHere =
                      worldState.activeZone === loc.id ||
                      (worldState.activeZone === 'tv_nook' && loc.id === 'cinema');
                    return (
                      <button
                        key={loc.id}
                        type="button"
                        onClick={() => {
                          onVisitZone(loc.id, loc.defaultActivity, loc.cameraPreset);
                          onClose();
                        }}
                        className={`flex cursor-pointer items-start justify-between gap-2 rounded-xl border p-3 text-left transition-colors ${
                          isHere
                            ? 'border-[#b95a45] bg-[#c8624d] text-white'
                            : 'border-[#e8d5c0] bg-white text-[#3c291f] hover:bg-[#fdf1e6]'
                        }`}
                      >
                        <div>
                          <div className="text-xs font-semibold">
                            {loc.labelEn} · {loc.labelHi}
                          </div>
                          <div className={`mt-0.5 text-[11px] ${isHere ? 'text-white/85' : 'text-[#866651]'}`}>
                            {loc.desc}
                          </div>
                        </div>
                        <Home className={`mt-0.5 h-4 w-4 shrink-0 ${isHere ? 'text-white' : 'text-[#c4604a]'}`} />
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })()}

          {/* ACTIVITIES */}
          {active === 'activities' && (
            <div className="space-y-6">
              <div>
                <h3 className="mb-3 text-xs font-semibold tracking-wide text-[#7c5d49]">
                  Choose an Activity Together
                </h3>
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                  {(Object.keys(ACTIVITY_META) as ActivityId[]).map((id) => {
                    const meta = ACTIVITY_META[id];
                    const Icon = ACTIVITY_ICONS[id];
                    const isCurrent = worldState.activeActivity === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => {
                          onTriggerActivity(id);
                          onClose();
                        }}
                        className={`flex cursor-pointer flex-col items-start gap-1 rounded-xl border p-3 text-left transition-colors ${
                          isCurrent
                            ? 'border-[#b95a45] bg-[#c8624d] text-white'
                            : 'border-[#e8d5c0] bg-white text-[#3c291f] hover:bg-[#fdf1e6]'
                        }`}
                      >
                        <Icon className={`h-4 w-4 ${isCurrent ? 'text-white' : 'text-[#c4604a]'}`} />
                        <span className="text-xs font-semibold">{meta.labelEn}</span>
                        <span className={`text-[11px] ${isCurrent ? 'text-white/85' : 'text-[#866651]'}`}>
                          {meta.labelHi}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="border-t border-[#ead7c3] pt-5">
                <h3 className="mb-3 text-xs font-semibold tracking-wide text-[#7c5d49]">
                  Spark a Conversation Theme (12 Categories)
                </h3>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {CONVERSATION_CATEGORIES.map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => {
                        onTriggerCategory(cat.id);
                        onClose();
                      }}
                      className="cursor-pointer rounded-lg border border-[#e8d5c0] bg-white px-3 py-2 text-left transition-colors hover:border-[#cfa888] hover:bg-[#fdf1e6]"
                    >
                      <div className="text-xs font-semibold text-[#3c291f]">{cat.labelEn}</div>
                      <div className="text-[11px] text-[#866651]">{cat.labelHi}</div>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* MEMORIES */}
          {active === 'memories' && (
            <div className="space-y-4">
              {worldState.offlineSummary && (
                <div className="rounded-xl border border-[#e8cfa8] bg-[#fff3dc] px-4 py-3 text-xs text-[#694825]">
                  <Heart className="mr-1.5 inline h-3.5 w-3.5 text-[#c8624d]" />
                  {worldState.offlineSummary}
                </div>
              )}

              <div className="flex flex-wrap items-center gap-1 rounded-lg bg-[#efe2d3] p-1">
                {(
                  [
                    ['shared', `Shared (${worldState.sharedMemories.length})`],
                    ['motka', `${worldState.customMotka.nickname} (${worldState.memoriesMotka.length})`],
                    ['motki', `${worldState.customMotki.nickname} (${worldState.memoriesMotki.length})`],
                    ['history', 'Chat Log'],
                    ['activities', 'Activities'],
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setMemTab(key)}
                    className={`cursor-pointer rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                      memTab === key
                        ? 'bg-white text-[#3d291e] shadow-sm'
                        : 'text-[#735542] hover:text-[#3d291e]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <div className="rounded-xl border border-[#ead7c3] bg-white px-4 py-3 text-xs space-y-2">
                <div className="flex items-center gap-1.5 font-semibold text-[#3d291e]">
                  <Shield className="h-3.5 w-3.5 text-[#c8624d]" />
                  Memory &amp; Cloud Privacy Controls
                </div>
                <div className="flex flex-wrap items-center gap-4 text-[#5a3d2d]">
                  <label className="flex cursor-pointer items-center gap-2">
                    <input
                      type="checkbox"
                      checked={worldState.memoryPrivacy.recordMemories}
                      onChange={(e) => onUpdatePrivacy?.({ recordMemories: e.target.checked })}
                      className="h-4 w-4 accent-[#c8624d]"
                    />
                    <span>Record AI Memories</span>
                  </label>
                  <label className="flex cursor-pointer items-center gap-2">
                    <input
                      type="checkbox"
                      checked={worldState.memoryPrivacy.cloudSyncEnabled}
                      onChange={(e) => onUpdatePrivacy?.({ cloudSyncEnabled: e.target.checked })}
                      className="h-4 w-4 accent-[#c8624d]"
                    />
                    <span>Sync Memories to Cloud Save</span>
                  </label>
                </div>
              </div>

              {(memTab === 'motka' || memTab === 'motki' || memTab === 'shared') && (
                <div className="space-y-2.5">
                  {(memTab === 'motka'
                    ? worldState.memoriesMotka
                    : memTab === 'motki'
                    ? worldState.memoriesMotki
                    : worldState.sharedMemories
                  )
                    .slice()
                    .reverse()
                    .map((m) => (
                      <div key={m.id} className="flex items-start justify-between gap-2 rounded-xl border border-[#ead7c3] bg-white px-4 py-3">
                        <div>
                          <p className="text-sm text-[#3c291f]">{m.text}</p>
                          <div className="mt-1.5 text-[11px] text-[#866651]">
                            {EMOTION_META[m.emotion]?.labelEn ?? m.emotion}
                            <span className="mx-1.5" aria-hidden="true">·</span>
                            {m.kind}
                            <span className="mx-1.5" aria-hidden="true">·</span>
                            {new Date(m.timestamp).toLocaleTimeString([], {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </div>
                        </div>
                        {onDeleteMemory && (
                          <button
                            type="button"
                            aria-label="Delete memory"
                            onClick={() => onDeleteMemory(memTab, m.id)}
                            className="shrink-0 cursor-pointer rounded-lg p-1.5 text-[#a84336] hover:bg-[#fdf2f0]"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    ))}
                </div>
              )}

              {memTab === 'history' && (
                <div className="space-y-2">
                  {worldState.conversationHistory
                    .slice(-30)
                    .reverse()
                    .map((turn) => (
                      <div key={turn.id} className="rounded-xl border border-[#ead7c3] bg-white px-4 py-2.5">
                        <div className="flex items-center justify-between text-[11px] text-[#866651]">
                          <span className="font-semibold text-[#5a3d2d]">
                            {turn.speaker === 'motka'
                              ? worldState.customMotka.name
                              : turn.speaker === 'motki'
                              ? worldState.customMotki.name
                              : turn.speaker === 'choco'
                              ? worldState.customChoco?.name || 'चोको'
                              : turn.speaker === 'jaggu'
                              ? worldState.customJaggu?.name || 'जग्गू'
                              : worldState.voiceProfiles?.find(
                                  (p) => p.id === worldState.settings.voiceOs?.activeProfileId,
                                )?.name || 'Boss'}
                          </span>
                          <span>
                            {turn.emotion ? `${EMOTION_META[turn.emotion]?.labelEn} · ` : ''}
                            {new Date(turn.timestamp).toLocaleTimeString([], {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </span>
                        </div>
                        <p className="mt-1 text-sm text-[#34241b]">{turn.text}</p>
                      </div>
                    ))}
                </div>
              )}

              {memTab === 'activities' && (
                <div className="space-y-2">
                  {worldState.activityHistory.map((act) => (
                    <div key={act.id} className="rounded-xl border border-[#ead7c3] bg-white px-4 py-2.5">
                      <div className="text-xs font-semibold text-[#3d291e]">
                        {ACTIVITY_META[act.activity]?.labelEn} · {ACTIVITY_META[act.activity]?.labelHi}
                      </div>
                      <div className="mt-0.5 text-xs text-[#7c5d49]">{act.summary}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* CHARACTER SETTINGS & VOICE STUDIO */}
          {active === 'character_settings' && (
            <div className="space-y-6">
              <div className="rounded-xl border border-[#ead7c3] bg-white p-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-base font-bold text-[#6f4b32]">
                    {worldState.customMotka.name} · Locked Male Voice
                  </h3>
                  <span className="text-[11px] font-medium text-[#866651]">
                    Identity: {worldState.customMotka.voiceId}
                  </span>
                </div>
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  <label className="text-xs text-[#6e503d]">
                    Display Name (Hindi)
                    <input
                      type="text"
                      value={worldState.customMotka.name}
                      onChange={(e) => onUpdateCustom('motka', { name: e.target.value })}
                      className="mt-1 w-full rounded-lg border border-[#dec7b0] bg-[#fffaf4] px-3 py-2 text-sm text-[#34241b] focus:border-[#c8624d] focus:outline-none"
                    />
                  </label>
                  <label className="text-xs text-[#6e503d]">
                    Male Voice Character (Locked)
                    <select
                      value={worldState.customMotka.voiceId}
                      onChange={(e) =>
                        onUpdateCustom('motka', { voiceId: e.target.value as MotkaVoiceId })
                      }
                      className="mt-1 w-full rounded-lg border border-[#dec7b0] bg-[#fffaf4] px-3 py-2 text-xs text-[#34241b] focus:border-[#c8624d] focus:outline-none"
                    >
                      {MOTKA_VOICES.map((v) => (
                        <option key={v.id} value={v.id}>
                          {v.label} — {v.desc}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  <label className="text-xs text-[#6e503d]">
                    Voice Speed ({worldState.customMotka.voiceRate.toFixed(2)}x)
                    <input
                      type="range"
                      min="0.85"
                      max="1.2"
                      step="0.05"
                      value={worldState.customMotka.voiceRate}
                      onChange={(e) =>
                        onUpdateCustom('motka', { voiceRate: parseFloat(e.target.value) })
                      }
                      className="cozy-range mt-2 w-full"
                    />
                  </label>
                  <label className="text-xs text-[#6e503d]">
                    Voice Volume ({Math.round((worldState.customMotka.voiceVolume ?? 1) * 100)}%)
                    <input
                      type="range"
                      min="0.2"
                      max="1.0"
                      step="0.05"
                      value={worldState.customMotka.voiceVolume ?? 1}
                      onChange={(e) =>
                        onUpdateCustom('motka', { voiceVolume: parseFloat(e.target.value) })
                      }
                      className="cozy-range mt-2 w-full"
                    />
                  </label>
                </div>

                <div className="mt-4">
                  <div className="mb-1.5 text-[11px] font-semibold text-[#7c5d49]">
                    Test Emotional Male Voice
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {(Object.keys(VOICE_MOOD_META) as VoiceMood[]).map((mood) => {
                      const key = `motka:${mood}`;
                      return (
                        <button
                          key={mood}
                          type="button"
                          onClick={() => onPreviewVoice('motka', mood)}
                          disabled={previewingVoice !== null}
                          className={`flex cursor-pointer items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                            previewingVoice === key
                              ? 'border-[#b95a45] bg-[#c8624d] text-white'
                              : 'border-[#e8d5c0] bg-[#fffaf4] text-[#4d3426] hover:bg-[#f6e8da]'
                          }`}
                        >
                          <Volume2 className="h-3 w-3" />
                          {mood}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <label className="mt-4 flex cursor-pointer items-center justify-between border-t border-[#f0e0d0] pt-3 text-sm text-[#3c291f]">
                  <span>Daisy Flower Crown</span>
                  <input
                    type="checkbox"
                    checked={worldState.customMotka.showFlowerCrown}
                    onChange={(e) => onUpdateCustom('motka', { showFlowerCrown: e.target.checked })}
                    className="h-4 w-4 accent-[#c8624d]"
                  />
                </label>
              </div>

              <div className="rounded-xl border border-[#ead7c3] bg-white p-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-base font-bold text-[#8c4f61]">
                    {worldState.customMotki.name} · Locked Female Voice
                  </h3>
                  <span className="text-[11px] font-medium text-[#866651]">
                    Identity: {worldState.customMotki.voiceId}
                  </span>
                </div>
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  <label className="text-xs text-[#6e503d]">
                    Display Name (Hindi)
                    <input
                      type="text"
                      value={worldState.customMotki.name}
                      onChange={(e) => onUpdateCustom('motki', { name: e.target.value })}
                      className="mt-1 w-full rounded-lg border border-[#dec7b0] bg-[#fffaf4] px-3 py-2 text-sm text-[#34241b] focus:border-[#c8624d] focus:outline-none"
                    />
                  </label>
                  <label className="text-xs text-[#6e503d]">
                    Female Voice Character (Locked)
                    <select
                      value={worldState.customMotki.voiceId}
                      onChange={(e) =>
                        onUpdateCustom('motki', { voiceId: e.target.value as MotkiVoiceId })
                      }
                      className="mt-1 w-full rounded-lg border border-[#dec7b0] bg-[#fffaf4] px-3 py-2 text-xs text-[#34241b] focus:border-[#c8624d] focus:outline-none"
                    >
                      {MOTKI_VOICES.map((v) => (
                        <option key={v.id} value={v.id}>
                          {v.label} — {v.desc}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  <label className="text-xs text-[#6e503d]">
                    Voice Speed ({worldState.customMotki.voiceRate.toFixed(2)}x)
                    <input
                      type="range"
                      min="0.85"
                      max="1.2"
                      step="0.05"
                      value={worldState.customMotki.voiceRate}
                      onChange={(e) =>
                        onUpdateCustom('motki', { voiceRate: parseFloat(e.target.value) })
                      }
                      className="cozy-range mt-2 w-full"
                    />
                  </label>
                  <label className="text-xs text-[#6e503d]">
                    Voice Volume ({Math.round((worldState.customMotki.voiceVolume ?? 1) * 100)}%)
                    <input
                      type="range"
                      min="0.2"
                      max="1.0"
                      step="0.05"
                      value={worldState.customMotki.voiceVolume ?? 1}
                      onChange={(e) =>
                        onUpdateCustom('motki', { voiceVolume: parseFloat(e.target.value) })
                      }
                      className="cozy-range mt-2 w-full"
                    />
                  </label>
                </div>

                <div className="mt-4">
                  <div className="mb-1.5 text-[11px] font-semibold text-[#7c5d49]">
                    Test Emotional Female Voice
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {(Object.keys(VOICE_MOOD_META) as VoiceMood[]).map((mood) => {
                      const key = `motki:${mood}`;
                      return (
                        <button
                          key={mood}
                          type="button"
                          onClick={() => onPreviewVoice('motki', mood)}
                          disabled={previewingVoice !== null}
                          className={`flex cursor-pointer items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                            previewingVoice === key
                              ? 'border-[#9e4f68] bg-[#b35c74] text-white'
                              : 'border-[#e8d5c0] bg-[#fffaf4] text-[#4d3426] hover:bg-[#f6e8da]'
                          }`}
                        >
                          <Volume2 className="h-3 w-3" />
                          {mood}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="mt-4 space-y-2.5 border-t border-[#f0e0d0] pt-3 text-sm text-[#3c291f]">
                  <label className="flex cursor-pointer items-center justify-between">
                    <span>Pink Bow Headband</span>
                    <input
                      type="checkbox"
                      checked={worldState.customMotki.showPinkBow}
                      onChange={(e) => onUpdateCustom('motki', { showPinkBow: e.target.checked })}
                      className="h-4 w-4 accent-[#c8624d]"
                    />
                  </label>
                  <label className="flex cursor-pointer items-center justify-between">
                    <span>Brown Neckerchief Scarf</span>
                    <input
                      type="checkbox"
                      checked={worldState.customMotki.showScarf}
                      onChange={(e) => onUpdateCustom('motki', { showScarf: e.target.checked })}
                      className="h-4 w-4 accent-[#c8624d]"
                    />
                  </label>
                  <label className="flex cursor-pointer items-center justify-between">
                    <span>Yellow Flower Bouquet</span>
                    <input
                      type="checkbox"
                      checked={worldState.customMotki.showBouquet}
                      onChange={(e) => onUpdateCustom('motki', { showBouquet: e.target.checked })}
                      className="h-4 w-4 accent-[#c8624d]"
                    />
                  </label>
                </div>
              </div>

              {/* Companion Friends: Choco & Jaggu */}
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-xl border border-[#ead7c3] bg-white p-4">
                  <div className="flex items-center justify-between">
                    <h3 className="font-display text-sm font-bold text-[#a16207]">
                      {worldState.customChoco?.name || 'चोको'} (Choco)
                    </h3>
                    <span className="text-[11px] font-medium text-[#866651]">
                      Voice: {worldState.customChoco?.voiceId || 'Puck'}
                    </span>
                  </div>
                  <label className="mt-2 block text-xs text-[#6e503d]">
                    Display Name
                    <input
                      type="text"
                      value={worldState.customChoco?.name || 'चोको'}
                      onChange={(e) => onUpdateCustom('choco', { name: e.target.value })}
                      className="mt-1 w-full rounded-lg border border-[#dec7b0] bg-[#fffaf4] px-3 py-1.5 text-xs text-[#34241b] focus:border-[#c8624d] focus:outline-none"
                    />
                  </label>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {(['Playful', 'Excited', 'Happy'] as VoiceMood[]).map((mood) => (
                      <button
                        key={`choco-${mood}`}
                        type="button"
                        onClick={() => onPreviewVoice('choco', mood)}
                        disabled={previewingVoice !== null}
                        className="flex cursor-pointer items-center gap-1 rounded-lg border border-[#e8d5c0] bg-[#fffaf4] px-2.5 py-1 text-[11px] font-medium text-[#4d3426] hover:bg-[#f6e8da]"
                      >
                        <Volume2 className="h-3 w-3" />
                        {mood}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="rounded-xl border border-[#ead7c3] bg-white p-4">
                  <div className="flex items-center justify-between">
                    <h3 className="font-display text-sm font-bold text-[#0e7490]">
                      {worldState.customJaggu?.name || 'जग्गू'} (Jaggu)
                    </h3>
                    <span className="text-[11px] font-medium text-[#866651]">
                      Voice: {worldState.customJaggu?.voiceId || 'Orus'}
                    </span>
                  </div>
                  <label className="mt-2 block text-xs text-[#6e503d]">
                    Display Name
                    <input
                      type="text"
                      value={worldState.customJaggu?.name || 'जग्गू'}
                      onChange={(e) => onUpdateCustom('jaggu', { name: e.target.value })}
                      className="mt-1 w-full rounded-lg border border-[#dec7b0] bg-[#fffaf4] px-3 py-1.5 text-xs text-[#34241b] focus:border-[#c8624d] focus:outline-none"
                    />
                  </label>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {(['Happy', 'Teasing', 'Caring'] as VoiceMood[]).map((mood) => (
                      <button
                        key={`jaggu-${mood}`}
                        type="button"
                        onClick={() => onPreviewVoice('jaggu', mood)}
                        disabled={previewingVoice !== null}
                        className="flex cursor-pointer items-center gap-1 rounded-lg border border-[#e8d5c0] bg-[#fffaf4] px-2.5 py-1 text-[11px] font-medium text-[#4d3426] hover:bg-[#f6e8da]"
                      >
                        <Volume2 className="h-3 w-3" />
                        {mood}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* AI PERSONALITY */}
          {active === 'ai_personality' && (
            <div className="space-y-5">
              <div className="flex gap-1 rounded-lg bg-[#efe2d3] p-1">
                <button
                  type="button"
                  onClick={() => setPersTab('motka')}
                  className={`flex-1 cursor-pointer rounded-md py-2 text-xs font-semibold transition-colors ${
                    persTab === 'motka' ? 'bg-white text-[#3d291e] shadow-sm' : 'text-[#735542]'
                  }`}
                >
                  {worldState.customMotka.name} (Motka)
                </button>
                <button
                  type="button"
                  onClick={() => setPersTab('motki')}
                  className={`flex-1 cursor-pointer rounded-md py-2 text-xs font-semibold transition-colors ${
                    persTab === 'motki' ? 'bg-white text-[#3d291e] shadow-sm' : 'text-[#735542]'
                  }`}
                >
                  {worldState.customMotki.name} (Motki)
                </button>
              </div>

              <div className="space-y-4 rounded-xl border border-[#ead7c3] bg-white p-4">
                {TRAIT_LABELS.map(({ key, en, hi }) => {
                  const traits =
                    persTab === 'motka' ? worldState.personalityMotka : worldState.personalityMotki;
                  return (
                    <div key={key}>
                      <div className="mb-1 flex items-center justify-between text-xs">
                        <span className="font-semibold text-[#3d291e]">
                          {en} · <span className="font-normal text-[#866651]">{hi}</span>
                        </span>
                        <span className="font-mono-num text-[#7c5d49]">{traits[key]}%</span>
                      </div>
                      <input
                        type="range"
                        min="0"
                        max="100"
                        value={traits[key]}
                        onChange={(e) =>
                          onUpdatePersonality(persTab, { [key]: Number(e.target.value) })
                        }
                        className="cozy-range w-full"
                      />
                    </div>
                  );
                })}
              </div>

              <div className="rounded-xl border border-[#ead7c3] bg-white p-4">
                <label className="text-xs font-semibold text-[#3d291e]">
                  Default Autonomous Conversation Language
                </label>
                <div className="mt-2 grid grid-cols-3 gap-2">
                  {(
                    [
                      ['hindi', 'हिंदी (Hindi)'],
                      ['hinglish', 'Hinglish'],
                      ['english', 'English'],
                    ] as const
                  ).map(([val, label]) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => onUpdateSettings({ languagePref: val })}
                      className={`cursor-pointer rounded-lg border py-2 text-xs font-medium transition-colors ${
                        worldState.settings.languagePref === val
                          ? 'border-[#b95a45] bg-[#c8624d] text-white'
                          : 'border-[#e8d5c0] bg-[#fffaf4] text-[#4d3426]'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                <div className="mt-4">
                  <div className="mb-1 flex justify-between text-xs text-[#3d291e]">
                    <span className="font-semibold">Automatic Life Pace</span>
                    <span className="font-mono-num">{worldState.settings.autoPaceSeconds}s</span>
                  </div>
                  <input
                    type="range"
                    min="2"
                    max="15"
                    step="1"
                    value={worldState.settings.autoPaceSeconds}
                    onChange={(e) =>
                      onUpdateSettings({ autoPaceSeconds: Number(e.target.value) })
                    }
                    className="cozy-range w-full"
                  />
                </div>
              </div>
            </div>
          )}

          {/* CUSTOMIZE GAME, SIZE & REALISM DETAILS */}
          {active === 'customize_game' && (
            <div className="space-y-5">
              {/* Quick One-Tap Size Presets */}
              <div className="rounded-xl border border-[#ead7c3] bg-white p-4">
                <div className="mb-2.5 flex items-center justify-between">
                  <h3 className="flex items-center gap-1.5 text-xs font-semibold text-[#3d291e]">
                    <Maximize2 className="h-3.5 w-3.5 text-[#c8624d]" />
                    Quick Size Presets (फ़ंक्शन और गेम साइज)
                  </h3>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateSettings({
                        hudScale: 1.0,
                        subtitleScale: 1.0,
                        hudCompact: false,
                        gameScalePct: 100,
                        cameraFov: 44,
                        characterScale: 1.0,
                        walkSpeedScale: 1.0,
                        crowdDensity: 'medium',
                        trafficDensity: 'busy',
                        detailLevel: 'ultra_rich',
                        shadowDetail: 'crisp',
                        worldExposure: 0.88,
                      })
                    }
                    className="cursor-pointer text-[11px] font-semibold text-[#c8624d] underline"
                  >
                    Reset Defaults
                  </button>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateSettings({
                        hudScale: 0.8,
                        subtitleScale: 0.85,
                        hudCompact: true,
                        gameScalePct: 85,
                        characterScale: 0.9,
                      })
                    }
                    className="cursor-pointer rounded-xl border border-[#e8d5c0] bg-[#fffaf4] p-2.5 text-left hover:bg-[#f6e8da]"
                  >
                    <div className="text-xs font-bold text-[#3d291e]">Mini / Compact</div>
                    <div className="text-[10px] text-[#866651]">छोटे बटन व छोटा गेम</div>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateSettings({
                        hudScale: 1.0,
                        subtitleScale: 1.0,
                        hudCompact: false,
                        gameScalePct: 100,
                        characterScale: 1.0,
                      })
                    }
                    className="cursor-pointer rounded-xl border border-[#e8d5c0] bg-[#fffaf4] p-2.5 text-left hover:bg-[#f6e8da]"
                  >
                    <div className="text-xs font-bold text-[#3d291e]">Standard</div>
                    <div className="text-[10px] text-[#866651]">सामान्य संतुलित साइज</div>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateSettings({
                        hudScale: 1.25,
                        subtitleScale: 1.25,
                        hudCompact: false,
                        gameScalePct: 100,
                        characterScale: 1.15,
                      })
                    }
                    className="cursor-pointer rounded-xl border border-[#e8d5c0] bg-[#fffaf4] p-2.5 text-left hover:bg-[#f6e8da]"
                  >
                    <div className="text-xs font-bold text-[#3d291e]">Large / Easy Tap</div>
                    <div className="text-[10px] text-[#866651]">बड़े बटन व बड़े किरदार</div>
                  </button>
                </div>
              </div>

              {/* UI & Function Scaling */}
              <div className="space-y-4 rounded-xl border border-[#ead7c3] bg-white p-4">
                <h3 className="flex items-center gap-1.5 text-xs font-semibold text-[#3d291e]">
                  <SlidersHorizontal className="h-3.5 w-3.5 text-[#c8624d]" />
                  Functions &amp; Controls Scale (बटन और पैनल छोटे-बड़े करें)
                </h3>
                <div>
                  <div className="mb-1 flex justify-between text-xs text-[#5a3d2d]">
                    <span>HUD Buttons &amp; Controls Size</span>
                    <span className="font-mono-num font-semibold">
                      {Math.round(worldState.settings.hudScale * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min="0.75"
                    max="1.35"
                    step="0.05"
                    value={worldState.settings.hudScale}
                    onChange={(e) =>
                      onUpdateSettings({ hudScale: parseFloat(e.target.value) })
                    }
                    className="cozy-range w-full"
                  />
                </div>
                <div>
                  <div className="mb-1 flex justify-between text-xs text-[#5a3d2d]">
                    <span>Dialogue &amp; Subtitles Size</span>
                    <span className="font-mono-num font-semibold">
                      {Math.round(worldState.settings.subtitleScale * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min="0.8"
                    max="1.4"
                    step="0.05"
                    value={worldState.settings.subtitleScale}
                    onChange={(e) =>
                      onUpdateSettings({ subtitleScale: parseFloat(e.target.value) })
                    }
                    className="cozy-range w-full"
                  />
                </div>
                <label className="flex cursor-pointer items-center justify-between border-t border-[#f0e0d0] pt-3 text-xs font-medium text-[#3c291f]">
                  <span>Compact Icon-Only Functions (बटन छोटे व सरल रखें)</span>
                  <input
                    type="checkbox"
                    checked={worldState.settings.hudCompact}
                    onChange={(e) => onUpdateSettings({ hudCompact: e.target.checked })}
                    className="h-4 w-4 accent-[#c8624d]"
                  />
                </label>
              </div>

              {/* Game Frame, Characters & Camera Scale */}
              <div className="space-y-4 rounded-xl border border-[#ead7c3] bg-white p-4">
                <h3 className="flex items-center gap-1.5 text-xs font-semibold text-[#3d291e]">
                  <Maximize2 className="h-3.5 w-3.5 text-[#c8624d]" />
                  Game Screen &amp; Character Size (गेम और किरदार छोटे-बड़े करें)
                </h3>
                <div>
                  <div className="mb-1 flex justify-between text-xs text-[#5a3d2d]">
                    <span>Game Screen Frame Size (गेम विंडो साइज)</span>
                    <span className="font-mono-num font-semibold">
                      {worldState.settings.gameScalePct}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min="70"
                    max="100"
                    step="5"
                    value={worldState.settings.gameScalePct}
                    onChange={(e) =>
                      onUpdateSettings({ gameScalePct: Number(e.target.value) })
                    }
                    className="cozy-range w-full"
                  />
                </div>
                <div>
                  <div className="mb-1 flex justify-between text-xs text-[#5a3d2d]">
                    <span>Characters Size · Motka &amp; Motki</span>
                    <span className="font-mono-num font-semibold">
                      {Math.round(worldState.settings.characterScale * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min="0.75"
                    max="1.35"
                    step="0.05"
                    value={worldState.settings.characterScale}
                    onChange={(e) =>
                      onUpdateSettings({ characterScale: parseFloat(e.target.value) })
                    }
                    className="cozy-range w-full"
                  />
                </div>
                <div>
                  <div className="mb-1 flex justify-between text-xs text-[#5a3d2d]">
                    <span>Camera Zoom / Wide Lens (FOV)</span>
                    <span className="font-mono-num font-semibold">
                      {worldState.settings.cameraFov}°
                    </span>
                  </div>
                  <input
                    type="range"
                    min="32"
                    max="65"
                    step="1"
                    value={worldState.settings.cameraFov}
                    onChange={(e) =>
                      onUpdateSettings({ cameraFov: Number(e.target.value) })
                    }
                    className="cozy-range w-full"
                  />
                </div>
                <div>
                  <div className="mb-1 flex justify-between text-xs text-[#5a3d2d]">
                    <span>Walk &amp; Life Speed (चलने की रफ़्तार)</span>
                    <span className="font-mono-num font-semibold">
                      {worldState.settings.walkSpeedScale.toFixed(1)}x
                    </span>
                  </div>
                  <input
                    type="range"
                    min="0.6"
                    max="1.6"
                    step="0.1"
                    value={worldState.settings.walkSpeedScale}
                    onChange={(e) =>
                      onUpdateSettings({ walkSpeedScale: parseFloat(e.target.value) })
                    }
                    className="cozy-range w-full"
                  />
                </div>
              </div>

              {/* Public Crowd & World Realism Details */}
              <div className="space-y-4 rounded-xl border border-[#ead7c3] bg-white p-4">
                <h3 className="flex items-center gap-1.5 text-xs font-semibold text-[#3d291e]">
                  <Sparkles className="h-3.5 w-3.5 text-[#c8624d]" />
                  Public Crowd &amp; Realism Details (पब्लिक और शहर की डिटेल्स)
                </h3>

                <div>
                  <div className="mb-1.5 text-xs font-medium text-[#5a3d2d]">
                    Public Citizens (पार्क, मॉल, सड़क व स्टेशन पर पब्लिक)
                  </div>
                  <div className="grid grid-cols-4 gap-1.5">
                    {(
                      [
                        ['none', 'None (0)'],
                        ['low', 'Light (8)'],
                        ['medium', 'Normal (16)'],
                        ['high', 'Lively (24)'],
                      ] as Array<[CrowdDensity, string]>
                    ).map(([val, label]) => (
                      <button
                        key={val}
                        type="button"
                        onClick={() => onUpdateSettings({ crowdDensity: val })}
                        className={`cursor-pointer rounded-lg border py-2 text-[11px] font-semibold transition-colors ${
                          worldState.settings.crowdDensity === val
                            ? 'border-[#b95a45] bg-[#c8624d] text-white'
                            : 'border-[#e8d5c0] bg-[#fffaf4] text-[#4d3426]'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="mb-1.5 text-xs font-medium text-[#5a3d2d]">
                    City Traffic &amp; Vehicles
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(
                      [
                        ['off', 'Off'],
                        ['light', 'Light Traffic'],
                        ['busy', 'Busy City'],
                      ] as Array<[TrafficDensity, string]>
                    ).map(([val, label]) => (
                      <button
                        key={val}
                        type="button"
                        onClick={() => onUpdateSettings({ trafficDensity: val })}
                        className={`cursor-pointer rounded-lg border py-2 text-xs font-semibold transition-colors ${
                          worldState.settings.trafficDensity === val
                            ? 'border-[#b95a45] bg-[#c8624d] text-white'
                            : 'border-[#e8d5c0] bg-[#fffaf4] text-[#4d3426]'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="mb-1.5 text-xs font-medium text-[#5a3d2d]">
                    World &amp; Street Realism Detail (फुटपाथ, ट्रैफिक लाइट, घास, पक्षी)
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(
                      [
                        ['minimal', 'Minimal'],
                        ['balanced', 'Balanced'],
                        ['ultra_rich', 'Ultra Rich'],
                      ] as Array<[DetailLevel, string]>
                    ).map(([val, label]) => (
                      <button
                        key={val}
                        type="button"
                        onClick={() => onUpdateSettings({ detailLevel: val })}
                        className={`cursor-pointer rounded-lg border py-2 text-xs font-semibold transition-colors ${
                          worldState.settings.detailLevel === val
                            ? 'border-[#b95a45] bg-[#c8624d] text-white'
                            : 'border-[#e8d5c0] bg-[#fffaf4] text-[#4d3426]'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="mb-1.5 text-xs font-medium text-[#5a3d2d]">
                    Shadow Realism (परछाई डिटेल)
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(
                      [
                        ['off', 'Off'],
                        ['soft', 'Soft Fast'],
                        ['crisp', 'Crisp HD'],
                      ] as Array<[ShadowDetail, string]>
                    ).map(([val, label]) => (
                      <button
                        key={val}
                        type="button"
                        onClick={() => onUpdateSettings({ shadowDetail: val })}
                        className={`cursor-pointer rounded-lg border py-2 text-xs font-semibold transition-colors ${
                          worldState.settings.shadowDetail === val
                            ? 'border-[#b95a45] bg-[#c8624d] text-white'
                            : 'border-[#e8d5c0] bg-[#fffaf4] text-[#4d3426]'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="mb-1 flex justify-between text-xs text-[#5a3d2d]">
                    <span>World Brightness &amp; Exposure (चमक नियंत्रण)</span>
                    <span className="font-mono-num font-semibold">
                      {Math.round(worldState.settings.worldExposure * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min="0.60"
                    max="1.20"
                    step="0.02"
                    value={worldState.settings.worldExposure}
                    onChange={(e) =>
                      onUpdateSettings({ worldExposure: parseFloat(e.target.value) })
                    }
                    className="cozy-range w-full"
                  />
                </div>

                <div className="space-y-2.5 border-t border-[#f0e0d0] pt-3 text-xs font-medium text-[#4d3426]">
                  <label className="flex cursor-pointer items-center justify-between">
                    <span>HDR Sun &amp; Neon Bloom Glow (GTA 5 Lighting)</span>
                    <input
                      type="checkbox"
                      checked={worldState.settings.bloomEnabled ?? true}
                      onChange={(e) => onUpdateSettings({ bloomEnabled: e.target.checked })}
                      className="h-4 w-4 accent-[#c8624d]"
                    />
                  </label>
                  <label className="flex cursor-pointer items-center justify-between">
                    <span>GTA / PUBG Tactical GPS Radar Minimap</span>
                    <input
                      type="checkbox"
                      checked={worldState.settings.showMinimap ?? true}
                      onChange={(e) => onUpdateSettings({ showMinimap: e.target.checked })}
                      className="h-4 w-4 accent-[#c8624d]"
                    />
                  </label>
                  <label className="flex cursor-pointer items-center justify-between">
                    <span>On-Screen Touch Joystick &amp; Action Pad</span>
                    <input
                      type="checkbox"
                      checked={worldState.settings.showTouchControls ?? false}
                      onChange={(e) => onUpdateSettings({ showTouchControls: e.target.checked })}
                      className="h-4 w-4 accent-[#c8624d]"
                    />
                  </label>
                  {onCustomizeTouchControls && (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onCustomizeTouchControls();
                      }}
                      className="flex w-full cursor-pointer items-center justify-between rounded-xl border border-[#d49a6a] bg-[#fff5eb] px-3.5 py-2.5 text-left text-xs font-bold text-[#5a3219] transition-colors hover:bg-[#fce6d0]"
                    >
                      <span>Customize On-Screen Buttons (बटन की जगह व साइज बदलें)</span>
                      <Sliders className="h-4 w-4 text-[#c8624d]" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* GAME SETTINGS */}
          {active === 'game_settings' && (
            <div className="space-y-5">
              {onSwitchDrawer && (
                <button
                  type="button"
                  onClick={() => onSwitchDrawer('customize_game')}
                  className="flex w-full cursor-pointer items-center justify-between rounded-xl border border-[#dfb899] bg-[#fff1e2] px-4 py-3 text-left transition-colors hover:bg-[#fae4cf]"
                >
                  <div>
                    <div className="text-xs font-bold text-[#3d291e]">
                      Open Game &amp; UI Customize Studio
                    </div>
                    <div className="text-[11px] text-[#7c5d49]">
                      फ़ंक्शन छोटे-बड़े करें, गेम साइज, पब्लिक क्राउड और डिटेल्स बदलें
                    </div>
                  </div>
                  <SlidersHorizontal className="h-4 w-4 shrink-0 text-[#c8624d]" />
                </button>
              )}
              {/* Time of Day & 10 Weather Modes */}
              <div className="rounded-xl border border-[#ead7c3] bg-white p-4">
                <h3 className="mb-2.5 text-xs font-semibold text-[#3d291e]">24-Hour Time of Day</h3>
                <div className="grid grid-cols-5 gap-1.5">
                  {(['auto', 'morning', 'afternoon', 'evening', 'night'] as Array<'auto' | TimeOfDay>).map(
                    (t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => onUpdateSettings({ timeMode: t })}
                        className={`cursor-pointer rounded-lg border py-2 text-xs font-medium capitalize transition-colors ${
                          worldState.settings.timeMode === t
                            ? 'border-[#b95a45] bg-[#c8624d] text-white'
                            : 'border-[#e8d5c0] bg-[#fffaf4] text-[#4d3426]'
                        }`}
                      >
                        {t}
                      </button>
                    ),
                  )}
                </div>

                <h3 className="mt-4 mb-2.5 text-xs font-semibold text-[#3d291e]">
                  Dynamic Weather (10 Modes)
                </h3>
                <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
                  <button
                    type="button"
                    onClick={() => onUpdateSettings({ weatherMode: 'auto' })}
                    className={`flex cursor-pointer items-center justify-center gap-1 rounded-lg border py-2 text-xs font-medium transition-colors ${
                      worldState.settings.weatherMode === 'auto'
                        ? 'border-[#b95a45] bg-[#c8624d] text-white'
                        : 'border-[#e8d5c0] bg-[#fffaf4] text-[#4d3426]'
                    }`}
                  >
                    <Sun className="h-3.5 w-3.5" />
                    <span>Auto</span>
                  </button>
                  {WEATHER_OPTIONS.map((opt) => {
                    const Icon = WEATHER_ICONS[opt.id];
                    const selected =
                      worldState.settings.weatherMode === opt.id ||
                      (worldState.settings.weatherMode === 'rain' && opt.id === 'light_rain') ||
                      (worldState.settings.weatherMode === 'breeze' && opt.id === 'wind');
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => onUpdateSettings({ weatherMode: opt.id })}
                        className={`flex cursor-pointer items-center justify-center gap-1 rounded-lg border px-2 py-2 text-xs font-medium transition-colors ${
                          selected
                            ? 'border-[#b95a45] bg-[#c8624d] text-white'
                            : 'border-[#e8d5c0] bg-[#fffaf4] text-[#4d3426]'
                        }`}
                      >
                        <Icon className="h-3.5 w-3.5 shrink-0" />
                        <span className="truncate">{opt.labelEn}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Ultra HD Graphics Settings */}
              <div className="rounded-xl border border-[#ead7c3] bg-white p-4">
                <div className="mb-2.5 flex items-center justify-between">
                  <h3 className="text-xs font-semibold text-[#3d291e]">
                    Graphics Quality (Android & PC Optimized)
                  </h3>
                  <span className="text-[11px] font-medium text-[#866651]">
                    {worldState.settings.graphicsQuality.toUpperCase()} · {worldState.settings.resolutionScale.toUpperCase()}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {GRAPHICS_PRESETS.map((preset) => {
                    const activePreset = worldState.settings.graphicsQuality === preset.id;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() =>
                          onUpdateSettings({
                            graphicsQuality: preset.id as GraphicsQuality,
                            batterySaver: preset.id === 'low',
                          })
                        }
                        className={`cursor-pointer rounded-xl border p-2.5 text-left transition-colors ${
                          activePreset
                            ? 'border-[#b95a45] bg-[#c8624d] text-white'
                            : 'border-[#e8d5c0] bg-[#fffaf4] text-[#4d3426] hover:bg-[#f6e8da]'
                        }`}
                      >
                        <div className="text-xs font-bold">{preset.label}</div>
                        <div className={`mt-0.5 text-[10px] leading-tight ${activePreset ? 'text-white/85' : 'text-[#866651]'}`}>
                          {preset.desc}
                        </div>
                      </button>
                    );
                  })}
                </div>
                <div className="mt-3 flex items-center justify-between gap-2 border-t border-[#f0e0d0] pt-3">
                  <span className="text-xs font-medium text-[#5a3d2d]">Render Resolution Target</span>
                  <div className="flex gap-1.5">
                    {(['1080p', '2k', '4k'] as const).map((res) => (
                      <button
                        key={res}
                        type="button"
                        onClick={() => onUpdateSettings({ resolutionScale: res })}
                        className={`cursor-pointer rounded-lg border px-3 py-1 text-xs font-semibold uppercase transition-colors ${
                          worldState.settings.resolutionScale === res
                            ? 'border-[#b95a45] bg-[#c8624d] text-white'
                            : 'border-[#e8d5c0] bg-[#fffaf4] text-[#4d3426]'
                        }`}
                      >
                        {res}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* 8 Professional Camera Modes + Scene Views */}
              <div className="rounded-xl border border-[#ead7c3] bg-white p-4">
                <h3 className="mb-2.5 flex items-center gap-1.5 text-xs font-semibold text-[#3d291e]">
                  <Video className="h-3.5 w-3.5 text-[#c8624d]" />
                  8 Professional Camera Modes (WASD/Arrows in Free Cam)
                </h3>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {CAMERA_MODES.map((cam) => {
                    const isCam = activeCamera === cam.id;
                    return (
                      <button
                        key={cam.id}
                        type="button"
                        onClick={() => {
                          onCameraPreset(cam.id);
                          onClose();
                        }}
                        className={`cursor-pointer rounded-xl border p-2 text-left transition-colors ${
                          isCam
                            ? 'border-[#b95a45] bg-[#c8624d] text-white'
                            : 'border-[#e8d5c0] bg-[#fffaf4] text-[#4d3426] hover:bg-[#f6e8da]'
                        }`}
                      >
                        <div className="text-xs font-semibold">{cam.label}</div>
                        <div className={`text-[10px] ${isCam ? 'text-white/85' : 'text-[#866651]'}`}>
                          {cam.desc}
                        </div>
                      </button>
                    );
                  })}
                </div>

                <h4 className="mt-4 mb-2 text-[11px] font-semibold text-[#7c5d49]">
                  Quick Jump Cameras (Villa Rooms, City, Transit & Nature)
                </h4>
                <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-4">
                  {(
                    [
                      ['house', 'Luxury Villa'],
                      ['living_room', 'Living Room'],
                      ['kitchen', 'Kitchen'],
                      ['bedroom', 'Bedroom'],
                      ['gaming_room', 'Gaming Studio'],
                      ['pool', 'Swim Pool'],
                      ['rooftop', 'Rooftop Garden'],
                      ['city_center', 'Skyscrapers'],
                      ['amusement_park', 'Amusement Park'],
                      ['stadium', 'City Stadium'],
                      ['park', 'Central Park'],
                      ['restaurant', 'Bistro Café'],
                      ['mall', 'Grand Mall'],
                      ['hospital', 'Hospital'],
                      ['university', 'University'],
                      ['station', 'Train Station'],
                      ['airport', 'Airport'],
                      ['village', 'Village'],
                      ['forest', 'Pine Forest'],
                      ['waterfall', 'Waterfall'],
                      ['beach', 'Beach'],
                      ['cinema', 'Cinema'],
                      ['motka', 'Follow Motka'],
                      ['motki', 'Follow Motki'],
                    ] as Array<[CameraPreset, string]>
                  ).map(([preset, label]) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => {
                        onCameraPreset(preset);
                        onClose();
                      }}
                      className="cursor-pointer rounded-lg border border-[#e8d5c0] bg-[#fffaf4] px-2 py-1.5 text-[11px] font-medium text-[#4d3426] hover:bg-[#f6e8da]"
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Modular Downloadable HD World Packs shortcut + quick status */}
              <div className="rounded-xl border border-[#ead7c3] bg-white p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="flex items-center gap-1.5 text-xs font-semibold text-[#3d291e]">
                      <HardDrive className="h-3.5 w-3.5 text-[#c8624d]" />
                      10 Modular HD World Packs · {getInstalledPackSizeMb(worldState.settings.installedPacks)} MB Cached
                    </h3>
                    <p className="mt-0.5 text-[11px] text-[#7c5d49]">
                      {worldState.settings.installedPacks.length}/{OPTIONAL_WORLD_PACKS.length} packs active · Base APK size {storageReport?.baseAppSizeMb ?? 54.2} MB
                    </p>
                  </div>
                  {onSwitchDrawer && (
                    <button
                      type="button"
                      onClick={() => onSwitchDrawer('download_center')}
                      className="flex cursor-pointer items-center gap-1 rounded-lg bg-[#c8624d] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#b55440]"
                    >
                      <Download className="h-3.5 w-3.5" />
                      Open Download Center
                    </button>
                  )}
                </div>
              </div>

              <div className="space-y-3 rounded-xl border border-[#ead7c3] bg-white p-4 text-sm">
                <label className="flex cursor-pointer items-center justify-between">
                  <span>Real Dual Hindi AI Voices</span>
                  <input
                    type="checkbox"
                    checked={worldState.settings.voiceEnabled}
                    onChange={(e) => onUpdateSettings({ voiceEnabled: e.target.checked })}
                    className="h-4 w-4 accent-[#c8624d]"
                  />
                </label>
                <label className="flex cursor-pointer items-center justify-between">
                  <span>Show Subtitles (Off = Audio Only)</span>
                  <input
                    type="checkbox"
                    checked={worldState.settings.showSubtitles ?? true}
                    onChange={(e) => onUpdateSettings({ showSubtitles: e.target.checked })}
                    className="h-4 w-4 accent-[#c8624d]"
                  />
                </label>
                <label className="flex cursor-pointer items-center justify-between">
                  <span>Ambient Music Box</span>
                  <input
                    type="checkbox"
                    checked={worldState.settings.musicEnabled}
                    onChange={(e) => onUpdateSettings({ musicEnabled: e.target.checked })}
                    className="h-4 w-4 accent-[#c8624d]"
                  />
                </label>
                <label className="flex cursor-pointer items-center justify-between">
                  <span>Sound Effects</span>
                  <input
                    type="checkbox"
                    checked={worldState.settings.sfxEnabled}
                    onChange={(e) => onUpdateSettings({ sfxEnabled: e.target.checked })}
                    className="h-4 w-4 accent-[#c8624d]"
                  />
                </label>
                <label className="flex cursor-pointer items-center justify-between">
                  <span>Away / Background Life Events</span>
                  <input
                    type="checkbox"
                    checked={worldState.settings.backgroundSimEnabled}
                    onChange={(e) => onUpdateSettings({ backgroundSimEnabled: e.target.checked })}
                    className="h-4 w-4 accent-[#c8624d]"
                  />
                </label>
                <label className="flex cursor-pointer items-center justify-between">
                  <span>Battery Saver (30 fps cap)</span>
                  <input
                    type="checkbox"
                    checked={worldState.settings.batterySaver}
                    onChange={(e) => onUpdateSettings({ batterySaver: e.target.checked })}
                    className="h-4 w-4 accent-[#c8624d]"
                  />
                </label>
                <div>
                  <div className="mb-1 flex justify-between text-xs text-[#6e503d]">
                    <span>Master Volume</span>
                    <span className="font-mono-num">
                      {Math.round(worldState.settings.masterVolume * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.05"
                    value={worldState.settings.masterVolume}
                    onChange={(e) =>
                      onUpdateSettings({ masterVolume: parseFloat(e.target.value) })
                    }
                    className="cozy-range w-full"
                  />
                </div>
              </div>

              {/* Phone & Installed App Microphone Permission Card */}
              <div
                className={`rounded-xl border p-4 text-xs ${
                  micPermissionState === 'granted'
                    ? 'border-[#cbe2d0] bg-[#f3faf4] text-[#215432]'
                    : micPermissionState === 'denied'
                    ? 'border-[#eab8b0] bg-[#fdf1ef] text-[#7a2820]'
                    : 'border-[#e8d2a9] bg-[#fff9ec] text-[#6d4511]'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2.5">
                  <div className="flex items-start gap-2.5">
                    <Mic className="mt-0.5 h-4 w-4 shrink-0" />
                    <div>
                      <div className="font-bold">
                        Phone Microphone Permission:{' '}
                        {micPermissionState === 'granted'
                          ? 'Allowed'
                          : micPermissionState === 'denied'
                          ? 'Blocked'
                          : micPermissionState === 'unsupported'
                          ? 'Unavailable'
                          : 'Tap to Allow'}
                      </div>
                      <p className="mt-0.5 text-[11px] leading-relaxed">
                        {micPermissionError
                          ? micPermissionError
                          : micPermissionState === 'granted'
                          ? 'Phone mic permission enabled hai. Voice control bina rukawat kaam karega.'
                          : micPermissionState === 'denied'
                          ? 'Phone Settings → Apps → Motka & Motki (ya Site Settings) → Permissions → Microphone Allow karein.'
                          : 'Installed app par native OS microphone popup dikhane ke liye Allow Mic par tap karein.'}
                      </p>
                    </div>
                  </div>
                  {onRequestMicPermission && micPermissionState !== 'granted' && (
                    <button
                      type="button"
                      onClick={onRequestMicPermission}
                      className="cursor-pointer rounded-lg bg-[#c8624d] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#b55440]"
                    >
                      {micPermissionState === 'denied' ? 'Retry Mic' : 'Allow Mic'}
                    </button>
                  )}
                </div>
              </div>

              <OfflineHdBundleCard />

              <PWAInstallButton variant="card" />

              <div className="flex items-center justify-between rounded-xl border border-[#e6cbc4] bg-[#fdf2f0] p-4">
                <div className="text-xs text-[#733f37]">
                  Reset all memories, chat history, and settings?
                </div>
                {confirmReset ? (
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setConfirmReset(false)}
                      className="cursor-pointer rounded-lg border border-[#dec7b0] bg-white px-3 py-1.5 text-xs font-medium text-[#5a3d2d]"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onResetAll();
                        setConfirmReset(false);
                        onClose();
                      }}
                      className="cursor-pointer rounded-lg bg-[#c44b4b] px-3 py-1.5 text-xs font-semibold text-white"
                    >
                      Confirm Reset
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmReset(true)}
                    className="flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#dfa99e] bg-white px-3 py-1.5 text-xs font-semibold text-[#b34444]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Reset World
                  </button>
                )}
              </div>
            </div>
          )}

          {/* MOTKA & MOTKI LUXURY HOME EXPLORER */}
          {active === 'motka_home' && (
            <div className="space-y-4">
              <div className="rounded-xl border border-[#e3ccb4] bg-gradient-to-r from-[#fff1e2] to-[#fbe7d5] p-4">
                <div className="text-sm font-bold text-[#3d291e]">
                  Two-Story Modern Luxury Villa · 14 Rooms &amp; Outdoor Decks
                </div>
                <p className="mt-1 text-xs text-[#6e503d]">
                  Tap any room below to send Motka &amp; Motki inside and switch the camera view instantly.
                </p>
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {WORLD_LOCATIONS.filter((l) => l.category === 'house').map((loc) => {
                  const isHere = worldState.activeZone === loc.id;
                  return (
                    <button
                      key={loc.id}
                      type="button"
                      onClick={() => {
                        onVisitZone(loc.id, loc.defaultActivity, loc.cameraPreset);
                        onClose();
                      }}
                      className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3 text-left transition-colors ${
                        isHere
                          ? 'border-[#b95a45] bg-[#fdf1e6]'
                          : 'border-[#e8d5c0] bg-white hover:bg-[#fffaf4]'
                      }`}
                    >
                      <Home className="mt-0.5 h-4 w-4 shrink-0 text-[#c8624d]" />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-[#3d291e]">{loc.labelEn}</span>
                          <span className="text-[11px] font-medium text-[#866651]">{loc.labelHi}</span>
                        </div>
                        <p className="mt-0.5 text-[11px] text-[#7c5d49]">{loc.desc}</p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* 10-VEHICLE GARAGE */}
          {active === 'vehicles' && (
            <div className="space-y-4">
              <div className="rounded-xl border border-[#e3ccb4] bg-[#fffaf4] p-4">
                <div className="text-xs font-bold text-[#3d291e]">
                  Select Your City Garage Vehicle (Cars, Police, Ambulance, Superbike, Scooter &amp; Bicycle)
                </div>
                <p className="mt-0.5 text-[11px] text-[#7c5d49]">
                  Equip swaps the 3D hero vehicle near the villa courtyard; Drive Now puts Motka &amp; Motki behind the wheel immediately.
                </p>
              </div>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {HERO_VEHICLE_CATALOG.map((v) => {
                  const equipped = (worldState.settings.heroVehicle || 'sports') === v.id;
                  return (
                    <div
                      key={v.id}
                      className={`flex flex-col justify-between gap-2.5 rounded-xl border p-3.5 ${
                        equipped
                          ? 'border-[#b95a45] bg-[#fdf1e6]'
                          : 'border-[#e8d5c0] bg-white'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <span
                            className="h-4 w-4 shrink-0 rounded-full border border-black/15"
                            style={{ backgroundColor: v.accentHex }}
                          />
                          <div>
                            <div className="text-xs font-bold text-[#3d291e]">{v.label}</div>
                            <div className="text-[11px] text-[#866651]">
                              {v.labelHi} · Top {v.topSpeedKmh} km/h
                            </div>
                          </div>
                        </div>
                        {equipped && (
                          <span className="rounded-md bg-[#c8624d] px-2 py-0.5 text-[10px] font-bold text-white">
                            Equipped
                          </span>
                        )}
                      </div>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => onSelectVehicle?.(v.id)}
                          className="flex-1 cursor-pointer rounded-lg border border-[#dec7b0] bg-[#fffaf4] py-1.5 text-xs font-semibold text-[#4d3426] hover:bg-[#f6e8da]"
                        >
                          {equipped ? 'Active' : 'Equip'}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onDriveNow?.(v.id);
                            onClose();
                          }}
                          className="flex flex-1 cursor-pointer items-center justify-center gap-1 rounded-lg bg-[#c8624d] py-1.5 text-xs font-semibold text-white hover:bg-[#b55440]"
                        >
                          <Car className="h-3.5 w-3.5" />
                          Drive Now
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* DOWNLOAD CENTER & STORAGE MANAGER */}
          {active === 'download_center' && (
            <div className="space-y-4">
              <div className="rounded-xl border border-[#dfb899] bg-[#fff1e2] p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="flex items-center gap-1.5 text-sm font-bold text-[#3d291e]">
                      <HardDrive className="h-4 w-4 text-[#c8624d]" />
                      Storage Manager · Base APK {storageReport?.baseAppSizeMb ?? 54.2} MB
                    </h3>
                    <p className="mt-0.5 text-xs text-[#6e503d]">
                      Downloaded Packs:{' '}
                      <span className="font-mono-num font-semibold">
                        {storageReport?.downloadedMb ?? getInstalledPackSizeMb(worldState.settings.installedPacks)} MB
                      </span>{' '}
                      ({storageReport?.installedCount ?? worldState.settings.installedPacks.length}/
                      {OPTIONAL_WORLD_PACKS.length} installed)
                      {storageReport?.availableMb !== null && storageReport?.availableMb !== undefined && (
                        <> · Device Free: {storageReport.availableMb} MB</>
                      )}
                    </p>
                  </div>
                  {(storageReport?.pendingCount ?? 0) > 0 && (
                    <button
                      type="button"
                      disabled={downloadingAll || Boolean(downloadingPack)}
                      onClick={() => void handleDownloadAllPending()}
                      className="flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#c8624d] px-3 py-2 text-xs font-bold text-white hover:bg-[#b55440] disabled:opacity-60"
                    >
                      <Download className="h-3.5 w-3.5" />
                      {downloadingAll ? 'Downloading Queue...' : 'Download All Pending'}
                    </button>
                  )}
                </div>
              </div>

              {packError && (
                <div className="flex items-center justify-between gap-2 rounded-xl border border-[#dfa79c] bg-[#fff1ee] px-3.5 py-2.5 text-xs text-[#8a352b]">
                  <div className="flex items-center gap-2">
                    <AlertCircle className="h-4 w-4 shrink-0" />
                    <span>{packError.message}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleDownloadPack(packError.id)}
                    className="flex cursor-pointer items-center gap-1 rounded-md bg-[#c8624d] px-2.5 py-1 font-semibold text-white"
                  >
                    <RefreshCw className="h-3 w-3" />
                    Retry
                  </button>
                </div>
              )}

              <div className="space-y-2.5">
                {OPTIONAL_WORLD_PACKS.map((pack) => {
                  const installed = worldState.settings.installedPacks.includes(pack.id);
                  const record = installed ? getInstalledPackRecord(pack.id) : null;
                  const isDownloading = downloadingPack?.id === pack.id;
                  return (
                    <div
                      key={pack.id}
                      className="flex flex-col gap-2 rounded-xl border border-[#e8d5c0] bg-white p-3.5 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5 text-xs font-bold text-[#3d291e]">
                          <span>{pack.titleEn}</span>
                          <span className="text-[#866651]">· {pack.titleHi}</span>
                          <span className="font-mono-num rounded bg-[#f6e8da] px-1.5 py-0.5 text-[10px] text-[#5a3d2d]">
                            {pack.sizeMb} MB
                          </span>
                          {record?.verified && (
                            <span className="rounded bg-[#edf7eb] px-1.5 py-0.5 text-[10px] font-semibold text-[#2e6b34]">
                              SHA-256 Verified
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 text-[11px] text-[#7c5d49]">{pack.desc}</p>
                        {isDownloading && (
                          <div className="mt-2 space-y-1">
                            <div className="flex justify-between text-[10px] font-medium text-[#866651]">
                              <span>{downloadingPack.status || 'Downloading...'}</span>
                              <span className="font-mono-num">{downloadingPack.pct}%</span>
                            </div>
                            <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#ead7c3]">
                              <div
                                className="h-full bg-[#c8624d] transition-all"
                                style={{ width: `${downloadingPack.pct}%` }}
                              />
                            </div>
                          </div>
                        )}
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        {installed ? (
                          <button
                            type="button"
                            onClick={async () => {
                              await removeWorldPackCache(pack.id);
                              onUpdateSettings({
                                installedPacks: worldState.settings.installedPacks.filter(
                                  (id) => id !== pack.id,
                                ),
                              });
                            }}
                            className="flex cursor-pointer items-center gap-1 rounded-lg border border-[#dfa99e] bg-[#fdf2f0] px-3 py-1.5 text-xs font-semibold text-[#a84336] hover:bg-[#fae2dd]"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            Uninstall
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={isDownloading || downloadingAll}
                            onClick={() => void handleDownloadPack(pack.id)}
                            className="flex cursor-pointer items-center gap-1 rounded-lg bg-[#c8624d] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#b55440] disabled:opacity-60"
                          >
                            <Download className="h-3.5 w-3.5" />
                            {isDownloading ? `${downloadingPack.pct}%` : 'Download'}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* GRAPHICS SETTINGS (AUTO-DETECT, ULTRA HD, DOF, EXPOSURE) */}
          {active === 'graphics_settings' && (
            <div className="space-y-4">
              {onAutoDetectGraphics && (
                <div className="rounded-xl border border-[#dfb899] bg-[#fff1e2] p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-1.5 text-xs font-bold text-[#3d291e]">
                        <Cpu className="h-4 w-4 text-[#c8624d]" />
                        Hardware Auto-Detection (Android / PC GPU)
                      </div>
                      <div className="mt-0.5 text-[11px] text-[#7c5d49]">
                        {detectBanner ||
                          (worldState.settings.graphicsAutoDetected
                            ? 'Hardware profile calibrated for your device.'
                            : 'Benchmark GPU, CPU cores & RAM to choose best FPS vs Ultra HD balance.')}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const res = onAutoDetectGraphics();
                        if (res) {
                          setDetectBanner(
                            `Applied ${res.quality.toUpperCase()} · ${res.resolution.toUpperCase()} — ${res.reason}`,
                          );
                        }
                      }}
                      className="flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#c8624d] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#b55440]"
                    >
                      <Monitor className="h-3.5 w-3.5" />
                      Auto-Detect
                    </button>
                  </div>
                </div>
              )}

              <div className="rounded-xl border border-[#ead7c3] bg-white p-4 space-y-4">
                <div>
                  <div className="mb-2 flex items-center justify-between">
                    <h3 className="text-xs font-semibold text-[#3d291e]">Graphics Preset</h3>
                    <span className="text-[11px] font-medium text-[#866651]">
                      {worldState.settings.graphicsQuality.toUpperCase()} · {worldState.settings.resolutionScale.toUpperCase()}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {GRAPHICS_PRESETS.map((preset) => {
                      const activePreset = worldState.settings.graphicsQuality === preset.id;
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() =>
                            onUpdateSettings({
                              graphicsQuality: preset.id as GraphicsQuality,
                              batterySaver: preset.id === 'low',
                              graphicsAutoDetected: false,
                            })
                          }
                          className={`cursor-pointer rounded-xl border p-2.5 text-left transition-colors ${
                            activePreset
                              ? 'border-[#b95a45] bg-[#c8624d] text-white'
                              : 'border-[#e8d5c0] bg-[#fffaf4] text-[#4d3426]'
                          }`}
                        >
                          <div className="text-xs font-bold">{preset.label}</div>
                          <div className={`mt-0.5 text-[10px] ${activePreset ? 'text-white/85' : 'text-[#866651]'}`}>
                            {preset.desc}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex items-center justify-between border-t border-[#f0e0d0] pt-3">
                  <span className="text-xs font-medium text-[#5a3d2d]">Render Resolution</span>
                  <div className="flex gap-1.5">
                    {(['1080p', '2k', '4k'] as const).map((res) => (
                      <button
                        key={res}
                        type="button"
                        onClick={() => onUpdateSettings({ resolutionScale: res })}
                        className={`cursor-pointer rounded-lg border px-3 py-1 text-xs font-semibold uppercase ${
                          worldState.settings.resolutionScale === res
                            ? 'border-[#b95a45] bg-[#c8624d] text-white'
                            : 'border-[#e8d5c0] bg-[#fffaf4] text-[#4d3426]'
                        }`}
                      >
                        {res}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="mb-1 flex justify-between text-xs text-[#5a3d2d]">
                    <span>World Brightness &amp; Exposure</span>
                    <span className="font-mono-num font-semibold">
                      {Math.round(worldState.settings.worldExposure * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min="0.60"
                    max="1.20"
                    step="0.02"
                    value={worldState.settings.worldExposure}
                    onChange={(e) => onUpdateSettings({ worldExposure: parseFloat(e.target.value) })}
                    className="cozy-range w-full"
                  />
                </div>

                <div className="space-y-2.5 border-t border-[#f0e0d0] pt-3 text-xs font-medium text-[#4d3426]">
                  <label className="flex cursor-pointer items-center justify-between">
                    <span>HDR Bloom Lighting</span>
                    <input
                      type="checkbox"
                      checked={worldState.settings.bloomEnabled ?? true}
                      onChange={(e) => onUpdateSettings({ bloomEnabled: e.target.checked })}
                      className="h-4 w-4 accent-[#c8624d]"
                    />
                  </label>
                  <label className="flex cursor-pointer items-center justify-between">
                    <span>Cinematic Movie Bokeh Depth-of-Field (Ultra Preset)</span>
                    <input
                      type="checkbox"
                      checked={worldState.settings.dofEnabled ?? false}
                      onChange={(e) => onUpdateSettings({ dofEnabled: e.target.checked })}
                      className="h-4 w-4 accent-[#c8624d]"
                    />
                  </label>
                  <label className="flex cursor-pointer items-center justify-between">
                    <span>Battery Saver (30 FPS Lock)</span>
                    <input
                      type="checkbox"
                      checked={worldState.settings.batterySaver}
                      onChange={(e) => onUpdateSettings({ batterySaver: e.target.checked })}
                      className="h-4 w-4 accent-[#c8624d]"
                    />
                  </label>
                </div>
              </div>
            </div>
          )}

          {/* SOUND SETTINGS */}
          {active === 'sound_settings' && (
            <div className="space-y-4">
              <div className="space-y-3 rounded-xl border border-[#ead7c3] bg-white p-4 text-sm">
                <div>
                  <div className="mb-1 flex justify-between text-xs font-semibold text-[#5a3d2d]">
                    <span>Master Audio Volume</span>
                    <span className="font-mono-num">
                      {Math.round(worldState.settings.masterVolume * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.05"
                    value={worldState.settings.masterVolume}
                    onChange={(e) => onUpdateSettings({ masterVolume: parseFloat(e.target.value) })}
                    className="cozy-range w-full"
                  />
                </div>
                <label className="flex cursor-pointer items-center justify-between">
                  <span>Real Dual Hindi AI Voices (Motka &amp; Motki)</span>
                  <input
                    type="checkbox"
                    checked={worldState.settings.voiceEnabled}
                    onChange={(e) => onUpdateSettings({ voiceEnabled: e.target.checked })}
                    className="h-4 w-4 accent-[#c8624d]"
                  />
                </label>
                <label className="flex cursor-pointer items-center justify-between">
                  <span>Show Conversation Subtitles</span>
                  <input
                    type="checkbox"
                    checked={worldState.settings.showSubtitles ?? true}
                    onChange={(e) => onUpdateSettings({ showSubtitles: e.target.checked })}
                    className="h-4 w-4 accent-[#c8624d]"
                  />
                </label>
                <label className="flex cursor-pointer items-center justify-between">
                  <span>Ambient Background Music Box</span>
                  <input
                    type="checkbox"
                    checked={worldState.settings.musicEnabled}
                    onChange={(e) => onUpdateSettings({ musicEnabled: e.target.checked })}
                    className="h-4 w-4 accent-[#c8624d]"
                  />
                </label>
                <label className="flex cursor-pointer items-center justify-between">
                  <span>City, Rain &amp; Nature Ambience Audio</span>
                  <input
                    type="checkbox"
                    checked={worldState.settings.soundAmbienceEnabled ?? true}
                    onChange={(e) => onUpdateSettings({ soundAmbienceEnabled: e.target.checked })}
                    className="h-4 w-4 accent-[#c8624d]"
                  />
                </label>
                <label className="flex cursor-pointer items-center justify-between">
                  <span>Car Engine, Horn &amp; UI Sound Effects</span>
                  <input
                    type="checkbox"
                    checked={worldState.settings.sfxEnabled}
                    onChange={(e) => onUpdateSettings({ sfxEnabled: e.target.checked })}
                    className="h-4 w-4 accent-[#c8624d]"
                  />
                </label>
              </div>
              {onSwitchDrawer && (
                <button
                  type="button"
                  onClick={() => onSwitchDrawer('character_settings')}
                  className="flex w-full cursor-pointer items-center justify-between rounded-xl border border-[#dfb899] bg-[#fff1e2] px-4 py-3 text-left hover:bg-[#fae4cf]"
                >
                  <div>
                    <div className="text-xs font-bold text-[#3d291e]">
                      Voice Pitch, Speed &amp; Emotion Preview Studio
                    </div>
                    <div className="text-[11px] text-[#7c5d49]">
                      मोटका (Male) और मोटकी (Female) की आवाज़ चुनें व टेस्ट करें
                    </div>
                  </div>
                  <Volume2 className="h-4 w-4 shrink-0 text-[#c8624d]" />
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
