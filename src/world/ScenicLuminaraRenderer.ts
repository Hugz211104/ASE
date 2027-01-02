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
  spawnAnimatedWaterfall,
  spawnDriftingSprites,
  spawnGlowingFireflies,
  spawnSwayingWildflowers,
} from './ScenicAtmosphere';
import type { ScenicRenderResult } from './ScenicRegionsRendererA';
import { buildScenicGrid, getScenicGridPortals } from './ScenicTilemapLayout';
import {
  renderScenicTilemap,
  scatterCozyFoliage,
  type ScenicTilemapTheme,
} from './ScenicTilemapRenderer';

const CP = DEEPWOOD_ATLAS_KEYS.cainosProps;
const CS = DEEPWOOD_ATLAS_KEYS.cainosStruct;
const W4 = WAVE4_ASSET_KEYS;
const NN = SCENIC_EXT.ninjaNature;
const NT = SCENIC_EXT.ninjaTemple;
const AD = SCENIC_ATLAS.aamatDeco;
const CA = HAVENFALL_ATLAS_KEYS.cainosPlants;

function placeProp(
  scene: Phaser.Scene,
  x: number,
  y: number,
  key: string,
  frame: string | undefined,
  scale: number,
  out: Phaser.GameObjects.GameObject[],
  tint = 0xffffff,
  bias = 0.24,
  originY = 1,
): Phaser.GameObjects.Image | null {
  if (!scene.textures.exists(key)) return null;
  if (frame && !scene.textures.get(key).has(frame)) return null;
  const img = scene.add
    .image(Math.round(x), Math.round(y), key, frame)
    .setOrigin(0.5, originY)
    .setScale(scale)
    .setDepth(computeYDepth(y, SCENIC_WORLD_H, bias));
  if (tint !== 0xffffff) img.setTint(tint);
  out.push(img);
  return img;
}

function addShadow(scene: Phaser.Scene, x: number, y: number, rx: number, ry: number, out: Phaser.GameObjects.GameObject[]): void {
  out.push(scene.add.ellipse(Math.round(x), Math.round(y), rx, ry, 0x050b12, 0.42).setDepth(DEPTH.floor + 1.1));
}

const LUMINARA_THEME: ScenicTilemapTheme = {
  regionId: 'luminara_grove',
  stealthixKey: SCENIC_ATLAS.stealthixSpring,
  useCainosGrass: true,
  grassTint: 0x56c7b4,
  waterTint: 0x5eead4,
  cliffTint: 0x4ca398,
  stoneTint: 0x7cbdb7,
  bridgeTint: 0x8fd6cc,
  treeTintA: 0x62d6c4,
  treeTintB: 0x75b5de,
  bushTint: 0x5fd6be,
  hasLilyPads: true,
  hasCattails: true,
  hasMushrooms: true,
  isBiolum: true,
  treePool: [
    { key: NN, frame: 'cluster_pine', scale: 1.52, tint: 0x5cc4b8 },
    { key: NN, frame: 'tree_ancient', scale: 2.15, tint: 0x67d8c2 },
    { key: NN, frame: 'tall_green', scale: 1.62, tint: 0x60bfa8 },
    { key: AD, frame: 'oak_lush', scale: 1.32, tint: 0x60c9be },
    { key: AD, frame: 'pine_lush', scale: 1.36, tint: 0x5ba3c9 },
    { key: CA, frame: 'oak_large_1', scale: 1.14, tint: 0x68cbb9 },
    { key: CA, frame: 'oak_large_2', scale: 1.12, tint: 0x6db6d9 },
  ],
};

