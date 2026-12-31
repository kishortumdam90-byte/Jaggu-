import * as THREE from 'three';
import type { ActivityId, CharacterId, Emotion } from '../types/world';

export interface CharacterRig {
  id: CharacterId;
  root: THREE.Group;
  bodyGroup: THREE.Group;
  headGroup: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftKnee: THREE.Group;
  rightKnee: THREE.Group;
  tail: THREE.Mesh;
  leftEye: THREE.Group;
  rightEye: THREE.Group;
  leftPupil: THREE.Group;
  rightPupil: THREE.Group;
  leftEyelid: THREE.Mesh;
  rightEyelid: THREE.Mesh;
  leftBrow: THREE.Mesh;
  rightBrow: THREE.Mesh;
  mouthOpen: THREE.Group;
  mouthSmile: THREE.Mesh;
  mouthFrown: THREE.Mesh;
  leftCheek: THREE.Mesh;
  rightCheek: THREE.Mesh;
  flowerCrown?: THREE.Group;
  pinkBow?: THREE.Group;
  scarf?: THREE.Group;
  bouquet?: THREE.Group;
  umbrella: THREE.Group;
  teaMug: THREE.Group;
  cameraProp: THREE.Group;
  giftBox: THREE.Group;
  spoonProp: THREE.Group;
  shoppingBag: THREE.Group;
  popcornBucket: THREE.Group;
  foodPlate: THREE.Group;
  bookProp: THREE.Group;
  gamepadProp: THREE.Group;
  cricketBat: THREE.Group;
  badmintonRacket: THREE.Group;
  boxingGloveL: THREE.Group;
  boxingGloveR: THREE.Group;
  fishingRod: THREE.Group;
  proposalProp: THREE.Group;
  contactShadow: THREE.Mesh;
  hitProxy: THREE.Mesh;
  // Runtime animation state
  position: THREE.Vector3;
  targetPos: THREE.Vector3;
  yOffset: number;
  targetYOffset: number;
  desiredFloorY: number;
  jumpY: number;
  isExternallyMoving: boolean;
  facingYaw: number;
  targetYaw: number;
  emotion: Emotion;
  activity: ActivityId;
  lipSync: number;
  lipOpenness: number;
  lipWidth: number;
  isTalking: boolean;
  isSitting: boolean;
  isLyingDown: boolean;
  isProposing: boolean;
  isHoldingHands: boolean;
  isWaving: boolean;
  wasSitting: boolean;
  standUpTimer: number;
  flipTimer: number;
  slapTimer: number;
  slapHitTimer: number;
  blinkTimer: number;
  blinkPhase: number;
  walkPhase: number;
  moveSpeedScale: number;
  emotionFlash: number;
  baseCheekScale: number;
  setOptions: (opts: {
    showFlowerCrown?: boolean;
    showPinkBow?: boolean;
    showScarf?: boolean;
    showBouquet?: boolean;
  }) => void;
  update: (
    dt: number,
    elapsed: number,
    groundY: number,
    isRaining: boolean,
    lookTarget: THREE.Vector3 | null,
  ) => void;
}

const _localLook = new THREE.Vector3();

function buildDaisyFlower(scale = 1): THREE.Group {
  const flower = new THREE.Group();
  const petalGeo = new THREE.SphereGeometry(0.044, 10, 8);
  petalGeo.scale(0.62, 0.24, 1.52);
  const petalMat = new THREE.MeshStandardMaterial({
    color: 0xfffef8,
    roughness: 0.55,
    metalness: 0,
  });
  for (let i = 0; i < 8; i++) {
    const angle = (i / 8) * Math.PI * 2;
    const petal = new THREE.Mesh(petalGeo, petalMat);
    petal.position.set(Math.sin(angle) * 0.056, 0, Math.cos(angle) * 0.056);
    petal.rotation.y = angle;
    flower.add(petal);
  }
  const center = new THREE.Mesh(
    new THREE.SphereGeometry(0.039, 12, 10),
    new THREE.MeshStandardMaterial({ color: 0xf7b731, roughness: 0.48, metalness: 0.04 }),
  );
  center.scale.set(1, 0.55, 1);
  center.position.y = 0.008;
  flower.add(center);
  flower.scale.setScalar(scale);
  return flower;
}

function buildUmbrella(colorHex: number): THREE.Group {
  const g = new THREE.Group();
  const handle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.022, 0.022, 0.92, 10),
    new THREE.MeshStandardMaterial({ color: 0x6b4423, roughness: 0.52, metalness: 0.1 }),
  );
  handle.position.y = 0.46;
  g.add(handle);

  const canopy = new THREE.Mesh(
    new THREE.SphereGeometry(0.70, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.46),
    new THREE.MeshStandardMaterial({
      color: colorHex,
      roughness: 0.38,
      metalness: 0.06,
      side: THREE.DoubleSide,
    }),
  );
  canopy.position.y = 0.56;
  canopy.castShadow = true;
  g.add(canopy);

  const tip = new THREE.Mesh(
    new THREE.SphereGeometry(0.045, 10, 8),
    new THREE.MeshStandardMaterial({ color: 0xf6c96c, roughness: 0.32, metalness: 0.45 }),
  );
  tip.position.y = 1.25;
  g.add(tip);

  g.visible = false;
  return g;
}

function buildTeaMug(colorHex: number): THREE.Group {
  const g = new THREE.Group();
  const cup = new THREE.Mesh(
    new THREE.CylinderGeometry(0.09, 0.075, 0.14, 16),
    new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.25, metalness: 0.08 }),
  );
  const teaLiquid = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.08, 0.014, 14),
    new THREE.MeshStandardMaterial({ color: 0x7b4c2d, roughness: 0.2 }),
  );
  teaLiquid.position.y = 0.063;
  const handle = new THREE.Mesh(
    new THREE.TorusGeometry(0.048, 0.014, 8, 14, Math.PI),
    new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.28 }),
  );
  handle.rotation.z = -Math.PI / 2;
  handle.position.set(0.088, 0, 0);
  g.add(cup, teaLiquid, handle);
  g.visible = false;
  return g;
}

function buildCameraProp(): THREE.Group {
  const g = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 0.16, 0.12),
    new THREE.MeshStandardMaterial({ color: 0x3b3533, roughness: 0.38, metalness: 0.4 }),
  );
  const lens = new THREE.Mesh(
    new THREE.CylinderGeometry(0.055, 0.062, 0.08, 16),
    new THREE.MeshStandardMaterial({ color: 0x222020, roughness: 0.18, metalness: 0.78 }),
  );
  lens.rotation.x = Math.PI / 2;
  lens.position.z = 0.08;
  const glass = new THREE.Mesh(
    new THREE.CircleGeometry(0.04, 14),
    new THREE.MeshStandardMaterial({ color: 0x87cefa, roughness: 0.06, metalness: 0.9 }),
  );
  glass.position.z = 0.122;
  const flash = new THREE.Mesh(
    new THREE.BoxGeometry(0.06, 0.04, 0.04),
    new THREE.MeshStandardMaterial({ color: 0xfff8dc, emissive: 0xfff3b0, emissiveIntensity: 0.45, roughness: 0.2 }),
  );
  flash.position.set(0.07, 0.085, 0.02);
  g.add(body, lens, glass, flash);
  g.visible = false;
  return g;
}

function buildGiftBox(): THREE.Group {
  const g = new THREE.Group();
  const box = new THREE.Mesh(
    new THREE.BoxGeometry(0.26, 0.22, 0.26),
    new THREE.MeshStandardMaterial({ color: 0xff8fa3, roughness: 0.42 }),
  );
  const ribbonX = new THREE.Mesh(
    new THREE.BoxGeometry(0.275, 0.23, 0.055),
    new THREE.MeshStandardMaterial({ color: 0xffd166, roughness: 0.28, metalness: 0.3 }),
  );
  const ribbonZ = new THREE.Mesh(
    new THREE.BoxGeometry(0.055, 0.23, 0.275),
    new THREE.MeshStandardMaterial({ color: 0xffd166, roughness: 0.28, metalness: 0.3 }),
  );
  const bow = new THREE.Mesh(
    new THREE.TorusKnotGeometry(0.05, 0.015, 24, 6),
    new THREE.MeshStandardMaterial({ color: 0xffd166, roughness: 0.26, metalness: 0.3 }),
  );
  bow.position.y = 0.135;
  g.add(box, ribbonX, ribbonZ, bow);
  g.visible = false;
  return g;
}

function buildSpoonProp(): THREE.Group {
  const g = new THREE.Group();
  const stem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.018, 0.018, 0.48, 8),
    new THREE.MeshStandardMaterial({ color: 0xc2956e, roughness: 0.58 }),
  );
  const bowl = new THREE.Mesh(
    new THREE.SphereGeometry(0.065, 10, 8),
    new THREE.MeshStandardMaterial({ color: 0xa67850, roughness: 0.6 }),
  );
  bowl.scale.set(0.9, 0.4, 1.3);
  bowl.position.set(0, 0.24, 0.02);
  g.add(stem, bowl);
  g.rotation.z = -0.35;
  g.visible = false;
  return g;
}

