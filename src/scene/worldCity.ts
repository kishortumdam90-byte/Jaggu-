import * as THREE from 'three';
import type { ProceduralTextures } from './textures';
import { buildParkJetliner, buildRoadVehicle } from './worldVehicles';

export interface CityHandles {
  waterfallFoam: THREE.Mesh;
  birds: Array<{ group: THREE.Group; leftWing: THREE.Mesh; rightWing: THREE.Mesh; radius: number; speed: number; phase: number; center: THREE.Vector3 }>;
}

export function buildMegaCityAndNature(
  worldGroup: THREE.Group,
  scene: THREE.Scene,
  textures: ProceduralTextures,
  waterMat: THREE.MeshPhysicalMaterial,
  createWarmWindowMat: () => THREE.MeshStandardMaterial,
  lanternLights: THREE.PointLight[],
  groundHeightAt: (x: number, z: number) => number,
): CityHandles {
  const glassFacadeMat = new THREE.MeshPhysicalMaterial({
    map: textures.skyscraperGlass,
    emissiveMap: textures.skyscraperGlass,
    emissive: 0xffe4a0,
    emissiveIntensity: 0.22,
    roughness: 0.18,
    metalness: 0.45,
    clearcoat: 0.8,
  });
  const woodMat = new THREE.MeshStandardMaterial({ map: textures.woodColor, roughness: 0.78 });
  const brickMat = new THREE.MeshStandardMaterial({ map: textures.brickWall, roughness: 0.82 });
  const concreteMat = new THREE.MeshStandardMaterial({ color: 0xe6e0d8, roughness: 0.75 });
  const darkMetalMat = new THREE.MeshStandardMaterial({ color: 0x353940, roughness: 0.4, metalness: 0.65 });

  const addZoneHitbox = (parent: THREE.Object3D, zoneId: string, w: number, h: number, d: number, x = 0, y = 1.5, z = 0) => {
    const box = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ visible: false }));
    box.position.set(x, y, z);
    box.layers.set(1);
    box.userData = { pickType: 'zone', zoneId };
    parent.add(box);
  };

  // --- 1. DOWNTOWN SKYSCRAPERS & LUXURY HOTEL ---
  const cityGroup = new THREE.Group();
  const towers: Array<[number, number, number, number, number, number]> = [
    // [x, z, w, h, d, roofAccentHex]
    [16.0, -29.0, 5.2, 18.5, 5.2, 0x3b82f6],
    [23.5, -26.0, 4.6, 23.0, 4.6, 0xf59e0b], // Grand Luxury Hotel Tower
    [22.5, -34.5, 5.8, 15.0, 4.8, 0x10b981],
    [10.0, -33.5, 4.4, 16.8, 4.4, 0xec4899],
    [30.0, -24.5, 4.2, 13.5, 4.2, 0x6366f1],
  ];
  for (const [tx, tz, w, h, d, accentHex] of towers) {
    const gy = groundHeightAt(tx, tz);
    const tower = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), glassFacadeMat);
    tower.position.set(tx, gy + h * 0.5, tz);
    tower.castShadow = true;
    tower.receiveShadow = true;
    const crown = new THREE.Mesh(
      new THREE.BoxGeometry(w + 0.25, 0.55, d + 0.25),
      new THREE.MeshStandardMaterial({ color: accentHex, emissive: accentHex, emissiveIntensity: 0.35 }),
    );
    crown.position.set(tx, gy + h + 0.25, tz);
    const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.14, 3.2, 8), darkMetalMat);
    spire.position.set(tx, gy + h + 2.0, tz);
    cityGroup.add(tower, crown, spire);
  }
  const cityLight = new THREE.PointLight(0xffcf87, 1.5, 22, 1.6);
  cityLight.position.set(19, 6, -26);
  cityGroup.add(cityLight);
  lanternLights.push(cityLight);
  addZoneHitbox(cityGroup, 'city_skyline', 14, 12, 12, 19, 4, -27);
  worldGroup.add(cityGroup);

  // --- 2. CITY HOSPITAL (North-West Boulevard) ---
  const hospGroup = new THREE.Group();
  const hx = -5.5;
  const hz = -32.0;
  hospGroup.position.set(hx, groundHeightAt(hx, hz), hz);
  const hospMain = new THREE.Mesh(
    new THREE.BoxGeometry(8.5, 5.2, 4.8),
    new THREE.MeshStandardMaterial({ color: 0xfafcff, roughness: 0.45 }),
  );
  hospMain.position.y = 2.6;
  hospMain.castShadow = true;
  hospMain.receiveShadow = true;
  const hospWin = new THREE.Mesh(new THREE.BoxGeometry(7.2, 3.4, 4.86), glassFacadeMat);
  hospWin.position.y = 2.8;
  const crossMat = new THREE.MeshStandardMaterial({ color: 0xe63946, emissive: 0xe63946, emissiveIntensity: 0.45 });
  const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.45, 1.4, 0.15), crossMat);
  crossV.position.set(0, 4.2, 2.48);
  const crossH = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.45, 0.15), crossMat);
  crossH.position.set(0, 4.2, 2.48);
  const heliPad = new THREE.Mesh(
    new THREE.CylinderGeometry(1.6, 1.6, 0.1, 18),
    new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.7 }),
  );
  heliPad.position.set(0, 5.25, 0);
  hospGroup.add(hospMain, hospWin, crossV, crossH, heliPad);
  addZoneHitbox(hospGroup, 'hospital', 9, 5, 6, 0, 2.5, 0);
  worldGroup.add(hospGroup);

  // --- 3. UNIVERSITY & SCHOOL CAMPUS (North-East) ---
  const uniGroup = new THREE.Group();
  const ux = 31.0;
  const uz = -34.0;
  uniGroup.position.set(ux, groundHeightAt(ux, uz), uz);
  const uniHall = new THREE.Mesh(new THREE.BoxGeometry(9.2, 4.2, 4.6), brickMat);
  uniHall.position.y = 2.1;
  uniHall.castShadow = true;
  const uniRoof = new THREE.Mesh(
    new THREE.ConeGeometry(6.8, 2.2, 4),
    new THREE.MeshStandardMaterial({ map: textures.roofTileColor, roughness: 0.7 }),
  );
  uniRoof.position.y = 5.25;
  uniRoof.rotation.y = Math.PI / 4;
  uniRoof.scale.set(1.3, 1, 0.7);
  const clockTower = new THREE.Mesh(new THREE.BoxGeometry(1.8, 7.6, 1.8), brickMat);
  clockTower.position.set(0, 3.8, 1.2);
  const clockFace = new THREE.Mesh(
    new THREE.CylinderGeometry(0.55, 0.55, 0.1, 16),
    createWarmWindowMat(),
  );
  clockFace.rotation.x = Math.PI / 2;
  clockFace.position.set(0, 6.4, 2.12);
  uniGroup.add(uniHall, uniRoof, clockTower, clockFace);
  addZoneHitbox(uniGroup, 'university', 9.5, 5.5, 6, 0, 2.5, 0);
  worldGroup.add(uniGroup);

  // --- 4. PETROL STATION & BUS STOP (Along Highway) ---
  const petrolGroup = new THREE.Group();
  petrolGroup.position.set(11.6, groundHeightAt(11.6, -0.5), -0.5);
  const canopy = new THREE.Mesh(
    new THREE.BoxGeometry(3.8, 0.28, 4.6),
    new THREE.MeshStandardMaterial({ color: 0xf4a261, roughness: 0.4 }),
  );
  canopy.position.y = 2.85;
  canopy.castShadow = true;
  for (const pz of [-1.6, 1.6]) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 2.85, 8), concreteMat);
    col.position.set(0.6, 1.42, pz);
    const pump = new THREE.Mesh(
      new THREE.BoxGeometry(0.55, 1.15, 0.45),
      new THREE.MeshStandardMaterial({ color: 0x3b82f6, roughness: 0.45 }),
    );
    pump.position.set(-0.3, 0.58, pz);
    petrolGroup.add(col, pump);
  }
  petrolGroup.add(canopy);
  addZoneHitbox(petrolGroup, 'petrol_station', 4.2, 3.2, 5, 0, 1.5, 0);
  worldGroup.add(petrolGroup);

  // --- 5. RAILWAY STATION, BRIDGE & TUNNEL ---
  const railZ = 28.0;
  // Gravel rail bed spanning X: -55 to +55
  const railBed = new THREE.Mesh(
    new THREE.BoxGeometry(110, 0.24, 3.4),
    new THREE.MeshStandardMaterial({ color: 0x6b635b, roughness: 0.95 }),
  );
  railBed.position.set(0, 0.12, railZ);
  railBed.receiveShadow = true;
  worldGroup.add(railBed);

  for (const rz of [railZ - 0.65, railZ + 0.65]) {
    const steelRail = new THREE.Mesh(new THREE.BoxGeometry(110, 0.1, 0.12), darkMetalMat);
    steelRail.position.set(0, 0.28, rz);
    worldGroup.add(steelRail);
  }

  // Station Platform & Canopy at (-12, 24.5)
  const stationGroup = new THREE.Group();
  stationGroup.position.set(-12, 0.18, 24.5);
  const platform = new THREE.Mesh(
    new THREE.BoxGeometry(11.5, 0.45, 3.2),
    new THREE.MeshStandardMaterial({ map: textures.stonePlazaColor, roughness: 0.8 }),
  );
  platform.position.y = 0.22;
  platform.receiveShadow = true;
  const stCanopy = new THREE.Mesh(
    new THREE.BoxGeometry(11.0, 0.18, 2.8),
    new THREE.MeshStandardMaterial({ color: 0x2b5876, roughness: 0.5 }),
  );
  stCanopy.position.y = 2.95;
  stCanopy.castShadow = true;
  for (const sx of [-4.2, 0, 4.2]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 2.7, 8), darkMetalMat);
    post.position.set(sx, 1.55, 0);
    stationGroup.add(post);
  }
  const stLight = new THREE.PointLight(0xffd280, 1.3, 14, 1.7);
  stLight.position.set(0, 2.6, 0.5);
  stationGroup.add(platform, stCanopy, stLight);
  lanternLights.push(stLight);
  addZoneHitbox(stationGroup, 'railway_station', 12, 3.5, 4.5, 0, 1.6, 0.5);
  worldGroup.add(stationGroup);

  // Railway Tunnel Arch on West Side (-38, railZ)
  const tunnelArch = new THREE.Mesh(
    new THREE.CylinderGeometry(2.8, 2.8, 5.5, 16, 1, false, 0, Math.PI),
    new THREE.MeshStandardMaterial({ color: 0x5d646b, roughness: 0.9, side: THREE.DoubleSide }),
  );
  tunnelArch.rotation.z = Math.PI / 2;
  tunnelArch.rotation.y = Math.PI / 2;
  tunnelArch.position.set(-38, 0.15, railZ);
  worldGroup.add(tunnelArch);

  // --- 6. REGIONAL AIRPORT & JETLINER (South-East) ---
  const airportGroup = new THREE.Group();
  airportGroup.position.set(36.0, 0.08, 34.0);
  const runway = new THREE.Mesh(
    new THREE.BoxGeometry(24.0, 0.08, 6.2),
    new THREE.MeshStandardMaterial({ map: textures.asphaltColor, roughness: 0.85 }),
  );
  runway.receiveShadow = true;
  const controlTower = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.35, 8.2, 12), concreteMat);
  controlTower.position.set(-8.0, 4.1, -5.8);
  controlTower.castShadow = true;
  const towerCab = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.35, 1.4, 12), glassFacadeMat);
  towerCab.position.set(-8.0, 8.6, -5.8);
  const jet = buildParkJetliner();
  jet.position.set(3.5, 0.04, 0.2);
  jet.rotation.y = -Math.PI / 2;
  airportGroup.add(runway, controlTower, towerCab, jet);
  addZoneHitbox(airportGroup, 'airport', 20, 6, 10, 0, 2.5, -1);
  worldGroup.add(airportGroup);

  // --- 7. GREEN VILLAGE & MARKET (South-West) ---
  const villageGroup = new THREE.Group();
  villageGroup.position.set(-29.0, 0, 17.5);
  const villageStalls: Array<[number, number, number]> = [
    [-3.5, -2.5, 0xfff3e2],
    [3.5, -2.2, 0xffe4d6],
    [0.2, 4.5, 0xf3f9e3],
  ];
  for (const [vx, vz, col] of villageStalls) {
    const gy = groundHeightAt(-29 + vx, 17.5 + vz);
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(3.4, 2.4, 2.8),
      new THREE.MeshStandardMaterial({ color: col, roughness: 0.85 }),
    );
    body.position.set(vx, gy + 1.2, vz);
    body.castShadow = true;
    const roof = new THREE.Mesh(
      new THREE.ConeGeometry(2.7, 1.7, 4),
      new THREE.MeshStandardMaterial({ map: textures.roofTileColor, roughness: 0.72 }),
    );
    roof.position.set(vx, gy + 3.25, vz);
    roof.rotation.y = Math.PI / 4;
    roof.castShadow = true;
    const win = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.8, 0.12), createWarmWindowMat());
    win.position.set(vx, gy + 1.3, vz + 1.42);
    const door = new THREE.Mesh(new THREE.BoxGeometry(0.7, 1.35, 0.1), woodMat);
    door.position.set(vx + 0.9, gy + 0.68, vz + 1.4);
    villageGroup.add(body, roof, win, door);
  }
  // Detailed Village Market Awning Stall with support poles & fresh produce crates
  const stall = new THREE.Mesh(
    new THREE.BoxGeometry(2.8, 0.16, 1.5),
    new THREE.MeshStandardMaterial({ map: textures.awningStripe, roughness: 0.55 }),
  );
  stall.position.set(0, 2.15, 0);
  stall.rotation.x = 0.18;
  const stallTable = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.1, 1.0), woodMat);
  stallTable.position.set(0, 0.78, 0);
  for (const [lx, lz] of [
    [-1.12, -0.4],
    [1.12, -0.4],
    [-1.12, 0.4],
    [1.12, 0.4],
  ]) {
    const tLeg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.78, 0.08), woodMat);
    tLeg.position.set(lx, 0.39, lz);
    villageGroup.add(tLeg);
  }
  for (const px of [-1.25, 1.25]) {
    const sPost = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 2.15, 8), woodMat);
    sPost.position.set(px, 1.08, -0.55);
    villageGroup.add(sPost);
  }
  for (const [bx, col] of [
    [-0.75, 0xff6b35],
    [0, 0x4ead46],
    [0.75, 0xf7b731],
  ]) {
    const basket = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.16, 0.44), woodMat);
    basket.position.set(bx, 0.9, 0);
    const fruit = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.18, 0),
      new THREE.MeshStandardMaterial({ color: col, roughness: 0.65 }),
    );
    fruit.position.set(bx, 1.03, 0);
    villageGroup.add(basket, fruit);
  }
  villageGroup.add(stall, stallTable);

  // Detailed Village Farm Tractor + Wooden Harvest Trolley parked beside the Green Village Farm!
  const farmTractor = buildRoadVehicle('tractor', 0xdc2626);
  const trY = groundHeightAt(-29 + 5.6, 17.5 + 3.2);
  farmTractor.group.position.set(5.6, trY, 3.2);
  farmTractor.group.rotation.y = -0.35;
  villageGroup.add(farmTractor.group);

  const trolley = new THREE.Group();
  trolley.position.set(5.6 - Math.sin(-0.35) * 2.9, trY, 3.2 - Math.cos(-0.35) * 2.9);
  trolley.rotation.y = -0.35;
  const trBed = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.14, 2.1), woodMat);
  trBed.position.y = 0.56;
  const trSideMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.58 });
  for (const sx of [-0.68, 0.68]) {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.48, 2.1), trSideMat);
    wall.position.set(sx, 0.85, 0);
    trolley.add(wall);
  }
  const trFrontWall = new THREE.Mesh(new THREE.BoxGeometry(1.44, 0.48, 0.08), trSideMat);
  trFrontWall.position.set(0, 0.85, 1.02);
  const trBackWall = trFrontWall.clone();
  trBackWall.position.z = -1.02;
  const hayMat = new THREE.MeshStandardMaterial({ color: 0xe9c46a, roughness: 0.92 });
  for (const [hx, hz] of [
    [-0.28, -0.35],
    [0.28, -0.3],
    [0, 0.35],
  ]) {
    const bale = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.38, 0.65), hayMat);
    bale.position.set(hx, 0.82, hz);
    bale.castShadow = true;
    trolley.add(bale);
  }
  const twGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.18, 12);
  twGeo.rotateZ(Math.PI / 2);
  for (const tx of [-0.76, 0.76]) {
    const tw = new THREE.Mesh(twGeo, darkMetalMat);
    tw.position.set(tx, 0.32, -0.1);
    tw.castShadow = true;
    trolley.add(tw);
  }
  trolley.add(trBed, trFrontWall, trBackWall);
  villageGroup.add(trolley);

  addZoneHitbox(villageGroup, 'village', 12, 4, 11, 1, 2, 0);
  worldGroup.add(villageGroup);

  // --- 8. MOUNTAIN WATERFALL, RIVER, STONE BRIDGE & TROPICAL ISLAND ---
  const wfGroup = new THREE.Group();
  wfGroup.position.set(35.0, 0, -11.5);
  const cliff = new THREE.Mesh(
    new THREE.ConeGeometry(7.5, 13.5, 7),
    new THREE.MeshStandardMaterial({ color: 0x6b7480, roughness: 0.92, flatShading: true }),
  );
  cliff.position.set(3.2, 6.2, 0);
  cliff.castShadow = true;
  const waterfallFoam = new THREE.Mesh(
    new THREE.PlaneGeometry(2.4, 9.8, 4, 12),
    new THREE.MeshPhysicalMaterial({
      color: 0xbef0ff,
      emissive: 0x89d6f5,
      emissiveIntensity: 0.25,
      roughness: 0.15,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
    }),
  );
  waterfallFoam.position.set(-0.6, 4.6, 0.2);
  waterfallFoam.rotation.y = -Math.PI / 2;
  waterfallFoam.rotation.z = 0.12;
  const plungePool = new THREE.Mesh(new THREE.CircleGeometry(4.8, 24), waterMat);
  plungePool.rotation.x = -Math.PI / 2;
  plungePool.position.set(-4.5, -0.05, 0.2);
  // Stone Bridge over river stream
  const bridgeDeck = new THREE.Mesh(
    new THREE.BoxGeometry(2.6, 0.28, 5.4),
    new THREE.MeshStandardMaterial({ map: textures.stonePlazaColor, roughness: 0.8 }),
  );
  bridgeDeck.position.set(-8.2, 0.72, 2.8);
  bridgeDeck.castShadow = true;
  wfGroup.add(cliff, waterfallFoam, plungePool, bridgeDeck);
  addZoneHitbox(wfGroup, 'waterfall', 10, 8, 9, -2, 3, 0);
  worldGroup.add(wfGroup);

  // Tropical Island inside Lagoon
  const island = new THREE.Mesh(
    new THREE.CylinderGeometry(2.8, 3.8, 0.85, 18),
    new THREE.MeshStandardMaterial({ map: textures.sandColor, roughness: 0.9 }),
  );
  island.position.set(24.5, -0.1, -4.5);
  island.receiveShadow = true;
  worldGroup.add(island);
  // Palm Tree on Island
  const palmTrunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.22, 3.6, 8),
    new THREE.MeshStandardMaterial({ color: 0x7c5838, roughness: 0.9 }),
  );
  palmTrunk.position.set(24.5, 1.9, -4.5);
  palmTrunk.rotation.z = 0.12;
  worldGroup.add(palmTrunk);
  const frondMat = new THREE.MeshStandardMaterial({ color: 0x4e8c42, roughness: 0.75, side: THREE.DoubleSide });
  for (let f = 0; f < 6; f++) {
    const a = (f / 6) * Math.PI * 2;
    const frond = new THREE.Mesh(new THREE.ConeGeometry(0.45, 1.9, 5), frondMat);
    frond.position.set(24.3 + Math.cos(a) * 0.7, 3.65, -4.5 + Math.sin(a) * 0.7);
    frond.rotation.z = -Math.PI * 0.42;
    frond.rotation.y = -a;
    worldGroup.add(frond);
  }

  // --- 9. WILDLIFE FLYING BIRDS ---
  const birds: CityHandles['birds'] = [];
  const birdMat = new THREE.MeshBasicMaterial({ color: 0x3b332e, side: THREE.DoubleSide });
  const wingGeo = new THREE.PlaneGeometry(0.32, 0.12);
  for (let i = 0; i < 10; i++) {
    const bg = new THREE.Group();
    const lw = new THREE.Mesh(wingGeo, birdMat);
    lw.position.x = -0.15;
    const rw = new THREE.Mesh(wingGeo, birdMat);
    rw.position.x = 0.15;
    bg.add(lw, rw);
    const center = new THREE.Vector3((i % 3 - 1) * 14, 13 + (i % 4) * 2.5, (i % 2 === 0 ? -10 : 12));
    bg.position.copy(center);
    scene.add(bg);
    birds.push({
      group: bg,
      leftWing: lw,
      rightWing: rw,
      radius: 8 + (i % 4) * 3.5,
      speed: 0.35 + (i % 3) * 0.12,
      phase: i * 0.85,
      center,
    });
  }

  return { waterfallFoam, birds };
}
