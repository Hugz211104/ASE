import Phaser from 'phaser';
import { DEEPWOOD_ATLAS_KEYS } from '../assets/EmeraldDeepwoodManifest';
import { SCENIC_ANIMS, SCENIC_ART, SCENIC_ATLAS, SCENIC_EXT } from '../assets/ScenicTilesetManifest';
import { HAVENFALL_ATLAS_KEYS } from '../assets/Wave2HavenfallManifest';
import { WAVE4_ASSET_KEYS } from '../assets/Wave4SettlementManifest';
import { computeYDepth, DEPTH } from '../config/constants';
import {
  addMoodSunbeams,
  addUnifiedGlow,
  spawnAnimatedBanners,
  spawnAnimatedWaterfall,
  spawnDriftingSprites,
  spawnSwayingWildflowers,
} from './ScenicAtmosphere';
import { SCENIC_H, spawnSoaringBirds, type ScenicRenderResult } from './ScenicRegionsRendererA';
import { buildScenicGrid, getScenicGridPortals } from './ScenicTilemapLayout';
import {
  renderScenicTilemap,
  scatterCozyFoliage,
  type ScenicTilemapTheme,
} from './ScenicTilemapRenderer';

const NN = SCENIC_EXT.ninjaNature;
const NE = SCENIC_EXT.ninjaElement;
const AD = SCENIC_ATLAS.aamatDeco;
const CA = HAVENFALL_ATLAS_KEYS.cainosPlants;

const GOLDENWIND_THEME: ScenicTilemapTheme = {
  regionId: 'goldenwind_plains',
  stealthixKey: SCENIC_ATLAS.stealthixSpring,
  useCainosGrass: true,
  grassTint: 0xffe8a3,
  waterTint: 0xdcf5ff,
  cliffTint: 0xe6d3b3,
  stoneTint: 0xf5e2c4,
  bridgeTint: 0xe0b67d,
  treeTintA: 0xffdf8c,
  treeTintB: 0xfbc96b,
  bushTint: 0xebd98a,
  hasLilyPads: true,
  hasCattails: true,
  hasMushrooms: true,
  treePool: [
    { key: NN, frame: 'tall_autumn', scale: 1.56 },
    { key: NN, frame: 'cluster_olive', scale: 1.48 },
    { key: NN, frame: 'tree_autumn_sm', scale: 1.88 },
    { key: AD, frame: 'oak_lush', scale: 1.24, tint: 0xffdf8c },
    { key: CA, frame: 'oak_large_1', scale: 1.06, tint: 0xfbc96b },
  ],
};

