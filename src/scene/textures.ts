import * as THREE from 'three';

function createSeededRandom(seed: number) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export interface ProceduralTextures {
  grassColor: THREE.CanvasTexture;
  grassBump: THREE.CanvasTexture;
  furBump: THREE.CanvasTexture;
  clothBump: THREE.CanvasTexture;
  woodColor: THREE.CanvasTexture;
  woodBump: THREE.CanvasTexture;
  rugColor: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  glowSprite: THREE.CanvasTexture;
  cookieColor: THREE.CanvasTexture;
  tvScreen: THREE.CanvasTexture;
  asphaltColor: THREE.CanvasTexture;
  stonePlazaColor: THREE.CanvasTexture;
  sandColor: THREE.CanvasTexture;
  awningStripe: THREE.CanvasTexture;
  roofTileColor: THREE.CanvasTexture;
  skyscraperGlass: THREE.CanvasTexture;
  marbleFloor: THREE.CanvasTexture;
  poolTile: THREE.CanvasTexture;
  brickWall: THREE.CanvasTexture;
  asphaltBump: THREE.CanvasTexture;
  rockColor: THREE.CanvasTexture;
  rockBump: THREE.CanvasTexture;
  billboardDowntown: THREE.CanvasTexture;
  billboardMall: THREE.CanvasTexture;
  helipadMarking: THREE.CanvasTexture;
  highwaySignTex: THREE.CanvasTexture;
  flareSmokeTex: THREE.CanvasTexture;
  rampStripeTex: THREE.CanvasTexture;
  dispose: () => void;
}

