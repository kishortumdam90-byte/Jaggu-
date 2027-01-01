import * as THREE from 'three';
import type { HomeCustomConfig, ZoneId } from '../types/world';
import type { ProceduralTextures } from './textures';
import { buildLuxuryHouse } from './worldHouse';
import { buildMegaCityAndNature, type CityHandles } from './worldCity';
import { buildExpressTrain, buildRoadVehicle, buildSailBoat, type MovingRoadVehicle, type VehicleVariant } from './worldVehicles';
import { buildPublicCitizens, type CitizensHandle } from './worldCitizens';
import { buildWorldPets, type WorldPetsHandle } from './worldPets';
import { buildWorldRealismDetails, type RealismHandles } from './worldRealism';
import { buildGTAAndPUBGWorldProps, type GTAWorldPropsHandle } from './worldGTAProps';
import { buildWorldInteriorsAndV3Landmarks, type WorldInteriorsAndLandmarksHandles } from './worldInteriors';
import { buildSpaceAndFlight, type SpaceAndFlightHandles } from './worldSpaceAndFlight';

export const ZONE_POSITIONS: Record<
  ZoneId,
  {
    center: THREE.Vector3;
    motka: THREE.Vector3;
    motki: THREE.Vector3;
    yOffset?: number;
    sit?: boolean;
    label: string;
  }
> = {
  meadow: {
    center: new THREE.Vector3(0, 0, 1.2),
    motka: new THREE.Vector3(-1.05, 0, 1.4),
    motki: new THREE.Vector3(1.05, 0, 1.4),
    label: 'Daisy Meadow',
  },
  house: {
    center: new THREE.Vector3(-18.0, 0, -8.5),
    motka: new THREE.Vector3(-19.0, 0, -8.2),
    motki: new THREE.Vector3(-17.0, 0, -8.2),
    sit: true,
    label: 'Luxury Villa Porch',
  },
  house_living: {
    center: new THREE.Vector3(-20.4, 0, -12.6),
    motka: new THREE.Vector3(-21.2, 0, -12.6),
    motki: new THREE.Vector3(-19.6, 0, -12.6),
    yOffset: 0.28,
    sit: true,
    label: 'Villa Living Room',
  },
  house_kitchen: {
    center: new THREE.Vector3(-14.8, 0, -13.7),
    motka: new THREE.Vector3(-15.7, 0, -13.7),
    motki: new THREE.Vector3(-13.9, 0, -13.7),
    yOffset: 0.28,
    label: 'Modern Kitchen',
  },
  house_dining: {
    center: new THREE.Vector3(-14.85, 0, -13.45),
    motka: new THREE.Vector3(-15.85, 0, -13.45),
    motki: new THREE.Vector3(-13.85, 0, -13.45),
    yOffset: 0.28,
    sit: true,
    label: 'Villa Dining Room',
  },
  house_bathroom: {
    center: new THREE.Vector3(-21.5, 0, -16.4),
    motka: new THREE.Vector3(-22.1, 0, -16.4),
    motki: new THREE.Vector3(-20.9, 0, -16.4),
    yOffset: 0.28,
    label: 'Luxury Bathroom',
  },
  house_bedroom: {
    center: new THREE.Vector3(-20.8, 0, -14.8),
    motka: new THREE.Vector3(-21.6, 0, -14.8),
    motki: new THREE.Vector3(-20.0, 0, -14.8),
    yOffset: 3.58,
    sit: true,
    label: 'Upstairs Bedroom',
  },
  house_guest: {
    center: new THREE.Vector3(-19.35, 0, -12.65),
    motka: new THREE.Vector3(-20.05, 0, -12.65),
    motki: new THREE.Vector3(-18.65, 0, -12.65),
    yOffset: 3.58,
    sit: true,
    label: 'Guest Bedroom',
  },
  house_gaming: {
    center: new THREE.Vector3(-15.5, 0, -15.6),
    motka: new THREE.Vector3(-16.2, 0, -15.6),
    motki: new THREE.Vector3(-14.8, 0, -15.6),
    yOffset: 3.58,
    sit: true,
    label: 'Gaming Room',
  },
  house_cinema: {
    center: new THREE.Vector3(-15.6, 0, -13.6),
    motka: new THREE.Vector3(-16.25, 0, -13.6),
    motki: new THREE.Vector3(-14.95, 0, -13.6),
    yOffset: 3.58,
    sit: true,
    label: 'Home Cinema',
  },
  house_music: {
    center: new THREE.Vector3(-13.5, 0, -15.4),
    motka: new THREE.Vector3(-14.1, 0, -15.4),
    motki: new THREE.Vector3(-12.9, 0, -15.4),
    yOffset: 3.58,
    label: 'Music Studio',
  },
  house_library: {
    center: new THREE.Vector3(-13.8, 0, -12.6),
    motka: new THREE.Vector3(-14.5, 0, -12.6),
    motki: new THREE.Vector3(-13.2, 0, -12.6),
    yOffset: 3.58,
    sit: true,
    label: 'Villa Library',
  },
  house_rooftop: {
    center: new THREE.Vector3(-20.4, 0, -13.6),
    motka: new THREE.Vector3(-21.2, 0, -13.6),
    motki: new THREE.Vector3(-19.6, 0, -13.6),
    yOffset: 6.96,
    sit: true,
    label: 'Rooftop Garden',
  },
  house_garage: {
    center: new THREE.Vector3(-10.6, 0, -14.2),
    motka: new THREE.Vector3(-11.4, 0, -14.8),
    motki: new THREE.Vector3(-9.8, 0, -14.8),
    yOffset: 0.14,
    label: 'Villa Car Garage',
  },
  house_pool: {
    center: new THREE.Vector3(-24.5, 0, -7.2),
    motka: new THREE.Vector3(-25.8, 0, -7.2),
    motki: new THREE.Vector3(-23.2, 0, -7.2),
    sit: true,
    label: 'Swimming Pool',
  },
  tea_rug: {
    center: new THREE.Vector3(-4.2, 0, 2.2),
    motka: new THREE.Vector3(-5.15, 0, 2.35),
    motki: new THREE.Vector3(-3.25, 0, 2.35),
    sit: true,
    label: 'Tea & Cookie Rug',
  },
  park: {
    center: new THREE.Vector3(-2.0, 0, -13.5),
    motka: new THREE.Vector3(-3.1, 0, -12.2),
    motki: new THREE.Vector3(-0.9, 0, -12.2),
    label: 'Central Fountain Park',
  },
  city_skyline: {
    center: new THREE.Vector3(17.5, 0, -23.0),
    motka: new THREE.Vector3(16.4, 0, -22.5),
    motki: new THREE.Vector3(18.6, 0, -22.5),
    label: 'Downtown Skyscrapers',
  },
  hotel: {
    center: new THREE.Vector3(23.0, 0, -21.5),
    motka: new THREE.Vector3(22.1, 0, -21.0),
    motki: new THREE.Vector3(23.9, 0, -21.0),
    label: 'Grand City Hotel',
  },
  restaurant: {
    center: new THREE.Vector3(12.2, 0, -13.8),
    motka: new THREE.Vector3(11.1, 0, -13.2),
    motki: new THREE.Vector3(12.6, 0, -13.2),
    sit: true,
    label: 'Bistro Restaurant',
  },
  mall: {
    center: new THREE.Vector3(14.0, 0, 10.6),
    motka: new THREE.Vector3(12.6, 0, 9.8),
    motki: new THREE.Vector3(14.2, 0, 10.8),
    label: 'Grand Shopping Mall',
  },
  hospital: {
    center: new THREE.Vector3(-5.5, 0, -26.5),
    motka: new THREE.Vector3(-6.4, 0, -26.0),
    motki: new THREE.Vector3(-4.6, 0, -26.0),
    label: 'City Hospital',
  },
  university: {
    center: new THREE.Vector3(31.0, 0, -28.5),
    motka: new THREE.Vector3(29.9, 0, -28.0),
    motki: new THREE.Vector3(32.0, 0, -28.0),
    label: 'University Campus',
  },
  railway_station: {
    center: new THREE.Vector3(-12.0, 0, 23.2),
    motka: new THREE.Vector3(-13.2, 0, 23.2),
    motki: new THREE.Vector3(-10.8, 0, 23.2),
    label: 'Railway Station',
  },
  airport: {
    center: new THREE.Vector3(27.0, 0, 30.0),
    motka: new THREE.Vector3(25.9, 0, 29.8),
    motki: new THREE.Vector3(28.0, 0, 29.8),
    label: 'City Airport',
  },
  petrol_station: {
    center: new THREE.Vector3(10.5, 0, -0.5),
    motka: new THREE.Vector3(9.8, 0, -0.5),
    motki: new THREE.Vector3(11.1, 0, -0.5),
    label: 'Highway & Petrol Hub',
  },
  village: {
    center: new THREE.Vector3(-28.0, 0, 17.5),
    motka: new THREE.Vector3(-29.1, 0, 17.5),
    motki: new THREE.Vector3(-26.9, 0, 17.5),
    label: 'Green Village & Market',
  },
  cinema: {
    center: new THREE.Vector3(1.8, 0, 9.2),
    motka: new THREE.Vector3(0.85, 0, 7.6),
    motki: new THREE.Vector3(2.65, 0, 7.6),
    sit: true,
    label: 'Starlight Cinema',
  },
  tv_nook: {
    center: new THREE.Vector3(1.8, 0, 9.2),
    motka: new THREE.Vector3(0.85, 0, 7.6),
    motki: new THREE.Vector3(2.65, 0, 7.6),
    sit: true,
    label: 'Starlight Cinema',
  },
  pond_pier: {
    center: new THREE.Vector3(11.4, 0, -3.2),
    motka: new THREE.Vector3(10.9, 0, -2.5),
    motki: new THREE.Vector3(12.1, 0, -2.5),
    sit: true,
    label: 'Sunset Lake Pier',
  },
  beach: {
    center: new THREE.Vector3(16.2, 0, 3.8),
    motka: new THREE.Vector3(15.2, 0, 3.6),
    motki: new THREE.Vector3(16.8, 0, 4.1),
    sit: true,
    label: 'Golden Beach & Island',
  },
  waterfall: {
    center: new THREE.Vector3(26.5, 0, -10.5),
    motka: new THREE.Vector3(25.6, 0, -10.2),
    motki: new THREE.Vector3(27.4, 0, -10.2),
    label: 'Mountain Waterfall',
  },
  forest: {
    center: new THREE.Vector3(-29.5, 0, -1.5),
    motka: new THREE.Vector3(-30.5, 0, -1.5),
    motki: new THREE.Vector3(-28.5, 0, -1.5),
    label: 'Whispering Forest',
  },
  amusement_park: {
    center: new THREE.Vector3(-28.0, 0, -24.2),
    motka: new THREE.Vector3(-29.0, 0, -24.2),
    motki: new THREE.Vector3(-27.0, 0, -24.2),
    label: 'Amusement Park',
  },
  stadium: {
    center: new THREE.Vector3(-34.0, 0, 34.0),
    motka: new THREE.Vector3(-35.2, 0, 34.0),
    motki: new THREE.Vector3(-32.8, 0, 34.0),
    label: 'City Stadium',
  },
  parking_building: {
    center: new THREE.Vector3(2.5, 0, -33.5),
    motka: new THREE.Vector3(1.5, 0, -33.5),
    motki: new THREE.Vector3(3.5, 0, -33.5),
    label: 'Parking Deck',
  },
  garden_bench: {
    center: new THREE.Vector3(-1.0, 0, -4.6),
    motka: new THREE.Vector3(-1.68, 0, -4.25),
    motki: new THREE.Vector3(-0.32, 0, -4.25),
    sit: true,
    label: 'Lantern Bench',
  },
  cook_corner: {
    center: new THREE.Vector3(-7.0, 0, -3.4),
    motka: new THREE.Vector3(-7.65, 0, -2.4),
    motki: new THREE.Vector3(-6.25, 0, -2.4),
    label: 'Kitchen Patio',
  },
  road: {
    center: new THREE.Vector3(4.8, 0, 1.5),
    motka: new THREE.Vector3(4.4, 0, 0.8),
    motki: new THREE.Vector3(4.4, 0, 2.3),
    label: 'City Highway',
  },
  boxing_ring: {
    center: new THREE.Vector3(-10.5, 0, 12.5),
    motka: new THREE.Vector3(-11.45, 0, 12.5),
    motki: new THREE.Vector3(-9.55, 0, 12.5),
    yOffset: 0.48,
    label: 'Championship Boxing Ring',
  },
  race_track: {
    center: new THREE.Vector3(29.5, 0, 14.5),
    motka: new THREE.Vector3(27.8, 0, 19.6),
    motki: new THREE.Vector3(31.2, 0, 19.6),
    label: 'Turbo Racing Circuit',
  },
  sky_tour: {
    center: new THREE.Vector3(0, 22, 0),
    motka: new THREE.Vector3(-0.5, 22.6, 1.0),
    motki: new THREE.Vector3(0.5, 22.6, 1.0),
    yOffset: 22.0,
    sit: true,
    label: 'Airplane Sky Explorer',
  },
  outer_space: {
    center: new THREE.Vector3(0, 246, 0),
    motka: new THREE.Vector3(-0.5, 246.8, 1.0),
    motki: new THREE.Vector3(0.5, 246.8, 1.0),
    yOffset: 246.0,
    sit: true,
    label: 'Space Rocket & Galaxy',
  },
};

