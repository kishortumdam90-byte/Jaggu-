import * as THREE from 'three';
import type { ProceduralTextures } from './textures';

export interface RealismHandles {
  detailGroup: THREE.Group;
  grassTufts: THREE.InstancedMesh;
  update: (elapsed: number) => void;
}

export function buildWorldRealismDetails(
  worldGroup: THREE.Group,
  textures: ProceduralTextures,
  groundHeightAt: (x: number, z: number) => number,
): RealismHandles {
  const detailGroup = new THREE.Group();
  detailGroup.name = 'urban_and_nature_realism_props';

  const sidewalkMat = new THREE.MeshStandardMaterial({
    map: textures.stonePlazaColor,
    roughness: 0.85,
  });
  const curbMat = new THREE.MeshStandardMaterial({ color: 0xc8c2b8, roughness: 0.75 });
  const darkMetal = new THREE.MeshStandardMaterial({ color: 0x2d3238, metalness: 0.65, roughness: 0.35 });
  const woodMat = new THREE.MeshStandardMaterial({ map: textures.woodColor, roughness: 0.78 });
  const whitePaintMat = new THREE.MeshStandardMaterial({ color: 0xf8f9fa, roughness: 0.65 });

  // 1. Paved Concrete Sidewalks & Curbs flanking both City Highways
  for (const sx of [4.1, 9.9]) {
    const walk = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.09, 82), sidewalkMat);
    walk.position.set(sx, 0.055, -2.0);
    walk.receiveShadow = true;
    detailGroup.add(walk);
  }
  for (const sz of [-17.6, -23.4]) {
    const walkEW = new THREE.Mesh(new THREE.BoxGeometry(82, 0.085, 1.7), sidewalkMat);
    walkEW.position.set(0, 0.05, sz);
    walkEW.receiveShadow = true;
    detailGroup.add(walkEW);
  }

  // 2. Crisp Zebra Crosswalks at City Intersection & Central Plaza
  const zebraCrossings: Array<[number, number, boolean]> = [
    [7.0, -17.6, false],
    [7.0, -23.4, false],
    [4.2, -20.5, true],
    [9.8, -20.5, true],
    [7.0, -2.0, false],
    [7.0, 10.5, false],
  ];
  for (const [cx, cz, vertical] of zebraCrossings) {
    for (let s = -2; s <= 2; s++) {
      const stripe = new THREE.Mesh(
        new THREE.BoxGeometry(vertical ? 0.9 : 0.42, 0.012, vertical ? 0.42 : 0.9),
        whitePaintMat,
      );
      stripe.position.set(
        vertical ? cx : cx + s * 0.68,
        0.062,
        vertical ? cz + s * 0.68 : cz,
      );
      detailGroup.add(stripe);
    }
  }

  // 3. Animated 4-Way Traffic Signal Lights at Main Boulevard Intersection
  const redLights: THREE.MeshStandardMaterial[] = [];
  const amberLights: THREE.MeshStandardMaterial[] = [];
  const greenLights: THREE.MeshStandardMaterial[] = [];

  for (const [tx, tz, rotY] of [
    [4.5, -17.8, 0],
    [9.5, -23.2, Math.PI],
  ] as const) {
    const sigGroup = new THREE.Group();
    sigGroup.position.set(tx, groundHeightAt(tx, tz), tz);
    sigGroup.rotation.y = rotY;
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 3.3, 8), darkMetal);
    post.position.y = 1.65;
    post.castShadow = true;
    const arm = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.08, 0.08), darkMetal);
    arm.position.set(0.5, 3.2, 0);
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.88, 0.24), darkMetal);
    box.position.set(0.95, 2.95, 0);

    const rMat = new THREE.MeshStandardMaterial({ color: 0xff4d4d, emissive: 0xff2222, emissiveIntensity: 0.1 });
    const aMat = new THREE.MeshStandardMaterial({ color: 0xffc107, emissive: 0xffaa00, emissiveIntensity: 0.1 });
    const gMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x16a34a, emissiveIntensity: 1.5 });
    redLights.push(rMat);
    amberLights.push(aMat);
    greenLights.push(gMat);

    const rBulb = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 8), rMat);
    rBulb.position.set(0.95, 3.22, 0.12);
    const aBulb = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 8), aMat);
    aBulb.position.set(0.95, 2.95, 0.12);
    const gBulb = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 8), gMat);
    gBulb.position.set(0.95, 2.68, 0.12);
    sigGroup.add(post, arm, box, rBulb, aBulb, gBulb);
    detailGroup.add(sigGroup);
  }

  // 4. Modern Glass City Bus Shelter (near x=4.0, z=5.5)
  const shelter = new THREE.Group();
  shelter.position.set(3.8, groundHeightAt(3.8, 5.5), 5.5);
  const sRoof = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.1, 3.2), darkMetal);
  sRoof.position.y = 2.45;
  sRoof.castShadow = true;
  const sGlass = new THREE.Mesh(
    new THREE.BoxGeometry(0.08, 2.25, 3.0),
    new THREE.MeshPhysicalMaterial({ color: 0xcbe9ff, transparent: true, opacity: 0.45, roughness: 0.1 }),
  );
  sGlass.position.set(-0.62, 1.2, 0);
  const sBench = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.1, 2.4), woodMat);
  sBench.position.set(-0.22, 0.48, 0);
  const sSign = new THREE.Mesh(
    new THREE.BoxGeometry(0.08, 0.55, 0.42),
    new THREE.MeshStandardMaterial({ color: 0x2563eb, emissive: 0x1d4ed8, emissiveIntensity: 0.3 }),
  );
  sSign.position.set(0.55, 2.1, 1.45);
  shelter.add(sRoof, sGlass, sBench, sSign);
  detailGroup.add(shelter);

  // 5. Outdoor Café Bistro Umbrellas, Chairs & Coffee Tableware (outside Restaurant & Mall)
  const patioSpots: Array<[number, number, number]> = [
    [10.8, -11.4, 0xd95d48],
    [11.4, -15.6, 0x3b82f6],
    [11.8, 12.6, 0x10b981],
  ];
  const cupMat = new THREE.MeshStandardMaterial({ color: 0xfefefe, roughness: 0.25 });
  for (const [px, pz, col] of patioSpots) {
    const pGroup = new THREE.Group();
    pGroup.position.set(px, groundHeightAt(px, pz), pz);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 2.25, 8), darkMetal);
    pole.position.y = 1.12;
    const baseDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.05, 12), darkMetal);
    baseDisc.position.y = 0.025;
    const table = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.54, 0.05, 16), woodMat);
    table.position.y = 0.72;
    table.castShadow = true;
    const umb = new THREE.Mesh(
      new THREE.ConeGeometry(1.15, 0.42, 10, 1, true),
      new THREE.MeshStandardMaterial({ color: col, roughness: 0.55, side: THREE.DoubleSide }),
    );
    umb.position.y = 2.22;
    umb.castShadow = true;

    const cupA = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.032, 0.08, 8), cupMat);
    cupA.position.set(-0.2, 0.785, 0.14);
    const cupB = cupA.clone();
    cupB.position.set(0.22, 0.785, -0.14);
    pGroup.add(pole, baseDisc, table, umb, cupA, cupB);

    for (const [cx, rotY] of [
      [-0.78, Math.PI / 2],
      [0.78, -Math.PI / 2],
    ]) {
      const chair = new THREE.Group();
      chair.position.set(cx, 0, 0);
      chair.rotation.y = rotY;
      const cSeat = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.05, 0.36), woodMat);
      cSeat.position.y = 0.42;
      const cBack = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.38, 0.05), darkMetal);
      cBack.position.set(0, 0.62, -0.16);
      for (const [lx, lz] of [
        [-0.14, -0.14],
        [0.14, -0.14],
        [-0.14, 0.14],
        [0.14, 0.14],
      ]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.42, 6), darkMetal);
        leg.position.set(lx, 0.21, lz);
        chair.add(leg);
      }
      chair.add(cSeat, cBack);
      pGroup.add(chair);
    }
    detailGroup.add(pGroup);
  }

  // 6. Park Wooden Benches with Armrests, Planter Boxes, Street Bins, Hydrants & Bollards
  for (const [bx, bz, rot] of [
    [-4.8, -11.8, 0.9],
    [0.8, -11.8, -0.9],
    [-2.0, -17.0, 0],
    [12.2, 2.2, -1.2],
  ] as const) {
    const bGroup = new THREE.Group();
    bGroup.position.set(bx, groundHeightAt(bx, bz), bz);
    bGroup.rotation.y = rot;
    const seat = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.09, 0.56), woodMat);
    seat.position.y = 0.44;
    seat.castShadow = true;
    const back = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.48, 0.08), woodMat);
    back.position.set(0, 0.72, -0.24);
    back.rotation.x = -0.14;
    for (const lx of [-0.74, 0.74]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.44, 0.48), darkMetal);
      leg.position.set(lx, 0.22, 0);
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.16, 0.5), darkMetal);
      arm.position.set(lx * 1.12, 0.55, 0);
      bGroup.add(leg, arm);
    }
    bGroup.add(seat, back);
    detailGroup.add(bGroup);
  }

  // Civic Green Waste Bins beside Park, Bus Shelter & Central Plaza
  const binMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.55 });
  for (const [wx, wz] of [
    [4.4, 7.2],
    [-5.6, -12.6],
    [10.2, -12.8],
    [-3.2, -5.8],
  ]) {
    const bin = new THREE.Group();
    bin.position.set(wx, groundHeightAt(wx, wz), wz);
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.15, 0.58, 10), binMat);
    body.position.y = 0.29;
    body.castShadow = true;
    const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.07, 10), darkMetal);
    lid.position.y = 0.6;
    bin.add(body, lid);
    detailGroup.add(bin);
  }

  // Red Fire Hydrants & Sidewalk Shrub Planters
  const hydrantMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.4, metalness: 0.25 });
  for (const [hx, hz] of [
    [4.4, -12.0],
    [9.6, 4.0],
    [-10.5, -17.4],
  ]) {
    const hy = new THREE.Group();
    hy.position.set(hx, groundHeightAt(hx, hz), hz);
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.48, 10), hydrantMat);
    body.position.y = 0.24;
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), hydrantMat);
    cap.position.y = 0.48;
    hy.add(body, cap);
    detailGroup.add(hy);
  }

  const shrubMat = new THREE.MeshStandardMaterial({ color: 0x4f8a43, roughness: 0.85 });
  for (const [px, pz] of [
    [4.2, -26.5],
    [9.7, -26.5],
    [9.7, -8.5],
    [13.4, 7.6],
    [-11.8, -10.5],
  ]) {
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.38, 0.85), curbMat);
    box.position.set(px, groundHeightAt(px, pz) + 0.19, pz);
    box.castShadow = true;
    const bush = new THREE.Mesh(new THREE.DodecahedronGeometry(0.45, 1), shrubMat);
    bush.position.set(px, groundHeightAt(px, pz) + 0.52, pz);
    bush.castShadow = true;
    detailGroup.add(box, bush);
  }

  // City Wayfinding Direction Signpost near Central Plaza
  const signPost = new THREE.Group();
  signPost.position.set(3.2, groundHeightAt(3.2, -6.5), -6.5);
  const sPole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 2.7, 8), darkMetal);
  sPole.position.y = 1.35;
  const boardA = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.28, 0.06), new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.45 }));
  boardA.position.set(0.35, 2.45, 0);
  const boardB = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.26, 0.06), new THREE.MeshStandardMaterial({ color: 0x065f46, roughness: 0.45 }));
  boardB.position.set(-0.25, 2.1, 0.05);
  boardB.rotation.y = 0.4;
  signPost.add(sPole, boardA, boardB);
  detailGroup.add(signPost);

  // 7. Animated Central Fountain Water Jet Plume & Lagoon Shoreline Foam Ring
  const fountainJet = new THREE.Mesh(
    new THREE.ConeGeometry(0.42, 1.35, 12, 1, true),
    new THREE.MeshPhysicalMaterial({
      color: 0xdff6ff,
      transparent: true,
      opacity: 0.72,
      roughness: 0.1,
      side: THREE.DoubleSide,
    }),
  );
  fountainJet.position.set(-2.0, groundHeightAt(-2.0, -13.5) + 2.15, -13.5);
  fountainJet.rotation.x = Math.PI;
  detailGroup.add(fountainJet);

  const shoreFoam = new THREE.Mesh(
    new THREE.RingGeometry(13.3, 14.0, 48),
    new THREE.MeshBasicMaterial({ color: 0xe6f8ff, transparent: true, opacity: 0.42, side: THREE.DoubleSide }),
  );
  shoreFoam.rotation.x = -Math.PI / 2;
  shoreFoam.position.set(21.5, -0.2, -3.2);
  detailGroup.add(shoreFoam);

  // 8. 420 Instanced Sunlit Grass Tufts for Ground Micro-Detail Realism
  const tuftCount = 420;
  const tuftGeo = new THREE.ConeGeometry(0.11, 0.34, 4);
  tuftGeo.translate(0, 0.17, 0);
  const tuftMat = new THREE.MeshStandardMaterial({ color: 0x6ea049, roughness: 0.88 });
  const grassTufts = new THREE.InstancedMesh(tuftGeo, tuftMat, tuftCount);
  const dummy = new THREE.Object3D();
  const colTmp = new THREE.Color();
  let placed = 0;
  let tries = 0;
  let seed = 918273;
  const nextR = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  while (placed < tuftCount && tries < 1800) {
    tries++;
    const gx = (nextR() - 0.5) * 68;
    const gz = (nextR() - 0.5) * 62;
    if (Math.hypot(gx - 21.5, gz + 3.2) < 14.2) continue;
    if (Math.abs(gx - 7.0) < 4.5 || Math.abs(gz + 20.5) < 4.2) continue;
    if (Math.abs(gz - 28.0) < 3.5) continue;
    if (Math.hypot(gx + 18.0, gz + 14.0) < 9.8) continue;
    const gy = groundHeightAt(gx, gz);
    const sc = 0.7 + nextR() * 0.85;
    dummy.position.set(gx, gy, gz);
    dummy.rotation.set((nextR() - 0.5) * 0.3, nextR() * Math.PI * 2, (nextR() - 0.5) * 0.3);
    dummy.scale.set(sc, sc * (0.8 + nextR() * 0.5), sc);
    dummy.updateMatrix();
    grassTufts.setMatrixAt(placed, dummy.matrix);
    colTmp.setHex(nextR() > 0.45 ? 0x74a64c : 0x5c8c3d);
    grassTufts.setColorAt(placed, colTmp);
    placed++;
  }
  grassTufts.count = placed;
  grassTufts.computeBoundingSphere();
  detailGroup.add(grassTufts);

  worldGroup.add(detailGroup);

  const update = (elapsed: number) => {
    // Traffic light cycle: 0-6s green, 6-8s amber, 8-14s red
    const cycle = elapsed % 14;
    const gOn = cycle < 6 ? 1.8 : 0.08;
    const aOn = cycle >= 6 && cycle < 8 ? 1.8 : 0.08;
    const rOn = cycle >= 8 ? 1.8 : 0.08;
    for (let i = 0; i < greenLights.length; i++) {
      // Opposite traffic axis alternates smoothly
      greenLights[i].emissiveIntensity = i === 0 ? gOn : rOn;
      amberLights[i].emissiveIntensity = aOn;
      redLights[i].emissiveIntensity = i === 0 ? rOn : gOn;
    }

    // Animated fountain spray & shoreline foam pulse
    fountainJet.scale.set(1 + Math.sin(elapsed * 5) * 0.08, 0.95 + Math.sin(elapsed * 7) * 0.12, 1 + Math.cos(elapsed * 5) * 0.08);
    const foamPulse = 1 + Math.sin(elapsed * 1.6) * 0.014;
    shoreFoam.scale.set(foamPulse, foamPulse, 1);
  };

  return { detailGroup, grassTufts, update };
}