/** 05. LUMINARA GROVE (64x40) — Benchmark Enchanted Bioluminescent Forest & World-Tree Sanctuary */
export function renderLuminaraGrove(scene: Phaser.Scene): ScenicRenderResult {
  const objects: Phaser.GameObjects.GameObject[] = [];
  const glows: Phaser.GameObjects.GameObject[] = [];
  const grid = buildScenicGrid('luminara_grove');
  const portals = getScenicGridPortals('luminara_grove');

  renderScenicTilemap(scene, grid, LUMINARA_THEME, objects);

  // Two arched mossy East/West stone bridges + vertical-native South stone bridge
  for (const [bx, by] of [[656, 688], [1392, 688]]) {
    objects.push(scene.add.image(bx, by, W4.w5Bridge1).setOrigin(0.5, 0.5).setScale(1.42).setTint(0xb5f5e8).setDepth(DEPTH.floor + 2.2));
    addUnifiedGlow(scene, bx, by, 140, 0x2dd4bf, 0.08, 0.28, objects, glows);
  }
  if (scene.textures.exists(CS) && scene.textures.get(CS).has('bridge_stone_v')) {
    objects.push(scene.add.image(1024, 912, CS, 'bridge_stone_v').setOrigin(0.5, 0.5).setScale(1.26).setTint(0x99f6e4).setDepth(DEPTH.floor + 2.2));
    addUnifiedGlow(scene, 1024, 912, 130, 0x2dd4bf, 0.08, 0.26, objects, glows);
  }

  // Twin animated glowing 8-frame Heosphorus cliff waterfalls plunging into turquoise pools
  spawnAnimatedWaterfall(scene, 480, 316, 86, 46, true, objects);
  spawnAnimatedWaterfall(scene, 1568, 316, 86, 46, true, objects);
  addUnifiedGlow(scene, 480, 388, 135, 0x2dd4bf, 0.22, 0.56, objects, glows);
  addUnifiedGlow(scene, 1568, 388, 135, 0x2dd4bf, 0.22, 0.56, objects, glows);

  // Central World-Tree Sanctuary Island: carved medallion + healing seal + colossal tree + rune altar
  if (scene.textures.exists(NT) && scene.textures.get(NT).has('medallion_silver')) {
    objects.push(
      scene.add.image(1024, 688, NT, 'medallion_silver').setOrigin(0.5, 0.5).setScale(2.75).setTint(0x7be8da).setAlpha(0.76).setDepth(DEPTH.floor + 1.45),
    );
  }
  if (scene.textures.exists('genshin_healing_seal') && scene.anims.exists('genshin_healing_seal')) {
    const seal = scene.add.sprite(1024, 688, 'genshin_healing_seal').setDisplaySize(230, 230).setTint(0x2dd4bf).setAlpha(0.78).setBlendMode(Phaser.BlendModes.ADD).setDepth(DEPTH.floor + 2.1);
    seal.play('genshin_healing_seal');
    objects.push(seal);
  }
  addShadow(scene, 1024, 704, 210, 48, objects);
  const worldTree = placeProp(scene, 1024, 706, W4.sacredWorldTree, undefined, 2.15, objects, 0xc8fff2, 0.36);
  if (worldTree) {
    scene.tweens.add({ targets: worldTree, scaleY: 2.18, duration: 3600, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
  }
  addUnifiedGlow(scene, 1024, 622, 380, 0x2dd4bf, 0.26, 0.68, objects, glows);
  addUnifiedGlow(scene, 1024, 646, 200, 0x99f6e4, 0.16, 0.44, objects, glows);
  placeProp(scene, 1024, 742, CP, 'rune_altar', 1.28, objects, 0xa7f3d0, -0.04);

  // Island sanctuary pillars & mossy arch framing the northern lake bank
  placeProp(scene, 1024, 344, CS, 'arch_mossy', 1.48, objects, 0x99f6e4, 0.25);
  addUnifiedGlow(scene, 1024, 310, 150, 0x5eead4, 0.16, 0.48, objects, glows);
  for (const [px, py, fr] of [
    [872, 640, 'pillar_intact'], [1176, 640, 'pillar_intact'],
    [710, 1020, 'rune_stone'], [1338, 1020, 'rune_stone'],
    [956, 756, 'lantern_stone'], [1092, 756, 'lantern_stone'],
  ] as const) {
    if (fr === 'lantern_stone') {
      placeProp(scene, px, py, SCENIC_ART.lantern, undefined, 1.0, objects, 0xb8fff0, 0.2);
      addUnifiedGlow(scene, px, py - 24, 105, 0x5eead4, 0.28, 0.72, objects, glows);
    } else {
      addShadow(scene, px, py - 4, 42, 14, objects);
      placeProp(scene, px, py, CP, fr, 1.28, objects, 0xb5ebe4, 0.22);
    }
  }

  // NW Ancient Ruin Terrace: temple medallion, statue, columns, glowing vine arch & forest trees
  if (scene.textures.exists(NT)) {
    objects.push(scene.add.image(352, 224, NT, 'medallion_silver').setOrigin(0.5, 0.5).setScale(2.15).setTint(0x7be8da).setAlpha(0.66).setDepth(DEPTH.floor + 1.3));
    objects.push(scene.add.image(1664, 224, NT, 'medallion_silver').setOrigin(0.5, 0.5).setScale(2.15).setTint(0xc4b5fd).setAlpha(0.62).setDepth(DEPTH.floor + 1.3));
    placeProp(scene, 240, 232, NT, 'pillar_tall', 1.85, objects, 0x9fd8d2, 0.22);
    placeProp(scene, 464, 232, NT, 'pillar_broken', 1.85, objects, 0x9fd8d2, 0.22);
    placeProp(scene, 1556, 232, NT, 'pillar_tall', 1.85, objects, 0xc4b5fd, 0.22);
    placeProp(scene, 1776, 232, NT, 'pillar_broken', 1.85, objects, 0xc4b5fd, 0.22);
    placeProp(scene, 352, 194, NT, 'tablet', 1.45, objects, 0xa8e0da, 0.2);
  }
  for (const [rx, ry, fr, glowTint] of [
    [352, 236, 'goddess_statue', 0x5eead4],
    [1664, 238, 'ruined_well', 0xc084fc],
  ] as const) {
    addShadow(scene, rx, ry - 4, 48, 16, objects);
    placeProp(scene, rx, ry, CP, fr, 1.34, objects, 0xcaf7f2, 0.25);
    addUnifiedGlow(scene, rx, ry - 26, 155, glowTint, 0.18, 0.56, objects, glows);
  }

  // Towering Aether Crystal Spires & clustered Ninja crystal formations
  const spires: ReadonlyArray<readonly [number, number, number, number]> = [
    [220, 480, 1.32, 0x5eead4], [1820, 480, 1.32, 0xc4b5fd],
    [760, 310, 1.24, 0x67e8f9], [1288, 310, 1.24, 0xa78bfa],
    [872, 760, 0.96, 0x5eead4], [1176, 760, 0.96, 0xc4b5fd],
  ];
  for (const [cx, cy, sc, tint] of spires) {
    addShadow(scene, cx, cy - 4, 38, 14, objects);
    placeProp(scene, cx, cy, W4.aetherCrystal, undefined, sc, objects, 0xffffff, 0.26);
    addUnifiedGlow(scene, cx, cy - 34, 170 * (sc / 1.2), tint, 0.26, 0.68, objects, glows);
  }
  for (const [kx, ky, fr, tint] of [
    [540, 224, 'crystal_cyan', 0x5eead4], [180, 280, 'crystal_cyan', 0x5eead4],
    [1490, 224, 'crystal_violet', 0xc084fc], [1840, 280, 'crystal_violet', 0xc084fc],
    [940, 628, 'crystal_jade', 0x34d399], [1108, 628, 'crystal_cyan', 0x5eead4],
    [610, 1020, 'crystal_violet', 0xc084fc], [1440, 1020, 'crystal_cyan', 0x5eead4],
    [280, 840, 'crystal_jade', 0x34d399], [1760, 840, 'crystal_violet', 0xc084fc],
  ] as const) {
    placeProp(scene, kx, ky, NN, fr, 2.0, objects, 0xffffff, 0.2);
    addUnifiedGlow(scene, kx, ky - 14, 96, tint, 0.22, 0.58, objects, glows);
  }

  // Abundant Bioluminescent Mushroom Groves (16 glowing giant & medium mushrooms across glades!)
  const shrooms: ReadonlyArray<readonly [number, number, number, number, number]> = [
    [320, 960, 1.38, 0xd8b4fe, 0xc084fc], [250, 990, 0.92, 0xffffff, 0x5eead4], [388, 992, 0.78, 0x99f6e4, 0x2dd4bf],
    [1728, 960, 1.4, 0xffffff, 0x5eead4], [1660, 994, 0.95, 0xd8b4fe, 0xc084fc], [1798, 990, 0.78, 0xa5f3fc, 0x38bdf8],
    [590, 290, 1.15, 0xffffff, 0x5eead4], [648, 316, 0.76, 0xd8b4fe, 0xc084fc],
    [1458, 290, 1.18, 0xd8b4fe, 0xc084fc], [1398, 316, 0.78, 0xffffff, 0x5eead4],
    [460, 1110, 1.24, 0xffffff, 0x2dd4bf], [1580, 1110, 1.24, 0xf0abfc, 0xc084fc],
    [186, 560, 1.04, 0x99f6e4, 0x2dd4bf], [1862, 560, 1.04, 0xd8b4fe, 0xc084fc],
    [824, 1080, 1.08, 0xa5f3fc, 0x38bdf8], [1224, 1080, 1.08, 0xd8b4fe, 0xc084fc],
  ];
  for (const [mx, my, sc, tint, glowCol] of shrooms) {
    addShadow(scene, mx, my - 4, 42 * sc, 12 * sc, objects);
    placeProp(scene, mx, my, SCENIC_ART.shroomGlow, undefined, sc, objects, tint, 0.28);
    addUnifiedGlow(scene, mx, my - 36 * sc, 120 * sc, glowCol, 0.24, 0.64, objects, glows);
  }

  // Dense multi-species enchanted forest canopy framing natural exploration paths
  scatterCozyFoliage(
    scene,
    grid,
    LUMINARA_THEME,
    [
      [portals.west.x * 32 + 16, portals.west.y * 32 + 16, 130],
      [portals.east.x * 32 + 16, portals.east.y * 32 + 16, 130],
      [1024, 688, 225],
      [352, 232, 185],
      [1664, 232, 185],
      [1024, 344, 115],
      [320, 960, 130],
      [1728, 960, 130],
      [480, 380, 90],
      [1568, 380, 90],
    ],
    404,
    objects,
    { treeChance: 0.34, minTreeDist: 1, sway: true },
  );

  // Swaying glowing wildflowers framing the sanctuary paths & shrines
  spawnSwayingWildflowers(
    scene,
    [
      [900, 740], [1148, 740], [840, 688], [1208, 688],
      [290, 290], [414, 290], [1600, 290], [1728, 290],
      [620, 980], [1428, 980], [960, 1080], [1088, 1080],
    ],
    0x7efce8,
    1.75,
    objects,
  );

  // Living magical atmosphere: animated firefly clusters, drifting spores, pulsing motes & dappled shafts
  if (scene.textures.exists('w1_env_fireflies') && scene.anims.exists('w1_env_fireflies')) {
    for (const [fx, fy] of [[380, 560], [1024, 520], [1640, 560], [520, 960], [1520, 960], [1024, 860]]) {
      const ff = scene.add.sprite(fx, fy, 'w1_env_fireflies').setScale(2.15).setAlpha(0.86).setBlendMode(Phaser.BlendModes.ADD).setDepth(DEPTH.vfx + 2);
      ff.play('w1_env_fireflies');
      objects.push(ff);
    }
  }
  spawnGlowingFireflies(scene, 24, 419, [0x5eead4, 0x99f6e4, 0xc4b5fd, 0xfef08a], objects, glows);
  spawnDriftingSprites(scene, SCENIC_EXT.leafGreen, 12, 421, { scale: 1.5, tint: 0x5eead4, alpha: 0.55, vx: 120, vy: 210, duration: 9000, additive: true }, objects);
  addMoodSunbeams(scene, [[480, 260], [1024, 300], [1560, 260]], 0x7efce8, objects, glows, 0.14);

  return { objects, glowObjects: glows };
}
