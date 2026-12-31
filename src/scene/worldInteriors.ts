import * as THREE from 'three';
import type { ProceduralTextures } from './textures';
import { buildRoadVehicle } from './worldVehicles';

export interface WorldInteriorsAndLandmarksHandles {
  extraLocationsGroup: THREE.Group; // Pack 8: Amusement Park, Stadium, Parking Building, Interiors
  flyoverGroup: THREE.Group; // Pack 1: Highway Flyover & Underpass
  forestGroup: THREE.Group; // Pack 4: Whispering Pine Forest
  update: (elapsed: number, dt: number) => void;
  getMelaSeatPose: (slotIndex: number, outPos: THREE.Vector3) => number;
}

function addHitbox(
  parent: THREE.Object3D,
  zoneId: string,
  w: number,
  h: number,
  d: number,
  x: number,
  y: number,
  z: number,
) {
  const box = new THREE.Mesh(
    new THREE.BoxGeometry(w, h, d),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  box.position.set(x, y, z);
  box.layers.set(1);
  box.userData = { pickType: 'zone', zoneId };
  parent.add(box);
}

export function buildWorldInteriorsAndV3Landmarks(
  worldGroup: THREE.Group,
  textures: ProceduralTextures,
  createWarmWindowMat: () => THREE.MeshStandardMaterial,
  groundHeightAt: (x: number, z: number) => number,
): WorldInteriorsAndLandmarksHandles {
  const extraLocationsGroup = new THREE.Group();
  extraLocationsGroup.name = 'pack_8_v3_locations_and_interiors';

  const flyoverGroup = new THREE.Group();
  flyoverGroup.name = 'pack_1_highway_flyover_underpass';

  const forestGroup = new THREE.Group();
  forestGroup.name = 'pack_4_whispering_forest';

  const woodMat = new THREE.MeshStandardMaterial({ map: textures.woodColor, roughness: 0.78 });
  const stoneMat = new THREE.MeshStandardMaterial({ map: textures.stonePlazaColor, roughness: 0.8 });
  const concreteMat = new THREE.MeshStandardMaterial({ color: 0xdedad2, roughness: 0.78 });
  const darkMetal = new THREE.MeshStandardMaterial({ color: 0x2f353d, metalness: 0.65, roughness: 0.35 });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xcbe9ff,
    transparent: true,
    opacity: 0.38,
    roughness: 0.08,
    metalness: 0.15,
    depthWrite: false,
  });

  // =========================================================================
  // 1. ACCESSIBLE CITY INTERIORS (Mall Plaza, Bistro Café, Cinema, Station, Airport)
  // =========================================================================

  // 1a. Grand Shopping Mall Accessible Front Atrium & Food Court (facing plaza at ~(13.5, 10.6))
  const mallInterior = new THREE.Group();
  const mallGy = groundHeightAt(13.5, 10.6);
  mallInterior.position.set(13.8, mallGy, 10.6);
  mallInterior.rotation.y = -Math.PI * 0.65;

  const mallFloor = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.12, 4.4), stoneMat);
  mallFloor.position.set(0, 0.06, 3.6);
  mallFloor.receiveShadow = true;

  // Moving Escalator Steps & Glass Elevator Shaft
  const escalatorRamp = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.25, 3.4), darkMetal);
  escalatorRamp.position.set(-1.9, 1.05, 3.4);
  escalatorRamp.rotation.x = 0.52;
  const elevatorShaft = new THREE.Mesh(new THREE.BoxGeometry(1.15, 4.4, 1.15), glassMat);
  elevatorShaft.position.set(2.2, 2.2, 3.2);
  const elevatorCab = new THREE.Mesh(
    new THREE.BoxGeometry(0.92, 0.95, 0.92),
    new THREE.MeshStandardMaterial({ color: 0xf4a261, emissive: 0xd97706, emissiveIntensity: 0.35 }),
  );
  elevatorCab.position.set(2.2, 0.9, 3.2);

  // Clothing Boutique Rack & Food Court Counter + Tables
  const boutiqueRack = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.15, 0.45), woodMat);
  boutiqueRack.position.set(-0.2, 0.62, 2.9);
  for (const [cx, col] of [
    [-0.5, 0xf472b6],
    [0.0, 0x60a5fa],
    [0.45, 0xfbbf24],
  ]) {
    const garment = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.65, 0.35),
      new THREE.MeshStandardMaterial({ color: col, roughness: 0.6 }),
    );
    garment.position.set(cx, 0.85, 2.9);
    mallInterior.add(garment);
  }
  const foodCounter = new THREE.Mesh(
    new THREE.BoxGeometry(1.65, 0.92, 0.62),
    new THREE.MeshStandardMaterial({ color: 0xd96b52, roughness: 0.48 }),
  );
  foodCounter.position.set(0.5, 0.48, 4.8);
  mallInterior.add(mallFloor, escalatorRamp, elevatorShaft, elevatorCab, boutiqueRack, foodCounter);
  extraLocationsGroup.add(mallInterior);

  // 1b. Bistro Restaurant Accessible Walk-in Patio & Counter (at (11.5, -13.8))
  const restInterior = new THREE.Group();
  restInterior.position.set(11.4, groundHeightAt(11.4, -13.8), -13.8);
  const restDeck = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.08, 4.2), woodMat);
  restDeck.position.set(0, 0.04, 0);
  restDeck.receiveShadow = true;
  const menuBoard = new THREE.Mesh(
    new THREE.BoxGeometry(0.12, 1.15, 1.5),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, emissive: 0xfde68a, emissiveIntensity: 0.25 }),
  );
  menuBoard.position.set(1.25, 1.2, 0);
  for (const tz of [-1.2, 1.2]) {
    const tbl = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.48, 0.06, 14), woodMat);
    tbl.position.set(-0.3, 0.7, tz);
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.1, 0.68, 8), darkMetal);
    leg.position.set(-0.3, 0.35, tz);
    const cup = new THREE.Mesh(
      new THREE.CylinderGeometry(0.04, 0.032, 0.08, 8),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.2 }),
    );
    cup.position.set(-0.22, 0.77, tz - 0.08);
    const saucer = new THREE.Mesh(
      new THREE.CylinderGeometry(0.09, 0.07, 0.02, 10),
      new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.3 }),
    );
    saucer.position.set(-0.4, 0.74, tz + 0.1);
    restInterior.add(tbl, leg, cup, saucer);

    for (const [cx, rotY] of [
      [-0.92, Math.PI / 2],
      [0.32, -Math.PI / 2],
    ]) {
      const bChair = new THREE.Group();
      bChair.position.set(cx, 0.06, tz);
      bChair.rotation.y = rotY;
      const cSeat = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.06, 0.36), concreteMat);
      cSeat.position.y = 0.42;
      const cBack = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.4, 0.05), darkMetal);
      cBack.position.set(0, 0.64, -0.16);
      for (const [lx, lz] of [
        [-0.14, -0.14],
        [0.14, -0.14],
        [-0.14, 0.14],
        [0.14, 0.14],
      ]) {
        const cLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.42, 6), darkMetal);
        cLeg.position.set(lx, 0.21, lz);
        bChair.add(cLeg);
      }
      bChair.add(cSeat, cBack);
      restInterior.add(bChair);
    }
  }
  restInterior.add(restDeck, menuBoard);
  extraLocationsGroup.add(restInterior);

  // 1c. Starlight Cinema Tiered Seating (Cushioned Armchairs + Cupholders) & Ticket Counter (at (1.8, 9.8))
  const cinemaSeats = new THREE.Group();
  cinemaSeats.position.set(1.8, groundHeightAt(1.8, 9.8), 9.8);
  const seatMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.72 });
  for (let row = 0; row < 2; row++) {
    for (let col = -1; col <= 1; col++) {
      const cx = col * 0.78;
      const cy = 0.08 + row * 0.22;
      const cz = -2.9 - row * 0.78;
      const seat = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.22, 0.5), seatMat);
      seat.position.set(cx, cy + 0.12, cz);
      const back = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.6, 0.12), seatMat);
      back.position.set(cx, cy + 0.46, cz - 0.22);
      const armL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.28, 0.48), darkMetal);
      armL.position.set(cx - 0.29, cy + 0.24, cz);
      const armR = armL.clone();
      armR.position.set(cx + 0.29, cy + 0.24, cz);
      cinemaSeats.add(seat, back, armL, armR);
    }
  }
  const ticketKiosk = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.5, 0.8), woodMat);
  ticketKiosk.position.set(-2.35, 0.75, -1.6);
  const kioskWin = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.6, 0.06), createWarmWindowMat());
  kioskWin.position.set(-2.35, 1.05, -1.18);
  cinemaSeats.add(ticketKiosk, kioskWin);
  extraLocationsGroup.add(cinemaSeats);

  // 1d. Railway Station Ticket Counter, Waiting Benches & Timetable Board (near (-12, 24.5))
  const stationLounge = new THREE.Group();
  stationLounge.position.set(-12.0, 0.64, 24.5);
  const stBooth = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.75, 1.1), concreteMat);
  stBooth.position.set(-3.2, 0.88, -0.5);
  const stWindow = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.7, 0.08), createWarmWindowMat());
  stWindow.position.set(-3.2, 1.05, 0.08);
  const infoBoard = new THREE.Mesh(
    new THREE.BoxGeometry(1.8, 0.8, 0.1),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, emissive: 0x38bdf8, emissiveIntensity: 0.55 }),
  );
  infoBoard.position.set(0, 2.25, -0.6);
  for (const bx of [1.6, 3.4]) {
    const bSeat = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.08, 0.52), woodMat);
    bSeat.position.set(bx, 0.44, -0.4);
    const bBack = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.42, 0.07), woodMat);
    bBack.position.set(bx, 0.72, -0.63);
    bBack.rotation.x = -0.14;
    for (const side of [-0.56, 0.56]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.44, 0.46), darkMetal);
      leg.position.set(bx + side, 0.22, -0.4);
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.16, 0.46), darkMetal);
      arm.position.set(bx + side, 0.56, -0.4);
      stationLounge.add(leg, arm);
    }
    stationLounge.add(bSeat, bBack);
  }
  stationLounge.add(stBooth, stWindow, infoBoard);
  extraLocationsGroup.add(stationLounge);

  // 1e. Airport Glass Passenger Terminal & Waiting Lounge (beside runway at (27, 29))
  const terminalGroup = new THREE.Group();
  terminalGroup.position.set(27.0, groundHeightAt(27.0, 28.5), 28.5);
  const termSlab = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.18, 4.2), stoneMat);
  termSlab.position.y = 0.09;
  const termRoof = new THREE.Mesh(
    new THREE.BoxGeometry(6.8, 0.24, 4.6),
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.45 }),
  );
  termRoof.position.y = 3.2;
  termRoof.castShadow = true;
  const termGlass = new THREE.Mesh(new THREE.BoxGeometry(6.2, 2.85, 0.12), glassMat);
  termGlass.position.set(0, 1.6, -1.9);
  const blueSeatMat = new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.65 });
  for (const wx of [-1.6, 0, 1.6]) {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.06, 0.1), darkMetal);
    beam.position.set(wx, 0.34, -0.3);
    const legL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.34, 0.42), darkMetal);
    legL.position.set(wx - 0.48, 0.18, -0.3);
    const legR = legL.clone();
    legR.position.set(wx + 0.48, 0.18, -0.3);
    const waitSeat = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.09, 0.48), blueSeatMat);
    waitSeat.position.set(wx, 0.42, -0.3);
    const waitBack = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.46, 0.08), blueSeatMat);
    waitBack.position.set(wx, 0.68, -0.52);
    waitBack.rotation.x = -0.14;
    terminalGroup.add(beam, legL, legR, waitSeat, waitBack);
  }
  const suitcase = new THREE.Mesh(
    new THREE.BoxGeometry(0.42, 0.56, 0.26),
    new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.45 }),
  );
  suitcase.position.set(2.35, 0.46, -0.2);
  terminalGroup.add(termSlab, termRoof, termGlass, suitcase);
  extraLocationsGroup.add(terminalGroup);

  // =========================================================================
  // 2. SKYLINE MELA & AMUSEMENT PARK (-28, -28): Jhula, Dragon Ride, Carousel & Stalls!
  // =========================================================================
  const amuseGroup = new THREE.Group();
  const apx = -28.0;
  const apz = -28.0;
  amuseGroup.position.set(apx, groundHeightAt(apx, apz), apz);

  const plazaPad = new THREE.Mesh(new THREE.CylinderGeometry(8.8, 9.1, 0.14, 28), stoneMat);
  plazaPad.position.y = 0.07;
  plazaPad.receiveShadow = true;
  amuseGroup.add(plazaPad);

  // Mela Swagat Entrance Archway facing South-East Plaza
  const melaArchPillarL = new THREE.Mesh(
    new THREE.CylinderGeometry(0.22, 0.28, 3.8, 10),
    new THREE.MeshStandardMaterial({ color: 0xec4899, roughness: 0.45 }),
  );
  melaArchPillarL.position.set(-2.2, 1.9, 7.6);
  const melaArchPillarR = melaArchPillarL.clone();
  melaArchPillarR.position.set(2.2, 1.9, 7.6);
  const melaArchHeader = new THREE.Mesh(
    new THREE.BoxGeometry(5.1, 0.75, 0.45),
    new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.48,
      roughness: 0.35,
    }),
  );
  melaArchHeader.position.set(0, 3.85, 7.6);
  amuseGroup.add(melaArchPillarL, melaArchPillarR, melaArchHeader);

  // Festive Glowing Bunting Lights & Pennant Flags
  const buntingColors = [0xf43f5e, 0xfacc15, 0x3b82f6, 0x22c55e, 0xa855f7, 0xf97316];
  for (let b = 0; b < 12; b++) {
    const t = b / 11;
    const bx = -4.8 + t * 9.6;
    const sag = Math.sin(t * Math.PI) * 0.65;
    const flag = new THREE.Mesh(
      new THREE.ConeGeometry(0.22, 0.48, 4),
      new THREE.MeshStandardMaterial({
        color: buntingColors[b % buntingColors.length],
        emissive: buntingColors[b % buntingColors.length],
        emissiveIntensity: 0.28,
      }),
    );
    flag.rotation.x = Math.PI;
    flag.position.set(bx, 4.1 - sag, 5.2 - Math.abs(t - 0.5) * 1.4);
    amuseGroup.add(flag);
  }

  // Mela Chaat & Jalebi Food Stall (South-West of Plaza)
  const chaatCounter = new THREE.Mesh(
    new THREE.BoxGeometry(2.3, 0.95, 1.15),
    new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.55 }),
  );
  chaatCounter.position.set(-5.6, 0.55, 4.2);
  const chaatAwning = new THREE.Mesh(
    new THREE.BoxGeometry(2.6, 0.2, 1.55),
    new THREE.MeshStandardMaterial({ map: textures.awningStripe, roughness: 0.5 }),
  );
  chaatAwning.position.set(-5.6, 2.25, 4.2);
  for (const [px, pz] of [
    [-6.6, 3.65],
    [-4.6, 3.65],
    [-6.6, 4.75],
    [-4.6, 4.75],
  ]) {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.35, 6), woodMat);
    p.position.set(px, 1.55, pz);
    amuseGroup.add(p);
  }
  const jalebiPlate = new THREE.Mesh(
    new THREE.TorusGeometry(0.22, 0.06, 8, 16),
    new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xd97706, emissiveIntensity: 0.35 }),
  );
  jalebiPlate.rotation.x = Math.PI / 2;
  jalebiPlate.position.set(-5.6, 1.07, 4.2);
  amuseGroup.add(chaatCounter, chaatAwning, jalebiPlate);

  // Mela Balloons & Toys Stall (North-East of Plaza)
  const toyCounter = new THREE.Mesh(
    new THREE.BoxGeometry(2.0, 0.9, 1.0),
    new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.5 }),
  );
  toyCounter.position.set(5.8, 0.52, -3.5);
  const melaBalloons: THREE.Mesh[] = [];
  for (let bl = 0; bl < 5; bl++) {
    const bal = new THREE.Mesh(
      new THREE.SphereGeometry(0.24, 12, 10),
      new THREE.MeshStandardMaterial({
        color: buntingColors[bl % buntingColors.length],
        emissive: buntingColors[bl % buntingColors.length],
        emissiveIntensity: 0.25,
        roughness: 0.25,
      }),
    );
    bal.position.set(5.15 + bl * 0.34, 1.95 + (bl % 2) * 0.25, -3.5);
    amuseGroup.add(bal);
    melaBalloons.push(bal);
  }
  amuseGroup.add(toyCounter);

  // Giant Ferris Wheel (Badka Jhula)
  const wheelCenterY = 6.2;
  const wheelRadius = 4.6;
  for (const [lx, rx] of [
    [-0.95, 0.38],
    [0.95, -0.38],
  ]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 7.0, 8), darkMetal);
    leg.position.set(lx * 1.4, 3.2, 0);
    leg.rotation.z = rx;
    leg.castShadow = true;
    amuseGroup.add(leg);
  }
  const ferrisWheel = new THREE.Group();
  ferrisWheel.position.set(0, wheelCenterY, 0);
  const rim = new THREE.Mesh(
    new THREE.TorusGeometry(wheelRadius, 0.14, 10, 28),
    new THREE.MeshStandardMaterial({ color: 0xf43f5e, emissive: 0xe11d48, emissiveIntensity: 0.35 }),
  );
  rim.rotation.y = Math.PI / 2;
  ferrisWheel.add(rim);

  const gondolas: THREE.Group[] = [];
  const gondolaColors = [0xf59e0b, 0x3b82f6, 0x10b981, 0xec4899, 0x8b5cf6, 0x06b6d4, 0xef4444, 0x84cc16];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const spoke = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, wheelRadius * 2, 6), darkMetal);
    spoke.rotation.x = a;
    ferrisWheel.add(spoke);

    const gond = new THREE.Group();
    gond.position.set(0, Math.sin(a) * wheelRadius, Math.cos(a) * wheelRadius);
    const cabin = new THREE.Mesh(
      new THREE.BoxGeometry(0.95, 0.85, 0.95),
      new THREE.MeshStandardMaterial({ color: gondolaColors[i], roughness: 0.4 }),
    );
    cabin.position.y = -0.5;
    gond.add(cabin);
    ferrisWheel.add(gond);
    gondolas.push(gond);
  }
  const ferrisSeat0 = new THREE.Object3D();
  ferrisSeat0.position.set(0, -0.78, 0);
  gondolas[0].add(ferrisSeat0);
  const ferrisSeat4 = new THREE.Object3D();
  ferrisSeat4.position.set(0, -0.78, 0);
  gondolas[4].add(ferrisSeat4);
  amuseGroup.add(ferrisWheel);

  // Swinging Giant Dragon Jhula Ride (West Side of Mela Plaza)
  const dragonRide = new THREE.Group();
  dragonRide.position.set(-5.0, 0.12, -3.2);
  for (const [ax, az, rotX] of [
    [-1.1, -0.7, 0.25],
    [-1.1, 0.7, -0.25],
    [1.1, -0.7, 0.25],
    [1.1, 0.7, -0.25],
  ]) {
    const dLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.16, 4.9, 8), darkMetal);
    dLeg.position.set(ax, 2.35, az);
    dLeg.rotation.x = rotX;
    dLeg.castShadow = true;
    dragonRide.add(dLeg);
  }
  const dragonAxle = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 2.5, 10), darkMetal);
  dragonAxle.rotation.z = Math.PI / 2;
  dragonAxle.position.set(0, 4.65, 0);
  dragonRide.add(dragonAxle);

  const dragonSwing = new THREE.Group();
  dragonSwing.position.set(0, 4.65, 0);
  for (const sx of [-0.72, 0.72]) {
    const boom = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 3.65, 8), darkMetal);
    boom.position.set(sx, -1.82, 0);
    dragonSwing.add(boom);
  }

  // Dragon Boat Hull + Ornate Sculpted Dragon Head + Tail + Dual Rider Seats
  const dragonBoat = new THREE.Group();
  dragonBoat.position.set(0, -3.55, 0);
  const dHull = new THREE.Mesh(
    new THREE.BoxGeometry(1.3, 0.65, 3.2),
    new THREE.MeshStandardMaterial({ color: 0x059669, roughness: 0.42 }),
  );
  dHull.castShadow = true;
  const dTrim = new THREE.Mesh(
    new THREE.BoxGeometry(1.42, 0.18, 3.32),
    new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xca8a04, emissiveIntensity: 0.35 }),
  );
  dTrim.position.y = 0.28;
  const dHead = new THREE.Mesh(
    new THREE.ConeGeometry(0.62, 1.35, 8),
    new THREE.MeshStandardMaterial({ color: 0x10b981, emissive: 0x059669, emissiveIntensity: 0.3 }),
  );
  dHead.rotation.x = Math.PI / 2.2;
  dHead.position.set(0, 0.55, 2.0);
  const dHornL = new THREE.Mesh(
    new THREE.ConeGeometry(0.1, 0.55, 6),
    new THREE.MeshStandardMaterial({ color: 0xfbbf24 }),
  );
  dHornL.position.set(-0.24, 1.02, 1.65);
  dHornL.rotation.z = 0.35;
  const dHornR = dHornL.clone();
  dHornR.position.x = 0.24;
  dHornR.rotation.z = -0.35;
  const dEyeL = new THREE.Mesh(
    new THREE.SphereGeometry(0.1, 8, 8),
    new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 0.9 }),
  );
  dEyeL.position.set(-0.24, 0.72, 1.95);
  const dEyeR = dEyeL.clone();
  dEyeR.position.x = 0.24;
  const dTail = new THREE.Mesh(
    new THREE.ConeGeometry(0.45, 1.25, 6),
    new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.4 }),
  );
  dTail.rotation.x = -Math.PI / 3;
  dTail.position.set(0, 0.65, -1.9);

  dragonBoat.add(dHull, dTrim, dHead, dHornL, dHornR, dEyeL, dEyeR, dTail);
  const dragonSeat0 = new THREE.Object3D();
  dragonSeat0.position.set(0, 0.28, 0.55);
  const dragonSeat1 = new THREE.Object3D();
  dragonSeat1.position.set(0, 0.28, -0.55);
  dragonBoat.add(dragonSeat0, dragonSeat1);
  dragonSwing.add(dragonBoat);
  dragonRide.add(dragonSwing);
  amuseGroup.add(dragonRide);

  // Spinning Carousel Merry-Go-Round beside Ferris Wheel
  const carousel = new THREE.Group();
  carousel.position.set(4.5, 0.12, 3.6);
  const cBase = new THREE.Mesh(new THREE.CylinderGeometry(2.3, 2.4, 0.28, 18), woodMat);
  cBase.position.y = 0.14;
  const cPole = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 3.0, 10), darkMetal);
  cPole.position.y = 1.5;
  const cRoof = new THREE.Mesh(
    new THREE.ConeGeometry(2.55, 1.15, 12),
    new THREE.MeshStandardMaterial({ map: textures.awningStripe, roughness: 0.55 }),
  );
  cRoof.position.y = 3.2;
  carousel.add(cBase, cPole, cRoof);
  const carouselPonies: THREE.Mesh[] = [];
  for (let p = 0; p < 4; p++) {
    const ang = (p / 4) * Math.PI * 2;
    const pony = new THREE.Mesh(
      new THREE.BoxGeometry(0.45, 0.55, 0.85),
      new THREE.MeshStandardMaterial({ color: gondolaColors[p], roughness: 0.45 }),
    );
    pony.position.set(Math.cos(ang) * 1.45, 1.05, Math.sin(ang) * 1.45);
    pony.rotation.y = -ang;
    carousel.add(pony);
    carouselPonies.push(pony);
  }
  const carouselSeat0 = new THREE.Object3D();
  carouselSeat0.position.set(0, 0.25, 0);
  carouselPonies[0].add(carouselSeat0);

  amuseGroup.add(carousel);
  addHitbox(amuseGroup, 'amusement_park', 16, 9, 16, 0, 4.2, 0);
  extraLocationsGroup.add(amuseGroup);

  // =========================================================================
  // 3. GRAND CITY STADIUM (-34, 34): Floodlit Football Arena & Stands
  // =========================================================================
  const stadGroup = new THREE.Group();
  const sx = -34.0;
  const sz = 34.0;
  stadGroup.position.set(sx, groundHeightAt(sx, sz), sz);
  const pitch = new THREE.Mesh(
    new THREE.BoxGeometry(12.5, 0.12, 8.6),
    new THREE.MeshStandardMaterial({ color: 0x3b8c42, roughness: 0.88 }),
  );
  pitch.position.y = 0.06;
  pitch.receiveShadow = true;
  const centerCircle = new THREE.Mesh(
    new THREE.RingGeometry(1.15, 1.3, 24),
    new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide }),
  );
  centerCircle.rotation.x = -Math.PI / 2;
  centerCircle.position.y = 0.14;
  stadGroup.add(pitch, centerCircle);

  // Tiered Stands (North & South) + 4 Floodlight Towers
  const standMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.72 });
  for (const sSide of [-5.2, 5.2]) {
    const stand = new THREE.Mesh(new THREE.BoxGeometry(12.8, 2.2, 1.9), standMat);
    stand.position.set(0, 1.1, sSide);
    stand.castShadow = true;
    stadGroup.add(stand);
  }
  for (const [fx, fz] of [
    [-6.5, -5.8],
    [6.5, -5.8],
    [-6.5, 5.8],
    [6.5, 5.8],
  ]) {
    const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 7.2, 8), darkMetal);
    tower.position.set(fx, 3.6, fz);
    const bank = new THREE.Mesh(
      new THREE.BoxGeometry(1.2, 0.55, 0.3),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, emissive: 0xfff8dc, emissiveIntensity: 1.4 }),
    );
    bank.position.set(fx, 7.2, fz);
    stadGroup.add(tower, bank);
  }
  addHitbox(stadGroup, 'stadium', 14, 4, 12, 0, 2, 0);
  extraLocationsGroup.add(stadGroup);

  // =========================================================================
  // 4. MULTI-LEVEL PARKING BUILDING (2.5, -33.5)
  // =========================================================================
  const parkBldg = new THREE.Group();
  const px = 2.5;
  const pz = -33.5;
  parkBldg.position.set(px, groundHeightAt(px, pz), pz);
  for (const levelY of [0.1, 2.1, 4.1]) {
    const slab = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.22, 5.4), concreteMat);
    slab.position.y = levelY;
    slab.castShadow = true;
    slab.receiveShadow = true;
    parkBldg.add(slab);
  }
  for (const [cx, cz] of [
    [-3.1, -2.4],
    [3.1, -2.4],
    [-3.1, 2.4],
    [3.1, 2.4],
  ]) {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.32, 4.2, 0.32), darkMetal);
    col.position.set(cx, 2.1, cz);
    parkBldg.add(col);
  }
  const parkedCar = buildRoadVehicle('sedan', 0xef4444);
  parkedCar.group.position.set(-1.3, 2.22, 0);
  parkedCar.group.rotation.y = Math.PI * 0.5;
  parkBldg.add(parkedCar.group);
  addHitbox(parkBldg, 'parking_building', 7, 4.5, 6, 0, 2.2, 0);
  extraLocationsGroup.add(parkBldg);

  // =========================================================================
  // 5. HIGHWAY FLYOVER BRIDGE OVER RAIL TRACK (x=7.0, z=17..39) & UNDERPASS TUNNEL
  // =========================================================================
  const asphaltMat = new THREE.MeshStandardMaterial({
    map: textures.asphaltColor,
    bumpMap: textures.asphaltBump,
    bumpScale: 0.04,
    roughness: 0.72,
  });
  // Elevated Central Span over Railway Track (z: 23.5 .. 32.5, y = 3.7)
  const flyDeck = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.34, 9.4), asphaltMat);
  flyDeck.position.set(7.0, 3.65, 28.0);
  flyDeck.castShadow = true;
  flyDeck.receiveShadow = true;
  flyoverGroup.add(flyDeck);

  // Approach Ramps (South z=32.5..39.5, North z=16.5..23.5)
  const rampLen = Math.hypot(7.2, 3.65);
  const rampAngle = Math.atan2(3.65, 7.2);
  const northRamp = new THREE.Mesh(new THREE.BoxGeometry(4.3, 0.32, rampLen), asphaltMat);
  northRamp.position.set(7.0, 1.84, 20.0);
  northRamp.rotation.x = -rampAngle;
  northRamp.castShadow = true;
  northRamp.receiveShadow = true;

  const southRamp = new THREE.Mesh(new THREE.BoxGeometry(4.3, 0.32, rampLen), asphaltMat);
  southRamp.position.set(7.0, 1.84, 36.0);
  southRamp.rotation.x = rampAngle;
  southRamp.castShadow = true;
  southRamp.receiveShadow = true;
  flyoverGroup.add(northRamp, southRamp);

  // Concrete Flyover Support Piers flanking Railway Track
  for (const [pxPier, pzPier] of [
    [5.2, 24.5],
    [8.8, 24.5],
    [5.2, 31.5],
    [8.8, 31.5],
  ]) {
    const pier = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 3.65, 10), concreteMat);
    pier.position.set(pxPier, 1.82, pzPier);
    pier.castShadow = true;
    flyoverGroup.add(pier);
  }

  // City Underpass Arch Portal along West Boulevard (x = -26, z = -20.5)
  const underpassArch = new THREE.Mesh(
    new THREE.BoxGeometry(6.5, 3.2, 5.4),
    new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.85, wireframe: false }),
  );
  // Build clean open bridge overpass over East-West road at x = -28, z = -20.5
  underpassArch.scale.set(0.7, 0.14, 1.0);
  underpassArch.position.set(-28.0, 3.1, -20.5);
  for (const [ux, uz] of [
    [-30.0, -23.0],
    [-26.0, -23.0],
    [-30.0, -18.0],
    [-26.0, -18.0],
  ]) {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.45, 3.1, 0.45), concreteMat);
    col.position.set(ux, 1.55, uz);
    flyoverGroup.add(col);
  }
  flyoverGroup.add(underpassArch);

  // =========================================================================
  // 6. WHISPERING PINE & CHERRY FOREST (West Valley at (-32, -2))
  // =========================================================================
  const fCenterX = -32.0;
  const fCenterZ = -2.0;
  const pineGreenA = new THREE.MeshStandardMaterial({ color: 0x2f6b3c, roughness: 0.85 });
  const pineGreenB = new THREE.MeshStandardMaterial({ color: 0x46894a, roughness: 0.85 });
  const barkMat = new THREE.MeshStandardMaterial({ color: 0x6b4b32, roughness: 0.92 });
  let seed = 771122;
  const fRand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < 26; i++) {
    const fx = fCenterX + (fRand() - 0.5) * 14;
    const fz = fCenterZ + (fRand() - 0.5) * 13;
    const gy = groundHeightAt(fx, fz);
    const sc = 0.85 + fRand() * 0.65;
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.16 * sc, 0.24 * sc, 2.2 * sc, 7), barkMat);
    trunk.position.set(fx, gy + 1.1 * sc, fz);
    trunk.castShadow = true;
    const cone1 = new THREE.Mesh(new THREE.ConeGeometry(1.45 * sc, 2.6 * sc, 7), i % 3 === 0 ? pineGreenB : pineGreenA);
    cone1.position.set(fx, gy + 2.7 * sc, fz);
    cone1.castShadow = true;
    const cone2 = new THREE.Mesh(new THREE.ConeGeometry(1.05 * sc, 2.0 * sc, 7), pineGreenB);
    cone2.position.set(fx, gy + 4.0 * sc, fz);
    forestGroup.add(trunk, cone1, cone2);
  }
  // Wooden Forest Entrance Arch + Campfire Log
  const fArchL = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 3.0, 8), woodMat);
  fArchL.position.set(-25.8, groundHeightAt(-25.8, 0.4) + 1.5, 0.4);
  const fArchR = fArchL.clone();
  fArchR.position.set(-25.8, groundHeightAt(-25.8, -2.4) + 1.5, -2.4);
  const fBeam = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.38, 3.2), woodMat);
  fBeam.position.set(-25.8, groundHeightAt(-25.8, -1.0) + 2.95, -1.0);
  forestGroup.add(fArchL, fArchR, fBeam);
  addHitbox(forestGroup, 'forest', 12, 5, 12, fCenterX, 2, fCenterZ);

  // =========================================================================
  // 7. CHAMPIONSHIP 3D BOXING RING ARENA (-10.5, 0, 12.5)
  // =========================================================================
  const boxingGroup = new THREE.Group();
  const bxGy = groundHeightAt(-10.5, 12.5);
  boxingGroup.position.set(-10.5, bxGy, 12.5);

  const ringBase = new THREE.Mesh(
    new THREE.BoxGeometry(5.0, 0.44, 5.0),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.72 }),
  );
  ringBase.position.y = 0.22;
  ringBase.castShadow = true;
  ringBase.receiveShadow = true;

  const ringMatCanvas = new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.65 });
  const ringCanvas = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.06, 4.4), ringMatCanvas);
  ringCanvas.position.y = 0.46;
  ringCanvas.receiveShadow = true;

  const ringCenterLogo = new THREE.Mesh(
    new THREE.RingGeometry(0.65, 0.95, 24),
    new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.45, side: THREE.DoubleSide }),
  );
  ringCenterLogo.rotation.x = -Math.PI / 2;
  ringCenterLogo.position.y = 0.495;

  const ringSteps = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.22, 0.55), woodMat);
  ringSteps.position.set(0, 0.11, 2.72);
  boxingGroup.add(ringBase, ringCanvas, ringCenterLogo, ringSteps);

  // 4 Corner Posts & Turnbuckles + 3 Rope Tiers
  const corners: Array<[number, number, number]> = [
    [-2.05, -2.05, 0xdc2626], // Red corner
    [2.05, 2.05, 0x2563eb],   // Blue corner
    [-2.05, 2.05, 0xf8fafc],  // White neutral
    [2.05, -2.05, 0xf8fafc],  // White neutral
  ];
  for (const [cx, cz, padCol] of corners) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 1.55, 10), darkMetal);
    post.position.set(cx, 1.18, cz);
    post.castShadow = true;
    const pad = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.11, 0.95, 10),
      new THREE.MeshStandardMaterial({ color: padCol, roughness: 0.42 }),
    );
    pad.position.set(cx, 1.12, cz);
    boxingGroup.add(post, pad);
  }
  const ropeColors = [0xdc2626, 0xf8fafc, 0x2563eb];
  const ropeHeights = [0.85, 1.18, 1.50];
  for (let tier = 0; tier < 3; tier++) {
    const rMat = new THREE.MeshStandardMaterial({ color: ropeColors[tier], roughness: 0.5 });
    const ry = ropeHeights[tier];
    const rFront = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 4.1, 8), rMat);
    rFront.rotation.z = Math.PI / 2;
    rFront.position.set(0, ry, 2.05);
    const rBack = rFront.clone();
    rBack.position.set(0, ry, -2.05);
    const rLeft = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 4.1, 8), rMat);
    rLeft.rotation.x = Math.PI / 2;
    rLeft.position.set(-2.05, ry, 0);
    const rRight = rLeft.clone();
    rRight.position.set(2.05, ry, 0);
    boxingGroup.add(rFront, rBack, rLeft, rRight);
  }

  // Glowing Overhead Ring Truss Sign
  const ringSign = new THREE.Mesh(
    new THREE.BoxGeometry(2.6, 0.48, 0.25),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, emissive: 0xf97316, emissiveIntensity: 0.42 }),
  );
  ringSign.position.set(0, 2.95, -2.15);
  const signPostL = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.7, 8), darkMetal);
  signPostL.position.set(-1.35, 1.75, -2.15);
  const signPostR = signPostL.clone();
  signPostR.position.set(1.35, 1.75, -2.15);
  boxingGroup.add(ringSign, signPostL, signPostR);
  addHitbox(boxingGroup, 'boxing_ring', 5.2, 3.0, 5.2, 0, 1.5, 0);
  extraLocationsGroup.add(boxingGroup);

  // =========================================================================
  // 8. TURBO RACING CIRCUIT & ANIMATED RACE CARS (29.5, 0, 14.5)
  // =========================================================================
  const raceGroup = new THREE.Group();
  const rtGy = groundHeightAt(29.5, 14.5);
  raceGroup.position.set(29.5, rtGy + 0.04, 14.5);

  const trackRoad = new THREE.Mesh(
    new THREE.RingGeometry(4.4, 8.2, 48),
    new THREE.MeshStandardMaterial({
      map: textures.asphaltColor,
      bumpMap: textures.asphaltBump,
      bumpScale: 0.03,
      roughness: 0.72,
      side: THREE.DoubleSide,
    }),
  );
  trackRoad.rotation.x = -Math.PI / 2;
  trackRoad.scale.set(1.18, 0.85, 1);
  trackRoad.receiveShadow = true;

  const innerCurb = new THREE.Mesh(
    new THREE.RingGeometry(4.15, 4.45, 48),
    new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.6, side: THREE.DoubleSide }),
  );
  innerCurb.rotation.x = -Math.PI / 2;
  innerCurb.position.y = 0.01;
  innerCurb.scale.set(1.18, 0.85, 1);

  const outerCurb = new THREE.Mesh(
    new THREE.RingGeometry(8.15, 8.45, 48),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.6, side: THREE.DoubleSide }),
  );
  outerCurb.rotation.x = -Math.PI / 2;
  outerCurb.position.y = 0.01;
  outerCurb.scale.set(1.18, 0.85, 1);

  // Start/Finish Gantry Arch on South straight
  const gantryPillarL = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 3.2, 10), darkMetal);
  gantryPillarL.position.set(-0.2, 1.6, 3.7);
  const gantryPillarR = gantryPillarL.clone();
  gantryPillarR.position.set(-0.2, 1.6, 7.2);
  const gantryBanner = new THREE.Mesh(
    new THREE.BoxGeometry(0.42, 0.65, 3.8),
    new THREE.MeshStandardMaterial({ color: 0x111827, emissive: 0x22c55e, emissiveIntensity: 0.45 }),
  );
  gantryBanner.position.set(-0.2, 3.05, 5.45);
  raceGroup.add(trackRoad, innerCurb, outerCurb, gantryPillarL, gantryPillarR, gantryBanner);

  // 2 Live Turbo Race Cars zooming around the circuit
  const raceCarA = buildRoadVehicle('sports', 0xef4444);
  const raceCarB = buildRoadVehicle('ev', 0x38bdf8);
  raceGroup.add(raceCarA.group, raceCarB.group);

  addHitbox(raceGroup, 'race_track', 18, 2.5, 14, 0, 1.2, 0);
  extraLocationsGroup.add(raceGroup);

  worldGroup.add(extraLocationsGroup, flyoverGroup, forestGroup);

  const update = (elapsed: number, dt: number) => {
    // 1. Rotate Ferris Wheel smoothly while keeping passenger gondolas upright
    ferrisWheel.rotation.x += dt * 0.28;
    for (const gond of gondolas) {
      gond.rotation.x = -ferrisWheel.rotation.x;
    }

    // 1b. Swing Dragon Jhula thrillingly back & forth and bob Mela balloons
    dragonSwing.rotation.x = Math.sin(elapsed * 1.45) * 0.68;
    for (let i = 0; i < melaBalloons.length; i++) {
      melaBalloons[i].position.y = 1.98 + (i % 2) * 0.24 + Math.sin(elapsed * 2.2 + i) * 0.08;
    }

    // 2. Spin Amusement Park Carousel & gently gallop ponies
    carousel.rotation.y += dt * 0.72;
    for (let p = 0; p < carouselPonies.length; p++) {
      carouselPonies[p].position.y = 1.05 + Math.sin(elapsed * 3.1 + p * 1.5) * 0.14;
    }

    // 3. Animate Mall Glass Elevator Cab up and down smoothly
    elevatorCab.position.y = 2.05 + Math.sin(elapsed * 0.7) * 1.15;

    // 4. Animate 2 Turbo Race Cars on oval circuit (radius ~6.2 * oval scale)
    const rxOuter = 7.45;
    const rzOuter = 5.4;
    const rxInner = 6.1;
    const rzInner = 4.4;
    const a1 = elapsed * 1.15;
    const a2 = elapsed * 1.28 + Math.PI;

    const x1 = Math.cos(a1) * rxOuter;
    const z1 = Math.sin(a1) * rzOuter;
    raceCarA.group.position.set(x1, 0.04, z1);
    raceCarA.group.rotation.y = Math.atan2(-Math.sin(a1) * rxOuter, Math.cos(a1) * rzOuter);
    for (const w of raceCarA.wheels) w.rotation.x += dt * 14;

    const x2 = Math.cos(a2) * rxInner;
    const z2 = Math.sin(a2) * rzInner;
    raceCarB.group.position.set(x2, 0.04, z2);
    raceCarB.group.rotation.y = Math.atan2(-Math.sin(a2) * rxInner, Math.cos(a2) * rzInner);
    for (const w of raceCarB.wheels) w.rotation.x += dt * 15;
  };

  const getMelaSeatPose = (slotIndex: number, outPos: THREE.Vector3): number => {
    amuseGroup.updateMatrixWorld(true);
    if (slotIndex === 0) {
      ferrisSeat0.getWorldPosition(outPos);
      return 0;
    }
    if (slotIndex === 1) {
      ferrisSeat4.getWorldPosition(outPos);
      return Math.PI;
    }
    if (slotIndex === 2) {
      dragonSeat0.getWorldPosition(outPos);
      return 0;
    }
    if (slotIndex === 3) {
      dragonSeat1.getWorldPosition(outPos);
      return Math.PI;
    }
    carouselSeat0.getWorldPosition(outPos);
    return -carousel.rotation.y;
  };

  return { extraLocationsGroup, flyoverGroup, forestGroup, update, getMelaSeatPose };
}
