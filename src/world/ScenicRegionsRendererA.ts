import Phaser from 'phaser';
import { DEEPWOOD_ATLAS_KEYS } from '../assets/EmeraldDeepwoodManifest';
import { SCENIC_ART, SCENIC_ATLAS } from '../assets/ScenicTilesetManifest';
import { WAVE4_ASSET_KEYS } from '../assets/Wave4SettlementManifest';
import { computeYDepth, DEPTH } from '../config/constants';
import { LAMP_GLOW_KEY, ensureLampGlowTexture } from './HavenfallRenderer';
import { buildScenicGrid, getScenicGridPortals } from './ScenicTilemapLayout';
import {
  renderScenicTilemap,
  scatterCozyFoliage,
  SCENIC_WORLD_H,
  SCENIC_WORLD_W,
  type ScenicTilemapTheme,
} from './ScenicTilemapRenderer';
import { ensureSoftSunbeamTexture, SOFT_SUNBEAM_KEY } from './SoftLightTextures';

export const SCENIC_W = SCENIC_WORLD_W;
export const SCENIC_H = SCENIC_WORLD_H;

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
      .setAlpha(0.16)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(DEPTH.vfx + 2);
    scene.tweens.add({
      targets: ray,
      alpha: { from: 0.09, to: 0.21 },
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
  if (!scene.textures.exists(SCENIC_ART.cloud)) return;
  for (let i = 0; i < 4; i += 1) {
    const puff = scene.add
      .image(x, y, SCENIC_ART.cloud)
      .setScale(0.14)
      .setAlpha(0.55)
      .setDepth(DEPTH.vfx + 2);
    scene.tweens.add({
      targets: puff,
      x: x + 28 + i * 5,
      y: y - 74,
      scale: 0.34,
      alpha: 0,
      duration: 3200,
      delay: i * 800,
      repeat: -1,
      ease: 'Sine.Out',
    });
    objects.push(puff);
  }
}

const SAKURA_THEME: ScenicTilemapTheme = {
  stealthixKey: SCENIC_ATLAS.stealthixSpring,
  useCainosGrass: true,
  grassTint: 0xffeef6,
  waterTint: 0xe0f7ff,
  cliffTint: 0xd8d2dc,
  stoneTint: 0xf5e6dc,
  bridgeTint: 0xf5d0ba,
  treeTintA: 0xffffff,
  treeTintB: 0xffe4f0,
  bushTint: 0xe2f5d8,
  hasLilyPads: true,
  hasCattails: true,
  hasMushrooms: true,
  customTreeKeys: [SCENIC_ART.sakuraTree],
};

/** 1. SAKURA VALLEY — Real pixel-art spring valley, 2.5D shrine cliff, koi river, petals & lanterns */
export function renderSakuraValley(scene: Phaser.Scene): ScenicRenderResult {
  const objects: Phaser.GameObjects.GameObject[] = [];
  const glows: Phaser.GameObjects.GameObject[] = [];
  const grid = buildScenicGrid('sakura_valley');
  const portals = getScenicGridPortals('sakura_valley');

  renderScenicTilemap(scene, grid, SAKURA_THEME, objects);

  // Real pixel-art landmarks on the raised 2.5D north shrine plateau
  const place = (x: number, y: number, key: string, scale = 1, bias = 0.2): void => {
    if (!scene.textures.exists(key)) return;
    objects.push(
      scene.add
        .image(Math.round(x), Math.round(y), key)
        .setOrigin(0.5, 1)
        .setScale(scale)
        .setDepth(computeYDepth(y, SCENIC_H, bias)),
    );
  };
  place(640, 214, SCENIC_ART.pagoda, 1.15, 0.25);
  addScenicGlow(scene, 640, 168, 190, 0xfbbf24, 0.24, 0.56, objects, glows);
  place(640, 316, SCENIC_ART.torii, 1.05, 0.25);
  // Real pixel-art vertical arched vermilion Moon Bridge spanning the central koi river crossing
  if (scene.textures.exists(SCENIC_ART.moonBridgeV)) {
    objects.push(
      scene.add.image(640, 424, SCENIC_ART.moonBridgeV).setOrigin(0.5, 0.5).setScale(1.22).setDepth(DEPTH.floor + 2.2),
    );
  }

  // Overgrown shrine ruins & statue tucked in west clearing (environmental storytelling!)
  const CP = DEEPWOOD_ATLAS_KEYS.cainosProps;
  if (scene.textures.exists(CP)) {
    for (const [rx, ry, fr] of [
      [304, 240, 'goddess_statue'],
      [256, 260, 'pillar_ruined'],
      [992, 232, 'ruined_well'],
      [1040, 250, 'stone_bench'],
    ] as const) {
      if (scene.textures.get(CP).has(fr)) {
        objects.push(
          scene.add
            .image(rx, ry, CP, fr)
            .setOrigin(0.5, 1)
            .setScale(1.15)
            .setDepth(computeYDepth(ry, SCENIC_H, 0.2)),
        );
      }
    }
  }

  // Real pixel-art Japanese stone garden lanterns flanking stairs, bridge approaches, and portals
  for (const [lx, ly] of [
    [572, 290], [708, 290], [572, 540], [708, 540],
    [224, 550], [1056, 550],
  ]) {
    place(lx, ly, SCENIC_ART.lantern, 0.95, 0.18);
    addScenicGlow(scene, lx, ly - 24, 88, 0xfb923c, 0.24, 0.6, objects, glows);
  }

  // Dense organic blossom foliage strictly clear of portals, shrine, and bridges
  scatterCozyFoliage(
    scene,
    grid,
    SAKURA_THEME,
    [
      [portals.west.x * 32 + 16, portals.west.y * 32 + 16, 110],
      [portals.east.x * 32 + 16, portals.east.y * 32 + 16, 110],
      [640, 210, 150],
      [304, 240, 90],
      [992, 232, 90],
    ],
    101,
    objects,
  );

  // Real animated drifting sakura petals (Wave1 leaves sheet tinted soft sakura pink — zero rectangles!)
  if (scene.textures.exists('w1_env_leaves') && scene.anims.exists('w1_env_leaves')) {
    for (const [px, py] of [[240, 260], [640, 320], [1020, 280], [340, 580], [920, 580]]) {
      const lv = scene.add
        .sprite(px, py, 'w1_env_leaves')
        .setScale(1.6)
        .setTint(0xf9a8d4)
        .setAlpha(0.75)
        .setDepth(DEPTH.vfx + 1);
      lv.play('w1_env_leaves');
      objects.push(lv);
    }
  }
  addSoftSunbeams(scene, [[320, 220], [640, 260], [960, 280]], 0xfde68a, objects);
  spawnSoaringBirds(scene, 4, objects);
  return { objects, glowObjects: glows };
}

const FROSTVEIL_THEME: ScenicTilemapTheme = {
  stealthixKey: SCENIC_ATLAS.stealthixSnow,
  useCainosGrass: false,
  grassTint: 0xf4f9ff,
  waterTint: 0xd0ecff,
  cliffTint: 0xb8d4eb,
  stoneTint: 0xdbeafe,
  bridgeTint: 0xcbd5e1,
  treeTintA: 0xffffff,
  treeTintB: 0xe0f2fe,
  bushTint: 0xdbeafe,
  hasLilyPads: false,
  hasCattails: false,
  hasMushrooms: false,
  customTreeKeys: [SCENIC_ART.snowPine],
  skipMossLogs: true,
};

/** 2. FROSTVEIL HIGHLANDS — Full Stealthix Snow tilemap, real pixel-art snow cabin & pines, frozen lake & Aurora */
export function renderFrostveilHighlands(scene: Phaser.Scene): ScenicRenderResult {
  const objects: Phaser.GameObjects.GameObject[] = [];
  const glows: Phaser.GameObjects.GameObject[] = [];
  const grid = buildScenicGrid('frostveil_highlands');
  const portals = getScenicGridPortals('frostveil_highlands');

  renderScenicTilemap(scene, grid, FROSTVEIL_THEME, objects);

  // Real pixel-art snow-covered log cabin perched on the raised NW 2.5D snow cliff terrace
  if (scene.textures.exists(SCENIC_ART.snowCabin)) {
    objects.push(
      scene.add
        .image(408, 268, SCENIC_ART.snowCabin)
        .setOrigin(0.5, 1)
        .setScale(1.18)
        .setDepth(computeYDepth(268, SCENIC_H, 0.25)),
    );
  }
  addScenicGlow(scene, 408, 226, 230, 0xf59e0b, 0.26, 0.65, objects, glows);
  spawnChimneySmoke(scene, 452, 148, objects);

  // Cozy crackling bonfire beside the cabin porch
  if (scene.textures.exists(WAVE4_ASSET_KEYS.w5Bonfire1)) {
    objects.push(
      scene.add
        .image(505, 256, WAVE4_ASSET_KEYS.w5Bonfire1)
        .setOrigin(0.5, 1)
        .setScale(1.15)
        .setDepth(computeYDepth(256, SCENIC_H, 0.2)),
    );
    addScenicGlow(scene, 505, 238, 120, 0xf97316, 0.28, 0.62, objects, glows);
  }

  // Real glowing frost crystal spires flanking the northern snowy meadow & eastern bank
  if (scene.textures.exists(WAVE4_ASSET_KEYS.aetherCrystal)) {
    for (const [cx, cy, sc] of [[864, 286, 1.2], [1048, 512, 1.08]] as const) {
      objects.push(
        scene.add
          .image(cx, cy, WAVE4_ASSET_KEYS.aetherCrystal)
          .setOrigin(0.5, 1)
          .setScale(sc)
          .setTint(0xbae6fd)
          .setDepth(computeYDepth(cy, SCENIC_H, 0.2)),
      );
      addScenicGlow(scene, cx, cy - 32, 130, 0x38bdf8, 0.22, 0.56, objects, glows);
    }
  }

  // Real animated Aurora Borealis banner along the top ridge (from Wave1 sheets!)
  if (scene.textures.exists('w1_wx_aurora') && scene.anims.exists('w1_wx_aurora')) {
    for (const ax of [320, 640, 960]) {
      const au = scene.add
        .sprite(ax, 54, 'w1_wx_aurora')
        .setDisplaySize(420, 108)
        .setAlpha(0.58)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setDepth(DEPTH.vfx + 1.5);
      au.play('w1_wx_aurora');
      objects.push(au);
    }
  }

  scatterCozyFoliage(
    scene,
    grid,
    FROSTVEIL_THEME,
    [
      [portals.west.x * 32 + 16, portals.west.y * 32 + 16, 110],
      [portals.east.x * 32 + 16, portals.east.y * 32 + 16, 110],
      [408, 250, 150],
      [864, 286, 75],
    ],
    202,
    objects,
  );

  // Real animated snowfall overlay tiles
  if (scene.textures.exists('w1_wx_snow') && scene.anims.exists('w1_wx_snow')) {
    for (let sx = 160; sx < SCENIC_W; sx += 320) {
      for (let sy = 160; sy < SCENIC_H; sy += 260) {
        const sn = scene.add
          .sprite(sx, sy, 'w1_wx_snow')
          .setDisplaySize(320, 260)
          .setAlpha(0.52)
          .setDepth(DEPTH.vfx + 3);
        sn.play({ key: 'w1_wx_snow', startFrame: (sx + sy) % 12 });
        objects.push(sn);
      }
    }
  }
  return { objects, glowObjects: glows };
}
