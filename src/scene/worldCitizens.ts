import * as THREE from 'three';
import { CITY_NPCS } from '../data/catalog';

export interface CitizenAgent {
  root: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  head: THREE.Group;
  umbrella: THREE.Group;
  behavior: 'stroll' | 'chat' | 'wait';
  startPos: THREE.Vector3;
  endPos: THREE.Vector3;
  lookTarget?: THREE.Vector3;
  speed: number;
  phase: number;
  baseScale: number;
  npcId?: string;
}

export interface CitizensHandle {
  group: THREE.Group;
  agents: CitizenAgent[];
  setVisibleCount: (count: number) => void;
  update: (
    dt: number,
    elapsed: number,
    isRaining: boolean,
    speedScale: number,
    groundHeightAt: (x: number, z: number) => number,
    timeOfDay?: string,
  ) => void;
}

interface CitizenSpec {
  behavior: 'stroll' | 'chat' | 'wait';
  start: [number, number];
  end: [number, number];
  lookAt?: [number, number];
  shirt: number;
  pants: number;
  skin: number;
  hair: number;
  hairStyle: 'short' | 'bun' | 'cap' | 'bob';
  prop: 'bag' | 'backpack' | 'coffee' | 'phone' | 'none';
  speed: number;
}

const CITIZEN_SPECS: CitizenSpec[] = [
  // Sidewalk walkers along North-South City Avenue
  { behavior: 'stroll', start: [4.3, -18], end: [4.3, 6], shirt: 0x3b82f6, pants: 0x2b3445, skin: 0xd99b72, hair: 0x221b18, hairStyle: 'short', prop: 'backpack', speed: 1.35 },
  { behavior: 'stroll', start: [9.6, 12], end: [9.6, -15], shirt: 0xe66a78, pants: 0x262933, skin: 0xe6b08a, hair: 0x2d1e17, hairStyle: 'bun', prop: 'bag', speed: 1.22 },
  { behavior: 'stroll', start: [4.4, 21], end: [4.4, -4], shirt: 0x10b981, pants: 0x334155, skin: 0xc6865c, hair: 0x1c1816, hairStyle: 'cap', prop: 'phone', speed: 1.4 },
  { behavior: 'stroll', start: [9.5, -28], end: [9.5, -5], shirt: 0xf59e0b, pants: 0x1e293b, skin: 0xe2a882, hair: 0x38251a, hairStyle: 'bob', prop: 'coffee', speed: 1.18 },

  // East-West City Boulevard Sidewalk Walkers
  { behavior: 'stroll', start: [-14, -17.9], end: [24, -17.9], shirt: 0x6366f1, pants: 0x27303f, skin: 0xd5976d, hair: 0x1e1916, hairStyle: 'short', prop: 'bag', speed: 1.3 },
  { behavior: 'stroll', start: [28, -23.1], end: [-8, -23.1], shirt: 0xec4899, pants: 0x2c3340, skin: 0xebba96, hair: 0x3c271b, hairStyle: 'bun', prop: 'coffee', speed: 1.24 },

  // Central Fountain Park & Bistro Patio Chatting Pairs
  { behavior: 'chat', start: [-4.4, -11.5], end: [-4.4, -11.5], lookAt: [-3.4, -11.3], shirt: 0xef4444, pants: 0x1f2937, skin: 0xce8c64, hair: 0x1c1715, hairStyle: 'short', prop: 'coffee', speed: 0 },
  { behavior: 'chat', start: [-3.4, -11.3], end: [-3.4, -11.3], lookAt: [-4.4, -11.5], shirt: 0x14b8a6, pants: 0x2b3445, skin: 0xe6af8a, hair: 0x302018, hairStyle: 'bob', prop: 'none', speed: 0 },

  // Grand Shopping Mall Shoppers
  { behavior: 'stroll', start: [11.2, 6.8], end: [11.2, 14.5], shirt: 0xa855f7, pants: 0x1e293b, skin: 0xe3ac86, hair: 0x241914, hairStyle: 'bun', prop: 'bag', speed: 1.15 },
  { behavior: 'chat', start: [12.4, 13.6], end: [12.4, 13.6], lookAt: [13.3, 13.4], shirt: 0x0ea5e9, pants: 0x334155, skin: 0xc98860, hair: 0x1e1815, hairStyle: 'cap', prop: 'bag', speed: 0 },
  { behavior: 'chat', start: [13.3, 13.4], end: [13.3, 13.4], lookAt: [12.4, 13.6], shirt: 0xf97316, pants: 0x262f3d, skin: 0xdeb08c, hair: 0x2e1f18, hairStyle: 'bob', prop: 'phone', speed: 0 },

  // Railway Station & Bus Shelter Commuters
  { behavior: 'wait', start: [-14.2, 23.6], end: [-14.2, 23.6], lookAt: [-14.2, 28.0], shirt: 0x475569, pants: 0x1e293b, skin: 0xd09168, hair: 0x1a1615, hairStyle: 'short', prop: 'backpack', speed: 0 },
  { behavior: 'wait', start: [-9.8, 23.8], end: [-9.8, 23.8], lookAt: [-9.8, 28.0], shirt: 0xbe185d, pants: 0x293241, skin: 0xe7b48e, hair: 0x2d1e16, hairStyle: 'bun', prop: 'bag', speed: 0 },
  { behavior: 'wait', start: [4.0, 5.5], end: [4.0, 5.5], lookAt: [7.0, 5.5], shirt: 0x059669, pants: 0x252e3d, skin: 0xc6855c, hair: 0x1b1715, hairStyle: 'short', prop: 'phone', speed: 0 },

  // Bistro Café Outdoor Patrons
  { behavior: 'chat', start: [10.8, -11.4], end: [10.8, -11.4], lookAt: [11.6, -11.9], shirt: 0xd97706, pants: 0x242c3a, skin: 0xdc9f78, hair: 0x291c15, hairStyle: 'bob', prop: 'coffee', speed: 0 },
  { behavior: 'chat', start: [11.6, -11.9], end: [11.6, -11.9], lookAt: [10.8, -11.4], shirt: 0x2563eb, pants: 0x1e293b, skin: 0xc88961, hair: 0x1d1816, hairStyle: 'short', prop: 'none', speed: 0 },

  // Golden Beach Promenade & Waterfront Walkers
  { behavior: 'stroll', start: [13.2, 1.8], end: [14.6, 7.2], shirt: 0x38bdf8, pants: 0x94a3b8, skin: 0xdead86, hair: 0x2b1c15, hairStyle: 'cap', prop: 'none', speed: 1.1 },
  { behavior: 'stroll', start: [18.2, 7.0], end: [19.4, 2.2], shirt: 0xfb7185, pants: 0xf1f5f9, skin: 0xe6b28c, hair: 0x38241a, hairStyle: 'bun', prop: 'bag', speed: 1.05 },

  // Green Village Market Shoppers & Walkers
  { behavior: 'stroll', start: [-31.5, 16.0], end: [-24.5, 19.2], shirt: 0xeab308, pants: 0x334155, skin: 0xcf8e64, hair: 0x1f1815, hairStyle: 'short', prop: 'bag', speed: 1.15 },
  { behavior: 'chat', start: [-27.2, 16.2], end: [-27.2, 16.2], lookAt: [-28.2, 16.6], shirt: 0x16a34a, pants: 0x27303f, skin: 0xe2ab84, hair: 0x2e1f17, hairStyle: 'bun', prop: 'none', speed: 0 },

  // University Campus & Hospital Courtyard
  { behavior: 'stroll', start: [26.5, -27.5], end: [34.5, -27.5], shirt: 0x7c3aed, pants: 0x1e293b, skin: 0xd99d74, hair: 0x1f1916, hairStyle: 'short', prop: 'backpack', speed: 1.25 },
  { behavior: 'stroll', start: [-9.0, -25.8], end: [-2.0, -25.8], shirt: 0x0284c7, pants: 0xf8fafc, skin: 0xe4ae88, hair: 0x2e2019, hairStyle: 'bob', prop: 'phone', speed: 1.2 },

  // Park Garden & Skyline Walkers
  { behavior: 'stroll', start: [0.6, -15.5], end: [2.8, -9.2], shirt: 0xe11d48, pants: 0x27303f, skin: 0xd5966c, hair: 0x1b1715, hairStyle: 'cap', prop: 'coffee', speed: 1.12 },
  { behavior: 'stroll', start: [14.0, -22.2], end: [23.5, -22.2], shirt: 0x0d9488, pants: 0x1e293b, skin: 0xe6b28b, hair: 0x2d1e17, hairStyle: 'short', prop: 'bag', speed: 1.28 },
];

