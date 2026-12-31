import * as THREE from 'three';

export interface MovingRoadVehicle {
  group: THREE.Group;
  wheels: THREE.Mesh[];
  frontWheels?: THREE.Mesh[];
  headlights: THREE.Mesh[];
  indicatorMats?: THREE.MeshStandardMaterial[];
  emergencyMats?: THREE.MeshStandardMaterial[];
  kind: 'road' | 'train' | 'boat';
  variant?: VehicleVariant;
  pathRadiusX: number;
  pathRadiusZ: number;
  centerX: number;
  centerZ: number;
  phase: number;
  speed: number;
}

export type VehicleVariant =
  | 'sports'
  | 'luxury'
  | 'suv'
  | 'ev'
  | 'sedan'
  | 'police'
  | 'ambulance'
  | 'bus'
  | 'truck'
  | 'tractor'
  | 'moto'
  | 'scooter'
  | 'bicycle';

export function buildRoadVehicle(
  variant: VehicleVariant,
  bodyColorHex: number,
): {
  group: THREE.Group;
  wheels: THREE.Mesh[];
  frontWheels: THREE.Mesh[];
  headlights: THREE.Mesh[];
  taillightMats: THREE.MeshStandardMaterial[];
  indicatorMats: THREE.MeshStandardMaterial[];
  emergencyMats: THREE.MeshStandardMaterial[];
  headlightBeams: THREE.Group;
  nitroFlames: THREE.Mesh[];
} {
  const g = new THREE.Group();
  const effectiveHex =
    variant === 'police' ? 0x1e293b : variant === 'ambulance' ? 0xf8fafc : bodyColorHex;
  const paintMat = new THREE.MeshPhysicalMaterial({
    color: effectiveHex,
    roughness: 0.18,
    metalness: 0.52,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x99d1ef,
    roughness: 0.06,
    metalness: 0.35,
    clearcoat: 1.0,
  });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x202226, roughness: 0.65, metalness: 0.15 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.88, roughness: 0.16 });
  const headlightMat = new THREE.MeshStandardMaterial({
    color: 0xfff8dc,
    emissive: 0xffe699,
    emissiveIntensity: 0.5,
    roughness: 0.12,
  });
  const tailMat = new THREE.MeshStandardMaterial({
    color: 0xff4d4f,
    emissive: 0xff2b2b,
    emissiveIntensity: 0.65,
  });
  const amberIndicatorMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.15,
  });

  const wheels: THREE.Mesh[] = [];
  const frontWheels: THREE.Mesh[] = [];
  const headlights: THREE.Mesh[] = [];
  const taillightMats: THREE.MeshStandardMaterial[] = [];
  const indicatorMats: THREE.MeshStandardMaterial[] = [];
  const emergencyMats: THREE.MeshStandardMaterial[] = [];
  const headlightBeams = new THREE.Group();
  headlightBeams.visible = false;
  const nitroFlames: THREE.Mesh[] = [];

  if (variant === 'bicycle') {
    const frameBar = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 1.05, 8), paintMat);
    frameBar.rotation.x = Math.PI / 2;
    frameBar.position.set(0, 0.56, 0);
    const seatPost = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.52, 8), chromeMat);
    seatPost.position.set(0, 0.62, -0.22);
    const saddle = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.07, 0.28), trimMat);
    saddle.position.set(0, 0.88, -0.24);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.55, 8), chromeMat);
    stem.position.set(0, 0.68, 0.38);
    stem.rotation.x = -0.22;
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.04, 0.04), trimMat);
    bar.position.set(0, 0.94, 0.44);
    const hl = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), headlightMat.clone());
    hl.position.set(0, 0.84, 0.52);
    g.add(frameBar, seatPost, saddle, stem, bar, hl);
    headlights.push(hl);

    const wGeo = new THREE.TorusGeometry(0.28, 0.045, 8, 18);
    wGeo.rotateY(Math.PI / 2);
    for (let idx = 0; idx < 2; idx++) {
      const wz = idx === 0 ? 0.52 : -0.5;
      const w = new THREE.Mesh(wGeo, trimMat);
      w.position.set(0, 0.3, wz);
      w.castShadow = true;
      g.add(w);
      wheels.push(w);
      if (idx === 0) frontWheels.push(w);
    }
    return {
      group: g,
      wheels,
      frontWheels,
      headlights,
      taillightMats,
      indicatorMats,
      emergencyMats,
      headlightBeams,
      nitroFlames,
    };
  }

  if (variant === 'moto' || variant === 'scooter') {
    const isScooter = variant === 'scooter';
    const frame = new THREE.Mesh(
      new THREE.BoxGeometry(isScooter ? 0.38 : 0.32, isScooter ? 0.36 : 0.42, isScooter ? 1.25 : 1.38),
      paintMat,
    );
    frame.position.y = isScooter ? 0.42 : 0.52;
    frame.castShadow = true;
    const tank = new THREE.Mesh(
      new THREE.BoxGeometry(isScooter ? 0.42 : 0.36, isScooter ? 0.48 : 0.22, isScooter ? 0.28 : 0.52),
      paintMat,
    );
    tank.position.set(0, isScooter ? 0.65 : 0.78, isScooter ? 0.42 : 0.18);
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.14, 0.58), trimMat);
    seat.position.set(0, isScooter ? 0.68 : 0.76, -0.2);
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.05, 0.05), chromeMat);
    bar.position.set(0, 0.94, 0.44);
    const fork = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.65, 8), chromeMat);
    fork.position.set(0, 0.62, 0.48);
    fork.rotation.x = -0.3;
    const hl = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), headlightMat.clone());
    hl.position.set(0, 0.8, 0.64);
    g.add(frame, tank, seat, bar, fork, hl);
    headlights.push(hl);

    const wRadius = isScooter ? 0.22 : 0.28;
    const wGeo = new THREE.CylinderGeometry(wRadius, wRadius, 0.15, 16);
    wGeo.rotateZ(Math.PI / 2);
    const rimGeo = new THREE.CylinderGeometry(wRadius * 0.58, wRadius * 0.58, 0.16, 12);
    rimGeo.rotateZ(Math.PI / 2);
    for (let idx = 0; idx < 2; idx++) {
      const wz = idx === 0 ? 0.54 : -0.52;
      const w = new THREE.Mesh(wGeo, trimMat);
      w.position.set(0, wRadius, wz);
      w.castShadow = true;
      w.add(new THREE.Mesh(rimGeo, chromeMat));
      g.add(w);
      wheels.push(w);
      if (idx === 0) frontWheels.push(w);
    }
    return {
      group: g,
      wheels,
      frontWheels,
      headlights,
      taillightMats,
      indicatorMats,
      emergencyMats,
      headlightBeams,
      nitroFlames,
    };
  }

  if (variant === 'tractor') {
    const rimYellowMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.38, metalness: 0.25 });
    const rubberLugMat = new THREE.MeshStandardMaterial({ color: 0x1c1e22, roughness: 0.85, metalness: 0.05 });
    const seatCushionMat = new THREE.MeshStandardMaterial({ color: 0x2f2622, roughness: 0.78 });

    // Steel chassis backbone & front heavy bumper weight
    const chassisBeam = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.24, 2.35), trimMat);
    chassisBeam.position.set(0, 0.56, 0.05);
    chassisBeam.castShadow = true;
    const frontWeight = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.26, 0.22), trimMat);
    frontWeight.position.set(0, 0.52, 1.32);
    g.add(chassisBeam, frontWeight);

    // Sculpted Tractor Engine Hood + Sloped Grille + Farm Emblem
    const engineHood = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.56, 1.28), paintMat);
    engineHood.position.set(0, 0.96, 0.56);
    engineHood.castShadow = true;
    const hoodTop = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.08, 1.24), paintMat);
    hoodTop.position.set(0, 1.26, 0.55);
    const grilleMesh = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.42, 0.06), chromeMat);
    grilleMesh.position.set(0, 0.94, 1.21);
    const badgeStrip = new THREE.Mesh(
      new THREE.BoxGeometry(0.79, 0.07, 1.18),
      new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.35 }),
    );
    badgeStrip.position.set(0, 0.98, 0.56);
    g.add(engineHood, hoodTop, grilleMesh, badgeStrip);

    // Vertical Diesel Exhaust Stack with Rain Flap & Air Filter Canister
    const muffler = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.38, 10), trimMat);
    muffler.position.set(0.32, 1.44, 0.72);
    const exhaustPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.048, 0.65, 10), chromeMat);
    exhaustPipe.position.set(0.32, 1.72, 0.72);
    const pipeTip = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.14, 8), trimMat);
    pipeTip.position.set(0.32, 2.02, 0.68);
    pipeTip.rotation.x = -0.45;
    const airCan = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.24, 10), trimMat);
    airCan.position.set(-0.34, 1.32, 0.66);
    g.add(muffler, exhaustPipe, pipeTip, airCan);

    // Operator Platform, Steering Column, Wheel, Seat & Heavy Mudguard Fenders
    const deck = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.1, 0.95), trimMat);
    deck.position.set(0, 0.68, -0.46);
    const rearHousing = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.42, 0.78), trimMat);
    rearHousing.position.set(0, 0.58, -0.78);
    const seatBase = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.12, 0.46), seatCushionMat);
    seatBase.position.set(0, 1.02, -0.68);
    const seatBack = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.38, 0.1), seatCushionMat);
    seatBack.position.set(0, 1.24, -0.89);
    seatBack.rotation.x = -0.15;
    const steerCol = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.52, 8), trimMat);
    steerCol.position.set(0, 1.16, -0.14);
    steerCol.rotation.x = -0.42;
    const steerWheel = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.025, 8, 16), trimMat);
    steerWheel.position.set(0, 1.38, -0.25);
    steerWheel.rotation.x = Math.PI * 0.34;
    const gearStick = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.02, 0.34, 6), chromeMat);
    gearStick.position.set(0.18, 0.92, -0.28);
    gearStick.rotation.x = 0.2;
    g.add(deck, rearHousing, seatBase, seatBack, steerCol, steerWheel, gearStick);

    // Wide Arched Rear Wheel Fenders + ROPS Canopy Frame
    for (const fx of [-0.74, 0.74]) {
      const fenderTop = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.08, 0.95), paintMat);
      fenderTop.position.set(fx, 1.28, -0.76);
      fenderTop.castShadow = true;
      const fenderBack = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.45, 0.08), paintMat);
      fenderBack.position.set(fx, 1.08, -1.24);
      fenderBack.rotation.x = 0.22;
      const ropsPost = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1.05, 8), trimMat);
      ropsPost.position.set(fx * 0.72, 1.76, -0.96);
      g.add(fenderTop, fenderBack, ropsPost);
    }
    const canopyRoof = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.09, 1.25), paintMat);
    canopyRoof.position.set(0, 2.28, -0.62);
    canopyRoof.castShadow = true;
    const canopyTrim = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.05, 1.29), rimYellowMat);
    canopyTrim.position.set(0, 2.24, -0.62);
    const hitchBar = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.07, 0.28), trimMat);
    hitchBar.position.set(0, 0.42, -1.32);
    g.add(canopyRoof, canopyTrim, hitchBar);

    // Tractor Headlights, Work Lights & Rear Taillights
    for (const sx of [-0.46, 0.46]) {
      const hl = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.12, 10), headlightMat.clone());
      hl.rotation.x = Math.PI / 2;
      hl.position.set(sx, 0.96, 1.24);
      g.add(hl);
      headlights.push(hl);

      const tlMatInst = tailMat.clone();
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.09, 0.06), tlMatInst);
      tl.position.set(sx * 1.6, 1.22, -1.25);
      g.add(tl);
      taillightMats.push(tlMatInst);

      const indMatInst = amberIndicatorMat.clone();
      const ind = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.08, 0.06), indMatInst);
      ind.position.set(sx * 1.6, 1.32, -1.24);
      g.add(ind);
      indicatorMats.push(indMatInst);

      const beam = new THREE.Mesh(
        new THREE.ConeGeometry(1.1, 5.2, 12, 1, true),
        new THREE.MeshBasicMaterial({
          color: 0xfff3c4,
          transparent: true,
          opacity: 0.14,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          side: THREE.DoubleSide,
        }),
      );
      beam.rotation.x = -Math.PI / 2 + 0.1;
      beam.position.set(sx, 0.72, 3.85);
      headlightBeams.add(beam);
    }
    g.add(headlightBeams);

    // Front Axle + Steered Small Front Tires
    const frontAxle = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.09, 0.1), trimMat);
    frontAxle.position.set(0, 0.34, 0.96);
    g.add(frontAxle);

    const fTireGeo = new THREE.CylinderGeometry(0.34, 0.34, 0.22, 16);
    fTireGeo.rotateZ(Math.PI / 2);
    const fHubGeo = new THREE.CylinderGeometry(0.19, 0.19, 0.24, 12);
    fHubGeo.rotateZ(Math.PI / 2);
    for (const fx of [-0.72, 0.72]) {
      const fw = new THREE.Mesh(fTireGeo, rubberLugMat);
      fw.position.set(fx, 0.34, 0.96);
      fw.castShadow = true;
      fw.add(new THREE.Mesh(fHubGeo, rimYellowMat));
      g.add(fw);
      wheels.push(fw);
      frontWheels.push(fw);
    }

    // Massive Ribbed / Lugged Rear Tractor Tires
    const rTireGeo = new THREE.CylinderGeometry(0.62, 0.62, 0.38, 22);
    rTireGeo.rotateZ(Math.PI / 2);
    const rHubGeo = new THREE.CylinderGeometry(0.34, 0.34, 0.4, 14);
    rHubGeo.rotateZ(Math.PI / 2);
    const lugGeo = new THREE.BoxGeometry(0.39, 0.07, 0.12);
    for (const rx of [-0.76, 0.76]) {
      const rw = new THREE.Mesh(rTireGeo, rubberLugMat);
      rw.position.set(rx, 0.62, -0.78);
      rw.castShadow = true;
      rw.add(new THREE.Mesh(rHubGeo, rimYellowMat));
      for (let l = 0; l < 12; l++) {
        const ang = (l / 12) * Math.PI * 2;
        const lug = new THREE.Mesh(lugGeo, rubberLugMat);
        lug.position.set(0, Math.cos(ang) * 0.61, Math.sin(ang) * 0.61);
        lug.rotation.x = ang;
        rw.add(lug);
      }
      g.add(rw);
      wheels.push(rw);
    }

    return {
      group: g,
      wheels,
      frontWheels,
      headlights,
      taillightMats,
      indicatorMats,
      emergencyMats,
      headlightBeams,
      nitroFlames,
    };
  }

  const isBus = variant === 'bus';
  const isTruck = variant === 'truck';
  const isAmbulance = variant === 'ambulance';
  const isPolice = variant === 'police';
  const isSuv = variant === 'suv';
  const isSports = variant === 'sports';

  const bodyW = isBus || isTruck || isAmbulance ? 1.88 : 1.56;
  const bodyH = isBus ? 1.85 : isAmbulance ? 1.28 : isTruck ? 0.92 : isSuv ? 0.72 : 0.52;
  const bodyL = isBus ? 5.3 : isTruck ? 4.45 : isAmbulance ? 3.85 : 3.08;

  const chassis = new THREE.Mesh(new THREE.BoxGeometry(bodyW, bodyH, bodyL), paintMat);
  chassis.position.y = 0.29 + bodyH * 0.5;
  chassis.castShadow = true;
  chassis.receiveShadow = true;
  g.add(chassis);

  // Police white doors / Ambulance red medical stripe
  if (isPolice) {
    const whiteBand = new THREE.Mesh(
      new THREE.BoxGeometry(bodyW + 0.04, bodyH * 0.85, 1.35),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.3 }),
    );
    whiteBand.position.set(0, 0.29 + bodyH * 0.5, 0);
    g.add(whiteBand);
  } else if (isAmbulance) {
    const redStripe = new THREE.Mesh(
      new THREE.BoxGeometry(bodyW + 0.05, 0.22, bodyL + 0.02),
      new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.35 }),
    );
    redStripe.position.set(0, 0.82, 0);
    g.add(redStripe);
  }

  // Front & rear bumpers + metallic radiator grille + dual exhausts
  const frontZ = bodyL * 0.5;
  const frontBumper = new THREE.Mesh(new THREE.BoxGeometry(bodyW + 0.06, 0.18, 0.14), trimMat);
  frontBumper.position.set(0, 0.34, frontZ + 0.02);
  const rearBumper = new THREE.Mesh(new THREE.BoxGeometry(bodyW + 0.06, 0.18, 0.14), trimMat);
  rearBumper.position.set(0, 0.34, -frontZ - 0.02);
  const grille = new THREE.Mesh(new THREE.BoxGeometry(bodyW * 0.44, 0.2, 0.06), chromeMat);
  grille.position.set(0, 0.5, frontZ + 0.02);
  const plateFront = new THREE.Mesh(
    new THREE.BoxGeometry(0.36, 0.1, 0.02),
    new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.4 }),
  );
  plateFront.position.set(0, 0.34, frontZ + 0.095);
  const plateRear = plateFront.clone();
  plateRear.position.set(0, 0.35, -frontZ - 0.095);
  g.add(frontBumper, rearBumper, grille, plateFront, plateRear);

  if (!isBus) {
    const flameMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    for (const ex of [-bodyW * 0.28, bodyW * 0.28]) {
      const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.22, 8), chromeMat);
      pipe.rotation.x = Math.PI / 2;
      pipe.position.set(ex, 0.26, -frontZ - 0.06);
      g.add(pipe);
      if (isSports || isPolice) {
        const flame = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.68, 8), flameMat);
        flame.rotation.x = -Math.PI / 2;
        flame.position.set(ex, 0.26, -frontZ - 0.48);
        flame.visible = false;
        g.add(flame);
        nitroFlames.push(flame);
      }
    }
  }

  if (isBus) {
    const winStrip = new THREE.Mesh(new THREE.BoxGeometry(bodyW + 0.04, 0.68, bodyL - 0.5), glassMat);
    winStrip.position.set(0, 1.52, 0.05);
    const roofAc = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.18, 2.2), chromeMat);
    roofAc.position.set(0, 2.24, 0);
    g.add(winStrip, roofAc);
  } else if (isAmbulance) {
    const wind = new THREE.Mesh(new THREE.BoxGeometry(bodyW - 0.14, 0.55, 0.9), glassMat);
    wind.position.set(0, 1.25, frontZ - 0.45);
    g.add(wind);
  } else if (isTruck) {
    const cargo = new THREE.Mesh(
      new THREE.BoxGeometry(bodyW + 0.08, 1.55, 2.75),
      new THREE.MeshStandardMaterial({ color: 0xf4f1ea, roughness: 0.55 }),
    );
    cargo.position.set(0, 1.48, -0.75);
    cargo.castShadow = true;
    const cab = new THREE.Mesh(new THREE.BoxGeometry(bodyW - 0.08, 0.85, 1.25), paintMat);
    cab.position.set(0, 1.38, 1.4);
    const wind = new THREE.Mesh(new THREE.BoxGeometry(bodyW - 0.14, 0.45, 1.28), glassMat);
    wind.position.set(0, 1.48, 1.42);
    g.add(cargo, cab, wind);
  } else {
    const cabinH = isSports ? 0.4 : isSuv ? 0.62 : 0.48;
    const cabinL = isSuv ? 1.98 : 1.58;
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(bodyW - 0.22, cabinH, cabinL), paintMat);
    cabin.position.set(0, 0.29 + bodyH + cabinH * 0.45, isSuv ? -0.15 : -0.12);
    cabin.castShadow = true;
    const wind = new THREE.Mesh(new THREE.BoxGeometry(bodyW - 0.28, cabinH * 0.72, cabinL + 0.05), glassMat);
    wind.position.copy(cabin.position);
    g.add(cabin, wind);

    // Side mirrors
    for (const mx of [-(bodyW * 0.5 + 0.05), bodyW * 0.5 + 0.05]) {
      const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.08, 0.14), trimMat);
      mirror.position.set(mx, 0.29 + bodyH + 0.08, 0.42);
      g.add(mirror);
    }

    if (isSports) {
      const spoiler = new THREE.Mesh(new THREE.BoxGeometry(bodyW - 0.08, 0.07, 0.28), trimMat);
      spoiler.position.set(0, 0.29 + bodyH + 0.2, -bodyL * 0.44);
      const strutL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.18, 0.1), trimMat);
      strutL.position.set(-0.36, 0.29 + bodyH + 0.1, -bodyL * 0.44);
      const strutR = strutL.clone();
      strutR.position.x = 0.36;
      g.add(spoiler, strutL, strutR);
    } else if (isSuv) {
      for (const rx of [-0.46, 0.46]) {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 1.55), chromeMat);
        rail.position.set(rx, 0.29 + bodyH + cabinH * 0.92, -0.15);
        g.add(rail);
      }
    }
  }

  // Police / Ambulance rooftop flashing emergency lightbar
  if (isPolice || isAmbulance) {
    const barY = isAmbulance ? 1.66 : 1.38;
    const redBeacon = new THREE.MeshStandardMaterial({
      color: 0xff2222,
      emissive: 0xff1111,
      emissiveIntensity: 1.8,
    });
    const blueBeacon = new THREE.MeshStandardMaterial({
      color: 0x3b82f6,
      emissive: 0x2563eb,
      emissiveIntensity: 1.8,
    });
    const barL = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.14, 0.24), redBeacon);
    barL.position.set(-0.24, barY, isAmbulance ? 0.6 : -0.1);
    const barR = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.14, 0.24), blueBeacon);
    barR.position.set(0.24, barY, isAmbulance ? 0.6 : -0.1);
    g.add(barL, barR);
    emergencyMats.push(redBeacon, blueBeacon);
  }

  for (const sx of [-bodyW * 0.34, bodyW * 0.34]) {
    const hl = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), headlightMat.clone());
    hl.scale.set(1.15, 0.72, 0.4);
    hl.position.set(sx, 0.56, frontZ + 0.01);
    g.add(hl);
    headlights.push(hl);

    const tlMatInst = tailMat.clone();
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.11, 0.06), tlMatInst);
    tl.position.set(sx, 0.58, -frontZ - 0.01);
    g.add(tl);
    taillightMats.push(tlMatInst);

    const indMatInst = amberIndicatorMat.clone();
    const indFront = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.09, 0.05), indMatInst);
    indFront.position.set(sx * 1.25, 0.52, frontZ + 0.02);
    const indRear = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.09, 0.05), indMatInst);
    indRear.position.set(sx * 1.25, 0.52, -frontZ - 0.02);
    g.add(indFront, indRear);
    indicatorMats.push(indMatInst);

    if (isSports || isPolice || isLuxuryOrEv(variant)) {
      const beam = new THREE.Mesh(
        new THREE.ConeGeometry(1.15, 5.4, 12, 1, true),
        new THREE.MeshBasicMaterial({
          color: 0xfff3c4,
          transparent: true,
          opacity: 0.13,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          side: THREE.DoubleSide,
        }),
      );
      beam.rotation.x = -Math.PI / 2 + 0.08;
      beam.position.set(sx, 0.45, frontZ + 2.75);
      headlightBeams.add(beam);
    }
  }
  g.add(headlightBeams);

  const wheelRadius = isBus || isTruck ? 0.38 : 0.29;
  const tireGeo = new THREE.CylinderGeometry(wheelRadius, wheelRadius, 0.23, 16);
  tireGeo.rotateZ(Math.PI / 2);
  const hubGeo = new THREE.CylinderGeometry(wheelRadius * 0.58, wheelRadius * 0.58, 0.245, 12);
  hubGeo.rotateZ(Math.PI / 2);

  const zWheel = bodyL * 0.33;
  const xWheel = bodyW * 0.5;
  for (const [wx, wz, isFront] of [
    [-xWheel, zWheel, true],
    [xWheel, zWheel, true],
    [-xWheel, -zWheel, false],
    [xWheel, -zWheel, false],
  ] as const) {
    const wheel = new THREE.Mesh(tireGeo, trimMat);
    wheel.position.set(wx, wheelRadius, wz);
    wheel.castShadow = true;
    wheel.add(new THREE.Mesh(hubGeo, chromeMat));
    g.add(wheel);
    wheels.push(wheel);
    if (isFront) frontWheels.push(wheel);
  }

  return {
    group: g,
    wheels,
    frontWheels,
    headlights,
    taillightMats,
    indicatorMats,
    emergencyMats,
    headlightBeams,
    nitroFlames,
  };
}

