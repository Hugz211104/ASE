import Phaser from 'phaser';
import { HAVENFALL_ATLAS_KEYS } from '../assets/Wave2HavenfallManifest';
import { WAVE4_ASSET_KEYS } from '../assets/Wave4SettlementManifest';
import { computeYDepth, DEPTH } from '../config/constants';
import { LAMP_GLOW_KEY, ensureLampGlowTexture } from './HavenfallRenderer';
import { ensureScenicTexturesA, makeNearestTex, SCENIC_TEX_A } from './ScenicLandmarkTexturesA';
import { ensureSoftSunbeamTexture, SOFT_SUNBEAM_KEY } from './SoftLightTextures';

export const SCENIC_W = 1280;
export const SCENIC_H = 800;

export interface ScenicRenderResult {
  readonly objects: Phaser.GameObjects.GameObject[];
  readonly glowObjects: Phaser.GameObjects.GameObject[];
}

export function addScenicGlow(
  scene: Phaser.Scene,
  x: number,
  y: number,
  size: number,
  tint: number,
  dayAlpha: number,
  nightAlpha: number,
  objects: Phaser.GameObjects.GameObject[],
  glows: Phaser.GameObjects.GameObject[],
): void {
  ensureLampGlowTexture(scene);
  const g = scene.add
    .image(Math.round(x), Math.round(y), LAMP_GLOW_KEY)
    .setDisplaySize(size, size)
    .setTint(tint)
    .setAlpha(dayAlpha)
    .setBlendMode(Phaser.BlendModes.ADD)
    .setDepth(DEPTH.vfx + 3);
  g.setData('scDayAlpha', dayAlpha);
  g.setData('scNightAlpha', nightAlpha);
  objects.push(g);
  glows.push(g);
}

export function addSoftSunbeams(
  scene: Phaser.Scene,
  spots: ReadonlyArray<readonly [number, number]>,
  tint: number,
  objects: Phaser.GameObjects.GameObject[],
): void {
  ensureSoftSunbeamTexture(scene);
  spots.forEach(([x, y], i) => {
    const ray = scene.add
      .image(x, y, SOFT_SUNBEAM_KEY)
      .setDisplaySize(160, 360)
      .setTint(tint)
      .setAngle(24)
      .setAlpha(0.18)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(DEPTH.vfx + 2);
    scene.tweens.add({
      targets: ray,
      alpha: { from: 0.11, to: 0.24 },
      duration: 3200 + i * 400,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.InOut',
    });
    objects.push(ray);
  });
}

export function spawnSoaringBirds(
  scene: Phaser.Scene,
  count: number,
  objects: Phaser.GameObjects.GameObject[],
): void {
  for (let i = 0; i < count; i += 1) {
    const by = 90 + (i * 83) % 240;
    const bx = -40 - i * 160;
    const bird = scene.add.graphics().setDepth(DEPTH.vfx + 4);
    bird.lineStyle(2, 0x1e293b, 0.72);
    bird.lineBetween(-7, -3, 0, 2);
    bird.lineBetween(0, 2, 7, -3);
    bird.setPosition(bx, by);
    scene.tweens.add({
      targets: bird,
      x: SCENIC_W + 80,
      y: by - 22,
      duration: 14000 + i * 2600,
      repeat: -1,
      delay: i * 1800,
    });
    objects.push(bird);
  }
}

export function spawnChimneySmoke(
  scene: Phaser.Scene,
  x: number,
  y: number,
  objects: Phaser.GameObjects.GameObject[],
): void {
  for (let i = 0; i < 4; i += 1) {
    const puff = scene.add
      .circle(x, y, 6, 0xf1f5f9, 0.42)
      .setDepth(DEPTH.vfx + 2);
    scene.tweens.add({
      targets: puff,
      x: x + 28 + i * 5,
      y: y - 74,
      scale: 2.2,
      alpha: 0,
      duration: 3200,
      delay: i * 800,
      repeat: -1,
      ease: 'Sine.Out',
    });
    objects.push(puff);
  }
}