function buildShoppingBag(bagColorHex: number): THREE.Group {
  const g = new THREE.Group();
  const bag = new THREE.Mesh(
    new THREE.BoxGeometry(0.22, 0.26, 0.13),
    new THREE.MeshStandardMaterial({ color: bagColorHex, roughness: 0.5 }),
  );
  const handle = new THREE.Mesh(
    new THREE.TorusGeometry(0.065, 0.011, 8, 14, Math.PI),
    new THREE.MeshStandardMaterial({ color: 0xf7e1b5, roughness: 0.4 }),
  );
  handle.position.y = 0.13;
  const star = new THREE.Mesh(
    new THREE.CircleGeometry(0.045, 5),
    new THREE.MeshStandardMaterial({ color: 0xffd166, roughness: 0.3 }),
  );
  star.position.z = 0.067;
  g.add(bag, handle, star);
  g.visible = false;
  return g;
}

function buildPopcornBucket(): THREE.Group {
  const g = new THREE.Group();
  const cup = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.075, 0.19, 12),
    new THREE.MeshStandardMaterial({ color: 0xe63946, roughness: 0.48 }),
  );
  const stripe = new THREE.Mesh(
    new THREE.CylinderGeometry(0.112, 0.092, 0.07, 12),
    new THREE.MeshStandardMaterial({ color: 0xfff8f0, roughness: 0.5 }),
  );
  stripe.position.y = 0.02;
  const puffMat = new THREE.MeshStandardMaterial({ color: 0xffe8a3, roughness: 0.8 });
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const p = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 6), puffMat);
    p.position.set(Math.cos(a) * 0.045, 0.105 + (i % 2) * 0.02, Math.sin(a) * 0.045);
    g.add(p);
  }
  g.add(cup, stripe);
  g.visible = false;
  return g;
}

function buildFoodPlate(): THREE.Group {
  const g = new THREE.Group();
  const plate = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16, 0.12, 0.024, 16),
    new THREE.MeshStandardMaterial({ color: 0xfffdf8, roughness: 0.2 }),
  );
  const pastry = new THREE.Mesh(
    new THREE.CylinderGeometry(0.075, 0.085, 0.06, 12),
    new THREE.MeshStandardMaterial({ color: 0xf4a261, roughness: 0.6 }),
  );
  pastry.position.y = 0.036;
  const berry = new THREE.Mesh(
    new THREE.SphereGeometry(0.024, 8, 6),
    new THREE.MeshStandardMaterial({ color: 0xe63946, roughness: 0.3 }),
  );
  berry.position.y = 0.075;
  g.add(plate, pastry, berry);
  g.visible = false;
  return g;
}

function buildBookProp(): THREE.Group {
  const g = new THREE.Group();
  const cover = new THREE.Mesh(
    new THREE.BoxGeometry(0.28, 0.04, 0.22),
    new THREE.MeshStandardMaterial({ color: 0x5c7cfa, roughness: 0.6 }),
  );
  const pages = new THREE.Mesh(
    new THREE.BoxGeometry(0.25, 0.045, 0.19),
    new THREE.MeshStandardMaterial({ color: 0xfff8eb, roughness: 0.85 }),
  );
  pages.position.y = 0.008;
  g.add(cover, pages);
  g.visible = false;
  return g;
}

function buildGamepadProp(): THREE.Group {
  const g = new THREE.Group();
  const pad = new THREE.Mesh(
    new THREE.BoxGeometry(0.26, 0.06, 0.15),
    new THREE.MeshStandardMaterial({ color: 0x262930, roughness: 0.35 }),
  );
  const glowBtn = new THREE.Mesh(
    new THREE.SphereGeometry(0.025, 6, 6),
    new THREE.MeshStandardMaterial({ color: 0x45f0df, emissive: 0x45f0df, emissiveIntensity: 0.8 }),
  );
  glowBtn.position.set(0.07, 0.032, 0);
  g.add(pad, glowBtn);
  g.visible = false;
  return g;
}

function buildCricketBat(): THREE.Group {
  const g = new THREE.Group();
  const handle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.024, 0.024, 0.24, 10),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.55 }),
  );
  handle.position.y = 0.08;
  const blade = new THREE.Mesh(
    new THREE.BoxGeometry(0.11, 0.44, 0.036),
    new THREE.MeshStandardMaterial({ color: 0xe6c38d, roughness: 0.52 }),
  );
  blade.position.y = -0.24;
  blade.castShadow = true;
  const sticker = new THREE.Mesh(
    new THREE.BoxGeometry(0.09, 0.16, 0.04),
    new THREE.MeshStandardMaterial({ color: 0xe11d48, roughness: 0.45 }),
  );
  sticker.position.y = -0.22;
  g.add(handle, blade, sticker);
  g.visible = false;
  return g;
}

function buildBadmintonRacket(): THREE.Group {
  const g = new THREE.Group();
  const grip = new THREE.Mesh(
    new THREE.CylinderGeometry(0.02, 0.02, 0.18, 8),
    new THREE.MeshStandardMaterial({ color: 0xf43f5e, roughness: 0.5 }),
  );
  grip.position.y = 0.04;
  const shaft = new THREE.Mesh(
    new THREE.CylinderGeometry(0.01, 0.01, 0.24, 8),
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.7, roughness: 0.25 }),
  );
  shaft.position.y = 0.24;
  const rim = new THREE.Mesh(
    new THREE.TorusGeometry(0.11, 0.012, 8, 20),
    new THREE.MeshStandardMaterial({ color: 0x38bdf8, metalness: 0.4, roughness: 0.3 }),
  );
  rim.scale.set(0.88, 1.15, 1);
  rim.position.y = 0.47;
  const meshFace = new THREE.Mesh(
    new THREE.CircleGeometry(0.105, 16),
    new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.28, side: THREE.DoubleSide }),
  );
  meshFace.scale.set(0.88, 1.15, 1);
  meshFace.position.y = 0.47;
  g.add(grip, shaft, rim, meshFace);
  g.visible = false;
  return g;
}

function buildBouquet(): THREE.Group {
  const g = new THREE.Group();
  const stemMat = new THREE.MeshStandardMaterial({ color: 0x4f7c3c, roughness: 0.7 });
  const blossomMat = new THREE.MeshStandardMaterial({ color: 0xffcf40, roughness: 0.5 });
  const centerMat = new THREE.MeshStandardMaterial({ color: 0xe76f51, roughness: 0.5 });
  const wrapMat = new THREE.MeshStandardMaterial({ color: 0xfff5e4, roughness: 0.75, side: THREE.DoubleSide });
  const ribbonMat = new THREE.MeshStandardMaterial({ color: 0xf48fb1, roughness: 0.42 });

  const offsets = [
    [0, 0.22, 0],
    [-0.08, 0.20, 0.04],
    [0.08, 0.20, 0.03],
    [-0.04, 0.24, -0.06],
    [0.05, 0.23, -0.05],
  ];
  for (const [ox, oy, oz] of offsets) {
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.28, 6), stemMat);
    stem.position.set(ox * 0.5, oy * 0.42, oz * 0.5);
    stem.rotation.z = -ox * 2.2;
    stem.rotation.x = oz * 2.2;
    g.add(stem);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), blossomMat);
    head.position.set(ox, oy, oz);
    head.scale.set(1.12, 0.78, 1.12);
    g.add(head);

    const dot = new THREE.Mesh(new THREE.SphereGeometry(0.02, 8, 6), centerMat);
    dot.position.set(ox, oy + 0.032, oz);
    g.add(dot);
  }
  const wrap = new THREE.Mesh(new THREE.ConeGeometry(0.095, 0.16, 12, 1, true), wrapMat);
  wrap.rotation.x = Math.PI;
  wrap.position.y = 0.08;
  g.add(wrap);
  const bowRing = new THREE.Mesh(new THREE.TorusGeometry(0.046, 0.012, 8, 14), ribbonMat);
  bowRing.rotation.x = Math.PI / 2;
  bowRing.position.y = 0.09;
  g.add(bowRing);
  return g;
}

function buildBoxingGlove(gloveColorHex: number): THREE.Group {
  const g = new THREE.Group();
  const cuff = new THREE.Mesh(
    new THREE.CylinderGeometry(0.095, 0.088, 0.12, 12),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.45 }),
  );
  cuff.position.y = 0.04;
  const mitt = new THREE.Mesh(
    new THREE.SphereGeometry(0.155, 16, 14),
    new THREE.MeshPhysicalMaterial({ color: gloveColorHex, roughness: 0.34, clearcoat: 0.45 }),
  );
  mitt.scale.set(1.05, 1.12, 1.18);
  mitt.position.set(0, -0.08, 0.03);
  mitt.castShadow = true;
  const thumb = new THREE.Mesh(
    new THREE.SphereGeometry(0.068, 10, 8),
    new THREE.MeshPhysicalMaterial({ color: gloveColorHex, roughness: 0.34, clearcoat: 0.4 }),
  );
  thumb.position.set(0.09, -0.05, 0.08);
  g.add(cuff, mitt, thumb);
  g.visible = false;
  return g;
}

function buildFishingRod(): THREE.Group {
  const g = new THREE.Group();
  const handle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.025, 0.03, 0.32, 8),
    new THREE.MeshStandardMaterial({ color: 0x7c4a2d, roughness: 0.65 }),
  );
  handle.position.y = 0.12;
  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.008, 0.02, 1.45, 8),
    new THREE.MeshStandardMaterial({ color: 0xd9a15b, roughness: 0.48 }),
  );
  pole.position.set(0, 0.96, 0.18);
  pole.rotation.x = 0.25;
  pole.castShadow = true;
  const line = new THREE.Mesh(
    new THREE.CylinderGeometry(0.003, 0.003, 1.05, 6),
    new THREE.MeshBasicMaterial({ color: 0xe2e8f0 }),
  );
  line.position.set(0, 1.12, 0.38);
  const bobber = new THREE.Mesh(
    new THREE.SphereGeometry(0.055, 10, 8),
    new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xdc2626, emissiveIntensity: 0.25, roughness: 0.3 }),
  );
  bobber.position.set(0, 0.56, 0.38);
  g.add(handle, pole, line, bobber);
  g.visible = false;
  return g;
}

