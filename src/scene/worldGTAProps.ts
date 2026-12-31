import * as THREE from 'three';
import type { ProceduralTextures } from './textures';
import { buildPatrolHelicopter } from './worldVehicles';

export interface StuntRampDef {
  x: number;
  z: number;
  width: number;
  length: number;
  height: number;
}

export interface BoostOrbItem {
  mesh: THREE.Mesh;
  x: number;
  z: number;
  baseY: number;
  cooldown: number;
}

export interface GTAWorldPropsHandle {
  group: THREE.Group;
  objectsGroup: THREE.Group;
  chopperGroup: THREE.Group;
  billboardMats: THREE.MeshStandardMaterial[];
  heliPos: { x: number; z: number };
  airdropPos: { x: number; z: number };
  ramps: StuntRampDef[];
  orbs: BoostOrbItem[];
  update: (elapsed: number, dt: number, isNightOrDusk: boolean) => void;
}

const BUILDING_COLLIDERS: Array<{ x: number; z: number; rx: number; rz: number }> = [
  { x: -18.0, z: -14.0, rx: 5.8, rz: 4.5 }, // Luxury Villa
  { x: 13.8, z: -14.2, rx: 2.6, rz: 2.8 },  // Bistro Cafe
  { x: 16.8, z: 11.4, rx: 3.8, rz: 3.2 },   // Grand Mall
  { x: -5.5, z: -32.0, rx: 4.2, rz: 3.5 },  // City Hospital
  { x: 31.0, z: -33.5, rx: 4.5, rz: 3.5 },  // University
  { x: 19.0, z: -27.5, rx: 5.2, rz: 4.6 },  // Downtown Skyscraper Block
  { x: 1.8, z: 9.2, rx: 2.8, rz: 2.4 },     // Starlight Cinema
  { x: -12.0, z: 26.5, rx: 4.2, rz: 2.2 },  // Railway Station
  { x: -21.5, z: 7.5, rx: 1.4, rz: 1.4 },   // Watchtower
  { x: 2.5, z: -33.5, rx: 3.4, rz: 2.7 },   // Multi-level Parking Building
  { x: -34.0, z: 28.8, rx: 6.4, rz: 1.1 },  // Stadium North Stand
  { x: -34.0, z: 39.2, rx: 6.4, rz: 1.1 },  // Stadium South Stand
  { x: -28.0, z: -28.0, rx: 1.8, rz: 1.5 }, // Ferris Wheel Base
];

export function resolveWorldCollision(x: number, z: number, radius: number): { x: number; z: number } {
  let outX = THREE.MathUtils.clamp(x, -56, 56);
  let outZ = THREE.MathUtils.clamp(z, -56, 56);

  for (const b of BUILDING_COLLIDERS) {
    const dx = outX - b.x;
    const dz = outZ - b.z;
    const hx = b.rx + radius;
    const hz = b.rz + radius;
    if (Math.abs(dx) < hx && Math.abs(dz) < hz) {
      const penX = hx - Math.abs(dx);
      const penZ = hz - Math.abs(dz);
      if (penX < penZ) {
        outX += (dx >= 0 ? 1 : -1) * penX;
      } else {
        outZ += (dz >= 0 ? 1 : -1) * penZ;
      }
    }
  }

  // Keep out of deep Lagoon water center while allowing sandy beach edge
  const lx = outX - 21.5;
  const lz = outZ + 3.2;
  const lDist = Math.hypot(lx, lz);
  const minLagoonR = 11.4 + radius;
  if (lDist < minLagoonR && lDist > 0.001) {
    const push = minLagoonR / lDist;
    outX = 21.5 + lx * push;
    outZ = -3.2 + lz * push;
  }

  return { x: outX, z: outZ };
}