export function createProceduralTextures(maxAnisotropy: number): ProceduralTextures {
  const created: THREE.Texture[] = [];
  const register = <T extends THREE.Texture>(tex: T, isColor: boolean, repeatX = 1, repeatY = 1): T => {
    tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
    tex.anisotropy = Math.max(1, maxAnisotropy);
    tex.needsUpdate = true;
    created.push(tex);
    return tex;
  };

  // 1. Lush sunlit meadow grass albedo
  const grassCanvas = document.createElement('canvas');
  grassCanvas.width = 512;
  grassCanvas.height = 512;
  const gctx = grassCanvas.getContext('2d')!;
  const randG = createSeededRandom(101);
  gctx.fillStyle = '#79a14e';
  gctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 480; i++) {
    const x = randG() * 512;
    const y = randG() * 512;
    const r = 14 + randG() * 38;
    const grad = gctx.createRadialGradient(x, y, 2, x, y, r);
    const tone = randG();
    if (tone > 0.65) {
      grad.addColorStop(0, 'rgba(155, 192, 92, 0.25)');
    } else if (tone > 0.3) {
      grad.addColorStop(0, 'rgba(100, 142, 62, 0.22)');
    } else {
      grad.addColorStop(0, 'rgba(182, 200, 108, 0.16)');
    }
    grad.addColorStop(1, 'rgba(121, 161, 78, 0)');
    gctx.fillStyle = grad;
    gctx.beginPath();
    gctx.arc(x, y, r, 0, Math.PI * 2);
    gctx.fill();
  }
  gctx.lineWidth = 1.4;
  for (let i = 0; i < 2200; i++) {
    const x = randG() * 512;
    const y = randG() * 512;
    const len = 5 + randG() * 9;
    const tilt = (randG() - 0.5) * 6;
    gctx.strokeStyle = randG() > 0.5 ? 'rgba(90, 128, 54, 0.36)' : 'rgba(176, 204, 105, 0.34)';
    gctx.beginPath();
    gctx.moveTo(x, y);
    gctx.lineTo(x + tilt, y - len);
    gctx.stroke();
  }
  const grassColor = register(new THREE.CanvasTexture(grassCanvas), true, 18, 18);

  // 2. Grass subtle bump
  const grassBumpCanvas = document.createElement('canvas');
  grassBumpCanvas.width = 256;
  grassBumpCanvas.height = 256;
  const gbctx = grassBumpCanvas.getContext('2d')!;
  const randGB = createSeededRandom(202);
  gbctx.fillStyle = '#808080';
  gbctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1600; i++) {
    const v = Math.floor(105 + randGB() * 55);
    gbctx.fillStyle = `rgb(${v},${v},${v})`;
    gbctx.fillRect(randGB() * 256, randGB() * 256, 2, 5);
  }
  const grassBump = register(new THREE.CanvasTexture(grassBumpCanvas), false, 18, 18);

  // 3. High-density velvety plush fur bump for Motka & Motki
  const furCanvas = document.createElement('canvas');
  furCanvas.width = 512;
  furCanvas.height = 512;
  const fctx = furCanvas.getContext('2d')!;
  const randF = createSeededRandom(303);
  fctx.fillStyle = '#808080';
  fctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 6500; i++) {
    const x = randF() * 512;
    const y = randF() * 512;
    const v = Math.floor(92 + randF() * 78);
    fctx.strokeStyle = `rgba(${v},${v},${v},0.42)`;
    fctx.lineWidth = 1.0;
    fctx.beginPath();
    fctx.moveTo(x, y);
    fctx.lineTo(x + (randF() - 0.5) * 3, y + 4 + randF() * 4);
    fctx.stroke();
  }
  const furBump = register(new THREE.CanvasTexture(furCanvas), false, 3, 3);

  // 3b. Woven Cloth & Velvet Fabric Bump for scarves, bows & luxury furniture
  const clothCanvas = document.createElement('canvas');
  clothCanvas.width = 512;
  clothCanvas.height = 512;
  const clctx = clothCanvas.getContext('2d')!;
  const randCl = createSeededRandom(333);
  clctx.fillStyle = '#808080';
  clctx.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 4) {
    for (let x = 0; x < 512; x += 4) {
      const weave = ((x + y) / 4) % 2 === 0 ? 18 : -18;
      const v = Math.max(40, Math.min(220, Math.floor(128 + weave + (randCl() - 0.5) * 14)));
      clctx.fillStyle = `rgb(${v},${v},${v})`;
      clctx.fillRect(x, y, 4, 4);
    }
  }
  const clothBump = register(new THREE.CanvasTexture(clothCanvas), false, 4, 4);

  // 4. Warm wood grain
  const woodCanvas = document.createElement('canvas');
  woodCanvas.width = 512;
  woodCanvas.height = 256;
  const wctx = woodCanvas.getContext('2d')!;
  const randW = createSeededRandom(404);
  wctx.fillStyle = '#9b714e';
  wctx.fillRect(0, 0, 512, 256);
  for (let y = 0; y < 256; y += 2) {
    const shade = Math.sin(y * 0.14) * 14 + (randW() - 0.5) * 16;
    const r = Math.min(255, Math.max(0, Math.round(150 + shade)));
    const g = Math.min(255, Math.max(0, Math.round(108 + shade * 0.8)));
    const b = Math.min(255, Math.max(0, Math.round(74 + shade * 0.6)));
    wctx.fillStyle = `rgb(${r},${g},${b})`;
    wctx.fillRect(0, y, 512, 2);
  }
  wctx.fillStyle = 'rgba(60, 38, 22, 0.35)';
  for (let y = 0; y < 256; y += 64) {
    wctx.fillRect(0, y, 512, 2);
  }
  const woodColor = register(new THREE.CanvasTexture(woodCanvas), true, 1, 1);

  const woodBumpCanvas = document.createElement('canvas');
  woodBumpCanvas.width = 256;
  woodBumpCanvas.height = 128;
  const wbctx = woodBumpCanvas.getContext('2d')!;
  wbctx.fillStyle = '#808080';
  wbctx.fillRect(0, 0, 256, 128);
  for (let y = 0; y < 128; y += 2) {
    const v = Math.floor(110 + Math.sin(y * 0.25) * 28);
    wbctx.fillStyle = `rgb(${v},${v},${v})`;
    wbctx.fillRect(0, y, 256, 2);
  }
  const woodBump = register(new THREE.CanvasTexture(woodBumpCanvas), false, 1, 1);

  // 5. Checkered cozy picnic rug
  const rugCanvas = document.createElement('canvas');
  rugCanvas.width = 256;
  rugCanvas.height = 256;
  const rctx = rugCanvas.getContext('2d')!;
  const size = 32;
  for (let y = 0; y < 256; y += size) {
    for (let x = 0; x < 256; x += size) {
      const ix = (x / size) % 2;
      const iy = (y / size) % 2;
      if (ix === 0 && iy === 0) rctx.fillStyle = '#f8ece2';
      else if (ix === 1 && iy === 1) rctx.fillStyle = '#d98f94';
      else rctx.fillStyle = '#ebb8b6';
      rctx.fillRect(x, y, size, size);
    }
  }
  rctx.strokeStyle = 'rgba(255,255,255,0.22)';
  rctx.lineWidth = 1;
  for (let i = 0; i < 256; i += 6) {
    rctx.beginPath();
    rctx.moveTo(i, 0);
    rctx.lineTo(i, 256);
    rctx.stroke();
  }
  const rugColor = register(new THREE.CanvasTexture(rugCanvas), true, 1, 1);

  // 6. Soft radial contact shadow
  const shadowCanvas = document.createElement('canvas');
  shadowCanvas.width = 128;
  shadowCanvas.height = 128;
  const sctx = shadowCanvas.getContext('2d')!;
  const sGrad = sctx.createRadialGradient(64, 64, 8, 64, 64, 60);
  sGrad.addColorStop(0, 'rgba(34, 28, 18, 0.56)');
  sGrad.addColorStop(0.55, 'rgba(34, 28, 18, 0.24)');
  sGrad.addColorStop(1, 'rgba(34, 28, 18, 0)');
  sctx.fillStyle = sGrad;
  sctx.fillRect(0, 0, 128, 128);
  const contactShadow = new THREE.CanvasTexture(shadowCanvas);
  contactShadow.colorSpace = THREE.SRGBColorSpace;
  contactShadow.needsUpdate = true;
  created.push(contactShadow);

  // 7. Soft glow sprite for fireflies / lanterns
  const glowCanvas = document.createElement('canvas');
  glowCanvas.width = 64;
  glowCanvas.height = 64;
  const glctx = glowCanvas.getContext('2d')!;
  const glGrad = glctx.createRadialGradient(32, 32, 1, 32, 32, 30);
  glGrad.addColorStop(0, 'rgba(255, 250, 220, 1)');
  glGrad.addColorStop(0.3, 'rgba(255, 224, 130, 0.72)');
  glGrad.addColorStop(0.7, 'rgba(255, 196, 90, 0.16)');
  glGrad.addColorStop(1, 'rgba(255, 196, 90, 0)');
  glctx.fillStyle = glGrad;
  glctx.fillRect(0, 0, 64, 64);
  const glowSprite = new THREE.CanvasTexture(glowCanvas);
  glowSprite.colorSpace = THREE.SRGBColorSpace;
  glowSprite.needsUpdate = true;
  created.push(glowSprite);

  // 8. Chocolate chip cookie top texture
  const cookieCanvas = document.createElement('canvas');
  cookieCanvas.width = 128;
  cookieCanvas.height = 128;
  const cctx = cookieCanvas.getContext('2d')!;
  cctx.fillStyle = '#cf9658';
  cctx.fillRect(0, 0, 128, 128);
  cctx.fillStyle = '#4e2f1e';
  const chips = [
    [35, 38, 9],
    [78, 30, 7],
    [54, 70, 10],
    [88, 78, 8],
    [30, 88, 7],
    [66, 52, 6],
  ];
  for (const [cx, cy, r] of chips) {
    cctx.beginPath();
    cctx.arc(cx, cy, r, 0, Math.PI * 2);
    cctx.fill();
  }
  const cookieColor = register(new THREE.CanvasTexture(cookieCanvas), true, 1, 1);

  // 9. Starlight Open-Air Cinema screen graphic
  const tvCanvas = document.createElement('canvas');
  tvCanvas.width = 512;
  tvCanvas.height = 288;
  const tvctx = tvCanvas.getContext('2d')!;
  const tvGrad = tvctx.createLinearGradient(0, 0, 512, 288);
  tvGrad.addColorStop(0, '#ffd6a5');
  tvGrad.addColorStop(0.45, '#ffadad');
  tvGrad.addColorStop(1, '#9bf6ff');
  tvctx.fillStyle = tvGrad;
  tvctx.fillRect(0, 0, 512, 288);
  tvctx.fillStyle = 'rgba(255,255,255,0.65)';
  tvctx.beginPath();
  tvctx.arc(130, 96, 44, 0, Math.PI * 2);
  tvctx.arc(180, 86, 36, 0, Math.PI * 2);
  tvctx.arc(225, 98, 32, 0, Math.PI * 2);
  tvctx.arc(385, 78, 28, 0, Math.PI * 2);
  tvctx.arc(415, 74, 22, 0, Math.PI * 2);
  tvctx.fill();
  tvctx.fillStyle = '#4e3326';
  tvctx.font = 'bold 34px sans-serif';
  tvctx.textAlign = 'center';
  tvctx.fillText('MOTKA ♥ MOTKI', 256, 178);
  tvctx.font = 'bold 18px sans-serif';
  tvctx.fillStyle = '#754b38';
  tvctx.fillText('STARLIGHT CINEMA · 2.0', 256, 214);
  const tvScreen = new THREE.CanvasTexture(tvCanvas);
  tvScreen.colorSpace = THREE.SRGBColorSpace;
  tvScreen.needsUpdate = true;
  created.push(tvScreen);

  // 10. Crisp Asphalt Road with Center Line
  const roadCanvas = document.createElement('canvas');
  roadCanvas.width = 256;
  roadCanvas.height = 256;
  const rdctx = roadCanvas.getContext('2d')!;
  const randR = createSeededRandom(505);
  rdctx.fillStyle = '#43464b';
  rdctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2400; i++) {
    const v = 54 + Math.floor(randR() * 26);
    rdctx.fillStyle = `rgb(${v},${v + 1},${v + 3})`;
    rdctx.fillRect(randR() * 256, randR() * 256, 2, 2);
  }
  rdctx.fillStyle = '#f6e7c1';
  rdctx.fillRect(10, 0, 6, 256);
  rdctx.fillRect(240, 0, 6, 256);
  rdctx.fillStyle = '#ffd166';
  for (let y = 12; y < 256; y += 64) {
    rdctx.fillRect(124, y, 8, 34);
  }
  const asphaltColor = register(new THREE.CanvasTexture(roadCanvas), true, 1, 14);

  // 11. Warm Cobblestone / Plaza Tiles
  const plazaCanvas = document.createElement('canvas');
  plazaCanvas.width = 256;
  plazaCanvas.height = 256;
  const plctx = plazaCanvas.getContext('2d')!;
  const randP = createSeededRandom(606);
  plctx.fillStyle = '#d4c3aa';
  plctx.fillRect(0, 0, 256, 256);
  const tile = 32;
  for (let y = 0; y < 256; y += tile) {
    const rowShift = ((y / tile) % 2) * 16;
    for (let x = -16; x < 256; x += tile) {
      const shade = Math.floor((randP() - 0.5) * 24);
      plctx.fillStyle = `rgb(${216 + shade},${198 + shade},${172 + shade})`;
      plctx.fillRect(x + rowShift + 2, y + 2, tile - 4, tile - 4);
    }
  }
  const stonePlazaColor = register(new THREE.CanvasTexture(plazaCanvas), true, 3, 3);

  // 12. Golden Beach Sand
  const sandCanvas = document.createElement('canvas');
  sandCanvas.width = 256;
  sandCanvas.height = 256;
  const sdctx = sandCanvas.getContext('2d')!;
  const randS = createSeededRandom(707);
  sdctx.fillStyle = '#edd29f';
  sdctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2500; i++) {
    const d = Math.floor((randS() - 0.5) * 28);
    sdctx.fillStyle = `rgb(${236 + d},${208 + d},${158 + d})`;
    sdctx.fillRect(randS() * 256, randS() * 256, 3, 2);
  }
  const sandColor = register(new THREE.CanvasTexture(sandCanvas), true, 4, 4);

  // 13. Striped Café / Shop Awning
  const awningCanvas = document.createElement('canvas');
  awningCanvas.width = 256;
  awningCanvas.height = 128;
  const awctx = awningCanvas.getContext('2d')!;
  for (let x = 0; x < 256; x += 32) {
    awctx.fillStyle = (x / 32) % 2 === 0 ? '#d95d48' : '#fff7eb';
    awctx.fillRect(x, 0, 32, 128);
  }
  const awningStripe = register(new THREE.CanvasTexture(awningCanvas), true, 2, 1);

  // 14. Cottage Shingle Roof Tiles
  const roofCanvas = document.createElement('canvas');
  roofCanvas.width = 256;
  roofCanvas.height = 256;
  const rfctx = roofCanvas.getContext('2d')!;
  rfctx.fillStyle = '#b95843';
  rfctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 32) {
    rfctx.fillStyle = 'rgba(70, 26, 18, 0.25)';
    rfctx.fillRect(0, y + 28, 256, 4);
    for (let x = 0; x < 256; x += 32) {
      rfctx.strokeStyle = 'rgba(70, 26, 18, 0.22)';
      rfctx.strokeRect(x + ((y / 32) % 2) * 16, y, 32, 32);
    }
  }
  const roofTileColor = register(new THREE.CanvasTexture(roofCanvas), true, 3, 3);

  // 15. Modern Skyscraper Curtain Glass Facade (with lit/unlit grid windows)
  const skyCanvas = document.createElement('canvas');
  skyCanvas.width = 256;
  skyCanvas.height = 512;
  const skctx = skyCanvas.getContext('2d')!;
  const randSky = createSeededRandom(808);
  skctx.fillStyle = '#2e4760';
  skctx.fillRect(0, 0, 256, 512);
  for (let y = 8; y < 512; y += 24) {
    for (let x = 8; x < 256; x += 24) {
      const lit = randSky();
      if (lit > 0.65) skctx.fillStyle = '#ffe6a3';
      else if (lit > 0.3) skctx.fillStyle = '#7bb4d9';
      else skctx.fillStyle = '#476b8c';
      skctx.fillRect(x, y, 16, 16);
    }
  }
  const skyscraperGlass = register(new THREE.CanvasTexture(skyCanvas), true, 1, 2);

  // 16. Luxury Villa Polished Marble Floor
  const marbleCanvas = document.createElement('canvas');
  marbleCanvas.width = 256;
  marbleCanvas.height = 256;
  const mctx = marbleCanvas.getContext('2d')!;
  const randM = createSeededRandom(909);
  mctx.fillStyle = '#f8f2ea';
  mctx.fillRect(0, 0, 256, 256);
  mctx.strokeStyle = 'rgba(182, 162, 142, 0.25)';
  mctx.lineWidth = 2;
  for (let i = 0; i < 16; i++) {
    mctx.beginPath();
    mctx.moveTo(randM() * 256, randM() * 256);
    mctx.bezierCurveTo(randM() * 256, randM() * 256, randM() * 256, randM() * 256, randM() * 256, randM() * 256);
    mctx.stroke();
  }
  mctx.strokeStyle = 'rgba(205, 188, 170, 0.4)';
  mctx.lineWidth = 1.5;
  for (let p = 0; p < 256; p += 64) {
    mctx.strokeRect(p, 0, 64, 256);
    mctx.strokeRect(0, p, 256, 64);
  }
  const marbleFloor = register(new THREE.CanvasTexture(marbleCanvas), true, 3, 3);

  // 17. Swimming Pool Mosaic Tile
  const poolCanvas = document.createElement('canvas');
  poolCanvas.width = 128;
  poolCanvas.height = 128;
  const pctx = poolCanvas.getContext('2d')!;
  const randPl = createSeededRandom(1010);
  pctx.fillStyle = '#4bb3d8';
  pctx.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 128; y += 16) {
    for (let x = 0; x < 128; x += 16) {
      const tint = Math.floor((randPl() - 0.5) * 30);
      pctx.fillStyle = `rgb(${75 + tint},${178 + tint},${218 + tint})`;
      pctx.fillRect(x + 1, y + 1, 14, 14);
    }
  }
  const poolTile = register(new THREE.CanvasTexture(poolCanvas), true, 4, 3);

  // 18. Warm Campus & Village Brick Wall
  const brickCanvas = document.createElement('canvas');
  brickCanvas.width = 256;
  brickCanvas.height = 256;
  const bctx = brickCanvas.getContext('2d')!;
  const randBr = createSeededRandom(1111);
  bctx.fillStyle = '#e6ddd2';
  bctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 16) {
    const off = ((y / 16) % 2) * 16;
    for (let x = -16; x < 256; x += 32) {
      const d = Math.floor((randBr() - 0.5) * 20);
      bctx.fillStyle = `rgb(${182 + d},${102 + d},${78 + d})`;
      bctx.fillRect(x + off + 2, y + 2, 28, 12);
    }
  }
  const brickWall = register(new THREE.CanvasTexture(brickCanvas), true, 3, 2);

  // 19. High-detail Asphalt Micro-Aggregate Bump Map (for realistic road glint & specular variation)
  const asphaltBumpCanvas = document.createElement('canvas');
  asphaltBumpCanvas.width = 256;
  asphaltBumpCanvas.height = 256;
  const abctx = asphaltBumpCanvas.getContext('2d')!;
  const randAB = createSeededRandom(1212);
  abctx.fillStyle = '#808080';
  abctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 4200; i++) {
    const v = 90 + Math.floor(randAB() * 82);
    abctx.fillStyle = `rgb(${v},${v},${v})`;
    abctx.fillRect(randAB() * 256, randAB() * 256, 2, 2);
  }
  abctx.strokeStyle = 'rgba(40,40,40,0.45)';
  abctx.lineWidth = 1;
  for (let i = 0; i < 6; i++) {
    abctx.beginPath();
    let cx = randAB() * 256;
    let cy = randAB() * 256;
    abctx.moveTo(cx, cy);
    for (let s = 0; s < 5; s++) {
      cx += (randAB() - 0.5) * 34;
      cy += randAB() * 28;
      abctx.lineTo(cx, cy);
    }
    abctx.stroke();
  }
  const asphaltBump = register(new THREE.CanvasTexture(asphaltBumpCanvas), false, 1, 14);

  // 20. Realistic Mountain Cliff Granite Color + Bump (PUBG / GTA 5 outdoor cliffs & boulders)
  const rockCanvas = document.createElement('canvas');
  rockCanvas.width = 256;
  rockCanvas.height = 256;
  const rkctx = rockCanvas.getContext('2d')!;
  const randRK = createSeededRandom(1313);
  rkctx.fillStyle = '#6f757c';
  rkctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 900; i++) {
    const d = Math.floor((randRK() - 0.5) * 48);
    rkctx.fillStyle = `rgb(${110 + d},${114 + d},${118 + d})`;
    rkctx.fillRect(randRK() * 256, randRK() * 256, 4 + randRK() * 14, 3 + randRK() * 8);
  }
  for (let i = 0; i < 160; i++) {
    rkctx.fillStyle = 'rgba(84, 112, 62, 0.25)';
    rkctx.beginPath();
    rkctx.arc(randRK() * 256, randRK() * 256, 4 + randRK() * 10, 0, Math.PI * 2);
    rkctx.fill();
  }
  const rockColor = register(new THREE.CanvasTexture(rockCanvas), true, 2, 2);

  const rockBumpCanvas = document.createElement('canvas');
  rockBumpCanvas.width = 256;
  rockBumpCanvas.height = 256;
  const rkbctx = rockBumpCanvas.getContext('2d')!;
  const randRKB = createSeededRandom(1414);
  rkbctx.fillStyle = '#808080';
  rkbctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1200; i++) {
    const v = 70 + Math.floor(randRKB() * 115);
    rkbctx.fillStyle = `rgb(${v},${v},${v})`;
    rkbctx.fillRect(randRKB() * 256, randRKB() * 256, 4 + randRKB() * 10, 2 + randRKB() * 6);
  }
  const rockBump = register(new THREE.CanvasTexture(rockBumpCanvas), false, 2, 2);

  // 21. GTA 5 Style Illuminated City Digital Billboards
  const bb1 = document.createElement('canvas');
  bb1.width = 512;
  bb1.height = 256;
  const b1 = bb1.getContext('2d')!;
  const bg1 = b1.createLinearGradient(0, 0, 512, 256);
  bg1.addColorStop(0, '#121c38');
  bg1.addColorStop(0.5, '#2b1b4a');
  bg1.addColorStop(1, '#4f1d3d');
  b1.fillStyle = bg1;
  b1.fillRect(0, 0, 512, 256);
  b1.strokeStyle = '#fbbf24';
  b1.lineWidth = 8;
  b1.strokeRect(10, 10, 492, 236);
  b1.fillStyle = '#fde68a';
  b1.font = 'bold 42px sans-serif';
  b1.textAlign = 'center';
  b1.fillText('LOS MOTKA CITY', 256, 108);
  b1.fillStyle = '#67e8f9';
  b1.font = 'bold 24px sans-serif';
  b1.fillText('GRAND HOTEL · SKYLINE · BEACH', 256, 158);
  b1.fillStyle = '#f472b6';
  b1.font = 'bold 18px sans-serif';
  b1.fillText('OPEN 24 HOURS · LIVE WORLD 2.0', 256, 202);
  const billboardDowntown = register(new THREE.CanvasTexture(bb1), true, 1, 1);

  const bb2 = document.createElement('canvas');
  bb2.width = 512;
  bb2.height = 256;
  const b2 = bb2.getContext('2d')!;
  const bg2 = b2.createLinearGradient(0, 0, 512, 256);
  bg2.addColorStop(0, '#0f3d3e');
  bg2.addColorStop(1, '#1e293b');
  b2.fillStyle = bg2;
  b2.fillRect(0, 0, 512, 256);
  b2.strokeStyle = '#34d399';
  b2.lineWidth = 8;
  b2.strokeRect(10, 10, 492, 236);
  b2.fillStyle = '#ffffff';
  b2.font = 'bold 40px sans-serif';
  b2.textAlign = 'center';
  b2.fillText('STARLIGHT MALL', 256, 105);
  b2.fillStyle = '#a7f3d0';
  b2.font = 'bold 23px sans-serif';
  b2.fillText('CAFE · CINEMA · LUXURY CARS', 256, 155);
  b2.fillStyle = '#fcd34d';
  b2.font = 'bold 20px sans-serif';
  b2.fillText('MOTKA ♥ MOTKI PLAZA', 256, 200);
  const billboardMall = register(new THREE.CanvasTexture(bb2), true, 1, 1);

  // 22. Rooftop Helipad Marking ("H" inside yellow circle)
  const hpCanvas = document.createElement('canvas');
  hpCanvas.width = 256;
  hpCanvas.height = 256;
  const hpctx = hpCanvas.getContext('2d')!;
  hpctx.fillStyle = '#3f4752';
  hpctx.fillRect(0, 0, 256, 256);
  hpctx.strokeStyle = '#fbbf24';
  hpctx.lineWidth = 14;
  hpctx.beginPath();
  hpctx.arc(128, 128, 96, 0, Math.PI * 2);
  hpctx.stroke();
  hpctx.fillStyle = '#f8fafc';
  hpctx.fillRect(78, 66, 22, 124);
  hpctx.fillRect(156, 66, 22, 124);
  hpctx.fillRect(78, 117, 100, 22);
  const helipadMarking = register(new THREE.CanvasTexture(hpCanvas), true, 1, 1);

  // 23. Green Overhead Highway Gantry Sign
  const hwCanvas = document.createElement('canvas');
  hwCanvas.width = 512;
  hwCanvas.height = 128;
  const hwctx = hwCanvas.getContext('2d')!;
  hwctx.fillStyle = '#0f5132';
  hwctx.fillRect(0, 0, 512, 128);
  hwctx.strokeStyle = '#f8fafc';
  hwctx.lineWidth = 5;
  hwctx.strokeRect(8, 8, 496, 112);
  hwctx.fillStyle = '#ffffff';
  hwctx.font = 'bold 26px sans-serif';
  hwctx.textAlign = 'center';
  hwctx.fillText('↑ DOWNTOWN   ↗ AIRPORT   → BEACH', 256, 56);
  hwctx.fillStyle = '#fde68a';
  hwctx.font = 'bold 20px sans-serif';
  hwctx.fillText('← VILLA · HOSPITAL · CENTRAL PARK', 256, 94);
  const highwaySignTex = register(new THREE.CanvasTexture(hwCanvas), true, 1, 1);

  // 26. Soft Radial Smoke / Skid Dust / Flare Sprite Texture
  const smkCanvas = document.createElement('canvas');
  smkCanvas.width = 128;
  smkCanvas.height = 128;
  const smctx = smkCanvas.getContext('2d')!;
  const smGrad = smctx.createRadialGradient(64, 64, 6, 64, 64, 60);
  smGrad.addColorStop(0, 'rgba(255,255,255,0.92)');
  smGrad.addColorStop(0.45, 'rgba(245,245,245,0.55)');
  smGrad.addColorStop(1, 'rgba(245,245,245,0)');
  smctx.fillStyle = smGrad;
  smctx.fillRect(0, 0, 128, 128);
  const flareSmokeTex = register(new THREE.CanvasTexture(smkCanvas), true, 1, 1);
  flareSmokeTex.wrapS = THREE.ClampToEdgeWrapping;
  flareSmokeTex.wrapT = THREE.ClampToEdgeWrapping;

  // 27. GTA / Free Fire Stunt Ramp Hazard Chevron Deck
  const rmpCanvas = document.createElement('canvas');
  rmpCanvas.width = 256;
  rmpCanvas.height = 256;
  const rmpCtx = rmpCanvas.getContext('2d')!;
  rmpCtx.fillStyle = '#252930';
  rmpCtx.fillRect(0, 0, 256, 256);
  rmpCtx.strokeStyle = '#f59e0b';
  rmpCtx.lineWidth = 20;
  for (let y = -40; y < 300; y += 56) {
    rmpCtx.beginPath();
    rmpCtx.moveTo(20, y + 60);
    rmpCtx.lineTo(128, y);
    rmpCtx.lineTo(236, y + 60);
    rmpCtx.stroke();
  }
  const rampStripeTex = register(new THREE.CanvasTexture(rmpCanvas), true, 1, 2);

  return {
    grassColor,
    grassBump,
    furBump,
    clothBump,
    woodColor,
    woodBump,
    rugColor,
    contactShadow,
    glowSprite,
    cookieColor,
    tvScreen,
    asphaltColor,
    stonePlazaColor,
    sandColor,
    awningStripe,
    roofTileColor,
    skyscraperGlass,
    marbleFloor,
    poolTile,
    brickWall,
    asphaltBump,
    rockColor,
    rockBump,
    billboardDowntown,
    billboardMall,
    helipadMarking,
    highwaySignTex,
    flareSmokeTex,
    rampStripeTex,
    dispose: () => {
      for (const tex of created) tex.dispose();
    },
  };
}

