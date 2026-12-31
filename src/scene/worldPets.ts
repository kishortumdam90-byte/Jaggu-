import * as THREE from 'three';

export interface WorldPetMesh {
  id: string;
  species: 'dog' | 'cat';
  root: THREE.Group;
  tail: THREE.Mesh;
  head: THREE.Group;
  legs: THREE.Mesh[];
  position: THREE.Vector3;
  homePos: THREE.Vector3;
  phase: number;
  speed: number;
  followIndex: number; // 0 = motka, 1 = motki, -1 = roam home
}

export interface WorldPetsHandle {
  group: THREE.Group;
  pets: WorldPetMesh[];
  update: (
    dt: number,
    elapsed: number,
    motkaPos: THREE.Vector3,
    motkiPos: THREE.Vector3,
    surfaceHeightAt: (x: number, z: number) => number,
    isRestingWeather: boolean,
  ) => void;
}

const PET_SPECS: Array<{
  id: string;
  species: 'dog' | 'cat';
  furColor: number;
  earColor: number;
  collarColor: number;
  home: [number, number];
  speed: number;
  followIndex: number;
}> = [
  { id: 'pet_bruno', species: 'dog', furColor: 0xd99b52, earColor: 0x7c4d2b, collarColor: 0xef4444, home: [-16.2, -9.2], speed: 2.35, followIndex: 0 },
  { id: 'pet_simba', species: 'dog', furColor: 0xf4cf8b, earColor: 0xb67b3c, collarColor: 0x3b82f6, home: [-2.4, -10.8], speed: 2.55, followIndex: 1 },
  { id: 'pet_milo', species: 'cat', furColor: 0xf5f0e8, earColor: 0x9ca3af, collarColor: 0xec4899, home: [-1.4, 2.8], speed: 1.95, followIndex: -1 },
  { id: 'pet_cleo', species: 'cat', furColor: 0xf59e42, earColor: 0x9a5418, collarColor: 0x10b981, home: [-4.9, 1.8], speed: 2.15, followIndex: -1 },
];