export function groundHeightAt(x: number, z: number): number {
  const r = Math.hypot(x, z);
  // Keep city, house, station, airport plateau smooth out to radius 48m; rise gently into mountain hills beyond
  const valleyFlat = THREE.MathUtils.smoothstep(r, 48.0, 68.0);
  const gentleHills =
    (Math.sin(x * 0.05) * Math.cos(z * 0.045) * 5.2 +
      Math.sin(x * 0.03 - z * 0.035) * 3.6 +
      Math.max(0, r - 52) * 0.22) *
    valleyFlat;

  // Lagoon / Ocean Basin centered around (21.5, -3.2)
  const pd = Math.hypot((x - 21.5) * 0.65, (z + 3.2) * 0.8);
  const pondDip = -THREE.MathUtils.clamp(1 - pd / 10.5, 0, 1);
  const smoothPond = -pondDip * pondDip * 1.3;

  return gentleHills + smoothPond;
}

export function surfaceHeightAt(x: number, z: number): number {
  let h = groundHeightAt(x, z);
  // North-South & East-West city highways
  if (x >= 4.9 && x <= 9.1 && z >= -44 && z <= 40) {
    h = Math.max(h, 0.055);
  }
  if (z >= -22.6 && z <= -18.4 && x >= -42 && x <= 42) {
    h = Math.max(h, 0.048);
  }
  // Golden Beach sand mound
  const bx = (x - 16.0) / 7.5;
  const bz = (z - 4.2) / 6.2;
  if (bx * bx + bz * bz <= 1.0) {
    h = Math.max(h, 0.088);
  }
  // Central Fountain Park plaza
  if (Math.hypot(x + 2.0, z + 13.5) <= 5.2) {
    h = Math.max(h, groundHeightAt(-2.0, -13.5) + 0.052);
  }
  // Tea & Cookie Rug
  if (x >= -6.1 && x <= -2.3 && z >= 0.7 && z <= 3.7) {
    h = Math.max(h, groundHeightAt(-4.2, 2.2) + 0.05);
  }
  // Railway station concrete platform
  if (x >= -17.7 && x <= -6.3 && z >= 22.9 && z <= 26.1) {
    h = Math.max(h, 0.62);
  }
  // Highway Flyover Bridge over Rail Track (x = 7.0, z = 16.5..39.5)
  if (x >= 4.8 && x <= 9.2 && z >= 16.5 && z <= 39.5) {
    if (z >= 23.5 && z <= 32.5) {
      h = Math.max(h, 3.82);
    } else if (z < 23.5) {
      const t = (z - 16.5) / 7.0;
      h = Math.max(h, 0.055 + t * 3.765);
    } else {
      const t = (39.5 - z) / 7.0;
      h = Math.max(h, 0.055 + t * 3.765);
    }
  }
  // Villa Garage slab
  if (x >= -12.5 && x <= -8.7 && z >= -16.9 && z <= -11.5) {
    h = Math.max(h, groundHeightAt(-18.0, -14.0) + 0.14);
  }
  // Stadium pitch & Amusement Park plaza
  if (Math.hypot(x + 28.0, z + 28.0) <= 7.2) {
    h = Math.max(h, groundHeightAt(-28.0, -28.0) + 0.12);
  }
  if (Math.abs(x + 34.0) <= 6.2 && Math.abs(z - 34.0) <= 4.3) {
    h = Math.max(h, groundHeightAt(-34.0, 34.0) + 0.12);
  }
  // Championship Boxing Ring elevated canvas deck (-10.5, 12.5)
  if (Math.abs(x + 10.5) <= 2.4 && Math.abs(z - 12.5) <= 2.4) {
    h = Math.max(h, groundHeightAt(-10.5, 12.5) + 0.48);
  }
  return h;
}

