import {
  ACTIVITY_META,
  CITY_NPCS,
  createDefaultPlayerProfile,
  DEFAULT_AI_BRAINS,
  DEFAULT_AVATAR_CONFIG,
  DEFAULT_CUSTOM_CONTROLS,
  DEFAULT_CUSTOM_VOICE_COMMANDS,
  DEFAULT_VOICE_PROFILES,
  DEFAULT_VOICE_ROUTINES,
  DEFAULT_VOICE_SETTINGS,
  DEFAULT_WORLD_STATE,
} from '../data/catalog';
import type {
  ActivityId,
  AiBrainState,
  AwayTimelineEvent,
  CharacterId,
  ConversationCategory,
  Emotion,
  PersistedWorldState,
  TimeOfDay,
  VoiceSettings,
  WeatherType,
} from '../types/world';

const STORAGE_KEY = 'motka_motki_living_world_v1';

export function generatePlayerTag(seed?: string): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  if (seed && seed.length > 0) {
    let hash = 2166136261;
    for (let i = 0; i < seed.length; i++) {
      hash ^= seed.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }
    let tag = 'MM-';
    let v = hash >>> 0;
    for (let i = 0; i < 6; i++) {
      tag += alphabet[v % alphabet.length];
      v = Math.floor(v / alphabet.length) ^ ((hash >>> (i * 4)) & 0xff);
    }
    return tag;
  }
  let out = 'MM-';
  for (let i = 0; i < 6; i++) {
    out += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return out;
}

export function evolveAiBrain(
  current: Record<CharacterId, AiBrainState> | undefined,
  speaker: CharacterId,
  emotion: Emotion,
  goalText?: string,
  thoughtText?: string,
  topic?: ConversationCategory,
): Record<CharacterId, AiBrainState> {
  const base = current ? structuredClone(current) : structuredClone(DEFAULT_AI_BRAINS);
  const prev = base[speaker] || DEFAULT_AI_BRAINS[speaker];
  const affectionDelta = emotion === 'Caring' || emotion === 'Shy' || emotion === 'Happy' ? 2 : 1;
  const energyDelta = emotion === 'Sad' ? -3 : emotion === 'Excited' ? 2 : 0;
  base[speaker] = {
    ...prev,
    mood: emotion,
    energy: Math.min(100, Math.max(20, prev.energy + energyDelta)),
    curiosity: Math.min(100, Math.max(25, prev.curiosity + (emotion === 'Curious' || emotion === 'Surprised' ? 3 : 1))),
    affection: Math.min(100, Math.max(30, prev.affection + affectionDelta)),
    social: Math.min(100, Math.max(30, prev.social + 2)),
    currentGoal: goalText ? goalText.slice(0, 120) : prev.currentGoal,
    lastThought: thoughtText ? thoughtText.slice(0, 140) : prev.lastThought,
    autonomousTopic: topic || prev.autonomousTopic,
    updatedAt: Date.now(),
  };
  return base;
}

export function resolveCurrentTimeOfDay(mode: 'auto' | TimeOfDay): TimeOfDay {
  if (mode !== 'auto') return mode;
  const hour = new Date().getHours();
  if (hour >= 6 && hour < 12) return 'morning';
  if (hour >= 12 && hour < 17) return 'afternoon';
  if (hour >= 17 && hour < 20) return 'evening';
  return 'night';
}

export function normalizeWeather(w?: WeatherType): Exclude<WeatherType, 'rain' | 'breeze'> {
  if (w === 'rain') return 'light_rain';
  if (w === 'breeze') return 'wind';
  if (!w) return 'sunny';
  return w;
}

