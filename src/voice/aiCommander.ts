import { ACTIVITY_META, CITY_NPCS, HERO_VEHICLE_CATALOG, WORLD_LOCATIONS } from '../data/catalog';
import type {
  ActivityId,
  CameraPreset,
  CharacterId,
  CityEventKind,
  CustomVoiceCommand,
  HeroVehicleVariant,
  HomeControlAction,
  NpcProfile,
  PersistedWorldState,
  VoiceActionType,
  VoiceCommanderAction,
  VoiceCommanderResponse,
  VoiceContextMemory,
  VoiceMoveMode,
  VoiceRoutine,
  VoiceSpeakerProfile,
  ZoneId,
} from '../types/world';
import type { DeviceActionResult } from '../services/deviceBridge';
import { safeFetchJson } from '../services/apiBase';
import { findNearestZoneFromPosition, parseOfflineVoiceCommand } from './offlineVoiceEngine';

const VALID_ACTIONS = new Set<VoiceActionType>([
  'start_game',
  'pause_game',
  'resume_game',
  'switch_character',
  'move_character',
  'group_command',
  'navigate_zone',
  'find_nearest',
  'start_activity',
  'camera_control',
  'vehicle_control',
  'city_event',
  'home_control',
  'take_screenshot',
  'open_ui',
  'npc_interact',
  'run_routine',
  'update_setting',
  'plan_control',
  'device_action',
  'tv_play',
  'chat_only',
]);

const VALID_ZONES = new Set<string>(
  WORLD_LOCATIONS.map((z) => z.id).concat([
    'house_bathroom',
    'house_music',
    'garden_bench',
    'cook_corner',
    'tv_nook',
    'road',
    'hotel',
    'sky_tour',
    'outer_space',
  ]),
);
const VALID_ACTIVITIES = new Set<string>(Object.keys(ACTIVITY_META));
const VALID_VEHICLES = new Set<string>(HERO_VEHICLE_CATALOG.map((v) => v.id));
const VALID_CAMERAS = new Set<CameraPreset>([
  'first_person',
  'third_person',
  'cinematic',
  'closeup',
  'free',
  'movie',
  'wide_city',
  'follow',
  'motka',
  'motki',
  'house',
  'living_room',
  'bedroom',
  'kitchen',
  'gaming_room',
  'rooftop',
  'pool',
  'park',
  'city_center',
  'restaurant',
  'mall',
  'hospital',
  'university',
  'station',
  'airport',
  'amusement_park',
  'stadium',
  'village',
  'forest',
  'cinema',
  'beach',
  'waterfall',
  'choco',
  'jaggu',
  'boxing_ring',
  'race_track',
  'airplane_cam',
  'space_cam',
]);

/**
 * CharacterResolver:
 * Resolves spoken targets ("motka", "motki", "choco", "jaggu", "both", "choco_jaggu", "all", or group exceptions).
 */
export function resolveTargetCharacters(
  target?: string,
  exceptions?: Array<CharacterId>,
): CharacterId[] {
  const exc = new Set(exceptions || []);
  const t = (target || 'both').toLowerCase();
  const base: CharacterId[] =
    t === 'motka'
      ? ['motka']
      : t === 'motki'
      ? ['motki']
      : t === 'choco'
      ? ['choco']
      : t === 'jaggu'
      ? ['jaggu']
      : t === 'choco_jaggu'
      ? ['choco', 'jaggu']
      : t === 'all'
      ? ['motka', 'motki', 'choco', 'jaggu']
      : ['motka', 'motki'];
  return base.filter((id) => !exc.has(id));
}

/**
 * PermissionValidator:
 * Enforces speaker profile permission levels and strict allowlists on every AI-parsed command.
 * Zero dynamic code or eval is ever permitted.
 */
export function validateCommanderAction(
  action: VoiceCommanderAction,
  profile: VoiceSpeakerProfile | undefined,
): { allowed: boolean; reason?: string; sanitized?: VoiceCommanderAction } {
  if (!action || !VALID_ACTIONS.has(action.actionType)) {
    return { allowed: false, reason: 'Unsupported action type rejected.' };
  }
  const isGuest = profile?.permissionLevel === 'guest';
  if (
    isGuest &&
    (action.actionType === 'update_setting' ||
      action.actionType === 'city_event' ||
      action.actionType === 'home_control' ||
      action.uiDrawer === 'game_settings' ||
      action.uiDrawer === 'home_designer')
  ) {
    return {
      allowed: false,
      reason: 'Guest speaker profile cannot modify world, home, or event settings.',
    };
  }
  const sanitized: VoiceCommanderAction = { ...action };
  if (sanitized.zone && !VALID_ZONES.has(sanitized.zone)) delete sanitized.zone;
  if (sanitized.activity && !VALID_ACTIVITIES.has(sanitized.activity)) delete sanitized.activity;
  if (sanitized.vehicleVariant && !VALID_VEHICLES.has(sanitized.vehicleVariant)) {
    delete sanitized.vehicleVariant;
  }
  if (sanitized.cameraPreset && !VALID_CAMERAS.has(sanitized.cameraPreset)) {
    delete sanitized.cameraPreset;
  }
  return { allowed: true, sanitized };
}