function buildCurvedPalmTree(barkMat: THREE.MeshStandardMaterial, frondMat: THREE.MeshStandardMaterial): THREE.Group {
  const palm = new THREE.Group();
  const segCount = 5;
  let curY = 0;
  let curX = 0;
  for (let s = 0; s < segCount; s++) {
    const rBot = 0.22 - s * 0.025;
    const rTop = 0.19 - s * 0.025;
    const seg = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, 1.15, 7), barkMat);
    const lean = s * 0.09;
    seg.position.set(curX + Math.sin(lean) * 0.22, curY + 0.55, 0);
    seg.rotation.z = -lean * 0.55;
    seg.castShadow = true;
    palm.add(seg);
    curY += 1.05;
    curX += Math.sin(lean) * 0.34;
  }
  const crown = new THREE.Group();
  crown.position.set(curX, curY, 0);
  for (let f = 0; f < 7; f++) {
    const a = (f / 7) * Math.PI * 2;
    const frond = new THREE.Mesh(new THREE.ConeGeometry(0.45, 2.35, 5), frondMat);
    frond.rotation.z = Math.PI * 0.44;
    frond.rotation.y = a;
    frond.position.set(Math.cos(a) * 0.95, 0.08, Math.sin(a) * 0.95);
    frond.scale.set(0.55, 1, 0.28);
    frond.castShadow = true;
    crown.add(frond);
  }
  palm.add(crown);
  return palm;
}