function isLuxuryOrEv(v: VehicleVariant): boolean {
  return v === 'luxury' || v === 'ev' || v === 'suv' || v === 'sedan';
}

export function buildExpressTrain(): {
  group: THREE.Group;
  wheels: THREE.Mesh[];
  headlights: THREE.Mesh[];
} {
  const train = new THREE.Group();
  const bodyMat = new THREE.MeshPhysicalMaterial({
    color: 0xf4f7fa,
    roughness: 0.2,
    metalness: 0.24,
    clearcoat: 0.9,
  });
  const stripeMat = new THREE.MeshStandardMaterial({ color: 0xd9534f, roughness: 0.35 });
  const winMat = new THREE.MeshStandardMaterial({ color: 0x2f5373, roughness: 0.15 });
  const hlMat = new THREE.MeshStandardMaterial({
    color: 0xfff8dc,
    emissive: 0xffeb99,
    emissiveIntensity: 0.85,
  });

  const wheels: THREE.Mesh[] = [];
  const headlights: THREE.Mesh[] = [];

  for (let c = 0; c < 3; c++) {
    const zOff = (1 - c) * 6.8;
    const car = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.9, 6.2), bodyMat);
    car.position.set(0, 1.35, zOff);
    car.castShadow = true;
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.28, 6.22), stripeMat);
    stripe.position.set(0, 0.82, zOff);
    const windows = new THREE.Mesh(new THREE.BoxGeometry(2.13, 0.65, 5.2), winMat);
    windows.position.set(0, 1.62, zOff);
    train.add(car, stripe, windows);

    if (c === 0) {
      const nose = new THREE.Mesh(new THREE.ConeGeometry(1.12, 2.0, 12), bodyMat);
      nose.rotation.x = Math.PI / 2;
      nose.position.set(0, 1.15, zOff + 4.1);
      train.add(nose);
      for (const sx of [-0.45, 0.45]) {
        const hl = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 6), hlMat.clone());
        hl.position.set(sx, 0.9, zOff + 4.4);
        train.add(hl);
        headlights.push(hl);
      }
    }
  }
  return { group: train, wheels, headlights };
}

