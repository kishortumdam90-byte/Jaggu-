import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import type {
  ActivityId,
  AvatarCustomization,
  CameraPreset,
  CharacterCustomization,
  CharacterId,
  CityEventKind,
  CrowdDensity,
  DetailLevel,
  Emotion,
  FlightControlState,
  FlightTargetId,
  FlightTelemetry,
  GraphicsQuality,
  HeroVehicleVariant,
  HomeCustomConfig,
  HudTelemetry,
  MultiplayerMember,
  MultiplayerRole,
  ShadowDetail,
  TimeOfDay,
  TrafficDensity,
  VoiceMoveMode,
  WeatherType,
  WorldPackId,
  ZoneId,
} from '../types/world';
import { DEFAULT_AVATAR_CONFIG } from '../data/catalog';
import { createCharacterRig, type CharacterRig } from './characters';
import { createPlayerAvatarRig, type PlayerAvatarRig } from './playerAvatar';
import {
  createProceduralTextures,
  upgradeProceduralTexturesToHd,
  type ProceduralTextures,
} from './textures';
import { buildRoadVehicle } from './worldVehicles';
import type { SeatPose } from './worldSpaceAndFlight';
import {
  buildLivingWorld,
  groundHeightAt,
  surfaceHeightAt,
  ZONE_POSITIONS,
  type WorldHandles,
} from './worldBuilder';
import { resolveWorldCollision } from './worldGTAProps';

export interface EngineCallbacks {
  onPickCharacter?: (id: CharacterId) => void;
  onPickZone?: (zone: ZoneId) => void;
  onPickNpc?: (npcId: string) => void;
  onPickPlayerAvatar?: (clientId: string) => void;
  onThunder?: () => void;
  onJump?: () => void;
  onHorn?: () => void;
  onPickup?: (pts: number) => void;
  onStunt?: (pts: number) => void;
  onDriveState?: (driving: boolean) => void;
  onOpenSmartTv?: () => void;
}

interface FloatingParticle {
  sprite: THREE.Sprite;
  active: boolean;
  age: number;
  life: number;
  vel: THREE.Vector3;
}

const STATIC_ZONE_CAMERAS: Partial<
  Record<CameraPreset, { pos: THREE.Vector3; target: THREE.Vector3 }>
> = {
  valley: { pos: new THREE.Vector3(0.4, 7.2, 16.5), target: new THREE.Vector3(0, 1.35, 0.8) },
  wide_city: { pos: new THREE.Vector3(-4.0, 29.0, 52.0), target: new THREE.Vector3(4.0, 2.0, -4.0) },
  closeup: { pos: new THREE.Vector3(0.2, 2.25, 5.4), target: new THREE.Vector3(0, 1.3, 1.4) },
  pond: { pos: new THREE.Vector3(6.8, 3.8, 1.8), target: new THREE.Vector3(12.2, 0.8, -3.2) },
  tea: { pos: new THREE.Vector3(-4.0, 2.9, 7.6), target: new THREE.Vector3(-4.2, 0.95, 2.2) },
  house: { pos: new THREE.Vector3(-12.5, 5.2, 1.5), target: new THREE.Vector3(-18.0, 2.8, -12.5) },
  living_room: { pos: new THREE.Vector3(-20.4, 2.1, -6.8), target: new THREE.Vector3(-20.4, 1.5, -13.0) },
  kitchen: { pos: new THREE.Vector3(-14.8, 2.1, -7.2), target: new THREE.Vector3(-14.8, 1.5, -14.2) },
  bedroom: { pos: new THREE.Vector3(-20.8, 5.4, -7.6), target: new THREE.Vector3(-20.8, 4.7, -14.8) },
  gaming_room: { pos: new THREE.Vector3(-15.0, 5.4, -7.8), target: new THREE.Vector3(-15.0, 4.7, -15.4) },
  pool: { pos: new THREE.Vector3(-20.5, 4.0, 1.5), target: new THREE.Vector3(-24.5, 0.5, -7.0) },
  park: { pos: new THREE.Vector3(-2.2, 4.4, -5.8), target: new THREE.Vector3(-2.0, 1.2, -13.5) },
  city_center: { pos: new THREE.Vector3(8.5, 11.0, -10.5), target: new THREE.Vector3(20.0, 7.0, -27.0) },
  restaurant: { pos: new THREE.Vector3(6.5, 3.6, -10.5), target: new THREE.Vector3(12.4, 1.5, -13.8) },
  mall: { pos: new THREE.Vector3(8.5, 4.2, 6.2), target: new THREE.Vector3(15.2, 1.8, 10.8) },
  hospital: { pos: new THREE.Vector3(-5.5, 6.8, -19.5), target: new THREE.Vector3(-5.5, 3.0, -32.0) },
  university: { pos: new THREE.Vector3(25.0, 7.2, -21.0), target: new THREE.Vector3(31.0, 3.2, -33.5) },
  station: { pos: new THREE.Vector3(-12.0, 5.2, 14.5), target: new THREE.Vector3(-12.0, 1.6, 26.5) },
  airport: { pos: new THREE.Vector3(20.0, 8.5, 22.0), target: new THREE.Vector3(35.0, 2.0, 34.0) },
  village: { pos: new THREE.Vector3(-20.5, 5.2, 11.5), target: new THREE.Vector3(-28.5, 1.5, 17.5) },
  cinema: { pos: new THREE.Vector3(1.8, 3.2, 3.2), target: new THREE.Vector3(1.8, 1.45, 9.2) },
  beach: { pos: new THREE.Vector3(11.4, 3.6, 8.8), target: new THREE.Vector3(16.6, 0.9, 3.6) },
  waterfall: { pos: new THREE.Vector3(21.5, 5.6, -6.5), target: new THREE.Vector3(33.5, 3.8, -11.5) },
  rooftop: { pos: new THREE.Vector3(-12.5, 11.2, -5.0), target: new THREE.Vector3(-19.5, 7.6, -13.6) },
  amusement_park: { pos: new THREE.Vector3(-18.5, 9.2, -16.5), target: new THREE.Vector3(-28.0, 4.2, -28.0) },
  stadium: { pos: new THREE.Vector3(-22.5, 10.5, 22.5), target: new THREE.Vector3(-34.0, 2.0, 34.0) },
  forest: { pos: new THREE.Vector3(-21.5, 4.5, 5.5), target: new THREE.Vector3(-31.5, 2.0, -2.0) },
  boxing_ring: { pos: new THREE.Vector3(-5.2, 4.4, 18.2), target: new THREE.Vector3(-10.5, 1.35, 12.5) },
  race_track: { pos: new THREE.Vector3(21.5, 7.6, 25.5), target: new THREE.Vector3(29.5, 1.2, 14.5) },
};

const _vA = new THREE.Vector3();
const _vB = new THREE.Vector3();
const _forward = new THREE.Vector3();
const _right = new THREE.Vector3();
const _colorTmp = new THREE.Color();
const _stratTopColor = new THREE.Color(0x050b1f);
const _stratHorColor = new THREE.Color(0x2867ad);
const _stratBotColor = new THREE.Color(0x081a38);

export class LivingWorldEngine {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private textures: ProceduralTextures;
  private world: WorldHandles;
  private motka: CharacterRig;
  private motki: CharacterRig;
  private choco: CharacterRig;
  private jaggu: CharacterRig;
  private hemiLight: THREE.HemisphereLight;
  private keyLight: THREE.DirectionalLight;
  private rimLight: THREE.DirectionalLight;
  private isSoftwareGl: boolean;
  private frameId = 0;
  private disposed = false;
  private lastTime = performance.now();
  private elapsed = 0;
  private callbacks: EngineCallbacks;

  private timeOfDay: TimeOfDay = 'afternoon';
  private weather: WeatherType = 'sunny';
  private isTitleMode = true;
  private activeCameraMode: CameraPreset = 'movie';
  private cameraGoalPos: THREE.Vector3 | null = null;
  private cameraGoalTarget: THREE.Vector3 | null = null;
  private followCharacter: CharacterId | null = null;
  private activeZone: ZoneId = 'meadow';
  private activeActivity: ActivityId = 'walk_together';
  private batterySaver = false;
  private graphicsQuality: GraphicsQuality = 'high';
  private resolutionScale: '1080p' | '2k' | '4k' = '1080p';
  private walkSpeedScale = 1.0;
  private worldExposure = 0.88;
  private shadowDetail: ShadowDetail = 'crisp';
  private bloomEnabled = true;
  private dofEnabled = false;
  private installedPacksSet = new Set<WorldPackId>([
    'pack_1_city',
    'pack_2_house',
    'pack_3_vehicles',
    'pack_4_nature',
    'pack_5_animations',
    'pack_6_sfx',
    'pack_7_textures',
    'pack_8_locations',
    'pack_9_cinematic',
    'pack_10_objects',
  ]);
  private currentHeroVariant: HeroVehicleVariant = 'sports';
  private baseFov = 44;
  private composer: EffectComposer | null = null;
  private bloomPass: UnrealBloomPass | null = null;
  private bokehPass: BokehPass | null = null;
  private lightningFlash = 0;
  private nextLightningAt = 6;
  private pressedKeys = new Set<string>();

  // Playable GTA 5 / PUBG Explore & Drive physics state
  private exploreActive = false;
  private isDriving = false;
  private carSpeed = 0;
  private carHeading = 0.25;
  private carSteer = 0;
  private carY = 0;
  private carVelY = 0;
  private carAirborne = false;
  private nitroFuel = 100;
  private isBoosting = false;
  private touchBoost = false;
  private scorePts = 0;
  private playerJumpY = 0;
  private playerVelY = 0;
  private stamina = 100;
  private touchMoveX = 0;
  private touchMoveY = 0;
  private touchSprint = false;
  private smokeEmitAcc = 0;
  private flareEmitAcc = 0;
  private keySunOffset = new THREE.Vector3(22, 34, 18);

  // Voice Universe 5.0: Pause state & independent character follow/group control
  private worldPaused = false;
  private followModeByChar: Record<CharacterId, 'none' | 'player' | 'companion'> = {
    motka: 'none',
    motki: 'none',
    choco: 'none',
    jaggu: 'none',
  };
  private charJumpState: Record<CharacterId, { y: number; vy: number }> = {
    motka: { y: 0, vy: 0 },
    motki: { y: 0, vy: 0 },
    choco: { y: 0, vy: 0 },
    jaggu: { y: 0, vy: 0 },
  };
  private charWaveUntil: Record<CharacterId, number> = {
    motka: 0,
    motki: 0,
    choco: 0,
    jaggu: 0,
  };
  private proposeUntil = 0;
  private autoDriveTarget: THREE.Vector3 | null = null;
  private autoDriveDestZone: ZoneId | null = null;
  private autoDriveOnArrive: ((zone: ZoneId) => void) | null = null;
  private activeMelaRide: 'ferris' | 'dragon' | 'carousel' | 'all' = 'all';
  private melaSeatTmp = new THREE.Vector3();
  private flightSeatsTmp: [SeatPose, SeatPose, SeatPose, SeatPose] = [
    { x: 0, y: 22, z: 0, yaw: 0 },
    { x: 0, y: 22, z: 0, yaw: 0 },
    { x: 0, y: 22, z: 0, yaw: 0 },
    { x: 0, y: 22, z: 0, yaw: 0 },
  ];
  private flightCamPosTmp = new THREE.Vector3();
  private flightCamTargetTmp = new THREE.Vector3();
  private flightControl: FlightControlState = {
    manualMode: false,
    steer: 0,
    pitch: 0,
    throttle: 0.72,
    boost: false,
    targetBody: 'city',
  };
  private flightTelemetry: FlightTelemetry = {
    mode: 'airplane',
    altitudeM: 2800,
    speedKmh: 520,
    headingDeg: 0,
    targetBody: 'city',
    manualMode: false,
    boost: false,
  };
  private hdTexturesAbort: AbortController | null = null;

  private localAvatar: PlayerAvatarRig;
  private localAvatarVisible = true;
  private remoteAvatars = new Map<string, PlayerAvatarRig>();
  private speakingPeers = new Set<string>();
  private localVoiceSpeaking = false;

  private lipSyncGetter: () => {
    speaker: CharacterId | null;
    level: number;
    openness?: number;
    width?: number;
  } = () => ({
    speaker: null,
    level: 0,
    openness: 0,
    width: 1,
  });

  private particles: FloatingParticle[] = [];
  private smokeParticles: Array<FloatingParticle & { startScale: number; endScale: number; maxAlpha: number }> = [];
  private raycaster = new THREE.Raycaster();
  private pointer = new THREE.Vector2();
  private pointerDownPos = { x: 0, y: 0 };

  private resizeObserver: ResizeObserver | null = null;
  private orientationTimer: number | null = null;
  private onResizeBound: () => void;
  private onOrientationChangeBound: () => void;
  private onPointerDownBound: (e: PointerEvent) => void;
  private onPointerUpBound: (e: PointerEvent) => void;
  private onContextLostBound: (e: Event) => void;
  private onKeyDownBound: (e: KeyboardEvent) => void;
  private onKeyUpBound: (e: KeyboardEvent) => void;