export function buildGTAAndPUBGWorldProps(
  worldGroup: THREE.Group,
  textures: ProceduralTextures,
  groundHeightAt: (x: number, z: number) => number,
): GTAWorldPropsHandle {
  const group = new THREE.Group();
  group.name = 'gta_pubg_open_world_landmarks';
  const objectsGroup = new THREE.Group();
  objectsGroup.name = 'pack_10_additional_3d_objects';
  group.add(objectsGroup);

  const metalMat = new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.72, roughness: 0.32 });
  const darkIron = new THREE.MeshStandardMaterial({ color: 0x2b3038, metalness: 0.65, roughness: 0.38 });
  const woodMat = new THREE.MeshStandardMaterial({ map: textures.woodColor, bumpMap: textures.woodBump, bumpScale: 0.03, roughness: 0.8 });
  const barkMat = new THREE.MeshStandardMaterial({ color: 0x7c5c43, roughness: 0.9 });
  const palmFrondMat = new THREE.MeshStandardMaterial({ color: 0x4e8c45, roughness: 0.72 });
  const rockMat = new THREE.MeshStandardMaterial({
    map: textures.rockColor,
    bumpMap: textures.rockBump,
    bumpScale: 0.14,
    roughness: 0.92,
    metalness: 0.04,
  });

  const billboardMats: THREE.MeshStandardMaterial[] = [];

  // 1. GTA 5 Los Santos / Bermuda Coast Curved Palm Boulevards (Beach + Downtown Avenue + Villa)
  const palmCoords: Array<[number, number, number, number]> = [
    [13.4, 1.5, 0.95, 0.4],
    [18.8, 7.6, 1.08, -0.5],
    [14.2, 6.8, 0.9, 1.2],
    [10.2, -10.2, 1.02, 0.2],
    [10.2, -16.2, 1.05, -0.8],
    [10.2, -25.8, 1.1, 0.6],
    [4.0, -25.8, 1.05, 2.3],
    [-11.8, -6.2, 0.95, -0.3],
    [-25.5, -13.2, 1.04, 1.7],
    [25.2, 2.8, 1.02, 2.8],
  ];
  for (const [px, pz, sc, rotY] of palmCoords) {
    const p = buildCurvedPalmTree(barkMat, palmFrondMat);
    p.position.set(px, groundHeightAt(px, pz) - 0.05, pz);
    p.scale.setScalar(sc);
    p.rotation.y = rotY;
    group.add(p);
  }

  // 2. Highway Steel Crash Guardrails & Reflective Cat's-Eye Lane Studs
  for (const [gx, gzStart, gzEnd] of [
    [9.25, -38, -24.5],
    [9.25, -16.5, -4.5],
    [9.25, 3.5, 22],
    [4.75, -38, -24.5],
  ] as const) {
    const len = gzEnd - gzStart;
    const midZ = (gzStart + gzEnd) * 0.5;
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.24, len), metalMat);
    rail.position.set(gx, 0.55, midZ);
    rail.castShadow = true;
    group.add(rail);
    for (let z = gzStart; z <= gzEnd; z += 4.5) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.65, 0.14), darkIron);
      post.position.set(gx, 0.32, z);
      group.add(post);
    }
  }

  // Reflective glowing yellow lane studs along N-S highway
  const studMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    emissive: 0xfbbf24,
    emissiveIntensity: 0.9,
    roughness: 0.2,
  });
  const studGeo = new THREE.BoxGeometry(0.12, 0.03, 0.16);
  const studCount = 26;
  const studInst = new THREE.InstancedMesh(studGeo, studMat, studCount);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < studCount; i++) {
    dummy.position.set(7.0, 0.068, -40 + i * 3.1);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    studInst.setMatrixAt(i, dummy.matrix);
  }
  studInst.computeBoundingSphere();
  group.add(studInst);

  // 3. Overhead Green Highway Gantry Sign ("↑ DOWNTOWN  ↗ AIRPORT  → BEACH")
  const gantry = new THREE.Group();
  gantry.position.set(7.0, 0, -9.5);
  for (const px of [-2.8, 2.8]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.15, 4.9, 8), metalMat);
    leg.position.set(px, 2.45, 0);
    leg.castShadow = true;
    gantry.add(leg);
  }
  const crossBeam = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.18, 0.18), metalMat);
  crossBeam.position.set(0, 4.75, 0);
  const signBoard = new THREE.Mesh(
    new THREE.BoxGeometry(5.2, 1.32, 0.14),
    new THREE.MeshStandardMaterial({
      map: textures.highwaySignTex,
      emissiveMap: textures.highwaySignTex,
      emissive: 0xffffff,
      emissiveIntensity: 0.25,
      roughness: 0.35,
    }),
  );
  signBoard.position.set(0, 4.65, 0.14);
  billboardMats.push(signBoard.material as THREE.MeshStandardMaterial);
  gantry.add(crossBeam, signBoard);
  group.add(gantry);

  // 4. Illuminated GTA 5 City Neon Billboards (Downtown & Mall Boulevard)
  const addBillboard = (x: number, z: number, rotY: number, tex: THREE.CanvasTexture) => {
    const bb = new THREE.Group();
    bb.position.set(x, groundHeightAt(x, z), z);
    bb.rotation.y = rotY;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 5.2, 10), darkIron);
    pole.position.y = 2.6;
    pole.castShadow = true;
    const backing = new THREE.Mesh(new THREE.BoxGeometry(5.6, 2.8, 0.22), darkIron);
    backing.position.y = 5.4;
    backing.castShadow = true;
    const faceMat = new THREE.MeshStandardMaterial({
      map: tex,
      emissiveMap: tex,
      emissive: 0xffffff,
      emissiveIntensity: 0.45,
      roughness: 0.25,
    });
    billboardMats.push(faceMat);
    const face = new THREE.Mesh(new THREE.PlaneGeometry(5.35, 2.55), faceMat);
    face.position.set(0, 5.4, 0.12);
    bb.add(pole, backing, face);
    group.add(bb);
  };
  addBillboard(12.2, -25.2, -0.45, textures.billboardDowntown);
  addBillboard(11.6, 7.6, -0.65, textures.billboardMall);

  // 5. Hospital & Skyscraper Helipad "H" Markings
  const helipadMat = new THREE.MeshStandardMaterial({
    map: textures.helipadMarking,
    roughness: 0.6,
  });
  const hospHeliPad = new THREE.Mesh(new THREE.CircleGeometry(1.72, 24), helipadMat);
  hospHeliPad.rotation.x = -Math.PI / 2;
  hospHeliPad.position.set(-5.5, groundHeightAt(-5.5, -32.0) + 5.32, -32.0);
  group.add(hospHeliPad);

  // 6. PUBG / Free Fire Style Countryside Boulders & Cliff Outcrops (Instanced)
  const rockCount = 78;
  const boulderGeo = new THREE.DodecahedronGeometry(1.0, 1);
  const boulders = new THREE.InstancedMesh(boulderGeo, rockMat, rockCount);
  boulders.castShadow = true;
  boulders.receiveShadow = true;
  let rPlaced = 0;
  let rSeed = 445566;
  const nextRand = () => {
    rSeed = (rSeed * 16807) % 2147483647;
    return (rSeed - 1) / 2147483646;
  };
  const col = new THREE.Color();
  for (let i = 0; i < 240 && rPlaced < rockCount; i++) {
    const ang = nextRand() * Math.PI * 2;
    const rad = 24 + nextRand() * 48;
    const rx = Math.cos(ang) * rad;
    const rz = Math.sin(ang) * rad;
    if (Math.abs(rx - 7.0) < 6.0 || Math.abs(rz + 20.5) < 5.5 || Math.abs(rz - 28.0) < 5.0) continue;
    if (Math.hypot(rx + 18.0, rz + 14.0) < 12.5) continue;
    if (Math.hypot(rx - 21.5, rz + 3.2) < 14.6 && Math.hypot(rx - 21.5, rz + 3.2) > 10.0) continue;
    if (Math.hypot(rx - 19.0, rz + 27.0) < 15.0) continue;
    if (Math.hypot(rx - 36.0, rz - 34.0) < 16.0) continue;

    const gy = groundHeightAt(rx, rz);
    const sx = 0.7 + nextRand() * 1.9;
    const sy = 0.45 + nextRand() * 1.3;
    const sz = 0.7 + nextRand() * 1.7;
    dummy.position.set(rx, gy + sy * 0.35, rz);
    dummy.rotation.set(nextRand() * 0.6, nextRand() * Math.PI * 2, nextRand() * 0.6);
    dummy.scale.set(sx, sy, sz);
    dummy.updateMatrix();
    boulders.setMatrixAt(rPlaced, dummy.matrix);
    const shade = 0.78 + nextRand() * 0.32;
    col.setRGB(shade, shade, shade * 0.98);
    boulders.setColorAt(rPlaced, col);
    rPlaced++;
  }
  boulders.count = rPlaced;
  boulders.computeBoundingSphere();
  group.add(boulders);

  // 7. PUBG Erangel / Free Fire Bermuda Outskirts Landmarks: Wooden Watchtower, Supply Crates & Farmhouse Fence
  const towerGroup = new THREE.Group();
  const wtx = -21.5;
  const wtz = 7.5;
  towerGroup.position.set(wtx, groundHeightAt(wtx, wtz), wtz);
  for (const [lx, lz] of [
    [-0.9, -0.9],
    [0.9, -0.9],
    [-0.9, 0.9],
    [0.9, 0.9],
  ]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 4.8, 8), woodMat);
    leg.position.set(lx, 2.4, lz);
    leg.castShadow = true;
    towerGroup.add(leg);
  }
  const deck = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.16, 2.5), woodMat);
  deck.position.y = 3.2;
  deck.castShadow = true;
  const railBox = new THREE.Mesh(
    new THREE.BoxGeometry(2.5, 0.75, 2.5),
    new THREE.MeshStandardMaterial({ color: 0x8b6240, roughness: 0.85, wireframe: true }),
  );
  railBox.position.y = 3.65;
  const towerRoof = new THREE.Mesh(
    new THREE.ConeGeometry(2.1, 1.15, 4),
    new THREE.MeshStandardMaterial({ map: textures.roofTileColor, roughness: 0.7 }),
  );
  towerRoof.position.y = 5.25;
  towerRoof.rotation.y = Math.PI / 4;
  towerRoof.castShadow = true;
  towerGroup.add(deck, railBox, towerRoof);
  group.add(towerGroup);

  // Wooden Cargo Crates & Hay Bales around Village & Watchtower
  const crateMat = new THREE.MeshStandardMaterial({ map: textures.woodColor, roughness: 0.82 });
  const hayMat = new THREE.MeshStandardMaterial({ color: 0xd9b664, roughness: 0.95 });
  for (const [cx, cz, isHay] of [
    [-20.2, 9.4, false],
    [-20.9, 9.9, false],
    [-25.2, 13.8, true],
    [-26.3, 14.3, true],
    [-33.0, 20.5, true],
    [10.2, 14.4, false],
  ] as const) {
    const gy = groundHeightAt(cx, cz);
    if (isHay) {
      const hay = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.58, 0.9, 12), hayMat);
      hay.rotation.z = Math.PI / 2;
      hay.position.set(cx, gy + 0.56, cz);
      hay.castShadow = true;
      objectsGroup.add(hay);
    } else {
      const crate = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.95, 0.95), crateMat);
      crate.position.set(cx, gy + 0.48, cz);
      crate.rotation.y = 0.35;
      crate.castShadow = true;
      objectsGroup.add(crate);
    }
  }

  // 8. Animated GTA 5 / PUBG Aerial Patrol Helicopter Circling the City Skyline & Airport!
  const chopper = buildPatrolHelicopter();
  chopper.group.position.set(16, 22, -16);
  group.add(chopper.group);
  const heliPos = { x: 16, z: -16 };

  // 9. GTA 5 / Free Fire Stunt Jump Ramps (Highway East Shoulder + Airport Runway)
  const rampMat = new THREE.MeshStandardMaterial({
    map: textures.rampStripeTex,
    roughness: 0.45,
    metalness: 0.35,
  });
  const ramps: StuntRampDef[] = [
    { x: 12.8, z: 18.5, width: 3.1, length: 5.2, height: 1.45 },
    { x: 28.5, z: 31.0, width: 3.4, length: 5.6, height: 1.6 },
  ];
  for (const r of ramps) {
    const rGroup = new THREE.Group();
    const gy = groundHeightAt(r.x, r.z);
    rGroup.position.set(r.x, gy, r.z);
    const slopeLen = Math.hypot(r.length, r.height);
    const deck = new THREE.Mesh(new THREE.BoxGeometry(r.width, 0.14, slopeLen), rampMat);
    deck.position.set(0, r.height * 0.5, 0);
    deck.rotation.x = Math.atan2(r.height, r.length);
    deck.castShadow = true;
    deck.receiveShadow = true;
    const support = new THREE.Mesh(new THREE.BoxGeometry(r.width * 0.92, r.height, 0.25), darkIron);
    support.position.set(0, r.height * 0.5, -r.length * 0.44);
    support.castShadow = true;
    const beaconL = new THREE.Mesh(
      new THREE.SphereGeometry(0.12, 8, 6),
      new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xf59e0b, emissiveIntensity: 1.8 }),
    );
    beaconL.position.set(-r.width * 0.45, r.height + 0.12, -r.length * 0.46);
    const beaconR = beaconL.clone();
    beaconR.position.x = r.width * 0.45;
    rGroup.add(deck, support, beaconL, beaconR);
    objectsGroup.add(rGroup);
  }

  // 10. PUBG / Free Fire Red-Flare Airdrop Supply Crate & Parachute Canopy
  const airdropPos = { x: 11.4, z: 4.8 };
  const dropGroup = new THREE.Group();
  const dropGy = groundHeightAt(airdropPos.x, airdropPos.z);
  dropGroup.position.set(airdropPos.x, dropGy, airdropPos.z);
  const crateBody = new THREE.Mesh(
    new THREE.BoxGeometry(1.18, 1.05, 1.18),
    new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.55, metalness: 0.25 }),
  );
  crateBody.position.y = 0.525;
  crateBody.castShadow = true;
  const crateLid = new THREE.Mesh(
    new THREE.BoxGeometry(1.24, 0.24, 1.24),
    new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.45 }),
  );
  crateLid.position.y = 1.06;
  const flareGlow = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.12, 0.3, 8),
    new THREE.MeshStandardMaterial({ color: 0xff3b30, emissive: 0xff2222, emissiveIntensity: 2.2 }),
  );
  flareGlow.position.set(0.75, 0.15, 0.35);
  const chuteDome = new THREE.Mesh(
    new THREE.SphereGeometry(1.65, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.5),
    new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.7, side: THREE.DoubleSide }),
  );
  chuteDome.position.set(-1.35, 0.15, -0.5);
  chuteDome.rotation.z = 0.65;
  dropGroup.add(crateBody, crateLid, flareGlow, chuteDome);
  objectsGroup.add(dropGroup);

  // 11. Collectible Energy / Nitro Boost Orbs along Highways, Airport & Landmarks
  const orbMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0ea5e9,
    emissiveIntensity: 1.65,
    roughness: 0.15,
    metalness: 0.4,
  });
  const orbCoords: Array<[number, number]> = [
    [7.0, 2.0],
    [7.0, -14.0],
    [7.0, -29.0],
    [-4.0, -20.5],
    [18.0, -20.5],
    [10.8, 17.5],
    [23.5, 29.5],
    [-16.0, 2.0],
  ];
  const orbs: BoostOrbItem[] = orbCoords.map(([ox, oz]) => {
    const baseY = groundHeightAt(ox, oz) + 0.95;
    const mesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), orbMat);
    mesh.position.set(ox, baseY, oz);
    objectsGroup.add(mesh);
    return { mesh, x: ox, z: oz, baseY, cooldown: 0 };
  });

  worldGroup.add(group);

  const update = (elapsed: number, dt: number, isNightOrDusk: boolean) => {
    const bbIntensity = isNightOrDusk ? 1.45 : 0.32;
    for (const mat of billboardMats) {
      mat.emissiveIntensity = bbIntensity;
    }

    // Smooth aerial patrol circle over Downtown, Lagoon & Airport
    const orbit = elapsed * 0.19;
    const hx = 10 + Math.cos(orbit) * 28;
    const hz = -4 + Math.sin(orbit) * 26;
    const hy = 21.5 + Math.sin(elapsed * 0.7) * 1.3;
    const dx = -Math.sin(orbit) * 28;
    const dz = Math.cos(orbit) * 26;
    heliPos.x = hx;
    heliPos.z = hz;
    chopper.group.position.set(hx, hy, hz);
    chopper.group.rotation.y = Math.atan2(dx, dz);
    chopper.group.rotation.x = 0.11;
    chopper.group.rotation.z = -0.14;
    chopper.mainRotor.rotation.y += dt * 26;
    chopper.tailRotor.rotation.x += dt * 32;
    chopper.beaconMat.emissiveIntensity = Math.sin(elapsed * 7.5) > 0.3 ? 2.4 : 0.1;
    chopper.searchlight.visible = isNightOrDusk;
    if (isNightOrDusk) {
      chopper.searchlight.rotation.z = Math.sin(elapsed * 1.3) * 0.18;
    }

    // Spin & respawn collectible Boost Orbs
    for (const orb of orbs) {
      if (orb.cooldown > 0) {
        orb.cooldown = Math.max(0, orb.cooldown - dt);
        orb.mesh.visible = orb.cooldown === 0;
      } else {
        orb.mesh.visible = true;
        orb.mesh.rotation.y += dt * 2.4;
        orb.mesh.position.y = orb.baseY + Math.sin(elapsed * 2.6 + orb.x) * 0.18;
      }
    }
  };

  return {
    group,
    objectsGroup,
    chopperGroup: chopper.group,
    billboardMats,
    heliPos,
    airdropPos,
    ramps,
    orbs,
    update,
  };
}
