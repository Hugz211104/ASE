import Phaser from 'phaser';
import { DEEPWOOD_ATLAS_KEYS } from '../assets/EmeraldDeepwoodManifest';
import { SCENIC_ART, SCENIC_ATLAS, SCENIC_EXT } from '../assets/ScenicTilesetManifest';
import { HAVENFALL_ATLAS_KEYS } from '../assets/Wave2HavenfallManifest';
import { WAVE4_ASSET_KEYS } from '../assets/Wave4SettlementManifest';
import { computeYDepth, DEPTH } from '../config/constants';
import {
  addMoodSunbeams,
  addUnifiedGlow,
  SCENIC_WORLD_H,
  SCENIC_WORLD_W,
  spawnAetherSkyLayers,
  spawnAnimatedBanners,
  spawnAnimatedWaterfall,
  spawnDriftingSprites,
  spawnGlowingFireflies,
  spawnSwayingWildflowers,
} from './ScenicAtmosphere';
import { spawnSoaringBirds, type ScenicRenderResult } from './ScenicRegionsRendererA';
import { buildScenicGrid, getScenicGridPortals, scenicHash } from './ScenicTilemapLayout';
import {
  renderScenicTilemap,
  scatterCozyFoliage,
  type ScenicTilemapTheme,
} from './ScenicTilemapRenderer';

const H = HAVENFALL_ATLAS_KEYS.hyptosis;
const CP = DEEPWOOD_ATLAS_KEYS.cainosProps;
const W4 = WAVE4_ASSET_KEYS;
const NN = SCENIC_EXT.ninjaNature;
const NT = SCENIC_EXT.ninjaTemple;
const AD = SCENIC_ATLAS.aamatDeco;
const CA = HAVENFALL_ATLAS_KEYS.cainosPlants;

function addShadow(scene: Phaser.Scene, x: number, y: number, rx: number, ry: number, out: Phaser.GameObjects.GameObject[]): void {
  out.push(scene.add.ellipse(Math.round(x), Math.round(y), rx, ry, 0x060b14, 0.34).setDepth(DEPTH.floor + 1.1));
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
  bias = 0.25,
): Phaser.GameObjects.Image | null {
  if (!scene.textures.exists(key)) return null;
  if (frame && !scene.textures.get(key).has(frame)) return null;
  const img = scene.add
    .image(Math.round(x), Math.round(y), key, frame)
    .setOrigin(0.5, 1)
    .setScale(scale)
    .setDepth(computeYDepth(y, SCENIC_WORLD_H, bias));
  if (tint !== 0xffffff) img.setTint(tint);
  out.push(img);
  return img;
}