export interface GameActionExecutors {
  getFocusPosition: () => { x: number; z: number };
  getDistanceToZone?: (zone: ZoneId) => number | null;
  startGame: () => void;
  setPaused: (paused: boolean) => void;
  switchCharacterMode: (target: 'motka' | 'motki' | 'choco' | 'jaggu' | 'both' | 'all') => void;
  moveCharacters: (
    target: CharacterId | 'both' | 'choco_jaggu' | 'all',
    mode: VoiceMoveMode,
    opts?: { zone?: ZoneId; exceptions?: CharacterId[] },
  ) => CharacterId[];
  visitZone: (zone: ZoneId, activity: ActivityId, cameraPreset: CameraPreset) => void;
  triggerActivity: (activity: ActivityId, zoneOverride?: ZoneId) => void;
  setCameraPreset: (preset: CameraPreset) => void;
  adjustCamera: (adjust: 'rotate_left' | 'rotate_right' | 'zoom_in' | 'zoom_out' | 'reset') => void;
  controlVehicle: (
    action: 'enter' | 'exit' | 'toggle' | 'select' | 'bring' | 'park' | 'drive_to',
    variant?: HeroVehicleVariant,
    zone?: ZoneId,
  ) => void;
  triggerCityEvent: (kind: CityEventKind) => void;
  controlHome: (action: HomeControlAction, value?: string) => void;
  controlPlan?: (op: 'cancel' | 'pause' | 'resume') => boolean;
  takeScreenshot: () => boolean;
  openDrawer: (drawer: NonNullable<VoiceCommanderAction['uiDrawer']>) => void;
  openNpcChat: (npc: NpcProfile) => void;
  runRoutine: (routine: VoiceRoutine) => void;
  updateSettingFromVoice: (key: NonNullable<VoiceCommanderAction['settingKey']>, value: string) => void;
  executeDeviceAction?: (action: NonNullable<VoiceCommanderAction['deviceAction']>) => DeviceActionResult;
  openSmartTv?: (tv: NonNullable<VoiceCommanderAction['tvAction']>) => void;
  triggerMelaRide?: (rideKind?: 'ferris' | 'dragon' | 'carousel' | 'all') => void;
  triggerAirplaneTour?: (target?: VoiceCommanderAction['flightTarget']) => void;
  triggerSpaceGalaxy?: (target?: VoiceCommanderAction['flightTarget']) => void;
}

/**
 * GameActionRouter (CharacterActionController, GroupCommandManager, NavigationController,
 * VehicleController, EnvironmentController):
 * Executes validated VoiceCommanderActions directly against live 3D engine & React systems
 * and collects concrete execution feedback.
 */
