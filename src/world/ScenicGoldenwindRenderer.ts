import Phaser from 'phaser';
import { SCENIC_ATLAS } from '../assets/ScenicTilesetManifest';
import { WAVE4_ASSET_KEYS } from '../assets/Wave4SettlementManifest';
import { computeYDepth, DEPTH } from '../config/constants';
import { ensureScenicTexturesB, SCENIC_TEX_B } from './ScenicLandmarkTexturesB';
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

/** 04. GOLDENWIND PLAINS — Real Stealthix Autumn + Cainos tilemap, 2.5D windmill & farm terraces, sunlit brook */
export function renderGoldenwindPlains(scene: Phaser.Scene): ScenicRenderResult {
  ensureScenicTexturesB(scene);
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

  // Swaying terraced golden wheat fields tucked neatly on open meadows (strictly clear of roads, portals & pond!)
  for (const [wx, wy, wt] of [
    [220, 355, 0xfffbeb], [335, 370, 0xfef08a],
    [220, 610, 0xfde68a], [345, 625, 0xfffbeb],
    [480, 615, 0xfef08a], [1075, 360, 0xfffbeb],
  ] as const) {
    const patch = scene.add
      .image(wx, wy, SCENIC_TEX_B.wheatPatch)
      .setScale(1.12)
      .setTint(wt)
      .setDepth(DEPTH.floor + 1.2);
    scene.tweens.add({
      targets: patch,
      x: wx + 3,
      duration: 2400,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.InOut',
    });
    objects.push(patch);
  }

  for (const [hx, hy] of [[315, 232], [530, 236], [1025, 236]]) {
    objects.push(
      scene.add
        .image(hx, hy, SCENIC_TEX_B.hayBale)
        .setOrigin(0.5, 1)
        .setScale(1.18)
        .setDepth(computeYDepth(hy, SCENIC_H, 0.15)),
    );
  }

  // Rustic yellow-roof farmhouses on the NE 2.5D terrace
  const hasH1 = scene.textures.exists(WAVE4_ASSET_KEYS.yellowHouse1);
  objects.push(
    scene.add
      .image(875, 235, hasH1 ? WAVE4_ASSET_KEYS.yellowHouse1 : SCENIC_TEX_B.farmHouse)
      .setOrigin(0.5, 1)
      .setScale(hasH1 ? 0.85 : 1.25)
      .setDepth(computeYDepth(235, SCENIC_H, 0.25)),
  );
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

  // Monumental Wooden Windmill perched on the NW 2.5D terrace with turning cloth sails
  const mill = scene.add
    .image(424, 236, SCENIC_TEX_B.windmillBody)
    .setOrigin(0.5, 1)
    .setScale(1.42)
    .setDepth(computeYDepth(236, SCENIC_H, 0.25));
  const sails = scene.add
    .image(424, 158, SCENIC_TEX_B.windmillSails)
    .setScale(1.34)
    .setDepth(computeYDepth(236, SCENIC_H, 0.45));
  scene.tweens.add({ targets: sails, angle: 360, duration: 9000, repeat: -1, ease: 'Linear' });
  objects.push(mill, sails);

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
