import Phaser from 'phaser';
import { DEEPWOOD_ATLAS_KEYS } from '../assets/EmeraldDeepwoodManifest';
import { HAVENFALL_ATLAS_KEYS } from '../assets/Wave2HavenfallManifest';
import { WAVE4_ASSET_KEYS } from '../assets/Wave4SettlementManifest';
import { computeYDepth, DEPTH } from '../config/constants';
import { ensureScenicTexturesB, SCENIC_TEX_B } from './ScenicLandmarkTexturesB';
import { ensureScenicTexturesA, makeNearestTex, SCENIC_TEX_A } from './ScenicLandmarkTexturesA';
import {
  addScenicGlow,
  addSoftSunbeams,
  SCENIC_H,
  SCENIC_W,
  spawnSoaringBirds,
  type ScenicRenderResult,
} from './ScenicRegionsRendererA';

const P = HAVENFALL_ATLAS_KEYS.cainosPlants;
const H = HAVENFALL_ATLAS_KEYS.hyptosis;
const A = HAVENFALL_ATLAS_KEYS.ansimuz;
const CP = DEEPWOOD_ATLAS_KEYS.cainosProps;
const CS = DEEPWOOD_ATLAS_KEYS.cainosStruct;
const ST = DEEPWOOD_ATLAS_KEYS.stealthixSpring;
const W4 = WAVE4_ASSET_KEYS;

