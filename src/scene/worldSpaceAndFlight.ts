import * as THREE from 'three';
import type { FlightControlState, FlightTelemetry } from '../types/world';

export interface SeatPose {
  x: number;
  y: number;
  z: number;
  yaw: number;
}

export interface SpaceAndFlightHandles {
  airplaneGroup: THREE.Group;
  spaceDomeGroup: THREE.Group;
  rocketGroup: THREE.Group;
  earthMesh: THREE.Mesh;
  cloudsShell: THREE.Mesh;
  moonMesh: THREE.Mesh;
  saturnGroup: THREE.Group;
  marsMesh: THREE.Mesh;
  jupiterMesh: THREE.Mesh;
  galaxyGroup: THREE.Group;
  earthHorizonGroup: THREE.Group;
  getHighAltitudeFactor: () => number;
  updateAirplane: (
    dt: number,
    t: number,
    control: FlightControlState,
    outSeats: [SeatPose, SeatPose, SeatPose, SeatPose],
    outCamPos: THREE.Vector3,
    outCamTarget: THREE.Vector3,
    outTelemetry: FlightTelemetry,
  ) => void;
  updateSpaceRocket: (
    dt: number,
    t: number,
    control: FlightControlState,
    outSeats: [SeatPose, SeatPose, SeatPose, SeatPose],
    outCamPos: THREE.Vector3,
    outCamTarget: THREE.Vector3,
    outTelemetry: FlightTelemetry,
  ) => void;
  setSpaceVisible: (visible: boolean) => void;
  dispose: () => void;
}

