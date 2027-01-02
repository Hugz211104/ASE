import Phaser from 'phaser';
import { DEEPWOOD_ATLAS_KEYS } from '../assets/EmeraldDeepwoodManifest';
import { SCENIC_ART, SCENIC_ATLAS } from '../assets/ScenicTilesetManifest';
import { WAVE4_ASSET_KEYS } from '../assets/Wave4SettlementManifest';
import { computeYDepth, DEPTH } from '../config/constants';
import {
  addScenicGlow,
  addSoftSunbeams,
  SCENIC_H,
  spawnSoaringBirds,
  type ScenicRenderResult,
} from './ScenicRegionsRendererA';
import { buildScenicGrid, getScenicGridPortals } from './ScenicTilemapLayout';
import {
  renderScenicTilemap,
  scatterCozyFoliage,
  type ScenicTilemapTheme,
} from './ScenicTilemapRenderer';

const GOLDENWIND_THEME: ScenicTilemapTheme = {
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
};

/** 04. GOLDENWIND PLAINS (64x40) — Windmill Hill, 3-House Harvest Farmstead, SW Overlook Shrine, Wheat Terraces & Brook */
export function renderGoldenwindPlains(scene: Phaser.Scene): ScenicRenderResult {
  const objects: Phaser.GameObjects.GameObject[] = [];
  const glows: Phaser.GameObjects.GameObject[] = [];
  const grid = buildScenicGrid('goldenwind_plains');
  const portals = getScenicGridPortals('goldenwind_plains');

  renderScenicTilemap(scene, grid, GOLDENWIND_THEME, objects);

  // TRUE vertical-native 2.5D stone bridge over the SE brook crossing (NO rotated horizontal asset!)
  const CS = DEEPWOOD_ATLAS_KEYS.cainosStruct;
  if (scene.textures.exists(CS) && scene.textures.get(CS).has('bridge_stone_v')) {
    objects.push(
      scene.add.image(1520, 960, CS, 'bridge_stone_v').setOrigin(0.5, 0.5).setScale(1.18).setTint(0xf5deb3).setDepth(DEPTH.floor + 2.2),
    );
  }
  // 2.5D side-facing staircase climbing the NW Windmill Hill + cascading cliff spring waterfall on NE ridge
  if (scene.textures.exists(CS) && scene.textures.get(CS).has('stairs_side_r')) {
    objects.push(scene.add.image(284, 456, CS, 'stairs_side_r').setOrigin(0.5, 1).setScale(0.95).setTint(0xf5e2c4).setDepth(DEPTH.floor + 1.5));
  }
  if (scene.textures.exists('w1_env_river') && scene.anims.exists('w1_env_river')) {
    const wf = scene.add.sprite(1284, 444, 'w1_env_river').setAngle(90).setScale(0.95, 1.1).setTint(0x7dd3fc).setAlpha(0.84).setDepth(DEPTH.floor + 1.6);
    wf.play('w1_env_river');
    objects.push(wf);
  }
  if (scene.textures.exists('vfx_water_splash') && scene.anims.exists('vfx_water_splash')) {
    const sp = scene.add.sprite(1284, 478, 'vfx_water_splash').setScale(0.8).setAlpha(0.7).setBlendMode(Phaser.BlendModes.ADD).setDepth(DEPTH.vfx + 1);
    sp.play({ key: 'vfx_water_splash', repeat: -1 });
    objects.push(sp);
  }

  // Organic pixel-art golden wheat clusters across western & central farm meadows
  if (scene.textures.exists(SCENIC_ART.wheatPatch)) {
    for (const [wx, wy, wt] of [
      [340, 520, 0xffffff], [470, 535, 0xfef9c3], [600, 520, 0xfef08a],
      [730, 880, 0xffffff], [860, 895, 0xfef9c3], [760, 1020, 0xfef08a],
      [900, 1030, 0xffffff], [1740, 520, 0xfef9c3],
    ] as const) {
      const patch = scene.add.image(wx, wy, SCENIC_ART.wheatPatch).setScale(1.24).setTint(wt).setDepth(DEPTH.floor + 1.2);
      scene.tweens.add({ targets: patch, x: wx + 2, duration: 2400, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
      objects.push(patch);
    }
  }

  // Landmark 1 (NW Hill): Wooden Windmill + Harvest Barrels
  if (scene.textures.exists(SCENIC_ART.windmill)) {
    objects.push(scene.add.image(496, 366, SCENIC_ART.windmill).setOrigin(0.5, 1).setScale(1.36).setDepth(computeYDepth(366, SCENIC_H, 0.25)));
  }

  // Landmark 2 (NE Terrace): Harvest Farmstead (3 Yellow Houses + Courtyard Well)
  if (scene.textures.exists(WAVE4_ASSET_KEYS.yellowHouse1)) {
    objects.push(scene.add.image(1390, 356, WAVE4_ASSET_KEYS.yellowHouse1).setOrigin(0.5, 1).setScale(0.9).setDepth(computeYDepth(356, SCENIC_H, 0.25)));
  }
  if (scene.textures.exists(WAVE4_ASSET_KEYS.yellowHouse2)) {
    objects.push(scene.add.image(1545, 362, WAVE4_ASSET_KEYS.yellowHouse2).setOrigin(0.5, 1).setScale(0.78).setDepth(computeYDepth(362, SCENIC_H, 0.25)));
  }
  if (scene.textures.exists(WAVE4_ASSET_KEYS.yellowHouse3)) {
    objects.push(scene.add.image(1680, 356, WAVE4_ASSET_KEYS.yellowHouse3).setOrigin(0.5, 1).setScale(0.78).setDepth(computeYDepth(356, SCENIC_H, 0.25)));
  }
  addScenicGlow(scene, 1470, 310, 210, 0xfbbf24, 0.22, 0.56, objects, glows);

  // Landmark 3 (SW Overlook Hill): Harvest Goddess Statue & Resting Bench
  const CP = DEEPWOOD_ATLAS_KEYS.cainosProps;
  if (scene.textures.exists(CP)) {
    for (const [rx, ry, fr] of [
      [384, 986, 'goddess_statue'], [316, 1020, 'stone_bench'], [452, 1020, 'stone_bench'],
      [384, 372, 'barrel_wood'], [604, 376, 'crate_small'], [1488, 376, 'ruined_well'],
    ] as const) {
      if (scene.textures.get(CP).has(fr)) {
        objects.push(scene.add.image(rx, ry, CP, fr).setOrigin(0.5, 1).setScale(1.15).setDepth(computeYDepth(ry, SCENIC_H, 0.18)));
      }
    }
  }

  scatterCozyFoliage(
    scene,
    grid,
    GOLDENWIND_THEME,
    [
      [portals.west.x * 32 + 16, portals.west.y * 32 + 16, 130],
      [portals.east.x * 32 + 16, portals.east.y * 32 + 16, 130],
      [496, 350, 180],
      [1530, 340, 260],
      [384, 990, 160],
      [470, 525, 220],
      [830, 955, 200],
      [1740, 520, 100],
    ],
    303,
    objects,
  );

  if (scene.textures.exists('w1_env_pollen') && scene.anims.exists('w1_env_pollen')) {
    for (const [px, py] of [[420, 420], [1024, 580], [1560, 420], [820, 960]]) {
      const pol = scene.add.sprite(px, py, 'w1_env_pollen').setScale(1.9).setAlpha(0.52).setBlendMode(Phaser.BlendModes.ADD).setDepth(DEPTH.vfx + 2);
      pol.play('w1_env_pollen');
      objects.push(pol);
    }
  }

  addSoftSunbeams(scene, [[420, 260], [1024, 320], [1600, 280]], 0xfde047, objects);
  spawnSoaringBirds(scene, 6, objects);
  return { objects, glowObjects: glows };
}