export function executeValidatedActions(
  actions: VoiceCommanderAction[],
  profile: VoiceSpeakerProfile | undefined,
  routines: VoiceRoutine[],
  exec: GameActionExecutors,
): { executedLabels: string[]; blockedReasons: string[] } {
  const executedLabels: string[] = [];
  const blockedReasons: string[] = [];

  for (const raw of actions) {
    const check = validateCommanderAction(raw, profile);
    if (!check.allowed || !check.sanitized) {
      if (check.reason) blockedReasons.push(check.reason);
      continue;
    }
    const a = check.sanitized;

    switch (a.actionType) {
      case 'start_game':
        exec.startGame();
        executedLabels.push('World started');
        break;
      case 'pause_game':
        exec.setPaused(true);
        executedLabels.push('Game paused');
        break;
      case 'resume_game':
        exec.setPaused(false);
        executedLabels.push('Game resumed');
        break;
      case 'switch_character': {
        const t =
          a.target === 'motka' ||
          a.target === 'motki' ||
          a.target === 'choco' ||
          a.target === 'jaggu' ||
          a.target === 'all'
            ? a.target
            : 'both';
        exec.switchCharacterMode(t);
        executedLabels.push(`Switched focus: ${t}`);
        break;
      }
      case 'move_character':
      case 'group_command': {
        const target =
          a.target === 'motka' ||
          a.target === 'motki' ||
          a.target === 'choco' ||
          a.target === 'jaggu' ||
          a.target === 'choco_jaggu' ||
          a.target === 'all'
            ? a.target
            : 'both';
        const mode = a.moveMode || 'come_here';
        const moved = exec.moveCharacters(target, mode, {
          zone: a.zone,
          exceptions: a.exceptions,
        });
        if (moved.length > 0) {
          executedLabels.push(`${moved.join(' & ')}: ${mode.replace('_', ' ')}`);
        }
        break;
      }
      case 'find_nearest': {
        const nearest = findNearestZoneFromPosition(
          a.nearestQuery || 'restaurant',
          exec.getFocusPosition(),
        );
        if (nearest) {
          exec.visitZone(nearest.id, nearest.defaultActivity, nearest.cameraPreset);
          executedLabels.push(`Nearest: ${nearest.labelEn}`);
        }
        break;
      }
      case 'navigate_zone': {
        const zone = a.zone || 'meadow';
        const meta = WORLD_LOCATIONS.find((l) => l.id === zone);
        const act = a.activity || meta?.defaultActivity || 'walk_together';
        const cam = meta?.cameraPreset || 'wide_city';
        exec.visitZone(zone, act, cam);
        executedLabels.push(`Navigated: ${meta?.labelEn || zone}`);
        break;
      }
      case 'start_activity': {
        if (a.activity) {
          if (a.activity === 'mela_ride' && exec.triggerMelaRide) {
            exec.triggerMelaRide(a.rideKind || 'all');
          } else if (a.activity === 'airplane_tour' && exec.triggerAirplaneTour) {
            exec.triggerAirplaneTour(a.flightTarget);
          } else if (a.activity === 'space_galaxy' && exec.triggerSpaceGalaxy) {
            exec.triggerSpaceGalaxy(a.flightTarget);
          } else {
            exec.triggerActivity(a.activity, a.zone);
          }
          executedLabels.push(`Activity: ${ACTIVITY_META[a.activity]?.labelEn || a.activity}`);
        }
        break;
      }
      case 'camera_control': {
        if (a.cameraPreset) {
          exec.setCameraPreset(a.cameraPreset);
          executedLabels.push(`Camera: ${a.cameraPreset.replace('_', ' ')}`);
        } else if (a.cameraAdjust) {
          exec.adjustCamera(a.cameraAdjust);
          executedLabels.push(`Camera ${a.cameraAdjust.replace('_', ' ')}`);
        }
        break;
      }
      case 'vehicle_control': {
        const act = a.vehicleAction || 'toggle';
        exec.controlVehicle(act, a.vehicleVariant, a.zone);
        const destLabel = a.zone
          ? ` → ${WORLD_LOCATIONS.find((l) => l.id === a.zone)?.labelEn || a.zone}`
          : '';
        executedLabels.push(
          a.vehicleVariant ? `Vehicle: ${a.vehicleVariant}${destLabel}` : `Vehicle ${act}${destLabel}`,
        );
        break;
      }
      case 'city_event': {
        const kind = a.cityEventKind || 'fair_festival';
        exec.triggerCityEvent(kind);
        executedLabels.push(`City Event: ${kind.replace('_', ' ')}`);
        break;
      }
      case 'home_control': {
        const ha = a.homeAction || 'decorate_villa';
        exec.controlHome(ha, a.homeValue);
        executedLabels.push(`Home: ${ha.replace('_', ' ')}`);
        break;
      }
      case 'plan_control': {
        if (a.planControl && exec.controlPlan) {
          const ok = exec.controlPlan(a.planControl);
          if (ok) executedLabels.push(`Plan ${a.planControl}`);
        }
        break;
      }
      case 'take_screenshot': {
        const ok = exec.takeScreenshot();
        if (ok) executedLabels.push('Screenshot saved');
        break;
      }
      case 'open_ui': {
        if (a.uiDrawer) {
          exec.openDrawer(a.uiDrawer);
          executedLabels.push(`Opened ${a.uiDrawer.replace('_', ' ')}`);
        }
        break;
      }
      case 'npc_interact': {
        const npc = CITY_NPCS.find((n) => n.id === a.npcId) || CITY_NPCS[0];
        if (npc) {
          exec.openNpcChat(npc);
          executedLabels.push(`Talking to ${npc.name}`);
        }
        break;
      }
      case 'run_routine': {
        const routine = routines.find((r) => r.id === a.routineId) || routines[0];
        if (routine) {
          exec.runRoutine(routine);
          executedLabels.push(`Routine: ${routine.name}`);
        }
        break;
      }
      case 'update_setting': {
        if (a.settingKey && a.settingValue !== undefined) {
          exec.updateSettingFromVoice(a.settingKey, a.settingValue);
          executedLabels.push(`Updated ${a.settingKey}`);
        }
        break;
      }
      case 'device_action': {
        if (a.deviceAction && exec.executeDeviceAction) {
          const res = exec.executeDeviceAction(a.deviceAction);
          if (res.executed) {
            executedLabels.push(res.message);
          } else {
            blockedReasons.push(res.message);
          }
        } else {
          blockedReasons.push('Device action handler is not connected right now.');
        }
        break;
      }
      case 'tv_play': {
        if (exec.openSmartTv) {
          exec.openSmartTv(a.tvAction || { open: true, mode: 'youtube', query: a.nearestQuery || 'Motka Motki cartoon hindi' });
          executedLabels.push(
            a.tvAction?.open === false
              ? 'Smart TV closed'
              : `Smart TV: ${a.tvAction?.query || a.tvAction?.appName || 'YouTube'}`,
          );
        } else {
          exec.openDrawer('smart_tv');
          executedLabels.push('Opened Smart TV');
        }
        break;
      }
      case 'chat_only':
      default:
        break;
    }
  }

  return { executedLabels, blockedReasons };
}