  constructor(container: HTMLElement, callbacks: EngineCallbacks = {}) {
    this.container = container;
    this.callbacks = callbacks;

    this.isSoftwareGl = (() => {
      try {
        const probe = document.createElement('canvas').getContext('webgl2');
        if (!probe) return true;
        const ext = probe.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
        const gpu = String(probe.getParameter(param));
        probe.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0xcfe7ff);
    this.scene.fog = new THREE.FogExp2(0xffe7c7, 0.0075);

    const w = Math.max(container.clientWidth, 320);
    const h = Math.max(container.clientHeight, 240);
    const initAspect = w / h;
    const initFov = initAspect < 0.85 ? this.baseFov + 6 : this.baseFov;
    this.camera = new THREE.PerspectiveCamera(initFov, initAspect, 0.25, 1450);
    this.camera.position.set(0.8, 3.6, 8.6);

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.88;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setSize(w, h);
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    container.appendChild(this.renderer.domElement);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environmentIntensity = 0.38;
    pmrem.dispose();

    this.hemiLight = new THREE.HemisphereLight(0xd9edff, 0x677a48, 0.46);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight(0xffeed6, 1.18);
    this.keyLight.position.set(22, 34, 18);
    this.keyLight.castShadow = !this.isSoftwareGl;
    this.keyLight.shadow.mapSize.width = 2048;
    this.keyLight.shadow.mapSize.height = 2048;
    this.keyLight.shadow.camera.near = 2;
    this.keyLight.shadow.camera.far = 145;
    const d = 30;
    this.keyLight.shadow.camera.left = -d;
    this.keyLight.shadow.camera.right = d;
    this.keyLight.shadow.camera.top = d;
    this.keyLight.shadow.camera.bottom = -d;
    this.keyLight.shadow.bias = -0.0005;
    this.keyLight.shadow.normalBias = 0.025;
    this.scene.add(this.keyLight);
    this.scene.add(this.keyLight.target);

    this.rimLight = new THREE.DirectionalLight(0xffdfb0, 0.22);
    this.rimLight.position.set(-18, 16, -20);
    this.scene.add(this.rimLight);

    if (!this.isSoftwareGl) {
      const isTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
      const maxDpr = isTouch ? 1.6 : 2;
      const composer = new EffectComposer(this.renderer);
      composer.setPixelRatio(Math.min(window.devicePixelRatio, maxDpr));
      composer.setSize(w, h);
      composer.addPass(new RenderPass(this.scene, this.camera));
      // Raised threshold (1.28) + subtle strength prevents daytime white glare on sunlit roofs/stucco
      const bloomPass = new UnrealBloomPass(new THREE.Vector2(w, h), 0.035, 0.22, 1.28);
      composer.addPass(bloomPass);
      const bokehPass = new BokehPass(this.scene, this.camera, {
        focus: 6.8,
        aperture: 0.00018,
        maxblur: 0.004,
      });
      bokehPass.enabled = false;
      composer.addPass(bokehPass);
      composer.addPass(new OutputPass());
      this.composer = composer;
      this.bloomPass = bloomPass;
      this.bokehPass = bokehPass;
    }

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = !this.isSoftwareGl;
    this.controls.dampingFactor = 0.06;
    this.controls.minDistance = 1.6;
    this.controls.maxDistance = 95;
    this.controls.minPolarAngle = 0.16;
    this.controls.maxPolarAngle = Math.PI * 0.485;
    this.controls.target.set(0, 1.35, 1.2);
    this.controls.addEventListener('start', () => {
      if (this.exploreActive) return; // Allow smooth right/touch orbit while exploring!
      this.cameraGoalPos = null;
      this.cameraGoalTarget = null;
      this.followCharacter = null;
      if (this.activeCameraMode === 'movie' || this.activeCameraMode === 'first_person' || this.activeCameraMode === 'third_person' || this.activeCameraMode === 'cinematic') {
        this.activeCameraMode = 'free';
      }
    });

    this.textures = createProceduralTextures(this.renderer.capabilities.getMaxAnisotropy());
    this.world = buildLivingWorld(this.scene, this.textures);
    if (!this.isSoftwareGl) {
      this.hdTexturesAbort = new AbortController();
      void upgradeProceduralTexturesToHd(this.textures, this.hdTexturesAbort.signal);
    }

    this.motka = createCharacterRig('motka', this.textures.furBump, this.textures.contactShadow, -1.05, 1.4);
    this.motki = createCharacterRig('motki', this.textures.furBump, this.textures.contactShadow, 1.05, 1.4);
    this.choco = createCharacterRig('choco', this.textures.furBump, this.textures.contactShadow, -2.55, 2.35);
    this.jaggu = createCharacterRig('jaggu', this.textures.furBump, this.textures.contactShadow, 2.55, 2.35);
    this.choco.root.scale.setScalar(0.9);
    this.jaggu.root.scale.setScalar(0.9);
    this.localAvatar = createPlayerAvatarRig(
      'local',
      DEFAULT_AVATAR_CONFIG,
      'Boss',
      this.textures.contactShadow,
      'MM-BOSS01',
      -0.35,
      3.1,
    );
    this.scene.add(this.motka.root, this.motki.root, this.choco.root, this.jaggu.root, this.localAvatar.root);

    const heartTex = this.createHeartTexture();
    for (let i = 0; i < 16; i++) {
      const mat = new THREE.SpriteMaterial({
        map: heartTex,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      });
      const sprite = new THREE.Sprite(mat);
      sprite.visible = false;
      this.scene.add(sprite);
      this.particles.push({
        sprite,
        active: false,
        age: 0,
        life: 2.0,
        vel: new THREE.Vector3(),
      });
    }

    for (let i = 0; i < 28; i++) {
      const mat = new THREE.SpriteMaterial({
        map: this.textures.flareSmokeTex,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      });
      const sprite = new THREE.Sprite(mat);
      sprite.visible = false;
      this.scene.add(sprite);
      this.smokeParticles.push({
        sprite,
        active: false,
        age: 0,
        life: 1.0,
        vel: new THREE.Vector3(),
        startScale: 0.4,
        endScale: 1.4,
        maxAlpha: 0.45,
      });
    }

    this.raycaster.layers.set(1);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.onResizeBound = () => this.handleResize();
    this.onOrientationChangeBound = () => {
      if (this.orientationTimer !== null) window.clearTimeout(this.orientationTimer);
      this.orientationTimer = window.setTimeout(() => this.handleResize(), 120);
    };
    this.onPointerDownBound = (e) => {
      this.pointerDownPos.x = e.clientX;
      this.pointerDownPos.y = e.clientY;
    };
    this.onPointerUpBound = (e) => this.handlePointerUp(e);
    this.onContextLostBound = (e) => {
      e.preventDefault();
    };
    this.onKeyDownBound = (e) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      const k = e.key.toLowerCase();
      this.pressedKeys.add(k);
      if (this.exploreActive && !this.isTitleMode) {
        if (k === ' ') {
          e.preventDefault();
          this.triggerJump();
        } else if (k === 'f') {
          this.toggleDriveCar();
        } else if (k === 'e' && this.isDriving) {
          this.callbacks.onHorn?.();
        }
      }
    };
    this.onKeyUpBound = (e) => {
      this.pressedKeys.delete(e.key.toLowerCase());
    };

    window.addEventListener('resize', this.onResizeBound);
    window.addEventListener('orientationchange', this.onOrientationChangeBound);
    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => this.handleResize());
      this.resizeObserver.observe(container);
    }
    window.addEventListener('keydown', this.onKeyDownBound);
    window.addEventListener('keyup', this.onKeyUpBound);
    this.renderer.domElement.addEventListener('pointerdown', this.onPointerDownBound);
    this.renderer.domElement.addEventListener('pointerup', this.onPointerUpBound);
    this.renderer.domElement.addEventListener('webglcontextlost', this.onContextLostBound);