export interface WorldHandles {
  waterUniforms: { uTime: { value: number } };
  stringLightBulbs: THREE.Mesh[];
  warmWindows: THREE.MeshStandardMaterial[];
  lanternLights: THREE.PointLight[];
  sunMesh: THREE.Mesh;
  moonMesh: THREE.Mesh;
  skyMaterial: THREE.ShaderMaterial;
  starsPoints: THREE.Points;
  cloudsGroup: THREE.Group;
  butterflies: Array<{
    group: THREE.Group;
    leftWing: THREE.Mesh;
    rightWing: THREE.Mesh;
    center: THREE.Vector3;
    radius: number;
    speed: number;
    phase: number;
  }>;
  birds: CityHandles['birds'];
  waterfallFoam: THREE.Mesh;
  vehicles: MovingRoadVehicle[];
  heroCar: {
    group: THREE.Group;
    wheels: THREE.Mesh[];
    frontWheels: THREE.Mesh[];
    headlights: THREE.Mesh[];
    taillightMats: THREE.MeshStandardMaterial[];
    indicatorMats: THREE.MeshStandardMaterial[];
    emergencyMats: THREE.MeshStandardMaterial[];
    headlightBeams: THREE.Group;
    nitroFlames: THREE.Mesh[];
  };
  heroCarSlot: THREE.Group;
  boats: Array<{ group: THREE.Group; centerX: number; centerZ: number; radius: number; phase: number; speed: number }>;
  fishes: Array<{ group: THREE.Group; tail: THREE.Mesh; centerX: number; centerZ: number; radius: number; depthY: number; phase: number; speed: number }>;
  citizens: CitizensHandle;
  pets: WorldPetsHandle;
  realism: RealismHandles;
  gtaProps: GTAWorldPropsHandle;
  interiors: WorldInteriorsAndLandmarksHandles;
  flightSpace: SpaceAndFlightHandles;
  houseHdExtras: THREE.Group;
  applyHomeCustomization: (config: HomeCustomConfig) => void;
  flowersGroup: THREE.Group;
  puddleMat: THREE.MeshPhysicalMaterial;
  fireflies: THREE.Points;
  fireflyMat: THREE.PointsMaterial;
  rainPoints: THREE.Points;
  rainMat: THREE.PointsMaterial;
  snowPoints: THREE.Points;
  snowMat: THREE.PointsMaterial;
  petalsPoints: THREE.Points;
  petalsMat: THREE.PointsMaterial;
  terrainMat: THREE.MeshStandardMaterial;
  dispose: () => void;
}

