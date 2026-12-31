import * as THREE from 'three';
import type { HomeCustomConfig } from '../types/world';
import type { ProceduralTextures } from './textures';

export interface LuxuryHouseHandles {
  group: THREE.Group;
  poolWaterMesh: THREE.Mesh;
  hdExtrasGroup: THREE.Group;
  applyCustomization: (config: HomeCustomConfig) => void;
}

export function buildLuxuryHouse(
  textures: ProceduralTextures,
  waterMat: THREE.MeshPhysicalMaterial,
  createWarmWindowMat: () => THREE.MeshStandardMaterial,
  lanternLights: THREE.PointLight[],
  groundY: number,
): LuxuryHouseHandles {
  const house = new THREE.Group();
  house.name = 'motka_motki_luxury_villa';
  house.position.set(-18.0, groundY, -14.0);

  const hdExtrasGroup = new THREE.Group();
  hdExtrasGroup.name = 'pack_2_villa_luxury_extras';
  house.add(hdExtrasGroup);

  const plasterMat = new THREE.MeshStandardMaterial({ color: 0xfbf6ef, roughness: 0.72 });
  const accentDarkMat = new THREE.MeshStandardMaterial({ color: 0x3b3532, roughness: 0.55 });
  const woodMat = new THREE.MeshStandardMaterial({ map: textures.woodColor, roughness: 0.72 });
  const marbleMat = new THREE.MeshStandardMaterial({ map: textures.marbleFloor, roughness: 0.28, metalness: 0.05 });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xcbe9fa,
    transparent: true,
    opacity: 0.32,
    roughness: 0.08,
    metalness: 0.15,
    depthWrite: false,
  });

  // Base Marble Foundation Platform (10.8m wide x 7.8m deep)
  const baseSlab = new THREE.Mesh(new THREE.BoxGeometry(11.6, 0.28, 8.6), marbleMat);
  baseSlab.position.set(0, 0.14, 0);
  baseSlab.receiveShadow = true;
  house.add(baseSlab);

  // Ground Floor Back & Side Architectural Walls (front +Z is open glass cutaway for interior visibility)
  const backWall1 = new THREE.Mesh(new THREE.BoxGeometry(11.2, 3.2, 0.24), plasterMat);
  backWall1.position.set(0, 1.88, -3.9);
  backWall1.castShadow = true;
  backWall1.receiveShadow = true;

  const leftWall1 = new THREE.Mesh(new THREE.BoxGeometry(0.24, 3.2, 7.8), plasterMat);
  leftWall1.position.set(-5.5, 1.88, 0);
  leftWall1.castShadow = true;

  const rightWall1 = new THREE.Mesh(new THREE.BoxGeometry(0.24, 3.2, 7.8), plasterMat);
  rightWall1.position.set(5.5, 1.88, 0);
  rightWall1.castShadow = true;

  // Interior Room Partition Walls (Ground Floor)
  const divWall1 = new THREE.Mesh(new THREE.BoxGeometry(0.16, 3.1, 4.6), plasterMat);
  divWall1.position.set(0.6, 1.82, -1.5);

  const divBath = new THREE.Mesh(new THREE.BoxGeometry(3.2, 3.1, 0.16), plasterMat);
  divBath.position.set(-3.8, 1.82, -1.3);
  house.add(backWall1, leftWall1, rightWall1, divWall1, divBath);

  // Front Glass Pillars & Frame
  for (const px of [-5.4, -1.8, 1.8, 5.4]) {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.26, 3.3, 0.26), accentDarkMat);
    col.position.set(px, 1.88, 3.85);
    col.castShadow = true;
    house.add(col);
  }
  const frontGlassL = new THREE.Mesh(new THREE.PlaneGeometry(3.3, 3.0), glassMat);
  frontGlassL.position.set(-3.6, 1.85, 3.85);
  const frontGlassR = new THREE.Mesh(new THREE.PlaneGeometry(3.3, 3.0), glassMat);
  frontGlassR.position.set(3.6, 1.85, 3.85);
  house.add(frontGlassL, frontGlassR);

  // --- GROUND FLOOR: LIVING ROOM (Left-Front) ---
  const rugMat = new THREE.MeshStandardMaterial({
    color: 0xe9d3bd,
    bumpMap: textures.clothBump,
    bumpScale: 0.015,
    roughness: 0.92,
  });
  const rug = new THREE.Mesh(
    new THREE.BoxGeometry(3.4, 0.04, 2.5),
    rugMat,
  );
  rug.position.set(-2.6, 0.30, 1.4);
  rug.receiveShadow = true;

  const sofaMat = new THREE.MeshStandardMaterial({
    color: 0xd9806c,
    bumpMap: textures.clothBump,
    bumpScale: 0.014,
    roughness: 0.85,
  });
  // Front Entrance Welcome Mat
  const welcomeMat = new THREE.Mesh(
    new THREE.BoxGeometry(1.5, 0.03, 0.72),
    new THREE.MeshStandardMaterial({ color: 0x9a4c32, roughness: 0.94 }),
  );
  welcomeMat.position.set(0, 0.29, 4.18);
  house.add(welcomeMat);

  // Living Room Sofa with Base, Cushions, Backrest, Armrests & Throw Pillows
  const sofaBase = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.28, 0.95), sofaMat);
  sofaBase.position.set(-2.6, 0.44, 0.55);
  sofaBase.castShadow = true;
  const sofaBack = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.56, 0.22), sofaMat);
  sofaBack.position.set(-2.6, 0.84, 0.16);
  sofaBack.castShadow = true;
  const sofaChaise = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.28, 1.65), sofaMat);
  sofaChaise.position.set(-3.45, 0.44, 0.95);
  sofaChaise.castShadow = true;
  const cushionMat = new THREE.MeshStandardMaterial({ color: 0xe69a87, roughness: 0.88 });
  for (const cx of [-3.35, -2.55, -1.78]) {
    const seatCush = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.12, 0.76), cushionMat);
    seatCush.position.set(cx, 0.62, 0.6);
    house.add(seatCush);
  }
  const chaiseCush = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.12, 1.48), cushionMat);
  chaiseCush.position.set(-3.45, 0.62, 0.98);
  const armLeft = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.44, 1.05), sofaMat);
  armLeft.position.set(-3.92, 0.6, 0.58);
  const armRight = armLeft.clone();
  armRight.position.set(-1.32, 0.6, 0.55);
  for (const [px, pz, pCol] of [
    [-3.42, 0.35, 0xfbbf24],
    [-2.58, 0.34, 0xf472b6],
    [-1.78, 0.35, 0x60a5fa],
  ] as const) {
    const throwPillow = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.3, 0.14),
      new THREE.MeshStandardMaterial({ color: pCol, roughness: 0.85 }),
    );
    throwPillow.position.set(px, 0.78, pz);
    throwPillow.rotation.x = -0.22;
    house.add(throwPillow);
  }
  house.add(chaiseCush, armLeft, armRight);

  // 4-Legged Coffee Table with Serving Tray, Teapot, Cups & Magazine
  const coffeeTbl = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.07, 0.82), woodMat);
  coffeeTbl.position.set(-2.35, 0.65, 1.65);
  coffeeTbl.castShadow = true;
  for (const [lx, lz] of [
    [-2.94, 1.32],
    [-1.76, 1.32],
    [-2.94, 1.98],
    [-1.76, 1.98],
  ]) {
    const cLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.025, 0.34, 8), accentDarkMat);
    cLeg.position.set(lx, 0.46, lz);
    house.add(cLeg);
  }
  const ceramicMat = new THREE.MeshStandardMaterial({ color: 0xfefefe, roughness: 0.22 });
  const coffeeTray = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.025, 0.34), accentDarkMat);
  coffeeTray.position.set(-2.5, 0.695, 1.65);
  const coffeePot = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.14, 10), new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.28 }));
  coffeePot.position.set(-2.6, 0.77, 1.65);
  const mug1 = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.035, 0.08, 10), ceramicMat);
  mug1.position.set(-2.4, 0.74, 1.56);
  const mug2 = mug1.clone();
  mug2.position.set(-2.4, 0.74, 1.74);
  const magazine = new THREE.Mesh(
    new THREE.BoxGeometry(0.28, 0.02, 0.36),
    new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.45 }),
  );
  magazine.position.set(-1.95, 0.695, 1.66);
  magazine.rotation.y = 0.25;
  house.add(coffeeTray, coffeePot, mug1, mug2, magazine);

  // Large Flat-Screen TV on Living Room Stand
  const tvStand = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.46, 0.52), woodMat);
  tvStand.position.set(-2.6, 0.51, 3.2);
  const tvScreen = new THREE.Mesh(
    new THREE.BoxGeometry(1.75, 1.0, 0.08),
    new THREE.MeshStandardMaterial({
      map: textures.tvScreen,
      emissiveMap: textures.tvScreen,
      emissive: 0xffffff,
      emissiveIntensity: 0.45,
      roughness: 0.15,
    }),
  );
  tvScreen.position.set(-2.6, 1.28, 3.22);
  tvScreen.layers.enable(1);
  tvScreen.userData = { pickType: 'smart_tv', zoneId: 'tv_nook' };
  house.add(rug, sofaBase, sofaBack, sofaChaise, coffeeTbl, tvStand, tvScreen);

  // --- GROUND FLOOR: BATHROOM (Back-Left behind partition) ---
  const tub = new THREE.Mesh(
    new THREE.BoxGeometry(1.65, 0.52, 0.88),
    new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.15, clearcoat: 0.8 }),
  );
  tub.position.set(-4.35, 0.54, -2.95);
  const sinkCabinet = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.78, 0.52), woodMat);
  sinkCabinet.position.set(-2.45, 0.67, -3.45);
  const bathMirror = new THREE.Mesh(
    new THREE.BoxGeometry(0.85, 0.95, 0.05),
    new THREE.MeshStandardMaterial({ color: 0xd6eefc, metalness: 0.85, roughness: 0.08 }),
  );
  bathMirror.position.set(-2.45, 1.65, -3.65);
  house.add(tub, sinkCabinet, bathMirror);

  // --- GROUND FLOOR: MODERN KITCHEN & DINING (Right) ---
  const counterMat = new THREE.MeshStandardMaterial({ color: 0xf4efe8, roughness: 0.45 });
  const kitchenCounter = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.88, 0.85), counterMat);
  kitchenCounter.position.set(3.2, 0.72, -3.35);
  kitchenCounter.castShadow = true;
  const stoveTop = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.05, 0.65), accentDarkMat);
  stoveTop.position.set(2.55, 1.18, -3.35);
  const saucepan = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.12, 0.12, 12),
    new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.7, roughness: 0.22 }),
  );
  saucepan.position.set(2.4, 1.26, -3.32);
  const sinkBasin = new THREE.Mesh(
    new THREE.BoxGeometry(0.68, 0.06, 0.5),
    new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.75, roughness: 0.2 }),
  );
  sinkBasin.position.set(4.15, 1.17, -3.32);
  const faucetPipe = new THREE.Mesh(
    new THREE.CylinderGeometry(0.025, 0.025, 0.26, 8),
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.85, roughness: 0.15 }),
  );
  faucetPipe.position.set(4.15, 1.32, -3.55);
  const upperCab = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.68, 0.42), woodMat);
  upperCab.position.set(3.0, 2.58, -3.55);
  const microwave = new THREE.Mesh(
    new THREE.BoxGeometry(0.62, 0.36, 0.42),
    new THREE.MeshStandardMaterial({ color: 0x2f343a, metalness: 0.5, roughness: 0.3 }),
  );
  microwave.position.set(3.45, 1.35, -3.45);

  const fridge = new THREE.Mesh(
    new THREE.BoxGeometry(0.95, 2.15, 0.88),
    new THREE.MeshStandardMaterial({ color: 0xdde5ed, metalness: 0.55, roughness: 0.25 }),
  );
  fridge.position.set(4.8, 1.35, -3.3);
  fridge.castShadow = true;

  // 4-Legged Dining Table + Table Runner + 4 Place Settings + Backrest Dining Chairs
  const diningTbl = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.08, 1.24), woodMat);
  diningTbl.position.set(3.15, 1.02, 0.55);
  diningTbl.castShadow = true;
  for (const [lx, lz] of [
    [2.18, 0.02],
    [4.12, 0.02],
    [2.18, 1.08],
    [4.12, 1.08],
  ]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.72, 0.08), accentDarkMat);
    leg.position.set(lx, 0.64, lz);
    leg.castShadow = true;
    house.add(leg);
  }
  const tableRunner = new THREE.Mesh(
    new THREE.BoxGeometry(1.75, 0.015, 0.36),
    new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.88 }),
  );
  tableRunner.position.set(3.15, 1.068, 0.55);
  house.add(kitchenCounter, stoveTop, saucepan, sinkBasin, faucetPipe, upperCab, microwave, fridge, diningTbl, tableRunner);

  const plateMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.2 });
  const glassCupMat = new THREE.MeshPhysicalMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.6, roughness: 0.08 });
  const seatConfig: Array<[number, number, number, number, number]> = [
    [2.02, 0.55, Math.PI / 2, 2.38, 0.55],
    [4.28, 0.55, -Math.PI / 2, 3.92, 0.55],
    [3.15, -0.25, 0, 3.15, 0.14],
    [3.15, 1.35, Math.PI, 3.15, 0.96],
  ];
  for (const [cx, cz, rotY, px, pz] of seatConfig) {
    const chair = new THREE.Group();
    chair.position.set(cx, 0.28, cz);
    chair.rotation.y = rotY;
    const seatPad = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.08, 0.44), sofaMat);
    seatPad.position.y = 0.44;
    seatPad.castShadow = true;
    const chairBack = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.5, 0.07), woodMat);
    chairBack.position.set(0, 0.72, -0.19);
    chairBack.castShadow = true;
    for (const [lx, lz] of [
      [-0.18, -0.17],
      [0.18, -0.17],
      [-0.18, 0.17],
      [0.18, 0.17],
    ]) {
      const cLeg = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.44, 0.05), accentDarkMat);
      cLeg.position.set(lx, 0.22, lz);
      chair.add(cLeg);
    }
    chair.add(seatPad, chairBack);
    house.add(chair);

    const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.12, 0.02, 14), plateMat);
    plate.position.set(px, 1.07, pz);
    const waterGlass = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.032, 0.11, 10), glassCupMat);
    waterGlass.position.set(px + 0.15, 1.12, pz - 0.1);
    house.add(plate, waterGlass);
  }
  const diningVase = new THREE.Mesh(
    new THREE.CylinderGeometry(0.1, 0.14, 0.28, 10),
    new THREE.MeshStandardMaterial({ color: 0xf4a261, roughness: 0.3 }),
  );
  diningVase.position.set(3.15, 1.2, 0.55);
  const vaseFlowers = new THREE.Mesh(
    new THREE.DodecahedronGeometry(0.16, 0),
    new THREE.MeshStandardMaterial({ color: 0xf43f5e, roughness: 0.7 }),
  );
  vaseFlowers.position.set(3.15, 1.4, 0.55);
  hdExtrasGroup.add(diningVase, vaseFlowers);

  // --- SECOND FLOOR SLAB & BALCONY ---
  const floor2Slab = new THREE.Mesh(new THREE.BoxGeometry(11.6, 0.26, 8.6), marbleMat);
  floor2Slab.position.set(0, 3.45, 0);
  floor2Slab.castShadow = true;
  floor2Slab.receiveShadow = true;
  house.add(floor2Slab);

  const balconyRail = new THREE.Mesh(new THREE.BoxGeometry(11.4, 0.85, 0.1), glassMat);
  balconyRail.position.set(0, 4.0, 4.22);
  house.add(balconyRail);

  // Second Floor Walls
  const backWall2 = new THREE.Mesh(new THREE.BoxGeometry(11.2, 3.0, 0.24), plasterMat);
  backWall2.position.set(0, 5.05, -3.9);
  backWall2.castShadow = true;
  const leftWall2 = new THREE.Mesh(new THREE.BoxGeometry(0.24, 3.0, 7.6), plasterMat);
  leftWall2.position.set(-5.5, 5.05, 0);
  const rightWall2 = new THREE.Mesh(new THREE.BoxGeometry(0.24, 3.0, 7.6), plasterMat);
  rightWall2.position.set(5.5, 5.05, 0);
  const divWall2 = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.9, 5.4), plasterMat);
  divWall2.position.set(0.0, 5.0, -1.1);
  house.add(backWall2, leftWall2, rightWall2, divWall2);

  // --- SECOND FLOOR LEFT: MASTER BEDROOM + GUEST BEDROOM CORNER ---
  const bedFrame = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.42, 2.2), woodMat);
  bedFrame.position.set(-3.1, 3.79, -2.45);
  bedFrame.castShadow = true;
  const headboard = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.85, 0.14), woodMat);
  headboard.position.set(-3.1, 4.35, -3.52);
  headboard.castShadow = true;
  const mattress = new THREE.Mesh(
    new THREE.BoxGeometry(2.15, 0.26, 2.0),
    new THREE.MeshStandardMaterial({ color: 0xfff1f2, roughness: 0.85 }),
  );
  mattress.position.set(-3.1, 4.06, -2.45);
  const duvet = new THREE.Mesh(
    new THREE.BoxGeometry(2.2, 0.12, 1.25),
    new THREE.MeshStandardMaterial({ color: 0xfb7185, roughness: 0.88 }),
  );
  duvet.position.set(-3.1, 4.21, -2.02);
  for (const px of [-3.55, -2.65]) {
    const pillow = new THREE.Mesh(
      new THREE.BoxGeometry(0.68, 0.16, 0.42),
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 }),
    );
    pillow.position.set(px, 4.24, -3.15);
    house.add(pillow);
  }
  const wardrobe = new THREE.Mesh(new THREE.BoxGeometry(1.45, 2.15, 0.68), woodMat);
  wardrobe.position.set(-0.95, 4.65, -3.35);
  const nightstand = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.56, 0.48), woodMat);
  nightstand.position.set(-4.6, 3.86, -3.22);
  const lampStand = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.08, 0.22, 8), accentDarkMat);
  lampStand.position.set(-4.6, 4.24, -3.22);
  const nightLamp = new THREE.Mesh(
    new THREE.ConeGeometry(0.18, 0.22, 12),
    createWarmWindowMat(),
  );
  nightLamp.position.set(-4.6, 4.4, -3.22);
  house.add(bedFrame, headboard, mattress, duvet, wardrobe, nightstand, lampStand, nightLamp);

  // Guest Bedroom Nook (Left-Front Balcony Corner)
  const guestBed = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.36, 1.9), woodMat);
  guestBed.position.set(-1.35, 3.76, 1.35);
  const guestHeadboard = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.68, 0.1), woodMat);
  guestHeadboard.position.set(-1.35, 4.18, 0.42);
  const guestQuilt = new THREE.Mesh(
    new THREE.BoxGeometry(1.32, 0.22, 1.55),
    new THREE.MeshStandardMaterial({ color: 0xbae6fd, roughness: 0.85 }),
  );
  guestQuilt.position.set(-1.35, 4.02, 1.45);
  const guestPillow = new THREE.Mesh(
    new THREE.BoxGeometry(0.75, 0.14, 0.35),
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 }),
  );
  guestPillow.position.set(-1.35, 4.12, 0.72);
  hdExtrasGroup.add(guestBed, guestHeadboard, guestQuilt, guestPillow);

  // --- SECOND FLOOR RIGHT: GAMING, MUSIC, HOME CINEMA & LIBRARY STUDIO ---
  const gamingDesk = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.08, 0.78), accentDarkMat);
  gamingDesk.position.set(2.4, 4.34, -3.25);
  for (const [lx, lz] of [
    [1.48, -3.55],
    [3.32, -3.55],
    [1.48, -2.95],
    [3.32, -2.95],
  ]) {
    const dLeg = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.74, 0.06), accentDarkMat);
    dLeg.position.set(lx, 3.96, lz);
    house.add(dLeg);
  }
  const keyboard = new THREE.Mesh(
    new THREE.BoxGeometry(0.55, 0.025, 0.2),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, emissive: 0x38bdf8, emissiveIntensity: 0.35 }),
  );
  keyboard.position.set(2.35, 4.395, -3.05);
  const gamingChairSeat = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.1, 0.52), new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.6 }));
  gamingChairSeat.position.set(2.4, 4.02, -2.42);
  const gamingChairBack = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.66, 0.1), new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.55 }));
  gamingChairBack.position.set(2.4, 4.38, -2.18);
  const gamingChairStem = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.22, 0.4, 8), accentDarkMat);
  gamingChairStem.position.set(2.4, 3.78, -2.42);
  house.add(keyboard, gamingChairSeat, gamingChairBack, gamingChairStem);
  const gamingMonitor = new THREE.Mesh(
    new THREE.BoxGeometry(1.25, 0.68, 0.06),
    new THREE.MeshStandardMaterial({
      color: 0x62f5ff,
      emissive: 0x45b8ff,
      emissiveIntensity: 0.75,
      roughness: 0.12,
    }),
  );
  gamingMonitor.position.set(2.4, 4.76, -3.38);

  const pianoBody = new THREE.Mesh(
    new THREE.BoxGeometry(1.5, 1.15, 0.62),
    new THREE.MeshStandardMaterial({ color: 0x26201e, roughness: 0.25 }),
  );
  pianoBody.position.set(4.55, 4.15, -3.2);
  const pianoKeys = new THREE.Mesh(
    new THREE.BoxGeometry(1.36, 0.08, 0.28),
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3 }),
  );
  pianoKeys.position.set(4.55, 4.35, -2.85);
  const pianoBench = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.4, 0.36), woodMat);
  pianoBench.position.set(4.55, 3.78, -2.35);
  house.add(pianoBench);

  const shelf = new THREE.Mesh(new THREE.BoxGeometry(0.55, 2.2, 2.1), woodMat);
  shelf.position.set(5.1, 4.65, 0.8);
  const bookColors = [0xef4444, 0x3b82f6, 0xfbbf24, 0x10b981, 0xa855f7];
  for (let b = 0; b < 5; b++) {
    const book = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.32, 0.12),
      new THREE.MeshStandardMaterial({ color: bookColors[b], roughness: 0.7 }),
    );
    book.position.set(4.94, 4.85, 0.2 + b * 0.26);
    house.add(book);
  }
  house.add(gamingDesk, gamingMonitor, pianoBody, pianoKeys, shelf);

  // Upstairs Home Cinema Lounge Corner (Sofa with Backrest & Armrests)
  const cinemaProj = new THREE.Mesh(
    new THREE.BoxGeometry(1.9, 1.05, 0.08),
    new THREE.MeshStandardMaterial({
      map: textures.tvScreen,
      emissiveMap: textures.tvScreen,
      emissive: 0xffffff,
      emissiveIntensity: 0.6,
      roughness: 0.15,
    }),
  );
  cinemaProj.position.set(2.4, 4.75, 1.65);
  cinemaProj.rotation.y = Math.PI;
  cinemaProj.layers.enable(1);
  cinemaProj.userData = { pickType: 'smart_tv', zoneId: 'house_cinema' };
  const cineSofaMat = new THREE.MeshStandardMaterial({ color: 0x7c3aed, roughness: 0.82 });
  const cinemaSofa = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.34, 0.75), cineSofaMat);
  cinemaSofa.position.set(2.4, 3.76, 0.35);
  const cinemaSofaBack = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.52, 0.18), cineSofaMat);
  cinemaSofaBack.position.set(2.4, 4.06, 0.04);
  const cinemaArmL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.42, 0.78), cineSofaMat);
  cinemaArmL.position.set(1.56, 3.88, 0.35);
  const cinemaArmR = cinemaArmL.clone();
  cinemaArmR.position.set(3.24, 3.88, 0.35);
  hdExtrasGroup.add(cinemaProj, cinemaSofa, cinemaSofaBack, cinemaArmL, cinemaArmR);

  // Modern Flat Architectural Roof + ROOFTOP GARDEN (Pergola, Planters & Lounge)
  const roofSlab = new THREE.Mesh(new THREE.BoxGeometry(12.2, 0.34, 9.2), accentDarkMat);
  roofSlab.position.set(0, 6.68, 0);
  roofSlab.castShadow = true;
  house.add(roofSlab);

  const roofDeck = new THREE.Mesh(
    new THREE.BoxGeometry(11.4, 0.14, 8.4),
    new THREE.MeshStandardMaterial({ map: textures.roofTileColor, roughness: 0.65 }),
  );
  roofDeck.position.set(0, 6.88, 0);
  roofDeck.receiveShadow = true;
  house.add(roofDeck);

  // Rooftop Garden Pergola, Sofa & Flower Planters (y = 6.96)
  const roofGrass = new THREE.Mesh(
    new THREE.BoxGeometry(4.4, 0.04, 3.4),
    new THREE.MeshStandardMaterial({ color: 0x6ba049, roughness: 0.9 }),
  );
  roofGrass.position.set(-2.4, 6.97, 0.4);
  hdExtrasGroup.add(roofGrass);

  for (const [px, pz] of [
    [-4.3, -1.1],
    [-0.5, -1.1],
    [-4.3, 1.9],
    [-0.5, 1.9],
  ]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.15, 0.14), woodMat);
    post.position.set(px, 8.03, pz);
    post.castShadow = true;
    hdExtrasGroup.add(post);
  }
  for (let b = 0; b < 4; b++) {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.12, 0.14), woodMat);
    beam.position.set(-2.4, 9.1, -0.95 + b * 0.95);
    hdExtrasGroup.add(beam);
  }
  const roofSofa = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.34, 0.8), sofaMat);
  roofSofa.position.set(-2.4, 7.14, -0.2);
  const roofSofaBack = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.48, 0.18), sofaMat);
  roofSofaBack.position.set(-2.4, 7.42, -0.52);
  const roofTbl = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.07, 14), woodMat);
  roofTbl.position.set(-2.4, 7.36, 0.8);
  const roofTblLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.12, 0.36, 10), accentDarkMat);
  roofTblLeg.position.set(-2.4, 7.16, 0.8);
  const roofTeapot = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 0.14, 10), ceramicMat);
  roofTeapot.position.set(-2.4, 7.46, 0.8);
  const roofRailF = new THREE.Mesh(new THREE.BoxGeometry(11.4, 0.72, 0.08), glassMat);
  roofRailF.position.set(0, 7.32, 4.18);
  hdExtrasGroup.add(roofSofa, roofSofaBack, roofTbl, roofTblLeg, roofTeapot, roofRailF);

  for (const [fx, fz, col] of [
    [2.4, 1.6, 0xff8fa3],
    [3.8, -1.8, 0xffd166],
    [-4.6, 3.3, 0xa8e6cf],
  ]) {
    const planter = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.36, 0.55), woodMat);
    planter.position.set(fx, 7.14, fz);
    const bloom = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.32, 0),
      new THREE.MeshStandardMaterial({ color: col, roughness: 0.75 }),
    );
    bloom.position.set(fx, 7.45, fz);
    hdExtrasGroup.add(planter, bloom);
  }

  // --- ATTACHED VILLA GARAGE BAY (Right Exterior around hero vehicle at local x=7.2, z=-0.2) ---
  const garageFloor = new THREE.Mesh(
    new THREE.BoxGeometry(3.8, 0.14, 5.4),
    new THREE.MeshStandardMaterial({ map: textures.stonePlazaColor, roughness: 0.82 }),
  );
  garageFloor.position.set(7.4, 0.07, -0.2);
  garageFloor.receiveShadow = true;
  const garageRoof = new THREE.Mesh(new THREE.BoxGeometry(4.0, 0.22, 5.5), accentDarkMat);
  garageRoof.position.set(7.4, 2.75, -0.2);
  garageRoof.castShadow = true;
  for (const [gx, gz] of [
    [9.2, -2.7],
    [9.2, 2.3],
    [5.7, -2.7],
    [5.7, 2.3],
  ]) {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.65, 0.18), plasterMat);
    pillar.position.set(gx, 1.4, gz);
    pillar.castShadow = true;
    hdExtrasGroup.add(pillar);
  }
  const garageBack = new THREE.Mesh(new THREE.BoxGeometry(3.8, 2.65, 0.18), plasterMat);
  garageBack.position.set(7.4, 1.4, -2.85);
  hdExtrasGroup.add(garageFloor, garageRoof, garageBack);

  // Warm Interior Lights (Living + Bedroom + Gaming + Rooftop)
  const light1 = new THREE.PointLight(0xffcb80, 1.5, 14, 1.7);
  light1.position.set(-2.4, 2.9, 1.2);
  const light2 = new THREE.PointLight(0xffd9a0, 1.4, 14, 1.7);
  light2.position.set(3.2, 2.9, 0.2);
  const light3 = new THREE.PointLight(0xffe0b2, 1.3, 14, 1.7);
  light3.position.set(0, 6.1, 0.5);
  const lightRoof = new THREE.PointLight(0xffcf88, 1.1, 12, 1.8);
  lightRoof.position.set(-2.4, 8.7, 0.4);
  house.add(light1, light2, light3, lightRoof);
  lanternLights.push(light1, light2, light3, lightRoof);

  // Indoor Decorative Plants & Fairy Wall Garland (toggled dynamically by Home Designer)
  const indoorPlantsGroup = new THREE.Group();
  const potMat = new THREE.MeshStandardMaterial({ color: 0xc27850, roughness: 0.72 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x4f8a42, roughness: 0.78 });
  for (const [px, py, pz] of [
    [-4.8, 0.3, 3.2],
    [4.9, 0.3, 3.2],
    [-4.8, 3.6, 3.1],
  ]) {
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.16, 0.42, 10), potMat);
    pot.position.set(px, py + 0.21, pz);
    const leaves = new THREE.Mesh(new THREE.DodecahedronGeometry(0.32, 0), leafMat);
    leaves.position.set(px, py + 0.62, pz);
    indoorPlantsGroup.add(pot, leaves);
  }
  house.add(indoorPlantsGroup);

  const fairyGarlandGroup = new THREE.Group();
  const garlandMat = new THREE.MeshStandardMaterial({
    color: 0xfff3b0,
    emissive: 0xffc857,
    emissiveIntensity: 1.4,
    roughness: 0.2,
  });
  for (let i = 0; i < 11; i++) {
    const bx = -4.6 + i * 0.92;
    const sag = Math.sin((i / 10) * Math.PI) * 0.28;
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 6), garlandMat);
    bulb.position.set(bx, 3.22 - sag, 3.72);
    fairyGarlandGroup.add(bulb);
  }
  house.add(fairyGarlandGroup);

  // --- EXTERIOR: BACKYARD SWIMMING POOL ---
  const poolDeck = new THREE.Mesh(
    new THREE.BoxGeometry(6.8, 0.16, 4.8),
    new THREE.MeshStandardMaterial({ map: textures.stonePlazaColor, roughness: 0.72 }),
  );
  poolDeck.position.set(-6.5, 0.08, 7.6);
  poolDeck.receiveShadow = true;
  const poolBasin = new THREE.Mesh(
    new THREE.BoxGeometry(5.2, 0.2, 3.3),
    new THREE.MeshStandardMaterial({ map: textures.poolTile, roughness: 0.3 }),
  );
  poolBasin.position.set(-6.5, 0.1, 7.6);
  const poolWaterMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(5.0, 3.1),
    waterMat,
  );
  poolWaterMesh.rotation.x = -Math.PI / 2;
  poolWaterMesh.position.set(-6.5, 0.22, 7.6);
  house.add(poolDeck, poolBasin, poolWaterMesh);

  // Pool Loungers with Reclined Backrests & Poolside Drink Table
  for (const lx of [-8.0, -5.0]) {
    const lgr = new THREE.Mesh(
      new THREE.BoxGeometry(0.8, 0.18, 1.65),
      new THREE.MeshStandardMaterial({ color: 0xffd166, roughness: 0.7 }),
    );
    lgr.position.set(lx, 0.24, 5.35);
    const lgrBack = new THREE.Mesh(
      new THREE.BoxGeometry(0.76, 0.14, 0.62),
      new THREE.MeshStandardMaterial({ color: 0xf4a261, roughness: 0.7 }),
    );
    lgrBack.position.set(lx, 0.42, 4.74);
    lgrBack.rotation.x = 0.55;
    house.add(lgr, lgrBack);
  }
  const poolSideTbl = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.05, 12), woodMat);
  poolSideTbl.position.set(-6.5, 0.54, 5.2);
  const poolTblLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.07, 0.38, 8), accentDarkMat);
  poolTblLeg.position.set(-6.5, 0.34, 5.2);
  const coldDrink = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.035, 0.12, 8), new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.2 }));
  coldDrink.position.set(-6.5, 0.62, 5.2);
  house.add(poolSideTbl, poolTblLeg, coldDrink);

  // Clickable Zones inside Luxury House
  const addZoneHitbox = (zoneId: string, w: number, h: number, d: number, x: number, y: number, z: number) => {
    const box = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ visible: false }));
    box.position.set(x, y, z);
    box.layers.set(1);
    box.userData = { pickType: 'zone', zoneId };
    house.add(box);
  };
  addZoneHitbox('house_living', 4.8, 2.8, 4.4, -2.6, 1.6, 1.2);
  addZoneHitbox('house_kitchen', 4.8, 2.8, 3.2, 3.2, 1.6, -2.2);
  addZoneHitbox('house_dining', 3.4, 2.5, 2.4, 3.2, 1.5, 0.8);
  addZoneHitbox('house_bedroom', 4.8, 2.8, 4.2, -2.8, 4.8, -1.8);
  addZoneHitbox('house_gaming', 4.8, 2.8, 4.0, 2.8, 4.8, -1.8);
  addZoneHitbox('house_cinema', 3.4, 2.4, 3.2, 2.4, 4.6, 1.2);
  addZoneHitbox('house_rooftop', 8.8, 2.6, 6.4, 0, 8.1, 0);
  addZoneHitbox('house_garage', 4.2, 2.6, 5.4, 7.4, 1.4, -0.2);
  addZoneHitbox('house_pool', 6.4, 1.6, 4.5, -6.5, 0.8, 7.6);

  const applyCustomization = (config: HomeCustomConfig) => {
    try {
      sofaMat.color.set(config.sofaColor || '#d9806c');
      rugMat.color.set(config.rugColor || '#e9d3bd');
      plasterMat.color.set(config.wallTone || '#fbf6ef');
    } catch {
      // ignore invalid CSS color
    }
    const moodLightHex: Record<HomeCustomConfig['lightingMood'], number> = {
      warm: 0xffcb80,
      cool: 0xa5f3fc,
      sunset: 0xfb923c,
      party: 0xf472b6,
    };
    const lc = moodLightHex[config.lightingMood] ?? 0xffcb80;
    light1.color.setHex(lc);
    light2.color.setHex(lc);
    light3.color.setHex(config.lightingMood === 'party' ? 0x60a5fa : lc);
    lightRoof.color.setHex(lc);
    indoorPlantsGroup.visible = Boolean(config.showIndoorPlants);
    fairyGarlandGroup.visible = Boolean(config.showFairylights);
  };

  return { group: house, poolWaterMesh, hdExtrasGroup, applyCustomization };
}
