import Phaser from 'phaser';
import { computeYDepth, DEPTH } from '../config/constants';
import { WAVE4_ASSET_KEYS } from '../assets/Wave4SettlementManifest';
import { ensureScenicTexturesB, SCENIC_TEX_B } from './ScenicLandmarkTexturesB';
import { makeNearestTex } from './ScenicLandmarkTexturesA';
import {
  addScenicGlow,
  addSoftSunbeams,
  SCENIC_H,
  SCENIC_W,
  spawnSoaringBirds,
  type ScenicRenderResult,
} from './ScenicRegionsRendererA';

/** 4. LUMINARA GROVE — Bioluminescent mushrooms, spirit-lit trees, luminous mirror lake & fireflies */
export function renderLuminaraGrove(scene: Phaser.Scene): ScenicRenderResult {
  ensureScenicTexturesB(scene);
  const objects: Phaser.GameObjects.GameObject[] = [];
  const glows: Phaser.GameObjects.GameObject[] = [];

  const groundKey = makeNearestTex(scene, '__sc_bg_luminara', SCENIC_W, SCENIC_H, (ctx) => {
    ctx.fillStyle = '#0f292e';
    ctx.fillRect(0, 0, SCENIC_W, SCENIC_H);
    for (let i = 0; i < 320; i += 1) {
      const s = Math.sin(i * 127.1 + 91.7) * 43758.5453;
      const t = Math.sin(i * 269.5 + 17.3) * 43758.5453;
      const mx = Math.floor((s - Math.floor(s)) * SCENIC_W);
      const my = Math.floor((t - Math.floor(t)) * SCENIC_H);
      ctx.fillStyle = i % 2 === 0 ? '#14383f' : '#0b2226';
      ctx.fillRect(mx, my, 36, 18);
    }
    // Luminous bioluminescent mirror lake in the heart of the grove
    for (let y = 260; y <= 650; y += 2) {
      for (let x = 220; x <= 1060; x += 2) {
        const dx = (x - 640) / 360;
        const dy = (y - 455) / 165;
        const wobble = Math.sin(x * 0.015 + y * 0.018) * 0.09;
        const d = dx * dx + dy * dy + wobble;
        if (d <= 1.06) {
          ctx.fillStyle = d > 0.94 ? '#2dd4bf' : d > 0.72 ? '#0e7490' : '#083344';
          ctx.fillRect(x, y, 2, 2);
        }
      }
    }
    // Subtle glowing spore moss flecks across forest floor
    for (let i = 0; i < 160; i += 1) {
      const mx = (i * 83) % SCENIC_W;
      const my = (i * 59) % SCENIC_H;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(94, 234, 212, 0.55)' : 'rgba(196, 181, 253, 0.5)';
      ctx.fillRect(mx, my, 4, 3);
    }
    // Raised timber pier & sanctuary boardwalk leading to center lake dais
    for (let y = 240; y <= 460; y += 8) {
      ctx.fillStyle = '#3f2210';
      ctx.fillRect(606, y, 68, 7);
      ctx.fillStyle = '#6b3e1e';
      ctx.fillRect(610, y + 1, 60, 5);
    }
  });
  objects.push(scene.add.image(0, 0, groundKey).setOrigin(0, 0).setDepth(DEPTH.floor));

  // Animated Genshin-style bioluminescent magic circle at lake sanctuary dais
  if (scene.textures.exists('genshin_healing_seal') && scene.anims.exists('genshin_healing_seal')) {
    const seal = scene.add
      .sprite(640, 455, 'genshin_healing_seal')
      .setDisplaySize(172, 172)
      .setTint(0x2dd4bf)
      .setAlpha(0.84)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(DEPTH.floor + 2.1);
    seal.play('genshin_healing_seal');
    objects.push(seal);
  }
  addScenicGlow(scene, 640, 455, 290, 0x2dd4bf, 0.34, 0.62, objects, glows);

  const place = (x: number, y: number, key: string, scale = 1, bias = 0): void => {
    objects.push(
      scene.add
        .image(Math.round(x), Math.round(y), key)
        .setOrigin(0.5, 1)
        .setScale(scale)
        .setDepth(computeYDepth(y, SCENIC_H, bias)),
    );
  };

  // Giant glowing bioluminescent mushroom clusters with soft radial halos
  const shrooms: ReadonlyArray<readonly [number, number, string, number, number]> = [
    [250, 340, SCENIC_TEX_B.shroomTeal, 1.45, 0x2dd4bf],
    [1010, 350, SCENIC_TEX_B.shroomViolet, 1.5, 0xa78bfa],
    [220, 620, SCENIC_TEX_B.shroomViolet, 1.35, 0xc084fc],
    [1040, 620, SCENIC_TEX_B.shroomTeal, 1.4, 0x5eead4],
    [410, 680, SCENIC_TEX_B.shroomTeal, 1.15, 0x2dd4bf],
    [870, 680, SCENIC_TEX_B.shroomViolet, 1.2, 0xa78bfa],
  ];
  for (const [sx, sy, key, sc, tint] of shrooms) {
    place(sx, sy, key, sc, 0.25);
    addScenicGlow(scene, sx, sy - 48 * sc, 140, tint, 0.26, 0.56, objects, glows);
  }

  // Spirit-lit hanging-vine trees framing the luminous grove
  for (const [tx, ty, sc] of [[140, 220, 1.45], [460, 210, 1.35], [820, 210, 1.35], [1130, 225, 1.5], [120, 500, 1.35], [1150, 500, 1.35]]) {
    place(tx, ty, SCENIC_TEX_B.glowTree, sc, 0.3);
    addScenicGlow(scene, tx, ty - 50, 160, 0x2dd4bf, 0.16, 0.36, objects, glows);
  }

  // Looping fireflies & drifting spore mist
  for (let i = 0; i < 38; i += 1) {
    const fx = 80 + ((i * 67) % (SCENIC_W - 160));
    const fy = 80 + ((i * 47) % (SCENIC_H - 160));
    const fly = scene.add
      .circle(fx, fy, i % 3 === 0 ? 3.5 : 2.5, i % 2 === 0 ? 0x99f6e4 : 0xfde047, 0.85)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(DEPTH.vfx + 2);
    scene.tweens.add({
      targets: fly,
      x: fx + (i % 2 === 0 ? 34 : -34),
      y: fy - 26,
      alpha: { from: 0.2, to: 0.95 },
      duration: 2400 + (i % 5) * 450,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.InOut',
    });
    objects.push(fly);
  }
  return { objects, glowObjects: glows };
}