function buildProposalRingProp(): THREE.Group {
  const g = new THREE.Group();
  const box = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, 0.09, 0.14),
    new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.55 }),
  );
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.045, 0.011, 8, 16),
    new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.85, roughness: 0.18 }),
  );
  ring.position.y = 0.08;
  const gem = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.026, 0),
    new THREE.MeshStandardMaterial({ color: 0xbae6fd, emissive: 0x7dd3fc, emissiveIntensity: 0.5, roughness: 0.08 }),
  );
  gem.position.y = 0.13;
  g.add(box, ring, gem);
  g.visible = false;
  return g;
}

export function createCharacterRig(
  id: CharacterId,
  furBump: THREE.CanvasTexture,
  contactShadowTex: THREE.CanvasTexture,
  startX: number,
  startZ: number,
): CharacterRig {
  const isMotka = id === 'motka';
  const isMotki = id === 'motki';
  const isChoco = id === 'choco';
  const isJaggu = id === 'jaggu';
  const hasLightBody = isMotka || isChoco;
  const root = new THREE.Group();
  root.name = `character_${id}`;

  // Authentic Character Palettes:
  // Motka (warm caramel bear), Motki (creamy white panda),
  // Choco (chocolate-toffee buddy pup/bear), Jaggu (sky-teal & charcoal playful buddy)
  const primaryFurColor = isMotka
    ? 0xc48d62
    : isMotki
    ? 0xfcf6ef
    : isChoco
    ? 0x8b5a3c
    : 0x5682a3;
  const secondaryDarkColor = isMotka
    ? 0x6b462e
    : isMotki
    ? 0x4f3426
    : isChoco
    ? 0x4a2c1d
    : 0x2a4154;
  const innerEarColor = isMotka
    ? 0x996946
    : isMotki
    ? 0x6e4a38
    : isChoco
    ? 0xd69f73
    : 0x8bb6d4;
  const muzzleColor = isMotka
    ? 0xeed4b8
    : isMotki
    ? 0xfffaf4
    : isChoco
    ? 0xf5d6b8
    : 0xe6f2fa;
  const cheekColor = isMotka
    ? 0xf6b97a
    : isMotki
    ? 0xf5a4b8
    : isChoco
    ? 0xf29c79
    : 0xf4978e;
  const bellyColor = isMotka
    ? 0xd9af8a
    : isMotki
    ? 0xffffff
    : isChoco
    ? 0xf2c9a0
    : 0xd9ecf7;
  const pawPadColor = isMotka
    ? 0x80543b
    : isMotki
    ? 0xf4a6b8
    : isChoco
    ? 0xd98b6c
    : 0x8ecae6;

  // Plush physical fur material with delicate sheen for animated-movie warmth
  const furMat = new THREE.MeshPhysicalMaterial({
    color: primaryFurColor,
    roughness: 0.85,
    metalness: 0.0,
    sheen: 0.45,
    sheenRoughness: 0.72,
    sheenColor: new THREE.Color(isMotka ? 0xffe4c4 : isChoco ? 0xffdfc2 : isJaggu ? 0xd0e8f5 : 0xffffff),
    bumpMap: furBump,
    bumpScale: 0.014,
  });

  const accentDarkMat = new THREE.MeshPhysicalMaterial({
    color: secondaryDarkColor,
    roughness: 0.76,
    metalness: 0.02,
    sheen: 0.3,
    sheenRoughness: 0.7,
    sheenColor: new THREE.Color(0x9a7560),
    bumpMap: furBump,
    bumpScale: 0.01,
  });

  const bellyMat = new THREE.MeshPhysicalMaterial({
    color: bellyColor,
    roughness: 0.88,
    metalness: 0.0,
    sheen: 0.35,
    sheenColor: new THREE.Color(0xfffaf2),
  });

  const muzzleMat = new THREE.MeshStandardMaterial({
    color: muzzleColor,
    roughness: 0.74,
    metalness: 0.0,
  });

  const pawPadMat = new THREE.MeshStandardMaterial({
    color: pawPadColor,
    roughness: 0.55,
    metalness: 0.02,
  });

  const cheekMat = new THREE.MeshStandardMaterial({
    color: cheekColor,
    roughness: 0.68,
    metalness: 0.0,
  });

  const eyeScleraMat = new THREE.MeshStandardMaterial({
    color: 0xfffdfb,
    roughness: 0.18,
    metalness: 0.02,
  });

  const eyeBlackMat = new THREE.MeshPhysicalMaterial({
    color: 0x1e140f,
    roughness: 0.08,
    metalness: 0.05,
    clearcoat: 0.9,
    clearcoatRoughness: 0.08,
  });

  const shineMat = new THREE.MeshBasicMaterial({ color: 0xffffff });

  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  // Sculpted cute plush rounded-chubby torso using high-segment LatheGeometry
  const torsoPts = [
    new THREE.Vector2(0.001, 0.0),
    new THREE.Vector2(0.30, 0.04),
    new THREE.Vector2(0.50, 0.18),
    new THREE.Vector2(0.56, 0.36),
    new THREE.Vector2(0.49, 0.56),
    new THREE.Vector2(0.33, 0.70),
    new THREE.Vector2(0.001, 0.76),
  ];
  const torsoGeo = new THREE.LatheGeometry(torsoPts, 34);
  const torso = new THREE.Mesh(torsoGeo, furMat);
  torso.position.y = 0.20;
  torso.castShadow = true;
  torso.receiveShadow = true;
  bodyGroup.add(torso);

  // Soft plush tummy patch
  const tummy = new THREE.Mesh(new THREE.SphereGeometry(0.345, 24, 18), bellyMat);
  tummy.scale.set(0.96, 0.90, 0.52);
  tummy.position.set(0, 0.48, 0.335);
  bodyGroup.add(tummy);

  // Character chest emblems & bands
  if (isMotka) {
    const heartEmblem = new THREE.Mesh(
      new THREE.SphereGeometry(0.052, 10, 8),
      new THREE.MeshStandardMaterial({ color: 0xe66478, roughness: 0.5 }),
    );
    heartEmblem.scale.set(1.1, 0.95, 0.45);
    heartEmblem.position.set(0.14, 0.60, 0.45);
    bodyGroup.add(heartEmblem);
  } else if (isMotki) {
    // Panda dark shoulder saddle band
    const shoulderBand = new THREE.Mesh(
      new THREE.TorusGeometry(0.365, 0.068, 12, 26),
      accentDarkMat,
    );
    shoulderBand.rotation.x = Math.PI / 2;
    shoulderBand.position.set(0, 0.79, 0.01);
    bodyGroup.add(shoulderBand);
  } else {
    // Sporty belt/vest trim for Choco & Jaggu
    const vestBand = new THREE.Mesh(
      new THREE.TorusGeometry(0.38, 0.048, 10, 24),
      new THREE.MeshStandardMaterial({ color: isChoco ? 0x14b8a6 : 0xf59e0b, roughness: 0.52 }),
    );
    vestBand.rotation.x = Math.PI / 2;
    vestBand.position.set(0, 0.76, 0.01);
    bodyGroup.add(vestBand);
  }

  // Stubby cute tail at the back
  const tail = new THREE.Mesh(
    new THREE.SphereGeometry(isChoco ? 0.13 : 0.115, 16, 14),
    hasLightBody ? furMat : accentDarkMat,
  );
  tail.position.set(0, 0.34, -0.49);
  tail.castShadow = true;
  bodyGroup.add(tail);

  // Articulated legs (hip + knee-to-foot pivot) with detailed paw pads & toe beans
  const makeLeg = (xSign: number) => {
    const legGroup = new THREE.Group();
    legGroup.position.set(xSign * 0.22, 0.24, 0.02);
    const thighMesh = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.132, 0.075, 10, 18),
      hasLightBody ? furMat : accentDarkMat,
    );
    thighMesh.position.y = -0.045;
    thighMesh.castShadow = true;
    thighMesh.receiveShadow = true;
    legGroup.add(thighMesh);

    const kneeGroup = new THREE.Group();
    kneeGroup.position.set(0, -0.085, 0.01);
    legGroup.add(kneeGroup);

    const calfMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.105, 0.095, 0.085, 14),
      hasLightBody ? furMat : accentDarkMat,
    );
    calfMesh.position.y = -0.045;
    calfMesh.castShadow = true;
    kneeGroup.add(calfMesh);

    const foot = new THREE.Mesh(new THREE.SphereGeometry(0.128, 14, 10), hasLightBody ? furMat : accentDarkMat);
    foot.scale.set(0.95, 0.62, 1.24);
    foot.position.set(0, -0.095, 0.055);
    foot.castShadow = true;
    kneeGroup.add(foot);

    const mainPad = new THREE.Mesh(new THREE.SphereGeometry(0.068, 10, 8), pawPadMat);
    mainPad.scale.set(1, 0.62, 0.45);
    mainPad.position.set(0, -0.105, 0.165);
    kneeGroup.add(mainPad);
    for (let t = -1; t <= 1; t++) {
      const toe = new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 6), pawPadMat);
      toe.scale.set(1, 1, 0.55);
      toe.position.set(t * 0.044, -0.062 + (t === 0 ? 0.01 : 0), 0.175);
      kneeGroup.add(toe);
    }
    return { legGroup, kneeGroup };
  };
  const leftLegParts = makeLeg(-1);
  const rightLegParts = makeLeg(1);
  const leftLeg = leftLegParts.legGroup;
  const rightLeg = rightLegParts.legGroup;
  bodyGroup.add(leftLeg, rightLeg);

  // Articulated arms with sculpted hand paw + tiny thumb + inner palm pad
  const makeArm = (xSign: number) => {
    const armGroup = new THREE.Group();
    armGroup.position.set(xSign * 0.46, 0.66, 0.04);
    const armMesh = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.126, 0.18, 10, 18),
      hasLightBody ? furMat : accentDarkMat,
    );
    armMesh.position.set(xSign * 0.05, -0.15, 0);
    armMesh.rotation.z = xSign * 0.26;
    armMesh.castShadow = true;
    armGroup.add(armMesh);

    const handPaw = new THREE.Mesh(
      new THREE.SphereGeometry(0.115, 12, 10),
      hasLightBody ? furMat : accentDarkMat,
    );
    handPaw.position.set(xSign * 0.09, -0.29, 0.02);
    handPaw.castShadow = true;
    armGroup.add(handPaw);

    const thumb = new THREE.Mesh(
      new THREE.SphereGeometry(0.038, 8, 6),
      hasLightBody ? furMat : accentDarkMat,
    );
    thumb.position.set(xSign * -0.02, -0.255, 0.092);
    armGroup.add(thumb);

    for (let f = 0; f < 4; f++) {
      const finger = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.019, 0.032, 4, 6),
        hasLightBody ? furMat : accentDarkMat,
      );
      finger.position.set(xSign * (0.045 + f * 0.024), -0.355 + (f === 1 || f === 2 ? -0.01 : 0), 0.045 + f * 0.008);
      finger.rotation.x = 0.25;
      armGroup.add(finger);
    }

    const palmPad = new THREE.Mesh(new THREE.SphereGeometry(0.052, 8, 6), pawPadMat);
    palmPad.scale.set(0.9, 0.9, 0.4);
    palmPad.position.set(xSign * 0.07, -0.295, 0.115);
    armGroup.add(palmPad);

    return armGroup;
  };
  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);
  bodyGroup.add(leftArm, rightArm);

  // Big adorable chubby head with fine facial craftsmanship
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.90, 0.02);
  bodyGroup.add(headGroup);

  const headGeo = new THREE.SphereGeometry(0.56, 36, 28);
  const headMesh = new THREE.Mesh(headGeo, furMat);
  headMesh.scale.set(1.14, 0.94, 0.99);
  headMesh.position.y = 0.40;
  headMesh.castShadow = true;
  headMesh.receiveShadow = true;
  headGroup.add(headMesh);

  // Soft sculpted muzzle / snout cushion (gives crisp 3D depth to nose & smile!)
  const snout = new THREE.Mesh(new THREE.SphereGeometry(0.185, 20, 16), muzzleMat);
  snout.scale.set(1.25, 0.85, 0.72);
  snout.position.set(0, 0.315, 0.48);
  headGroup.add(snout);

  // Cute rounded ears with rich inner-ear concavity
  const makeEar = (xSign: number) => {
    const earG = new THREE.Group();
    earG.position.set(xSign * 0.44, 0.80, -0.04);
    const outer = new THREE.Mesh(
      new THREE.SphereGeometry(isChoco ? 0.195 : 0.178, 18, 16),
      hasLightBody ? furMat : accentDarkMat,
    );
    outer.scale.set(1.0, isChoco ? 1.15 : 0.95, 0.72);
    outer.castShadow = true;
    earG.add(outer);

    const inner = new THREE.Mesh(
      new THREE.SphereGeometry(0.106, 14, 12),
      new THREE.MeshStandardMaterial({
        color: innerEarColor,
        roughness: 0.8,
      }),
    );
    inner.scale.set(1, 0.95, 0.36);
    inner.position.set(0, -0.01, 0.089);
    earG.add(inner);
    return earG;
  };
  headGroup.add(makeEar(-1), makeEar(1));

  // Signature Panda eye patches for Motki, soft warm eye hollows for others
  if (isMotki) {
    for (const xSign of [-1, 1]) {
      const patch = new THREE.Mesh(new THREE.SphereGeometry(0.145, 18, 14), accentDarkMat);
      patch.scale.set(1.05, 1.24, 0.32);
      patch.position.set(xSign * 0.245, 0.425, 0.485);
      patch.rotation.z = xSign * -0.24;
      patch.rotation.y = xSign * 0.22;
      headGroup.add(patch);
    }
  } else {
    for (const xSign of [-1, 1]) {
      const browGlow = new THREE.Mesh(
        new THREE.SphereGeometry(0.088, 14, 12),
        muzzleMat,
      );
      browGlow.scale.set(1.15, 0.75, 0.22);
      browGlow.position.set(xSign * 0.235, 0.505, 0.495);
      browGlow.rotation.y = xSign * 0.18;
      headGroup.add(browGlow);
    }
  }

  // Layered glossy eyes with eye-tracking pupils + curved lash/eyelid
  const makeEye = (xSign: number) => {
    const eyeGroup = new THREE.Group();
    eyeGroup.position.set(xSign * 0.24, 0.42, 0.515);

    const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.074, 16, 14), eyeScleraMat);
    sclera.scale.set(0.96, 1.15, 0.48);
    eyeGroup.add(sclera);

    const pupilGroup = new THREE.Group();
    pupilGroup.position.z = 0.012;

    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.064, 16, 14), eyeBlackMat);
    pupil.scale.set(0.92, 1.12, 0.52);
    pupilGroup.add(pupil);

    const shineBig = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 8), shineMat);
    shineBig.position.set(-0.018, 0.028, 0.036);
    pupilGroup.add(shineBig);

    const shineSmall = new THREE.Mesh(new THREE.SphereGeometry(0.011, 6, 6), shineMat);
    shineSmall.position.set(0.018, -0.022, 0.036);
    pupilGroup.add(shineSmall);

    eyeGroup.add(pupilGroup);

    if (isMotki) {
      const lash = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.008, 0.032, 4, 6),
        eyeBlackMat,
      );
      lash.position.set(xSign * 0.065, 0.055, 0.018);
      lash.rotation.z = xSign * -0.55;
      eyeGroup.add(lash);
    }

    const eyelid = new THREE.Mesh(
      new THREE.SphereGeometry(0.082, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.56),
      hasLightBody ? furMat : accentDarkMat,
    );
    eyelid.scale.set(1.06, 1.05, 0.72);
    eyelid.position.set(0, 0.008, 0.01);
    eyelid.rotation.x = -Math.PI * 0.62;
    eyeGroup.add(eyelid);

    return { eyeGroup, pupilGroup, eyelid };
  };
  const leftEyeParts = makeEye(-1);
  const rightEyeParts = makeEye(1);
  headGroup.add(leftEyeParts.eyeGroup, rightEyeParts.eyeGroup);

  // Expressive eyebrows
  const browMat = new THREE.MeshStandardMaterial({
    color: secondaryDarkColor,
    roughness: 0.65,
  });
  const browGeo = new THREE.CapsuleGeometry(0.017, 0.084, 4, 10);
  const leftBrow = new THREE.Mesh(browGeo, browMat);
  leftBrow.rotation.z = Math.PI / 2;
  leftBrow.position.set(-0.24, 0.555, 0.505);
  const rightBrow = new THREE.Mesh(browGeo, browMat);
  rightBrow.rotation.z = Math.PI / 2;
  rightBrow.position.set(0.24, 0.555, 0.505);
  headGroup.add(leftBrow, rightBrow);

  // Plump rosy cheeks
  const cheekGeo = new THREE.SphereGeometry(0.115, 16, 12);
  const leftCheek = new THREE.Mesh(cheekGeo, cheekMat);
  leftCheek.scale.set(1.15, 0.85, 0.25);
  leftCheek.position.set(-0.37, 0.30, 0.445);
  const rightCheek = new THREE.Mesh(cheekGeo, cheekMat);
  rightCheek.scale.set(1.15, 0.85, 0.25);
  rightCheek.position.set(0.37, 0.30, 0.445);
  headGroup.add(leftCheek, rightCheek);

  // Tiny sculpted glossy button nose + philtrum stem
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.048, 14, 12), eyeBlackMat);
  nose.scale.set(1.28, 0.86, 0.78);
  nose.position.set(0, 0.372, 0.568);
  headGroup.add(nose);

  const philtrum = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.008, 0.036, 4, 6),
    browMat,
  );
  philtrum.position.set(0, 0.335, 0.562);
  headGroup.add(philtrum);

  // Lip-sync open mouth group
  const mouthOpen = new THREE.Group();
  mouthOpen.position.set(0, 0.268, 0.55);
  const mouthBg = new THREE.Mesh(
    new THREE.SphereGeometry(0.072, 16, 14),
    new THREE.MeshStandardMaterial({ color: 0x6e2b33, roughness: 0.55 }),
  );
  mouthBg.scale.set(1.0, 1.15, 0.38);
  const tongue = new THREE.Mesh(
    new THREE.SphereGeometry(0.046, 12, 10),
    new THREE.MeshStandardMaterial({ color: 0xf47a8e, roughness: 0.45 }),
  );
  tongue.position.set(0, -0.028, 0.015);
  tongue.scale.set(1.08, 0.65, 0.42);
  mouthOpen.add(mouthBg, tongue);
  mouthOpen.scale.set(0.8, 0.25, 1);
  headGroup.add(mouthOpen);

  // Cute ":3" double-curve smile
  const smileCurve = new THREE.TorusGeometry(0.052, 0.014, 8, 16, Math.PI);
  const mouthSmile = new THREE.Mesh(smileCurve, browMat);
  mouthSmile.position.set(0, 0.305, 0.56);
  mouthSmile.rotation.z = Math.PI;
  headGroup.add(mouthSmile);

  const mouthFrown = new THREE.Mesh(smileCurve, browMat);
  mouthFrown.position.set(0, 0.245, 0.56);
  mouthFrown.visible = false;
  headGroup.add(mouthFrown);

  // Character-specific accessories preserving identities
  let flowerCrown: THREE.Group | undefined;
  let pinkBow: THREE.Group | undefined;
  let scarf: THREE.Group | undefined;
  let bouquet: THREE.Group | undefined;

  if (isMotka) {
    flowerCrown = new THREE.Group();
    flowerCrown.position.set(0, 0.80, 0.08);
    const vine = new THREE.Mesh(
      new THREE.TorusGeometry(0.39, 0.024, 10, 32),
      new THREE.MeshStandardMaterial({ color: 0x5d8c42, roughness: 0.68 }),
    );
    vine.rotation.x = Math.PI / 2 - 0.16;
    flowerCrown.add(vine);

    const leafMat = new THREE.MeshStandardMaterial({ color: 0x70a84f, roughness: 0.65 });
    for (let i = 0; i < 7; i++) {
      const a = -1.25 + (i / 6) * 2.5;
      const daisy = buildDaisyFlower(0.95 + (i % 2) * 0.16);
      daisy.position.set(Math.sin(a) * 0.39, -Math.cos(a) * 0.06 + 0.03, Math.cos(a) * 0.39);
      daisy.rotation.x = 0.65;
      daisy.rotation.y = a;
      flowerCrown.add(daisy);

      const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.036, 6, 6), leafMat);
      leaf.scale.set(0.6, 0.2, 1.5);
      leaf.position.set(Math.sin(a + 0.16) * 0.38, -Math.cos(a + 0.16) * 0.06 + 0.015, Math.cos(a + 0.16) * 0.38);
      leaf.rotation.y = a + 0.6;
      flowerCrown.add(leaf);
    }
    headGroup.add(flowerCrown);
  } else if (isMotki) {
    scarf = new THREE.Group();
    scarf.position.set(0, 0.90, 0.02);
    const bandMat = new THREE.MeshPhysicalMaterial({
      color: 0x5e3c28,
      roughness: 0.7,
      sheen: 0.3,
      sheenColor: new THREE.Color(0x9a6d52),
    });
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.35, 0.062, 12, 26), bandMat);
    collar.rotation.x = Math.PI / 2;
    scarf.add(collar);
    const knot = new THREE.Mesh(new THREE.SphereGeometry(0.072, 12, 10), bandMat);
    knot.position.set(0, -0.02, 0.36);
    scarf.add(knot);
    const tailL = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.23, 0.036), bandMat);
    tailL.position.set(-0.07, -0.145, 0.38);
    tailL.rotation.z = 0.28;
    const tailR = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.21, 0.036), bandMat);
    tailR.position.set(0.07, -0.135, 0.38);
    tailR.rotation.z = -0.32;
    scarf.add(tailL, tailR);
    bodyGroup.add(scarf);

    pinkBow = new THREE.Group();
    pinkBow.position.set(0.28, 0.88, 0.14);
    pinkBow.rotation.z = -0.28;
    const bowMat = new THREE.MeshPhysicalMaterial({
      color: 0xf694b0,
      roughness: 0.38,
      sheen: 0.5,
      sheenColor: new THREE.Color(0xffdbe6),
    });
    const loopL = new THREE.Mesh(new THREE.SphereGeometry(0.112, 14, 12), bowMat);
    loopL.scale.set(1.25, 0.78, 0.55);
    loopL.position.x = -0.11;
    const loopR = new THREE.Mesh(new THREE.SphereGeometry(0.112, 14, 12), bowMat);
    loopR.scale.set(1.25, 0.78, 0.55);
    loopR.position.x = 0.11;
    const bowCenter = new THREE.Mesh(new THREE.SphereGeometry(0.056, 12, 10), bowMat);
    pinkBow.add(loopL, loopR, bowCenter);
    headGroup.add(pinkBow);

    bouquet = buildBouquet();
    bouquet.position.set(0.11, -0.26, 0.12);
    bouquet.rotation.x = 0.45;
    rightArm.add(bouquet);
  } else if (isChoco) {
    // Cool sporty teal cap & neck bandana for Choco
    const cap = new THREE.Group();
    cap.position.set(0, 0.84, 0.04);
    const crown = new THREE.Mesh(
      new THREE.SphereGeometry(0.38, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.48),
      new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.45 }),
    );
    crown.scale.set(1.06, 0.72, 1.04);
    const visor = new THREE.Mesh(
      new THREE.BoxGeometry(0.46, 0.05, 0.28),
      new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.4 }),
    );
    visor.position.set(0, 0.02, 0.36);
    visor.rotation.x = 0.15;
    cap.add(crown, visor);
    headGroup.add(cap);

    scarf = new THREE.Group();
    scarf.position.set(0, 0.90, 0.02);
    const bandana = new THREE.Mesh(
      new THREE.TorusGeometry(0.35, 0.055, 10, 24),
      new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.55 }),
    );
    bandana.rotation.x = Math.PI / 2;
    scarf.add(bandana);
    bodyGroup.add(scarf);
  } else if (isJaggu) {
    // Bright orange sporty headband for Jaggu
    const headband = new THREE.Mesh(
      new THREE.TorusGeometry(0.47, 0.05, 10, 28),
      new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.42 }),
    );
    headband.rotation.x = Math.PI / 2 - 0.18;
    headband.position.set(0, 0.65, 0.03);
    headGroup.add(headband);
  }

  // Activity props
  const umbrella = buildUmbrella(isMotka ? 0x6ea8fe : isMotki ? 0xff9eb5 : isChoco ? 0x38bdf8 : 0xfbbf24);
  umbrella.position.set(0.14, 0.15, 0.08);
  leftArm.add(umbrella);

  const teaMug = buildTeaMug(isMotka ? 0xc2956e : 0xf4a8b8);
  teaMug.position.set(0.08, -0.25, 0.14);
  leftArm.add(teaMug);

  const cameraProp = buildCameraProp();
  cameraProp.position.set(0.08, -0.18, 0.22);
  rightArm.add(cameraProp);

  const giftBox = buildGiftBox();
  giftBox.position.set(0, 0.54, 0.58);
  bodyGroup.add(giftBox);

  const spoonProp = buildSpoonProp();
  spoonProp.position.set(0.12, -0.16, 0.14);
  rightArm.add(spoonProp);

  const shoppingBag = buildShoppingBag(isMotka ? 0x6fa8dc : 0xf48fb1);
  shoppingBag.position.set(0.08, -0.35, 0.08);
  leftArm.add(shoppingBag);

  const popcornBucket = buildPopcornBucket();
  popcornBucket.position.set(0.06, -0.23, 0.15);
  leftArm.add(popcornBucket);

  const foodPlate = buildFoodPlate();
  foodPlate.position.set(0.08, -0.24, 0.16);
  rightArm.add(foodPlate);

  const bookProp = buildBookProp();
  bookProp.position.set(0, 0.56, 0.48);
  bookProp.rotation.x = 0.42;
  bodyGroup.add(bookProp);

  const gamepadProp = buildGamepadProp();
  gamepadProp.position.set(0, 0.56, 0.46);
  bodyGroup.add(gamepadProp);

  const cricketBat = buildCricketBat();
  cricketBat.position.set(0.08, -0.28, 0.14);
  cricketBat.rotation.x = -0.35;
  rightArm.add(cricketBat);

  const badmintonRacket = buildBadmintonRacket();
  badmintonRacket.position.set(0.09, -0.26, 0.14);
  badmintonRacket.rotation.x = -0.5;
  rightArm.add(badmintonRacket);

  const gloveCol = isMotka || isChoco ? 0xdc2626 : 0x2563eb;
  const boxingGloveL = buildBoxingGlove(gloveCol);
  boxingGloveL.position.set(-0.08, -0.27, 0.04);
  leftArm.add(boxingGloveL);

  const boxingGloveR = buildBoxingGlove(gloveCol);
  boxingGloveR.position.set(0.08, -0.27, 0.04);
  rightArm.add(boxingGloveR);

  const fishingRod = buildFishingRod();
  fishingRod.position.set(0.08, -0.24, 0.12);
  fishingRod.rotation.x = -0.4;
  rightArm.add(fishingRod);

  const proposalProp = buildProposalRingProp();
  proposalProp.position.set(0.08, -0.26, 0.14);
  rightArm.add(proposalProp);

  // Soft contact shadow directly underneath
  const contactShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.48, 1.48),
    new THREE.MeshBasicMaterial({
      map: contactShadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.48,
    }),
  );
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = 0.012;
  root.add(contactShadow);

  const hitProxy = new THREE.Mesh(
    new THREE.CylinderGeometry(0.68, 0.68, 1.95, 10),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  hitProxy.position.y = 0.98;
  hitProxy.layers.set(1);
  hitProxy.userData = { pickType: 'character', characterId: id };
  root.add(hitProxy);

  const rig: CharacterRig = {
    id,
    root,
    bodyGroup,
    headGroup,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    leftKnee: leftLegParts.kneeGroup,
    rightKnee: rightLegParts.kneeGroup,
    tail,
    leftEye: leftEyeParts.eyeGroup,
    rightEye: rightEyeParts.eyeGroup,
    leftPupil: leftEyeParts.pupilGroup,
    rightPupil: rightEyeParts.pupilGroup,
    leftEyelid: leftEyeParts.eyelid,
    rightEyelid: rightEyeParts.eyelid,
    leftBrow,
    rightBrow,
    mouthOpen,
    mouthSmile,
    mouthFrown,
    leftCheek,
    rightCheek,
    flowerCrown,
    pinkBow,
    scarf,
    bouquet,
    umbrella,
    teaMug,
    cameraProp,
    giftBox,
    spoonProp,
    shoppingBag,
    popcornBucket,
    foodPlate,
    bookProp,
    gamepadProp,
    cricketBat,
    badmintonRacket,
    boxingGloveL,
    boxingGloveR,
    fishingRod,
    proposalProp,
    contactShadow,
    hitProxy,
    position: new THREE.Vector3(startX, 0, startZ),
    targetPos: new THREE.Vector3(startX, 0, startZ),
    yOffset: 0,
    targetYOffset: 0,
    desiredFloorY: 0,
    jumpY: 0,
    isExternallyMoving: false,
    facingYaw: hasLightBody ? 0.5 : -0.5,
    targetYaw: hasLightBody ? 0.5 : -0.5,
    emotion: isMotka ? 'Happy' : isMotki ? 'Playful' : isChoco ? 'Excited' : 'Playful',
    activity: 'garden_talk',
    lipSync: 0,
    lipOpenness: 0,
    lipWidth: 1,
    isTalking: false,
    isSitting: false,
    isLyingDown: false,
    isProposing: false,
    isHoldingHands: false,
    isWaving: false,
    wasSitting: false,
    standUpTimer: 0,
    flipTimer: 0,
    slapTimer: 0,
    slapHitTimer: 0,
    blinkTimer: 2 + Math.random() * 3,
    blinkPhase: 0,
    walkPhase: Math.random() * Math.PI * 2,
    moveSpeedScale: 1,
    emotionFlash: 0,
    baseCheekScale: 1,
    setOptions(opts) {
      if (rig.flowerCrown && opts.showFlowerCrown !== undefined) {
        rig.flowerCrown.visible = opts.showFlowerCrown;
      }
      if (rig.pinkBow && opts.showPinkBow !== undefined) {
        rig.pinkBow.visible = opts.showPinkBow;
      }
      if (rig.scarf && opts.showScarf !== undefined) {
        rig.scarf.visible = opts.showScarf;
      }
      if (rig.bouquet && opts.showBouquet !== undefined) {
        rig.bouquet.visible = opts.showBouquet;
      }
    },
    update(dt, elapsed, groundY, isRaining, lookTarget) {
      const dx = rig.targetPos.x - rig.position.x;
      const dz = rig.targetPos.z - rig.position.z;
      const dist = Math.hypot(dx, dz);
      const isMoving = dist > 0.12;

      if (isMoving) {
        // Snap long cross-city distances smoothly so characters arrive promptly without taking 60s
        if (dist > 28) {
          rig.position.x = THREE.MathUtils.lerp(rig.position.x, rig.targetPos.x, 1 - Math.exp(-3.2 * dt));
          rig.position.z = THREE.MathUtils.lerp(rig.position.z, rig.targetPos.z, 1 - Math.exp(-3.2 * dt));
        } else {
          const baseSpeed =
            rig.activity === 'mini_contest' || rig.activity === 'drive_car'
              ? 4.2
              : rig.activity === 'rain_fun'
              ? 2.8
              : 2.3;
          const speed = baseSpeed * (rig.moveSpeedScale || 1);
          const step = Math.min(dist, speed * dt);
          rig.position.x += (dx / dist) * step;
          rig.position.z += (dz / dist) * step;
          rig.walkPhase += dt * (speed * 4.8);
        }
        rig.targetYaw = Math.atan2(dx, dz);
      } else if (lookTarget) {
        rig.targetYaw = Math.atan2(lookTarget.x - rig.position.x, lookTarget.z - rig.position.z);
      }

      rig.yOffset = THREE.MathUtils.damp(rig.yOffset, rig.targetYOffset, 8, dt);

      let yawDiff = rig.targetYaw - rig.facingYaw;
      while (yawDiff > Math.PI) yawDiff -= Math.PI * 2;
      while (yawDiff < -Math.PI) yawDiff += Math.PI * 2;
      rig.facingYaw += yawDiff * (1 - Math.exp(-6.5 * dt));

      // Handle 360-degree flip somersault arc
      let flipBounceY = 0;
      let flipRotX = 0;
      if (rig.flipTimer > 0) {
        rig.flipTimer = Math.max(0, rig.flipTimer - dt);
        const progress = 1 - rig.flipTimer / 0.65;
        flipBounceY = Math.sin(progress * Math.PI) * 1.45;
        flipRotX = progress * Math.PI * 2;
      }

      if (rig.slapTimer > 0) rig.slapTimer = Math.max(0, rig.slapTimer - dt);
      if (rig.slapHitTimer > 0) rig.slapHitTimer = Math.max(0, rig.slapHitTimer - dt);

      root.position.set(rig.position.x, groundY + rig.yOffset + rig.jumpY + flipBounceY, rig.position.z);
      root.rotation.y = rig.facingYaw;
      contactShadow.position.y = 0.012 - (rig.jumpY + flipBounceY);
      (contactShadow.material as THREE.MeshBasicMaterial).opacity = Math.max(
        0.16,
        0.48 - (rig.jumpY + flipBounceY) * 0.14,
      );

      // Subtle eye-tracking toward lookTarget relative to head orientation
      if (lookTarget) {
        _localLook.copy(lookTarget);
        rig.headGroup.worldToLocal(_localLook);
        const eyeOffsetX = THREE.MathUtils.clamp(_localLook.x * 0.016, -0.022, 0.022);
        const eyeOffsetY = THREE.MathUtils.clamp((_localLook.y - 0.42) * 0.012, -0.015, 0.018);
        rig.leftPupil.position.x = THREE.MathUtils.damp(rig.leftPupil.position.x, eyeOffsetX, 10, dt);
        rig.leftPupil.position.y = THREE.MathUtils.damp(rig.leftPupil.position.y, eyeOffsetY, 10, dt);
        rig.rightPupil.position.x = rig.leftPupil.position.x;
        rig.rightPupil.position.y = rig.leftPupil.position.y;
      }

      // Toggle activity props cleanly
      const showUmbrella = isRaining || rig.activity === 'rain_fun';
      rig.umbrella.visible = showUmbrella;
      rig.teaMug.visible =
        (rig.activity === 'garden_talk' || rig.activity === 'drink_coffee') && !showUmbrella;
      rig.cameraProp.visible = rig.activity === 'photo_shoot';
      rig.giftBox.visible = rig.activity === 'surprise';
      rig.spoonProp.visible = rig.activity === 'cook';
      rig.shoppingBag.visible = rig.activity === 'shop_mall' && !showUmbrella;
      rig.popcornBucket.visible = rig.activity === 'watch_tv' && !showUmbrella;
      rig.foodPlate.visible = rig.activity === 'eat_food' && !showUmbrella;
      rig.bookProp.visible = (rig.activity === 'read_book' || rig.activity === 'study') && !showUmbrella;
      rig.gamepadProp.visible = rig.activity === 'gaming' && !showUmbrella;
      rig.cricketBat.visible = rig.activity === 'cricket' && !showUmbrella;
      rig.badmintonRacket.visible = rig.activity === 'badminton' && !showUmbrella;
      const showBoxing = rig.activity === 'boxing' && !showUmbrella;
      rig.boxingGloveL.visible = showBoxing;
      rig.boxingGloveR.visible = showBoxing;
      rig.fishingRod.visible = rig.activity === 'fishing' && !showUmbrella;
      rig.proposalProp.visible = (rig.isProposing || rig.activity === 'propose') && !showUmbrella;

      if (rig.bouquet) {
        const busyRight =
          rig.activity === 'photo_shoot' ||
          rig.activity === 'cook' ||
          rig.activity === 'surprise' ||
          rig.activity === 'eat_food' ||
          rig.activity === 'read_book' ||
          rig.activity === 'gaming' ||
          rig.activity === 'cricket' ||
          rig.activity === 'badminton' ||
          showBoxing ||
          rig.activity === 'fishing' ||
          rig.isProposing ||
          rig.activity === 'propose';
        if (rig.bouquet.userData.enabled !== false) {
          rig.bouquet.visible = !busyRight;
        }
      }

      // Blinking animation
      rig.blinkTimer -= dt;
      if (rig.blinkTimer <= 0) {
        rig.blinkPhase = 1.0;
        rig.blinkTimer = 2.6 + Math.random() * 3.8;
      }
      if (rig.blinkPhase > 0) {
        rig.blinkPhase = Math.max(0, rig.blinkPhase - dt * 6.2);
      }
      const blinkAmt = Math.sin(rig.blinkPhase * Math.PI);

      // Detect sitting -> standing transition for natural spring push-up lift
      const seatedIdle = rig.isSitting && !isMoving && !rig.isExternallyMoving && !rig.isLyingDown;
      if (rig.wasSitting && !rig.isSitting) {
        rig.standUpTimer = 0.44;
      }
      rig.wasSitting = rig.isSitting;
      if (rig.standUpTimer > 0) {
        rig.standUpTimer = Math.max(0, rig.standUpTimer - dt);
      }
      const standLift = rig.standUpTimer > 0 ? Math.sin((rig.standUpTimer / 0.44) * Math.PI) * 0.085 : 0;

      // Emotion-driven brows, eyes, cheeks, and posture targets
      let browLRot = Math.PI / 2;
      let browRRot = Math.PI / 2;
      let browY = 0.555;
      let cheekScale = 1.0;
      let bodyTargetY = (seatedIdle ? -0.21 : 0) + standLift;
      let bodyTargetTiltX = seatedIdle ? -0.06 : standLift * 0.45;
      let bodyTargetTiltZ = 0;
      let headTargetPitch = 0;
      let headTargetRoll = 0;
      let armLTargetX = seatedIdle ? -0.36 : 0;
      let armRTargetX = seatedIdle ? -0.36 : 0;
      let armLTargetZ = seatedIdle ? 0.08 : 0;
      let armRTargetZ = seatedIdle ? -0.08 : 0;
      let showFrown = false;
      let squintAmt = 0;

      switch (rig.emotion) {
        case 'Happy':
          browY = 0.57;
          cheekScale = 1.1;
          break;
        case 'Excited':
          browY = 0.595;
          cheekScale = 1.16;
          bodyTargetY += Math.abs(Math.sin(elapsed * 6.5)) * 0.14;
          armLTargetZ = -0.9;
          armRTargetZ = 0.9;
          break;
        case 'Playful':
          browLRot = Math.PI / 2 + 0.18;
          browRRot = Math.PI / 2 - 0.12;
          headTargetRoll = Math.sin(elapsed * 2.2) * 0.14;
          break;
        case 'Curious':
          browY = 0.59;
          headTargetRoll = 0.22;
          headTargetPitch = -0.06;
          break;
        case 'Shy':
          cheekScale = 1.34;
          headTargetPitch = 0.14;
          armLTargetX = -0.55;
          armRTargetX = -0.55;
          armLTargetZ = 0.4;
          armRTargetZ = -0.4;
          break;
        case 'Sad':
          browLRot = Math.PI / 2 - 0.32;
          browRRot = Math.PI / 2 + 0.32;
          browY = 0.53;
          headTargetPitch = 0.18;
          showFrown = true;
          break;
        case 'Annoyed':
          browLRot = Math.PI / 2 + 0.30;
          browRRot = Math.PI / 2 - 0.30;
          browY = 0.528;
          squintAmt = 0.35;
          armLTargetX = -0.7;
          armRTargetX = -0.7;
          showFrown = true;
          break;
        case 'Angry':
          browLRot = Math.PI / 2 + 0.48;
          browRRot = Math.PI / 2 - 0.48;
          browY = 0.515;
          squintAmt = 0.42;
          bodyTargetTiltX = 0.08;
          showFrown = true;
          break;
        case 'Calm':
          browY = 0.548;
          squintAmt = 0.18;
          break;
        case 'Caring':
          browLRot = Math.PI / 2 - 0.15;
          browRRot = Math.PI / 2 + 0.15;
          headTargetRoll = 0.12;
          cheekScale = 1.12;
          break;
        case 'Surprised':
          browY = 0.615;
          bodyTargetY += 0.06;
          armLTargetZ = -0.65;
          armRTargetZ = 0.65;
          break;
      }

      const breathe = Math.sin(elapsed * 2.1 + (hasLightBody ? 0 : 1.4)) * 0.012;
      const walkingNow = isMoving || rig.isExternallyMoving;

      // Subtle cheerful tail wag
      rig.tail.position.x = Math.sin(elapsed * (walkingNow ? 8.5 : 5.2) + (hasLightBody ? 0 : 1.1)) *
        (rig.emotion === 'Excited' || rig.emotion === 'Happy' ? 0.042 : 0.016);

      if (walkingNow) {
        bodyTargetY += Math.abs(Math.sin(rig.walkPhase)) * 0.018;
        bodyTargetTiltZ = Math.sin(rig.walkPhase) * 0.06;
        const swingL = Math.sin(rig.walkPhase);
        const swingR = -swingL;
        rig.leftLeg.rotation.x = swingL * 0.56;
        rig.rightLeg.rotation.x = swingR * 0.56;
        rig.leftKnee.rotation.x = Math.max(0, swingL) * 0.38;
        rig.rightKnee.rotation.x = Math.max(0, swingR) * 0.38;
        armLTargetX = -swingL * 0.45;
        armRTargetX = swingL * 0.45;
      } else if ((rig.isProposing || rig.activity === 'propose') && hasLightBody) {
        bodyTargetY = -0.22;
        bodyTargetTiltX = 0.16;
        rig.leftLeg.rotation.x = THREE.MathUtils.damp(rig.leftLeg.rotation.x, 0.72, 8, dt);
        rig.rightLeg.rotation.x = THREE.MathUtils.damp(rig.rightLeg.rotation.x, -0.95, 8, dt);
        rig.leftKnee.rotation.x = THREE.MathUtils.damp(rig.leftKnee.rotation.x, 0.55, 8, dt);
        rig.rightKnee.rotation.x = THREE.MathUtils.damp(rig.rightKnee.rotation.x, 1.15, 8, dt);
        armRTargetX = -1.18;
        armRTargetZ = 0.18;
      } else if (seatedIdle) {
        // Real human-like seated posture: thighs forward (~78°), knees bent straight down (~72°)
        rig.leftLeg.rotation.x = THREE.MathUtils.damp(rig.leftLeg.rotation.x, -1.36, 9, dt);
        rig.rightLeg.rotation.x = THREE.MathUtils.damp(rig.rightLeg.rotation.x, -1.36, 9, dt);
        rig.leftKnee.rotation.x = THREE.MathUtils.damp(rig.leftKnee.rotation.x, 1.24, 9, dt);
        rig.rightKnee.rotation.x = THREE.MathUtils.damp(rig.rightKnee.rotation.x, 1.24, 9, dt);
      } else {
        rig.leftLeg.rotation.x = THREE.MathUtils.damp(rig.leftLeg.rotation.x, 0, 10, dt);
        rig.rightLeg.rotation.x = THREE.MathUtils.damp(rig.rightLeg.rotation.x, 0, 10, dt);
        rig.leftKnee.rotation.x = THREE.MathUtils.damp(rig.leftKnee.rotation.x, 0, 10, dt);
        rig.rightKnee.rotation.x = THREE.MathUtils.damp(rig.rightKnee.rotation.x, 0, 10, dt);
      }

      if (rig.isLyingDown && !isMoving) {
        bodyTargetY = -0.28;
        bodyTargetTiltX = -Math.PI * 0.44;
        armLTargetZ = -0.25;
        armRTargetZ = 0.25;
      } else if (rig.activity === 'boxing') {
        const bPhase = elapsed * 8.2 + (hasLightBody ? 0 : 1.7);
        const jabL = Math.max(0, Math.sin(bPhase)) * 1.15;
        const jabR = Math.max(0, -Math.sin(bPhase)) * 1.15;
        bodyTargetY += Math.abs(Math.sin(bPhase * 0.5)) * 0.1;
        bodyTargetTiltZ = Math.sin(bPhase * 0.5) * 0.14;
        armLTargetX = -0.95 - jabL;
        armRTargetX = -0.95 - jabR;
        armLTargetZ = 0.22;
        armRTargetZ = -0.22;
      } else if (rig.activity === 'fishing') {
        const tug = Math.sin(elapsed * 2.8 + (hasLightBody ? 0 : 1.2));
        armRTargetX = -0.82 + tug * 0.22;
        armRTargetZ = 0.15;
        bodyTargetTiltX = -0.05 + tug * 0.04;
      } else if (rig.activity === 'racing') {
        const lean = Math.sin(elapsed * 4.5 + (hasLightBody ? 0 : 1.0));
        bodyTargetTiltZ = lean * 0.14;
        armLTargetX = -0.78;
        armRTargetX = -0.78;
      } else if (rig.activity === 'dance') {
        const beat = elapsed * 5.8 + (hasLightBody ? 0 : 0.8);
        bodyTargetY += Math.abs(Math.sin(beat)) * 0.22;
        bodyTargetTiltZ += Math.sin(beat * 0.5) * 0.16;
        armLTargetZ = -1.2 + Math.sin(beat) * 0.45;
        armRTargetZ = 1.2 + Math.sin(beat) * 0.45;
        headTargetRoll += Math.sin(beat * 0.5) * 0.14;
      } else if (rig.activity === 'sing') {
        const sway = Math.sin(elapsed * 2.8 + (hasLightBody ? 0 : 1));
        bodyTargetTiltZ += sway * 0.09;
        headTargetPitch += Math.sin(elapsed * 4.2) * 0.06 - 0.08;
        armRTargetZ = 0.55 + sway * 0.2;
      } else if (rig.activity === 'cook') {
        armRTargetX = -0.95 + Math.sin(elapsed * 6.0) * 0.22;
        armRTargetZ = 0.15 + Math.cos(elapsed * 6.0) * 0.22;
      } else if (rig.activity === 'eat_food' && !isMoving) {
        armRTargetX = -0.75 + Math.sin(elapsed * 3.2) * 0.18;
      } else if (rig.activity === 'drink_coffee' && !isMoving) {
        armLTargetX = -0.68 + Math.sin(elapsed * 2.1) * 0.22;
      } else if ((rig.activity === 'read_book' || rig.activity === 'study') && !isMoving) {
        headTargetPitch += 0.22;
        armLTargetX = -0.62;
        armRTargetX = -0.62;
      } else if (rig.activity === 'gaming' && !isMoving) {
        armLTargetX = -0.68;
        armRTargetX = -0.68;
        bodyTargetTiltZ += Math.sin(elapsed * 7.5) * 0.08;
      } else if (rig.activity === 'music_jam' && !isMoving) {
        const keyBeat = Math.sin(elapsed * 6.5);
        armLTargetX = -0.72 + keyBeat * 0.18;
        armRTargetX = -0.72 - keyBeat * 0.18;
        headTargetRoll += Math.sin(elapsed * 3.1) * 0.12;
      } else if (rig.activity === 'swim_pool' && !isMoving) {
        bodyTargetY += Math.sin(elapsed * 3.2 + (hasLightBody ? 0 : 1)) * 0.12;
        armLTargetZ = -0.6 + Math.sin(elapsed * 4.5) * 0.35;
        armRTargetZ = 0.6 - Math.sin(elapsed * 4.5) * 0.35;
      } else if (rig.activity === 'sleep' && !isMoving) {
        bodyTargetY = -0.22;
        bodyTargetTiltX = -0.35;
        squintAmt = 0.92;
        headTargetRoll = 0.16;
      } else if (rig.activity === 'rest' && !isMoving) {
        headTargetPitch += Math.sin(elapsed * 1.4) * 0.05;
        headTargetRoll += Math.sin(elapsed * 0.9) * 0.08;
      } else if (rig.activity === 'rain_fun' && !isMoving) {
        bodyTargetY += Math.abs(Math.sin(elapsed * 4.6 + (hasLightBody ? 0 : 1.1))) * 0.12;
        armLTargetX = -0.65;
      } else if (rig.activity === 'surprise') {
        armLTargetX = -0.95;
        armRTargetX = -0.95;
      } else if (rig.activity === 'photo_shoot') {
        armRTargetX = -1.05;
        armRTargetZ = 0.18;
      } else if (rig.activity === 'play_game' || rig.activity === 'mini_contest') {
        bodyTargetY += Math.abs(Math.sin(elapsed * 7.2 + (hasLightBody ? 0 : 1.6))) * 0.15;
      } else if (rig.activity === 'cricket') {
        const swingPhase = Math.sin(elapsed * 3.8 + (hasLightBody ? 0 : 1.5));
        armRTargetX = -0.8 + swingPhase * 0.85;
        armRTargetZ = 0.25 + swingPhase * 0.35;
        bodyTargetTiltZ = swingPhase * 0.12;
      } else if (rig.activity === 'badminton') {
        const smash = Math.sin(elapsed * 4.6 + (hasLightBody ? 0 : 1.8));
        armRTargetX = -1.15 + smash * 0.72;
        armRTargetZ = 0.3 + smash * 0.25;
        bodyTargetY += Math.max(0, smash) * 0.14;
      }

      if ((rig.isHoldingHands || rig.activity === 'hold_hands') && !showBoxing) {
        if (hasLightBody) {
          armRTargetX = -0.45;
          armRTargetZ = 0.72;
        } else {
          armLTargetX = -0.45;
          armLTargetZ = -0.72;
        }
      }

      if (rig.slapTimer > 0) {
        armRTargetX = -1.75;
        armRTargetZ = -0.72;
        bodyTargetTiltZ = -0.22;
      }
      if (rig.slapHitTimer > 0) {
        headTargetRoll = 0.56;
        bodyTargetTiltZ = 0.24;
        cheekScale = 1.48;
      }

      if (showUmbrella && rig.activity !== 'rain_fun') {
        armLTargetX = -0.65;
      }

      const motionMag = walkingNow ? 1 : rig.activity === 'dance' || rig.activity === 'cricket' || rig.activity === 'badminton' || rig.activity === 'boxing' ? 0.8 : 0.18;
      if (rig.scarf) {
        rig.scarf.rotation.x = Math.sin(elapsed * 5.4) * 0.08 * motionMag;
        rig.scarf.rotation.z = Math.cos(elapsed * 4.2) * 0.06 * motionMag;
      }
      if (rig.pinkBow) {
        rig.pinkBow.rotation.z = -0.28 + Math.sin(elapsed * 6.0) * 0.07 * motionMag;
      }
      if (rig.flowerCrown) {
        rig.flowerCrown.rotation.z = Math.sin(elapsed * 4.8) * 0.04 * motionMag;
      }

      // Cheerful hand wave (triggered by voice greeting / "wave" command)
      if (rig.isWaving && !isMoving) {
        const waveOsc = Math.sin(elapsed * 9.5 + (hasLightBody ? 0 : 0.7));
        armRTargetX = -2.35;
        armRTargetZ = 0.55 + waveOsc * 0.42;
        headTargetRoll += waveOsc * 0.08;
      }

      // Lively talking hand gestures + head nods
      if (rig.isTalking && !isMoving && !rig.isWaving && !rig.isLyingDown) {
        const gWave = Math.sin(elapsed * 5.2 + (hasLightBody ? 0 : 1.2));
        headTargetPitch += Math.sin(elapsed * 8.5) * 0.055 * (0.4 + rig.lipSync);
        bodyTargetY += rig.lipSync * 0.04;
        if (
          rig.activity !== 'cook' &&
          rig.activity !== 'photo_shoot' &&
          rig.activity !== 'surprise' &&
          rig.activity !== 'cricket' &&
          rig.activity !== 'badminton' &&
          !showBoxing &&
          rig.activity !== 'fishing'
        ) {
          armRTargetX -= 0.35 + Math.max(0, gWave) * 0.35;
          armRTargetZ += 0.25 + gWave * 0.18;
          if (!showUmbrella && rig.activity !== 'garden_talk' && rig.activity !== 'watch_tv') {
            armLTargetX -= 0.25 + Math.max(0, -gWave) * 0.3;
            armLTargetZ -= 0.2;
          }
        }
      }

      rig.bodyGroup.position.y = THREE.MathUtils.damp(rig.bodyGroup.position.y, bodyTargetY, 9, dt);
      if (rig.flipTimer > 0) {
        rig.bodyGroup.rotation.x = flipRotX;
      } else {
        rig.bodyGroup.rotation.x = THREE.MathUtils.damp(rig.bodyGroup.rotation.x, bodyTargetTiltX, 7, dt);
      }
      rig.bodyGroup.rotation.z = THREE.MathUtils.damp(rig.bodyGroup.rotation.z, bodyTargetTiltZ, 7, dt);

      rig.headGroup.position.y = 0.9 + breathe;
      rig.headGroup.rotation.x = THREE.MathUtils.damp(rig.headGroup.rotation.x, headTargetPitch, 8, dt);
      rig.headGroup.rotation.z = THREE.MathUtils.damp(rig.headGroup.rotation.z, headTargetRoll, 8, dt);

      rig.leftArm.rotation.x = THREE.MathUtils.damp(rig.leftArm.rotation.x, armLTargetX, 8, dt);
      rig.rightArm.rotation.x = THREE.MathUtils.damp(rig.rightArm.rotation.x, armRTargetX, 8, dt);
      rig.leftArm.rotation.z = THREE.MathUtils.damp(rig.leftArm.rotation.z, armLTargetZ, 8, dt);
      rig.rightArm.rotation.z = THREE.MathUtils.damp(rig.rightArm.rotation.z, armRTargetZ, 8, dt);

      const lidAngle = THREE.MathUtils.lerp(-Math.PI * 0.62, 0.05, Math.min(1, blinkAmt + squintAmt));
      rig.leftEyelid.rotation.x = lidAngle;
      rig.rightEyelid.rotation.x = lidAngle;

      rig.leftBrow.rotation.z = THREE.MathUtils.damp(rig.leftBrow.rotation.z, browLRot, 9, dt);
      rig.rightBrow.rotation.z = THREE.MathUtils.damp(rig.rightBrow.rotation.z, browRRot, 9, dt);
      rig.leftBrow.position.y = THREE.MathUtils.damp(rig.leftBrow.position.y, browY, 9, dt);
      rig.rightBrow.position.y = THREE.MathUtils.damp(rig.rightBrow.position.y, browY, 9, dt);

      const cs = THREE.MathUtils.damp(rig.baseCheekScale, cheekScale, 6, dt);
      rig.baseCheekScale = cs;
      rig.leftCheek.scale.set(1.15 * cs, 0.85 * cs, 0.25);
      rig.rightCheek.scale.set(1.15 * cs, 0.85 * cs, 0.25);

      const rawOpen = rig.isTalking
        ? Math.max(0.18, Math.min(1.28, (rig.lipOpenness || rig.lipSync) * 1.45 + 0.14))
        : rig.emotion === 'Surprised'
        ? 0.9
        : rig.emotion === 'Excited' || rig.activity === 'sing'
        ? 0.65 + Math.sin(elapsed * 7) * 0.22
        : 0;
      const talkWidth = rig.isTalking
        ? Math.max(0.75, Math.min(1.45, (rig.lipWidth || 1.0) * (0.85 + rawOpen * 0.22)))
        : 0.85 + rawOpen * 0.25;

      if (rawOpen > 0.08) {
        rig.mouthOpen.visible = true;
        rig.mouthOpen.scale.y = THREE.MathUtils.damp(rig.mouthOpen.scale.y, rawOpen, 20, dt);
        rig.mouthOpen.scale.x = THREE.MathUtils.damp(rig.mouthOpen.scale.x, talkWidth, 20, dt);
        rig.mouthSmile.visible = false;
        rig.mouthFrown.visible = false;
      } else {
        rig.mouthOpen.visible = false;
        rig.mouthSmile.visible = !showFrown;
        rig.mouthFrown.visible = showFrown;
      }
    },
  };

  rig.root.position.set(startX, 0, startZ);
  return rig;
}
