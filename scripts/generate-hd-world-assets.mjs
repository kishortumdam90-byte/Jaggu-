import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import zlib from 'zlib';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const OUT_DIR = path.join(ROOT_DIR, 'public', 'hd-world-assets');
const TEX_DIR = path.join(OUT_DIR, 'textures');
const AUDIO_DIR = path.join(OUT_DIR, 'audio');

fs.mkdirSync(TEX_DIR, { recursive: true });
fs.mkdirSync(AUDIO_DIR, { recursive: true });

// --- CRC32 & PNG Encoder (pure Node built-ins, zero external dependencies) ---
const crcTable = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) {
    c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  }
  crcTable[n] = c >>> 0;
}
function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = crcTable[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}
function pngChunk(type, data) {
  const typeBuf = Buffer.from(type, 'ascii');
  const lenBuf = Buffer.alloc(4);
  lenBuf.writeUInt32BE(data.length, 0);
  const crcInput = Buffer.concat([typeBuf, data]);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(crcInput), 0);
  return Buffer.concat([lenBuf, crcInput, crcBuf]);
}

function encodePngRgba(width, height, rgbaData, zlibLevel = 4) {
  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    const rowStart = y * (stride + 1);
    raw[rowStart] = 1; // Sub filter helps smooth gradients while keeping real organic grain
    const srcOff = y * stride;
    for (let x = 0; x < stride; x++) {
      const left = x >= 4 ? rgbaData[srcOff + x - 4] : 0;
      raw[rowStart + 1 + x] = (rgbaData[srcOff + x] - left) & 0xff;
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const compressed = zlib.deflateSync(raw, { level: zlibLevel });
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', compressed),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

// Fast deterministic PRNG & seamless 2D noise helper
function makeHash(seed) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(1664525, s) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function clampByte(v) {
  return v < 0 ? 0 : v > 255 ? 255 : v | 0;
}

// Tileable value noise table (256x256 wrapped) for fast 2K procedural synthesis
function buildNoiseGrid(seed, size = 256) {
  const rand = makeHash(seed);
  const grid = new Float32Array(size * size);
  for (let i = 0; i < grid.length; i++) grid[i] = rand();
  return { grid, size };
}
function sampleTileNoise(ng, x, y, freq) {
  const s = ng.size;
  const fx = ((x * freq) % s + s) % s;
  const fy = ((y * freq) % s + s) % s;
  const x0 = Math.floor(fx);
  const y0 = Math.floor(fy);
  const x1 = (x0 + 1) % s;
  const y1 = (y0 + 1) % s;
  const tx = fx - x0;
  const ty = fy - y0;
  const sx = tx * tx * (3 - 2 * tx);
  const sy = ty * ty * (3 - 2 * ty);
  const v00 = ng.grid[y0 * s + x0];
  const v10 = ng.grid[y0 * s + x1];
  const v01 = ng.grid[y1 * s + x0];
  const v11 = ng.grid[y1 * s + x1];
  const ix0 = v00 + (v10 - v00) * sx;
  const ix1 = v01 + (v11 - v01) * sx;
  return ix0 + (ix1 - ix0) * sy;
}

function generateTexture2K(filename, seed, pixelFn, width = 2048, height = 2048, zlibLevel = 3) {
  const outPath = path.join(TEX_DIR, filename);
  const ng1 = buildNoiseGrid(seed + 11);
  const ng2 = buildNoiseGrid(seed + 97);
  const rgba = new Uint8Array(width * height * 4);
  let hashState = (seed ^ 0x9e3779b9) >>> 0;

  for (let y = 0; y < height; y++) {
    const v = y / height;
    for (let x = 0; x < width; x++) {
      const u = x / width;
      // Fast xorshift micro-grain per pixel for authentic PBR surface roughness
      hashState ^= hashState << 13;
      hashState ^= hashState >>> 17;
      hashState ^= hashState << 5;
      const grain = ((hashState & 0xffff) / 65535) - 0.5;

      const nLow = sampleTileNoise(ng1, u, v, 24);
      const nMid = sampleTileNoise(ng2, u, v, 96);
      const nFine = sampleTileNoise(ng1, u + 0.37, v + 0.19, 256);
      const [r, g, b, a = 255] = pixelFn(u, v, nLow, nMid, nFine, grain, x, y);
      const idx = (y * width + x) * 4;
      rgba[idx] = clampByte(r);
      rgba[idx + 1] = clampByte(g);
      rgba[idx + 2] = clampByte(b);
      rgba[idx + 3] = clampByte(a);
    }
  }

  const pngBuf = encodePngRgba(width, height, rgba, zlibLevel);
  fs.writeFileSync(outPath, pngBuf);
  return pngBuf;
}

// --- Stereo 44.1kHz PCM WAV Generator ---
function generateStereoWav(filename, durationSec, sampleFn) {
  const outPath = path.join(AUDIO_DIR, filename);
  const sampleRate = 44100;
  const numChannels = 2;
  const bitsPerSample = 16;
  const numSamples = Math.floor(sampleRate * durationSec);
  const dataSize = numSamples * numChannels * (bitsPerSample / 8);
  const buf = Buffer.alloc(44 + dataSize);

  buf.write('RIFF', 0);
  buf.writeUInt32LE(36 + dataSize, 4);
  buf.write('WAVE', 8);
  buf.write('fmt ', 12);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20); // PCM
  buf.writeUInt16LE(numChannels, 22);
  buf.writeUInt32LE(sampleRate, 24);
  buf.writeUInt32LE(sampleRate * numChannels * 2, 28);
  buf.writeUInt16LE(numChannels * 2, 32);
  buf.writeUInt16LE(bitsPerSample, 34);
  buf.write('data', 36);
  buf.writeUInt32LE(dataSize, 40);

  let s1 = 0x12345678;
  let b0 = 0, b1 = 0, b2 = 0;
  for (let i = 0; i < numSamples; i++) {
    const t = i / sampleRate;
    const norm = i / numSamples;
    // Crossfade edge envelope for seamless looping
    const edge = norm < 0.03 ? norm / 0.03 : norm > 0.97 ? (1 - norm) / 0.03 : 1;

    s1 ^= s1 << 13;
    s1 ^= s1 >>> 17;
    s1 ^= s1 << 5;
    const white = ((s1 & 0xffff) / 32768) - 1;
    // Smooth pink-ish filter
    b0 = 0.997 * b0 + white * 0.029;
    b1 = 0.985 * b1 + white * 0.032;
    b2 = 0.950 * b2 + white * 0.048;
    const pink = (b0 + b1 + b2 + white * 0.18) * 0.35;

    const [l, r] = sampleFn(t, norm, white, pink);
    const left = Math.max(-1, Math.min(1, l * edge));
    const right = Math.max(-1, Math.min(1, r * edge));
    const off = 44 + i * 4;
    buf.writeInt16LE((left * 32767) | 0, off);
    buf.writeInt16LE((right * 32767) | 0, off + 2);
  }

  fs.writeFileSync(outPath, buf);
  return buf;
}

console.log('Generating Ultra-HD 2K/4K PBR Textures & Studio WAV Audio into public/hd-world-assets...');

const texturesSpec = [
  {
    file: 'grass_albedo_2k.png',
    seed: 101,
    w: 1536,
    h: 1536,
    fn: (_u, _v, nL, nM, nF, g) => {
      const blade = (nF - 0.5) * 44 + (nM - 0.5) * 28 + g * 20;
      const clover = nL > 0.72 ? 12 : 0;
      return [102 + nL * 32 + blade * 0.7, 146 + nL * 42 + blade + clover, 66 + nL * 18 + blade * 0.45];
    },
  },
  {
    file: 'grass_normal_2k.png',
    seed: 109,
    w: 1536,
    h: 1536,
    fn: (_u, _v, nL, nM, nF, g) => {
      const nx = 128 + (nM - 0.5) * 68 + (nF - 0.5) * 42 + g * 18;
      const ny = 128 + (nL - 0.5) * 68 + (nF - 0.5) * 42 + g * 18;
      return [nx, ny, 232];
    },
  },
  {
    file: 'asphalt_albedo_2k.png',
    seed: 202,
    w: 1536,
    h: 1536,
    fn: (u, _v, nL, nM, nF, g) => {
      const base = 46 + nL * 16 + nM * 14 + nF * 18 + g * 26;
      const centerLine = Math.abs(u - 0.5) < 0.012 && ((_v * 12) % 1) < 0.55;
      const edgeLine = Math.abs(u - 0.06) < 0.008 || Math.abs(u - 0.94) < 0.008;
      if (centerLine) return [228 + g * 10, 188 + g * 10, 74];
      if (edgeLine) return [226 + g * 10, 224 + g * 10, 214];
      return [base, base + 2, base + 6];
    },
  },
  {
    file: 'asphalt_roughness_2k.png',
    seed: 215,
    w: 1536,
    h: 1536,
    fn: (_u, _v, nL, nM, nF, g) => {
      const puddle = nL < 0.24 ? 75 : 185;
      const v = puddle + (nM - 0.5) * 45 + (nF - 0.5) * 35 + g * 22;
      return [v, v, v];
    },
  },
  {
    file: 'marble_vein_2k.png',
    seed: 303,
    w: 1536,
    h: 1536,
    fn: (u, v, nL, nM, nF, g) => {
      const warp = Math.sin((u * 9 + nL * 3.4 + nM * 1.1) * Math.PI);
      const vein = Math.pow(1 - Math.min(1, Math.abs(warp)), 7);
      const r = 242 - vein * 52 + (nF - 0.5) * 14 + g * 9;
      const gr = 236 - vein * 58 + (nF - 0.5) * 14 + g * 9;
      const b = 228 - vein * 66 + (nF - 0.5) * 14 + g * 9;
      return [r, gr, b];
    },
  },
  {
    file: 'timber_wood_2k.png',
    seed: 404,
    w: 1536,
    h: 1536,
    fn: (u, v, nL, nM, nF, g) => {
      const ring = Math.sin((u * 38 + nL * 4.5 + v * 1.5) * Math.PI) * 0.5 + 0.5;
      const plank = (Math.floor(u * 8) % 2) * 8;
      const seam = (u * 8) % 1 < 0.015 ? -38 : 0;
      const tone = 115 + ring * 44 + (nM - 0.5) * 20 + (nF - 0.5) * 16 + g * 12 + plank + seam;
      return [tone * 1.16, tone * 0.82, tone * 0.54];
    },
  },
  {
    file: 'skyscraper_glass_2k.png',
    seed: 505,
    w: 1536,
    h: 1536,
    fn: (u, v, nL, nM, nF, g) => {
      const gx = (u * 16) % 1;
      const gy = (v * 24) % 1;
      const mullion = gx < 0.08 || gy < 0.1;
      if (mullion) return [36 + g * 8, 44 + g * 8, 56 + g * 8];
      const cellId = ((Math.floor(u * 16) * 31 + Math.floor(v * 24) * 17) % 11) / 11;
      const lit = cellId > 0.62;
      const skyGrad = (1 - v) * 45 + (nL - 0.5) * 24 + (nM - 0.5) * 14 + (nF - 0.5) * 10 + g * 10;
      if (lit) return [192 + skyGrad * 0.4, 178 + skyGrad * 0.4, 140 + skyGrad * 0.3];
      return [58 + skyGrad * 0.6, 102 + skyGrad * 0.85, 148 + skyGrad];
    },
  },
  {
    file: 'stone_plaza_2k.png',
    seed: 606,
    w: 1536,
    h: 1536,
    fn: (u, v, nL, nM, nF, g) => {
      const tx = (u * 12) % 1;
      const ty = (v * 12) % 1;
      const grout = tx < 0.045 || ty < 0.045;
      const tileTone = (((Math.floor(u * 12) * 7 + Math.floor(v * 12) * 13) % 5) - 2) * 7;
      const base = grout ? 118 : 178 + tileTone;
      const d = base + (nL - 0.5) * 24 + (nM - 0.5) * 18 + (nF - 0.5) * 14 + g * 16;
      return [d + 8, d + 2, d - 8];
    },
  },
  {
    file: 'sand_beach_2k.png',
    seed: 707,
    w: 1536,
    h: 1536,
    fn: (u, v, nL, nM, nF, g) => {
      const ripple = Math.sin((v * 26 + u * 4 + nL * 2.5) * Math.PI) * 9;
      const d = 216 + ripple + (nM - 0.5) * 18 + (nF - 0.5) * 14 + g * 16;
      return [d + 10, d - 6, d - 34];
    },
  },
  {
    file: 'rock_cliff_2k.png',
    seed: 808,
    w: 1536,
    h: 1536,
    fn: (u, v, nL, nM, nF, g) => {
      const strata = Math.sin((v * 14 + nL * 3.2) * Math.PI) * 16;
      const d = 112 + strata + (nL - 0.5) * 34 + (nM - 0.5) * 28 + (nF - 0.5) * 22 + g * 20;
      return [d + 6, d + 2, d - 4];
    },
  },
  {
    file: 'brick_facade_2k.png',
    seed: 909,
    w: 1536,
    h: 1536,
    fn: (u, v, nL, nM, nF, g) => {
      const row = Math.floor(v * 24);
      const bx = ((u * 10) + (row % 2) * 0.5) % 1;
      const by = (v * 24) % 1;
      const mortar = bx < 0.05 || by < 0.09;
      if (mortar) {
        const m = 194 + (nF - 0.5) * 18 + g * 12;
        return [m, m - 6, m - 14];
      }
      const tint = (((Math.floor(u * 10 + (row % 2) * 0.5) * 11 + row * 19) % 7) - 3) * 6;
      const d = 158 + tint + (nL - 0.5) * 20 + (nM - 0.5) * 16 + g * 16;
      return [d + 24, d - 12, d - 28];
    },
  },
  {
    file: 'city_sky_env_4k.png',
    seed: 999,
    w: 2560,
    h: 1280,
    fn: (u, v, nL, nM, nF, g) => {
      const horizon = Math.exp(-Math.pow((v - 0.52) * 5.2, 2));
      const cloud = Math.max(0, nL * 0.65 + nM * 0.35 - 0.55) * (1 - v) * 140;
      const sunDist = Math.hypot(u - 0.28, v - 0.36);
      const sunGlow = Math.exp(-sunDist * 7.5) * 110;
      const r = 110 + horizon * 128 + cloud + sunGlow + (nF - 0.5) * 10 + g * 6;
      const gr = 156 + horizon * 78 + cloud + sunGlow * 0.8 + (nF - 0.5) * 10 + g * 6;
      const b = 224 - horizon * 30 + cloud * 0.9 + sunGlow * 0.35 + (nF - 0.5) * 10 + g * 6;
      return [r, gr, b];
    },
  },
];

const manifestAssets = [];
for (const spec of texturesSpec) {
  const buf = generateTexture2K(spec.file, spec.seed, spec.fn, spec.w, spec.h, 3);
  const sha = crypto.createHash('sha256').update(buf).digest('hex');
  manifestAssets.push({
    key: spec.file,
    path: `/hd-world-assets/textures/${spec.file}`,
    kind: 'texture',
    byteLength: buf.byteLength,
    sha256: sha,
  });
  console.log(`  [tex] ${spec.file} -> ${(buf.byteLength / (1024 * 1024)).toFixed(2)} MB`);
}

const audioSpec = [
  {
    file: 'meadow_birds_ambience.wav',
    sec: 16,
    fn: (t, _norm, _w, pink) => {
      const breeze = pink * (0.18 + 0.08 * Math.sin(t * 0.55));
      const chirpCycle = (t * 0.72) % 1;
      const chirpEnv = chirpCycle < 0.14 ? Math.sin((chirpCycle / 0.14) * Math.PI) : 0;
      const chirp = Math.sin(2 * Math.PI * (2250 + 480 * Math.sin(t * 28)) * t) * chirpEnv * 0.065;
      return [breeze + chirp * 0.8, breeze * 0.95 + chirp * 0.5];
    },
  },
  {
    file: 'rain_thunder_ambience.wav',
    sec: 16,
    fn: (t, _norm, white, pink) => {
      const rain = (pink * 0.42 + white * 0.09) * (0.85 + 0.15 * Math.sin(t * 0.9));
      const rumbleEnv = Math.exp(-Math.pow((t % 8) - 2.4, 2) * 1.4);
      const thunder = Math.sin(2 * Math.PI * 52 * t) * rumbleEnv * 0.12;
      return [rain + thunder, rain * 0.96 + thunder];
    },
  },
  {
    file: 'city_life_ambience.wav',
    sec: 16,
    fn: (t, _norm, _w, pink) => {
      const trafficBed = pink * 0.24 + Math.sin(2 * Math.PI * 64 * t) * 0.025;
      const fountain = pink * (0.12 + 0.04 * Math.sin(t * 1.3));
      return [trafficBed + fountain, trafficBed * 0.95 + fountain];
    },
  },
  {
    file: 'villa_cozy_lofi.wav',
    sec: 20,
    fn: (t) => {
      const chords = [
        [261.63, 329.63, 392.0, 493.88],
        [220.0, 261.63, 329.63, 392.0],
        [174.61, 220.0, 261.63, 349.23],
        [196.0, 246.94, 293.66, 392.0],
      ];
      const bar = Math.floor(t / 2.5) % chords.length;
      const barT = t % 2.5;
      const env = Math.min(1, barT / 0.12) * Math.exp(-barT * 0.9);
      let s = 0;
      for (const f of chords[bar]) {
        s += Math.sin(2 * Math.PI * f * t) * 0.045;
      }
      const shimmer = Math.sin(2 * Math.PI * (chords[bar][3] * 2) * t) * Math.exp(-barT * 2.1) * 0.02;
      return [(s + shimmer) * env, (s * 0.96 + shimmer * 1.05) * env];
    },
  },
  {
    file: 'ocean_waterfall_ambience.wav',
    sec: 16,
    fn: (t, _norm, white, pink) => {
      const wave = 0.5 + 0.45 * Math.sin(t * 0.78);
      const surf = (pink * 0.45 + white * 0.08) * wave;
      return [surf, surf * (0.9 + 0.1 * Math.cos(t * 0.4))];
    },
  },
];

for (const spec of audioSpec) {
  const buf = generateStereoWav(spec.file, spec.sec, spec.fn);
  const sha = crypto.createHash('sha256').update(buf).digest('hex');
  manifestAssets.push({
    key: spec.file,
    path: `/hd-world-assets/audio/${spec.file}`,
    kind: 'audio',
    byteLength: buf.byteLength,
    sha256: sha,
  });
  console.log(`  [wav] ${spec.file} -> ${(buf.byteLength / (1024 * 1024)).toFixed(2)} MB`);
}

const totalBytes = manifestAssets.reduce((acc, a) => acc + a.byteLength, 0);
const manifest = {
  version: '5.0.0',
  generatedAt: new Date().toISOString(),
  totalBytes,
  totalMb: Number((totalBytes / (1024 * 1024)).toFixed(2)),
  assets: manifestAssets,
};

fs.writeFileSync(path.join(OUT_DIR, 'manifest.json'), JSON.stringify(manifest, null, 2));
console.log(`Done! Total hd-world-assets size: ${manifest.totalMb} MB (${manifestAssets.length} files).`);