/** 5. AETHERFALL — Floating sky-island archipelago, twin waterfalls, white marble citadel & cloud sea */
export function renderAetherfall(scene: Phaser.Scene): ScenicRenderResult {
  ensureScenicTexturesB(scene);
  const objects: Phaser.GameObjects.GameObject[] = [];
  const glows: Phaser.GameObjects.GameObject[] = [];

  const groundKey = makeNearestTex(scene, '__sc_bg_aetherfall', SCENIC_W, SCENIC_H, (ctx) => {
    // Bright atmospheric high-altitude sky gradient
    const sky = ctx.createLinearGradient(0, 0, 0, SCENIC_H);
    sky.addColorStop(0, '#1d4ed8');
    sky.addColorStop(0.38, '#38bdf8');
    sky.addColorStop(0.75, '#bae6fd');
    sky.addColorStop(1, '#f0f9ff');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, SCENIC_W, SCENIC_H);

    // Helper: floating stone island with rocky underside & lush sunlit top
    const drawIsland = (cx: number, cy: number, rx: number, ry: number, depth: number): void => {
      // Rocky cliff underside taper
      for (let y = 0; y < depth; y += 2) {
        const shrink = 1 - y / depth;
        const hw = Math.round(rx * shrink * (0.94 + Math.sin(y * 0.2) * 0.06));
        ctx.fillStyle = y > depth * 0.55 ? '#334155' : '#475569';
        ctx.fillRect(cx - hw, cy + Math.round(ry * 0.45) + y, hw * 2, 2);
      }
      // Top emerald terrace rim + bright sunlit marble surface
      ctx.fillStyle = '#3f8f58';
      for (let y = -ry; y <= ry; y += 2) {
        for (let x = -rx; x <= rx; x += 2) {
          if ((x * x) / (rx * rx) + (y * y) / (ry * ry) <= 1) {
            ctx.fillRect(cx + x, cy + y, 2, 2);
          }
        }
      }
      ctx.fillStyle = '#e2e8f0';
      for (let y = -ry + 12; y <= ry - 12; y += 2) {
        for (let x = -rx + 18; x <= rx - 18; x += 2) {
          if ((x * x) / ((rx - 16) * (rx - 16)) + (y * y) / ((ry - 10) * (ry - 10)) <= 1) {
            ctx.fillRect(cx + x, cy + y, 2, 2);
          }
        }
      }
    };

    // Main central Citadel island + West & East sanctuary islands
    drawIsland(640, 390, 310, 145, 130);
    drawIsland(210, 440, 130, 68, 95);
    drawIsland(1070, 430, 135, 70, 95);

    // Arched white-stone skybridges connecting the floating archipelago
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(320, 405, 120, 26);
    ctx.fillRect(840, 405, 120, 26);
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(320, 409, 120, 14);
    ctx.fillRect(840, 409, 120, 14);

    // Feeding crystal-teal sky springs connecting into the twin cascading sky waterfalls
    for (const wx of [520, 725]) {
      ctx.fillStyle = '#0284c7';
      ctx.beginPath();
      ctx.ellipse(wx + 18, 468, 36, 22, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.ellipse(wx + 18, 468, 28, 16, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(wx, 476, 36, 324);
      ctx.fillStyle = '#bae6fd';
      ctx.fillRect(wx + 6, 480, 10, 320);
      ctx.fillRect(wx + 24, 480, 6, 320);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(wx - 4, 490, 44, 10);
    }
  });
  objects.push(scene.add.image(0, 0, groundKey).setOrigin(0, 0).setDepth(DEPTH.floor));

  // Layered drifting cloud sea beneath & behind the floating islands
  for (let i = 0; i < 8; i += 1) {
    const cy = i < 3 ? 110 + i * 65 : 640 + ((i - 3) * 32) % 130;
    const cx = (i * 220) % SCENIC_W;
    const cloud = scene.add
      .image(cx, cy, SCENIC_TEX_B.cloudPuff)
      .setScale(i < 3 ? 1.2 : 1.75)
      .setAlpha(i < 3 ? 0.52 : 0.86)
      .setDepth(i < 3 ? DEPTH.floor + 0.5 : DEPTH.vfx + 1);
    scene.tweens.add({
      targets: cloud,
      x: cx + 110,
      duration: 11000 + i * 1800,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.InOut',
    });
    objects.push(cloud);
  }

  const place = (x: number, y: number, key: string, scale = 1, bias = 0): void => {
    objects.push(
      scene.add
        .image(Math.round(x), Math.round(y), key)
        .setOrigin(0.5, 1)
        .setScale(scale)
        .setDepth(computeYDepth(y, SCENIC_H, bias)),
    );
  };

  // Golden-domed White Sky Shrine + flanking marble colonnades
  place(640, 360, SCENIC_TEX_B.skyDome, 1.45, 0.25);
  place(455, 395, SCENIC_TEX_B.whiteColonnade, 0.9, 0.2);
  place(825, 395, SCENIC_TEX_B.whiteColonnade, 0.9, 0.2);
  addScenicGlow(scene, 640, 290, 240, 0xfef08a, 0.22, 0.48, objects, glows);

  // Glowing Aether crystal spires on outer floating islands (reusing existing Wave 4 art!)
  const crystalKey = WAVE4_ASSET_KEYS.aetherCrystal;
  if (scene.textures.exists(crystalKey)) {
    for (const [cx, cy, sc] of [[210, 440, 1.35], [1070, 430, 1.35]] as const) {
      place(cx, cy, crystalKey, sc, 0.3);
      addScenicGlow(scene, cx, cy - 36, 170, 0x38bdf8, 0.26, 0.62, objects, glows);
    }
  }

  addSoftSunbeams(scene, [[320, 180], [640, 160], [960, 180]], 0xfef9c3, objects);
  spawnSoaringBirds(scene, 6, objects);
  return { objects, glowObjects: glows };
}