/** Builds a detailed pixel-art distant floating sky-islet with rocky underside, greenery & crystal/ruin. */
function spawnDistantSkyIslet(
  scene: Phaser.Scene,
  cx: number,
  cy: number,
  scale: number,
  hasWaterfall: boolean,
  hasRuins: boolean,
  idx: number,
  objects: Phaser.GameObjects.GameObject[],
  glows: Phaser.GameObjects.GameObject[],
): void {
  const key = `__sc_sky_islet_${hasRuins ? 'r' : 'c'}`;
  if (!scene.textures.exists(key)) {
    const c = document.createElement('canvas');
    c.width = 96;
    c.height = 84;
    const ctx = c.getContext('2d');
    if (ctx) {
      ctx.imageSmoothingEnabled = false;
      // Tapered craggy slate underside
      const rows = [
        [10, 22, 76, 10, '#68798e'], [18, 28, 60, 12, '#415063'],
        [28, 36, 42, 12, '#334155'], [38, 46, 22, 12, '#293444'],
        [44, 56, 10, 10, '#1e293b'], [46, 66, 6, 8, '#1e293b'],
      ] as const;
      for (const [rx, ry, rw, rh, col] of rows) {
        ctx.fillStyle = col;
        ctx.fillRect(rx, ry, rw, rh);
      }
      // Faceted stone strata highlights
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(14, 24, 24, 4);
      ctx.fillRect(46, 30, 20, 4);
      ctx.fillRect(30, 42, 12, 3);
      // Hanging pixel vines
      ctx.fillStyle = '#3d9960';
      ctx.fillRect(16, 24, 3, 22);
      ctx.fillRect(72, 24, 3, 28);
      ctx.fillRect(58, 32, 2, 18);
      // Lush emerald grass top cap
      ctx.fillStyle = '#3f8c58';
      ctx.fillRect(8, 16, 80, 10);
      ctx.fillStyle = '#53ae6a';
      ctx.fillRect(10, 12, 76, 8);
      ctx.fillStyle = '#73cc7c';
      ctx.fillRect(14, 10, 68, 5);
      // Miniature detached pebble
      ctx.fillStyle = '#415063';
      ctx.fillRect(24, 62, 8, 6);
      ctx.fillRect(66, 56, 10, 6);
      const tex = scene.textures.addCanvas(key, c);
      tex?.setFilter(Phaser.Textures.FilterMode.NEAREST);
    }
  }
  const container = scene.add.container(cx, cy).setDepth(DEPTH.floor - 1.2 + idx * 0.02);
  const rock = scene.add.image(0, 0, key).setScale(scale);
  container.add(rock);

  if (scene.textures.exists(NN)) {
    const tree = scene.add.image(-14 * scale, -18 * scale, NN, idx % 2 === 0 ? 'tree_pine_green' : 'tree_green_round').setOrigin(0.5, 1).setScale(scale * 1.15);
    container.add(tree);
  }
  if (hasRuins && scene.textures.exists(NT)) {
    container.add(scene.add.image(16 * scale, -16 * scale, NT, 'pillar_broken').setOrigin(0.5, 1).setScale(scale * 0.85).setTint(0xe2e8f0));
  } else if (scene.textures.exists(W4.aetherCrystal)) {
    container.add(scene.add.image(16 * scale, -16 * scale, W4.aetherCrystal).setOrigin(0.5, 1).setScale(scale * 0.56));
    addUnifiedGlow(scene, cx + 16 * scale, cy - 28 * scale, 64 * scale, 0x38bdf8, 0.24, 0.55, objects, glows);
  }
  if (hasWaterfall && scene.textures.exists(SCENIC_EXT.wfBlue)) {
    const wf = scene.add.sprite(4 * scale, -8 * scale, SCENIC_EXT.wfBlue).setOrigin(0.5, 0).setDisplaySize(16 * scale, 54 * scale).setAlpha(0.76);
    if (scene.anims.exists('sc_wf_blue')) wf.play('sc_wf_blue');
    container.add(wf);
  }

  scene.tweens.add({
    targets: container,
    y: cy + (idx % 2 === 0 ? 10 : -10),
    duration: 4200 + idx * 650,
    yoyo: true,
    repeat: -1,
    ease: 'Sine.InOut',
  });
  objects.push(container);
}

const AETHERFALL_THEME: ScenicTilemapTheme = {
  regionId: 'aetherfall',
  stealthixKey: SCENIC_ATLAS.stealthixSpring,
  useCainosGrass: true,
  grassTint: 0xdff7e8,
  waterTint: 0xbae6fd,
  cliffTint: 0xcbd5e1,
  stoneTint: 0xeaf2f8,
  bridgeTint: 0xe2e8f0,
  treeTintA: 0xd4f2dc,
  treeTintB: 0xbef2d8,
  bushTint: 0xcff5df,
  hasLilyPads: true,
  hasCattails: false,
  hasMushrooms: false,
  skyTopHex: '#1e40af',
  skyBotHex: '#e0f2fe',
  treePool: [
    { key: NN, frame: 'tree_green_round', scale: 1.85, tint: 0xd8f8e2 },
    { key: NN, frame: 'tree_pine_green', scale: 1.85, tint: 0xc8f0dc },
    { key: NN, frame: 'tall_green', scale: 1.48, tint: 0xdcf8e6 },
    { key: AD, frame: 'oak_lush', scale: 1.15, tint: 0xdaf7e4 },
    { key: CA, frame: 'oak_large_1', scale: 0.96, tint: 0xdaf7e4 },
  ],
};