export function loadWorldState(): PersistedWorldState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return structuredClone(DEFAULT_WORLD_STATE);
    const parsed = JSON.parse(raw) as Partial<PersistedWorldState>;
    const merged: PersistedWorldState = {
      ...structuredClone(DEFAULT_WORLD_STATE),
      ...parsed,
      motkaZone: parsed.motkaZone || parsed.activeZone || DEFAULT_WORLD_STATE.motkaZone,
      motkiZone: parsed.motkiZone || parsed.activeZone || DEFAULT_WORLD_STATE.motkiZone,
      personalityMotka: {
        ...DEFAULT_WORLD_STATE.personalityMotka,
        ...(parsed.personalityMotka || {}),
      },
      personalityMotki: {
        ...DEFAULT_WORLD_STATE.personalityMotki,
        ...(parsed.personalityMotki || {}),
      },
      evolutionMotka: {
        ...DEFAULT_WORLD_STATE.evolutionMotka,
        ...(parsed.evolutionMotka || {}),
      },
      evolutionMotki: {
        ...DEFAULT_WORLD_STATE.evolutionMotki,
        ...(parsed.evolutionMotki || {}),
      },
      npcMemoryNotes: {
        ...DEFAULT_WORLD_STATE.npcMemoryNotes,
        ...(parsed.npcMemoryNotes || {}),
      },
      homeCustom: {
        ...DEFAULT_WORLD_STATE.homeCustom,
        ...(parsed.homeCustom || {}),
      },
      missions:
        Array.isArray(parsed.missions) && parsed.missions.length > 0
          ? DEFAULT_WORLD_STATE.missions.map((def) => {
              const found = parsed.missions?.find((m) => m.id === def.id);
              return found ? { ...def, ...found } : def;
            })
          : structuredClone(DEFAULT_WORLD_STATE.missions),
      achievements:
        Array.isArray(parsed.achievements) && parsed.achievements.length > 0
          ? DEFAULT_WORLD_STATE.achievements.map((def) => {
              const found = parsed.achievements?.find((a) => a.id === def.id);
              return found ? { ...def, ...found } : def;
            })
          : structuredClone(DEFAULT_WORLD_STATE.achievements),
      surprises: Array.isArray(parsed.surprises) ? parsed.surprises.slice(0, 12) : [],
      dreams: Array.isArray(parsed.dreams) ? parsed.dreams.slice(0, 12) : [],
      memoryPrivacy: {
        ...DEFAULT_WORLD_STATE.memoryPrivacy,
        ...(parsed.memoryPrivacy || {}),
      },
      visitedZones:
        Array.isArray(parsed.visitedZones) && parsed.visitedZones.length > 0
          ? Array.from(new Set(parsed.visitedZones))
          : ['meadow'],
      photosTaken: Number.isFinite(parsed.photosTaken) ? Number(parsed.photosTaken) : 0,
      playerPoints: Number.isFinite(parsed.playerPoints) ? Number(parsed.playerPoints) : 100,
      customMotka: {
        ...DEFAULT_WORLD_STATE.customMotka,
        ...(parsed.customMotka || {}),
      },
      customMotki: {
        ...DEFAULT_WORLD_STATE.customMotki,
        ...(parsed.customMotki || {}),
      },
      customChoco: {
        ...DEFAULT_WORLD_STATE.customChoco!,
        ...(parsed.customChoco || {}),
      },
      customJaggu: {
        ...DEFAULT_WORLD_STATE.customJaggu!,
        ...(parsed.customJaggu || {}),
      },
      moodChoco: parsed.moodChoco || DEFAULT_WORLD_STATE.moodChoco,
      moodJaggu: parsed.moodJaggu || DEFAULT_WORLD_STATE.moodJaggu,
      settings: {
        ...DEFAULT_WORLD_STATE.settings,
        ...(parsed.settings || {}),
        weatherMode:
          parsed.settings?.weatherMode && parsed.settings.weatherMode !== 'auto'
            ? normalizeWeather(parsed.settings.weatherMode)
            : 'auto',
        graphicsQuality: parsed.settings?.graphicsQuality || DEFAULT_WORLD_STATE.settings.graphicsQuality,
        resolutionScale: parsed.settings?.resolutionScale || DEFAULT_WORLD_STATE.settings.resolutionScale,
        installedPacks: (() => {
          const legacyMap: Record<string, PersistedWorldState['settings']['installedPacks'][number]> = {
            city_hd: 'pack_1_city',
            luxury_villa: 'pack_2_house',
            vehicles_transit: 'pack_3_vehicles',
            nature_islands: 'pack_4_nature',
          };
          const rawList = Array.isArray(parsed.settings?.installedPacks)
            ? parsed.settings!.installedPacks
            : DEFAULT_WORLD_STATE.settings.installedPacks;
          const mapped = rawList.map((id) => legacyMap[String(id)] ?? id);
          return Array.from(new Set(mapped));
        })(),
        hudScale: Math.min(1.35, Math.max(0.75, parsed.settings?.hudScale ?? 1.0)),
        subtitleScale: Math.min(1.4, Math.max(0.8, parsed.settings?.subtitleScale ?? 1.0)),
        hudCompact: Boolean(parsed.settings?.hudCompact ?? false),
        gameScalePct: Math.min(100, Math.max(70, parsed.settings?.gameScalePct ?? 100)),
        cameraFov: Math.min(65, Math.max(32, parsed.settings?.cameraFov ?? 44)),
        characterScale: Math.min(1.35, Math.max(0.75, parsed.settings?.characterScale ?? 1.0)),
        walkSpeedScale: Math.min(1.6, Math.max(0.6, parsed.settings?.walkSpeedScale ?? 1.0)),
        crowdDensity: parsed.settings?.crowdDensity || 'medium',
        trafficDensity: parsed.settings?.trafficDensity || 'busy',
        detailLevel: parsed.settings?.detailLevel || 'ultra_rich',
        shadowDetail: parsed.settings?.shadowDetail || 'crisp',
        worldExposure: Math.min(
          1.2,
          Math.max(
            0.6,
            parsed.settings?.worldExposure === 1.08
              ? 0.88
              : (parsed.settings?.worldExposure ?? 0.88),
          ),
        ),
        bloomEnabled: parsed.settings?.bloomEnabled ?? true,
        dofEnabled: parsed.settings?.dofEnabled ?? false,
        graphicsAutoDetected: parsed.settings?.graphicsAutoDetected ?? false,
        soundAmbienceEnabled: parsed.settings?.soundAmbienceEnabled ?? true,
        heroVehicle: parsed.settings?.heroVehicle || 'sports',
        showMinimap: parsed.settings?.showMinimap ?? true,
        showTouchControls: parsed.settings?.showTouchControls ?? false,
        customControls: {
          joystick: { ...DEFAULT_CUSTOM_CONTROLS.joystick, ...(parsed.settings?.customControls?.joystick || {}) },
          run: { ...DEFAULT_CUSTOM_CONTROLS.run, ...(parsed.settings?.customControls?.run || {}) },
          jump: { ...DEFAULT_CUSTOM_CONTROLS.jump, ...(parsed.settings?.customControls?.jump || {}) },
          flip: { ...DEFAULT_CUSTOM_CONTROLS.flip, ...(parsed.settings?.customControls?.flip || {}) },
          drive: { ...DEFAULT_CUSTOM_CONTROLS.drive, ...(parsed.settings?.customControls?.drive || {}) },
          action: { ...DEFAULT_CUSTOM_CONTROLS.action, ...(parsed.settings?.customControls?.action || {}) },
        },
        voiceOs: (() => {
          const rawVoiceOs = (parsed.settings?.voiceOs || {}) as Partial<VoiceSettings> & {
            alwaysOnBossMic?: boolean;
          };
          const hadAutoMicFlag = 'alwaysOnBossMic' in rawVoiceOs;
          const { alwaysOnBossMic: _droppedAutoFlag, ...cleanVoiceOs } = rawVoiceOs;
          return {
            ...DEFAULT_VOICE_SETTINGS,
            ...cleanVoiceOs,
            listeningMode: hadAutoMicFlag
              ? 'push_to_talk'
              : cleanVoiceOs.listeningMode || DEFAULT_VOICE_SETTINGS.listeningMode,
            micSensitivity: Math.min(1, Math.max(0.1, cleanVoiceOs.micSensitivity ?? 0.45)),
            speechSpeed: Math.min(1.25, Math.max(0.75, cleanVoiceOs.speechSpeed ?? 1.0)),
            voicePitch: Math.min(1.15, Math.max(0.85, cleanVoiceOs.voicePitch ?? 1.0)),
            voiceVolume: Math.min(1.0, Math.max(0.2, cleanVoiceOs.voiceVolume ?? 0.95)),
          };
        })(),
        autoPaceSeconds:
          parsed.settings?.autoPaceSeconds === 14
            ? 4
            : Math.min(15, Math.max(2, parsed.settings?.autoPaceSeconds ?? 4)),
      },
      voiceProfiles:
        Array.isArray(parsed.voiceProfiles) && parsed.voiceProfiles.length > 0
          ? parsed.voiceProfiles.map((p) =>
              p.id === 'prof_owner' || /^(kishor|commander)$/i.test(p.name)
                ? { ...p, name: 'Boss' }
                : p.id === 'prof_sonia' || /^sonia$/i.test(p.name)
                ? { ...p, id: 'prof_guest', name: 'User', permissionLevel: 'guest' as const }
                : p,
            )
          : structuredClone(DEFAULT_VOICE_PROFILES),
      voiceRoutines:
        Array.isArray(parsed.voiceRoutines) && parsed.voiceRoutines.length > 0
          ? parsed.voiceRoutines
          : structuredClone(DEFAULT_VOICE_ROUTINES),
      customVoiceCommands:
        Array.isArray(parsed.customVoiceCommands)
          ? parsed.customVoiceCommands
          : structuredClone(DEFAULT_CUSTOM_VOICE_COMMANDS),
      playerProfile: (() => {
        const rawDisplay = parsed.playerProfile?.displayName || 'Boss';
        const migratedDisplay = /^(kishor|sonia|commander)$/i.test(rawDisplay.trim()) ? 'Boss' : rawDisplay;
        const defProf = createDefaultPlayerProfile(migratedDisplay);
        const rawTag = parsed.playerProfile?.playerTag || generatePlayerTag();
        const safeTag = rawTag === 'MM-KISHOR' ? 'MM-BOSS01' : rawTag;
        return {
          ...defProf,
          ...(parsed.playerProfile || {}),
          displayName: migratedDisplay,
          playerTag: /^MM-[A-Z0-9]{4,10}$/.test(safeTag) ? safeTag : generatePlayerTag(),
          avatar: {
            ...DEFAULT_AVATAR_CONFIG,
            ...(parsed.playerProfile?.avatar || {}),
          },
        };
      })(),
      aiBrains: {
        motka: { ...DEFAULT_AI_BRAINS.motka, ...(parsed.aiBrains?.motka || {}) },
        motki: { ...DEFAULT_AI_BRAINS.motki, ...(parsed.aiBrains?.motki || {}) },
        choco: { ...DEFAULT_AI_BRAINS.choco, ...(parsed.aiBrains?.choco || {}) },
        jaggu: { ...DEFAULT_AI_BRAINS.jaggu, ...(parsed.aiBrains?.jaggu || {}) },
      },
      awayTimeline: Array.isArray(parsed.awayTimeline) ? parsed.awayTimeline.slice(0, 20) : [],
      worldDayCount: Number.isFinite(parsed.worldDayCount) ? Math.max(1, Number(parsed.worldDayCount)) : 1,
      activeCityEvent: parsed.activeCityEvent ?? null,
    };

    // Persistent living world simulation: even after logout/close (>= 1 min), the world keeps living!
    if (merged.settings.backgroundSimEnabled && parsed.lastSavedAt) {
      const elapsedMs = Date.now() - parsed.lastSavedAt;
      const elapsedMin = Math.floor(elapsedMs / 60000);
      if (elapsedMin >= 1) {
        const pool: ActivityId[] = [
          'walk_together',
          'garden_talk',
          'eat_food',
          'shop_mall',
          'beach_chill',
          'rest',
          'cook',
          'dance',
          'watch_tv',
          'gaming',
          'swim_pool',
          'read_book',
          'drive_car',
          'photo_shoot',
          'sing',
          'cricket',
          'badminton',
          'boxing',
          'racing',
          'fishing',
          'mela_ride',
        ];
        const pick = pool[Math.floor(Math.random() * pool.length)];
        const meta = ACTIVITY_META[pick];
        const citizen = CITY_NPCS[Math.floor(Math.random() * CITY_NPCS.length)];
        merged.activeActivity = pick;
        merged.activeZone = meta.zone;
        merged.motkaZone = meta.zone;
        merged.motkiZone = meta.zone;
        merged.totalMinutesTogether += Math.min(elapsedMin, 240);
        if (elapsedMin >= 1440) {
          merged.worldDayCount = (merged.worldDayCount || 1) + Math.floor(elapsedMin / 1440);
        }
        merged.offlineSummary =
          elapsedMin >= 60
            ? `While Boss was away (~${Math.floor(elapsedMin / 60)}h), Motka & Motki enjoyed ${meta.labelEn.toLowerCase()} and met ${citizen.name}!`
            : `While Boss was away (${elapsedMin}m), Motka & Motki enjoyed ${meta.labelEn.toLowerCase()} while ${citizen.name} was active at ${citizen.homeZone.replace(/_/g, ' ')}!`;

        const timelineEntries: AwayTimelineEvent[] = [
          {
            id: `away-mm-${Date.now()}`,
            characterId: 'motka',
            title: meta.labelEn,
            summary: `Motka & Motki went to ${meta.zone.replace(/_/g, ' ')} (${meta.summary})`,
            zone: meta.zone,
            activity: pick,
            timestamp: Date.now() - 25000,
          },
          {
            id: `away-city-${Date.now()}`,
            characterId: 'choco',
            title: `City Life · ${citizen.name}`,
            summary: `Choco & Jaggu hung out near ${citizen.name} (${citizen.occupation})`,
            zone: citizen.homeZone,
            activity: 'garden_talk',
            timestamp: Date.now() - 12000,
          },
        ];
        merged.awayTimeline = [...timelineEntries, ...(merged.awayTimeline || [])].slice(0, 16);

        // Evolve AI Brain thoughts & goals while user was offline
        merged.aiBrains = {
          ...merged.aiBrains!,
          motka: {
            ...merged.aiBrains!.motka,
            currentGoal: `Just finished ${meta.labelEn} at ${meta.zone.replace(/_/g, ' ')}`,
            lastThought: `Missed ${merged.playerProfile?.displayName || 'Boss'} while away!`,
            updatedAt: Date.now(),
          },
          motki: {
            ...merged.aiBrains!.motki,
            currentGoal: `Chatting happily with Motka & ${citizen.name}`,
            lastThought: `Ready to welcome ${merged.playerProfile?.displayName || 'Boss'} back!`,
            updatedAt: Date.now(),
          },
        };

        merged.activityHistory = [
          {
            id: `bg-${Date.now()}`,
            activity: pick,
            zone: meta.zone,
            summary: `${meta.summary} (while away)`,
            participants: ['motka', 'motki'] as ('motka' | 'motki')[],
            timestamp: Date.now() - 30000,
          },
          ...merged.activityHistory,
        ].slice(0, 60);
      }
    }

    return merged;
  } catch {
    return structuredClone(DEFAULT_WORLD_STATE);
  }
}

export function saveWorldState(state: PersistedWorldState): void {
  try {
    const trimmed: PersistedWorldState = {
      ...state,
      lastSavedAt: Date.now(),
      conversationHistory: state.conversationHistory.slice(-120),
      memoriesMotka: state.memoriesMotka.slice(-40),
      memoriesMotki: state.memoriesMotki.slice(-40),
      sharedMemories: state.sharedMemories.slice(-30),
      activityHistory: state.activityHistory.slice(0, 60),
      surprises: state.surprises.slice(0, 12),
      dreams: state.dreams.slice(0, 12),
      visitedZones: Array.from(new Set(state.visitedZones)).slice(-45),
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(trimmed));
  } catch {
    // Ignore storage quota errors safely
  }
}

export function clearWorldState(): PersistedWorldState {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore
  }
  return structuredClone(DEFAULT_WORLD_STATE);
}