/** 04. GOLDENWIND PLAINS (64x40) — Animated Windmill Hill, Harvest Farmstead, Lush Wheat Terraces & Brook */
export function renderGoldenwindPlains(scene: Phaser.Scene): ScenicRenderResult {
  const objects: Phaser.GameObjects.GameObject[] = [];
  const glows: Phaser.GameObjects.GameObject[] = [];
  const grid = buildScenicGrid('goldenwind_plains');
  const portals = getScenicGridPortals('goldenwind_plains');

  renderScenicTilemap(scene, grid, GOLDENWIND_THEME, objects);

  // TRUE vertical-native 2.5D stone bridge over the SE brook crossing
  const CS = DEEPWOOD_ATLAS_KEYS.cainosStruct;
  if (scene.textures.exists(CS) && scene.textures.get(CS).has('bridge_stone_v')) {
    objects.push(scene.add.image(1520, 960, CS, 'bridge_stone_v').setOrigin(0.5, 0.5).setScale(1.22).setTint(0xf5deb3).setDepth(DEPTH.floor + 2.2));
  }
  if (scene.textures.exists(CS) && scene.textures.get(CS).has('stairs_side_r')) {
    objects.push(scene.add.image(284, 456, CS, 'stairs_side_r').setOrigin(0.5, 1).setScale(0.95).setTint(0xf5e2c4).setDepth(DEPTH.floor + 1.5));
  }
  // Animated 8-frame Heosphorus cliff spring waterfall pouring off NE ridge
  spawnAnimatedWaterfall(scene, 1284, 412, 76, 44, false, objects, { tint: 0xbae6fd });

  // Lush golden wheat field beds (Ninja Element tilled wheat mats + swaying wheat patches + sunflowers)
  if (scene.textures.exists(NE) && scene.textures.get(NE).has('wheat_field')) {
    for (const [fx, fy] of [
      [350, 520], [450, 520], [550, 520], [630, 520],
      [740, 895], [840, 895], [940, 895],
      [740, 995], [840, 995], [940, 995],
      [1720, 520], [1810, 520],
    ] as const) {
      objects.push(
        scene.add.image(fx, fy, NE, 'wheat_field').setOrigin(0.5, 0.5).setScale(2.05).setDepth(DEPTH.floor + 1.05),
      );
    }
  }
  if (scene.textures.exists(SCENIC_ART.wheatPatch)) {
    for (const [wx, wy, wt] of [
      [340, 515, 0xffffff], [470, 535, 0xfef9c3], [600, 515, 0xfef08a],
      [735, 885, 0xffffff], [865, 900, 0xfef9c3], [760, 1010, 0xfef08a],
      [905, 1020, 0xffffff], [1755, 518, 0xfef9c3],
    ] as const) {
      const patch = scene.add.image(wx, wy, SCENIC_ART.wheatPatch).setScale(1.18).setTint(wt).setDepth(DEPTH.floor + 1.25);
      scene.tweens.add({ targets: patch, x: wx + 3, duration: 2400, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
      objects.push(patch);
    }
  }
  if (scene.textures.exists(NN)) {
    for (const [sx, sy] of [[290, 540], [690, 530], [695, 855], [985, 860], [985, 1030], [1670, 545]]) {
      objects.push(scene.add.image(sx, sy, NN, 'sunflower').setOrigin(0.5, 1).setScale(1.85).setDepth(computeYDepth(sy, SCENIC_H, 0.16)));
    }
  }

  // Landmark 1 (NW Hill): Wooden Windmill + Animated Spinning Sails + Harvest Cart & Banners
  if (scene.textures.exists(SCENIC_ART.windmill)) {
    objects.push(scene.add.image(496, 366, SCENIC_ART.windmill).setOrigin(0.5, 1).setScale(1.38).setDepth(computeYDepth(366, SCENIC_H, 0.25)));
    if (scene.textures.exists(SCENIC_EXT.millPropeller) && scene.anims.exists(SCENIC_ANIMS.millSpin)) {
      const sails = scene.add.sprite(496, 274, SCENIC_EXT.millPropeller).setScale(1.56).setDepth(computeYDepth(366, SCENIC_H, 0.36));
      sails.play(SCENIC_ANIMS.millSpin);
      objects.push(sails);
    }
  }
  spawnAnimatedBanners(scene, 'yellow', [[368, 384], [624, 384], [1340, 382], [1728, 382]], 2.1, objects);

  // Landmark 2 (NE Terrace): Harvest Farmstead (3 Yellow Houses + Courtyard Well + Hay/Carts)
  if (scene.textures.exists(WAVE4_ASSET_KEYS.yellowHouse1)) {
    objects.push(scene.add.image(1390, 356, WAVE4_ASSET_KEYS.yellowHouse1).setOrigin(0.5, 1).setScale(0.92).setDepth(computeYDepth(356, SCENIC_H, 0.25)));
  }
  if (scene.textures.exists(WAVE4_ASSET_KEYS.yellowHouse2)) {
    objects.push(scene.add.image(1545, 362, WAVE4_ASSET_KEYS.yellowHouse2).setOrigin(0.5, 1).setScale(0.8).setDepth(computeYDepth(362, SCENIC_H, 0.25)));
  }
  if (scene.textures.exists(WAVE4_ASSET_KEYS.yellowHouse3)) {
    objects.push(scene.add.image(1680, 356, WAVE4_ASSET_KEYS.yellowHouse3).setOrigin(0.5, 1).setScale(0.8).setDepth(computeYDepth(356, SCENIC_H, 0.25)));
  }
  addUnifiedGlow(scene, 1470, 310, 230, 0xfbbf24, 0.22, 0.62, objects, glows);
  if (scene.textures.exists(NE)) {
    for (const [ex, ey, fr] of [
      [422, 376, 'hay_bale'], [576, 372, 'cart_sacks'], [1612, 374, 'hay_bale'],
      [1336, 378, 'crate_stack'], [1724, 372, 'cart_empty'],
    ] as const) {
      objects.push(scene.add.image(ex, ey, NE, fr).setOrigin(0.5, 1).setScale(1.42).setDepth(computeYDepth(ey, SCENIC_H, 0.2)));
    }
  }

  // Landmark 3 (SW Overlook Hill): Harvest Goddess Statue, Resting Benches & Warm Lanterns
  const CP = DEEPWOOD_ATLAS_KEYS.cainosProps;
  if (scene.textures.exists(CP)) {
    for (const [rx, ry, fr] of [
      [384, 986, 'goddess_statue'], [316, 1020, 'stone_bench'], [452, 1020, 'stone_bench'],
      [384, 372, 'barrel_wood'], [604, 376, 'crate_small'], [1488, 376, 'ruined_well'],
    ] as const) {
      if (scene.textures.get(CP).has(fr)) {
        objects.push(scene.add.image(rx, ry, CP, fr).setOrigin(0.5, 1).setScale(1.16).setDepth(computeYDepth(ry, SCENIC_H, 0.18)));
      }
    }
  }
  for (const [lx, ly] of [[304, 948], [464, 948], [438, 392], [1468, 392]]) {
    if (scene.textures.exists(SCENIC_ART.lantern)) {
      objects.push(scene.add.image(lx, ly, SCENIC_ART.lantern).setOrigin(0.5, 1).setScale(0.95).setDepth(computeYDepth(ly, SCENIC_H, 0.18)));
      addUnifiedGlow(scene, lx, ly - 24, 96, 0xfbbf24, 0.2, 0.62, objects, glows);
    }
  }

  scatterCozyFoliage(
    scene,
    grid,
    GOLDENWIND_THEME,
    [
      [portals.west.x * 32 + 16, portals.west.y * 32 + 16, 130],
      [portals.east.x * 32 + 16, portals.east.y * 32 + 16, 130],
      [496, 350, 185],
      [1530, 340, 265],
      [384, 990, 160],
      [490, 520, 235],
      [840, 945, 225],
      [1765, 520, 130],
      [1284, 460, 75],
    ],
    303,
    objects,
    { treeChance: 0.27, minTreeDist: 2, sway: true },
  );

  spawnSwayingWildflowers(
    scene,
    [[260, 620], [640, 740], [1080, 760], [1360, 740], [1660, 720], [580, 960]],
    0xfde047,
    1.7,
    objects,
  );
  spawnDriftingSprites(scene, SCENIC_EXT.leafGreen, 14, 311, { scale: 1.5, tint: 0xfde047, alpha: 0.72, vx: 180, vy: 110, duration: 8400 }, objects);
  if (scene.textures.exists('w1_env_pollen') && scene.anims.exists('w1_env_pollen')) {
    for (const [px, py] of [[420, 420], [1024, 580], [1560, 420], [820, 960]]) {
      const pol = scene.add.sprite(px, py, 'w1_env_pollen').setScale(1.9).setAlpha(0.54).setBlendMode(Phaser.BlendModes.ADD).setDepth(DEPTH.vfx + 2);
      pol.play('w1_env_pollen');
      objects.push(pol);
    }
  }

  addMoodSunbeams(scene, [[420, 260], [1024, 320], [1600, 280]], 0xfde047, objects, glows, 0.16);
  spawnSoaringBirds(scene, 6, objects);
  return { objects, glowObjects: glows };
}