// Fast deterministic 2D hash & FBM noise for crisp equirectangular planet textures
function hash2(ix: number, iy: number): number {
  const n = Math.sin(ix * 127.1 + iy * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

function valueNoise2(x: number, y: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const a = hash2(ix, iy);
  const b = hash2(ix + 1, iy);
  const c = hash2(ix, iy + 1);
  const d = hash2(ix + 1, iy + 1);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

function fbm2(x: number, y: number, octaves = 4): number {
  let sum = 0;
  let amp = 0.5;
  let freq = 1.0;
  for (let i = 0; i < octaves; i++) {
    sum += amp * valueNoise2(x * freq, y * freq);
    freq *= 2.04;
    amp *= 0.5;
  }
  return sum;
}

// Equirectangular wrapped FBM (seamless horizontally around u in [0, 1])
function wrappedFbm(u: number, v: number, scale: number, octaves = 4): number {
  const ang = u * Math.PI * 2;
  const cx = Math.cos(ang) * scale;
  const cz = Math.sin(ang) * scale;
  return fbm2(cx + v * scale * 0.45 + 12.3, cz + v * scale * 2.0 + 7.1, octaves);
}

function createSoftGlowSprite(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.24, 'rgba(235,245,255,0.82)');
  grad.addColorStop(0.55, 'rgba(165,205,255,0.28)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Generates paired Full-HD (2048x1024) procedural Earth textures:
 * - Albedo (SRGBColorSpace) with realistic continents, mountains, deserts, bathymetry & polar ice
 * - Height Bump Map (NoColorSpace)
 * - Ocean/Land Roughness Map (NoColorSpace) for realistic oceanic sun reflections
 */
function createHdEarthTextures(maxAnisotropy: number): {
  albedo: THREE.CanvasTexture;
  bump: THREE.CanvasTexture;
  roughness: THREE.CanvasTexture;
} {
  const W = 2048;
  const H = 1024;
  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = W;
  albedoCanvas.height = H;
  const aCtx = albedoCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = W;
  bumpCanvas.height = H;
  const bCtx = bumpCanvas.getContext('2d')!;

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = W;
  roughCanvas.height = H;
  const rCtx = roughCanvas.getContext('2d')!;

  const aImg = aCtx.createImageData(W, H);
  const bImg = bCtx.createImageData(W, H);
  const rImg = rCtx.createImageData(W, H);
  const aData = aImg.data;
  const bData = bImg.data;
  const rData = rImg.data;

  // Approximate Earth continental centers in normalized (u, v) equirectangular space
  const blobs: Array<[number, number, number, number, number]> = [
    // North America
    [0.21, 0.29, 0.085, 0.085, 0.65],
    [0.24, 0.37, 0.055, 0.065, 0.56],
    [0.28, 0.20, 0.045, 0.045, 0.62], // Greenland
    // South America
    [0.32, 0.58, 0.045, 0.11, 0.66],
    [0.34, 0.72, 0.025, 0.08, 0.56],
    // Europe
    [0.52, 0.27, 0.06, 0.055, 0.54],
    [0.56, 0.22, 0.05, 0.04, 0.52],
    // Africa
    [0.53, 0.45, 0.068, 0.09, 0.66],
    [0.56, 0.58, 0.042, 0.10, 0.62],
    // Middle East + India + Eurasia
    [0.62, 0.38, 0.055, 0.055, 0.60],
    [0.69, 0.43, 0.036, 0.068, 0.64], // India
    [0.68, 0.26, 0.14, 0.09, 0.72], // Eurasia steppe
    [0.77, 0.34, 0.09, 0.08, 0.66], // East Asia
    [0.79, 0.52, 0.05, 0.045, 0.44], // SE Asia / Islands
    // Australia
    [0.83, 0.67, 0.058, 0.055, 0.62],
  ];

  for (let y = 0; y < H; y++) {
    const v = y / (H - 1);
    const lat = (0.5 - v) * Math.PI;
    const absLat = Math.abs(v - 0.5) * 2; // 0 equator -> 1 poles
    const rowOff = y * W;

    for (let x = 0; x < W; x++) {
      const u = x / W;
      let landMass = 0;
      for (let k = 0; k < blobs.length; k++) {
        const [bu, bv, ru, rv, w] = blobs[k];
        let du = Math.abs(u - bu);
        if (du > 0.5) du = 1 - du;
        const dv = v - bv;
        const d2 = (du * du) / (ru * ru) + (dv * dv) / (rv * rv);
        if (d2 < 2.8) {
          landMass = Math.max(landMass, w * Math.exp(-d2 * 1.15));
        }
      }

      const detail = wrappedFbm(u, v, 5.5, 4);
      const fine = wrappedFbm(u + 0.17, v + 0.11, 14.0, 3);
      const elevation = landMass + (detail - 0.48) * 0.62 + (fine - 0.5) * 0.2;

      const iceThreshold = 0.88 - detail * 0.09;
      const isPolarIce = absLat > iceThreshold || (v > 0.91 && detail > 0.34);

      let r = 12;
      let g = 55;
      let b = 120;
      let bumpVal = 40;
      let roughVal = 48; // Glossy ocean default

      if (isPolarIce) {
        const shade = Math.round(234 + fine * 21);
        r = shade;
        g = Math.min(255, shade + 6);
        b = 255;
        bumpVal = Math.round(145 + fine * 45);
        roughVal = 175;
      } else if (elevation > 0.42) {
        // Land biomes
        const alt = Math.min(1, (elevation - 0.42) / 0.55);
        const moisture = wrappedFbm(u + 0.41, v + 0.27, 4.2, 3);
        const aridBelt = Math.exp(-Math.pow((absLat - 0.27) / 0.14, 2));

        if (alt > 0.78) {
          // Snow-capped mountain peaks
          r = 236;
          g = 242;
          b = 248;
          bumpVal = Math.round(215 + fine * 40);
          roughVal = 205;
        } else if (alt > 0.56) {
          // Alpine rock & highland ridges
          r = Math.round(115 + fine * 35);
          g = Math.round(104 + fine * 30);
          b = Math.round(92 + fine * 24);
          bumpVal = Math.round(175 + alt * 55);
          roughVal = 220;
        } else if (aridBelt * (1 - moisture * 0.65) > 0.48) {
          // Sahara / Arabian / Australian golden deserts
          r = Math.round(196 + fine * 32);
          g = Math.round(166 + fine * 26);
          b = Math.round(108 + fine * 20);
          bumpVal = Math.round(112 + fine * 32);
          roughVal = 215;
        } else {
          // Lush tropical & temperate vegetation
          const lush = Math.min(1, Math.max(0, moisture * 1.15 - alt * 0.2));
          r = Math.round(42 + (1 - lush) * 58 + fine * 18);
          g = Math.round(104 + lush * 48 + fine * 22);
          b = Math.round(44 + (1 - lush) * 26 + fine * 14);
          bumpVal = Math.round(115 + alt * 75 + fine * 20);
          roughVal = 198;
        }
      } else {
        // Ocean bathymetry (coastal turquoise shelf -> deep navy)
        const shelf = Math.max(0, Math.min(1, (elevation - 0.18) / 0.24));
        const latCool = Math.max(0, Math.cos(lat));
        r = Math.round(7 + shelf * 22 + fine * 6);
        g = Math.round(36 + shelf * 84 * latCool + fine * 10);
        b = Math.round(86 + shelf * 92 + latCool * 24 + fine * 12);
        bumpVal = Math.round(28 + shelf * 20);
        roughVal = Math.round(42 + shelf * 24);
      }

      const idx = (rowOff + x) * 4;
      aData[idx] = r;
      aData[idx + 1] = g;
      aData[idx + 2] = b;
      aData[idx + 3] = 255;

      bData[idx] = bumpVal;
      bData[idx + 1] = bumpVal;
      bData[idx + 2] = bumpVal;
      bData[idx + 3] = 255;

      rData[idx] = roughVal;
      rData[idx + 1] = roughVal;
      rData[idx + 2] = roughVal;
      rData[idx + 3] = 255;
    }
  }

  aCtx.putImageData(aImg, 0, 0);
  bCtx.putImageData(bImg, 0, 0);
  rCtx.putImageData(rImg, 0, 0);

  const albedo = new THREE.CanvasTexture(albedoCanvas);
  albedo.colorSpace = THREE.SRGBColorSpace;
  albedo.wrapS = THREE.RepeatWrapping;
  albedo.anisotropy = maxAnisotropy;

  const bump = new THREE.CanvasTexture(bumpCanvas);
  bump.colorSpace = THREE.NoColorSpace;
  bump.wrapS = THREE.RepeatWrapping;
  bump.anisotropy = maxAnisotropy;

  const roughness = new THREE.CanvasTexture(roughCanvas);
  roughness.colorSpace = THREE.NoColorSpace;
  roughness.wrapS = THREE.RepeatWrapping;
  roughness.anisotropy = maxAnisotropy;

  return { albedo, bump, roughness };
}

function createHdCloudTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const W = 2048;
  const H = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(W, H);
  const d = img.data;

  for (let y = 0; y < H; y++) {
    const v = y / (H - 1);
    const jetBand = 0.72 + 0.28 * Math.sin(v * Math.PI * 5);
    const rowOff = y * W;
    for (let x = 0; x < W; x++) {
      const u = x / W;
      const swirl = wrappedFbm(u + Math.sin(v * 7.0) * 0.04, v, 7.5, 4);
      const wisps = wrappedFbm(u * 1.5 + 0.3, v * 1.4, 15.0, 3);
      const density = (swirl * 0.68 + wisps * 0.32) * jetBand;
      const alpha = Math.max(0, Math.min(255, Math.round((density - 0.48) * 620)));
      const idx = (rowOff + x) * 4;
      d[idx] = 248;
      d[idx + 1] = 252;
      d[idx + 2] = 255;
      d[idx + 3] = alpha;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createHdMilkyWaySkybox(maxAnisotropy: number): THREE.CanvasTexture {
  const W = 2048;
  const H = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(W, H);
  const d = img.data;

  for (let y = 0; y < H; y++) {
    const v = y / (H - 1);
    const rowOff = y * W;
    for (let x = 0; x < W; x++) {
      const u = x / W;
      // Tilted Milky Way plane across celestial sphere
      const planeDist = Math.abs(v - 0.5 - Math.sin(u * Math.PI * 2 + 0.6) * 0.19);
      const band = Math.exp(-Math.pow(planeDist / 0.13, 2));
      const nebA = wrappedFbm(u, v, 5.2, 4);
      const nebB = wrappedFbm(u + 0.4, v + 0.25, 10.5, 3);
      const dustRift = Math.max(0, 1 - Math.exp(-Math.pow(planeDist / 0.025, 2)) * (0.45 + nebB * 0.55));

      const rBase = 4 + band * dustRift * (34 * nebA + 28 * nebB);
      const gBase = 6 + band * dustRift * (24 * nebA + 42 * nebB);
      const bBase = 16 + band * dustRift * (68 * nebA + 76 * nebB);

      const idx = (rowOff + x) * 4;
      d[idx] = Math.min(255, Math.round(rBase));
      d[idx + 1] = Math.min(255, Math.round(gBase));
      d[idx + 2] = Math.min(255, Math.round(bBase));
      d[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);

  // Add subtle rich magenta/cyan cosmic nebula washes & sharp stars
  const glow = (cx: number, cy: number, rad: number, c0: string) => {
    const gr = ctx.createRadialGradient(cx, cy, 4, cx, cy, rad);
    gr.addColorStop(0, c0);
    gr.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = gr;
    ctx.fillRect(cx - rad, cy - rad, rad * 2, rad * 2);
  };
  ctx.globalCompositeOperation = 'screen';
  glow(520, 420, 260, 'rgba(139, 92, 246, 0.24)');
  glow(1080, 560, 310, 'rgba(56, 189, 248, 0.22)');
  glow(1540, 440, 250, 'rgba(236, 72, 153, 0.20)');
  glow(260, 520, 220, 'rgba(251, 191, 36, 0.16)');
  ctx.globalCompositeOperation = 'source-over';

  for (let i = 0; i < 2400; i++) {
    const sx = ((i * 7919) % W);
    const sy = ((i * 4999) % H);
    const r = i % 17 === 0 ? 1.55 : i % 5 === 0 ? 1.05 : 0.65;
    ctx.fillStyle =
      i % 9 === 0
        ? 'rgba(186, 230, 253, 0.95)'
        : i % 11 === 0
        ? 'rgba(254, 240, 199, 0.92)'
        : 'rgba(255, 255, 255, 0.88)';
    ctx.beginPath();
    ctx.arc(sx, sy, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createHdMarsTexture(maxAnisotropy: number): { map: THREE.CanvasTexture; bump: THREE.CanvasTexture } {
  const W = 1024;
  const H = 512;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;
  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = W;
  bumpCanvas.height = H;
  const bCtx = bumpCanvas.getContext('2d')!;

  const img = ctx.createImageData(W, H);
  const bImg = bCtx.createImageData(W, H);
  const d = img.data;
  const b = bImg.data;

  for (let y = 0; y < H; y++) {
    const v = y / (H - 1);
    const absLat = Math.abs(v - 0.5) * 2;
    const rowOff = y * W;
    for (let x = 0; x < W; x++) {
      const u = x / W;
      const n = wrappedFbm(u, v, 6.0, 4);
      const fine = wrappedFbm(u + 0.3, v + 0.2, 16.0, 3);
      const ice = absLat > 0.91 - n * 0.04;
      const idx = (rowOff + x) * 4;
      if (ice) {
        d[idx] = 242;
        d[idx + 1] = 236;
        d[idx + 2] = 232;
        b[idx] = b[idx + 1] = b[idx + 2] = 185;
      } else {
        d[idx] = Math.round(138 + n * 78 + fine * 24);
        d[idx + 1] = Math.round(52 + n * 58 + fine * 18);
        d[idx + 2] = Math.round(24 + n * 30 + fine * 10);
        const bv = Math.round(90 + n * 95 + fine * 45);
        b[idx] = b[idx + 1] = b[idx + 2] = bv;
      }
      d[idx + 3] = 255;
      b[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  bCtx.putImageData(bImg, 0, 0);

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.anisotropy = maxAnisotropy;

  const bump = new THREE.CanvasTexture(bumpCanvas);
  bump.colorSpace = THREE.NoColorSpace;
  bump.wrapS = THREE.RepeatWrapping;
  bump.anisotropy = maxAnisotropy;
  return { map, bump };
}

function createHdJupiterTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const W = 1024;
  const H = 512;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(W, H);
  const d = img.data;

  for (let y = 0; y < H; y++) {
    const v = y / (H - 1);
    const rowOff = y * W;
    for (let x = 0; x < W; x++) {
      const u = x / W;
      const turb = wrappedFbm(u, v, 8.0, 4);
      const band = Math.sin((v + turb * 0.065) * Math.PI * 16);
      const band2 = Math.cos((v + turb * 0.04) * Math.PI * 7);

      // Great Red Spot
      let du = Math.abs(u - 0.38);
      if (du > 0.5) du = 1 - du;
      const dv = v - 0.63;
      const spotDist = (du * du) / (0.055 * 0.055) + (dv * dv) / (0.048 * 0.048);
      const spot = Math.exp(-spotDist * 1.4);

      const cream = 0.5 + 0.5 * band;
      let r = 175 + cream * 58 + band2 * 14 + turb * 16;
      let g = 122 + cream * 74 + band2 * 12 + turb * 14;
      let b = 82 + cream * 76 + turb * 12;
      r = r * (1 - spot) + 216 * spot;
      g = g * (1 - spot) + 92 * spot;
      b = b * (1 - spot) + 64 * spot;

      const idx = (rowOff + x) * 4;
      d[idx] = Math.max(0, Math.min(255, Math.round(r)));
      d[idx + 1] = Math.max(0, Math.min(255, Math.round(g)));
      d[idx + 2] = Math.max(0, Math.min(255, Math.round(b)));
      d[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createHdSaturnAndRingTextures(maxAnisotropy: number): {
  body: THREE.CanvasTexture;
  ring: THREE.CanvasTexture;
} {
  const W = 1024;
  const H = 512;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(W, H);
  const d = img.data;

  for (let y = 0; y < H; y++) {
    const v = y / (H - 1);
    const rowOff = y * W;
    for (let x = 0; x < W; x++) {
      const u = x / W;
      const n = wrappedFbm(u, v, 5.5, 3);
      const band = 0.5 + 0.5 * Math.sin((v + n * 0.03) * Math.PI * 14);
      const idx = (rowOff + x) * 4;
      d[idx] = Math.min(255, Math.round(196 + band * 44));
      d[idx + 1] = Math.min(255, Math.round(166 + band * 42));
      d[idx + 2] = Math.min(255, Math.round(112 + band * 36));
      d[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const body = new THREE.CanvasTexture(canvas);
  body.colorSpace = THREE.SRGBColorSpace;
  body.wrapS = THREE.RepeatWrapping;
  body.anisotropy = maxAnisotropy;

  // Radial ring texture (1024x64) with Cassini Division & crisp icy bands
  const RW = 1024;
  const RH = 64;
  const rCanvas = document.createElement('canvas');
  rCanvas.width = RW;
  rCanvas.height = RH;
  const rCtx = rCanvas.getContext('2d')!;
  const rImg = rCtx.createImageData(RW, RH);
  const rd = rImg.data;
  for (let y = 0; y < RH; y++) {
    const rad = y / (RH - 1); // 0 inner -> 1 outer
    const cassini = Math.abs(rad - 0.66) < 0.055 ? 0.14 : 1.0;
    const fineBand = 0.65 + 0.35 * Math.sin(rad * Math.PI * 36);
    const edgeFade = Math.sin(Math.min(1, Math.max(0, rad)) * Math.PI);
    const alpha = Math.round(230 * edgeFade * cassini * fineBand);
    const tone = Math.round(212 + fineBand * 35);
    for (let x = 0; x < RW; x++) {
      const idx = (y * RW + x) * 4;
      rd[idx] = Math.min(255, tone + 24);
      rd[idx + 1] = Math.min(255, tone + 8);
      rd[idx + 2] = Math.max(0, tone - 28);
      rd[idx + 3] = alpha;
    }
  }
  rCtx.putImageData(rImg, 0, 0);
  const ring = new THREE.CanvasTexture(rCanvas);
  ring.colorSpace = THREE.SRGBColorSpace;
  ring.anisotropy = maxAnisotropy;

  return { body, ring };
}

function createHdMoonTexture(maxAnisotropy: number): { map: THREE.CanvasTexture; bump: THREE.CanvasTexture } {
  const W = 512;
  const H = 256;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;
  const bCanvas = document.createElement('canvas');
  bCanvas.width = W;
  bCanvas.height = H;
  const bCtx = bCanvas.getContext('2d')!;
  const img = ctx.createImageData(W, H);
  const bImg = bCtx.createImageData(W, H);
  for (let y = 0; y < H; y++) {
    const v = y / (H - 1);
    for (let x = 0; x < W; x++) {
      const u = x / W;
      const n = wrappedFbm(u, v, 8.0, 4);
      const craters = wrappedFbm(u * 2.2, v * 2.2, 18.0, 2);
      const val = Math.round(156 + n * 65 - (craters > 0.65 ? 38 : 0));
      const idx = (y * W + x) * 4;
      img.data[idx] = img.data[idx + 1] = img.data[idx + 2] = Math.max(70, Math.min(248, val));
      img.data[idx + 3] = 255;
      const bv = Math.round(128 + n * 80 - (craters > 0.65 ? 60 : 0));
      bImg.data[idx] = bImg.data[idx + 1] = bImg.data[idx + 2] = Math.max(20, Math.min(245, bv));
      bImg.data[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  bCtx.putImageData(bImg, 0, 0);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.anisotropy = maxAnisotropy;
  const bump = new THREE.CanvasTexture(bCanvas);
  bump.colorSpace = THREE.NoColorSpace;
  bump.wrapS = THREE.RepeatWrapping;
  return { map, bump };
}

function createAtmosphereShader(colorHex: number, power = 3.6, intensity = 0.95): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uGlowColor: { value: new THREE.Color(colorHex) },
      uPower: { value: power },
      uIntensity: { value: intensity },
      uOpacityScale: { value: 1.0 },
    },
    vertexShader: `
      varying vec3 vNormalWorld;
      varying vec3 vWorldPos;
      void main() {
        vNormalWorld = normalize(mat3(modelMatrix) * normal);
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldPos = worldPos.xyz;
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: `
      uniform vec3 uGlowColor;
      uniform float uPower;
      uniform float uIntensity;
      uniform float uOpacityScale;
      varying vec3 vNormalWorld;
      varying vec3 vWorldPos;
      void main() {
        vec3 viewDir = normalize(cameraPosition - vWorldPos);
        float ndotv = max(0.0, dot(-vNormalWorld, viewDir));
        float rim = pow(clamp(1.0 - ndotv, 0.0, 1.0), uPower);
        float alpha = clamp(rim * uIntensity * uOpacityScale, 0.0, 0.92);
        gl_FragColor = vec4(uGlowColor * (1.1 + rim * 0.4), alpha);
      }
    `,
    transparent: true,
    blending: THREE.AdditiveBlending,
    side: THREE.BackSide,
    depthWrite: false,
  });
}

// Module-level scratch vectors to keep render loop allocation-free
const _seatLocal = new THREE.Vector3();
const _quat = new THREE.Quaternion();
const _eulerTmp = new THREE.Euler();
const _forward = new THREE.Vector3();
const _right = new THREE.Vector3();
const _up = new THREE.Vector3();

export function buildSpaceAndFlight(scene: THREE.Scene, maxAnisotropy = 4): SpaceAndFlightHandles {
  const safeAniso = Math.min(8, Math.max(1, maxAnisotropy));
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  // Generate Shared Full-HD Planet & Milky Way Textures
  const earthMaps = createHdEarthTextures(safeAniso);
  const cloudTex = createHdCloudTexture(safeAniso);
  const milkyWayTex = createHdMilkyWaySkybox(safeAniso);
  const marsMaps = createHdMarsTexture(safeAniso);
  const jupTex = createHdJupiterTexture(safeAniso);
  const satMaps = createHdSaturnAndRingTextures(safeAniso);
  const moonMaps = createHdMoonTexture(safeAniso);
  const glowSpriteTex = createSoftGlowSprite();
  textures.push(
    earthMaps.albedo,
    earthMaps.bump,
    earthMaps.roughness,
    cloudTex,
    milkyWayTex,
    marsMaps.map,
    marsMaps.bump,
    jupTex,
    satMaps.body,
    satMaps.ring,
    moonMaps.map,
    moonMaps.bump,
    glowSpriteTex,
  );

  // =========================================================
  // 1. 3D EXPLORER AIRPLANE (flies over city, beach, mela & high Earth horizon)
  // =========================================================
  const airplaneGroup = new THREE.Group();
  airplaneGroup.name = 'motka_motki_explorer_airplane';
  airplaneGroup.position.set(0, 24, 0);
  scene.add(airplaneGroup);

  const planeBodyMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xfff8f0, roughness: 0.24, metalness: 0.42 }),
  );
  const planeAccentMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xd9483b, roughness: 0.28, metalness: 0.3 }),
  );
  const planeGoldMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.22, metalness: 0.68 }),
  );
  const cabinGlassMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xc2ecff,
      transparent: true,
      opacity: 0.3,
      roughness: 0.06,
      metalness: 0.12,
    }),
  );
  const seatMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x3b261d, roughness: 0.65 }));

  const hull = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.16, 0.94, 6.4, 24)), planeBodyMat);
  hull.rotation.x = Math.PI / 2;
  hull.castShadow = true;
  airplaneGroup.add(hull);

  const nose = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(1.14, 1.65, 24)), planeAccentMat);
  nose.rotation.x = Math.PI / 2;
  nose.position.z = 4.02;
  airplaneGroup.add(nose);

  const tailCone = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.94, 1.75, 20)), planeAccentMat);
  tailCone.rotation.x = -Math.PI / 2;
  tailCone.position.z = -4.05;
  airplaneGroup.add(tailCone);

  const cabinFloor = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.88, 0.24, 3.65)), seatMat);
  cabinFloor.position.set(0, 0.48, 0.25);
  airplaneGroup.add(cabinFloor);

  // Illuminated cockpit avionics dashboard
  const dashMat = trackMat(new THREE.MeshBasicMaterial({ color: 0x22d3ee }));
  const cockpitDash = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.35, 0.18, 0.28)), dashMat);
  cockpitDash.position.set(0, 0.92, 1.82);
  airplaneGroup.add(cockpitDash);

  const planeSeatLocalCoords: Array<[number, number, number]> = [
    [-0.45, 0.68, 1.05], // Motka
    [0.45, 0.68, 1.05], // Motki
    [-0.45, 0.68, -0.45], // Choco
    [0.45, 0.68, -0.45], // Jaggu
  ];
  for (const [sx, sy, sz] of planeSeatLocalCoords) {
    const cushion = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.58, 0.16, 0.54)), planeAccentMat);
    cushion.position.set(sx, sy - 0.12, sz);
    airplaneGroup.add(cushion);
    const back = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.56, 0.65, 0.12)), planeAccentMat);
    back.position.set(sx, sy + 0.18, sz - 0.24);
    airplaneGroup.add(back);
  }

  const canopy = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(1.24, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.52)),
    cabinGlassMat,
  );
  canopy.scale.set(0.96, 1.08, 2.08);
  canopy.position.set(0, 0.72, 0.35);
  airplaneGroup.add(canopy);

  const mainWing = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(10.2, 0.18, 1.85)), planeBodyMat);
  mainWing.position.set(0, -0.05, 0.55);
  mainWing.castShadow = true;
  airplaneGroup.add(mainWing);

  const wingStripe = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(10.24, 0.2, 0.38)), planeGoldMat);
  wingStripe.position.set(0, -0.04, 0.05);
  airplaneGroup.add(wingStripe);

  // Swept winglets
  for (const side of [-1, 1]) {
    const winglet = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 0.78, 0.85)), planeAccentMat);
    winglet.position.set(side * 5.1, 0.28, 0.35);
    winglet.rotation.z = side * -0.22;
    airplaneGroup.add(winglet);
  }

  const hTail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.0, 0.14, 0.92)), planeAccentMat);
  hTail.position.set(0, 0.28, -3.65);
  airplaneGroup.add(hTail);

  const vTail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.18, 1.72, 1.18)), planeAccentMat);
  vTail.position.set(0, 1.05, -3.6);
  airplaneGroup.add(vTail);

  const navRed = trackMat(new THREE.MeshBasicMaterial({ color: 0xff3b3b }));
  const navGreen = trackMat(new THREE.MeshBasicMaterial({ color: 0x22c55e }));
  const lightLeft = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.18, 10, 10)), navRed);
  lightLeft.position.set(-5.15, 0.68, 0.35);
  airplaneGroup.add(lightLeft);
  const lightRight = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.18, 10, 10)), navGreen);
  lightRight.position.set(5.15, 0.68, 0.35);
  airplaneGroup.add(lightRight);

  const engineFlameMat = trackMat(
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.82 }),
  );
  const propellerGroup = new THREE.Group();
  propellerGroup.position.set(0, 0, 4.82);
  const propHub = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.24, 12, 12)), planeGoldMat);
  propellerGroup.add(propHub);
  const blade1 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.55, 0.22, 0.06)), seatMat);
  const blade2 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.22, 2.55, 0.06)), seatMat);
  propellerGroup.add(blade1, blade2);
  airplaneGroup.add(propellerGroup);

  const planeJets: THREE.Mesh[] = [];
  for (const side of [-1, 1]) {
    const pod = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.34, 0.28, 1.32, 14)), planeGoldMat);
    pod.rotation.x = Math.PI / 2;
    pod.position.set(side * 2.35, -0.34, 0.55);
    airplaneGroup.add(pod);
    const jet = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.26, 0.95, 12)), engineFlameMat);
    jet.rotation.x = -Math.PI / 2;
    jet.position.set(side * 2.35, -0.34, -0.52);
    airplaneGroup.add(jet);
    planeJets.push(jet);
  }

  // =========================================================
  // 1B. HIGH-ALTITUDE REAL EARTH CURVATURE HORIZON (visible when Airplane climbs up!)
  // =========================================================
  const earthHorizonGroup = new THREE.Group();
  earthHorizonGroup.name = 'high_altitude_earth_horizon';
  earthHorizonGroup.position.set(0, -472, 0);
  earthHorizonGroup.visible = false;
  scene.add(earthHorizonGroup);

  const earthHorizonSurfaceMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: earthMaps.albedo,
      bumpMap: earthMaps.bump,
      bumpScale: 1.6,
      roughnessMap: earthMaps.roughness,
      roughness: 0.72,
      metalness: 0.08,
      transparent: true,
      opacity: 0,
    }),
  );
  const earthHorizonMesh = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(482, 72, 48)),
    earthHorizonSurfaceMat,
  );
  earthHorizonMesh.rotation.z = 0.22;
  earthHorizonMesh.rotation.x = 0.38;
  earthHorizonGroup.add(earthHorizonMesh);

  const earthHorizonCloudsMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: cloudTex,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      roughness: 0.92,
    }),
  );
  const earthHorizonClouds = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(484.5, 64, 42)),
    earthHorizonCloudsMat,
  );
  earthHorizonClouds.rotation.copy(earthHorizonMesh.rotation);
  earthHorizonGroup.add(earthHorizonClouds);

  const earthHorizonAtmoMat = trackMat(createAtmosphereShader(0x38bdf8, 3.2, 1.05));
  const earthHorizonAtmo = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(493, 56, 36)),
    earthHorizonAtmoMat,
  );
  earthHorizonGroup.add(earthHorizonAtmo);

  // =========================================================
  // 2. OUTER SPACE DOME + FULL-HD EARTH + PLANETS + MILKY WAY GALAXY + ROCKET
  // =========================================================
  const SPACE_Y = 250;
  const spaceDomeGroup = new THREE.Group();
  spaceDomeGroup.name = 'outer_space_galaxy_dome';
  spaceDomeGroup.position.set(0, SPACE_Y, 0);
  spaceDomeGroup.visible = false;
  scene.add(spaceDomeGroup);

  // Full HD 2048x1024 Milky Way Nebula Skybox
  const spaceBackdrop = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(210, 48, 32)),
    trackMat(
      new THREE.MeshBasicMaterial({
        map: milkyWayTex,
        side: THREE.BackSide,
        depthWrite: false,
      }),
    ),
  );
  spaceDomeGroup.add(spaceBackdrop);

  // 5,500 sparkling multi-spectral 3D stars with soft radial glow sprite
  const spaceStarCount = 5500;
  const spPos = new Float32Array(spaceStarCount * 3);
  const spCol = new Float32Array(spaceStarCount * 3);
  for (let i = 0; i < spaceStarCount; i++) {
    const theta = ((i * 137.508) % 360) * (Math.PI / 180);
    const u = ((i * 73) % 2000) / 1000 - 1;
    const rad = 138 + (i % 62);
    const s = Math.sqrt(Math.max(0, 1 - u * u));
    spPos[i * 3] = rad * s * Math.cos(theta);
    spPos[i * 3 + 1] = rad * u;
    spPos[i * 3 + 2] = rad * s * Math.sin(theta);
    const huePick = i % 6;
    spCol[i * 3] = huePick === 1 ? 0.68 : huePick === 4 ? 1.0 : 0.96;
    spCol[i * 3 + 1] = huePick === 2 ? 0.86 : huePick === 4 ? 0.82 : 0.95;
    spCol[i * 3 + 2] = huePick === 3 ? 0.72 : 1.0;
  }
  const spGeo = trackGeo(new THREE.BufferGeometry());
  spGeo.setAttribute('position', new THREE.BufferAttribute(spPos, 3));
  spGeo.setAttribute('color', new THREE.BufferAttribute(spCol, 3));
  const spaceStars = new THREE.Points(
    spGeo,
    trackMat(
      new THREE.PointsMaterial({
        size: 1.75,
        map: glowSpriteTex,
        vertexColors: true,
        transparent: true,
        opacity: 0.96,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    ),
  );
  spaceDomeGroup.add(spaceStars);

  // Full HD Planet Earth (2048px albedo + relief bumpMap + oceanic roughnessMap + Rayleigh atmosphere)
  const earthGroup = new THREE.Group();
  earthGroup.position.set(0, -6, -16);
  spaceDomeGroup.add(earthGroup);

  const earthMesh = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(18.5, 64, 48)),
    trackMat(
      new THREE.MeshStandardMaterial({
        map: earthMaps.albedo,
        bumpMap: earthMaps.bump,
        bumpScale: 0.32,
        roughnessMap: earthMaps.roughness,
        roughness: 0.78,
        metalness: 0.08,
      }),
    ),
  );
  earthMesh.rotation.z = 0.23; // Realistic axial tilt
  earthGroup.add(earthMesh);

  const cloudsShell = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(18.92, 56, 40)),
    trackMat(
      new THREE.MeshStandardMaterial({
        map: cloudTex,
        transparent: true,
        opacity: 0.88,
        depthWrite: false,
        roughness: 0.94,
      }),
    ),
  );
  cloudsShell.rotation.z = 0.23;
  earthGroup.add(cloudsShell);

  const earthAtmoMat = trackMat(createAtmosphereShader(0x38bdf8, 3.6, 1.0));
  const earthAtmo = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(20.1, 48, 36)), earthAtmoMat);
  earthGroup.add(earthAtmo);

  // Cratered HD Moon orbiting Earth
  const moonMesh = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(4.4, 36, 28)),
    trackMat(
      new THREE.MeshStandardMaterial({
        map: moonMaps.map,
        bumpMap: moonMaps.bump,
        bumpScale: 0.16,
        roughness: 0.94,
      }),
    ),
  );
  moonMesh.position.set(30, 6, -14);
  spaceDomeGroup.add(moonMesh);

  // Full HD Mars with polar ice & canyons
  const marsMesh = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(7.2, 42, 32)),
    trackMat(
      new THREE.MeshStandardMaterial({
        map: marsMaps.map,
        bumpMap: marsMaps.bump,
        bumpScale: 0.22,
        roughness: 0.85,
      }),
    ),
  );
  marsMesh.position.set(-52, 12, -32);
  spaceDomeGroup.add(marsMesh);

  // Full HD Saturn with Cassini-Division Rings
  const saturnGroup = new THREE.Group();
  saturnGroup.position.set(54, 18, -58);
  const saturnBody = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(9.6, 44, 32)),
    trackMat(new THREE.MeshStandardMaterial({ map: satMaps.body, roughness: 0.72 })),
  );
  saturnGroup.add(saturnBody);

  // Radial UVs on RingGeometry so radial ring texture maps cleanly from inner to outer edge
  const ringGeo = trackGeo(new THREE.RingGeometry(12.2, 22.8, 72, 1));
  const ringPosAttr = ringGeo.attributes.position;
  const ringUvAttr = ringGeo.attributes.uv;
  for (let i = 0; i < ringPosAttr.count; i++) {
    const rx = ringPosAttr.getX(i);
    const ry = ringPosAttr.getY(i);
    const dist = Math.hypot(rx, ry);
    const vNorm = THREE.MathUtils.clamp((dist - 12.2) / (22.8 - 12.2), 0, 1);
    const ang = (Math.atan2(ry, rx) + Math.PI) / (Math.PI * 2);
    ringUvAttr.setXY(i, ang, vNorm);
  }
  const saturnRing = new THREE.Mesh(
    ringGeo,
    trackMat(
      new THREE.MeshStandardMaterial({
        map: satMaps.ring,
        side: THREE.DoubleSide,
        transparent: true,
        roughness: 0.65,
        depthWrite: false,
      }),
    ),
  );
  saturnRing.rotation.x = Math.PI * 0.41;
  saturnRing.rotation.y = 0.24;
  saturnGroup.add(saturnRing);
  spaceDomeGroup.add(saturnGroup);

  // Full HD Jupiter with Great Red Spot
  const jupiterMesh = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(13.2, 48, 36)),
    trackMat(new THREE.MeshStandardMaterial({ map: jupTex, roughness: 0.72 })),
  );
  jupiterMesh.position.set(-46, -10, 52);
  spaceDomeGroup.add(jupiterMesh);

  // Full HD Dual-Layer Barred Spiral Galaxy Nebula
  const galaxyGroup = new THREE.Group();
  galaxyGroup.position.set(0, 34, -92);
  galaxyGroup.rotation.x = 0.52;

  const gArmCount = 3800;
  const gPos = new Float32Array(gArmCount * 3);
  const gCol = new Float32Array(gArmCount * 3);
  for (let i = 0; i < gArmCount; i++) {
    const arm = i % 4;
    const tRatio = i / gArmCount;
    const radius = 2.2 + Math.pow(tRatio, 0.86) * 44;
    const spin = radius * 0.23 + arm * ((Math.PI * 2) / 4);
    const scatterR = (hash2(i * 1.13, arm + 3.1) - 0.5) * (2.6 + radius * 0.14);
    const scatterH = (hash2(i * 2.41, arm + 9.7) - 0.5) * (2.4 * Math.exp(-radius / 26) + 0.55);
    gPos[i * 3] = Math.cos(spin) * radius + scatterR;
    gPos[i * 3 + 1] = scatterH;
    gPos[i * 3 + 2] = Math.sin(spin) * radius + scatterR;

    const mix = Math.min(1, radius / 44);
    const isPinkKnot = i % 13 === 0 && radius > 10;
    if (isPinkKnot) {
      gCol[i * 3] = 1.0;
      gCol[i * 3 + 1] = 0.42;
      gCol[i * 3 + 2] = 0.84;
    } else {
      gCol[i * 3] = THREE.MathUtils.lerp(1.0, 0.36, mix);
      gCol[i * 3 + 1] = THREE.MathUtils.lerp(0.9, 0.66, mix);
      gCol[i * 3 + 2] = THREE.MathUtils.lerp(0.68, 1.0, mix);
    }
  }
  const gGeo = trackGeo(new THREE.BufferGeometry());
  gGeo.setAttribute('position', new THREE.BufferAttribute(gPos, 3));
  gGeo.setAttribute('color', new THREE.BufferAttribute(gCol, 3));
  const galaxyPoints = new THREE.Points(
    gGeo,
    trackMat(
      new THREE.PointsMaterial({
        size: 2.35,
        map: glowSpriteTex,
        vertexColors: true,
        transparent: true,
        opacity: 0.94,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    ),
  );
  galaxyGroup.add(galaxyPoints);

  const galaxyCoreMat = trackMat(
    new THREE.SpriteMaterial({
      map: glowSpriteTex,
      color: 0xffdf9a,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  const galaxyCoreHalo = new THREE.Sprite(galaxyCoreMat);
  galaxyCoreHalo.scale.set(22, 22, 1);
  galaxyGroup.add(galaxyCoreHalo);

  const galaxyInnerCore = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(3.1, 20, 20)),
    trackMat(new THREE.MeshBasicMaterial({ color: 0xfff3d0, transparent: true, opacity: 0.92 })),
  );
  galaxyGroup.add(galaxyInnerCore);
  spaceDomeGroup.add(galaxyGroup);

  // Orbiting Asteroid Belt & Shooting Comets
  const astCount = 95;
  const astGeo = trackGeo(new THREE.DodecahedronGeometry(0.45, 0));
  const astMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x8b8680, roughness: 0.92 }));
  const asteroidBelt = new THREE.InstancedMesh(astGeo, astMat, astCount);
  const _astMat4 = new THREE.Matrix4();
  const _astPos = new THREE.Vector3();
  const _astQuat = new THREE.Quaternion();
  const _astScale = new THREE.Vector3();
  for (let i = 0; i < astCount; i++) {
    const ang = (i / astCount) * Math.PI * 2 + hash2(i, 4) * 0.2;
    const rad = 66 + (hash2(i, 9) - 0.5) * 14;
    _astPos.set(Math.cos(ang) * rad, (hash2(i, 12) - 0.5) * 7, -14 + Math.sin(ang) * rad);
    _astQuat.setFromEuler(_eulerTmp.set(i * 0.5, i * 0.9, i * 0.3));
    const s = 0.55 + hash2(i, 19) * 1.4;
    _astScale.set(s, s * 0.78, s * 1.15);
    _astMat4.compose(_astPos, _astQuat, _astScale);
    asteroidBelt.setMatrixAt(i, _astMat4);
  }
  spaceDomeGroup.add(asteroidBelt);

  const cometGroup = new THREE.Group();
  const cometHead = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.62, 12, 12)),
    trackMat(new THREE.MeshBasicMaterial({ color: 0xbae6fd })),
  );
  const cometTail = new THREE.Mesh(
    trackGeo(new THREE.ConeGeometry(0.55, 6.8, 12)),
    trackMat(new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.48 })),
  );
  cometTail.rotation.x = Math.PI / 2;
  cometTail.position.z = -3.4;
  cometGroup.add(cometHead, cometTail);
  spaceDomeGroup.add(cometGroup);

  // Space Sunlight & Fill Light
  const spaceSunLight = new THREE.DirectionalLight(0xfff6e5, 2.45);
  spaceSunLight.position.set(55, 38, 42);
  spaceDomeGroup.add(spaceSunLight);
  const spaceAmbient = new THREE.AmbientLight(0x4b689b, 0.85);
  spaceDomeGroup.add(spaceAmbient);

  // =========================================================
  // 3. 3D SPACE EXPLORER ROCKET
  // =========================================================
  const rocketGroup = new THREE.Group();
  rocketGroup.name = 'motka_motki_space_rocket';
  rocketGroup.position.set(0, 6, 14);
  spaceDomeGroup.add(rocketGroup);

  const rocketHullMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.22, metalness: 0.48 }),
  );
  const rocketRedMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xe11d48, roughness: 0.28, metalness: 0.36 }),
  );
  const rocketGoldMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.24, metalness: 0.72 }),
  );

  const rBody = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.4, 1.54, 6.4, 28)), rocketHullMat);
  rBody.rotation.x = Math.PI / 2;
  rocketGroup.add(rBody);

  const rNose = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(1.4, 2.45, 28)), rocketRedMat);
  rNose.rotation.x = Math.PI / 2;
  rNose.position.z = 4.4;
  rocketGroup.add(rNose);

  const rCollar = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.58, 1.58, 0.46, 28)), rocketGoldMat);
  rCollar.rotation.x = Math.PI / 2;
  rCollar.position.z = -2.85;
  rocketGroup.add(rCollar);

  for (let f = 0; f < 4; f++) {
    const fin = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.18, 1.4, 1.6)), rocketRedMat);
    const ang = (f * Math.PI) / 2 + Math.PI / 4;
    fin.position.set(Math.cos(ang) * 1.48, Math.sin(ang) * 1.48, -2.55);
    fin.rotation.z = ang + Math.PI / 2;
    rocketGroup.add(fin);
  }

  const rCabinFloor = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.05, 0.22, 3.6)), seatMat);
  rCabinFloor.position.set(0, 0.65, 0.4);
  rocketGroup.add(rCabinFloor);

  for (const [sx, sy, sz] of planeSeatLocalCoords) {
    const cushion = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.6, 0.16, 0.56)), rocketGoldMat);
    cushion.position.set(sx, sy + 0.12, sz);
    rocketGroup.add(cushion);
  }

  const rCanopy = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(1.44, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.55)),
    cabinGlassMat,
  );
  rCanopy.scale.set(0.95, 1.02, 1.85);
  rCanopy.position.set(0, 0.92, 0.45);
  rocketGroup.add(rCanopy);

  const flameOuterMat = trackMat(
    new THREE.MeshBasicMaterial({ color: 0xf97316, transparent: true, opacity: 0.88 }),
  );
  const flameInnerMat = trackMat(
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.96 }),
  );
  const plasmaFlameOuter = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(1.08, 3.5, 16)), flameOuterMat);
  plasmaFlameOuter.rotation.x = -Math.PI / 2;
  plasmaFlameOuter.position.z = -4.88;
  rocketGroup.add(plasmaFlameOuter);

  const plasmaFlameInner = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.58, 2.3, 14)), flameInnerMat);
  plasmaFlameInner.rotation.x = -Math.PI / 2;
  plasmaFlameInner.position.z = -4.28;
  rocketGroup.add(plasmaFlameInner);

  // =========================================================
  // 4. INTERACTIVE PILOT PHYSICS STATE (AIRPLANE & ROCKET)
  // =========================================================
  const planeState = {
    x: 28,
    y: 23,
    z: 0,
    heading: Math.PI,
    pitch: 0,
    roll: -0.18,
    speed: 14,
    orbitAngle: 0,
    highAltFactor: 0,
  };

  const rocketState = {
    x: 0,
    y: 7.5,
    z: 14,
    heading: -Math.PI / 2,
    pitch: 0,
    roll: -0.12,
    speed: 16,
    orbitAngle: 0,
    focusX: 0,
    focusY: -6,
    focusZ: -16,
  };

  const updateSeats = (
    group: THREE.Group,
    seatOffsetY: number,
    outSeats: [SeatPose, SeatPose, SeatPose, SeatPose],
  ) => {
    group.updateMatrixWorld(true);
    _quat.setFromEuler(group.rotation);
    const eulerY = _eulerTmp.setFromQuaternion(_quat, 'YXZ').y;
    for (let i = 0; i < 4; i++) {
      const [lx, ly, lz] = planeSeatLocalCoords[i];
      _seatLocal.set(lx, ly + seatOffsetY, lz);
      group.localToWorld(_seatLocal);
      outSeats[i] = {
        x: _seatLocal.x,
        y: _seatLocal.y,
        z: _seatLocal.z,
        yaw: eulerY,
      };
    }
  };

  const updateAirplane: SpaceAndFlightHandles['updateAirplane'] = (
    dt,
    t,
    control,
    outSeats,
    outCamPos,
    outCamTarget,
    outTelemetry,
  ) => {
    const safeDt = Math.min(dt, 0.05);
    const boostMult = control.boost ? 1.85 : 1.0;

    if (control.manualMode) {
      const turnRate = 1.45;
      planeState.heading -= control.steer * turnRate * safeDt;
      const targetSpeed = (12 + control.throttle * 12) * boostMult;
      planeState.speed = THREE.MathUtils.damp(planeState.speed, targetSpeed, 4.2, safeDt);
      const climbRate = control.pitch * 18 * (control.boost ? 1.35 : 1.0);
      planeState.y = THREE.MathUtils.clamp(planeState.y + climbRate * safeDt, 15, 110);

      planeState.x += Math.sin(planeState.heading) * planeState.speed * safeDt;
      planeState.z += Math.cos(planeState.heading) * planeState.speed * safeDt;

      // Gently bank back inward if plane flies far past +-110 boundary
      const distSq = planeState.x * planeState.x + planeState.z * planeState.z;
      if (distSq > 115 * 115) {
        const inwardHeading = Math.atan2(-planeState.x, -planeState.z);
        const diff = Math.atan2(
          Math.sin(inwardHeading - planeState.heading),
          Math.cos(inwardHeading - planeState.heading),
        );
        planeState.heading += diff * safeDt * 1.4;
      }

      planeState.pitch = THREE.MathUtils.damp(planeState.pitch, -control.pitch * 0.36, 5.5, safeDt);
      planeState.roll = THREE.MathUtils.damp(planeState.roll, -control.steer * 0.52, 5.5, safeDt);
    } else {
      // Autopilot tour over chosen Air Destination
      let cx = 0;
      let cz = 0;
      let rx = 28;
      let rz = 24;
      let altTarget = 23 + Math.sin(t * 0.65) * 2.2;
      let angularSpeed = 0.24 * boostMult;

      if (control.targetBody === 'beach') {
        cx = -24;
        cz = 28;
        rx = 22;
        rz = 18;
        altTarget = 20 + Math.sin(t * 0.7) * 2.0;
      } else if (control.targetBody === 'mela') {
        cx = -26;
        cz = -26;
        rx = 22;
        rz = 20;
        altTarget = 25 + Math.sin(t * 0.7) * 2.0;
      } else if (control.targetBody === 'stratosphere') {
        cx = 0;
        cz = 0;
        rx = 42;
        rz = 36;
        altTarget = 88 + Math.sin(t * 0.4) * 3.0;
        angularSpeed = 0.17 * boostMult;
      }

      planeState.orbitAngle += angularSpeed * safeDt;
      const desiredX = cx + Math.cos(planeState.orbitAngle) * rx;
      const desiredZ = cz + Math.sin(planeState.orbitAngle) * rz;
      const dx = -Math.sin(planeState.orbitAngle) * rx;
      const dz = Math.cos(planeState.orbitAngle) * rz;
      const desiredHeading = Math.atan2(dx, dz);

      const lerpK = 1 - Math.exp(-3.0 * safeDt);
      planeState.x = THREE.MathUtils.lerp(planeState.x, desiredX, lerpK);
      planeState.z = THREE.MathUtils.lerp(planeState.z, desiredZ, lerpK);
      planeState.y = THREE.MathUtils.damp(planeState.y, altTarget, 2.2, safeDt);

      const hDiff = Math.atan2(
        Math.sin(desiredHeading - planeState.heading),
        Math.cos(desiredHeading - planeState.heading),
      );
      planeState.heading += hDiff * lerpK;
      planeState.speed = THREE.MathUtils.damp(planeState.speed, 16 * boostMult, 3.0, safeDt);
      planeState.pitch = THREE.MathUtils.damp(planeState.pitch, (planeState.y - altTarget) * 0.04, 4.0, safeDt);
      planeState.roll = THREE.MathUtils.damp(planeState.roll, -0.22, 4.0, safeDt);
    }

    airplaneGroup.position.set(planeState.x, planeState.y, planeState.z);
    airplaneGroup.rotation.set(planeState.pitch, planeState.heading, planeState.roll, 'YXZ');
    propellerGroup.rotation.z = t * (control.boost ? 44 : 28);
    const jetScale = control.boost ? 1.55 + Math.sin(t * 36) * 0.2 : 0.9 + Math.sin(t * 28) * 0.12;
    for (const j of planeJets) j.scale.set(1, jetScale, 1);

    // High-altitude Real Curved Earth Horizon smoothly appears as Airplane climbs above 34m!
    const highAlt = THREE.MathUtils.clamp((planeState.y - 34) / 44, 0, 1);
    planeState.highAltFactor = highAlt;
    earthHorizonGroup.visible = highAlt > 0.01;
    if (earthHorizonGroup.visible) {
      earthHorizonGroup.position.set(planeState.x * 0.28, -476 + planeState.y * 0.25, planeState.z * 0.28);
      earthHorizonMesh.rotation.y = t * 0.012;
      earthHorizonClouds.rotation.y = t * 0.018;
      earthHorizonSurfaceMat.opacity = highAlt;
      earthHorizonCloudsMat.opacity = highAlt * 0.85;
      earthHorizonAtmoMat.uniforms.uOpacityScale.value = highAlt;
    }

    updateSeats(airplaneGroup, -0.05, outSeats);

    _forward.set(Math.sin(planeState.heading), 0, Math.cos(planeState.heading));
    _right.set(Math.cos(planeState.heading), 0, -Math.sin(planeState.heading));
    const camPullBack = THREE.MathUtils.lerp(8.2, 11.2, highAlt);
    const camLift = THREE.MathUtils.lerp(2.9, 4.4, highAlt);
    outCamTarget
      .set(planeState.x, planeState.y + 0.65 - highAlt * 1.15, planeState.z)
      .addScaledVector(_forward, 1.4);
    outCamPos
      .set(planeState.x, planeState.y + camLift, planeState.z)
      .addScaledVector(_forward, -camPullBack)
      .addScaledVector(_right, control.manualMode ? 1.8 : 3.6);

    outTelemetry.mode = 'airplane';
    outTelemetry.altitudeM = Math.round(planeState.y * 120); // Realistic feet/meters feel (2.7 km .. 13.2 km stratosphere!)
    outTelemetry.speedKmh = Math.round(planeState.speed * 42);
    outTelemetry.headingDeg = Math.round(((planeState.heading * 180) / Math.PI + 360) % 360);
    outTelemetry.targetBody = control.targetBody;
    outTelemetry.manualMode = control.manualMode;
    outTelemetry.boost = control.boost;
  };

  const updateSpaceRocket: SpaceAndFlightHandles['updateSpaceRocket'] = (
    dt,
    t,
    control,
    outSeats,
    outCamPos,
    outCamTarget,
    outTelemetry,
  ) => {
    const safeDt = Math.min(dt, 0.05);
    const boostMult = control.boost ? 2.15 : 1.0;

    // Smoothly animate Full-HD planets, asteroid belt, Galaxy & passing comet
    earthMesh.rotation.y = t * 0.055;
    cloudsShell.rotation.y = t * 0.082;
    marsMesh.rotation.y = t * 0.045;
    jupiterMesh.rotation.y = t * 0.085;
    saturnGroup.rotation.y = t * 0.05;
    galaxyGroup.rotation.y = t * 0.032;
    asteroidBelt.rotation.y = t * 0.025;
    moonMesh.position.set(
      Math.cos(t * 0.12) * 32,
      6 + Math.sin(t * 0.18) * 3,
      -16 + Math.sin(t * 0.12) * 30,
    );
    const cometAng = t * 0.28;
    cometGroup.position.set(Math.cos(cometAng) * 95, 22 + Math.sin(cometAng * 2) * 10, Math.sin(cometAng) * 95);
    cometGroup.rotation.y = -cometAng;

    if (control.manualMode) {
      const turnRate = 1.55;
      rocketState.heading -= control.steer * turnRate * safeDt;
      const targetSpeed = (15 + control.throttle * 18) * boostMult;
      rocketState.speed = THREE.MathUtils.damp(rocketState.speed, targetSpeed, 4.0, safeDt);
      rocketState.y = THREE.MathUtils.clamp(rocketState.y + control.pitch * 22 * boostMult * safeDt, -55, 78);
      rocketState.x += Math.sin(rocketState.heading) * rocketState.speed * safeDt;
      rocketState.z += Math.cos(rocketState.heading) * rocketState.speed * safeDt;

      // Soft celestial boundary inside the Milky Way dome
      const dist = Math.hypot(rocketState.x, rocketState.z);
      if (dist > 132) {
        const inward = Math.atan2(-rocketState.x, -rocketState.z);
        const diff = Math.atan2(
          Math.sin(inward - rocketState.heading),
          Math.cos(inward - rocketState.heading),
        );
        rocketState.heading += diff * safeDt * 1.8;
      }

      rocketState.pitch = THREE.MathUtils.damp(rocketState.pitch, -control.pitch * 0.42, 5.5, safeDt);
      rocketState.roll = THREE.MathUtils.damp(rocketState.roll, -control.steer * 0.58, 5.5, safeDt);
    } else {
      // Celestial Body Autopilot Orbit / Warp
      let cx = 0;
      let cy = -4;
      let cz = -16;
      let rx = 28;
      let rz = 25;
      let angularSpeed = 0.25 * boostMult;

      if (control.targetBody === 'moon') {
        cx = moonMesh.position.x;
        cy = moonMesh.position.y + 1.5;
        cz = moonMesh.position.z;
        rx = 11.5;
        rz = 11.5;
        angularSpeed = 0.36 * boostMult;
      } else if (control.targetBody === 'mars') {
        cx = marsMesh.position.x;
        cy = marsMesh.position.y + 2;
        cz = marsMesh.position.z;
        rx = 15;
        rz = 15;
      } else if (control.targetBody === 'saturn') {
        cx = saturnGroup.position.x;
        cy = saturnGroup.position.y + 3;
        cz = saturnGroup.position.z;
        rx = 26;
        rz = 26;
      } else if (control.targetBody === 'jupiter') {
        cx = jupiterMesh.position.x;
        cy = jupiterMesh.position.y + 2.5;
        cz = jupiterMesh.position.z;
        rx = 23;
        rz = 23;
      } else if (control.targetBody === 'galaxy') {
        cx = galaxyGroup.position.x;
        cy = galaxyGroup.position.y - 4;
        cz = galaxyGroup.position.z + 24;
        rx = 26;
        rz = 16;
        angularSpeed = 0.2 * boostMult;
      }

      const focusLerp = 1 - Math.exp(-2.2 * safeDt);
      rocketState.focusX = THREE.MathUtils.lerp(rocketState.focusX, cx, focusLerp);
      rocketState.focusY = THREE.MathUtils.lerp(rocketState.focusY, cy, focusLerp);
      rocketState.focusZ = THREE.MathUtils.lerp(rocketState.focusZ, cz, focusLerp);

      rocketState.orbitAngle += angularSpeed * safeDt;
      const desiredX = rocketState.focusX + Math.cos(rocketState.orbitAngle) * rx;
      const desiredZ = rocketState.focusZ + Math.sin(rocketState.orbitAngle) * rz;
      const desiredY = rocketState.focusY + 7 + Math.sin(t * 0.45) * 3.5;

      const dx = -Math.sin(rocketState.orbitAngle) * rx;
      const dz = Math.cos(rocketState.orbitAngle) * rz;
      const desiredHeading = Math.atan2(dx, dz);

      const moveK = 1 - Math.exp(-2.8 * safeDt);
      rocketState.x = THREE.MathUtils.lerp(rocketState.x, desiredX, moveK);
      rocketState.y = THREE.MathUtils.lerp(rocketState.y, desiredY, moveK);
      rocketState.z = THREE.MathUtils.lerp(rocketState.z, desiredZ, moveK);

      const hDiff = Math.atan2(
        Math.sin(desiredHeading - rocketState.heading),
        Math.cos(desiredHeading - rocketState.heading),
      );
      rocketState.heading += hDiff * moveK;
      rocketState.speed = THREE.MathUtils.damp(rocketState.speed, 22 * boostMult, 3.0, safeDt);
      rocketState.pitch = THREE.MathUtils.damp(rocketState.pitch, -Math.cos(t * 0.45) * 0.12, 4.0, safeDt);
      rocketState.roll = THREE.MathUtils.damp(rocketState.roll, -0.18, 4.0, safeDt);
    }

    rocketGroup.position.set(rocketState.x, rocketState.y, rocketState.z);
    rocketGroup.rotation.set(rocketState.pitch, rocketState.heading, rocketState.roll, 'YXZ');

    const flicker = (control.boost ? 1.65 : 0.92) + Math.sin(t * 38) * 0.24;
    plasmaFlameOuter.scale.set(control.boost ? 1.25 : 1, flicker, control.boost ? 1.25 : 1);
    plasmaFlameInner.scale.set(control.boost ? 1.2 : 1, flicker * 1.18, control.boost ? 1.2 : 1);

    updateSeats(rocketGroup, 0.22, outSeats);

    _forward.set(Math.sin(rocketState.heading), 0, Math.cos(rocketState.heading));
    _right.set(Math.cos(rocketState.heading), 0, -Math.sin(rocketState.heading));
    outCamTarget
      .set(rocketState.x, SPACE_Y + rocketState.y + 0.8, rocketState.z)
      .addScaledVector(_forward, 1.5);
    outCamPos
      .set(rocketState.x, SPACE_Y + rocketState.y + 3.4, rocketState.z)
      .addScaledVector(_forward, control.boost ? -10.4 : -9.2)
      .addScaledVector(_right, control.manualMode ? 2.2 : 4.4);

    outTelemetry.mode = 'rocket';
    outTelemetry.altitudeM = Math.round(408_000 + rocketState.y * 1500); // Orbital ISS/deep space altitude
    outTelemetry.speedKmh = Math.round(rocketState.speed * 1250);
    outTelemetry.headingDeg = Math.round(((rocketState.heading * 180) / Math.PI + 360) % 360);
    outTelemetry.targetBody = control.targetBody;
    outTelemetry.manualMode = control.manualMode;
    outTelemetry.boost = control.boost;
  };

  return {
    airplaneGroup,
    spaceDomeGroup,
    rocketGroup,
    earthMesh,
    cloudsShell,
    moonMesh,
    saturnGroup,
    marsMesh,
    jupiterMesh,
    galaxyGroup,
    earthHorizonGroup,
    getHighAltitudeFactor: () => planeState.highAltFactor,
    updateAirplane,
    updateSpaceRocket,
    setSpaceVisible: (visible: boolean) => {
      spaceDomeGroup.visible = visible;
    },
    dispose: () => {
      scene.remove(airplaneGroup, spaceDomeGroup, earthHorizonGroup);
      for (const g of geometries) g.dispose();
      for (const m of materials) m.dispose();
      for (const tx of textures) tx.dispose();
    },
  };
}