const HD_TEXTURE_BINDINGS: Array<[keyof Omit<ProceduralTextures, 'dispose'>, string]> = [
  ['grassColor', '/hd-world-assets/textures/grass_albedo_2k.png'],
  ['grassBump', '/hd-world-assets/textures/grass_normal_2k.png'],
  ['asphaltColor', '/hd-world-assets/textures/asphalt_albedo_2k.png'],
  ['asphaltBump', '/hd-world-assets/textures/asphalt_roughness_2k.png'],
  ['marbleFloor', '/hd-world-assets/textures/marble_vein_2k.png'],
  ['woodColor', '/hd-world-assets/textures/timber_wood_2k.png'],
  ['skyscraperGlass', '/hd-world-assets/textures/skyscraper_glass_2k.png'],
  ['stonePlazaColor', '/hd-world-assets/textures/stone_plaza_2k.png'],
  ['sandColor', '/hd-world-assets/textures/sand_beach_2k.png'],
  ['rockColor', '/hd-world-assets/textures/rock_cliff_2k.png'],
  ['brickWall', '/hd-world-assets/textures/brick_facade_2k.png'],
];

/**
 * Progressively upgrades 512px boot textures to bundled Ultra-HD PBR PNGs
 * without stalling initial 3D frame render.
 */
export async function upgradeProceduralTexturesToHd(
  textures: ProceduralTextures,
  signal?: AbortSignal,
): Promise<void> {
  if (typeof window === 'undefined' || typeof Image === 'undefined') return;
  for (const [key, url] of HD_TEXTURE_BINDINGS) {
    if (signal?.aborted) return;
    const tex = textures[key];
    if (!tex) continue;
    try {
      const img = await new Promise<HTMLImageElement | null>((resolve) => {
        const el = new Image();
        el.decoding = 'async';
        el.onload = () => resolve(el);
        el.onerror = () => resolve(null);
        el.src = url;
      });
      if (signal?.aborted || !img) continue;
      (tex as THREE.Texture).image = img;
      tex.needsUpdate = true;
    } catch {
      // Keep fast procedural canvas texture fallback safely
    }
  }
}