function prng(i: number, salt: number): number {
  const s = Math.sin(i * 127.1 + salt * 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

/** 1. SAKURA VALLEY — Sunset cherry blossom hillside, Torii, Pagoda, Moon Bridge & Koi River */
export function renderSakuraValley(scene: Phaser.Scene): ScenicRenderResult {
  ensureScenicTexturesA(scene);
  const objects: Phaser.GameObjects.GameObject[] = [];
  const glows: Phaser.GameObjects.GameObject[] = [];

  const groundKey = makeNearestTex(scene, '__sc_bg_sakura', SCENIC_W, SCENIC_H, (ctx) => {
    // Rich mossy spring meadow (organic mottled grass patches instead of horizontal bands!)
    ctx.fillStyle = '#3b7346';
    ctx.fillRect(0, 0, SCENIC_W, SCENIC_H);
    for (let i = 0; i < 420; i += 1) {
      const gx = Math.floor(prng(i, 1) * SCENIC_W);
      const gy = Math.floor(prng(i, 2) * SCENIC_H);
      const gw = 18 + Math.floor(prng(i, 3) * 44);
      const gh = 8 + Math.floor(prng(i, 4) * 18);
      ctx.fillStyle = i % 3 === 0 ? '#468250' : i % 3 === 1 ? '#33663e' : '#4d8c56';
      ctx.fillRect(gx, gy, gw, gh);
    }
    // Winding cream stone stepping pathway north -> pagoda + south-bank east/west road connecting portals
    for (let y = 0; y < SCENIC_H; y += 4) {
      const cx = 640 + Math.sin(y * 0.0065) * 48;
      ctx.fillStyle = '#8b7a5e';
      ctx.fillRect(cx - 56, y, 112, 4);
      ctx.fillStyle = '#c8b698';
      ctx.fillRect(cx - 48, y, 96, 4);
      if (y % 18 === 0) {
        ctx.fillStyle = '#e2d5bd';
        ctx.fillRect(cx - 32 + (y % 24), y, 22, 6);
      }
    }
    // South-bank dry stone walkway spanning full width: West Portal -> Moon Bridge -> East Portal
    ctx.fillStyle = '#8b7a5e';
    ctx.fillRect(0, 560, SCENIC_W, 60);
    ctx.fillStyle = '#c8b698';
    ctx.fillRect(0, 568, SCENIC_W, 44);
    for (let sx = 24; sx < SCENIC_W - 24; sx += 56) {
      ctx.fillStyle = '#e2d5bd';
      ctx.fillRect(sx, 578 + (sx % 12), 26, 12);
    }
    // Curved koi & lotus river flowing west -> east across center
    for (let x = 0; x < SCENIC_W; x += 4) {
      const cy = 445 + Math.sin(x * 0.0055) * 46;
      const hw = 68 + Math.cos(x * 0.009) * 12;
      ctx.fillStyle = '#254a2e';
      ctx.fillRect(x, cy - hw - 10, 4, (hw + 10) * 2);
      ctx.fillStyle = '#5c4d3c';
      ctx.fillRect(x, cy - hw - 4, 4, (hw + 4) * 2);
      ctx.fillStyle = '#246685';
      ctx.fillRect(x, cy - hw, 4, hw * 2);
      ctx.fillStyle = '#3896bd';
      ctx.fillRect(x, cy - hw + 14, 4, Math.max(8, (hw - 14) * 2));
      ctx.fillStyle = '#1b4d66';
      ctx.fillRect(x, cy - hw + 34, 4, Math.max(6, (hw - 34) * 2));
      if (x % 44 === 0) {
        ctx.fillStyle = 'rgba(252,231,243,0.55)';
        ctx.fillRect(x, cy - 16 + (x % 32), 20, 3);
      }
    }
    // Floating fallen pink petals, lily pads & wildflowers across meadow
    for (let i = 0; i < 180; i += 1) {
      const px = (i * 97) % SCENIC_W;
      const py = (i * 61) % SCENIC_H;
      const rCy = 445 + Math.sin(px * 0.0055) * 46;
      if (Math.abs(py - rCy) < 52) {
        if (i % 7 === 0) {
          ctx.fillStyle = '#1f5e36';
          ctx.fillRect(px, py, 12, 8);
          ctx.fillStyle = '#f9a8d4';
          ctx.fillRect(px + 3, py + 2, 5, 4);
        }
        continue;
      }
      ctx.fillStyle = i % 3 === 0 ? '#f9a8d4' : i % 3 === 1 ? '#fbcfe8' : '#fef08a';
      ctx.fillRect(px, py, 4, 3);
    }
  });
  objects.push(scene.add.image(0, 0, groundKey).setOrigin(0, 0).setDepth(DEPTH.floor));

  const place = (x: number, y: number, key: string, scale = 1, bias = 0): void => {
    const img = scene.add
      .image(Math.round(x), Math.round(y), key)
      .setOrigin(0.5, 1)
      .setScale(scale)
      .setDepth(computeYDepth(y, SCENIC_H, bias));
    objects.push(img);
  };

  // Centerpiece landmarks: Pagoda Tea House, Torii Gate, vertical North–South Arched Moon Bridge
  place(640, 220, SCENIC_TEX_A.pagodaTea, 1.35, 0.2);
  addScenicGlow(scene, 640, 175, 190, 0xfbbf24, 0.24, 0.56, objects, glows);
  place(640, 340, SCENIC_TEX_A.toriiGate, 1.18, 0.2);
  objects.push(
    scene.add.image(640, 448, SCENIC_TEX_A.moonBridgeV).setOrigin(0.5, 0.5).setScale(1.18).setDepth(DEPTH.floor + 2.2),
  );

  // Lanterns lining the grass verges (strictly clear of the stone walkway and bridge deck!)
  for (const [lx, ly] of [[562, 290], [718, 290], [562, 550], [718, 550], [320, 552], [960, 552], [495, 638], [785, 638]]) {
    place(lx, ly, SCENIC_TEX_A.paperLantern, 1.1, 0.15);
    addScenicGlow(scene, lx, ly - 22, 92, 0xfb923c, 0.26, 0.62, objects, glows);
  }

  // Lush asymmetric REAL Cainos sakura-tinted oaks + blossom willow trees (clear of road & portals!)
  const P = HAVENFALL_ATLAS_KEYS.cainosPlants;
  const A = HAVENFALL_ATLAS_KEYS.ansimuz;
  const hasOaks = scene.textures.exists(P);
  const trees: ReadonlyArray<readonly [number, number, string, string | undefined, number, number]> = [
    [130, 200, hasOaks ? P : SCENIC_TEX_A.sakuraTreeA, hasOaks ? 'oak_large_1' : undefined, hasOaks ? 1.5 : 1.45, 0xffbcd8],
    [260, 250, SCENIC_TEX_A.sakuraTreeB, undefined, 1.35, 0xffffff],
    [400, 180, hasOaks ? P : SCENIC_TEX_A.sakuraTreeA, hasOaks ? 'oak_med_3' : undefined, hasOaks ? 1.35 : 1.3, 0xffcde4],
    [880, 190, hasOaks ? P : SCENIC_TEX_A.sakuraTreeB, hasOaks ? 'oak_large_2' : undefined, hasOaks ? 1.45 : 1.4, 0xffb3d1],
    [1020, 250, SCENIC_TEX_A.sakuraTreeA, undefined, 1.45, 0xffffff],
    [1160, 210, hasOaks ? P : SCENIC_TEX_A.sakuraTreeB, hasOaks ? 'oak_large_1' : undefined, hasOaks ? 1.45 : 1.35, 0xffcde4],
    // Southern bank framing placed well south AND clear horizontally of West (144,592) and East (1136,592) portals
    [290, 775, hasOaks ? P : SCENIC_TEX_A.sakuraTreeB, hasOaks ? 'oak_large_2' : undefined, hasOaks ? 1.35 : 1.35, 0xffbcd8],
    [465, 765, hasOaks ? P : SCENIC_TEX_A.sakuraTreeB, hasOaks ? 'oak_med_3' : undefined, hasOaks ? 1.28 : 1.28, 0xffc6df],
    [825, 765, hasOaks ? P : SCENIC_TEX_A.sakuraTreeA, hasOaks ? 'oak_large_1' : undefined, hasOaks ? 1.3 : 1.3, 0xffbcd8],
    [995, 775, SCENIC_TEX_A.sakuraTreeB, undefined, 1.35, 0xffffff],
    [180, 355, SCENIC_TEX_A.sakuraTreeA, undefined, 1.25, 0xffffff],
    [1100, 355, SCENIC_TEX_A.sakuraTreeB, undefined, 1.25, 0xffffff],
  ];
  for (const [tx, ty, key, frame, sc, tint] of trees) {
    objects.push(
      scene.add
        .image(Math.round(tx), Math.round(ty), key, frame)
        .setOrigin(0.5, 1)
        .setScale(sc)
        .setTint(tint)
        .setDepth(computeYDepth(ty, SCENIC_H, 0.3)),
    );
  }
  if (scene.textures.exists(A)) {
    for (const [fx, fy, fr] of [[355, 650, 'flower_patch'], [920, 650, 'daisy_pair'], [495, 290, 'flower_patch'], [790, 290, 'daisy_pair']] as const) {
      if (scene.textures.get(A).has(fr)) {
        objects.push(scene.add.image(fx, fy, A, fr).setOrigin(0.5, 1).setScale(2).setDepth(DEPTH.floor + 2));
      }
    }
  }

  // Naturally scattered floating sakura petals (PRNG — zero diagonal line banding!)
  for (let i = 0; i < 40; i += 1) {
    const px = Math.floor(prng(i, 11) * SCENIC_W);
    const py = Math.floor(prng(i, 12) * SCENIC_H);
    const petal = scene.add
      .rectangle(px, py, 5, 3, i % 2 === 0 ? 0xf9a8d4 : 0xfce7f3, 0.84)
      .setDepth(DEPTH.vfx + 1);
    scene.tweens.add({
      targets: petal,
      x: px + 70 + prng(i, 13) * 50,
      y: py + 85 + prng(i, 14) * 55,
      angle: 140,
      alpha: { from: 0.88, to: 0.16 },
      duration: 4200 + Math.floor(prng(i, 15) * 2600),
      repeat: -1,
      delay: Math.floor(prng(i, 16) * 2400),
    });
    objects.push(petal);
  }
  addSoftSunbeams(scene, [[320, 220], [640, 260], [960, 280]], 0xfde68a, objects);
  spawnSoaringBirds(scene, 4, objects);
  return { objects, glowObjects: glows };
}

/** 2. FROSTVEIL HIGHLANDS — Snowy pine valley, warm glowing log cabin, frozen mirror lake & aurora */
export function renderFrostveilHighlands(scene: Phaser.Scene): ScenicRenderResult {
  ensureScenicTexturesA(scene);
  const objects: Phaser.GameObjects.GameObject[] = [];
  const glows: Phaser.GameObjects.GameObject[] = [];

  const groundKey = makeNearestTex(scene, '__sc_bg_frostveil', SCENIC_W, SCENIC_H, (ctx) => {
    // Deep twilight snowfield gradient
    const grad = ctx.createLinearGradient(0, 0, 0, SCENIC_H);
    grad.addColorStop(0, '#10223d');
    grad.addColorStop(0.24, '#4b6b8f');
    grad.addColorStop(0.45, '#cbd8e8');
    grad.addColorStop(1, '#dce8f5');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, SCENIC_W, SCENIC_H);

    // Distant twilight alpine mountain silhouettes across top horizon
    ctx.fillStyle = '#1e3352';
    for (let x = 0; x < SCENIC_W; x += 2) {
      const h = Math.abs(Math.sin(x * 0.0045)) * 75 + Math.abs(Math.cos(x * 0.011)) * 38;
      ctx.fillRect(x, Math.round(190 - h), 2, Math.round(h + 20));
    }
    ctx.fillStyle = '#e0f2fe';
    for (let x = 0; x < SCENIC_W; x += 2) {
      const h = Math.abs(Math.sin(x * 0.0045)) * 75 + Math.abs(Math.cos(x * 0.011)) * 38;
      if (h > 62) ctx.fillRect(x, Math.round(190 - h), 2, 10);
    }

    // Frozen mirror lake in lower-center basin
    for (let y = 370; y <= 680; y += 2) {
      for (let x = 220; x <= 1060; x += 2) {
        const dx = (x - 640) / 380;
        const dy = (y - 525) / 140;
        const wobble = Math.sin(x * 0.018 + y * 0.02) * 0.08;
        const d = dx * dx + dy * dy + wobble;
        if (d <= 1.06) {
          ctx.fillStyle = d > 0.96 ? '#9fb8d4' : d > 0.8 ? '#5ea4c9' : '#2f6f9e';
          ctx.fillRect(x, y, 2, 2);
        }
      }
    }
    // Crisp specular ice sheen lines & fissures
    ctx.fillStyle = 'rgba(224, 242, 254, 0.58)';
    for (const [ix, iy, iw] of [[440, 480, 120], [640, 520, 140], [520, 575, 90], [770, 465, 80]]) {
      ctx.fillRect(ix, iy, iw, 4);
      ctx.fillRect(ix + 18, iy + 8, Math.floor(iw * 0.6), 2);
    }
    // Snowy cobblestone trail linking West Portal -> Cabin porch -> East Portal along north shore
    for (let x = 0; x < SCENIC_W; x += 6) {
      const py = 360 + Math.sin(x * 0.005) * 14;
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(x, py - 24, 6, 48);
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(x, py - 18, 6, 36);
      if (x % 24 === 0) {
        ctx.fillStyle = '#e2e8f0';
        ctx.fillRect(x, py - 10 + (x % 16), 14, 8);
      }
    }
    // Short spur from cabin door down to the main east-west trail (never plunges into lake!)
    for (let y = 305; y <= 355; y += 5) {
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(392, y, 36, 5);
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(396, y, 28, 4);
    }
  });
  objects.push(scene.add.image(0, 0, groundKey).setOrigin(0, 0).setDepth(DEPTH.floor));

  // Crisp twinkling twilight stars & vivid shimmering Aurora Borealis ribbons
  for (let i = 0; i < 55; i += 1) {
    const stx = Math.floor(prng(i, 21) * SCENIC_W);
    const sty = Math.floor(prng(i, 22) * 145);
    objects.push(
      scene.add.rectangle(stx, sty, i % 4 === 0 ? 3 : 2, i % 4 === 0 ? 3 : 2, 0xf8fafc, 0.5 + prng(i, 23) * 0.45).setDepth(DEPTH.floor + 1),
    );
  }
  const auroraColors = [0x34d399, 0x38bdf8, 0xa78bfa];
  auroraColors.forEach((col, i) => {
    const ribbon = scene.add
      .ellipse(280 + i * 360, 74 + i * 14, 520, 68, col, 0.44)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(DEPTH.floor + 1.5);
    scene.tweens.add({
      targets: ribbon,
      x: ribbon.x + (i % 2 === 0 ? 52 : -52),
      alpha: { from: 0.3, to: 0.58 },
      duration: 4600 + i * 900,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.InOut',
    });
    objects.push(ribbon);
  });

  const place = (x: number, y: number, key: string, scale = 1, bias = 0): void => {
    objects.push(
      scene.add
        .image(Math.round(x), Math.round(y), key)
        .setOrigin(0.5, 1)
        .setScale(scale)
        .setDepth(computeYDepth(y, SCENIC_H, bias)),
    );
  };

  // Warm cozy log cabin on NW ridge + glowing amber hearth windows & chimney smoke
  place(410, 315, SCENIC_TEX_A.logCabin, 1.45, 0.2);
  addScenicGlow(scene, 410, 270, 240, 0xf59e0b, 0.26, 0.65, objects, glows);
  spawnChimneySmoke(scene, 460, 185, objects);

  // Runic ice cairns flanking the frozen lake shore (strictly on dry snowbanks, NOT inside lake!)
  place(875, 302, SCENIC_TEX_A.iceCairn, 1.4, 0.2);
  addScenicGlow(scene, 875, 266, 145, 0x38bdf8, 0.24, 0.6, objects, glows);
  place(1005, 430, SCENIC_TEX_A.iceCairn, 1.28, 0.2);
  addScenicGlow(scene, 1005, 396, 125, 0x67e8f9, 0.2, 0.52, objects, glows);

  // REAL frosted pixel-art pine trees (Wave5 pines + ansimuz pine_single, zero crude trapezoids!)
  const A = HAVENFALL_ATLAS_KEYS.ansimuz;
  const hasW5P1 = scene.textures.exists(WAVE4_ASSET_KEYS.w5TreePine1);
  const hasW5P2 = scene.textures.exists(WAVE4_ASSET_KEYS.w5TreePine2);
  const p1 = hasW5P1 ? WAVE4_ASSET_KEYS.w5TreePine1 : A;
  const p2 = hasW5P2 ? WAVE4_ASSET_KEYS.w5TreePine2 : A;
  const pines: ReadonlyArray<readonly [number, number, string, string | undefined, number, number]> = [
    [76, 268, p1, hasW5P1 ? undefined : 'pine_single', hasW5P1 ? 1.25 : 2.15, 0xdbeafe],
    [235, 285, A, 'pine_single', 2.3, 0xe0f2fe],
    [125, 535, p2, hasW5P2 ? undefined : 'pine_single', hasW5P2 ? 1.45 : 2.45, 0xe0f2fe],
    [210, 685, p1, hasW5P1 ? undefined : 'pine_single', hasW5P1 ? 1.38 : 2.35, 0xdbeafe],
    [1020, 285, A, 'pine_single', 2.35, 0xdbeafe],
    [1160, 290, p1, hasW5P1 ? undefined : 'pine_single', hasW5P1 ? 1.35 : 2.3, 0xe0f2fe],
    [1140, 545, p2, hasW5P2 ? undefined : 'pine_single', hasW5P2 ? 1.45 : 2.45, 0xdbeafe],
    [1060, 690, p1, hasW5P1 ? undefined : 'pine_single', hasW5P1 ? 1.32 : 2.25, 0xe0f2fe],
    [560, 265, p2, hasW5P2 ? undefined : 'pine_single', hasW5P2 ? 1.18 : 2.0, 0xe0f2fe],
    [760, 265, A, 'pine_single', 2.05, 0xdbeafe],
    [340, 725, p1, hasW5P1 ? undefined : 'pine_single', hasW5P1 ? 1.28 : 2.15, 0xe0f2fe],
    [890, 725, p2, hasW5P2 ? undefined : 'pine_single', hasW5P2 ? 1.32 : 2.2, 0xdbeafe],
  ];
  for (const [px, py, k, fr, sc, tint] of pines) {
    if (!scene.textures.exists(k)) continue;
    if (fr && !scene.textures.get(k).has(fr)) continue;
    objects.push(
      scene.add.image(Math.round(px), Math.round(py), k, fr).setOrigin(0.5, 1).setScale(sc).setTint(tint).setDepth(computeYDepth(py, SCENIC_H, 0.3)),
    );
  }

  // Naturally scattered gentle snowfall (PRNG — zero diagonal striping!)
  for (let i = 0; i < 54; i += 1) {
    const sx = Math.floor(prng(i, 31) * SCENIC_W);
    const sy = Math.floor(prng(i, 32) * SCENIC_H);
    const flake = scene.add
      .rectangle(sx, sy, i % 3 === 0 ? 4 : 3, i % 3 === 0 ? 4 : 3, 0xf8fafc, 0.8)
      .setDepth(DEPTH.vfx + 3);
    scene.tweens.add({
      targets: flake,
      x: sx - 55 - prng(i, 33) * 35,
      y: sy + 160 + prng(i, 34) * 60,
      alpha: { from: 0.85, to: 0.2 },
      duration: 4600 + Math.floor(prng(i, 35) * 2800),
      repeat: -1,
      delay: Math.floor(prng(i, 36) * 2500),
    });
    objects.push(flake);
  }
  return { objects, glowObjects: glows };
}