export function buildWorldPets(contactShadowTex: THREE.Texture): WorldPetsHandle {
  const group = new THREE.Group();
  group.name = 'autonomous_world_pets';

  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x1c1714, roughness: 0.18 });
  const pets: WorldPetMesh[] = [];

  for (let i = 0; i < PET_SPECS.length; i++) {
    const spec = PET_SPECS[i];
    const isDog = spec.species === 'dog';
    const root = new THREE.Group();
    const scale = isDog ? 1.0 : 0.78;
    root.scale.setScalar(scale);

    const furMat = new THREE.MeshStandardMaterial({ color: spec.furColor, roughness: 0.78 });
    const earMat = new THREE.MeshStandardMaterial({ color: spec.earColor, roughness: 0.78 });
    const collarMat = new THREE.MeshStandardMaterial({ color: spec.collarColor, roughness: 0.45 });

    const shadow = new THREE.Mesh(
      new THREE.PlaneGeometry(0.62, 0.62),
      new THREE.MeshBasicMaterial({ map: contactShadowTex, transparent: true, opacity: 0.42, depthWrite: false }),
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.014;
    root.add(shadow);

    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.145, 0.28, 6, 10), furMat);
    body.rotation.x = Math.PI / 2;
    body.position.y = 0.28;
    body.castShadow = true;
    root.add(body);

    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.125, 0.024, 8, 14), collarMat);
    collar.position.set(0, 0.34, 0.16);
    collar.rotation.x = 0.4;
    root.add(collar);

    const head = new THREE.Group();
    head.position.set(0, 0.41, 0.24);
    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.145, 12, 10), furMat);
    skull.castShadow = true;
    const snout = new THREE.Mesh(new THREE.SphereGeometry(0.068, 8, 8), furMat);
    snout.position.set(0, -0.025, 0.115);
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.026, 8, 6), eyeMat);
    nose.position.set(0, -0.01, 0.17);
    head.add(skull, snout, nose);

    for (const ex of [-0.055, 0.055]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.021, 8, 6), eyeMat);
      eye.position.set(ex, 0.025, 0.128);
      head.add(eye);

      if (isDog) {
        const floppyEar = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.12, 0.04), earMat);
        floppyEar.position.set(ex * 2.1, 0.01, -0.01);
        floppyEar.rotation.z = ex < 0 ? 0.28 : -0.28;
        head.add(floppyEar);
      } else {
        const catEar = new THREE.Mesh(new THREE.ConeGeometry(0.048, 0.09, 4), earMat);
        catEar.position.set(ex * 1.45, 0.135, 0);
        catEar.rotation.z = ex < 0 ? 0.25 : -0.25;
        head.add(catEar);
      }
    }
    root.add(head);

    const tail = new THREE.Mesh(new THREE.CapsuleGeometry(0.028, isDog ? 0.18 : 0.26, 4, 8), earMat);
    tail.position.set(0, 0.36, -0.24);
    tail.rotation.x = -0.7;
    root.add(tail);

    const legs: THREE.Mesh[] = [];
    for (const [lx, lz] of [
      [-0.085, 0.14],
      [0.085, 0.14],
      [-0.085, -0.14],
      [0.085, -0.14],
    ]) {
      const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.04, 0.14, 4, 6), furMat);
      leg.position.set(lx, 0.14, lz);
      leg.castShadow = true;
      root.add(leg);
      legs.push(leg);
    }

    const pos = new THREE.Vector3(spec.home[0], 0, spec.home[1]);
    root.position.copy(pos);
    group.add(root);

    pets.push({
      id: spec.id,
      species: spec.species,
      root,
      tail,
      head,
      legs,
      position: pos,
      homePos: pos.clone(),
      phase: i * 1.7,
      speed: spec.speed,
      followIndex: spec.followIndex,
    });
  }

  const update = (
    dt: number,
    elapsed: number,
    motkaPos: THREE.Vector3,
    motkiPos: THREE.Vector3,
    surfaceHeightAt: (x: number, z: number) => number,
    isRestingWeather: boolean,
  ) => {
    for (const pet of pets) {
      let targetX = pet.homePos.x + Math.cos(elapsed * 0.38 + pet.phase) * 2.2;
      let targetZ = pet.homePos.z + Math.sin(elapsed * 0.32 + pet.phase) * 2.2;

      if (!isRestingWeather && pet.followIndex === 0) {
        targetX = motkaPos.x + Math.cos(pet.phase) * 1.8;
        targetZ = motkaPos.z + Math.sin(pet.phase) * 1.8;
      } else if (!isRestingWeather && pet.followIndex === 1) {
        targetX = motkiPos.x + Math.cos(pet.phase + 2) * 1.8;
        targetZ = motkiPos.z + Math.sin(pet.phase + 2) * 1.8;
      }

      const dx = targetX - pet.position.x;
      const dz = targetZ - pet.position.z;
      const dist = Math.hypot(dx, dz);

      if (dist > 0.35 && !isRestingWeather) {
        if (dist > 34) {
          pet.position.x = THREE.MathUtils.lerp(pet.position.x, targetX, 1 - Math.exp(-3 * dt));
          pet.position.z = THREE.MathUtils.lerp(pet.position.z, targetZ, 1 - Math.exp(-3 * dt));
        } else {
          const step = Math.min(dist, pet.speed * dt);
          pet.position.x += (dx / dist) * step;
          pet.position.z += (dz / dist) * step;
        }
        pet.root.rotation.y = Math.atan2(dx, dz);
        const swing = Math.sin(elapsed * 13 + pet.phase) * 0.45;
        pet.legs[0].rotation.x = swing;
        pet.legs[1].rotation.x = -swing;
        pet.legs[2].rotation.x = -swing;
        pet.legs[3].rotation.x = swing;
      } else {
        for (const l of pet.legs) l.rotation.x = THREE.MathUtils.damp(l.rotation.x, 0, 8, dt);
      }

      const gy = surfaceHeightAt(pet.position.x, pet.position.z);
      pet.root.position.set(pet.position.x, gy, pet.position.z);
      pet.tail.rotation.z = Math.sin(elapsed * (pet.species === 'dog' ? 11 : 4.2) + pet.phase) * 0.42;
      pet.head.rotation.y = Math.sin(elapsed * 1.4 + pet.phase) * 0.22;
    }
  };

  return { group, pets, update };
}
