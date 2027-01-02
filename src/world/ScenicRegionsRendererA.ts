import Phaser from 'phaser';
import { computeYDepth, DEPTH } from '../config/constants';
import { LAMP_GLOW_KEY, ensureLampGlowTexture } from './HavenfallRenderer';
import { ensureScenicTexturesA, makeNearestTex, SCENIC_TEX_A } from './ScenicLandmarkTexturesA';
import { ensureScenicTexturesB, SCENIC_TEX_B } from './ScenicLandmarkTexturesB';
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
    // Winding cream stone stepping pathway north -> pagoda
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

  // Centerpiece landmarks: Pagoda Tea House, Torii Gate, Arched Moon Bridge
  place(640, 220, SCENIC_TEX_A.pagodaTea, 1.35, 0.2);
  addScenicGlow(scene, 640, 175, 190, 0xfbbf24, 0.24, 0.56, objects, glows);
  place(640, 340, SCENIC_TEX_A.toriiGate, 1.18, 0.2);
  place(640, 488, SCENIC_TEX_A.moonBridge, 1.48, -0.4);

  // Lanterns lining the shrine path & bridge approaches
  for (const [lx, ly] of [[565, 290], [715, 290], [560, 560], [720, 560], [320, 330], [960, 330], [420, 620], [860, 620]]) {
    place(lx, ly, SCENIC_TEX_A.paperLantern, 1.1, 0.15);
    addScenicGlow(scene, lx, ly - 22, 92, 0xfb923c, 0.26, 0.62, objects, glows);
  }

  // Lush asymmetric sakura groves framing the valley viewpoints (never grid-aligned!)
  const trees: ReadonlyArray<readonly [number, number, string, number]> = [
    [130, 200, SCENIC_TEX_A.sakuraTreeA, 1.5], [260, 250, SCENIC_TEX_A.sakuraTreeB, 1.35],
    [400, 180, SCENIC_TEX_A.sakuraTreeA, 1.3], [880, 190, SCENIC_TEX_A.sakuraTreeB, 1.4],
    [1020, 250, SCENIC_TEX_A.sakuraTreeA, 1.5], [1160, 210, SCENIC_TEX_A.sakuraTreeB, 1.35],
    [150, 650, SCENIC_TEX_A.sakuraTreeB, 1.45], [310, 690, SCENIC_TEX_A.sakuraTreeA, 1.55],
    [450, 640, SCENIC_TEX_A.sakuraTreeB, 1.3], [840, 660, SCENIC_TEX_A.sakuraTreeA, 1.35],
    [990, 690, SCENIC_TEX_A.sakuraTreeB, 1.5], [1140, 640, SCENIC_TEX_A.sakuraTreeA, 1.4],
    [180, 360, SCENIC_TEX_A.sakuraTreeA, 1.25], [1100, 360, SCENIC_TEX_A.sakuraTreeB, 1.25],
  ];
  for (const [tx, ty, key, sc] of trees) place(tx, ty, key, sc, 0.3);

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
    // Cobblestone path from cabin to frozen lake shore
    for (let y = 260; y <= 405; y += 6) {
      const px = 420 + (y - 260) * 0.7;
      ctx.fillStyle = '#64748b';
      ctx.fillRect(px - 22, y, 44, 5);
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

  // Runic ice cairns flanking the frozen lake shore
  place(875, 340, SCENIC_TEX_A.iceCairn, 1.5, 0.2);
  addScenicGlow(scene, 875, 300, 150, 0x38bdf8, 0.24, 0.6, objects, glows);
  place(640, 520, SCENIC_TEX_A.iceCairn, 1.25, 0.1);
  addScenicGlow(scene, 640, 488, 120, 0x67e8f9, 0.2, 0.52, objects, glows);

  // Snow-laden pine clusters framing left, right & foreground
  const pines: ReadonlyArray<readonly [number, number, string, number]> = [
    [110, 290, SCENIC_TEX_A.snowPineA, 1.5], [190, 340, SCENIC_TEX_A.snowPineB, 1.35],
    [120, 540, SCENIC_TEX_A.snowPineA, 1.55], [200, 680, SCENIC_TEX_A.snowPineB, 1.5],
    [1020, 290, SCENIC_TEX_A.snowPineB, 1.4], [1130, 330, SCENIC_TEX_A.snowPineA, 1.6],
    [1140, 540, SCENIC_TEX_A.snowPineA, 1.55], [1060, 690, SCENIC_TEX_A.snowPineB, 1.45],
    [560, 250, SCENIC_TEX_A.snowPineB, 1.15], [760, 260, SCENIC_TEX_A.snowPineA, 1.2],
    [340, 720, SCENIC_TEX_A.snowPineA, 1.4], [890, 720, SCENIC_TEX_A.snowPineA, 1.4],
  ];
  for (const [px, py, k, sc] of pines) place(px, py, k, sc, 0.3);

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

/** 3. GOLDENWIND PLAINS — Turning wooden windmill, swaying wheat terraces, stone farmhouse & sunset */
export function renderGoldenwindPlains(scene: Phaser.Scene): ScenicRenderResult {
  ensureScenicTexturesB(scene);
  const objects: Phaser.GameObjects.GameObject[] = [];
  const glows: Phaser.GameObjects.GameObject[] = [];

  const groundKey = makeNearestTex(scene, '__sc_bg_goldenwind', SCENIC_W, SCENIC_H, (ctx) => {
    const grad = ctx.createLinearGradient(0, 0, 0, SCENIC_H);
    grad.addColorStop(0, '#c27b3a');
    grad.addColorStop(0.28, '#97a646');
    grad.addColorStop(0.7, '#768c3a');
    grad.addColorStop(1, '#586e2b');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, SCENIC_W, SCENIC_H);

    // Warm golden sunset horizon glow
    ctx.fillStyle = 'rgba(254, 240, 138, 0.24)';
    ctx.beginPath();
    ctx.arc(640, 100, 320, 0, Math.PI * 2);
    ctx.fill();

    // Rolling warm grass hills
    for (let x = 0; x < SCENIC_W; x += 2) {
      const y1 = 210 + Math.sin(x * 0.004) * 28;
      ctx.fillStyle = '#8da041';
      ctx.fillRect(x, y1, 2, 120);
      const y2 = 520 + Math.cos(x * 0.0035) * 32;
      ctx.fillStyle = '#627831';
      ctx.fillRect(x, y2, 2, 280);
    }

    // Winding dirt farm road leading up to the windmill ridge
    for (let y = 210; y < SCENIC_H; y += 4) {
      const cx = 640 + Math.sin(y * 0.008) * 90;
      ctx.fillStyle = '#8a6235';
      ctx.fillRect(cx - 46, y, 92, 4);
      ctx.fillStyle = '#c49658';
      ctx.fillRect(cx - 38, y, 76, 4);
    }

    // Gentle sunlit brook with rounded headwater spring pond in SE meadow
    ctx.fillStyle = '#2c6178';
    ctx.beginPath();
    ctx.ellipse(740, 622, 48, 28, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#4f9fbd';
    ctx.beginPath();
    ctx.ellipse(740, 622, 34, 18, 0, 0, Math.PI * 2);
    ctx.fill();
    for (let x = 740; x < SCENIC_W; x += 4) {
      const cy = 620 + Math.sin(x * 0.012) * 32;
      ctx.fillStyle = '#38768f';
      ctx.fillRect(x, cy - 22, 4, 44);
      ctx.fillStyle = '#7dd3fc';
      ctx.fillRect(x, cy - 10, 4, 16);
    }

    // Scattered warm wildflowers (buttercups, white daisies, poppies)
    for (let i = 0; i < 160; i += 1) {
      const fx = (i * 89) % SCENIC_W;
      const fy = 210 + ((i * 53) % (SCENIC_H - 220));
      ctx.fillStyle = i % 3 === 0 ? '#fef08a' : i % 3 === 1 ? '#ffffff' : '#fb923c';
      ctx.fillRect(fx, fy, 4, 3);
    }
  });
  objects.push(scene.add.image(0, 0, groundKey).setOrigin(0, 0).setDepth(DEPTH.floor));

  // Swaying terraced golden wheat fields
  for (const [wx, wy] of [
    [180, 430], [320, 450], [210, 540], [360, 560],
    [930, 380], [1070, 400], [950, 490], [1090, 510],
  ]) {
    const patch = scene.add
      .image(wx, wy, SCENIC_TEX_B.wheatPatch)
      .setScale(1.35)
      .setDepth(DEPTH.floor + 1.2);
    scene.tweens.add({
      targets: patch,
      x: wx + 4,
      duration: 2400,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.InOut',
    });
    objects.push(patch);
  }

  // Hay bales & rustic farmhouse
  for (const [hx, hy] of [[440, 420], [490, 440], [830, 355]]) {
    objects.push(
      scene.add.image(hx, hy, SCENIC_TEX_B.hayBale).setOrigin(0.5, 1).setScale(1.25).setDepth(computeYDepth(hy, SCENIC_H)),
    );
  }
  const house = scene.add
    .image(880, 310, SCENIC_TEX_B.farmHouse)
    .setOrigin(0.5, 1)
    .setScale(1.35)
    .setDepth(computeYDepth(310, SCENIC_H, 0.2));
  objects.push(house);
  addScenicGlow(scene, 880, 265, 170, 0xfbbf24, 0.22, 0.56, objects, glows);

  // Monumental Wooden Windmill with continuously turning cloth sails!
  const mill = scene.add
    .image(440, 285, SCENIC_TEX_B.windmillBody)
    .setOrigin(0.5, 1)
    .setScale(1.55)
    .setDepth(computeYDepth(285, SCENIC_H, 0.2));
  const sails = scene.add
    .image(440, 200, SCENIC_TEX_B.windmillSails)
    .setScale(1.45)
    .setDepth(computeYDepth(285, SCENIC_H, 0.45));
  scene.tweens.add({ targets: sails, angle: 360, duration: 9000, repeat: -1, ease: 'Linear' });
  objects.push(mill, sails);

  addSoftSunbeams(scene, [[300, 180], [640, 220], [980, 210]], 0xfde047, objects);
  spawnSoaringBirds(scene, 5, objects);
  return { objects, glowObjects: glows };
}