export function buildSailBoat(colorHex: number): THREE.Group {
  const b = new THREE.Group();
  const hull = new THREE.Mesh(
    new THREE.BoxGeometry(1.25, 0.45, 2.8),
    new THREE.MeshPhysicalMaterial({ color: colorHex, roughness: 0.35, clearcoat: 0.7 }),
  );
  hull.position.y = 0.22;
  hull.castShadow = true;
  const mast = new THREE.Mesh(
    new THREE.CylinderGeometry(0.05, 0.06, 2.5, 8),
    new THREE.MeshStandardMaterial({ color: 0x6b4c35, roughness: 0.7 }),
  );
  mast.position.set(0, 1.45, 0);
  const sail = new THREE.Mesh(
    new THREE.ConeGeometry(0.95, 2.0, 3),
    new THREE.MeshStandardMaterial({ color: 0xfffaf0, roughness: 0.6, side: THREE.DoubleSide }),
  );
  sail.position.set(0, 1.55, 0.15);
  sail.scale.set(0.15, 1, 1);
  b.add(hull, mast, sail);
  return b;
}

export function buildParkJetliner(): THREE.Group {
  const jet = new THREE.Group();
  const whiteMat = new THREE.MeshPhysicalMaterial({ color: 0xfafcff, roughness: 0.22, clearcoat: 0.85 });
  const accentMat = new THREE.MeshStandardMaterial({ color: 0x3b82f6, roughness: 0.35 });
  const engineMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.7, roughness: 0.25 });
  const fuse = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 0.92, 11.5, 16), whiteMat);
  fuse.rotation.x = Math.PI / 2;
  fuse.position.y = 1.65;
  fuse.castShadow = true;
  const nose = new THREE.Mesh(new THREE.SphereGeometry(1.04, 14, 12), whiteMat);
  nose.scale.set(1, 1, 1.5);
  nose.position.set(0, 1.65, 5.7);
  const wings = new THREE.Mesh(new THREE.BoxGeometry(11.8, 0.18, 2.2), whiteMat);
  wings.position.set(0, 1.45, 0.5);
  wings.castShadow = true;
  for (const ex of [-2.8, 2.8]) {
    const eng = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.38, 1.7, 12), engineMat);
    eng.rotation.x = Math.PI / 2;
    eng.position.set(ex, 1.05, 0.85);
    jet.add(eng);
  }
  const tailFin = new THREE.Mesh(new THREE.BoxGeometry(0.2, 2.4, 1.8), accentMat);
  tailFin.position.set(0, 2.8, -4.8);
  const hTail = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.14, 1.1), accentMat);
  hTail.position.set(0, 1.9, -4.8);
  jet.add(fuse, nose, wings, tailFin, hTail);
  return jet;
}