function prng(i: number, salt: number): number {
  const s = Math.sin(i * 127.1 + salt * 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

function addShadow(
  scene: Phaser.Scene,
  x: number,
  y: number,
  rx: number,
  ry: number,
  out: Phaser.GameObjects.GameObject[],
): void {
  out.push(
    scene.add.ellipse(Math.round(x), Math.round(y), rx, ry, 0x060b14, 0.34).setDepth(DEPTH.floor + 1.1),
  );
}

function placeReal(
  scene: Phaser.Scene,
  x: number,
  y: number,
  key: string,
  frame: string | undefined,
  scale: number,
  out: Phaser.GameObjects.GameObject[],
  tint = 0xffffff,
  bias = 0.2,
): Phaser.GameObjects.Image | null {
  if (!scene.textures.exists(key)) return null;
  if (frame && !scene.textures.get(key).has(frame)) return null;
  const img = scene.add
    .image(Math.round(x), Math.round(y), key, frame)
    .setOrigin(0.5, 1)
    .setScale(scale)
    .setTint(tint)
    .setDepth(computeYDepth(y, SCENIC_H, bias));
  out.push(img);
  return img;
}

/**
 * 05. LUMINARA GROVE — Fully reconstructed magical forest sanctuary using REAL
 * Cainos/Stealthix/Wave4/Wave5 pixel-art trees, ruins, sacred world-tree, crystal spires,
 * glowing mushrooms, meandering bioluminescent lagoon, and animated magic VFX.
 */
export function renderLuminaraGrove(scene: Phaser.Scene): ScenicRenderResult {
  ensureScenicTexturesA(scene);
  ensureScenicTexturesB(scene);
  const objects: Phaser.GameObjects.GameObject[] = [];
  const glows: Phaser.GameObjects.GameObject[] = [];

  const groundKey = makeNearestTex(scene, '__sc_bg_luminara_v2', SCENIC_W, SCENIC_H, (ctx) => {
    // Rich deep enchanted forest floor (layered teal-moss mottling, zero flat void!)
    ctx.fillStyle = '#122f30';
    ctx.fillRect(0, 0, SCENIC_W, SCENIC_H);
    for (let i = 0; i < 620; i += 1) {
      const gx = Math.floor(prng(i, 1) * SCENIC_W);
      const gy = Math.floor(prng(i, 2) * SCENIC_H);
      const gw = 14 + Math.floor(prng(i, 3) * 40);
      const gh = 8 + Math.floor(prng(i, 4) * 20);
      ctx.fillStyle = i % 4 === 0 ? '#1b4744' : i % 4 === 1 ? '#153b3a' : i % 4 === 2 ? '#214e42' : '#0f282a';
      ctx.fillRect(gx, gy, gw, gh);
    }

    // East-West cobblestone pathway aligned straight through West Portal -> West Bridge -> Island -> East Bridge -> East Portal
    for (let x = 0; x < SCENIC_W; x += 6) {
      ctx.fillStyle = '#2b403e';
      ctx.fillRect(x, 434, 6, 60);
      ctx.fillStyle = '#475e5b';
      ctx.fillRect(x, 442, 6, 44);
    }
    // South stone path stopping cleanly at the vertical south bridge
    for (let y = 550; y < SCENIC_H; y += 6) {
      ctx.fillStyle = '#2b403e';
      ctx.fillRect(606, y, 68, 6);
      ctx.fillStyle = '#4b6360';
      ctx.fillRect(614, y, 52, 6);
    }
    // Short northern sanctuary path between North Arch (y=292) and North island shore (y=360)
    for (let y = 260; y <= 300; y += 6) {
      ctx.fillStyle = '#2b403e';
      ctx.fillRect(608, y, 64, 6);
      ctx.fillStyle = '#4b6360';
      ctx.fillRect(616, y, 48, 6);
    }

    // Organic crescent bioluminescent lagoon wrapping around the central sanctuary island
    for (let y = 265; y <= 630; y += 2) {
      for (let x = 235; x <= 1045; x += 2) {
        const dx = (x - 640) / 365;
        const dy = (y - 455) / 165;
        const wob = Math.sin(x * 0.017 + y * 0.015) * 0.08 + Math.cos(x * 0.029 - y * 0.021) * 0.05;
        const outer = dx * dx + dy * dy + wob;
        const inner = Math.pow((x - 640) / 165, 2) + Math.pow((y - 435) / 88, 2) + wob * 0.5;
        if (outer <= 1.0 && inner >= 1.0) {
          ctx.fillStyle = outer > 0.94 || inner < 1.08 ? '#5eead4' : outer > 0.78 ? '#0e7490' : '#083344';
          ctx.fillRect(x, y, 2, 2);
        }
      }
    }
    // Glowing water ripples & bioluminescent spores across moss
    ctx.fillStyle = 'rgba(153, 246, 228, 0.52)';
    for (let i = 0; i < 48; i += 1) {
      const rx = 280 + Math.floor(prng(i, 7) * 720);
      const ry = 290 + Math.floor(prng(i, 8) * 320);
      ctx.fillRect(rx, ry, 14, 2);
    }
    for (let i = 0; i < 180; i += 1) {
      const sx = Math.floor(prng(i, 9) * SCENIC_W);
      const sy = Math.floor(prng(i, 10) * SCENIC_H);
      ctx.fillStyle = i % 3 === 0 ? '#5eead4' : i % 3 === 1 ? '#c4b5fd' : '#fde68a';
      ctx.fillRect(sx, sy, 3, 3);
    }
  });
  objects.push(scene.add.image(0, 0, groundKey).setOrigin(0, 0).setDepth(DEPTH.floor));

  // Real arched mossy bridges aligned to West/East horizontal roads + vertical North–South south bridge
  for (const [bx, by] of [[415, 464], [865, 464]]) {
    objects.push(
      scene.add.image(bx, by, W4.w5Bridge1).setOrigin(0.5, 0.5).setScale(1.32).setTint(0xb8f0e4).setDepth(DEPTH.floor + 2.2),
    );
  }
  objects.push(
    scene.add.image(640, 560, SCENIC_TEX_A.mossBridgeV).setOrigin(0.5, 0.5).setScale(1.12).setDepth(DEPTH.floor + 2.2),
  );

  // Central Sanctuary Island: Colossal Sacred World-Tree + Rune Altar + Goddess Statue + Glowing Sigil
  if (scene.textures.exists('genshin_healing_seal') && scene.anims.exists('genshin_healing_seal')) {
    const seal = scene.add
      .sprite(640, 445, 'genshin_healing_seal')
      .setDisplaySize(190, 190)
      .setTint(0x2dd4bf)
      .setAlpha(0.84)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(DEPTH.floor + 2.1);
    seal.play('genshin_healing_seal');
    objects.push(seal);
  }
  addShadow(scene, 640, 452, 160, 42, objects);
  placeReal(scene, 640, 462, W4.sacredWorldTree, undefined, 1.65, objects, 0xbffcf0, 0.35);
  addScenicGlow(scene, 640, 395, 290, 0x2dd4bf, 0.32, 0.62, objects, glows);
  placeReal(scene, 640, 476, CP, 'rune_altar', 1.25, objects, 0xa7f3d0, -0.1);
  placeReal(scene, 640, 292, CS, 'arch_mossy', 1.35, objects, 0x99f6e4, 0.25);

  // Ancient forest ruins & props flanking the grove
  for (const [rx, ry, fr] of [
    [525, 420, 'pillar_intact'], [755, 420, 'pillar_intact'],
    [520, 495, 'pillar_ruined'], [760, 495, 'pillar_ruined'],
    [320, 365, 'goddess_statue'], [960, 365, 'ruined_well'],
    [390, 620, 'rune_stone'], [890, 620, 'rune_stone'],
  ] as const) {
    addShadow(scene, rx, ry - 4, 42, 14, objects);
    placeReal(scene, rx, ry, CP, fr, 1.3, objects, 0xbde8e4, 0.2);
  }

  // Real glowing Aether Crystal Spires around the lagoon (clear of bridge entrances!)
  for (const [cx, cy, sc, tint] of [
    [275, 360, 1.25, 0x5eead4], [1005, 360, 1.25, 0xc4b5fd],
    [475, 280, 1.1, 0x67e8f9], [805, 280, 1.1, 0xa78bfa],
  ] as const) {
    placeReal(scene, cx, cy, W4.aetherCrystal, undefined, sc, objects, 0xffffff, 0.25);
    addScenicGlow(scene, cx, cy - 34, 165, tint, 0.28, 0.62, objects, glows);
  }

  // Dense multi-layered REAL forest canopy (framed cleanly inside viewport, clear of portals)
  const forestRing: ReadonlyArray<readonly [number, number, string, string | undefined, number, number]> = [
    [95, 225, P, 'oak_large_1', 1.4, 0x76c7b7], [220, 200, P, 'oak_large_2', 1.4, 0x5fa8b8],
    [375, 210, P, 'oak_med_3', 1.3, 0x8be0c8], [520, 195, P, 'oak_large_1', 1.35, 0x68c4b0],
    [760, 195, P, 'oak_large_2', 1.35, 0x7bc2d4], [910, 210, P, 'oak_med_3', 1.3, 0x8be0c8],
    [1060, 205, P, 'oak_large_1', 1.4, 0x68c4b0], [1185, 230, P, 'oak_large_2', 1.4, 0x5fa8b8],
    [75, 360, P, 'oak_large_2', 1.35, 0x5fa8b8], [1205, 360, P, 'oak_large_1', 1.35, 0x76c7b7],
    [110, 745, P, 'oak_large_1', 1.4, 0x68c4b0], [260, 745, P, 'oak_large_2', 1.35, 0x7bc2d4],
    [1020, 745, P, 'oak_large_1', 1.35, 0x76c7b7], [1170, 745, P, 'oak_large_2', 1.4, 0x5fa8b8],
    [180, 310, A, 'pine_single', 2.3, 0x5caea8], [1100, 315, A, 'pine_single', 2.3, 0x70a8c8],
  ];
  for (const [tx, ty, k, fr, sc, tint] of forestRing) {
    addShadow(scene, tx, ty - 6, 92, 26, objects);
    placeReal(scene, tx, ty, k, fr, sc, objects, tint, 0.3);
  }

  // Lush understory: bushes, fallen logs, red & glowing giant mushrooms nestled at tree roots
  for (const [mx, my, key, sc, tint] of [
    [215, 350, SCENIC_TEX_B.shroomTeal, 1.15, 0x2dd4bf],
    [1065, 355, SCENIC_TEX_B.shroomViolet, 1.2, 0xa78bfa],
    [250, 585, SCENIC_TEX_B.shroomViolet, 1.1, 0xc084fc],
    [1035, 585, SCENIC_TEX_B.shroomTeal, 1.15, 0x5eead4],
  ] as const) {
    placeReal(scene, mx, my, key, undefined, sc, objects, 0xffffff, 0.28);
    addScenicGlow(scene, mx, my - 38, 125, tint, 0.28, 0.56, objects, glows);
  }
  for (const [lx, ly] of [[310, 520], [970, 520], [510, 685], [770, 685]]) {
    placeReal(scene, lx, ly, ST, 'fallen_log', 1.2, objects, 0xa7e0d6, 0.1);
  }
  for (const [bx, by, fr] of [
    [185, 545, 'bush_1'], [1095, 545, 'bush_2'], [435, 680, 'bush_3'], [845, 680, 'bush_2'],
    [350, 260, 'bush_2'], [930, 260, 'bush_1'],
  ] as const) {
    placeReal(scene, bx, by, P, fr, 1.35, objects, 0x6ec9b8, 0.2);
  }

  // Animated FREE VFX: magic roots & soft drifting mist wisps
  if (scene.textures.exists('vfx_mist_wisp') && scene.anims.exists('vfx_mist_wisp')) {
    for (const [mx, my] of [[330, 445], [950, 445], [640, 610]]) {
      const mist = scene.add
        .sprite(mx, my, 'vfx_mist_wisp')
        .setScale(1.1)
        .setAlpha(0.45)
        .setTint(0x99f6e4)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setDepth(DEPTH.vfx + 1);
      mist.play({ key: 'vfx_mist_wisp', repeat: -1 });
      objects.push(mist);
    }
  }
  for (let i = 0; i < 42; i += 1) {
    const fx = 60 + Math.floor(prng(i, 17) * (SCENIC_W - 120));
    const fy = 60 + Math.floor(prng(i, 18) * (SCENIC_H - 120));
    const fly = scene.add
      .circle(fx, fy, i % 3 === 0 ? 3.5 : 2.5, i % 2 === 0 ? 0x99f6e4 : 0xfde047, 0.88)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(DEPTH.vfx + 2);
    scene.tweens.add({
      targets: fly,
      x: fx + (i % 2 === 0 ? 36 : -36),
      y: fy - 28,
      alpha: { from: 0.2, to: 0.95 },
      duration: 2400 + Math.floor(prng(i, 19) * 2000),
      yoyo: true,
      repeat: -1,
      ease: 'Sine.InOut',
    });
    objects.push(fly);
  }
  addSoftSunbeams(scene, [[420, 220], [640, 260], [860, 220]], 0x99f6e4, objects);
  return { objects, glowObjects: glows };
}

/**
 * 06. AETHERFALL — Fully reconstructed floating sky citadel using REAL Tiny Swords
 * Castle Keep, Cathedral, Watchtowers, Houses, Hyptosis Fountains/Waterfalls/Lamps,
 * Cainos Oaks/Pillars, and Wave4 Crystal Spires suspended above a drifting cloud sea.
 */
export function renderAetherfall(scene: Phaser.Scene): ScenicRenderResult {
  ensureScenicTexturesB(scene);
  const objects: Phaser.GameObjects.GameObject[] = [];
  const glows: Phaser.GameObjects.GameObject[] = [];

  const groundKey = makeNearestTex(scene, '__sc_bg_aetherfall_v2', SCENIC_W, SCENIC_H, (ctx) => {
    // Rich sunlit azure sky gradient with warm horizon atmospheric perspective
    const sky = ctx.createLinearGradient(0, 0, 0, SCENIC_H);
    sky.addColorStop(0, '#1e40af');
    sky.addColorStop(0.32, '#0284c7');
    sky.addColorStop(0.68, '#7dd3fc');
    sky.addColorStop(1, '#e0f2fe');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, SCENIC_W, SCENIC_H);

    // Soft distant atmospheric cloud-bank silhouettes (zero blocky T-shapes!)
    ctx.fillStyle = 'rgba(224, 242, 254, 0.24)';
    ctx.beginPath();
    ctx.ellipse(160, 195, 110, 24, 0, 0, Math.PI * 2);
    ctx.ellipse(1120, 175, 130, 26, 0, 0, Math.PI * 2);
    ctx.fill();

    // Helper: craggy sculpted floating island (irregular cliff strata + lush rim + paved marble terrace)
    const drawIsland = (cx: number, cy: number, rx: number, ry: number, depth: number): void => {
      for (let y = 0; y < depth; y += 2) {
        const shrink = 1 - y / depth;
        const jag = Math.sin(y * 0.27) * 14 + Math.cos(y * 0.13) * 10;
        const hw = Math.max(8, Math.round(rx * shrink * 0.96 + jag));
        const strata = y % 18 < 6 ? '#334155' : y % 18 < 12 ? '#475569' : '#64748b';
        ctx.fillStyle = strata;
        ctx.fillRect(cx - hw, cy + Math.round(ry * 0.42) + y, hw * 2, 2);
        // Dark overhang shadow under the rim
        if (y < 14) {
          ctx.fillStyle = 'rgba(15, 23, 42, 0.42)';
          ctx.fillRect(cx - hw, cy + Math.round(ry * 0.42) + y, hw * 2, 2);
        }
      }
      // Lush green meadow rim
      ctx.fillStyle = '#2d6a4f';
      for (let y = -ry; y <= ry; y += 2) {
        for (let x = -rx; x <= rx; x += 2) {
          const wob = Math.sin(x * 0.025 + y * 0.03) * 0.07;
          if ((x * x) / (rx * rx) + (y * y) / (ry * ry) + wob <= 1) {
            ctx.fillRect(cx + x, cy + y, 2, 2);
          }
        }
      }
      ctx.fillStyle = '#40916c';
      for (let y = -ry + 6; y <= ry - 10; y += 2) {
        for (let x = -rx + 8; x <= rx - 8; x += 2) {
          const wob = Math.sin(x * 0.025 + y * 0.03) * 0.07;
          if ((x * x) / ((rx - 8) * (rx - 8)) + (y * y) / ((ry - 8) * (ry - 8)) + wob <= 1) {
            ctx.fillRect(cx + x, cy + y, 2, 2);
          }
        }
      }
      // Paved white-slate courtyard tiles on main central plateau only (avoid jagged clipping on small satellite rims)
      if (rx >= 250) {
        for (let y = -ry + 24; y <= ry - 24; y += 24) {
          for (let x = -rx + 44; x <= rx - 44; x += 28) {
            if ((x * x) / ((rx - 38) * (rx - 38)) + (y * y) / ((ry - 22) * (ry - 22)) <= 1) {
              ctx.fillStyle = '#cbd5e1';
              ctx.fillRect(cx + x, cy + y, 26, 22);
              ctx.fillStyle = '#e2e8f0';
              ctx.fillRect(cx + x + 2, cy + y + 2, 22, 16);
            }
          }
        }
      }
    };

    drawIsland(640, 395, 360, 175, 165);
    drawIsland(165, 455, 130, 74, 115);
    drawIsland(1115, 450, 135, 76, 115);

    // Crystal spring basin feeding twin sky waterfalls
    ctx.fillStyle = '#0284c7';
    ctx.beginPath();
    ctx.ellipse(640, 520, 128, 34, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.ellipse(640, 520, 106, 24, 0, 0, Math.PI * 2);
    ctx.fill();
  });
  objects.push(scene.add.image(0, 0, groundKey).setOrigin(0, 0).setDepth(DEPTH.floor));

  // Layered drifting cloud sea behind AND beneath the archipelago
  for (let i = 0; i < 10; i += 1) {
    const isFar = i < 4;
    const cy = isFar ? 90 + i * 68 : 660 + ((i - 4) * 28) % 120;
    const cx = Math.floor(prng(i, 41) * SCENIC_W);
    const cloud = scene.add
      .image(cx, cy, SCENIC_TEX_B.cloudPuff)
      .setScale(isFar ? 1.15 : 1.7)
      .setAlpha(isFar ? 0.5 : 0.88)
      .setDepth(isFar ? DEPTH.floor + 0.5 : DEPTH.vfx + 1.5);
    scene.tweens.add({
      targets: cloud,
      x: cx + (i % 2 === 0 ? 110 : -110),
      duration: 12000 + i * 1600,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.InOut',
    });
    objects.push(cloud);
  }

  // Real arched bridges connecting satellite floating islands
  placeReal(scene, 295, 445, W4.w5Bridge1, undefined, 1.45, objects, 0xe2e8f0, -0.35);
  placeReal(scene, 985, 445, W4.w5Bridge1, undefined, 1.45, objects, 0xe2e8f0, -0.35);

  // Continuous seamless animated sky waterfalls (zero horizontal dark frame seams!)
  const wfKey = makeNearestTex(scene, '__sc_af_waterfall_col', 48, 240, (ctx) => {
    ctx.fillStyle = '#0284c7';
    ctx.fillRect(4, 0, 40, 240);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(10, 0, 28, 240);
    ctx.fillStyle = '#bae6fd';
    ctx.fillRect(16, 0, 14, 240);
    for (let y = 0; y < 240; y += 24) {
      ctx.fillStyle = 'rgba(240, 249, 255, 0.78)';
      ctx.fillRect(12 + (y % 16), y, 6, 14);
      ctx.fillRect(28 - (y % 12), y + 10, 5, 10);
    }
  });
  for (const wx of [548, 732]) {
    const col = scene.add.image(wx, 526, wfKey).setOrigin(0.5, 0).setDepth(DEPTH.floor + 1.8);
    objects.push(col);
    // Mist puffs blending top lip and bottom drop into the rolling cloud sea
    for (const [my, sc, a] of [[528, 0.72, 0.9], [752, 1.48, 0.98]] as const) {
      objects.push(
        scene.add.image(wx, my, SCENIC_TEX_B.cloudPuff).setScale(sc, sc * 0.78).setAlpha(a).setDepth(DEPTH.vfx + 1.8),
      );
    }
    if (scene.textures.exists('vfx_water_splash') && scene.anims.exists('vfx_water_splash')) {
      const sp = scene.add
        .sprite(wx, 540, 'vfx_water_splash')
        .setScale(0.95)
        .setAlpha(0.72)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setDepth(DEPTH.vfx + 2);
      sp.play({ key: 'vfx_water_splash', repeat: -1 });
      objects.push(sp);
    }
  }

  // REAL Sky Citadel Architecture (Tiny Swords Blue Castle, Cathedral, Towers & Villas!)
  addShadow(scene, 640, 325, 220, 44, objects);
  placeReal(scene, 640, 338, W4.blueCastle, undefined, 0.92, objects, 0xffffff, 0.3);
  placeReal(scene, 470, 348, W4.blueMonastery, undefined, 0.72, objects, 0xffffff, 0.25);
  placeReal(scene, 810, 348, W4.blueBarracks, undefined, 0.74, objects, 0xffffff, 0.25);
  placeReal(scene, 535, 368, W4.blueTower, undefined, 0.56, objects, 0xffffff, 0.28);
  placeReal(scene, 745, 368, W4.blueTower, undefined, 0.56, objects, 0xffffff, 0.28);
  // Villas placed cleanly on courtyard clear of both arched skybridge decks
  placeReal(scene, 442, 488, W4.blueHouse1, undefined, 0.68, objects, 0xffffff, 0.26);
  placeReal(scene, 838, 488, W4.blueHouse2, undefined, 0.68, objects, 0xffffff, 0.26);

  // Monumental Courtyard Fountain, Statues, Street Lamps & Sky Garden Trees
  placeReal(scene, 640, 442, H, 'fountain', 1.15, objects, 0xffffff, 0.2);
  if (scene.textures.exists('genshin_sigil_2') && scene.anims.exists('genshin_sigil_2')) {
    const sigil = scene.add
      .sprite(640, 430, 'genshin_sigil_2')
      .setDisplaySize(160, 160)
      .setTint(0x38bdf8)
      .setAlpha(0.68)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(DEPTH.floor + 2.1);
    sigil.play('genshin_sigil_2');
    objects.push(sigil);
  }
  for (const [lx, ly] of [[565, 448], [715, 448], [440, 480], [840, 480]]) {
    placeReal(scene, lx, ly, H, 'street_lamp', 1.0, objects, 0xffffff, 0.22);
    addScenicGlow(scene, lx, ly - 58, 92, 0xfef08a, 0.14, 0.54, objects, glows);
  }
  for (const [tx, ty, fr] of [
    [355, 360, 'oak_large_1'], [925, 360, 'oak_large_2'],
    [435, 515, 'bush_2'], [845, 515, 'bush_1'],
  ] as const) {
    placeReal(scene, tx, ty, P, fr, 1.15, objects, 0xd4f2dc, 0.28);
  }

  // Outer Satellite Crystal Sanctuaries (placed north of bridge-to-portal paths so nothing blocks walking!)
  for (const [cx, cy] of [[120, 412], [1160, 408]]) {
    placeReal(scene, cx, cy, W4.aetherCrystal, undefined, 1.25, objects, 0xffffff, 0.3);
    addScenicGlow(scene, cx, cy - 34, 155, 0x38bdf8, 0.26, 0.58, objects, glows);
  }
  addScenicGlow(scene, 640, 260, 230, 0xfef08a, 0.16, 0.42, objects, glows);
  addSoftSunbeams(scene, [[320, 180], [640, 150], [960, 180]], 0xfef9c3, objects);
  spawnSoaringBirds(scene, 6, objects);
  return { objects, glowObjects: glows };
}