function seeded(seed: number) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export function buildLivingWorld(
  scene: THREE.Scene,
  textures: ProceduralTextures,
): WorldHandles {
  const worldGroup = new THREE.Group();
  worldGroup.name = 'motka_motki_mega_world_3';
  scene.add(worldGroup);

  const rand = seeded(2026);
  const stringLightBulbs: THREE.Mesh[] = [];
  const lanternLights: THREE.PointLight[] = [];
  const warmWindows: THREE.MeshStandardMaterial[] = [];

  const createWarmWindowMat = () => {
    const m = new THREE.MeshStandardMaterial({
      color: 0xffe4a8,
      emissive: 0xffb347,
      emissiveIntensity: 0.25,
      roughness: 0.2,
    });
    warmWindows.push(m);
    return m;
  };

  // 1. Dynamic gradient sky dome
  const skyUniforms = {
    uTopColor: { value: new THREE.Color(0x8bc6f7) },
    uHorizonColor: { value: new THREE.Color(0xffe7c7) },
    uBottomColor: { value: new THREE.Color(0xb2c987) },
  };
  const skyMaterial = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: skyUniforms,
    vertexShader: `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 uTopColor;
      uniform vec3 uHorizonColor;
      uniform vec3 uBottomColor;
      varying vec3 vWorldPos;
      void main() {
        float h = normalize(vWorldPos).y;
        vec3 col = mix(uHorizonColor, uTopColor, smoothstep(0.0, 0.55, max(h, 0.0)));
        col = mix(col, uBottomColor, smoothstep(0.0, -0.35, h));
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const skyDome = new THREE.Mesh(new THREE.SphereGeometry(650, 32, 20), skyMaterial);
  scene.add(skyDome);

  // Sun & Moon
  const sunMesh = new THREE.Mesh(
    new THREE.SphereGeometry(6.2, 20, 16),
    new THREE.MeshBasicMaterial({ color: 0xfff3c4 }),
  );
  sunMesh.position.set(45, 52, -96);
  scene.add(sunMesh);

  const moonMesh = new THREE.Mesh(
    new THREE.SphereGeometry(4.5, 20, 16),
    new THREE.MeshBasicMaterial({ color: 0xf4f1de }),
  );
  moonMesh.position.set(-45, 46, -90);
  moonMesh.visible = false;
  scene.add(moonMesh);

  // Stars
  const starCount = 560;
  const starPos = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const theta = rand() * Math.PI * 2;
    const phi = rand() * Math.PI * 0.44 + 0.08;
    const rr = 185;
    starPos[i * 3] = Math.sin(phi) * Math.cos(theta) * rr;
    starPos[i * 3 + 1] = Math.cos(phi) * rr + 10;
    starPos[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * rr;
  }
  const starsGeo = new THREE.BufferGeometry();
  starsGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  const starsPoints = new THREE.Points(
    starsGeo,
    new THREE.PointsMaterial({
      color: 0xfffbe6,
      size: 0.95,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    }),
  );
  scene.add(starsPoints);

  // Fluffy Clouds
  const cloudsGroup = new THREE.Group();
  const cloudMat = new THREE.MeshStandardMaterial({
    color: 0xfffaf0,
    roughness: 0.95,
    metalness: 0,
  });
  for (let i = 0; i < 16; i++) {
    const cloud = new THREE.Group();
    const puffs = 3 + Math.floor(rand() * 3);
    for (let p = 0; p < puffs; p++) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(3.0 + rand() * 2.1, 12, 10), cloudMat);
      puff.position.set((p - puffs * 0.45) * 2.6, (rand() - 0.5) * 0.9, (rand() - 0.5) * 1.4);
      puff.scale.set(1.25, 0.72, 1.0);
      cloud.add(puff);
    }
    const angle = (i / 16) * Math.PI * 2;
    const rad = 56 + rand() * 44;
    cloud.position.set(Math.cos(angle) * rad, 26 + rand() * 12, Math.sin(angle) * rad);
    cloud.rotation.y = rand() * Math.PI;
    cloudsGroup.add(cloud);
  }
  scene.add(cloudsGroup);

  // 2. Massive Open-World Terrain (320 x 320)
  const terrainGeo = new THREE.PlaneGeometry(320, 320, 128, 128);
  terrainGeo.rotateX(-Math.PI / 2);
  const posAttr = terrainGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i);
    const z = posAttr.getZ(i);
    posAttr.setY(i, groundHeightAt(x, z));
  }
  terrainGeo.computeVertexNormals();

  const terrainMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.grassColor,
    bumpMap: textures.grassBump,
    bumpScale: 0.08,
    roughness: 0.94,
    metalness: 0,
  });
  const terrain = new THREE.Mesh(terrainGeo, terrainMat);
  terrain.receiveShadow = true;
  worldGroup.add(terrain);

  const woodMat = new THREE.MeshStandardMaterial({
    map: textures.woodColor,
    bumpMap: textures.woodBump,
    bumpScale: 0.04,
    roughness: 0.78,
    metalness: 0.02,
  });

  // 3. Distant Snow-Capped Mountain Ring (Textured Cliff Granite + Bump)
  const mtGroup = new THREE.Group();
  const rockMat = new THREE.MeshStandardMaterial({
    map: textures.rockColor,
    bumpMap: textures.rockBump,
    bumpScale: 0.16,
    roughness: 0.9,
  });
  const snowCapMat = new THREE.MeshStandardMaterial({ color: 0xf7fbff, roughness: 0.82 });
  for (let i = 0; i < 24; i++) {
    const angle = (i / 24) * Math.PI * 2 + (rand() - 0.5) * 0.1;
    const dist = 88 + rand() * 26;
    const mx = Math.cos(angle) * dist;
    const mz = Math.sin(angle) * dist;
    const h = 18 + rand() * 18;
    const r = 11 + rand() * 7;
    const peak = new THREE.Mesh(new THREE.ConeGeometry(r, h, 7), rockMat);
    peak.position.set(mx, groundHeightAt(mx, mz) + h * 0.45 - 1.8, mz);
    peak.rotation.y = rand() * Math.PI;
    mtGroup.add(peak);

    const cap = new THREE.Mesh(new THREE.ConeGeometry(r * 0.42, h * 0.42, 7), snowCapMat);
    cap.position.set(mx, peak.position.y + h * 0.3, mz);
    cap.rotation.y = peak.rotation.y;
    mtGroup.add(cap);
  }
  worldGroup.add(mtGroup);

  // 4. Shimmering Lagoon, Golden Beach & Sunset Pier
  const waterUniforms = { uTime: { value: 0 } };
  const waterMat = new THREE.MeshPhysicalMaterial({
    color: 0x3b96bf,
    roughness: 0.12,
    metalness: 0.22,
    clearcoat: 0.96,
    clearcoatRoughness: 0.08,
    transparent: true,
    opacity: 0.88,
  });
  waterMat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = waterUniforms.uTime;
    shader.vertexShader =
      `uniform float uTime;\n` +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
        #include <begin_vertex>
        transformed.z += sin(transformed.x * 1.4 + uTime * 1.8) * 0.04 + cos(transformed.y * 1.9 + uTime * 1.4) * 0.03;
        `,
      );
  };
  const water = new THREE.Mesh(new THREE.CircleGeometry(13.8, 44), waterMat);
  water.rotation.x = -Math.PI / 2;
  water.position.set(21.5, -0.24, -3.2);
  water.receiveShadow = true;
  worldGroup.add(water);

  // Golden Sandy Beach
  const beachSand = new THREE.Mesh(
    new THREE.CylinderGeometry(6.0, 6.8, 0.16, 28),
    new THREE.MeshStandardMaterial({ map: textures.sandColor, roughness: 0.92 }),
  );
  beachSand.position.set(16.0, 0.01, 4.2);
  beachSand.scale.set(1.25, 1, 0.95);
  beachSand.receiveShadow = true;
  worldGroup.add(beachSand);

  const beachGroup = new THREE.Group();
  beachGroup.position.set(16.0, 0.08, 4.2);
  const bPole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.3, 8), woodMat);
  bPole.position.y = 1.15;
  const bCanopy = new THREE.Mesh(
    new THREE.ConeGeometry(1.45, 0.55, 12, 1, true),
    new THREE.MeshStandardMaterial({ map: textures.awningStripe, roughness: 0.55, side: THREE.DoubleSide }),
  );
  bCanopy.position.y = 2.25;
  bCanopy.castShadow = true;
  beachGroup.add(bPole, bCanopy);
  for (const [lx, col] of [
    [-0.95, 0x6ea8fe],
    [0.95, 0xff9eb5],
  ] as const) {
    const lounger = new THREE.Mesh(
      new THREE.BoxGeometry(0.75, 0.16, 1.55),
      new THREE.MeshStandardMaterial({ color: col, roughness: 0.72 }),
    );
    lounger.position.set(lx, 0.16, 0.1);
    lounger.castShadow = true;
    beachGroup.add(lounger);
  }
  const beachZone = new THREE.Mesh(new THREE.BoxGeometry(5.2, 1.5, 4.2), new THREE.MeshBasicMaterial({ visible: false }));
  beachZone.position.y = 0.7;
  beachZone.layers.set(1);
  beachZone.userData = { pickType: 'zone', zoneId: 'beach' };
  beachGroup.add(beachZone);
  worldGroup.add(beachGroup);

  // Lily pads & Wooden Pier
  const lilyMat = new THREE.MeshStandardMaterial({ color: 0x5c8e47, roughness: 0.6 });
  for (const [lx, lz] of [
    [15.4, -6.2],
    [17.8, -4.5],
    [20.2, -5.8],
    [16.2, -2.0],
  ]) {
    const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.03, 14, 1, false, 0, Math.PI * 1.85), lilyMat);
    pad.position.set(lx, -0.2, lz);
    pad.rotation.y = rand() * Math.PI * 2;
    worldGroup.add(pad);
  }

  const pier = new THREE.Group();
  pier.position.set(11.4, 0.1, -3.2);
  pier.rotation.y = -1.15;
  for (let i = 0; i < 9; i++) {
    const plank = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.09, 0.46), woodMat);
    plank.position.set(0, 0, -i * 0.5);
    plank.castShadow = true;
    plank.receiveShadow = true;
    pier.add(plank);
  }
  for (const sx of [-1.15, 1.15]) {
    for (const sz of [-0.6, -2.2, -3.9]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 1.15, 10), woodMat);
      post.position.set(sx, 0.12, sz);
      post.castShadow = true;
      pier.add(post);
    }
  }
  const pierZone = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.3, 4.4), new THREE.MeshBasicMaterial({ visible: false }));
  pierZone.position.set(0, 0.1, -2.0);
  pierZone.layers.set(1);
  pierZone.userData = { pickType: 'zone', zoneId: 'pond_pier' };
  pier.add(pierZone);
  worldGroup.add(pier);

  // Sailboats & 18 Colorful Swimming Fish in the Crystal Pond/Lagoon
  const boats: WorldHandles['boats'] = [];
  for (const [col, cx, cz, r, ph, sp] of [
    [0xe63946, 21.5, -3.2, 5.2, 0, 0.22],
    [0x2a9d8f, 21.5, -3.2, 7.6, 2.4, 0.16],
  ] as const) {
    const boat = buildSailBoat(col);
    worldGroup.add(boat);
    boats.push({ group: boat, centerX: cx, centerZ: cz, radius: r, phase: ph, speed: sp });
  }

  const fishes: WorldHandles['fishes'] = [];
  const fishColors = [0xff6b35, 0xf7b731, 0xff4757, 0x2ed573, 0x1e90ff, 0xff9ff3];
  for (let i = 0; i < 18; i++) {
    const fishGroup = new THREE.Group();
    const fCol = fishColors[i % fishColors.length];
    const fMat = new THREE.MeshStandardMaterial({ color: fCol, roughness: 0.35, metalness: 0.15 });
    const fBody = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), fMat);
    fBody.scale.set(0.62, 0.72, 1.55);
    const fTail = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.24, 4), fMat);
    fTail.rotation.x = Math.PI / 2;
    fTail.position.z = -0.25;
    fishGroup.add(fBody, fTail);
    worldGroup.add(fishGroup);
    // Keep several fish right near Sunset Pier (x~15, z~-3.2) and spread the rest across the pond
    const nearPier = i < 7;
    const cx = nearPier ? 15.8 + (rand() - 0.5) * 2.4 : 21.5 + (rand() - 0.5) * 4.5;
    const cz = nearPier ? -3.2 + (rand() - 0.5) * 2.8 : -3.2 + (rand() - 0.5) * 5.0;
    const radius = nearPier ? 1.2 + rand() * 1.4 : 2.2 + rand() * 4.8;
    fishes.push({
      group: fishGroup,
      tail: fTail,
      centerX: cx,
      centerZ: cz,
      radius,
      depthY: -0.32 - rand() * 0.14,
      phase: rand() * Math.PI * 2,
      speed: 0.45 + rand() * 0.65,
    });
  }

  // 5. MOTKA & MOTKI'S 2-FLOOR LUXURY VILLA HOUSE + SWIMMING POOL!
  const houseHandles = buildLuxuryHouse(
    textures,
    waterMat,
    createWarmWindowMat,
    lanternLights,
    groundHeightAt(-18.0, -14.0),
  );
  worldGroup.add(houseHandles.group);

  // 6. Central Fountain Park
  const parkGroup = new THREE.Group();
  parkGroup.position.set(-2.0, groundHeightAt(-2.0, -13.5) + 0.025, -13.5);
  const parkPlaza = new THREE.Mesh(
    new THREE.CylinderGeometry(5.2, 5.4, 0.06, 28),
    new THREE.MeshStandardMaterial({ map: textures.stonePlazaColor, roughness: 0.85 }),
  );
  parkPlaza.receiveShadow = true;
  parkGroup.add(parkPlaza);
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0xd9cfc1, roughness: 0.75 });
  const fBase = new THREE.Mesh(new THREE.CylinderGeometry(1.65, 1.85, 0.45, 20), stoneMat);
  fBase.position.y = 0.25;
  fBase.castShadow = true;
  const fWater = new THREE.Mesh(new THREE.CylinderGeometry(1.48, 1.48, 0.08, 20), waterMat);
  fWater.position.y = 0.45;
  const fPillar = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.34, 1.35, 14), stoneMat);
  fPillar.position.y = 0.9;
  const fTopBowl = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.35, 0.25, 16), stoneMat);
  fTopBowl.position.y = 1.55;
  parkGroup.add(fBase, fWater, fPillar, fTopBowl);
  const parkZone = new THREE.Mesh(new THREE.CylinderGeometry(5.0, 5.0, 1.8, 14), new THREE.MeshBasicMaterial({ visible: false }));
  parkZone.position.y = 0.9;
  parkZone.layers.set(1);
  parkZone.userData = { pickType: 'zone', zoneId: 'park' };
  parkGroup.add(parkZone);
  worldGroup.add(parkGroup);

  // 7. Interconnected City Highway Network + Micro-Aggregate Bump + Rain Puddle Specular Layer
  const roadMat = new THREE.MeshStandardMaterial({
    map: textures.asphaltColor,
    bumpMap: textures.asphaltBump,
    bumpScale: 0.04,
    roughness: 0.72,
    metalness: 0.08,
  });
  const mainAve = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.05, 84), roadMat);
  mainAve.position.set(7.0, 0.03, -2.0);
  mainAve.receiveShadow = true;
  worldGroup.add(mainAve);

  const crossRoad = new THREE.Mesh(new THREE.BoxGeometry(84, 0.045, 4.2), roadMat);
  crossRoad.rotation.y = Math.PI / 2;
  // Wait—if we rotate Box(84, ..., 4.2) by PI/2 it becomes Z-aligned; instead keep Box(84, 0.045, 4.2) unrotated for E-W boulevard!
  crossRoad.rotation.y = 0;
  crossRoad.position.set(0, 0.025, -20.5);
  crossRoad.receiveShadow = true;
  worldGroup.add(crossRoad);

  // Reflective Wet Rain Puddles across highway & plazas (opacity dynamically controlled by rain weather!)
  const puddleMat = new THREE.MeshPhysicalMaterial({
    color: 0x6ea6c9,
    roughness: 0.04,
    metalness: 0.45,
    clearcoat: 1.0,
    clearcoatRoughness: 0.02,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  for (const [px, pz, r] of [
    [6.6, -4.5, 1.4],
    [7.4, 3.2, 1.6],
    [6.8, 12.0, 1.3],
    [1.5, -20.2, 1.5],
    [-2.0, -7.8, 1.35],
    [12.2, -16.2, 1.3],
  ]) {
    const puddle = new THREE.Mesh(new THREE.CircleGeometry(r, 18), puddleMat);
    puddle.rotation.x = -Math.PI / 2;
    puddle.position.set(px, 0.062, pz);
    worldGroup.add(puddle);
  }

  // Streetlamps along North-South & East-West Boulevards
  const lampPoleMat = new THREE.MeshStandardMaterial({ color: 0x383432, metalness: 0.6, roughness: 0.35 });
  for (let z = -34; z <= 22; z += 11) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 3.6, 8), lampPoleMat);
    pole.position.set(4.75, 1.8, z);
    pole.castShadow = true;
    const bulb = new THREE.Mesh(
      new THREE.SphereGeometry(0.16, 10, 8),
      new THREE.MeshStandardMaterial({ color: 0xfff5c0, emissive: 0xffc86b, emissiveIntensity: 0.3 }),
    );
    bulb.position.set(5.1, 3.55, z);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.07, 0.07), lampPoleMat);
    arm.position.set(4.92, 3.62, z);
    worldGroup.add(pole, arm, bulb);
    stringLightBulbs.push(bulb);
  }

  // 8. FULL FLEET OF ANIMATED 3D VEHICLES (Sports, Sedan, SUV, EV, Police, Ambulance, Bus, Truck, Moto, Scooter, Bicycle, Express Train!)
  const vehicles: MovingRoadVehicle[] = [];
  const vehicleConfigs: Array<{
    variant: VehicleVariant;
    color: number;
    rx: number;
    rz: number;
    cx: number;
    cz: number;
    phase: number;
    speed: number;
  }> = [
    { variant: 'sports', color: 0xd9433f, rx: 1.05, rz: 36.0, cx: 7.0, cz: -4.0, phase: 0, speed: 0.24 },
    { variant: 'ev', color: 0x4cc9f0, rx: 1.05, rz: 36.0, cx: 7.0, cz: -4.0, phase: 1.3, speed: 0.22 },
    { variant: 'police', color: 0x1e293b, rx: 1.05, rz: 36.0, cx: 7.0, cz: -4.0, phase: 2.35, speed: 0.25 },
    { variant: 'bus', color: 0xf4a261, rx: 1.05, rz: 36.0, cx: 7.0, cz: -4.0, phase: 3.4, speed: 0.16 },
    { variant: 'suv', color: 0x3b82f6, rx: 35.0, rz: 1.05, cx: 0.0, cz: -20.5, phase: 0.8, speed: 0.21 },
    { variant: 'ambulance', color: 0xf8fafc, rx: 35.0, rz: 1.05, cx: 0.0, cz: -20.5, phase: 2.3, speed: 0.23 },
    { variant: 'sedan', color: 0x8b5cf6, rx: 35.0, rz: 1.05, cx: 0.0, cz: -20.5, phase: 3.6, speed: 0.20 },
    { variant: 'truck', color: 0x10b981, rx: 35.0, rz: 1.05, cx: 0.0, cz: -20.5, phase: 4.9, speed: 0.16 },
    { variant: 'moto', color: 0xec4899, rx: 1.05, rz: 36.0, cx: 7.0, cz: -4.0, phase: 4.8, speed: 0.29 },
    { variant: 'scooter', color: 0x14b8a6, rx: 35.0, rz: 1.05, cx: 0.0, cz: -20.5, phase: 5.5, speed: 0.24 },
    { variant: 'bicycle', color: 0xf59e0b, rx: 1.05, rz: 20.0, cx: 4.3, cz: -6.0, phase: 1.1, speed: 0.14 },
  ];
  for (const cfg of vehicleConfigs) {
    const v = buildRoadVehicle(cfg.variant, cfg.color);
    worldGroup.add(v.group);
    vehicles.push({
      ...v,
      kind: 'road',
      variant: cfg.variant,
      pathRadiusX: cfg.rx,
      pathRadiusZ: cfg.rz,
      centerX: cfg.cx,
      centerZ: cfg.cz,
      phase: cfg.phase,
      speed: cfg.speed,
    });
  }

  // Express Passenger Train along Z=28 track!
  const train = buildExpressTrain();
  worldGroup.add(train.group);
  vehicles.push({
    ...train,
    kind: 'train',
    pathRadiusX: 46.0,
    pathRadiusZ: 0.01,
    centerX: 0,
    centerZ: 28.0,
    phase: 0.4,
    speed: 0.17,
  });

  // Motka & Motki's Drivable Luxury Hero Vehicle in Villa Garage Bay
  const heroCarSlot = new THREE.Group();
  worldGroup.add(heroCarSlot);
  const heroCar = buildRoadVehicle('sports', 0xf4b942);
  heroCar.group.position.set(-10.6, groundHeightAt(-10.6, -14.2) + 0.16, -14.2);
  heroCar.group.rotation.y = 0.0;
  heroCarSlot.add(heroCar.group);

  // 9. Cozy Bistro Restaurant
  const cafeGroup = new THREE.Group();
  cafeGroup.position.set(13.8, groundHeightAt(13.8, -14.2), -14.2);
  cafeGroup.rotation.y = -Math.PI / 2;
  const cafeBuilding = new THREE.Mesh(
    new THREE.BoxGeometry(4.8, 3.2, 3.8),
    new THREE.MeshStandardMaterial({ color: 0xffe8d6, roughness: 0.82 }),
  );
  cafeBuilding.position.y = 1.6;
  cafeBuilding.castShadow = true;
  cafeBuilding.receiveShadow = true;
  const cafeAwning = new THREE.Mesh(
    new THREE.BoxGeometry(5.0, 0.25, 1.55),
    new THREE.MeshStandardMaterial({ map: textures.awningStripe, roughness: 0.55 }),
  );
  cafeAwning.position.set(0, 2.35, 2.5);
  cafeAwning.rotation.x = 0.25;
  cafeAwning.castShadow = true;
  const cafeWin = new THREE.Mesh(new THREE.BoxGeometry(3.6, 1.4, 0.14), createWarmWindowMat());
  cafeWin.position.set(0, 1.25, 1.9);
  const bistroTop = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.06, 18), woodMat);
  bistroTop.position.set(0, 0.72, 2.8);
  const bistroLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.12, 0.72, 10), lampPoleMat);
  bistroLeg.position.set(0, 0.36, 2.8);
  const cafeLight = new THREE.PointLight(0xffbe6b, 1.1, 10, 1.8);
  cafeLight.position.set(0, 2.1, 2.8);
  lanternLights.push(cafeLight);
  const cafeZone = new THREE.Mesh(new THREE.BoxGeometry(5.6, 3.6, 6.0), new THREE.MeshBasicMaterial({ visible: false }));
  cafeZone.position.set(0, 1.8, 1.4);
  cafeZone.layers.set(1);
  cafeZone.userData = { pickType: 'zone', zoneId: 'restaurant' };
  cafeGroup.add(cafeBuilding, cafeAwning, cafeWin, bistroTop, bistroLeg, cafeLight, cafeZone);
  worldGroup.add(cafeGroup);

  // 10. Grand Shopping Mall Plaza
  const mallGroup = new THREE.Group();
  mallGroup.position.set(16.8, groundHeightAt(16.8, 11.4), 11.4);
  mallGroup.rotation.y = -Math.PI * 0.65;
  const mallBase = new THREE.Mesh(
    new THREE.BoxGeometry(6.8, 4.8, 4.6),
    new THREE.MeshStandardMaterial({ color: 0xf4efe9, roughness: 0.62 }),
  );
  mallBase.position.y = 2.4;
  mallBase.castShadow = true;
  const mallRoofTrim = new THREE.Mesh(
    new THREE.BoxGeometry(7.2, 0.42, 5.0),
    new THREE.MeshStandardMaterial({ color: 0xd96b52, roughness: 0.45 }),
  );
  mallRoofTrim.position.y = 4.85;
  const mallWinMat = createWarmWindowMat();
  for (const wx of [-1.9, 0, 1.9]) {
    const shopWin = new THREE.Mesh(new THREE.BoxGeometry(1.45, 1.8, 0.14), mallWinMat);
    shopWin.position.set(wx, 1.2, 2.32);
    mallGroup.add(shopWin);
  }
  const mallLight = new THREE.PointLight(0xffd280, 1.2, 12, 1.8);
  mallLight.position.set(0, 2.8, 3.4);
  lanternLights.push(mallLight);
  const mallZone = new THREE.Mesh(new THREE.BoxGeometry(7.0, 4.8, 6.4), new THREE.MeshBasicMaterial({ visible: false }));
  mallZone.position.set(0, 2.2, 1.5);
  mallZone.layers.set(1);
  mallZone.userData = { pickType: 'zone', zoneId: 'mall' };
  mallGroup.add(mallBase, mallRoofTrim, mallLight, mallZone);
  worldGroup.add(mallGroup);

  // 11. Checkered Tea Rug, Bench & Kitchen Patio
  const rugGroup = new THREE.Group();
  rugGroup.position.set(-4.2, groundHeightAt(-4.2, 2.2) + 0.03, 2.2);
  const rugMesh = new THREE.Mesh(
    new THREE.BoxGeometry(3.8, 0.04, 3.0),
    new THREE.MeshStandardMaterial({ map: textures.rugColor, roughness: 0.92 }),
  );
  rugMesh.receiveShadow = true;
  const tableTop = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.72, 0.08, 24), woodMat);
  tableTop.position.set(0, 0.42, 0.12);
  tableTop.castShadow = true;
  for (const [lx, lz] of [
    [-0.44, -0.32],
    [0.44, -0.32],
    [-0.44, 0.56],
    [0.44, 0.56],
  ]) {
    const tLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.03, 0.38, 8), lampPoleMat);
    tLeg.position.set(lx, 0.21, lz);
    rugGroup.add(tLeg);
  }
  const ceramicTeaMat = new THREE.MeshStandardMaterial({ color: 0xfefefe, roughness: 0.2 });
  const teaPot = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 0.18, 12), new THREE.MeshStandardMaterial({ color: 0xe76f51, roughness: 0.28 }));
  teaPot.position.set(-0.08, 0.55, 0.12);
  const teaCup1 = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.04, 0.09, 10), ceramicTeaMat);
  teaCup1.position.set(-0.34, 0.505, 0.28);
  const teaCup2 = teaCup1.clone();
  teaCup2.position.set(0.3, 0.505, 0.24);
  const snackPlate = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.16, 0.025, 14), ceramicTeaMat);
  snackPlate.position.set(0.18, 0.47, -0.08);
  for (const [cx, cCol] of [
    [-1.08, 0xf59e0b],
    [1.08, 0xef4444],
  ] as const) {
    const floorCushion = new THREE.Mesh(
      new THREE.CylinderGeometry(0.36, 0.4, 0.12, 14),
      new THREE.MeshStandardMaterial({ color: cCol, roughness: 0.9 }),
    );
    floorCushion.position.set(cx, 0.08, 0.12);
    floorCushion.castShadow = true;
    rugGroup.add(floorCushion);
  }
  const rugZone = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.5, 3.0), new THREE.MeshBasicMaterial({ visible: false }));
  rugZone.position.y = 0.25;
  rugZone.layers.set(1);
  rugZone.userData = { pickType: 'zone', zoneId: 'tea_rug' };
  rugGroup.add(rugMesh, tableTop, teaPot, teaCup1, teaCup2, snackPlate, rugZone);
  worldGroup.add(rugGroup);

  const benchGroup = new THREE.Group();
  benchGroup.position.set(-1.0, groundHeightAt(-1.0, -4.6), -4.6);
  const benchSeat = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.12, 0.72), woodMat);
  benchSeat.position.y = 0.46;
  benchSeat.castShadow = true;
  const benchBack = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.65, 0.1), woodMat);
  benchBack.position.set(0, 0.86, -0.32);
  benchBack.rotation.x = -0.15;
  benchBack.castShadow = true;
  for (const lx of [-1.06, 1.06]) {
    const bLeg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.46, 0.64), lampPoleMat);
    bLeg.position.set(lx, 0.23, 0);
    const bArm = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.2, 0.66), lampPoleMat);
    bArm.position.set(lx, 0.6, 0);
    benchGroup.add(bLeg, bArm);
  }
  const benchZone = new THREE.Mesh(new THREE.BoxGeometry(2.5, 1.1, 1.0), new THREE.MeshBasicMaterial({ visible: false }));
  benchZone.position.y = 0.55;
  benchZone.layers.set(1);
  benchZone.userData = { pickType: 'zone', zoneId: 'garden_bench' };
  benchGroup.add(benchSeat, benchBack, benchZone);
  worldGroup.add(benchGroup);

  // 12. Starlight Open-Air Cinema
  const cinemaGroup = new THREE.Group();
  cinemaGroup.position.set(1.8, groundHeightAt(1.8, 9.8), 9.8);
  cinemaGroup.rotation.y = Math.PI;
  const frameBack = new THREE.Mesh(
    new THREE.BoxGeometry(3.8, 2.25, 0.24),
    new THREE.MeshStandardMaterial({ color: 0x3b2c25, roughness: 0.6 }),
  );
  frameBack.position.y = 1.65;
  const cinemaScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(3.45, 1.92),
    new THREE.MeshStandardMaterial({
      map: textures.tvScreen,
      emissiveMap: textures.tvScreen,
      emissive: 0xffffff,
      emissiveIntensity: 0.55,
      roughness: 0.15,
    }),
  );
  cinemaScreen.position.set(0, 1.65, 0.13);
  const outdoorSofaMat = new THREE.MeshStandardMaterial({ color: 0xe69597, roughness: 0.88 });
  const sofa = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.36, 0.95), outdoorSofaMat);
  sofa.position.set(0, 0.2, 2.2);
  sofa.castShadow = true;
  const sofaOutdoorBack = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.54, 0.2), outdoorSofaMat);
  sofaOutdoorBack.position.set(0, 0.54, 2.6);
  const sofaOutdoorArmL = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.44, 0.95), outdoorSofaMat);
  sofaOutdoorArmL.position.set(-1.32, 0.38, 2.2);
  const sofaOutdoorArmR = sofaOutdoorArmL.clone();
  sofaOutdoorArmR.position.set(1.32, 0.38, 2.2);
  const cinemaZone = new THREE.Mesh(new THREE.BoxGeometry(4.0, 2.8, 3.2), new THREE.MeshBasicMaterial({ visible: false }));
  cinemaZone.position.set(0, 1.3, 1.0);
  cinemaZone.layers.set(1);
  cinemaZone.userData = { pickType: 'zone', zoneId: 'cinema' };
  cinemaGroup.add(frameBack, cinemaScreen, sofa, sofaOutdoorBack, sofaOutdoorArmL, sofaOutdoorArmR, cinemaZone);
  worldGroup.add(cinemaGroup);

  // 13. Mega City Skyscrapers, Hospital, University, Station, Airport, Village, Waterfall & Birds
  const cityHandles = buildMegaCityAndNature(
    worldGroup,
    scene,
    textures,
    waterMat,
    createWarmWindowMat,
    lanternLights,
    groundHeightAt,
  );

  // 13b. Urban Street Realism (Sidewalks, Zebra Crosswalks, Animated Traffic Signals, Bus Shelter, Cafe Patios, Fountain Jet, Grass Tufts)
  const realism = buildWorldRealismDetails(worldGroup, textures, groundHeightAt);

  // 13c. GTA 5 / PUBG / Free Fire Open-World Landmarks (Curved Palms, Guardrails, Gantries, Neon Billboards, Cliff Boulders, Watchtower, Patrol Chopper)
  const gtaProps = buildGTAAndPUBGWorldProps(worldGroup, textures, groundHeightAt);

  // 13e. v3.0 Accessible City Interiors, Amusement Park, Football Stadium, Multi-Level Parking, Flyover & Whispering Forest
  const interiors = buildWorldInteriorsAndV3Landmarks(worldGroup, textures, createWarmWindowMat, groundHeightAt);

  // 13d. Detailed Public / Citizen NPCs (24 articulated walkers, park chatters, mall shoppers & station travelers)
  const citizens = buildPublicCitizens(textures.contactShadow);
  worldGroup.add(citizens.group);

  // 13f. Autonomous AI Pets (Bruno, Simba, Milo, Cleo)
  const pets = buildWorldPets(textures.contactShadow);
  worldGroup.add(pets.group);

  // 14. Fairy String Lights over central meadow
  const poleAnchors: [number, number][] = [
    [-7.4, 3.8],
    [-2.5, -5.8],
    [3.8, -5.4],
    [4.4, 2.0],
  ];
  for (const [px, pz] of poleAnchors) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 3.3, 8), woodMat);
    pole.position.set(px, groundHeightAt(px, pz) + 1.65, pz);
    worldGroup.add(pole);
  }
  const bulbMat = new THREE.MeshStandardMaterial({
    color: 0xfff5c0,
    emissive: 0xffc86b,
    emissiveIntensity: 0.3,
    roughness: 0.2,
  });
  for (let s = 0; s < poleAnchors.length - 1; s++) {
    const [x1, z1] = poleAnchors[s];
    const [x2, z2] = poleAnchors[s + 1];
    const p1 = new THREE.Vector3(x1, groundHeightAt(x1, z1) + 3.15, z1);
    const p2 = new THREE.Vector3(x2, groundHeightAt(x2, z2) + 3.15, z2);
    const mid = p1.clone().lerp(p2, 0.5);
    mid.y -= 0.72;
    const curve = new THREE.QuadraticBezierCurve3(p1, mid, p2);
    worldGroup.add(
      new THREE.Mesh(new THREE.TubeGeometry(curve, 16, 0.014, 6, false), new THREE.MeshBasicMaterial({ color: 0x3b312a })),
    );
    for (let b = 1; b <= 5; b++) {
      const bp = curve.getPoint(b / 6);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 8), bulbMat.clone());
      bulb.position.copy(bp);
      bulb.position.y -= 0.06;
      worldGroup.add(bulb);
      stringLightBulbs.push(bulb);
    }
  }

  // 15. Instanced Dense Forests (Pine, Green Oak, Cherry Blossom Trees across the entire 320m world)
  const treeCount = 135;
  const trunkGeo = new THREE.CylinderGeometry(0.28, 0.42, 3.2, 8);
  trunkGeo.translate(0, 1.6, 0);
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x765438, roughness: 0.9 });
  const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, treeCount);
  trunks.castShadow = true;
  const crownGeo = new THREE.DodecahedronGeometry(1.9, 1);
  const crownMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85 });
  const crownsA = new THREE.InstancedMesh(crownGeo, crownMat, treeCount);
  crownsA.castShadow = true;
  const crownsB = new THREE.InstancedMesh(crownGeo, crownMat, treeCount);
  crownsB.castShadow = true;

  const dummy = new THREE.Object3D();
  const cTmp = new THREE.Color();
  const paletteGreens = [0x619949, 0x76a84f, 0x4f823f, 0x3c6e3b, 0xffb7c5];
  let treePlaced = 0;
  let treeTry = 0;

  while (treePlaced < treeCount && treeTry < 1100) {
    treeTry++;
    const angle = rand() * Math.PI * 2;
    const rad = 20.0 + rand() * 54.0;
    const tx = Math.cos(angle) * rad;
    const tz = Math.sin(angle) * rad;
    // Keep roads, rail track, lagoon, house, city, airport & plazas clear
    if (Math.hypot(tx - 21.5, tz + 3.2) < 14.5) continue;
    if (Math.abs(tx - 7.0) < 5.0) continue;
    if (Math.abs(tz + 20.5) < 4.5) continue;
    if (Math.abs(tz - 28.0) < 4.5) continue;
    if (Math.hypot(tx + 18.0, tz + 14.0) < 11.5) continue;
    if (Math.hypot(tx - 19.0, tz + 27.0) < 14.0) continue;
    if (Math.hypot(tx - 36.0, tz - 34.0) < 16.0) continue;
    if (Math.hypot(tx + 5.5, tz + 32.0) < 8.5) continue;
    if (Math.hypot(tx - 31.0, tz + 34.0) < 8.5) continue;
    if (Math.hypot(tx + 29.0, tz - 17.5) < 8.5) continue;

    const gy = groundHeightAt(tx, tz) - 0.15;
    const sc = 0.85 + rand() * 0.72;
    dummy.position.set(tx, gy, tz);
    dummy.scale.set(sc, sc * (0.9 + rand() * 0.35), sc);
    dummy.rotation.y = rand() * Math.PI * 2;
    dummy.updateMatrix();
    trunks.setMatrixAt(treePlaced, dummy.matrix);

    dummy.position.set(tx, gy + 3.4 * sc, tz);
    dummy.scale.set(sc * 1.15, sc * 0.95, sc * 1.15);
    dummy.updateMatrix();
    crownsA.setMatrixAt(treePlaced, dummy.matrix);
    cTmp.setHex(paletteGreens[Math.floor(rand() * paletteGreens.length)]);
    crownsA.setColorAt(treePlaced, cTmp);

    dummy.position.set(tx + (rand() - 0.5) * 1.1 * sc, gy + 4.7 * sc, tz + (rand() - 0.5) * 1.1 * sc);
    dummy.scale.set(sc * 0.78, sc * 0.72, sc * 0.78);
    dummy.updateMatrix();
    crownsB.setMatrixAt(treePlaced, dummy.matrix);
    cTmp.offsetHSL(0.02, 0.04, 0.05);
    crownsB.setColorAt(treePlaced, cTmp);
    treePlaced++;
  }
  trunks.count = treePlaced;
  crownsA.count = treePlaced;
  crownsB.count = treePlaced;
  trunks.computeBoundingSphere();
  crownsA.computeBoundingSphere();
  crownsB.computeBoundingSphere();
  worldGroup.add(trunks, crownsA, crownsB);

  // 16. Instanced Wildflowers
  const flowerCount = 320;
  const petalInstGeo = new THREE.CylinderGeometry(0.16, 0.16, 0.03, 7);
  const flowerPetals = new THREE.InstancedMesh(
    petalInstGeo,
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.65 }),
    flowerCount,
  );
  const flowerCenters = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.075, 8, 6),
    new THREE.MeshStandardMaterial({ color: 0xf7b731, roughness: 0.55 }),
    flowerCount,
  );
  const flowerTints = [0xfffef8, 0xffe066, 0xffcad4, 0xffffff, 0xffdf7f];
  let placed = 0;
  let attempts = 0;
  while (placed < flowerCount && attempts < 1400) {
    attempts++;
    const fx = (rand() - 0.5) * 52;
    const fz = (rand() - 0.5) * 46;
    if (Math.hypot(fx - 21.5, fz + 3.2) < 14.0) continue;
    if (Math.abs(fx - 7.0) < 3.6 || Math.abs(fz + 20.5) < 3.4) continue;
    if (Math.hypot(fx + 18.0, fz + 14.0) < 9.5) continue;
    if (Math.hypot(fx + 4.2, fz - 2.2) < 2.6) continue;
    if (Math.hypot(fx, fz - 1.2) < 2.0) continue;
    const fy = groundHeightAt(fx, fz);
    const sc = 0.72 + rand() * 0.65;
    dummy.position.set(fx, fy + 0.14 * sc, fz);
    dummy.rotation.set((rand() - 0.5) * 0.25, rand() * Math.PI * 2, (rand() - 0.5) * 0.25);
    dummy.scale.setScalar(sc);
    dummy.updateMatrix();
    flowerPetals.setMatrixAt(placed, dummy.matrix);
    flowerCenters.setMatrixAt(placed, dummy.matrix);
    cTmp.setHex(flowerTints[Math.floor(rand() * flowerTints.length)]);
    flowerPetals.setColorAt(placed, cTmp);
    placed++;
  }
  flowerPetals.count = placed;
  flowerCenters.count = placed;
  flowerPetals.computeBoundingSphere();
  flowerCenters.computeBoundingSphere();
  const flowersGroup = new THREE.Group();
  flowersGroup.add(flowerPetals, flowerCenters);
  worldGroup.add(flowersGroup);

  // 17. Butterflies, Night Fireflies, Rain, Snowfall, Wind Petals
  const butterflies: WorldHandles['butterflies'] = [];
  const bfColors = [0xffd166, 0xff9eb5, 0x90e0ef, 0xfff3b0];
  for (let i = 0; i < 10; i++) {
    const g = new THREE.Group();
    const wMat = new THREE.MeshBasicMaterial({ color: bfColors[i % bfColors.length], side: THREE.DoubleSide });
    const wGeo = new THREE.CircleGeometry(0.11, 6);
    const leftWing = new THREE.Mesh(wGeo, wMat);
    leftWing.position.x = -0.07;
    const rightWing = new THREE.Mesh(wGeo, wMat);
    rightWing.position.x = 0.07;
    g.add(leftWing, rightWing);
    const center = new THREE.Vector3((rand() - 0.5) * 18, 1.8 + rand() * 1.4, (rand() - 0.5) * 16);
    g.position.copy(center);
    scene.add(g);
    butterflies.push({ group: g, leftWing, rightWing, center, radius: 1.5 + rand() * 2.4, speed: 0.6 + rand() * 0.7, phase: rand() * Math.PI * 2 });
  }

  const ffCount = 75;
  const ffPos = new Float32Array(ffCount * 3);
  for (let i = 0; i < ffCount; i++) {
    ffPos[i * 3] = (rand() - 0.5) * 44;
    ffPos[i * 3 + 1] = 0.8 + rand() * 4.2;
    ffPos[i * 3 + 2] = (rand() - 0.5) * 40;
  }
  const ffGeo = new THREE.BufferGeometry();
  ffGeo.setAttribute('position', new THREE.BufferAttribute(ffPos, 3));
  const fireflyMat = new THREE.PointsMaterial({
    map: textures.glowSprite,
    color: 0xffe680,
    size: 0.72,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const fireflies = new THREE.Points(ffGeo, fireflyMat);
  scene.add(fireflies);

  const rainCount = 720;
  const rainPos = new Float32Array(rainCount * 3);
  for (let i = 0; i < rainCount; i++) {
    rainPos[i * 3] = (rand() - 0.5) * 60;
    rainPos[i * 3 + 1] = rand() * 18;
    rainPos[i * 3 + 2] = (rand() - 0.5) * 60;
  }
  const rainGeo = new THREE.BufferGeometry();
  rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
  const rainMat = new THREE.PointsMaterial({
    color: 0xcbe4f7,
    size: 0.17,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const rainPoints = new THREE.Points(rainGeo, rainMat);
  scene.add(rainPoints);

  const snowCount = 560;
  const snowPos = new Float32Array(snowCount * 3);
  for (let i = 0; i < snowCount; i++) {
    snowPos[i * 3] = (rand() - 0.5) * 62;
    snowPos[i * 3 + 1] = rand() * 20;
    snowPos[i * 3 + 2] = (rand() - 0.5) * 62;
  }
  const snowGeo = new THREE.BufferGeometry();
  snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPos, 3));
  const snowMat = new THREE.PointsMaterial({
    map: textures.glowSprite,
    color: 0xffffff,
    size: 0.38,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const snowPoints = new THREE.Points(snowGeo, snowMat);
  scene.add(snowPoints);

  const petalCount = 110;
  const petalPos = new Float32Array(petalCount * 3);
  for (let i = 0; i < petalCount; i++) {
    petalPos[i * 3] = (rand() - 0.5) * 44;
    petalPos[i * 3 + 1] = 0.5 + rand() * 10;
    petalPos[i * 3 + 2] = (rand() - 0.5) * 40;
  }
  const pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute('position', new THREE.BufferAttribute(petalPos, 3));
  const petalsMat = new THREE.PointsMaterial({
    color: 0xffd1dc,
    size: 0.25,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const petalsPoints = new THREE.Points(pGeo, petalsMat);
  scene.add(petalsPoints);

  const flightSpace = buildSpaceAndFlight(scene);

  return {
    waterUniforms,
    stringLightBulbs,
    warmWindows,
    lanternLights,
    sunMesh,
    moonMesh,
    skyMaterial,
    starsPoints,
    cloudsGroup,
    butterflies,
    birds: cityHandles.birds,
    waterfallFoam: cityHandles.waterfallFoam,
    vehicles,
    heroCar,
    heroCarSlot,
    boats,
    fishes,
    citizens,
    pets,
    realism,
    gtaProps,
    interiors,
    flightSpace,
    houseHdExtras: houseHandles.hdExtrasGroup,
    applyHomeCustomization: houseHandles.applyCustomization,
    flowersGroup,
    puddleMat,
    fireflies,
    fireflyMat,
    rainPoints,
    rainMat,
    snowPoints,
    snowMat,
    petalsPoints,
    petalsMat,
    terrainMat,
    dispose: () => {
      flightSpace.dispose();
      terrainGeo.dispose();
      starsGeo.dispose();
      ffGeo.dispose();
      rainGeo.dispose();
      snowGeo.dispose();
      pGeo.dispose();
      scene.remove(
        worldGroup,
        skyDome,
        sunMesh,
        moonMesh,
        starsPoints,
        cloudsGroup,
        fireflies,
        rainPoints,
        snowPoints,
        petalsPoints,
      );
    },
  };
}