    this.lastTime = performance.now();
    this.tick();
  }

  private createHeartTexture(): THREE.CanvasTexture {
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 64;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#ff6b8b';
    ctx.beginPath();
    ctx.moveTo(32, 54);
    ctx.bezierCurveTo(6, 36, 6, 14, 22, 14);
    ctx.bezierCurveTo(28, 14, 32, 20, 32, 23);
    ctx.bezierCurveTo(32, 20, 36, 14, 42, 14);
    ctx.bezierCurveTo(58, 14, 58, 36, 32, 54);
    ctx.fill();
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  public setLipSyncGetter(
    fn: () => { speaker: CharacterId | null; level: number; openness?: number; width?: number },
  ) {
    this.lipSyncGetter = fn;
  }

  public setTitleMode(onTitle: boolean) {
    this.isTitleMode = onTitle;
    if (!onTitle) {
      this.setCameraPreset('closeup');
    }
  }

  public setMovieMode(enabled: boolean) {
    if (enabled) {
      this.activeCameraMode = 'movie';
      this.followCharacter = null;
      this.cameraGoalPos = null;
      this.cameraGoalTarget = null;
    } else if (this.activeCameraMode === 'movie') {
      this.activeCameraMode = 'follow';
    }
  }

  public setGraphicsSettings(
    quality: GraphicsQuality,
    resScale: '1080p' | '2k' | '4k',
    batterySaver: boolean,
  ) {
    this.graphicsQuality = quality;
    this.resolutionScale = resScale;
    this.batterySaver = batterySaver;

    if (this.isSoftwareGl) return;

    const isTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
    const dpr = window.devicePixelRatio || 1;
    let ratio = 1;
    if (batterySaver || quality === 'low') {
      ratio = 1;
    } else if (quality === 'medium') {
      ratio = Math.min(dpr, 1.3);
    } else if (quality === 'high') {
      ratio = Math.min(dpr, isTouch ? 1.55 : 1.9);
    } else {
      const cap = isTouch ? 1.7 : resScale === '4k' ? 2.4 : resScale === '2k' ? 2.1 : 1.95;
      ratio = Math.min(dpr, cap);
    }
    this.renderer.setPixelRatio(ratio);
    this.composer?.setPixelRatio(ratio);

    const shadowsOn = quality !== 'low' && !batterySaver && this.shadowDetail !== 'off';
    this.renderer.shadowMap.enabled = shadowsOn;
    this.keyLight.castShadow = shadowsOn;
    this.renderer.toneMappingExposure = this.worldExposure;
    this.scene.environmentIntensity = quality === 'ultra' ? 0.46 : quality === 'low' ? 0.30 : 0.38;
  }

  public static detectDeviceGraphicsQuality(): {
    quality: GraphicsQuality;
    resolution: '1080p' | '2k' | '4k';
    reason: string;
  } {
    try {
      const cores = navigator.hardwareConcurrency || 4;
      const mem = (navigator as unknown as { deviceMemory?: number }).deviceMemory ?? 4;
      const dpr = window.devicePixelRatio || 1;
      const probe = document.createElement('canvas').getContext('webgl2');
      let gpu = '';
      if (probe) {
        const ext = probe.getExtension('WEBGL_debug_renderer_info');
        gpu = String(probe.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER) || '');
        probe.getExtension('WEBGL_lose_context')?.loseContext();
      }
      if (/SwiftShader|llvmpipe|softpipe|Software/i.test(gpu) || mem <= 2 || cores <= 2) {
        return { quality: 'low', resolution: '1080p', reason: 'Low-RAM / Battery-friendly mobile profile' };
      }
      if (/Adreno \(TM\) [78]|Apple GPU|RTX|Radeon RX|M[1-4]/i.test(gpu) && mem >= 6 && cores >= 6) {
        return {
          quality: 'ultra',
          resolution: dpr >= 2.2 ? '2k' : '1080p',
          reason: `Flagship GPU (${gpu.slice(0, 26)}) · Ultra HD ready`,
        };
      }
      if (mem >= 4 && cores >= 4) {
        return { quality: 'high', resolution: '1080p', reason: `${cores} cores · High HD 60 FPS profile` };
      }
      return { quality: 'medium', resolution: '1080p', reason: 'Balanced Android / Mobile profile' };
    } catch {
      return { quality: 'high', resolution: '1080p', reason: 'Balanced HD default' };
    }
  }

  public applyPackVisibility(installedPacks: WorldPackId[]) {
    this.installedPacksSet = new Set(installedPacks);
    const has = (id: WorldPackId) => this.installedPacksSet.has(id);
    this.world.interiors.flyoverGroup.visible = has('pack_1_city');
    this.world.houseHdExtras.visible = has('pack_2_house');
    this.world.interiors.forestGroup.visible = has('pack_4_nature');
    this.world.interiors.extraLocationsGroup.visible = has('pack_8_locations');
    this.world.gtaProps.chopperGroup.visible = has('pack_9_cinematic');
    this.world.fireflies.visible = has('pack_9_cinematic');
    this.world.gtaProps.objectsGroup.visible = has('pack_10_objects');
  }

  public setHeroVehicleVariant(variant: HeroVehicleVariant) {
    if (this.currentHeroVariant === variant) return;
    this.currentHeroVariant = variant;
    const colorMap: Record<HeroVehicleVariant, number> = {
      sports: 0xf4b942,
      luxury: 0x1e293b,
      suv: 0x2563eb,
      ev: 0x06b6d4,
      sedan: 0x8b5cf6,
      police: 0x1e293b,
      ambulance: 0xf8fafc,
      tractor: 0xdc2626,
      moto: 0xec4899,
      scooter: 0x14b8a6,
      bicycle: 0xf59e0b,
    };
    const prevPos = this.world.heroCar.group.position.clone();
    const prevRotY = this.world.heroCar.group.rotation.y;
    this.world.heroCarSlot.remove(this.world.heroCar.group);
    const nextCar = buildRoadVehicle(variant, colorMap[variant] ?? 0xf4b942);
    nextCar.group.position.copy(prevPos);
    nextCar.group.rotation.y = prevRotY;
    this.world.heroCarSlot.add(nextCar.group);
    this.world.heroCar = nextCar;
  }

  public setCustomizationDetails(opts: {
    cameraFov: number;
    characterScale: number;
    walkSpeedScale: number;
    crowdDensity: CrowdDensity;
    trafficDensity: TrafficDensity;
    detailLevel: DetailLevel;
    shadowDetail: ShadowDetail;
    worldExposure: number;
    bloomEnabled?: boolean;
    dofEnabled?: boolean;
  }) {
    this.baseFov = opts.cameraFov;
    const effectiveFov = this.camera.aspect < 0.85 ? opts.cameraFov + 6 : opts.cameraFov;
    if (!this.isDriving && Math.abs(this.camera.fov - effectiveFov) > 0.1) {
      this.camera.fov = effectiveFov;
      this.camera.updateProjectionMatrix();
    }
    if (opts.bloomEnabled !== undefined) {
      this.bloomEnabled = opts.bloomEnabled;
    }
    if (opts.dofEnabled !== undefined) {
      this.dofEnabled = opts.dofEnabled;
    }

    this.motka.root.scale.setScalar(opts.characterScale);
    this.motki.root.scale.setScalar(opts.characterScale);
    this.choco.root.scale.setScalar(opts.characterScale * 0.9);
    this.jaggu.root.scale.setScalar(opts.characterScale * 0.9);
    this.walkSpeedScale = opts.walkSpeedScale;
    this.worldExposure = opts.worldExposure;
    this.shadowDetail = opts.shadowDetail;

    const crowdCount =
      opts.crowdDensity === 'none'
        ? 0
        : opts.crowdDensity === 'low'
        ? 8
        : opts.crowdDensity === 'high'
        ? 24
        : 16;
    this.world.citizens.setVisibleCount(crowdCount);

    const hasPack3 = this.installedPacksSet.has('pack_3_vehicles');
    for (let i = 0; i < this.world.vehicles.length; i++) {
      const v = this.world.vehicles[i];
      if (opts.trafficDensity === 'off') {
        v.group.visible = false;
      } else if (opts.trafficDensity === 'light') {
        v.group.visible = i < 3 || v.kind === 'train';
      } else {
        v.group.visible = hasPack3 || i < 5 || v.kind === 'train';
      }
    }

    const showFullProps = opts.detailLevel !== 'minimal';
    const showMicroGrass = opts.detailLevel === 'ultra_rich' && this.installedPacksSet.has('pack_7_textures');
    this.world.realism.detailGroup.visible = showFullProps;
    this.world.realism.grassTufts.visible = showMicroGrass;
    this.world.gtaProps.group.visible = showFullProps;
    this.world.flowersGroup.visible = showFullProps;
    for (const bird of this.world.birds) {
      bird.group.visible = showFullProps && this.installedPacksSet.has('pack_4_nature');
    }

    this.renderer.toneMappingExposure = opts.worldExposure;
    if (!this.isSoftwareGl) {
      const shadowsOn =
        opts.shadowDetail !== 'off' && this.graphicsQuality !== 'low' && !this.batterySaver;
      this.renderer.shadowMap.enabled = shadowsOn;
      this.keyLight.castShadow = shadowsOn;
      this.renderer.shadowMap.type =
        opts.shadowDetail === 'crisp' ? THREE.PCFSoftShadowMap : THREE.BasicShadowMap;
    }
  }

  private isInsideVilla(x: number, z: number): boolean {
    return x >= -23.7 && x <= -12.3 && z >= -18.2 && z <= -9.8;
  }

  private getRig(id: CharacterId): CharacterRig {
    if (id === 'motki') return this.motki;
    if (id === 'choco') return this.choco;
    if (id === 'jaggu') return this.jaggu;
    return this.motka;
  }

  private resolveTargetIds(target: CharacterId | 'both' | 'choco_jaggu' | 'all'): CharacterId[] {
    if (target === 'motka') return ['motka'];
    if (target === 'motki') return ['motki'];
    if (target === 'choco') return ['choco'];
    if (target === 'jaggu') return ['jaggu'];
    if (target === 'choco_jaggu') return ['choco', 'jaggu'];
    if (target === 'both') return ['motka', 'motki'];
    return ['motka', 'motki', 'choco', 'jaggu'];
  }

  public setExploreMode(enabled: boolean) {
    this.exploreActive = enabled;
    this.playerJumpY = 0;
    this.playerVelY = 0;
    for (const rig of [this.motka, this.motki, this.choco, this.jaggu]) {
      rig.isExternallyMoving = false;
      rig.jumpY = 0;
      rig.desiredFloorY = 0;
      rig.targetYOffset = 0;
      rig.yOffset = 0;
    }
    if (!enabled) {
      if (this.isDriving) {
        this.isDriving = false;
        this.carSpeed = 0;
        this.motka.root.visible = true;
        this.motki.root.visible = true;
        this.choco.root.visible = true;
        this.jaggu.root.visible = true;
        this.callbacks.onDriveState?.(false);
      }
      this.camera.fov = this.baseFov;
      this.camera.updateProjectionMatrix();
      return;
    }
    if (this.isInsideVilla(this.motka.position.x, this.motka.position.z)) {
      this.motka.position.set(-18.8, 0, -8.5);
      this.motka.targetPos.set(-18.8, 0, -8.5);
      this.motki.position.set(-17.2, 0, -8.5);
      this.motki.targetPos.set(-17.2, 0, -8.5);
    }
    this.followCharacter = null;
    this.cameraGoalPos = null;
    this.cameraGoalTarget = null;
    const gy = surfaceHeightAt(this.motka.position.x, this.motka.position.z);
    this.controls.target.set(this.motka.position.x, gy + 1.35, this.motka.position.z);
    const yaw = this.motka.facingYaw;
    this.camera.position.set(
      this.motka.position.x - Math.sin(yaw) * 5.2,
      gy + 2.65,
      this.motka.position.z - Math.cos(yaw) * 5.2,
    );
  }

  public setTouchControlsInput(moveX: number, moveY: number, sprint: boolean, boost = false) {
    this.touchMoveX = moveX;
    this.touchMoveY = moveY;
    this.touchSprint = sprint;
    this.touchBoost = boost;
  }

  public triggerNitro(active: boolean) {
    this.touchBoost = active;
  }

  public capturePhotoSnapshot(): string | null {
    if (this.disposed) return null;
    try {
      const useComposer =
        Boolean(this.composer) &&
        this.bloomEnabled &&
        !this.isSoftwareGl &&
        !this.batterySaver &&
        (this.graphicsQuality === 'high' || this.graphicsQuality === 'ultra');
      if (useComposer && this.composer) {
        this.composer.render();
      } else {
        this.renderer.render(this.scene, this.camera);
      }
      return this.renderer.domElement.toDataURL('image/png');
    } catch {
      return null;
    }
  }

  public triggerJump() {
    if (this.isDriving || this.playerJumpY > 0.05) return;
    this.playerVelY = 7.4;
    this.callbacks.onJump?.();
  }

  public toggleDriveCar() {
    if (!this.exploreActive) {
      this.setExploreMode(true);
    }
    if (this.isDriving) {
      this.isDriving = false;
      this.isBoosting = false;
      this.carSpeed = 0;
      const carPos = this.world.heroCar.group.position;
      const exitM = resolveWorldCollision(
        carPos.x - Math.cos(this.carHeading) * 1.9,
        carPos.z + Math.sin(this.carHeading) * 1.9,
        0.55,
      );
      const exitF = resolveWorldCollision(
        carPos.x + Math.cos(this.carHeading) * 1.9,
        carPos.z - Math.sin(this.carHeading) * 1.9,
        0.55,
      );
      this.motka.position.set(exitM.x, 0, exitM.z);
      this.motka.targetPos.copy(this.motka.position);
      this.motki.position.set(exitF.x, 0, exitF.z);
      this.motki.targetPos.copy(this.motki.position);
      for (const rig of [this.motka, this.motki]) {
        rig.desiredFloorY = 0;
        rig.targetYOffset = 0;
        rig.yOffset = 0;
        rig.jumpY = 0;
        rig.isExternallyMoving = false;
      }
      this.motka.root.visible = true;
      this.motki.root.visible = true;
      for (const fl of this.world.heroCar.nitroFlames) fl.visible = false;
      this.camera.fov = this.baseFov;
      this.camera.updateProjectionMatrix();
      this.callbacks.onDriveState?.(false);
      return;
    }

    // Enter heroCar
    this.isDriving = true;
    this.carHeading = this.world.heroCar.group.rotation.y;
    this.carY = this.world.heroCar.group.position.y;
    this.carVelY = 0;
    this.carAirborne = false;
    this.playerJumpY = 0;
    this.playerVelY = 0;
    this.motka.root.visible = false;
    this.motki.root.visible = false;
    this.callbacks.onDriveState?.(true);
  }

  public getHudTelemetry(): HudTelemetry {
    const carPos = this.world.heroCar.group.position;
    const px = this.isDriving ? carPos.x : this.motka.position.x;
    const pz = this.isDriving ? carPos.z : this.motka.position.z;
    const yaw = this.isDriving ? this.carHeading : this.motka.facingYaw;
    const nearCar = Math.hypot(carPos.x - this.motka.position.x, carPos.z - this.motka.position.z) < 7.5;

    return {
      playerX: px,
      playerZ: pz,
      motkaX: this.motka.position.x,
      motkaZ: this.motka.position.z,
      motkiX: this.motki.position.x,
      motkiZ: this.motki.position.z,
      chocoX: this.choco.position.x,
      chocoZ: this.choco.position.z,
      jagguX: this.jaggu.position.x,
      jagguZ: this.jaggu.position.z,
      carX: carPos.x,
      carZ: carPos.z,
      heliX: this.world.gtaProps.heliPos.x,
      heliZ: this.world.gtaProps.heliPos.z,
      yawRad: yaw,
      speedKmh: Math.round(Math.abs(this.carSpeed) * 3.6),
      isDriving: this.isDriving,
      isBoosting: this.isBoosting,
      isAirborne: this.carAirborne,
      staminaPct: Math.round(this.stamina),
      nitroPct: Math.round(this.nitroFuel),
      scorePts: this.scorePts,
      exploreActive: this.exploreActive,
      nearCar,
      vehicles: this.world.vehicles
        .filter((v) => v.group.visible)
        .map((v) => ({ x: v.group.position.x, z: v.group.position.z })),
      citizens: this.world.citizens.agents
        .filter((a) => a.root.visible)
        .map((a) => ({ x: a.root.position.x, z: a.root.position.z })),
      orbs: this.world.gtaProps.orbs
        .filter((o) => o.mesh.visible)
        .map((o) => ({ x: o.x, z: o.z })),
      crates: [this.world.gtaProps.airdropPos],
      flight:
        this.activeActivity === 'airplane_tour' ||
        this.activeActivity === 'space_galaxy' ||
        this.activeCameraMode === 'airplane_cam' ||
        this.activeCameraMode === 'space_cam'
          ? { ...this.flightTelemetry }
          : undefined,
    };
  }

  public setBatterySaver(enabled: boolean) {
    this.setGraphicsSettings(this.graphicsQuality, this.resolutionScale, enabled);
  }

  public setEnvironment(timeOfDay: TimeOfDay, weather: WeatherType) {
    this.timeOfDay = timeOfDay;
    this.weather = weather;
  }

  public applyHomeCustomization(config: HomeCustomConfig) {
    this.world.applyHomeCustomization(config);
  }

  public setLocalPlayerProfile(
    displayName: string,
    playerTag: string,
    avatar: AvatarCustomization,
    visible = true,
  ) {
    this.localAvatarVisible = visible;
    this.localAvatar.setAppearance(avatar, displayName, playerTag);
  }

  public setVoiceSpeakingPeers(localSpeaking: boolean, peerIds: Set<string>) {
    this.localVoiceSpeaking = localSpeaking;
    this.speakingPeers = peerIds;
  }

  public applyRemoteMultiplayerState(members: MultiplayerMember[], localClientId: string | null) {
    const activeIds = new Set<string>();
    for (const m of members) {
      if (localClientId && m.clientId === localClientId) continue;
      activeIds.add(m.clientId);

      // Keep optional motka/motki co-op role steering while ALSO spawning a customizable 3D Player Avatar
      if (m.role === 'motka') {
        this.motka.targetPos.set(m.x, 0, m.z);
        this.motka.targetYaw = m.yaw;
      } else if (m.role === 'motki') {
        this.motki.targetPos.set(m.x, 0, m.z);
        this.motki.targetYaw = m.yaw;
      }

      let avatarRig = this.remoteAvatars.get(m.clientId);
      const avatarCfg = m.avatar || DEFAULT_AVATAR_CONFIG;
      if (!avatarRig) {
        avatarRig = createPlayerAvatarRig(
          m.clientId,
          avatarCfg,
          m.name || 'Friend',
          this.textures.contactShadow,
          m.playerTag,
          m.x,
          m.z,
        );
        this.remoteAvatars.set(m.clientId, avatarRig);
        this.scene.add(avatarRig.root);
      } else {
        avatarRig.setAppearance(avatarCfg, m.name || 'Friend', m.playerTag);
      }
      avatarRig.targetPos.set(m.x, 0, m.z);
      avatarRig.targetYaw = m.yaw;
      avatarRig.isDriving = m.isDriving;
      avatarRig.isSpeaking = Boolean(m.isSpeaking) || this.speakingPeers.has(m.clientId);
    }

    for (const [cid, rig] of this.remoteAvatars.entries()) {
      if (!activeIds.has(cid)) {
        this.scene.remove(rig.root);
        rig.dispose();
        this.remoteAvatars.delete(cid);
      }
    }
  }

  public getLocalMultiplayerPose(role: MultiplayerRole) {
    const rig = role === 'motki' ? this.motki : this.motka;
    return {
      x: rig.position.x,
      z: rig.position.z,
      yaw: rig.facingYaw,
      activity: this.activeActivity,
      isDriving: this.isDriving,
    };
  }

  public setMoods(
    motkaMood: Emotion,
    motkiMood: Emotion,
    chocoMood?: Emotion,
    jagguMood?: Emotion,
  ) {
    const changedM = this.motka.emotion !== motkaMood;
    const changedF = this.motki.emotion !== motkiMood;
    this.motka.emotion = motkaMood;
    this.motki.emotion = motkiMood;
    if (chocoMood) this.choco.emotion = chocoMood;
    if (jagguMood) this.jaggu.emotion = jagguMood;
    if (changedM && (motkaMood === 'Happy' || motkaMood === 'Excited' || motkaMood === 'Caring' || motkaMood === 'Shy')) {
      this.spawnHeartBurst(this.motka.position, 2);
    }
    if (changedF && (motkiMood === 'Happy' || motkiMood === 'Excited' || motkiMood === 'Caring' || motkiMood === 'Shy')) {
      this.spawnHeartBurst(this.motki.position, 2);
    }
  }

  public setActivityAndZone(activity: ActivityId, zone: ZoneId, motkaZone?: ZoneId, motkiZone?: ZoneId) {
    this.activeActivity = activity;
    this.activeZone = zone;
    for (const rig of [this.motka, this.motki, this.choco, this.jaggu]) {
      rig.activity = activity;
      rig.isLyingDown = false;
      rig.isHoldingHands = activity === 'hold_hands';
      rig.isProposing = activity === 'propose';
    }
    if (activity === 'propose') {
      this.proposeUntil = this.elapsed + 7.0;
    }

    const zM = ZONE_POSITIONS[motkaZone || zone] || ZONE_POSITIONS.meadow;
    const zF = ZONE_POSITIONS[motkiZone || zone] || ZONE_POSITIONS.meadow;
    const offsetX = activity === 'dance' ? 0.28 : 0;

    const targetMX = zM.motka.x - offsetX;
    const targetMZ = zM.motka.z;
    const targetFX = zF.motki.x + offsetX;
    const targetFZ = zF.motki.z;

    const warpIfFar = (rig: CharacterRig, tx: number, tz: number) => {
      const d = Math.hypot(tx - rig.position.x, tz - rig.position.z);
      if (d > 24) {
        const inv = 7.5 / d;
        const near = resolveWorldCollision(tx - (tx - rig.position.x) * inv, tz - (tz - rig.position.z) * inv, 0.55);
        rig.position.set(near.x, 0, near.z);
      }
      rig.targetPos.set(tx, 0, tz);
    };

    warpIfFar(this.motka, targetMX, targetMZ);
    warpIfFar(this.motki, targetFX, targetFZ);
    warpIfFar(this.choco, targetMX - 1.25, targetMZ + 1.15);
    warpIfFar(this.jaggu, targetFX + 1.25, targetFZ + 1.15);

    this.motka.desiredFloorY = zM.yOffset || 0;
    this.motki.desiredFloorY = zF.yOffset || 0;
    this.choco.desiredFloorY = zM.yOffset || 0;
    this.jaggu.desiredFloorY = zF.yOffset || 0;

    for (const rig of [this.motka, this.motki, this.choco, this.jaggu]) {
      rig.targetYOffset = this.isInsideVilla(rig.position.x, rig.position.z) ? rig.desiredFloorY : 0;
    }

    const shouldSit = Boolean(
      (zM.sit || zF.sit) &&
        (activity === 'garden_talk' ||
          activity === 'watch_tv' ||
          activity === 'eat_food' ||
          activity === 'drink_coffee' ||
          activity === 'rest' ||
          activity === 'gaming' ||
          activity === 'read_book' ||
          activity === 'beach_chill'),
    );
    for (const rig of [this.motka, this.motki, this.choco, this.jaggu]) {
      rig.isSitting = shouldSit;
    }

    if (
      activity === 'surprise' ||
      activity === 'dance' ||
      activity === 'sing' ||
      activity === 'music_jam' ||
      activity === 'propose' ||
      activity === 'hold_hands' ||
      activity === 'mela_ride'
    ) {
      this.spawnHeartBurst(zM.center, 5);
    }
  }

  public triggerMelaRide(rideKind: 'ferris' | 'dragon' | 'carousel' | 'all' = 'all') {
    this.activeMelaRide = rideKind;
    this.exploreActive = false;
    this.isTitleMode = false;
    for (const id of ['motka', 'motki', 'choco', 'jaggu'] as const) {
      this.followModeByChar[id] = 'none';
      this.getRig(id).isLyingDown = false;
    }
    this.setActivityAndZone('mela_ride', 'amusement_park');
    this.setCameraPreset('amusement_park');
  }

  public setFlightControlInput(patch: Partial<FlightControlState>) {
    Object.assign(this.flightControl, patch);
  }

  public setFlightTarget(target: FlightTargetId) {
    this.flightControl.targetBody = target;
    this.flightControl.manualMode = false;
  }

  public toggleFlightAutopilot() {
    this.flightControl.manualMode = !this.flightControl.manualMode;
    this.flightControl.steer = 0;
    this.flightControl.pitch = 0;
  }

  public triggerAirplaneTour(target?: FlightTargetId) {
    this.exploreActive = false;
    this.isTitleMode = false;
    this.isDriving = false;
    for (const id of ['motka', 'motki', 'choco', 'jaggu'] as const) {
      this.followModeByChar[id] = 'none';
      this.getRig(id).isLyingDown = false;
    }
    this.flightControl.manualMode = false;
    this.flightControl.steer = 0;
    this.flightControl.pitch = 0;
    this.flightControl.targetBody =
      target && (target === 'city' || target === 'beach' || target === 'mela' || target === 'stratosphere')
        ? target
        : 'city';
    this.setActivityAndZone('airplane_tour', 'sky_tour');
    this.setCameraPreset('airplane_cam');
  }

  public triggerSpaceGalaxy(target?: FlightTargetId) {
    this.exploreActive = false;
    this.isTitleMode = false;
    this.isDriving = false;
    for (const id of ['motka', 'motki', 'choco', 'jaggu'] as const) {
      this.followModeByChar[id] = 'none';
      this.getRig(id).isLyingDown = false;
    }
    this.flightControl.manualMode = false;
    this.flightControl.steer = 0;
    this.flightControl.pitch = 0;
    this.flightControl.targetBody =
      target &&
      (target === 'earth' ||
        target === 'moon' ||
        target === 'mars' ||
        target === 'saturn' ||
        target === 'jupiter' ||
        target === 'galaxy')
        ? target
        : 'earth';
    this.setActivityAndZone('space_galaxy', 'outer_space');
    this.setCameraPreset('space_cam');
  }

  public setCustomizations(motkaC: CharacterCustomization, motkiC: CharacterCustomization) {
    this.motka.setOptions({ showFlowerCrown: motkaC.showFlowerCrown });
    this.motki.setOptions({
      showPinkBow: motkiC.showPinkBow,
      showScarf: motkiC.showScarf,
      showBouquet: motkiC.showBouquet,
    });
    if (this.motki.bouquet) {
      this.motki.bouquet.userData.enabled = motkiC.showBouquet;
    }
  }

  public setCameraPreset(preset: CameraPreset) {
    this.activeCameraMode = preset;

    if (
      preset === 'movie' ||
      preset === 'first_person' ||
      preset === 'third_person' ||
      preset === 'cinematic' ||
      preset === 'follow' ||
      preset === 'airplane_cam' ||
      preset === 'space_cam'
    ) {
      this.followCharacter = null;
      this.cameraGoalPos = null;
      this.cameraGoalTarget = null;
      return;
    }
    if (preset === 'free') {
      this.followCharacter = null;
      this.cameraGoalPos = null;
      this.cameraGoalTarget = null;
      return;
    }
    if (preset === 'motka' || preset === 'motki' || preset === 'choco' || preset === 'jaggu') {
      const rig = this.getRig(preset);
      this.followCharacter = preset;
      this.cameraGoalPos = rig.position.clone().add(new THREE.Vector3(preset === 'motka' || preset === 'choco' ? 0.4 : -0.4, 2.1 + rig.yOffset, 3.6));
      this.cameraGoalTarget = rig.position.clone().add(new THREE.Vector3(0, 1.25 + rig.yOffset, 0));
      return;
    }

    const p = STATIC_ZONE_CAMERAS[preset];
    if (!p) return;
    this.followCharacter = null;
    this.cameraGoalPos = p.pos.clone();
    this.cameraGoalTarget = p.target.clone();
  }

  public focusOnPair() {
    const mid = _vA.copy(this.motka.position).add(this.motki.position).multiplyScalar(0.5);
    const yOff = (this.motka.yOffset + this.motki.yOffset) * 0.5;
    const gy = surfaceHeightAt(mid.x, mid.z) + yOff;
    this.activeCameraMode = 'follow';
    this.cameraGoalTarget = mid.clone().add(new THREE.Vector3(0, gy + 1.25, 0));
    this.cameraGoalPos = mid.clone().add(new THREE.Vector3(0.4, gy + 2.45, 5.4));
    this.followCharacter = null;
  }

  public triggerFlip(target: CharacterId | 'both' | 'choco_jaggu' | 'all' = 'motka') {
    for (const id of this.resolveTargetIds(target)) {
      const rig = this.getRig(id);
      rig.isSitting = false;
      rig.isLyingDown = false;
      rig.flipTimer = 0.65;
      rig.emotion = 'Excited';
      this.spawnHeartBurst(rig.position, 3);
    }
    this.callbacks.onJump?.();
  }

  public triggerSlap(target: CharacterId | 'both' | 'choco_jaggu' | 'all' = 'motka') {
    const ids = this.resolveTargetIds(target);
    const actor = this.getRig(ids[0] || 'motki');
    const partner = actor.id === 'motka' ? this.motki : actor.id === 'motki' ? this.motka : actor.id === 'choco' ? this.jaggu : this.choco;
    actor.isSitting = false;
    actor.isLyingDown = false;
    partner.isSitting = false;
    partner.isLyingDown = false;
    actor.targetPos.set(partner.position.x - 0.85, 0, partner.position.z);
    actor.targetYaw = Math.atan2(partner.position.x - actor.position.x, partner.position.z - actor.position.z);
    actor.slapTimer = 0.42;
    actor.emotion = 'Angry';
    partner.slapHitTimer = 0.72;
    partner.emotion = 'Surprised';
    this.scorePts += 20;
    this.spawnHeartBurst(partner.position, 2);
  }

  public triggerPropose() {
    this.activeActivity = 'propose';
    this.motka.activity = 'propose';
    this.motki.activity = 'propose';
    this.motka.isSitting = false;
    this.motki.isSitting = false;
    this.motka.isLyingDown = false;
    this.motki.isLyingDown = false;
    this.motka.isProposing = true;
    this.proposeUntil = this.elapsed + 7.5;
    this.motka.targetPos.set(this.motki.position.x - 1.0, 0, this.motki.position.z);
    this.motka.targetYaw = Math.atan2(this.motki.position.x - this.motka.position.x, this.motki.position.z - this.motka.position.z);
    this.motka.emotion = 'Caring';
    this.motki.emotion = 'Shy';
    this.spawnHeartBurst(this.motki.position, 7);
    this.focusOnPair();
  }

  public setHoldHands(enabled: boolean) {
    this.motka.isHoldingHands = enabled;
    this.motki.isHoldingHands = enabled;
    if (enabled) {
      this.activeActivity = 'hold_hands';
      this.motka.activity = 'hold_hands';
      this.motki.activity = 'hold_hands';
      this.motka.isSitting = false;
      this.motki.isSitting = false;
      this.motka.isLyingDown = false;
      this.motki.isLyingDown = false;
      this.motki.targetPos.set(this.motka.position.x + 0.86, 0, this.motka.position.z);
      this.motka.emotion = 'Caring';
      this.motki.emotion = 'Happy';
      this.spawnHeartBurst(this.motka.position, 5);
    }
  }

  public setLieDown(target: CharacterId | 'both' | 'choco_jaggu' | 'all', down: boolean) {
    for (const id of this.resolveTargetIds(target)) {
      const rig = this.getRig(id);
      this.followModeByChar[id] = 'none';
      rig.isSitting = false;
      rig.isLyingDown = down;
      rig.emotion = down ? 'Calm' : 'Happy';
    }
  }

  public setPaused(paused: boolean) {
    this.worldPaused = paused;
  }

  public isPaused(): boolean {
    return this.worldPaused;
  }

  public enterExitVehicleByVoice(action: 'enter' | 'exit' | 'toggle'): boolean {
    if (action === 'enter') {
      this.autoDriveTarget = null;
      if (!this.isDriving) this.toggleDriveCar();
      return this.isDriving;
    }
    if (action === 'exit') {
      this.autoDriveTarget = null;
      if (this.isDriving) this.toggleDriveCar();
      return !this.isDriving;
    }
    this.autoDriveTarget = null;
    this.toggleDriveCar();
    return true;
  }

  public getDistanceToZone(zone: ZoneId): number | null {
    const zInfo = ZONE_POSITIONS[zone];
    if (!zInfo) return null;
    const p = this.isDriving ? this.world.heroCar.group.position : this.motka.position;
    return Math.hypot(zInfo.center.x - p.x, zInfo.center.z - p.z);
  }

  public bringVehicleToPlayer(): boolean {
    this.autoDriveTarget = null;
    if (this.isDriving) {
      this.toggleDriveCar();
    }
    const base = this.motka.position;
    const yaw = this.motka.facingYaw;
    const dest = resolveWorldCollision(
      base.x + Math.cos(yaw) * 3.2,
      base.z - Math.sin(yaw) * 3.2,
      1.35,
    );
    const y = surfaceHeightAt(dest.x, dest.z) + 0.04;
    this.world.heroCar.group.position.set(dest.x, y, dest.z);
    this.world.heroCar.group.rotation.set(0, yaw, 0);
    this.carHeading = yaw;
    this.carSpeed = 0;
    this.spawnHeartBurst(this.world.heroCar.group.position, 4);
    this.callbacks.onHorn?.();
    return true;
  }

  public parkVehicleSafely(): boolean {
    this.autoDriveTarget = null;
    if (this.isDriving) {
      this.toggleDriveCar();
    }
    const bay = ZONE_POSITIONS.parking_building?.center || new THREE.Vector3(2.5, 0, -33.5);
    const dest = resolveWorldCollision(bay.x, bay.z, 1.35);
    const y = surfaceHeightAt(dest.x, dest.z) + 0.04;
    this.world.heroCar.group.position.set(dest.x, y, dest.z);
    this.world.heroCar.group.rotation.set(0, 0, 0);
    this.carHeading = 0;
    this.carSpeed = 0;
    this.spawnHeartBurst(this.world.heroCar.group.position, 3);
    return true;
  }

  public driveVehicleToZone(zone: ZoneId, onArrive?: (zone: ZoneId) => void): void {
    const zInfo = ZONE_POSITIONS[zone] || ZONE_POSITIONS.mall;
    if (!this.exploreActive) {
      this.setExploreMode(true);
    }
    if (!this.isDriving) {
      this.toggleDriveCar();
    }
    const target = resolveWorldCollision(zInfo.center.x, zInfo.center.z + 2.8, 1.35);
    const carPos = this.world.heroCar.group.position;
    const dist = Math.hypot(target.x - carPos.x, target.z - carPos.z);
    if (dist > 34) {
      const ratio = 18 / dist;
      const startPt = resolveWorldCollision(
        target.x - (target.x - carPos.x) * ratio,
        target.z - (target.z - carPos.z) * ratio,
        1.35,
      );
      carPos.set(startPt.x, surfaceHeightAt(startPt.x, startPt.z) + 0.04, startPt.z);
      this.carY = carPos.y;
    }
    this.carHeading = Math.atan2(target.x - carPos.x, target.z - carPos.z);
    this.autoDriveTarget = new THREE.Vector3(target.x, 0, target.z);
    this.autoDriveDestZone = zone;
    this.autoDriveOnArrive = onArrive || null;
    this.callbacks.onHorn?.();
  }

  public triggerCityEventEffect(kind: CityEventKind): void {
    const spot =
      kind === 'park_concert'
        ? ZONE_POSITIONS.park.center
        : kind === 'food_festival'
        ? ZONE_POSITIONS.restaurant.center
        : kind === 'fair_festival'
        ? ZONE_POSITIONS.amusement_park.center
        : ZONE_POSITIONS.city_skyline.center;
    this.spawnHeartBurst(spot, 8);
    this.spawnSmokePuff(spot.x, spot.y + 1.8, spot.z, 0xfbbf24, 0, 1.2, 0, 0.7, 2.8, 1.6, 0.55);
    this.charWaveUntil.motka = this.elapsed + 3.8;
    this.charWaveUntil.motki = this.elapsed + 3.8;
    this.motka.emotion = 'Excited';
    this.motki.emotion = 'Excited';
  }

  public adjustCameraByVoice(
    adjust: 'rotate_left' | 'rotate_right' | 'zoom_in' | 'zoom_out' | 'reset',
  ) {
    this.cameraGoalPos = null;
    this.cameraGoalTarget = null;
    this.followCharacter = null;
    if (adjust === 'reset') {
      this.setCameraPreset('follow');
      return;
    }
    const offset = _vA.copy(this.camera.position).sub(this.controls.target);
    if (adjust === 'rotate_left' || adjust === 'rotate_right') {
      const angle = adjust === 'rotate_left' ? 0.68 : -0.68;
      const cos = Math.cos(angle);
      const sin = Math.sin(angle);
      const nx = offset.x * cos - offset.z * sin;
      const nz = offset.x * sin + offset.z * cos;
      offset.x = nx;
      offset.z = nz;
      this.activeCameraMode = 'free';
    } else if (adjust === 'zoom_in' || adjust === 'zoom_out') {
      const scale = adjust === 'zoom_in' ? 0.72 : 1.38;
      const dist = offset.length();
      const clampedDist = THREE.MathUtils.clamp(dist * scale, 2.2, 68);
      if (dist > 0.01) offset.multiplyScalar(clampedDist / dist);
      this.activeCameraMode = 'free';
    }
    this.camera.position.copy(this.controls.target).add(offset);
    this.controls.update();
  }

  public commandCharactersMove(
    target: CharacterId | 'both' | 'choco_jaggu' | 'all',
    mode: VoiceMoveMode,
    opts?: { zone?: ZoneId; exceptions?: CharacterId[] },
  ): CharacterId[] {
    const exceptions = new Set(opts?.exceptions || []);
    const allTargets = this.resolveTargetIds(target);
    const affected = allTargets.filter((id) => !exceptions.has(id));
    if (affected.length === 0) return [];

    if (mode === 'flip') {
      this.triggerFlip(target);
      return affected;
    }
    if (mode === 'slap') {
      this.triggerSlap(target);
      return affected;
    }
    if (mode === 'propose') {
      this.triggerPropose();
      return affected;
    }
    if (mode === 'hold_hands') {
      this.setHoldHands(true);
      return affected;
    }
    if (mode === 'lie_down') {
      this.setLieDown(target, true);
      return affected;
    }
    if (mode === 'pair_chat') {
      for (const id of affected) {
        const rig = this.getRig(id);
        rig.isSitting = false;
        rig.isLyingDown = false;
        rig.emotion = 'Happy';
      }
      if (target === 'choco_jaggu' || target === 'choco' || target === 'jaggu') {
        this.choco.targetPos.set(this.jaggu.position.x - 1.3, 0, this.jaggu.position.z);
        this.choco.targetYaw = Math.PI / 2;
        this.jaggu.targetYaw = -Math.PI / 2;
      } else {
        this.focusOnPair();
      }
      return affected;
    }

    this.camera.getWorldDirection(_forward);
    _forward.y = 0;
    if (_forward.lengthSq() < 0.001) _forward.set(0, 0, -1);
    _forward.normalize();
    _right.crossVectors(_forward, THREE.Object3D.DEFAULT_UP).normalize();

    const anchorX = THREE.MathUtils.clamp(
      this.exploreActive ? this.motka.position.x : this.controls.target.x,
      -42,
      42,
    );
    const anchorZ = THREE.MathUtils.clamp(
      this.exploreActive ? this.motka.position.z : this.controls.target.z,
      -42,
      42,
    );

    if (mode === 'introduce') {
      this.focusOnPair();
      for (const id of affected) {
        const rig = this.getRig(id);
        this.followModeByChar[id] = 'none';
        rig.isSitting = false;
        rig.isLyingDown = false;
        rig.moveSpeedScale = 1;
        this.charWaveUntil[id] = this.elapsed + 4.5;
        rig.isWaving = true;
        rig.emotion = 'Excited';
        rig.targetYaw = Math.atan2(
          this.camera.position.x - rig.position.x,
          this.camera.position.z - rig.position.z,
        );
        this.spawnHeartBurst(rig.position, 4);
      }
      return affected;
    }

    if (mode === 'daily_routine') {
      for (const id of affected) {
        const rig = this.getRig(id);
        this.followModeByChar[id] = 'none';
        rig.moveSpeedScale = 1.15;
        const zInfo =
          id === 'motka'
            ? ZONE_POSITIONS.house_garage || ZONE_POSITIONS.stadium
            : id === 'motki'
            ? ZONE_POSITIONS.restaurant || ZONE_POSITIONS.house_library
            : id === 'choco'
            ? ZONE_POSITIONS.boxing_ring
            : ZONE_POSITIONS.pond_pier;
        const pt = id === 'motka' || id === 'choco' ? zInfo.motka : zInfo.motki;
        rig.targetPos.copy(pt);
        rig.activity =
          id === 'motka' ? 'drive_car' : id === 'motki' ? 'eat_food' : id === 'choco' ? 'boxing' : 'fishing';
        rig.desiredFloorY = zInfo.yOffset || 0;
        rig.targetYOffset = this.isInsideVilla(rig.position.x, rig.position.z) ? rig.desiredFloorY : 0;
        rig.isSitting = false;
        rig.isLyingDown = false;
        rig.emotion = 'Happy';
      }
      return affected;
    }

    if (mode === 'divide_teams') {
      const zInfo = ZONE_POSITIONS.stadium || ZONE_POSITIONS.park;
      for (const id of affected) {
        const rig = this.getRig(id);
        this.followModeByChar[id] = 'none';
        rig.moveSpeedScale = 1.3;
        const sideOffset = id === 'motka' || id === 'choco' ? -3.2 : 3.2;
        const zOff = id === 'choco' || id === 'jaggu' ? 1.8 : 0;
        const resolved = resolveWorldCollision(zInfo.center.x + sideOffset, zInfo.center.z + zOff, 0.55);
        rig.targetPos.set(resolved.x, 0, resolved.z);
        rig.activity = 'cricket';
        rig.isSitting = false;
        rig.isLyingDown = false;
        rig.emotion = 'Excited';
        this.charWaveUntil[id] = this.elapsed + 3.0;
        this.spawnHeartBurst(rig.position, 3);
      }
      return affected;
    }

    if (mode === 'call_companion') {
      for (const id of affected) {
        const rig = this.getRig(id);
        const other = id === 'motka' ? this.motki : id === 'motki' ? this.motka : id === 'choco' ? this.jaggu : this.choco;
        this.followModeByChar[id] = 'companion';
        rig.moveSpeedScale = 1.35;
        const resolved = resolveWorldCollision(other.position.x + 1.35, other.position.z + 0.9, 0.55);
        rig.targetPos.set(resolved.x, 0, resolved.z);
        rig.isSitting = false;
        rig.isLyingDown = false;
        rig.desiredFloorY = 0;
        rig.targetYOffset = 0;
        rig.emotion = 'Happy';
        this.charWaveUntil[id] = this.elapsed + 3.0;
        this.spawnHeartBurst(rig.position, 3);
      }
      return affected;
    }

    for (const id of affected) {
      const rig = this.getRig(id);
      const side = id === 'motka' ? -0.95 : id === 'motki' ? 0.95 : id === 'choco' ? -2.1 : 2.1;

      if (mode === 'stop') {
        this.followModeByChar[id] = 'none';
        rig.moveSpeedScale = 1;
        rig.targetPos.copy(rig.position);
        rig.isSitting = false;
        rig.isLyingDown = false;
        rig.isHoldingHands = false;
      } else if (mode === 'jump') {
        rig.isSitting = false;
        rig.isLyingDown = false;
        this.charJumpState[id].vy = 7.6;
        rig.emotion = 'Excited';
        this.spawnHeartBurst(rig.position, 3);
        this.callbacks.onJump?.();
      } else if (mode === 'sit') {
        this.followModeByChar[id] = 'none';
        rig.moveSpeedScale = 1.05;
        const sitZones: ZoneId[] = [
          'house_living',
          'house_dining',
          'house_cinema',
          'garden_bench',
          'tea_rug',
          'restaurant',
          'cinema',
          'pond_pier',
        ];
        let bestSeat: { pt: THREE.Vector3; dist: number; yOff: number } | null = null;
        for (const zKey of sitZones) {
          const zInfo = ZONE_POSITIONS[zKey];
          if (!zInfo) continue;
          const pt = id === 'motka' || id === 'choco' ? zInfo.motka : zInfo.motki;
          const d = Math.hypot(pt.x - rig.position.x, pt.z - rig.position.z);
          if (d < 5.0 && (!bestSeat || d < bestSeat.dist)) {
            bestSeat = { pt, dist: d, yOff: zInfo.yOffset || 0 };
          }
        }
        if (bestSeat) {
          const spreadX = id === 'choco' ? -0.45 : id === 'jaggu' ? 0.45 : 0;
          rig.targetPos.set(bestSeat.pt.x + spreadX, 0, bestSeat.pt.z);
          rig.desiredFloorY = bestSeat.yOff;
          rig.targetYOffset = this.isInsideVilla(bestSeat.pt.x, bestSeat.pt.z) ? bestSeat.yOff : 0;
        } else {
          rig.targetPos.copy(rig.position);
        }
        rig.isSitting = true;
        rig.isLyingDown = false;
        rig.isProposing = false;
        rig.emotion = 'Calm';
      } else if (mode === 'stand') {
        this.followModeByChar[id] = 'none';
        rig.isSitting = false;
        rig.isLyingDown = false;
        rig.isProposing = false;
        if (rig.activity === 'sleep' || rig.activity === 'rest' || rig.activity === 'propose') {
          rig.activity = 'walk_together';
        }
        rig.emotion = 'Happy';
        this.spawnHeartBurst(rig.position, 2);
      } else if (mode === 'wave') {
        this.charWaveUntil[id] = this.elapsed + 3.2;
        rig.isWaving = true;
        rig.isSitting = false;
        rig.isLyingDown = false;
        rig.emotion = 'Happy';
        rig.targetYaw = Math.atan2(
          this.camera.position.x - rig.position.x,
          this.camera.position.z - rig.position.z,
        );
        this.spawnHeartBurst(rig.position, 3);
      } else if (mode === 'walk' || mode === 'run') {
        this.followModeByChar[id] = 'none';
        rig.moveSpeedScale = mode === 'run' ? 2.1 : 0.72;
        rig.isSitting = false;
        rig.isLyingDown = false;
        rig.desiredFloorY = 0;
        rig.targetYOffset = 0;
        if (opts?.zone && ZONE_POSITIONS[opts.zone]) {
          const zInfo = ZONE_POSITIONS[opts.zone];
          const pt = id === 'motka' || id === 'choco' ? zInfo.motka : zInfo.motki;
          rig.targetPos.set(pt.x + (id === 'choco' || id === 'jaggu' ? 1.1 : 0), 0, pt.z);
        } else {
          const distAhead = mode === 'run' ? 7.5 : 3.5;
          const tx = rig.position.x + _forward.x * distAhead + _right.x * side * 0.4;
          const tz = rig.position.z + _forward.z * distAhead + _right.z * side * 0.4;
          const resolved = resolveWorldCollision(tx, tz, 0.55);
          rig.targetPos.set(resolved.x, 0, resolved.z);
        }
        rig.emotion = mode === 'run' ? 'Excited' : 'Calm';
      } else if (mode === 'come_here') {
        this.followModeByChar[id] = 'none';
        rig.moveSpeedScale = 1.25;
        const tx =
          this.exploreActive && id === 'motki'
            ? anchorX + 1.45
            : anchorX + _right.x * side - _forward.x * 1.1;
        const tz =
          this.exploreActive && id === 'motki'
            ? anchorZ + 1.05
            : anchorZ + _right.z * side - _forward.z * 1.1;
        const resolved = resolveWorldCollision(tx, tz, 0.55);
        const dist = Math.hypot(resolved.x - rig.position.x, resolved.z - rig.position.z);
        if (dist > 22) {
          const inv = 7.0 / dist;
          const mid = resolveWorldCollision(
            resolved.x - (resolved.x - rig.position.x) * inv,
            resolved.z - (resolved.z - rig.position.z) * inv,
            0.55,
          );
          rig.position.set(mid.x, 0, mid.z);
        }
        rig.targetPos.set(resolved.x, 0, resolved.z);
        rig.desiredFloorY = 0;
        rig.targetYOffset = 0;
        rig.yOffset = 0;
        rig.isSitting = false;
        rig.isLyingDown = false;
        rig.emotion = 'Happy';
        this.charWaveUntil[id] = this.elapsed + 2.4;
        this.spawnHeartBurst(rig.position, 3);
      } else if (mode === 'follow_me') {
        this.followModeByChar[id] = this.exploreActive && id === 'motki' ? 'companion' : 'player';
        rig.moveSpeedScale = 1.15;
        rig.isSitting = false;
        rig.isLyingDown = false;
        rig.desiredFloorY = 0;
        rig.targetYOffset = 0;
        this.spawnHeartBurst(rig.position, 2);
      } else if (mode === 'return_home' || mode === 'gather_house') {
        this.followModeByChar[id] = 'none';
        rig.moveSpeedScale = 1.1;
        const zInfo = mode === 'gather_house' ? ZONE_POSITIONS.house : ZONE_POSITIONS.house_living;
        const pt = id === 'motka' || id === 'choco' ? zInfo.motka : zInfo.motki;
        rig.targetPos.set(pt.x + (id === 'choco' ? -0.9 : id === 'jaggu' ? 0.9 : 0), 0, pt.z);
        rig.desiredFloorY = zInfo.yOffset || 0;
        rig.targetYOffset = this.isInsideVilla(rig.position.x, rig.position.z) ? rig.desiredFloorY : 0;
        rig.isSitting = Boolean(zInfo.sit);
        rig.isLyingDown = false;
      } else if (mode === 'go_zone' && opts?.zone) {
        this.followModeByChar[id] = 'none';
        rig.moveSpeedScale = 1.15;
        const zInfo = ZONE_POSITIONS[opts.zone] || ZONE_POSITIONS.meadow;
        const pt = id === 'motka' || id === 'choco' ? zInfo.motka : zInfo.motki;
        rig.targetPos.set(pt.x + (id === 'choco' ? -1.0 : id === 'jaggu' ? 1.0 : 0), 0, pt.z);
        rig.desiredFloorY = zInfo.yOffset || 0;
        rig.targetYOffset = this.isInsideVilla(rig.position.x, rig.position.z) ? rig.desiredFloorY : 0;
        rig.isSitting = Boolean(zInfo.sit);
        rig.isLyingDown = false;
      }
    }
    return affected;
  }

  public getFocusCoordinates(): { x: number; z: number } {
    if (this.exploreActive) {
      const p = this.isDriving ? this.world.heroCar.group.position : this.motka.position;
      return { x: p.x, z: p.z };
    }
    return { x: this.controls.target.x, z: this.controls.target.z };
  }

  public spawnHeartBurst(origin: THREE.Vector3, count = 3) {
    let spawned = 0;
    for (const p of this.particles) {
      if (!p.active) {
        p.active = true;
        p.age = 0;
        p.life = 1.6 + Math.random() * 0.9;
        p.sprite.position.set(
          origin.x + (Math.random() - 0.5) * 0.9,
          surfaceHeightAt(origin.x, origin.z) + 1.8 + Math.random() * 0.4,
          origin.z + (Math.random() - 0.5) * 0.6,
        );
        p.vel.set((Math.random() - 0.5) * 0.45, 0.75 + Math.random() * 0.55, (Math.random() - 0.5) * 0.3);
        const sc = 0.24 + Math.random() * 0.14;
        p.sprite.scale.set(sc, sc, 1);
        p.sprite.visible = true;
        spawned++;
        if (spawned >= count) break;
      }
    }
  }

  private spawnSmokePuff(
    x: number,
    y: number,
    z: number,
    colorHex: number,
    vx: number,
    vy: number,
    vz: number,
    startScale: number,
    endScale: number,
    life: number,
    maxAlpha: number,
  ) {
    for (const p of this.smokeParticles) {
      if (!p.active) {
        p.active = true;
        p.age = 0;
        p.life = life;
        p.startScale = startScale;
        p.endScale = endScale;
        p.maxAlpha = maxAlpha;
        p.sprite.position.set(x, y, z);
        p.sprite.scale.set(startScale, startScale, 1);
        p.sprite.material.color.setHex(colorHex);
        p.sprite.material.opacity = maxAlpha;
        p.vel.set(vx, vy, vz);
        p.sprite.visible = true;
        break;
      }
    }
  }

  private handlePointerUp(e: PointerEvent) {
    const moveDist = Math.hypot(e.clientX - this.pointerDownPos.x, e.clientY - this.pointerDownPos.y);
    if (moveDist > 8) return;
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hits = this.raycaster.intersectObjects(this.scene.children, true);
    if (hits.length === 0) return;

    const hitData = hits[0].object.userData;
    if (hitData.pickType === 'character') {
      const charId = hitData.characterId as CharacterId;
      this.spawnHeartBurst(this.getRig(charId).position, 3);
      this.callbacks.onPickCharacter?.(charId);
    } else if (hitData.pickType === 'npc' && hitData.npcId) {
      this.spawnHeartBurst(hits[0].point, 2);
      this.callbacks.onPickNpc?.(String(hitData.npcId));
    } else if (hitData.pickType === 'player_avatar' && hitData.clientId) {
      this.spawnHeartBurst(hits[0].point, 2);
      this.callbacks.onPickPlayerAvatar?.(String(hitData.clientId));
    } else if (hitData.pickType === 'smart_tv') {
      this.spawnHeartBurst(hits[0].point, 2);
      this.callbacks.onOpenSmartTv?.();
    } else if (hitData.pickType === 'zone') {
      this.callbacks.onPickZone?.(hitData.zoneId);
    }
  }

  private handleResize() {
    if (this.disposed) return;
    const w = Math.max(this.container.clientWidth, 300);
    const h = Math.max(this.container.clientHeight, 200);
    const aspect = w / h;
    this.camera.aspect = aspect;
    if (!this.isDriving) {
      this.camera.fov = aspect < 0.85 ? this.baseFov + 6 : this.baseFov;
    }
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    this.composer?.setSize(w, h);
  }

  private updateAtmosphere(dt: number) {
    const w = this.weather;
    const isLightRain = w === 'light_rain' || w === 'rain';
    const isHeavyRain = w === 'heavy_rain';
    const isStorm = w === 'thunderstorm';
    const anyRain = isLightRain || isHeavyRain || isStorm;
    const isFog = w === 'fog';
    const isSnow = w === 'snowfall';
    const isWinter = w === 'winter' || isSnow;
    const isWind = w === 'wind' || w === 'breeze';
    const isCloudy = w === 'cloudy';
    const isSunsetWeather = w === 'sunset';

    const effectiveEvening = this.timeOfDay === 'evening' || isSunsetWeather;
    const isNight = this.timeOfDay === 'night' && !isSunsetWeather;

    let topHex = 0x5aa8ed;
    let horHex = 0xe8d9c5;
    let botHex = 0x8ea96a;
    let fogHex = 0xe8d9c5;
    let fogDensity = 0.0065;
    let hemiSky = 0xcfe4fa;
    let hemiGround = 0x6a7c4b;
    let hemiInt = 0.46;
    let keyHex = 0xffeed0;
    let keyInt = 1.18;
    let rimInt = 0.22;
    let keyPos: [number, number, number] = [22, 34, 18];
    let starsOpacity = 0;
    let bulbEmissive = 0.2;
    let windowEmissive = 0.16;
    let lanternInt = 0.35;
    let fireflyOpacity = 0;
    let terrainTint = 0xe1e4da;

    if (this.timeOfDay === 'morning' && !isSunsetWeather) {
      topHex = 0x6fb8f2;
      horHex = 0xf0d6b8;
      botHex = 0x99b274;
      fogHex = 0xecd4ba;
      hemiInt = 0.5;
      keyHex = 0xffe0b2;
      keyInt = 1.2;
      rimInt = 0.24;
      keyPos = [28, 18, 14];
    } else if (effectiveEvening) {
      topHex = 0x4b4c88;
      horHex = 0xec8e58;
      botHex = 0x664c3e;
      fogHex = 0xd9926b;
      fogDensity = 0.0085;
      hemiSky = 0xf2a57c;
      hemiGround = 0x433933;
      hemiInt = 0.44;
      keyHex = 0xff9454;
      keyInt = 1.06;
      rimInt = 0.22;
      keyPos = [-28, 14, -12];
      starsOpacity = 0.28;
      bulbEmissive = 1.4;
      windowEmissive = 1.25;
      lanternInt = 1.9;
      fireflyOpacity = 0.55;
      terrainTint = 0xf5ece6;
    } else if (isNight) {
      topHex = 0x0d1730;
      horHex = 0x202e52;
      botHex = 0x151d2b;
      fogHex = 0x182542;
      fogDensity = 0.0095;
      hemiSky = 0x486694;
      hemiGround = 0x1a222e;
      hemiInt = 0.36;
      keyHex = 0x9ec0ff;
      keyInt = 0.82;
      rimInt = 0.18;
      keyPos = [-18, 24, -16];
      starsOpacity = 0.95;
      bulbEmissive = 2.1;
      windowEmissive = 1.85;
      lanternInt = 2.6;
      fireflyOpacity = 0.92;
      terrainTint = 0xdce4f0;
    }

    if (isCloudy) {
      topHex = isNight ? 0x182236 : 0x7d92a6;
      horHex = isNight ? 0x28354a : 0xc0ccd6;
      fogHex = horHex;
      fogDensity = 0.0095;
      keyInt *= 0.7;
    } else if (anyRain) {
      topHex = isNight ? 0x0b101d : isStorm ? 0x34404d : 0x516273;
      horHex = isNight ? 0x182133 : isStorm ? 0x566575 : 0x7e909e;
      fogHex = horHex;
      fogDensity = isStorm ? 0.015 : isHeavyRain ? 0.013 : 0.01;
      keyInt *= isStorm ? 0.35 : 0.55;
      hemiInt *= 0.82;
    } else if (isFog) {
      topHex = isNight ? 0x1c273b : 0xaebcc9;
      horHex = isNight ? 0x2c3b52 : 0xcfd8e0;
      fogHex = horHex;
      fogDensity = 0.022;
      keyInt *= 0.62;
    } else if (isWinter) {
      topHex = isNight ? 0x172442 : 0x8fb0ca;
      horHex = isNight ? 0x2e3f61 : 0xcce0ef;
      fogHex = horHex;
      fogDensity = isSnow ? 0.013 : 0.0095;
      terrainTint = isSnow ? 0xc2d7ea : 0xcce0f0;
      windowEmissive = Math.max(windowEmissive, 1.2);
      lanternInt = Math.max(lanternInt, 1.5);
    }

    // Thunderstorm dramatic lightning flash
    if (isStorm) {
      if (this.elapsed > this.nextLightningAt) {
        this.lightningFlash = 1.0;
        this.nextLightningAt = this.elapsed + 5 + Math.random() * 8;
        this.callbacks.onThunder?.();
      }
      this.lightningFlash = Math.max(0, this.lightningFlash - dt * 3.8);
      if (this.lightningFlash > 0.05) {
        keyInt += this.lightningFlash * 3.2;
        keyHex = 0xe8f3ff;
        horHex = 0xcfe2f5;
      }
    } else {
      this.lightningFlash = 0;
    }

    const highAlt =
      this.activeActivity === 'airplane_tour' || this.activeCameraMode === 'airplane_cam'
        ? this.world.flightSpace.getHighAltitudeFactor()
        : 0;

    const k = 1 - Math.exp(-1.8 * dt);
    this.world.skyMaterial.uniforms.uTopColor.value
      .lerp(_colorTmp.setHex(topHex), k)
      .lerp(_stratTopColor, highAlt * (0.92 * k + 0.08));
    this.world.skyMaterial.uniforms.uHorizonColor.value
      .lerp(_colorTmp.setHex(horHex), k)
      .lerp(_stratHorColor, highAlt * 0.78 * k);
    this.world.skyMaterial.uniforms.uBottomColor.value
      .lerp(_colorTmp.setHex(botHex), k)
      .lerp(_stratBotColor, highAlt * 0.9 * k);
    this.world.terrainMat.color.lerp(_colorTmp.setHex(terrainTint), k);

    const fog = this.scene.fog as THREE.FogExp2;
    fog.color.lerp(_colorTmp.setHex(highAlt > 0.35 ? 0x1c4c86 : fogHex), k);
    const baseFog = THREE.MathUtils.lerp(fogDensity, 0.00085, highAlt);
    const targetFogDensity = this.activeActivity === 'space_galaxy' ? 0.0001 : baseFog;
    fog.density = THREE.MathUtils.damp(fog.density, targetFogDensity, 2.0, dt);

    this.hemiLight.color.lerp(_colorTmp.setHex(hemiSky), k);
    this.hemiLight.groundColor.lerp(_colorTmp.setHex(hemiGround), k);
    this.hemiLight.intensity = THREE.MathUtils.damp(this.hemiLight.intensity, hemiInt, 2.0, dt);

    this.keyLight.color.lerp(_colorTmp.setHex(keyHex), k);
    this.keyLight.intensity = THREE.MathUtils.damp(this.keyLight.intensity, keyInt, 3.0, dt);
    this.rimLight.intensity = THREE.MathUtils.damp(this.rimLight.intensity, rimInt, 2.0, dt);
    this.keySunOffset.lerp(_vA.set(keyPos[0], keyPos[1], keyPos[2]), k);
    const shadowCx = THREE.MathUtils.clamp(this.controls.target.x, -45, 45);
    const shadowCz = THREE.MathUtils.clamp(this.controls.target.z, -45, 45);
    this.keyLight.target.position.set(shadowCx, 0, shadowCz);
    this.keyLight.position.set(
      shadowCx + this.keySunOffset.x,
      this.keySunOffset.y,
      shadowCz + this.keySunOffset.z,
    );

    if (this.bloomPass) {
      const targetBloom = isNight ? 0.20 : effectiveEvening ? 0.12 : isFog || anyRain ? 0.02 : 0.035;
      this.bloomPass.strength = THREE.MathUtils.damp(this.bloomPass.strength, targetBloom, 2.0, dt);
    }

    this.world.sunMesh.visible = !isNight && !anyRain && !isCloudy;
    this.world.moonMesh.visible = isNight || effectiveEvening;

    const starMat = this.world.starsPoints.material as THREE.PointsMaterial;
    const effectiveStarsOpacity = Math.max(anyRain || isCloudy ? 0 : starsOpacity, highAlt * 0.92);
    starMat.opacity = THREE.MathUtils.damp(starMat.opacity, effectiveStarsOpacity, 1.8, dt);

    for (const bulb of this.world.stringLightBulbs) {
      (bulb.material as THREE.MeshStandardMaterial).emissiveIntensity = THREE.MathUtils.damp(
        (bulb.material as THREE.MeshStandardMaterial).emissiveIntensity,
        bulbEmissive,
        2.0,
        dt,
      );
    }
    for (const wMat of this.world.warmWindows) {
      wMat.emissiveIntensity = THREE.MathUtils.damp(wMat.emissiveIntensity, windowEmissive, 2.0, dt);
    }
    for (const l of this.world.lanternLights) {
      l.intensity = THREE.MathUtils.damp(l.intensity, lanternInt, 2.0, dt);
    }

    this.world.fireflyMat.opacity = THREE.MathUtils.damp(
      this.world.fireflyMat.opacity,
      anyRain || isWinter ? 0 : fireflyOpacity,
      2.0,
      dt,
    );
    this.world.rainMat.opacity = THREE.MathUtils.damp(
      this.world.rainMat.opacity,
      isStorm ? 0.92 : isHeavyRain ? 0.84 : isLightRain ? 0.62 : 0,
      3.0,
      dt,
    );
    this.world.puddleMat.opacity = THREE.MathUtils.damp(
      this.world.puddleMat.opacity,
      anyRain ? 0.62 : 0,
      1.6,
      dt,
    );
    this.world.snowMat.opacity = THREE.MathUtils.damp(
      this.world.snowMat.opacity,
      isSnow ? 0.92 : isWinter ? 0.55 : 0,
      2.5,
      dt,
    );
    this.world.petalsMat.opacity = THREE.MathUtils.damp(
      this.world.petalsMat.opacity,
      isWind && !anyRain && !isWinter ? 0.88 : 0,
      2.2,
      dt,
    );

    this.world.cloudsGroup.rotation.y += dt * (isWind ? 0.032 : 0.008);

    // Animate Waterfall Shimmer
    this.world.waterfallFoam.position.x = -0.6 + Math.sin(this.elapsed * 9) * 0.03;

    // Animate Sailboats & Swimming Fish on Lagoon
    for (const b of this.world.boats) {
      b.phase += dt * b.speed;
      const bx = b.centerX + Math.cos(b.phase) * b.radius;
      const bz = b.centerZ + Math.sin(b.phase) * b.radius;
      b.group.position.set(bx, -0.22 + Math.sin(this.elapsed * 2 + b.phase) * 0.04, bz);
      b.group.rotation.y = -b.phase;
    }

    for (const fish of this.world.fishes) {
      fish.phase += dt * fish.speed;
      const fx = fish.centerX + Math.cos(fish.phase) * fish.radius;
      const fz = fish.centerZ + Math.sin(fish.phase) * fish.radius;
      const jumpWave = this.activeActivity === 'fishing' ? Math.max(0, Math.sin(this.elapsed * 2.2 + fish.phase * 3)) * 0.14 : 0;
      fish.group.position.set(fx, fish.depthY + Math.sin(this.elapsed * 3.1 + fish.phase) * 0.04 + jumpWave, fz);
      fish.group.rotation.y = -fish.phase;
      fish.tail.rotation.y = Math.sin(this.elapsed * 14 + fish.phase) * 0.45;
    }

    // Animate Flying Birds
    for (const bird of this.world.birds) {
      const a = this.elapsed * bird.speed + bird.phase;
      bird.group.position.set(
        bird.center.x + Math.cos(a) * bird.radius,
        bird.center.y + Math.sin(a * 2) * 0.7,
        bird.center.z + Math.sin(a) * bird.radius,
      );
      bird.group.rotation.y = -a;
      const flap = Math.sin(this.elapsed * 11 + bird.phase) * 0.65;
      bird.leftWing.rotation.z = flap;
      bird.rightWing.rotation.z = -flap;
    }

    // Animate Road Vehicles + Express Train (with Flyover elevation & signal phase braking!)
    const sigCycle = this.elapsed % 12;
    const nsGreen = sigCycle < 5.2;
    const ewGreen = sigCycle >= 6.0 && sigCycle < 11.2;
    const emergencyFlip = Math.sin(this.elapsed * 14) > 0;
    const blinkerOn = Math.sin(this.elapsed * 6.5) > 0.25;

    for (const v of this.world.vehicles) {
      let speedFactor = 1;
      if (v.kind === 'road') {
        const curX = v.centerX + Math.sin(v.phase) * v.pathRadiusX;
        const curZ = v.centerZ + Math.cos(v.phase) * v.pathRadiusZ;
        if (Math.abs(v.centerX - 7.0) < 1.5 && !nsGreen && Math.abs(curZ + 20.5) < 4.5 && Math.abs(curZ + 20.5) > 1.8) {
          speedFactor = 0.08; // Pause politely near NS signal red
        } else if (Math.abs(v.centerZ + 20.5) < 1.5 && !ewGreen && Math.abs(curX - 7.0) < 4.5 && Math.abs(curX - 7.0) > 1.8) {
          speedFactor = 0.08; // Pause politely near EW signal red
        }
      }

      v.phase += dt * v.speed * speedFactor;
      const t = v.phase;
      if (v.kind === 'train') {
        const x = Math.sin(t) * v.pathRadiusX;
        const dx = Math.cos(t) * v.pathRadiusX * v.speed;
        v.group.position.set(x, 0.25, v.centerZ);
        v.group.rotation.y = dx >= 0 ? Math.PI / 2 : -Math.PI / 2;
      } else {
        const x = v.centerX + Math.sin(t) * v.pathRadiusX;
        const z = v.centerZ + Math.cos(t) * v.pathRadiusZ;
        const dx = Math.cos(t) * v.pathRadiusX * v.speed;
        const dz = -Math.sin(t) * v.pathRadiusZ * v.speed;
        const surfY = surfaceHeightAt(x, z);
        v.group.position.set(x, surfY + 0.04, z);
        v.group.rotation.y = Math.atan2(dx, dz);
        const wheelSpin = dt * 6.5 * speedFactor;
        for (const wMesh of v.wheels) wMesh.rotation.x += wheelSpin;
        if (v.emergencyMats && v.emergencyMats.length >= 2) {
          v.emergencyMats[0].emissiveIntensity = emergencyFlip ? 2.6 : 0.25;
          v.emergencyMats[1].emissiveIntensity = emergencyFlip ? 0.25 : 2.6;
        }
        if (v.indicatorMats) {
          const indGlow = speedFactor < 0.3 && blinkerOn ? 1.8 : 0.15;
          for (const im of v.indicatorMats) im.emissiveIntensity = indGlow;
        }
      }
      const hlIntensity = isNight || effectiveEvening || isWinter || isFog || anyRain ? 2.4 : 0.35;
      for (const hl of v.headlights) {
        (hl.material as THREE.MeshStandardMaterial).emissiveIntensity = hlIntensity;
      }
    }
    const nightOrDusk = isNight || effectiveEvening;
    const heroHlIntensity = nightOrDusk || isWinter || isFog || anyRain || this.isDriving ? 2.6 : 0.4;
    for (const hl of this.world.heroCar.headlights) {
      (hl.material as THREE.MeshStandardMaterial).emissiveIntensity = heroHlIntensity;
    }
    this.world.heroCar.headlightBeams.visible = nightOrDusk || (this.isDriving && (isFog || anyRain || isNight || effectiveEvening));
    if (this.world.heroCar.emergencyMats.length >= 2) {
      this.world.heroCar.emergencyMats[0].emissiveIntensity = emergencyFlip ? 2.6 : 0.3;
      this.world.heroCar.emergencyMats[1].emissiveIntensity = emergencyFlip ? 0.3 : 2.6;
    }

    this.world.gtaProps.update(this.elapsed, dt, nightOrDusk);
    this.world.interiors.update(this.elapsed, dt);

    // Emit PUBG red flare smoke above the Airdrop Supply Crate
    this.flareEmitAcc += dt;
    if (this.flareEmitAcc >= 0.24) {
      this.flareEmitAcc = 0;
      const ap = this.world.gtaProps.airdropPos;
      this.spawnSmokePuff(
        ap.x + 0.75 + (Math.random() - 0.5) * 0.16,
        groundHeightAt(ap.x, ap.z) + 0.35,
        ap.z + 0.35 + (Math.random() - 0.5) * 0.16,
        0xef4444,
        (Math.random() - 0.5) * 0.35,
        1.75 + Math.random() * 0.45,
        (Math.random() - 0.5) * 0.25,
        0.45,
        2.1,
        1.5,
        0.52,
      );
    }

    const showBf = !isNight && !anyRain && !isWinter;
    for (const bf of this.world.butterflies) {
      bf.group.visible = showBf;
      if (showBf) {
        const t = this.elapsed * bf.speed + bf.phase;
        bf.group.position.set(
          bf.center.x + Math.cos(t) * bf.radius,
          bf.center.y + Math.sin(t * 2.1) * 0.45,
          bf.center.z + Math.sin(t * 0.8) * bf.radius,
        );
        const flap = Math.sin(this.elapsed * 18 + bf.phase) * 0.85;
        bf.leftWing.rotation.y = flap;
        bf.rightWing.rotation.y = -flap;
      }
    }

    if (this.world.fireflyMat.opacity > 0.02) {
      this.world.fireflies.rotation.y += dt * 0.04;
      this.world.fireflies.position.y = Math.sin(this.elapsed * 0.9) * 0.25;
    }

    if (this.world.rainMat.opacity > 0.02) {
      const rp = this.world.rainPoints.geometry.attributes.position as THREE.BufferAttribute;
      const fallSpeed = isHeavyRain || isStorm ? 21.0 : 14.5;
      for (let i = 0; i < rp.count; i++) {
        let y = rp.getY(i) - dt * fallSpeed;
        if (y < -0.5) y = 17.5;
        rp.setY(i, y);
      }
      rp.needsUpdate = true;
    }

    if (this.world.snowMat.opacity > 0.02) {
      const sp = this.world.snowPoints.geometry.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < sp.count; i++) {
        let x = sp.getX(i) + Math.sin(this.elapsed * 1.4 + i) * dt * 0.6;
        let y = sp.getY(i) - dt * 2.0;
        if (y < 0.1) y = 19.5;
        if (x > 30) x = -30;
        if (x < -30) x = 30;
        sp.setX(i, x);
        sp.setY(i, y);
      }
      sp.needsUpdate = true;
    }

    if (this.world.petalsMat.opacity > 0.02) {
      const pp = this.world.petalsPoints.geometry.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < pp.count; i++) {
        let x = pp.getX(i) + dt * 1.9;
        let y = pp.getY(i) - dt * 0.55;
        if (x > 22) x = -22;
        if (y < 0.2) y = 9.5;
        pp.setX(i, x);
        pp.setY(i, y);
      }
      pp.needsUpdate = true;
    }
  }

  private applyFreeCameraKeys(dt: number) {
    if (this.exploreActive || this.pressedKeys.size === 0 || this.isTitleMode) return;
    const speed = 14 * dt;
    this.camera.getWorldDirection(_forward);
    _forward.y = 0;
    if (_forward.lengthSq() > 0.0001) _forward.normalize();
    _right.crossVectors(_forward, THREE.Object3D.DEFAULT_UP).normalize();

    let moved = false;
    if (this.pressedKeys.has('w') || this.pressedKeys.has('arrowup')) {
      this.camera.position.addScaledVector(_forward, speed);
      this.controls.target.addScaledVector(_forward, speed);
      moved = true;
    }
    if (this.pressedKeys.has('s') || this.pressedKeys.has('arrowdown')) {
      this.camera.position.addScaledVector(_forward, -speed);
      this.controls.target.addScaledVector(_forward, -speed);
      moved = true;
    }
    if (this.pressedKeys.has('a') || this.pressedKeys.has('arrowleft')) {
      this.camera.position.addScaledVector(_right, -speed);
      this.controls.target.addScaledVector(_right, -speed);
      moved = true;
    }
    if (this.pressedKeys.has('d') || this.pressedKeys.has('arrowright')) {
      this.camera.position.addScaledVector(_right, speed);
      this.controls.target.addScaledVector(_right, speed);
      moved = true;
    }
    if (moved) {
      this.activeCameraMode = 'free';
      this.cameraGoalPos = null;
      this.cameraGoalTarget = null;
      this.followCharacter = null;
    }
  }

  private checkOrbPickups(px: number, pz: number) {
    for (const orb of this.world.gtaProps.orbs) {
      if (orb.cooldown <= 0 && Math.hypot(px - orb.x, pz - orb.z) < 2.1) {
        orb.cooldown = 18;
        orb.mesh.visible = false;
        this.nitroFuel = Math.min(100, this.nitroFuel + 45);
        this.stamina = Math.min(100, this.stamina + 45);
        this.scorePts += 50;
        this.callbacks.onPickup?.(50);
      }
    }
  }

  private updateExploreGameplay(dt: number) {
    if (!this.exploreActive || this.isTitleMode) return;

    const inForward =
      (this.pressedKeys.has('w') || this.pressedKeys.has('arrowup') ? 1 : 0) -
      (this.pressedKeys.has('s') || this.pressedKeys.has('arrowdown') ? 1 : 0) +
      this.touchMoveY;
    const inRight =
      (this.pressedKeys.has('d') || this.pressedKeys.has('arrowright') ? 1 : 0) -
      (this.pressedKeys.has('a') || this.pressedKeys.has('arrowleft') ? 1 : 0) +
      this.touchMoveX;
    const wantsSprintOrBoost = this.pressedKeys.has('shift') || this.touchSprint || this.touchBoost;

    if (this.isDriving) {
      let throttle = THREE.MathUtils.clamp(inForward, -1, 1);
      let steerIn = THREE.MathUtils.clamp(-inRight, -1, 1);
      if (Math.abs(inForward) > 0.08 || Math.abs(inRight) > 0.08) {
        this.autoDriveTarget = null;
      } else if (this.autoDriveTarget) {
        const carPos = this.world.heroCar.group.position;
        const dxGoal = this.autoDriveTarget.x - carPos.x;
        const dzGoal = this.autoDriveTarget.z - carPos.z;
        const distGoal = Math.hypot(dxGoal, dzGoal);
        if (distGoal <= 3.6) {
          const arrivedZone = this.autoDriveDestZone;
          const arriveCb = this.autoDriveOnArrive;
          this.autoDriveTarget = null;
          this.autoDriveDestZone = null;
          this.autoDriveOnArrive = null;
          this.carSpeed = 0;
          this.toggleDriveCar();
          if (arrivedZone) arriveCb?.(arrivedZone);
          return;
        }
        const desiredYaw = Math.atan2(dxGoal, dzGoal);
        let diff = desiredYaw - this.carHeading;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        steerIn = THREE.MathUtils.clamp(diff * 1.4, -1, 1);
        throttle = distGoal > 9 ? 0.72 : 0.42;
      }
      const canBoost = wantsSprintOrBoost && throttle > 0.1 && this.nitroFuel > 3;
      this.isBoosting = canBoost;
      if (canBoost) {
        this.nitroFuel = Math.max(0, this.nitroFuel - 26 * dt);
      } else {
        this.nitroFuel = Math.min(100, this.nitroFuel + 9 * dt);
      }

      const isTractorNow = this.currentHeroVariant === 'tractor';
      const maxForward = isTractorNow ? (canBoost ? 18.0 : 13.5) : canBoost ? 29.5 : 19.5;
      const maxReverse = isTractorNow ? -5.8 : -7.8;
      const accel = isTractorNow ? (canBoost ? 18.0 : 12.5) : canBoost ? 28.0 : 16.5;

      if (Math.abs(throttle) > 0.05) {
        this.carSpeed += throttle * accel * dt;
      } else {
        this.carSpeed *= Math.exp(-2.6 * dt);
      }
      this.carSpeed = THREE.MathUtils.clamp(this.carSpeed, maxReverse, maxForward);
      this.carSteer = THREE.MathUtils.damp(this.carSteer, steerIn * 0.48, 10, dt);

      const speedTurnFactor = Math.min(1, Math.abs(this.carSpeed) / 3.2) * (this.carSpeed >= 0 ? 1 : -1);
      this.carHeading += this.carSteer * 2.4 * speedTurnFactor * dt;

      const car = this.world.heroCar;
      let nx = car.group.position.x + Math.sin(this.carHeading) * this.carSpeed * dt;
      let nz = car.group.position.z + Math.cos(this.carHeading) * this.carSpeed * dt;
      const resolved = resolveWorldCollision(nx, nz, 1.35);
      if (Math.hypot(resolved.x - nx, resolved.z - nz) > 0.02) {
        this.carSpeed *= 0.45; // wall/building scrape damping
      }
      nx = resolved.x;
      nz = resolved.z;

      // Soft traffic bumper interaction
      for (const v of this.world.vehicles) {
        if (!v.group.visible || v.kind === 'train') continue;
        const dx = nx - v.group.position.x;
        const dz = nz - v.group.position.z;
        const dist = Math.hypot(dx, dz);
        if (dist < 2.6 && dist > 0.01) {
          const push = (2.6 - dist) / dist;
          nx += dx * push;
          nz += dz * push;
          this.carSpeed *= -0.25;
          this.callbacks.onHorn?.();
        }
      }

      // Check Stunt Jump Ramps elevation + Flyover surface + airborne launch
      let surfaceY = surfaceHeightAt(nx, nz) + 0.04;
      let rampPitch = 0;
      for (const ramp of this.world.gtaProps.ramps) {
        const dx = Math.abs(nx - ramp.x);
        const dz = nz - ramp.z;
        if (dx < ramp.width * 0.55 && Math.abs(dz) <= ramp.length * 0.5) {
          const tRamp = THREE.MathUtils.clamp((ramp.length * 0.5 - dz) / ramp.length, 0, 1);
          const rampTop = groundHeightAt(ramp.x, ramp.z) + tRamp * ramp.height + 0.06;
          if (rampTop > surfaceY) {
            surfaceY = rampTop;
            rampPitch = -0.26;
          }
          // Launch at top lip if moving fast!
          if (tRamp > 0.86 && !this.carAirborne && Math.abs(this.carSpeed) > 10.5) {
            this.carVelY = Math.min(9.5, Math.abs(this.carSpeed) * 0.34);
            this.carAirborne = true;
            this.scorePts += 150;
            this.callbacks.onStunt?.(150);
          }
        }
      }

      if (this.carY <= surfaceY && this.carVelY <= 0) {
        if (this.carAirborne) {
          this.carAirborne = false;
          this.smokeEmitAcc = 0.2;
        }
        this.carY = THREE.MathUtils.damp(this.carY, surfaceY, 18, dt);
        this.carVelY = 0;
      } else {
        this.carAirborne = true;
        this.carVelY -= 19.5 * dt;
        this.carY += this.carVelY * dt;
        if (this.carY <= surfaceY) {
          this.carY = surfaceY;
          this.carVelY = 0;
          this.carAirborne = false;
        }
      }

      const prevX = car.group.position.x;
      const prevZ = car.group.position.z;
      car.group.position.set(nx, this.carY, nz);
      car.group.rotation.y = this.carHeading;
      const targetPitch = this.carAirborne ? THREE.MathUtils.clamp(-this.carVelY * 0.045, -0.35, 0.28) : rampPitch;
      car.group.rotation.x = THREE.MathUtils.damp(car.group.rotation.x, targetPitch, 9, dt);
      car.group.rotation.z = THREE.MathUtils.damp(
        car.group.rotation.z,
        -this.carSteer * Math.min(1, Math.abs(this.carSpeed) / 10) * 0.085,
        8,
        dt,
      );

      for (const wMesh of car.wheels) {
        wMesh.rotation.x += this.carSpeed * dt * 2.6;
      }
      for (const fw of car.frontWheels) {
        fw.rotation.y = this.carSteer;
      }
      const braking = throttle < -0.1 || (Math.abs(this.carSpeed) > 2 && throttle === 0);
      for (const tlMat of car.taillightMats) {
        tlMat.emissiveIntensity = braking ? 2.6 : 0.65;
      }
      for (const fl of car.nitroFlames) {
        fl.visible = canBoost;
        if (canBoost) {
          fl.scale.setScalar(0.85 + Math.sin(this.elapsed * 45) * 0.2);
        }
      }

      // Drift / Skid / Nitro Tire Dust Particles
      this.smokeEmitAcc += dt;
      const isDrifting = Math.abs(this.carSpeed) > 9 && Math.abs(this.carSteer) > 0.26 && !this.carAirborne;
      if ((isDrifting || canBoost) && this.smokeEmitAcc >= 0.07) {
        this.smokeEmitAcc = 0;
        const backX = nx - Math.sin(this.carHeading) * 1.45;
        const backZ = nz - Math.cos(this.carHeading) * 1.45;
        this.spawnSmokePuff(
          backX + (Math.random() - 0.5) * 0.7,
          this.carY + 0.24,
          backZ + (Math.random() - 0.5) * 0.7,
          canBoost ? 0xbae6fd : 0xd6d3d1,
          (Math.random() - 0.5) * 0.5,
          0.65,
          (Math.random() - 0.5) * 0.5,
          0.35,
          1.15,
          0.55,
          0.38,
        );
      }

      this.checkOrbPickups(nx, nz);

      this.motka.position.set(nx, 0, nz);
      this.motka.targetPos.set(nx, 0, nz);
      this.motki.position.set(nx, 0, nz);
      this.motki.targetPos.set(nx, 0, nz);
      for (const rig of [this.motka, this.motki]) {
        rig.isExternallyMoving = false;
        rig.jumpY = 0;
        rig.yOffset = 0;
        rig.targetYOffset = 0;
        rig.desiredFloorY = 0;
      }

      // Chase camera + dynamic speed FOV
      const targetFov = this.baseFov + Math.min(12, (Math.abs(this.carSpeed) / 29.5) * 12);
      if (Math.abs(this.camera.fov - targetFov) > 0.05) {
        this.camera.fov = THREE.MathUtils.damp(this.camera.fov, targetFov, 5, dt);
        this.camera.updateProjectionMatrix();
      }
      _vB.set(nx, this.carY + 1.25, nz);
      const dxCam = nx - prevX;
      const dzCam = nz - prevZ;
      this.camera.position.x += dxCam;
      this.camera.position.z += dzCam;
      const chasePos = _vA.set(
        nx - Math.sin(this.carHeading) * (canBoost ? 7.1 : 6.4),
        this.carY + 2.85,
        nz - Math.cos(this.carHeading) * (canBoost ? 7.1 : 6.4),
      );
      this.camera.position.lerp(chasePos, 1 - Math.exp(-3.4 * dt));
      this.controls.target.lerp(_vB, 1 - Math.exp(-9.0 * dt));
      return;
    }

    this.isBoosting = false;
    for (const fl of this.world.heroCar.nitroFlames) fl.visible = false;

    // Foot exploration mode (GTA 5 / PUBG third-person walk, sprint & jump)
    if (Math.abs(this.camera.fov - this.baseFov) > 0.08) {
      this.camera.fov = THREE.MathUtils.damp(this.camera.fov, this.baseFov, 6, dt);
      this.camera.updateProjectionMatrix();
    }

    const inputMag = Math.min(1, Math.hypot(inForward, inRight));
    const sprinting = wantsSprintOrBoost && inputMag > 0.15 && this.stamina > 4;
    if (sprinting) {
      this.stamina = Math.max(0, this.stamina - 22 * dt);
    } else {
      this.stamina = Math.min(100, this.stamina + 16 * dt);
    }

    this.motka.isExternallyMoving = inputMag > 0.08;
    if (inputMag > 0.08) {
      this.camera.getWorldDirection(_forward);
      _forward.y = 0;
      if (_forward.lengthSq() > 0.0001) _forward.normalize();
      _right.crossVectors(_forward, THREE.Object3D.DEFAULT_UP).normalize();

      const moveDirX = _forward.x * inForward + _right.x * inRight;
      const moveDirZ = _forward.z * inForward + _right.z * inRight;
      const len = Math.hypot(moveDirX, moveDirZ) || 1;
      const nxDir = moveDirX / len;
      const nzDir = moveDirZ / len;

      const speed = (sprinting ? 6.8 : 3.9) * this.walkSpeedScale;
      const rawX = this.motka.position.x + nxDir * speed * dt;
      const rawZ = this.motka.position.z + nzDir * speed * dt;
      const resolved = resolveWorldCollision(rawX, rawZ, 0.55);
      const newX = resolved.x;
      const newZ = resolved.z;
      const moveDeltaX = newX - this.motka.position.x;
      const moveDeltaZ = newZ - this.motka.position.z;

      this.motka.position.set(newX, 0, newZ);
      this.motka.targetPos.set(newX, 0, newZ);
      this.motka.targetYaw = Math.atan2(nxDir, nzDir);
      this.motka.walkPhase += dt * (sprinting ? 14.5 : 9.5);
      this.motka.isSitting = false;

      if (sprinting && this.playerJumpY <= 0.05) {
        this.smokeEmitAcc += dt;
        if (this.smokeEmitAcc >= 0.14) {
          this.smokeEmitAcc = 0;
          this.spawnSmokePuff(
            newX,
            surfaceHeightAt(newX, newZ) + 0.14,
            newZ,
            0xd6ccc2,
            -nxDir * 0.4,
            0.45,
            -nzDir * 0.4,
            0.22,
            0.65,
            0.42,
            0.3,
          );
        }
      }

      this.checkOrbPickups(newX, newZ);

      this.camera.position.x += moveDeltaX;
      this.camera.position.z += moveDeltaZ;
      this.controls.target.x += moveDeltaX;
      this.controls.target.z += moveDeltaZ;

      // Motki cheerfully trails ~2.4m behind/beside Motka when exploring!
      const sep = Math.hypot(this.motki.position.x - newX, this.motki.position.z - newZ);
      if (sep > 3.2) {
        this.motki.targetPos.set(newX - nxDir * 1.9 + nzDir * 0.9, 0, newZ - nzDir * 1.9 - nxDir * 0.9);
        this.motki.isSitting = false;
        this.motki.desiredFloorY = 0;
        this.motki.targetYOffset = 0;
      }
    }

    // Jump gravity physics
    if (this.playerJumpY > 0 || this.playerVelY !== 0) {
      this.playerJumpY += this.playerVelY * dt;
      this.playerVelY -= 20.5 * dt;
      if (this.playerJumpY <= 0) {
        this.playerJumpY = 0;
        this.playerVelY = 0;
      }
    }
    this.motka.jumpY = this.playerJumpY;
    this.motka.yOffset = 0;
    this.motka.targetYOffset = 0;

    const gy = surfaceHeightAt(this.motka.position.x, this.motka.position.z) + this.playerJumpY * 0.35;
    _vB.set(this.motka.position.x, gy + 1.32, this.motka.position.z);
    this.controls.target.lerp(_vB, 1 - Math.exp(-10 * dt));
  }

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private tick = () => {
    if (this.disposed) return;

    const now = performance.now();
    const rawDt = (now - this.lastTime) / 1000;
    this.lastTime = now;
    const dt = Math.min(Math.max(rawDt, 0.001), 0.05);
    this.elapsed += dt;

    this.world.waterUniforms.uTime.value = this.elapsed;

    const lip = this.lipSyncGetter();
    for (const id of ['motka', 'motki', 'choco', 'jaggu'] as const) {
      const rig = this.getRig(id);
      rig.isTalking = lip.speaker === id;
      rig.lipSync = lip.speaker === id ? lip.level : 0;
      rig.lipOpenness = lip.speaker === id ? (lip.openness ?? lip.level) : 0;
      rig.lipWidth = lip.speaker === id ? (lip.width ?? 1) : 1;
      if (id === 'motka' && rig.isProposing && this.elapsed > this.proposeUntil && this.activeActivity !== 'propose') {
        rig.isProposing = false;
      }
    }

    const lookMotka =
      this.activeActivity === 'photo_shoot' ? this.camera.position : this.motki.position;
    const lookMotki =
      this.activeActivity === 'photo_shoot' ? this.camera.position : this.motka.position;
    const lookChoco =
      this.activeActivity === 'photo_shoot' ? this.camera.position : this.jaggu.position;
    const lookJaggu =
      this.activeActivity === 'photo_shoot' ? this.camera.position : this.choco.position;

    const isRaining =
      this.weather === 'rain' ||
      this.weather === 'light_rain' ||
      this.weather === 'heavy_rain' ||
      this.weather === 'thunderstorm';

    const moveDt = this.worldPaused ? 0 : Math.min(dt * this.walkSpeedScale, 0.08);
    if (!this.worldPaused) {
      this.updateExploreGameplay(dt);
      // Continuous Voice Follow Mode steering per character
      for (const id of ['motka', 'motki', 'choco', 'jaggu'] as const) {
        const fMode = this.followModeByChar[id];
        if (fMode === 'none' || this.isDriving) continue;
        const rig = this.getRig(id);
        const side = id === 'motka' ? -0.95 : id === 'motki' ? 0.95 : id === 'choco' ? -1.85 : 1.85;
        let goalX = this.controls.target.x + side;
        let goalZ = this.controls.target.z + 1.3;
        if (fMode === 'companion' || (this.exploreActive && id === 'motki')) {
          goalX = this.motka.position.x + (id === 'motki' ? 1.45 : id === 'choco' ? -1.6 : 2.1);
          goalZ = this.motka.position.z + 1.15;
        }
        const dist = Math.hypot(goalX - rig.position.x, goalZ - rig.position.z);
        if (dist > 1.8) {
          const resolved = resolveWorldCollision(goalX, goalZ, 0.55);
          rig.targetPos.set(resolved.x, 0, resolved.z);
          rig.desiredFloorY = 0;
          rig.targetYOffset = 0;
          rig.isSitting = false;
          rig.isLyingDown = false;
        }
      }
    }
    if (!this.exploreActive || this.isTitleMode) {
      this.motka.isExternallyMoving = false;
      this.motki.isExternallyMoving = false;
      this.choco.isExternallyMoving = false;
      this.jaggu.isExternallyMoving = false;
    }

    const isRidingMela =
      !this.worldPaused &&
      !this.exploreActive &&
      !this.isTitleMode &&
      !this.isDriving &&
      this.activeActivity === 'mela_ride' &&
      this.activeZone === 'amusement_park';

    const isAirplaneTour =
      !this.worldPaused &&
      !this.exploreActive &&
      !this.isTitleMode &&
      !this.isDriving &&
      this.activeActivity === 'airplane_tour';

    const isSpaceGalaxy =
      !this.worldPaused &&
      !this.exploreActive &&
      !this.isTitleMode &&
      !this.isDriving &&
      this.activeActivity === 'space_galaxy';

    this.world.flightSpace.setSpaceVisible(isSpaceGalaxy || this.activeCameraMode === 'space_cam');

    if (isSpaceGalaxy || this.activeCameraMode === 'space_cam') {
      this.world.flightSpace.updateSpaceRocket(
        this.worldPaused ? 0 : dt,
        this.elapsed,
        this.flightControl,
        this.flightSeatsTmp,
        this.flightCamPosTmp,
        this.flightCamTargetTmp,
        this.flightTelemetry,
      );
    } else {
      this.world.flightSpace.updateAirplane(
        this.worldPaused ? 0 : dt,
        this.elapsed,
        this.flightControl,
        this.flightSeatsTmp,
        this.flightCamPosTmp,
        this.flightCamTargetTmp,
        this.flightTelemetry,
      );
    }

    const melaSeatSlotByChar: Record<CharacterId, number> =
      this.activeMelaRide === 'dragon'
        ? { motka: 2, motki: 3, choco: 0, jaggu: 4 }
        : this.activeMelaRide === 'carousel'
        ? { motka: 4, motki: 2, choco: 3, jaggu: 0 }
        : { motka: 0, motki: 1, choco: 2, jaggu: 3 };

    const activeMelaRiders = new Map<CharacterId, { x: number; y: number; z: number; yaw: number }>();

    // Per-character voice-command jump physics & wave timers (works in ALL modes)
    const charList: CharacterId[] = ['motka', 'motki', 'choco', 'jaggu'];
    for (let idx = 0; idx < charList.length; idx++) {
      const id = charList[idx];
      const rig = this.getRig(id);
      const js = this.charJumpState[id];
      if (!this.worldPaused && (js.y > 0 || js.vy !== 0)) {
        js.y += js.vy * dt;
        js.vy -= 20.5 * dt;
        if (js.y <= 0) {
          js.y = 0;
          js.vy = 0;
        }
      }
      rig.jumpY = id === 'motka' && this.exploreActive ? Math.max(this.playerJumpY, js.y) : js.y;
      rig.isWaving = this.elapsed < this.charWaveUntil[id];

      if (isAirplaneTour || isSpaceGalaxy) {
        const seat = this.flightSeatsTmp[idx];
        const gY = surfaceHeightAt(seat.x, seat.z);
        const seatOff = Math.max(0, seat.y - gY);
        rig.position.set(seat.x, 0, seat.z);
        rig.targetPos.set(seat.x, 0, seat.z);
        rig.yOffset = seatOff;
        rig.targetYOffset = seatOff;
        rig.isSitting = true;
        rig.isLyingDown = false;
        rig.facingYaw = seat.yaw;
        rig.emotion = 'Excited';
        activeMelaRiders.set(id, { x: seat.x, y: seat.y, z: seat.z, yaw: seat.yaw });
      } else if (isRidingMela) {
        const seatYaw = this.world.interiors.getMelaSeatPose(melaSeatSlotByChar[id], this.melaSeatTmp);
        const sx = this.melaSeatTmp.x;
        const sy = this.melaSeatTmp.y;
        const sz = this.melaSeatTmp.z;
        const gY = surfaceHeightAt(sx, sz);
        const seatOff = Math.max(0, sy - gY);
        rig.position.set(sx, 0, sz);
        rig.targetPos.set(sx, 0, sz);
        rig.yOffset = seatOff;
        rig.targetYOffset = seatOff;
        rig.isSitting = true;
        rig.isLyingDown = false;
        rig.facingYaw = seatYaw;
        rig.emotion = 'Excited';
        activeMelaRiders.set(id, { x: sx, y: sy, z: sz, yaw: seatYaw });
      } else {
        const insideVilla =
          !this.exploreActive && !this.isTitleMode && this.isInsideVilla(rig.position.x, rig.position.z);
        if (insideVilla && rig.desiredFloorY > 0) {
          rig.targetYOffset = rig.desiredFloorY;
        } else {
          rig.targetYOffset = 0;
          if (!insideVilla && rig.yOffset !== 0) {
            rig.yOffset = 0;
          }
        }
      }
    }
    this.motka.update(
      moveDt,
      this.elapsed,
      surfaceHeightAt(this.motka.position.x, this.motka.position.z),
      isRaining,
      this.exploreActive ? null : lookMotka,
    );
    this.motki.update(
      moveDt,
      this.elapsed,
      surfaceHeightAt(this.motki.position.x, this.motki.position.z),
      isRaining,
      lookMotki,
    );
    this.choco.update(
      moveDt,
      this.elapsed,
      surfaceHeightAt(this.choco.position.x, this.choco.position.z),
      isRaining,
      lookChoco,
    );
    this.jaggu.update(
      moveDt,
      this.elapsed,
      surfaceHeightAt(this.jaggu.position.x, this.jaggu.position.z),
      isRaining,
      lookJaggu,
    );

    if (activeMelaRiders.size > 0) {
      for (const [id, seat] of activeMelaRiders) {
        const rig = this.getRig(id);
        rig.root.position.set(seat.x, seat.y, seat.z);
        rig.root.rotation.y = seat.yaw;
      }
    }

    // Update Local Customizable Player Avatar & Remote Multiplayer Player Avatars
    if (!this.isTitleMode && this.localAvatarVisible) {
      const followAngle = this.motka.facingYaw + 2.35;
      const desiredX = this.isDriving
        ? this.world.heroCar.group.position.x
        : this.motka.position.x + Math.sin(followAngle) * 1.95;
      const desiredZ = this.isDriving
        ? this.world.heroCar.group.position.z
        : this.motka.position.z + Math.cos(followAngle) * 1.95;
      this.localAvatar.targetPos.set(desiredX, 0, desiredZ);
      this.localAvatar.isDriving = this.isDriving;
      this.localAvatar.isSpeaking = this.localVoiceSpeaking;
      this.localAvatar.lipOpenness = this.localVoiceSpeaking ? 0.65 + Math.sin(this.elapsed * 14) * 0.25 : 0;
      this.localAvatar.update(
        moveDt,
        this.elapsed,
        surfaceHeightAt(this.localAvatar.position.x, this.localAvatar.position.z),
        true,
      );
      this.localAvatar.root.visible = !this.isDriving;
    } else {
      this.localAvatar.root.visible = false;
    }

    for (const [cid, remoteRig] of this.remoteAvatars.entries()) {
      remoteRig.isSpeaking = remoteRig.isSpeaking || this.speakingPeers.has(cid);
      remoteRig.update(
        moveDt,
        this.elapsed,
        surfaceHeightAt(remoteRig.position.x, remoteRig.position.z),
      );
    }

    if (!this.worldPaused) {
      this.world.realism.update(this.elapsed);
      this.world.citizens.update(
        dt,
        this.elapsed,
        isRaining,
        this.walkSpeedScale,
        surfaceHeightAt,
        this.timeOfDay,
      );
      this.world.pets.update(
        dt,
        this.elapsed,
        this.motka.position,
        this.motki.position,
        surfaceHeightAt,
        isRaining || this.timeOfDay === 'night',
      );
    }

    for (const p of this.particles) {
      if (!p.active) continue;
      p.age += dt;
      if (p.age >= p.life) {
        p.active = false;
        p.sprite.visible = false;
        continue;
      }
      p.sprite.position.addScaledVector(p.vel, dt);
      const t = p.age / p.life;
      p.sprite.material.opacity = t < 0.2 ? t / 0.2 : 1 - (t - 0.2) / 0.8;
    }

    for (const sp of this.smokeParticles) {
      if (!sp.active) continue;
      sp.age += dt;
      if (sp.age >= sp.life) {
        sp.active = false;
        sp.sprite.visible = false;
        continue;
      }
      sp.sprite.position.addScaledVector(sp.vel, dt);
      const t = sp.age / sp.life;
      const sc = THREE.MathUtils.lerp(sp.startScale, sp.endScale, t);
      sp.sprite.scale.set(sc, sc, 1);
      sp.sprite.material.opacity = sp.maxAlpha * (1 - t);
    }

    if (!this.worldPaused) {
      this.updateAtmosphere(dt);
    }
    this.applyFreeCameraKeys(dt);

    // 8-Mode Professional Camera Choreography (paused when user is actively exploring/driving!)
    if (!this.exploreActive) {
    const midX = (this.motka.position.x + this.motki.position.x) * 0.5;
    const midZ = (this.motka.position.z + this.motki.position.z) * 0.5;
    const midYOff = (this.motka.yOffset + this.motki.yOffset) * 0.5;
    const midGy = surfaceHeightAt(midX, midZ) + midYOff;

    if (this.isTitleMode) {
      const orbitA = Math.sin(this.elapsed * 0.14) * 0.42;
      _vA.set(Math.sin(orbitA) * 7.4, 3.05 + Math.sin(this.elapsed * 0.22) * 0.2, 6.8 + Math.cos(orbitA) * 1.4);
      _vB.set(0.0, 1.35, 1.3);
      this.camera.position.lerp(_vA, 1 - Math.exp(-2.2 * dt));
      this.controls.target.lerp(_vB, 1 - Math.exp(-2.2 * dt));
    } else if (
      this.activeCameraMode === 'airplane_cam' ||
      this.activeCameraMode === 'space_cam' ||
      this.activeActivity === 'airplane_tour' ||
      this.activeActivity === 'space_galaxy'
    ) {
      this.camera.position.lerp(this.flightCamPosTmp, 1 - Math.exp(-3.4 * dt));
      this.controls.target.lerp(this.flightCamTargetTmp, 1 - Math.exp(-4.2 * dt));
    } else if (this.activeCameraMode === 'first_person') {
      const eyeY = surfaceHeightAt(this.motka.position.x, this.motka.position.z) + this.motka.yOffset + 1.48;
      _vA.set(this.motka.position.x, eyeY, this.motka.position.z + 0.15);
      _vB.set(this.motki.position.x, surfaceHeightAt(this.motki.position.x, this.motki.position.z) + this.motki.yOffset + 1.32, this.motki.position.z);
      this.camera.position.lerp(_vA, 1 - Math.exp(-5 * dt));
      this.controls.target.lerp(_vB, 1 - Math.exp(-5 * dt));
    } else if (this.activeCameraMode === 'third_person') {
      const yaw = this.motka.facingYaw;
      _vB.set(midX, midGy + 1.35, midZ);
      _vA.set(midX - Math.sin(yaw) * 4.4, midGy + 2.4, midZ - Math.cos(yaw) * 4.4);
      this.camera.position.lerp(_vA, 1 - Math.exp(-4 * dt));
      this.controls.target.lerp(_vB, 1 - Math.exp(-4.5 * dt));
    } else if (this.activeCameraMode === 'cinematic') {
      const a = this.elapsed * 0.22;
      _vB.set(midX, midGy + 1.25, midZ);
      _vA.set(midX + Math.sin(a) * 8.2, midGy + 3.4 + Math.sin(a * 0.7) * 0.9, midZ + Math.cos(a) * 8.2);
      this.camera.position.lerp(_vA, 1 - Math.exp(-1.6 * dt));
      this.controls.target.lerp(_vB, 1 - Math.exp(-2.2 * dt));
    } else if (this.activeCameraMode === 'movie') {
      const speakerRig = lip.speaker ? this.getRig(lip.speaker) : null;
      const targetX = speakerRig ? THREE.MathUtils.lerp(midX, speakerRig.position.x, 0.45) : midX;
      const targetZ = speakerRig ? THREE.MathUtils.lerp(midZ, speakerRig.position.z, 0.45) : midZ;
      const gy = surfaceHeightAt(targetX, targetZ) + midYOff;
      const angle = Math.sin(this.elapsed * 0.16) * 0.72 + (lip.speaker === 'motka' ? 0.22 : lip.speaker === 'motki' ? -0.22 : 0);
      const radius = speakerRig ? 4.4 : 6.0;
      const camH = speakerRig ? 2.15 : 2.95 + Math.sin(this.elapsed * 0.24) * 0.35;
      _vB.set(targetX, gy + 1.28, targetZ);
      _vA.set(targetX + Math.sin(angle) * radius, gy + camH, targetZ + Math.cos(angle) * radius);
      this.camera.position.lerp(_vA, 1 - Math.exp(-1.7 * dt));
      this.controls.target.lerp(_vB, 1 - Math.exp(-2.4 * dt));
    } else if (this.activeCameraMode === 'follow') {
      _vB.set(midX, midGy + 1.3, midZ);
      _vA.set(midX + 0.5, midGy + 2.75, midZ + 6.0);
      this.camera.position.lerp(_vA, 1 - Math.exp(-3.2 * dt));
      this.controls.target.lerp(_vB, 1 - Math.exp(-3.8 * dt));
    } else if (this.followCharacter) {
      const rig = this.getRig(this.followCharacter);
      const ry = surfaceHeightAt(rig.position.x, rig.position.z) + rig.yOffset;
      _vB.set(rig.position.x, ry + 1.25, rig.position.z);
      this.controls.target.lerp(_vB, 1 - Math.exp(-4 * dt));
      if (this.cameraGoalPos) {
        _vA.set(rig.position.x + (this.followCharacter === 'motka' || this.followCharacter === 'choco' ? 0.4 : -0.4), _vB.y + 0.85, rig.position.z + 3.6);
        this.camera.position.lerp(_vA, 1 - Math.exp(-4 * dt));
      }
    } else if (this.cameraGoalPos && this.cameraGoalTarget) {
      this.camera.position.lerp(this.cameraGoalPos, 1 - Math.exp(-3.8 * dt));
      this.controls.target.lerp(this.cameraGoalTarget, 1 - Math.exp(-3.8 * dt));
      if (this.camera.position.distanceTo(this.cameraGoalPos) < 0.08) {
        this.cameraGoalPos = null;
        this.cameraGoalTarget = null;
      }
    }
    }

    if (this.bokehPass) {
      this.bokehPass.enabled =
        !this.isSoftwareGl &&
        this.graphicsQuality === 'ultra' &&
        this.dofEnabled &&
        !this.batterySaver &&
        (this.activeCameraMode === 'movie' || this.activeCameraMode === 'cinematic');
    }

    this.controls.update();
    const useComposer =
      Boolean(this.composer) &&
      (this.bloomEnabled || Boolean(this.bokehPass?.enabled)) &&
      !this.isSoftwareGl &&
      !this.batterySaver &&
      (this.graphicsQuality === 'high' || this.graphicsQuality === 'ultra');
    if (useComposer && this.composer) {
      this.composer.render();
    } else {
      this.renderer.render(this.scene, this.camera);
    }

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else if (this.batterySaver || this.graphicsQuality === 'low') {
      this.frameId = window.setTimeout(() => {
        this.frameId = requestAnimationFrame(this.tick);
      }, 33);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  public dispose() {
    this.disposed = true;
    this.hdTexturesAbort?.abort();
    this.hdTexturesAbort = null;
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
    if (this.orientationTimer !== null) window.clearTimeout(this.orientationTimer);
    this.resizeObserver?.disconnect();
    window.removeEventListener('resize', this.onResizeBound);
    window.removeEventListener('orientationchange', this.onOrientationChangeBound);
    window.removeEventListener('keydown', this.onKeyDownBound);
    window.removeEventListener('keyup', this.onKeyUpBound);
    this.renderer.domElement.removeEventListener('pointerdown', this.onPointerDownBound);
    this.renderer.domElement.removeEventListener('pointerup', this.onPointerUpBound);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.onContextLostBound);
    this.controls.dispose();
    this.composer?.dispose();
    this.localAvatar.dispose();
    for (const remoteRig of this.remoteAvatars.values()) {
      remoteRig.dispose();
    }
    this.remoteAvatars.clear();
    this.world.dispose();
    this.textures.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentElement === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