export function buildPublicCitizens(
  contactShadowTex: THREE.Texture,
): CitizensHandle {
  const group = new THREE.Group();
  group.name = 'public_citizens_crowd';

  const shoeMat = new THREE.MeshStandardMaterial({ color: 0x22252a, roughness: 0.72 });
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x1a1512, roughness: 0.3 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xfafafa, roughness: 0.5 });
  const umbrellaMat = new THREE.MeshStandardMaterial({ color: 0x3b82f6, roughness: 0.45, side: THREE.DoubleSide });
  const handleMat = new THREE.MeshStandardMaterial({ color: 0x2b2d30, roughness: 0.5 });

  const agents: CitizenAgent[] = CITIZEN_SPECS.map((spec, idx) => {
    const root = new THREE.Group();
    const baseScale = 0.94 + (idx % 5) * 0.032;
    root.scale.setScalar(baseScale);

    const skinMat = new THREE.MeshStandardMaterial({ color: spec.skin, roughness: 0.68 });
    const shirtMat = new THREE.MeshStandardMaterial({ color: spec.shirt, roughness: 0.76 });
    const pantsMat = new THREE.MeshStandardMaterial({ color: spec.pants, roughness: 0.84 });
    const hairMat = new THREE.MeshStandardMaterial({ color: spec.hair, roughness: 0.75 });

    // Grounded soft shadow
    const shadow = new THREE.Mesh(
      new THREE.PlaneGeometry(0.85, 0.85),
      new THREE.MeshBasicMaterial({
        map: contactShadowTex,
        transparent: true,
        opacity: 0.48,
        depthWrite: false,
      }),
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.015;
    root.add(shadow);

    // Legs (articulated at hip y = 0.72)
    const makeLeg = (xOff: number) => {
      const legGroup = new THREE.Group();
      legGroup.position.set(xOff, 0.72, 0);
      const legMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.46, 4, 8), pantsMat);
      legMesh.position.y = -0.32;
      legMesh.castShadow = true;
      const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.1, 0.26), shoeMat);
      shoe.position.set(0, -0.665, 0.04);
      shoe.castShadow = true;
      legGroup.add(legMesh, shoe);
      return legGroup;
    };
    const leftLeg = makeLeg(-0.11);
    const rightLeg = makeLeg(0.11);
    root.add(leftLeg, rightLeg);

    // Torso & Collar Accent
    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.19, 0.36, 6, 10), shirtMat);
    torso.position.y = 1.02;
    torso.scale.set(1.12, 1.0, 0.78);
    torso.castShadow = true;
    const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.06, 10), shoeMat);
    belt.position.y = 0.77;
    belt.scale.set(1.06, 1, 0.76);
    root.add(torso, belt);

    // Optional Backpack
    if (spec.prop === 'backpack') {
      const pack = new THREE.Mesh(
        new THREE.BoxGeometry(0.28, 0.34, 0.14),
        new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.72 }),
      );
      pack.position.set(0, 1.04, -0.2);
      pack.castShadow = true;
      root.add(pack);
    }

    // Arms (articulated at shoulder y = 1.24)
    const makeArm = (xOff: number) => {
      const armGroup = new THREE.Group();
      armGroup.position.set(xOff, 1.24, 0);
      const sleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.065, 0.32, 4, 8), shirtMat);
      sleeve.position.y = -0.2;
      sleeve.castShadow = true;
      const hand = new THREE.Mesh(new THREE.SphereGeometry(0.062, 8, 8), skinMat);
      hand.position.y = -0.42;
      armGroup.add(sleeve, hand);
      return armGroup;
    };
    const leftArm = makeArm(-0.25);
    const rightArm = makeArm(0.25);

    if (spec.prop === 'bag') {
      const bag = new THREE.Mesh(
        new THREE.BoxGeometry(0.16, 0.22, 0.12),
        new THREE.MeshStandardMaterial({ color: 0xf43f5e, roughness: 0.6 }),
      );
      bag.position.set(0.03, -0.52, 0.02);
      rightArm.add(bag);
    } else if (spec.prop === 'coffee') {
      const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.035, 0.12, 10), whiteMat);
      cup.position.set(0, -0.44, 0.06);
      rightArm.add(cup);
    } else if (spec.prop === 'phone') {
      const phone = new THREE.Mesh(
        new THREE.BoxGeometry(0.06, 0.11, 0.015),
        new THREE.MeshStandardMaterial({ color: 0x1e293b, emissive: 0x60a5fa, emissiveIntensity: 0.35 }),
      );
      phone.position.set(0, -0.42, 0.08);
      rightArm.add(phone);
    }

    // Rain Umbrella attached to leftArm (shown when raining)
    const umbrella = new THREE.Group();
    const uStick = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.9, 6), handleMat);
    uStick.position.y = 0.45;
    const uDome = new THREE.Mesh(
      new THREE.ConeGeometry(0.55, 0.24, 12, 1, true),
      umbrellaMat,
    );
    uDome.position.y = 0.9;
    umbrella.add(uStick, uDome);
    umbrella.position.set(0, -0.4, 0.06);
    umbrella.rotation.x = 0.35;
    umbrella.visible = false;
    leftArm.add(umbrella);

    root.add(leftArm, rightArm);

    // Head + Facial Eyes + Hair Detail
    const head = new THREE.Group();
    head.position.set(0, 1.48, 0);
    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.175, 14, 12), skinMat);
    skull.scale.set(0.95, 1.05, 0.95);
    skull.castShadow = true;
    head.add(skull);

    for (const ex of [-0.06, 0.06]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.02, 8, 8), eyeMat);
      eye.position.set(ex, 0.02, 0.155);
      head.add(eye);
    }

    if (spec.hairStyle === 'short') {
      const hair = new THREE.Mesh(new THREE.SphereGeometry(0.185, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.58), hairMat);
      hair.position.y = 0.02;
      hair.rotation.x = -0.18;
      head.add(hair);
    } else if (spec.hairStyle === 'bun') {
      const hair = new THREE.Mesh(new THREE.SphereGeometry(0.185, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.62), hairMat);
      hair.position.y = 0.02;
      hair.rotation.x = -0.12;
      const bun = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 8), hairMat);
      bun.position.set(0, 0.13, -0.15);
      head.add(hair, bun);
    } else if (spec.hairStyle === 'bob') {
      const hair = new THREE.Mesh(new THREE.SphereGeometry(0.195, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.72), hairMat);
      hair.position.set(0, 0.01, -0.02);
      head.add(hair);
    } else if (spec.hairStyle === 'cap') {
      const capMat = new THREE.MeshStandardMaterial({ color: spec.shirt, roughness: 0.65 });
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.186, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.5), capMat);
      cap.position.y = 0.03;
      const visor = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.025, 0.15), capMat);
      visor.position.set(0, 0.05, 0.16);
      visor.rotation.x = 0.15;
      head.add(cap, visor);
    }

    root.add(head);

    const npcMeta = CITY_NPCS[idx];
    if (npcMeta) {
      const hitProxy = new THREE.Mesh(
        new THREE.CylinderGeometry(0.48, 0.48, 1.85, 8),
        new THREE.MeshBasicMaterial({ visible: false }),
      );
      hitProxy.position.y = 0.92;
      hitProxy.layers.set(1);
      hitProxy.userData = { pickType: 'npc', npcId: npcMeta.id };
      root.add(hitProxy);
    }

    const startPos = new THREE.Vector3(spec.start[0], 0, spec.start[1]);
    const endPos = new THREE.Vector3(spec.end[0], 0, spec.end[1]);
    root.position.copy(startPos);
    group.add(root);

    return {
      root,
      leftArm,
      rightArm,
      leftLeg,
      rightLeg,
      head,
      umbrella,
      behavior: spec.behavior,
      startPos,
      endPos,
      lookTarget: spec.lookAt ? new THREE.Vector3(spec.lookAt[0], 0, spec.lookAt[1]) : undefined,
      speed: spec.speed,
      phase: (idx * 0.73) % (Math.PI * 2),
      baseScale,
      npcId: npcMeta?.id,
    };
  });

  const setVisibleCount = (count: number) => {
    for (let i = 0; i < agents.length; i++) {
      agents[i].root.visible = i < count;
    }
  };

  // Default: medium = 16 visible citizens
  setVisibleCount(16);

  const update = (
    _dt: number,
    elapsed: number,
    isRaining: boolean,
    speedScale: number,
    groundHeightAt: (x: number, z: number) => number,
    timeOfDay = 'afternoon',
  ) => {
    const todFactor = timeOfDay === 'night' ? 0.65 : timeOfDay === 'morning' ? 1.1 : 1.0;
    // Dynamic time-of-day routine shift: evening/night shifts some citizens toward Bistro/Mall/Park plazas
    const routineShiftX =
      timeOfDay === 'morning' ? -0.6 : timeOfDay === 'evening' ? 0.9 : timeOfDay === 'night' ? 1.3 : 0;
    const routineShiftZ =
      timeOfDay === 'morning' ? -0.4 : timeOfDay === 'evening' ? 0.8 : timeOfDay === 'night' ? -0.7 : 0;

    for (let idx = 0; idx < agents.length; idx++) {
      const a = agents[idx];
      if (!a.root.visible) continue;

      a.umbrella.visible = isRaining;
      const sx = a.startPos.x + (idx % 3 === 0 ? routineShiftX : 0);
      const sz = a.startPos.z + (idx % 2 === 0 ? routineShiftZ : 0);
      const ex = a.endPos.x + (idx % 3 === 0 ? routineShiftX : 0);
      const ez = a.endPos.z + (idx % 2 === 0 ? routineShiftZ : 0);

      if (a.behavior === 'stroll') {
        const dist = Math.hypot(ex - sx, ez - sz);
        const travelFreq = (a.speed * speedScale * todFactor) / Math.max(2, dist);
        const rawT = (elapsed * travelFreq + a.phase * 0.15) % 2;
        const goingForward = rawT <= 1;
        const pingPong = goingForward ? rawT : 2 - rawT;
        const smooth = pingPong * pingPong * (3 - 2 * pingPong);

        const x = THREE.MathUtils.lerp(sx, ex, smooth);
        const z = THREE.MathUtils.lerp(sz, ez, smooth);
        const gy = groundHeightAt(x, z);
        const stepFreq = 7.2 * speedScale;
        const swing = Math.sin(elapsed * stepFreq + a.phase) * 0.48;
        const bob = Math.abs(Math.cos(elapsed * stepFreq + a.phase)) * 0.012;

        a.root.position.set(x, gy + bob, z);
        const dx = goingForward ? ex - sx : sx - ex;
        const dz = goingForward ? ez - sz : sz - ez;
        a.root.rotation.y = Math.atan2(dx, dz);

        a.leftLeg.rotation.x = swing;
        a.rightLeg.rotation.x = -swing;
        a.leftArm.rotation.x = isRaining ? -0.95 : -swing * 0.72;
        a.rightArm.rotation.x = swing * 0.72;
        a.head.rotation.y = Math.sin(elapsed * 0.9 + a.phase) * 0.14;
        a.head.rotation.x = 0;
      } else {
        const gy = groundHeightAt(sx, sz);
        a.root.position.set(sx, gy, sz);
        if (a.lookTarget) {
          a.root.rotation.y = Math.atan2(
            a.lookTarget.x - sx,
            a.lookTarget.z - sz,
          );
        }
        a.leftLeg.rotation.x = 0;
        a.rightLeg.rotation.x = 0;
        if (a.behavior === 'chat') {
          const gesture = Math.sin(elapsed * 3.1 + a.phase) * 0.25;
          a.rightArm.rotation.x = -0.35 + gesture;
          a.leftArm.rotation.x = isRaining ? -0.95 : -0.15 - gesture * 0.4;
          a.head.rotation.x = Math.sin(elapsed * 2.4 + a.phase) * 0.09;
          a.head.rotation.y = Math.sin(elapsed * 1.1 + a.phase) * 0.12;
        } else {
          a.leftArm.rotation.x = isRaining ? -0.95 : 0.04;
          a.rightArm.rotation.x = -0.25;
          a.head.rotation.y = Math.sin(elapsed * 0.7 + a.phase) * 0.22;
          a.head.rotation.x = Math.sin(elapsed * 1.3 + a.phase) * 0.06;
        }
      }
    }
  };

  return { group, agents, setVisibleCount, update };
}