export function buildPatrolHelicopter(): {
  group: THREE.Group;
  mainRotor: THREE.Group;
  tailRotor: THREE.Group;
  beaconMat: THREE.MeshStandardMaterial;
  searchlight: THREE.Mesh;
} {
  const heli = new THREE.Group();
  const bodyMat = new THREE.MeshPhysicalMaterial({
    color: 0x1e293b,
    metalness: 0.55,
    roughness: 0.25,
    clearcoat: 0.85,
  });
  const stripeMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.35 });
  const canopyMat = new THREE.MeshPhysicalMaterial({
    color: 0x7dd3fc,
    roughness: 0.08,
    metalness: 0.3,
    clearcoat: 1.0,
  });
  const metalMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.8, roughness: 0.22 });

  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.45, 1.15, 2.75), bodyMat);
  cabin.position.y = 0.85;
  cabin.castShadow = true;
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.72, 12, 10), canopyMat);
  nose.scale.set(0.95, 0.78, 1.25);
  nose.position.set(0, 0.85, 1.35);
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.18, 2.4), stripeMat);
  stripe.position.set(0, 0.65, 0);
  const boom = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.28, 3.1, 10), bodyMat);
  boom.rotation.x = Math.PI / 2;
  boom.position.set(0, 0.95, -2.55);
  const fin = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.85, 0.55), stripeMat);
  fin.position.set(0, 1.28, -3.95);

  for (const sx of [-0.62, 0.62]) {
    const skid = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.6, 8), metalMat);
    skid.rotation.x = Math.PI / 2;
    skid.position.set(sx, 0.1, 0.15);
    const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.5, 8), metalMat);
    strut.position.set(sx, 0.3, 0.45);
    heli.add(skid, strut);
  }

  const mainRotor = new THREE.Group();
  mainRotor.position.set(0, 1.6, 0);
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.24, 10), metalMat);
  const blade1 = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.03, 0.22), metalMat);
  const blade2 = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.03, 5.2), metalMat);
  mainRotor.add(hub, blade1, blade2);

  const tailRotor = new THREE.Group();
  tailRotor.position.set(0.14, 1.05, -4.0);
  const tBlade = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.95, 0.12), metalMat);
  tailRotor.add(tBlade);

  const beaconMat = new THREE.MeshStandardMaterial({
    color: 0xff3b30,
    emissive: 0xff2222,
    emissiveIntensity: 1.5,
  });
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), beaconMat);
  beacon.position.set(0, 1.48, -1.2);

  const searchlight = new THREE.Mesh(
    new THREE.ConeGeometry(4.2, 22, 16, 1, true),
    new THREE.MeshBasicMaterial({
      color: 0xe0f2fe,
      transparent: true,
      opacity: 0.11,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );
  searchlight.position.set(0, -10.4, 2.2);
  searchlight.rotation.x = 0.18;
  searchlight.visible = false;

  heli.add(cabin, nose, stripe, boom, fin, mainRotor, tailRotor, beacon, searchlight);
  return { group: heli, mainRotor, tailRotor, beaconMat, searchlight };
}
