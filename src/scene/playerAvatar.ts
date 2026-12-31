import * as THREE from 'three';
import type { AvatarCustomization } from '../types/world';

export interface PlayerAvatarRig {
  clientId: string;
  root: THREE.Group;
  bodyGroup: THREE.Group;
  headGroup: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  mouthMesh: THREE.Mesh;
  voiceRing: THREE.Mesh;
  nameSprite: THREE.Sprite;
  hitProxy: THREE.Mesh;
  position: THREE.Vector3;
  targetPos: THREE.Vector3;
  facingYaw: number;
  targetYaw: number;
  walkPhase: number;
  isSpeaking: boolean;
  isDriving: boolean;
  lipOpenness: number;
  lipWidth: number;
  configHash: string;
  setAppearance: (config: AvatarCustomization, displayName: string, playerTag?: string) => void;
  update: (
    dt: number,
    elapsed: number,
    groundY: number,
    isLocal?: boolean,
  ) => void;
  dispose: () => void;
}

function makeNameplateTexture(displayName: string, playerTag?: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, c.width, c.height);

  // Rounded dark pill background
  ctx.fillStyle = 'rgba(32, 22, 16, 0.78)';
  ctx.beginPath();
  ctx.roundRect(24, 18, 464, 92, 28);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 222, 189, 0.55)';
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff8f0';
  ctx.font = 'bold 34px system-ui, -apple-system, sans-serif';
  ctx.fillText(displayName.slice(0, 18), 256, playerTag ? 62 : 76);

  if (playerTag) {
    ctx.fillStyle = '#fbbf24';
    ctx.font = '600 22px monospace';
    ctx.fillText(playerTag.slice(0, 16), 256, 94);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function parseHexColor(hex: string, fallback: number): number {
  try {
    const clean = hex.replace('#', '').trim();
    if (/^[0-9a-fA-F]{6}$/.test(clean)) {
      return parseInt(clean, 16);
    }
  } catch {
    // ignore
  }
  return fallback;
}

export function createPlayerAvatarRig(
  clientId: string,
  initialConfig: AvatarCustomization,
  displayName: string,
  contactShadowTex: THREE.Texture,
  playerTag?: string,
  startX = -0.35,
  startZ = 2.6,
): PlayerAvatarRig {
  const root = new THREE.Group();
  root.name = `player_avatar_${clientId}`;

  const bodyGroup = new THREE.Group();
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.52, 0);

  const skinMat = new THREE.MeshStandardMaterial({ color: parseHexColor(initialConfig.skinTone, 0xd99b72), roughness: 0.65 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: parseHexColor(initialConfig.shirtColor, 0xc8624d), roughness: 0.72 });
  const accentMat = new THREE.MeshStandardMaterial({ color: 0xfff8f0, roughness: 0.6 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: parseHexColor(initialConfig.pantsColor, 0x1e293b), roughness: 0.8 });
  const shoesMat = new THREE.MeshStandardMaterial({ color: parseHexColor(initialConfig.shoesColor, 0x18181b), roughness: 0.68 });
  const hairMat = new THREE.MeshStandardMaterial({ color: parseHexColor(initialConfig.hairColor, 0x1f1916), roughness: 0.72 });
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x171412, roughness: 0.25 });
  const mouthMat = new THREE.MeshStandardMaterial({ color: 0x7c2d12, roughness: 0.55 });

  // Ground contact shadow + live voice ring
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.05, 1.05),
    new THREE.MeshBasicMaterial({
      map: contactShadowTex,
      transparent: true,
      opacity: 0.5,
      depthWrite: false,
    }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.015;
  root.add(shadow);

  const voiceRing = new THREE.Mesh(
    new THREE.RingGeometry(0.46, 0.56, 28),
    new THREE.MeshBasicMaterial({
      color: 0x34d399,
      transparent: true,
      opacity: 0.0,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  voiceRing.rotation.x = -Math.PI / 2;
  voiceRing.position.y = 0.03;
  root.add(voiceRing);

  // Legs
  const makeLeg = (xOff: number) => {
    const legGroup = new THREE.Group();
    legGroup.position.set(xOff, 0.74, 0);
    const legMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.48, 4, 8), pantsMat);
    legMesh.position.y = -0.33;
    legMesh.castShadow = true;
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.11, 0.28), shoesMat);
    shoe.position.set(0, -0.68, 0.045);
    shoe.castShadow = true;
    legGroup.add(legMesh, shoe);
    return legGroup;
  };
  const leftLeg = makeLeg(-0.12);
  const rightLeg = makeLeg(0.12);
  bodyGroup.add(leftLeg, rightLeg);

  // Torso + Outfit Style Variations
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.21, 0.39, 6, 12), shirtMat);
  torso.position.y = 1.04;
  torso.scale.set(1.16, 1.0, 0.78);
  torso.castShadow = true;
  bodyGroup.add(torso);

  const outfitParts = new THREE.Group();
  bodyGroup.add(outfitParts);

  // Arms
  const makeArm = (xOff: number) => {
    const arm = new THREE.Group();
    arm.position.set(xOff, 1.28, 0);
    const sleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.072, 0.34, 4, 8), shirtMat);
    sleeve.position.y = -0.21;
    sleeve.castShadow = true;
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.068, 8, 8), skinMat);
    hand.position.y = -0.44;
    arm.add(sleeve, hand);
    return arm;
  };
  const leftArm = makeArm(-0.28);
  const rightArm = makeArm(0.28);
  bodyGroup.add(leftArm, rightArm);

  // Head + Facial Eyes + Lip-Sync Mouth
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.19, 16, 14), skinMat);
  skull.scale.set(0.96, 1.06, 0.96);
  skull.castShadow = true;
  headGroup.add(skull);

  for (const ex of [-0.065, 0.065]) {
    const eyeWhite = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 8), accentMat);
    eyeWhite.position.set(ex, 0.025, 0.165);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.017, 8, 8), eyeMat);
    pupil.position.set(ex, 0.025, 0.184);
    headGroup.add(eyeWhite, pupil);
  }

  const mouthMesh = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 8), mouthMat);
  mouthMesh.position.set(0, -0.075, 0.172);
  mouthMesh.scale.set(1.15, 0.28, 0.45);
  headGroup.add(mouthMesh);

  const hairGroup = new THREE.Group();
  const accessoryGroup = new THREE.Group();
  headGroup.add(hairGroup, accessoryGroup);
  bodyGroup.add(headGroup);
  root.add(bodyGroup);

  // Floating Nameplate + Personal Tag
  let nameTex = makeNameplateTexture(displayName, playerTag);
  const nameSprite = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: nameTex,
      transparent: true,
      depthWrite: false,
    }),
  );
  nameSprite.position.set(0, 2.08, 0);
  nameSprite.scale.set(1.55, 0.38, 1);
  root.add(nameSprite);

  // Hit proxy for clicking avatar
  const hitProxy = new THREE.Mesh(
    new THREE.CylinderGeometry(0.45, 0.45, 1.9, 8),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  hitProxy.position.y = 0.95;
  hitProxy.layers.set(1);
  hitProxy.userData = { pickType: 'player_avatar', clientId };
  root.add(hitProxy);

  const rebuildAppearance = (cfg: AvatarCustomization, nameStr: string, tagStr?: string) => {
    skinMat.color.setHex(parseHexColor(cfg.skinTone, 0xd99b72));
    shirtMat.color.setHex(parseHexColor(cfg.shirtColor, 0xc8624d));
    pantsMat.color.setHex(parseHexColor(cfg.pantsColor, 0x1e293b));
    shoesMat.color.setHex(parseHexColor(cfg.shoesColor, 0x18181b));
    hairMat.color.setHex(parseHexColor(cfg.hairColor, 0x1f1916));

    // Outfit style attachments
    while (outfitParts.children.length > 0) outfitParts.remove(outfitParts.children[0]);
    if (cfg.shirtStyle === 'jacket') {
      const lapelL = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.38, 0.08), accentMat);
      lapelL.position.set(-0.09, 1.05, 0.145);
      const lapelR = lapelL.clone();
      lapelR.position.x = 0.09;
      outfitParts.add(lapelL, lapelR);
    } else if (cfg.shirtStyle === 'hoodie') {
      const hood = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.065, 8, 16), shirtMat);
      hood.rotation.x = Math.PI * 0.42;
      hood.position.set(0, 1.29, -0.05);
      outfitParts.add(hood);
    } else if (cfg.shirtStyle === 'kurta') {
      const tunic = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.27, 0.32, 12), shirtMat);
      tunic.position.set(0, 0.72, 0);
      tunic.scale.set(1.06, 1, 0.78);
      outfitParts.add(tunic);
    } else if (cfg.shirtStyle === 'sport') {
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.38, 0.34), accentMat);
      stripe.position.set(0, 1.04, 0.01);
      outfitParts.add(stripe);
    }

    // Hair style geometry
    while (hairGroup.children.length > 0) hairGroup.remove(hairGroup.children[0]);
    if (cfg.hairStyle === 'short') {
      const h = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.58), hairMat);
      h.position.y = 0.025;
      h.rotation.x = -0.18;
      hairGroup.add(h);
    } else if (cfg.hairStyle === 'spiky') {
      const base = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), hairMat);
      base.position.y = 0.03;
      hairGroup.add(base);
      for (const sx of [-0.08, 0, 0.08]) {
        const spike = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.14, 6), hairMat);
        spike.position.set(sx, 0.23, 0.02);
        hairGroup.add(spike);
      }
    } else if (cfg.hairStyle === 'bob') {
      const h = new THREE.Mesh(new THREE.SphereGeometry(0.215, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.74), hairMat);
      h.position.set(0, 0.01, -0.02);
      hairGroup.add(h);
    } else if (cfg.hairStyle === 'bun') {
      const h = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.6), hairMat);
      h.position.y = 0.02;
      const bun = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), hairMat);
      bun.position.set(0, 0.15, -0.16);
      hairGroup.add(h, bun);
    } else if (cfg.hairStyle === 'long') {
      const h = new THREE.Mesh(new THREE.SphereGeometry(0.21, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.7), hairMat);
      const back = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.34, 10), hairMat);
      back.position.set(0, -0.12, -0.12);
      hairGroup.add(h, back);
    }

    // Accessories
    while (accessoryGroup.children.length > 0) accessoryGroup.remove(accessoryGroup.children[0]);
    if (cfg.accessory === 'cap') {
      const capMat = new THREE.MeshStandardMaterial({ color: parseHexColor(cfg.shirtColor, 0xc8624d), roughness: 0.6 });
      const dome = new THREE.Mesh(new THREE.SphereGeometry(0.205, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.52), capMat);
      dome.position.y = 0.04;
      const visor = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.028, 0.16), capMat);
      visor.position.set(0, 0.06, 0.18);
      visor.rotation.x = 0.15;
      accessoryGroup.add(dome, visor);
    } else if (cfg.accessory === 'glasses') {
      const frameMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.4, roughness: 0.3 });
      for (const gx of [-0.068, 0.068]) {
        const rim = new THREE.Mesh(new THREE.TorusGeometry(0.042, 0.008, 6, 14), frameMat);
        rim.position.set(gx, 0.028, 0.19);
        accessoryGroup.add(rim);
      }
      const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.01, 0.01), frameMat);
      bridge.position.set(0, 0.032, 0.192);
      accessoryGroup.add(bridge);
    } else if (cfg.accessory === 'headphones') {
      const hpMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.4 });
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.018, 6, 16, Math.PI), hpMat);
      band.position.set(0, 0.04, 0);
      const cupL = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.04, 10), hpMat);
      cupL.rotation.z = Math.PI / 2;
      cupL.position.set(-0.205, 0.01, 0);
      const cupR = cupL.clone();
      cupR.position.x = 0.205;
      accessoryGroup.add(band, cupL, cupR);
    } else if (cfg.accessory === 'crown') {
      const goldMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.6, roughness: 0.25 });
      const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.15, 0.07, 12, 1, true), goldMat);
      ring.position.set(0, 0.22, 0);
      accessoryGroup.add(ring);
    }

    const prevTex = nameTex;
    nameTex = makeNameplateTexture(nameStr || 'Player', tagStr);
    (nameSprite.material as THREE.SpriteMaterial).map = nameTex;
    (nameSprite.material as THREE.SpriteMaterial).needsUpdate = true;
    prevTex.dispose();
  };

  rebuildAppearance(initialConfig, displayName, playerTag);

  const rig: PlayerAvatarRig = {
    clientId,
    root,
    bodyGroup,
    headGroup,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    mouthMesh,
    voiceRing,
    nameSprite,
    hitProxy,
    position: new THREE.Vector3(startX, 0, startZ),
    targetPos: new THREE.Vector3(startX, 0, startZ),
    facingYaw: 0,
    targetYaw: 0,
    walkPhase: 0,
    isSpeaking: false,
    isDriving: false,
    lipOpenness: 0,
    lipWidth: 1,
    configHash: `${JSON.stringify(initialConfig)}|${displayName}|${playerTag || ''}`,
    setAppearance: (cfg, nextName, nextTag) => {
      const nextHash = `${JSON.stringify(cfg)}|${nextName}|${nextTag || ''}`;
      if (nextHash === rig.configHash) return;
      rig.configHash = nextHash;
      rebuildAppearance(cfg, nextName, nextTag);
    },
    update: (dt, elapsed, groundY) => {
      rig.root.visible = !rig.isDriving;
      if (rig.isDriving) return;

      const dx = rig.targetPos.x - rig.position.x;
      const dz = rig.targetPos.z - rig.position.z;
      const dist = Math.hypot(dx, dz);
      const isMoving = dist > 0.08;

      if (isMoving) {
        const moveStep = Math.min(dist, 4.8 * dt);
        rig.position.x += (dx / dist) * moveStep;
        rig.position.z += (dz / dist) * moveStep;
        rig.targetYaw = Math.atan2(dx, dz);
        rig.walkPhase += dt * 11.5;
      }

      // Shortest angle yaw smoothing
      let angleDiff = rig.targetYaw - rig.facingYaw;
      while (angleDiff > Math.PI) angleDiff -= Math.PI * 2;
      while (angleDiff < -Math.PI) angleDiff += Math.PI * 2;
      rig.facingYaw += angleDiff * Math.min(1, 10 * dt);

      const swing = isMoving ? Math.sin(rig.walkPhase) * 0.55 : 0;
      const bob = isMoving ? Math.abs(Math.cos(rig.walkPhase)) * 0.025 : Math.sin(elapsed * 2.2) * 0.01;

      rig.root.position.set(rig.position.x, groundY + bob, rig.position.z);
      rig.root.rotation.y = rig.facingYaw;

      rig.leftLeg.rotation.x = THREE.MathUtils.damp(rig.leftLeg.rotation.x, swing, 12, dt);
      rig.rightLeg.rotation.x = THREE.MathUtils.damp(rig.rightLeg.rotation.x, -swing, 12, dt);
      rig.leftArm.rotation.x = THREE.MathUtils.damp(rig.leftArm.rotation.x, -swing * 0.72, 12, dt);
      rig.rightArm.rotation.x = THREE.MathUtils.damp(
        rig.rightArm.rotation.x,
        rig.isSpeaking ? -0.35 + Math.sin(elapsed * 6.5) * 0.18 : swing * 0.72,
        12,
        dt,
      );

      // Voice ring & accurate lip-sync mouth modulation
      const ringMat = rig.voiceRing.material as THREE.MeshBasicMaterial;
      ringMat.opacity = THREE.MathUtils.damp(ringMat.opacity, rig.isSpeaking ? 0.85 : 0, 10, dt);
      const ringPulse = rig.isSpeaking ? 1 + Math.sin(elapsed * 9) * 0.09 : 1;
      rig.voiceRing.scale.setScalar(ringPulse);

      const targetOpen = rig.isSpeaking ? Math.max(0.45, 0.35 + rig.lipOpenness * 1.4) : 0.25;
      const targetWidth = rig.isSpeaking ? Math.max(0.8, 0.95 + rig.lipWidth * 0.45) : 1.15;
      rig.mouthMesh.scale.y = THREE.MathUtils.damp(rig.mouthMesh.scale.y, targetOpen, 18, dt);
      rig.mouthMesh.scale.x = THREE.MathUtils.damp(rig.mouthMesh.scale.x, targetWidth, 18, dt);
    },
    dispose: () => {
      nameTex.dispose();
    },
  };

  root.position.set(startX, 0, startZ);
  return rig;
}
