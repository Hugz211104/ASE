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
  stealthixKey: SCENIC_ATLAS.stealthixAutumn,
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

/** 04. GOLDENWIND PLAINS — Real pixel-art Stealthix Autumn + Cainos tilemap, real windmill & farmhouses */
export function renderGoldenwindPlains(scene: Phaser.Scene): ScenicRenderResult {
  const objects: Phaser.GameObjects.GameObject[] = [];
  const glows: Phaser.GameObjects.GameObject[] = [];
  const grid = buildScenicGrid('goldenwind_plains');
  const portals = getScenicGridPortals('goldenwind_plains');

  renderScenicTilemap(scene, grid, GOLDENWIND_THEME, objects);

  // Real arched wooden bridge over the SE brook crossing (x=29..30, y=19..20)
  if (scene.textures.exists(WAVE4_ASSET_KEYS.w5Bridge1)) {
    objects.push(
      scene.add.image(944, 624, WAVE4_ASSET_KEYS.w5Bridge1).setOrigin(0.5, 0.5).setAngle(90).setScale(1.05).setDepth(DEPTH.floor + 2.2),
    );
  }

  // Organic pixel-art golden wheat clusters tucked neatly on open meadows (zero rigid squares!)
  if (scene.textures.exists(SCENIC_ART.wheatPatch)) {
    for (const [wx, wy, wt] of [
      [220, 355, 0xffffff], [335, 370, 0xfef9c3],
      [220, 610, 0xfef08a], [345, 625, 0xffffff],
      [480, 615, 0xfef9c3], [1075, 360, 0xffffff],
    ] as const) {
      const patch = scene.add
        .image(wx, wy, SCENIC_ART.wheatPatch)
        .setScale(1.18)
        .setTint(wt)
        .setDepth(DEPTH.floor + 1.2);
      scene.tweens.add({
        targets: patch,
        x: wx + 2,
        duration: 2400,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.InOut',
      });
      objects.push(patch);
    }
  }

  const CP = DEEPWOOD_ATLAS_KEYS.cainosProps;
  if (scene.textures.exists(CP)) {
    for (const [hx, hy, fr] of [
      [315, 232, 'barrel_wood'],
      [530, 236, 'crate_small'],
      [1025, 236, 'barrel_wood'],
    ] as const) {
      if (scene.textures.get(CP).has(fr)) {
        objects.push(
          scene.add.image(hx, hy, CP, fr).setOrigin(0.5, 1).setScale(1.1).setDepth(computeYDepth(hy, SCENIC_H, 0.15)),
        );
      }
    }
  }

  // Rustic yellow-roof farmhouses on the NE 2.5D terrace
  if (scene.textures.exists(WAVE4_ASSET_KEYS.yellowHouse1)) {
    objects.push(
      scene.add
        .image(875, 235, WAVE4_ASSET_KEYS.yellowHouse1)
        .setOrigin(0.5, 1)
        .setScale(0.85)
        .setDepth(computeYDepth(235, SCENIC_H, 0.25)),
    );
  }
  addScenicGlow(scene, 875, 195, 170, 0xfbbf24, 0.22, 0.56, objects, glows);
  if (scene.textures.exists(WAVE4_ASSET_KEYS.yellowHouse2)) {
    objects.push(
      scene.add
        .image(998, 240, WAVE4_ASSET_KEYS.yellowHouse2)
        .setOrigin(0.5, 1)
        .setScale(0.72)
        .setDepth(computeYDepth(240, SCENIC_H, 0.25)),
    );
  }

  // Real pixel-art rustic Wooden Windmill perched on the NW 2.5D terrace
  if (scene.textures.exists(SCENIC_ART.windmill)) {
    objects.push(
      scene.add
        .image(424, 242, SCENIC_ART.windmill)
        .setOrigin(0.5, 1)
        .setScale(1.22)
        .setDepth(computeYDepth(242, SCENIC_H, 0.25)),
    );
  }

  // Dense cozy golden-autumn trees, bushes, logs & mushrooms strictly clear of roads, fields & portals
  scatterCozyFoliage(
    scene,
    grid,
    GOLDENWIND_THEME,
    [
      [portals.west.x * 32 + 16, portals.west.y * 32 + 16, 110],
      [portals.east.x * 32 + 16, portals.east.y * 32 + 16, 110],
      [424, 220, 140],
      [910, 220, 160],
      [275, 365, 120],
      [280, 615, 130],
      [480, 615, 95],
      [1075, 360, 85],
    ],
    303,
    objects,
  );

  // Warm floating golden pollen motes (real Wave1 ambient sheet!)
  if (scene.textures.exists('w1_env_pollen') && scene.anims.exists('w1_env_pollen')) {
    for (const [px, py] of [[280, 320], [640, 420], [980, 340], [520, 620]]) {
      const pol = scene.add
        .sprite(px, py, 'w1_env_pollen')
        .setScale(1.8)
        .setAlpha(0.55)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setDepth(DEPTH.vfx + 2);
      pol.play('w1_env_pollen');
      objects.push(pol);
    }
  }

  addSoftSunbeams(scene, [[300, 180], [640, 220], [980, 210]], 0xfde047, objects);
  spawnSoaringBirds(scene, 5, objects);
  return { objects, glowObjects: glows };
}