/**
 * Central AI Commander 5.0 Coordinator:
 * Routes player voice transcripts + contextual memory to Gemini online commander when online,
 * and seamlessly falls back to multi-step NaturalLanguageProcessor / OfflineVoiceEngine if offline or API fails.
 */
export async function runAiCommander(params: {
  transcript: string;
  worldState: PersistedWorldState;
  activeProfile?: VoiceSpeakerProfile;
  screen: 'title' | 'playing';
  gameMode: string;
  isPaused: boolean;
  isDriving: boolean;
  timeOfDay: string;
  weather: string;
  offlineFallbackEnabled: boolean;
  contextMemory?: VoiceContextMemory;
}): Promise<VoiceCommanderResponse> {
  const { transcript, worldState, activeProfile, contextMemory } = params;
  const routines = worldState.voiceRoutines || [];
  const customCommands: CustomVoiceCommand[] = worldState.customVoiceCommands || [];

  const nameChoco = worldState.customChoco?.name || 'चोको';
  const nameJaggu = worldState.customJaggu?.name || 'जग्गू';

  // Always check custom commands & exact routines locally first for instant execution
  for (const cmd of customCommands) {
    if (cmd.phrase && transcript.toLowerCase().includes(cmd.phrase.toLowerCase())) {
      return parseOfflineVoiceCommand(transcript, {
        routines,
        customCommands,
        nameMotka: worldState.customMotka.name,
        nameMotki: worldState.customMotki.name,
        nameChoco,
        nameJaggu,
        contextMemory,
      });
    }
  }

  if (!navigator.onLine) {
    return parseOfflineVoiceCommand(transcript, {
      routines,
      customCommands,
      nameMotka: worldState.customMotka.name,
      nameMotki: worldState.customMotki.name,
      nameChoco,
      nameJaggu,
      speakerName: activeProfile?.name || 'Boss',
      contextMemory,
    });
  }

  try {
    const result = await safeFetchJson<VoiceCommanderResponse>(
      '/api/voice/commander',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          transcript,
          speakerProfileName: activeProfile?.name || 'Boss',
          screen: params.screen,
          gameMode: params.gameMode,
          isPaused: params.isPaused,
          isDriving: params.isDriving,
          timeOfDay: params.timeOfDay,
          weather: params.weather,
          activeZone: worldState.activeZone,
          activeActivity: worldState.activeActivity,
          moodMotka: worldState.moodMotka,
          moodMotki: worldState.moodMotki,
          moodChoco: worldState.moodChoco || 'Happy',
          moodJaggu: worldState.moodJaggu || 'Playful',
          bondScore: worldState.bondScore,
          nameMotka: worldState.customMotka.name,
          nameMotki: worldState.customMotki.name,
          nameChoco,
          nameJaggu,
          recentHistory: worldState.conversationHistory.slice(-8),
          memoriesMotka: worldState.memoriesMotka.slice(-5),
          memoriesMotki: worldState.memoriesMotki.slice(-5),
          sharedMemories: worldState.sharedMemories.slice(-3),
          npcs: CITY_NPCS,
          routines,
          contextMemory,
          playerProfile: worldState.playerProfile,
          aiBrains: worldState.aiBrains,
        }),
      },
      18000,
    );

    if (result.ok && result.data) {
      return result.data;
    }

    return parseOfflineVoiceCommand(transcript, {
      routines,
      customCommands,
      nameMotka: worldState.customMotka.name,
      nameMotki: worldState.customMotki.name,
      nameChoco,
      nameJaggu,
      speakerName: activeProfile?.name || 'Boss',
      contextMemory,
    });
  } catch {
    return parseOfflineVoiceCommand(transcript, {
      routines,
      customCommands,
      nameMotka: worldState.customMotka.name,
      nameMotki: worldState.customMotki.name,
      nameChoco,
      nameJaggu,
      speakerName: activeProfile?.name || 'Boss',
      contextMemory,
    });
  }
}