/** 06. AETHERFALL (64x40) — Benchmark Floating Sky Citadel Archipelago with Layered Sky & Distant Islets */
export function renderAetherfall(scene: Phaser.Scene): ScenicRenderResult {
  const objects: Phaser.GameObjects.GameObject[] = [];
  const glows: Phaser.GameObjects.GameObject[] = [];
  const grid = buildScenicGrid('aetherfall');
  const portals = getScenicGridPortals('aetherfall');

  // Layered pixel-art sky (day, sunset, night) + parallax drifting clouds
  spawnAetherSkyLayers(scene, objects, glows);

  // Six distant decorative floating sky-islets framing the horizon & cloud abyss
  spawnDistantSkyIslet(scene, 250, 195, 1.32, true, true, 0, objects, glows);
  spawnDistantSkyIslet(scene, 1795, 185, 1.28, true, false, 1, objects, glows);
  spawnDistantSkyIslet(scene, 650, 128, 0.92, false, true, 2, objects, glows);
  spawnDistantSkyIslet(scene, 1400, 132, 0.96, false, false, 3, objects, glows);
  spawnDistantSkyIslet(scene, 265, 1045, 1.15, false, false, 4, objects, glows);
  spawnDistantSkyIslet(scene, 1785, 1040, 1.18, false, true, 5, objects, glows);

  // Main archipelago baked with craggy tapered rocky undersides & hanging vines
  renderScenicTilemap(scene, grid, AETHERFALL_THEME, objects);

  // Billowy foreground cloud banks wrapping the abyss beneath the archipelago
  if (scene.textures.exists(SCENIC_ART.cloud)) {
    for (let i = 0; i < 12; i += 1) {
      const cx = Math.floor((i / 12) * SCENIC_WORLD_W + scenicHash(i, 7, 41) * 140);
      const cy = 1125 + ((i * 29) % 105);
      const cloud = scene.add
        .image(cx, cy, SCENIC_ART.cloud)
        .setScale(1.55 + (i % 3) * 0.25)
        .setAlpha(0.94)
        .setDepth(DEPTH.vfx + 1.45);
      scene.tweens.add({ targets: cloud, x: cx + (i % 2 === 0 ? 75 : -75), duration: 11000 + i * 1400, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
      objects.push(cloud);
    }
  }

  // Twin arched stone skybridges linking satellite crystal sanctuaries
  for (const bx of [476, 1572]) {
    objects.push(scene.add.image(bx, 672, W4.w5Bridge1).setOrigin(0.5, 0.5).setScale(1.4).setTint(0xe8f0f8).setDepth(DEPTH.floor + 2.2));
  }

  // Twin animated 8-frame Heosphorus sky waterfalls cascading smoothly into mist clouds
  spawnAnimatedWaterfall(scene, 900, 846, 310, 52, false, objects, { tint: 0xbae6fd, addCloudMist: true });
  spawnAnimatedWaterfall(scene, 1148, 846, 310, 52, false, objects, { tint: 0xbae6fd, addCloudMist: true });
  addUnifiedGlow(scene, 900, 864, 120, 0x7dd3fc, 0.16, 0.38, objects, glows);
  addUnifiedGlow(scene, 1148, 864, 120, 0x7dd3fc, 0.16, 0.38, objects, glows);

  // Ornamental Temple Sanctuary Medallion on main royal plaza
  if (scene.textures.exists(NT) && scene.textures.get(NT).has('medallion_gold')) {
    objects.push(
      scene.add.image(1024, 642, NT, 'medallion_gold').setOrigin(0.5, 0.5).setScale(2.7).setTint(0xf2f7fc).setAlpha(0.78).setDepth(DEPTH.floor + 1.35),
    );
  }

  // Grand Sky Citadel Architecture (Keep, Monastery, Barracks, Watchtowers & Villas)
  addShadow(scene, 1024, 496, 265, 48, objects);
  placeReal(scene, 1024, 512, W4.blueCastle, undefined, 1.08, objects, 0xffffff, 0.3);
  placeReal(scene, 796, 520, W4.blueMonastery, undefined, 0.86, objects, 0xffffff, 0.25);
  placeReal(scene, 1252, 520, W4.blueBarracks, undefined, 0.88, objects, 0xffffff, 0.25);
  placeReal(scene, 892, 548, W4.blueTower, undefined, 0.66, objects, 0xffffff, 0.28);
  placeReal(scene, 1156, 548, W4.blueTower, undefined, 0.66, objects, 0xffffff, 0.28);
  placeReal(scene, 780, 756, W4.blueHouse1, undefined, 0.8, objects, 0xffffff, 0.26);
  placeReal(scene, 1268, 756, W4.blueHouse2, undefined, 0.8, objects, 0xffffff, 0.26);

  // Fluttering royal blue banners along the citadel ramparts & skybridge approaches
  spawnAnimatedBanners(
    scene,
    'blue',
    [[940, 560], [1108, 560], [608, 636], [1440, 636], [858, 756], [1190, 756]],
    2.1,
    objects,
  );

  // Courtyard Fountain, Magic Sigil & Street Lamps
  placeReal(scene, 1024, 656, H, 'fountain', 1.28, objects, 0xffffff, 0.22);
  if (scene.textures.exists('genshin_sigil_2') && scene.anims.exists('genshin_sigil_2')) {
    const sigil = scene.add.sprite(1024, 642, 'genshin_sigil_2').setDisplaySize(190, 190).setTint(0x38bdf8).setAlpha(0.68).setBlendMode(Phaser.BlendModes.ADD).setDepth(DEPTH.floor + 2.1);
    sigil.play('genshin_sigil_2');
    objects.push(sigil);
  }
  for (const [lx, ly] of [[936, 668], [1112, 668], [732, 720], [1316, 720]]) {
    placeReal(scene, lx, ly, H, 'street_lamp', 1.12, objects, 0xffffff, 0.22);
    addUnifiedGlow(scene, lx, ly - 64, 118, 0xfef08a, 0.16, 0.62, objects, glows);
  }

  // Satellite Island Crystal Sanctuaries with weathered temple pillars & crystal clusters
  for (const [cx, cy, sgn] of [[248, 592, -1], [1800, 592, 1]] as const) {
    addShadow(scene, cx, cy - 4, 48, 16, objects);
    placeReal(scene, cx, cy, W4.aetherCrystal, undefined, 1.44, objects, 0xffffff, 0.3);
    addUnifiedGlow(scene, cx, cy - 38, 190, 0x38bdf8, 0.26, 0.68, objects, glows);
    if (scene.textures.exists(NT)) {
      placeReal(scene, cx + sgn * 72, cy + 16, NT, 'pillar_tall', 1.48, objects, 0xe8f2fa, 0.22);
      placeReal(scene, cx - sgn * 52, cy + 28, NT, 'pillar_broken', 1.38, objects, 0xe8f2fa, 0.22);
    }
    if (scene.textures.exists(NN)) {
      placeReal(scene, cx + sgn * 42, cy + 18, NN, 'crystal_cyan', 1.85, objects, 0xffffff, 0.2);
      placeReal(scene, cx - sgn * 28, cy + 26, NN, 'crystal_violet', 1.6, objects, 0xffffff, 0.2);
    }
  }
  placeReal(scene, 956, 822, CP, 'rune_stone', 1.0, objects, 0xe0f2fe, 0.2);
  placeReal(scene, 1092, 822, CP, 'rune_stone', 1.0, objects, 0xe0f2fe, 0.2);

  scatterCozyFoliage(
    scene,
    grid,
    AETHERFALL_THEME,
    [
      [portals.west.x * 32 + 16, portals.west.y * 32 + 16, 120],
      [portals.east.x * 32 + 16, portals.east.y * 32 + 16, 120],
      [1024, 590, 325],
      [248, 592, 100],
      [1800, 592, 100],
      [900, 840, 60],
      [1148, 840, 60],
    ],
    505,
    objects,
    { treeChance: 0.34, minTreeDist: 1, sway: true },
  );

  spawnSwayingWildflowers(
    scene,
    [[640, 540], [1408, 540], [660, 770], [1388, 770], [180, 640], [1868, 640]],
    0xe0f2fe,
    1.65,
    objects,
  );
  spawnGlowingFireflies(scene, 14, 513, [0x7dd3fc, 0xfef08a, 0xe0f2fe], objects, glows);
  spawnDriftingSprites(scene, SCENIC_EXT.snowFlake, 10, 521, { scale: 1.35, tint: 0xe0f2fe, alpha: 0.55, vx: 130, vy: 110, duration: 9500, additive: true }, objects);

  addUnifiedGlow(scene, 1024, 410, 270, 0xfef08a, 0.14, 0.44, objects, glows);
  addMoodSunbeams(scene, [[520, 220], [1024, 190], [1520, 220]], 0xfef9c3, objects, glows, 0.15);
  spawnSoaringBirds(scene, 8, objects);
  return { objects, glowObjects: glows };
}
