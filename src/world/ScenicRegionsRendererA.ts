import Phaser from 'phaser';
import { DEEPWOOD_ATLAS_KEYS } from '../assets/EmeraldDeepwoodManifest';
import { SCENIC_ART, SCENIC_ATLAS } from '../assets/ScenicTilesetManifest';
import { HAVENFALL_ATLAS_KEYS } from '../assets/Wave2HavenfallManifest';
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
      .setDisplaySize(180, 420)
      .setTint(tint)
      .setAngle(24)
      .setAlpha(0.15)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(DEPTH.vfx + 2);
    scene.tweens.add({
      targets: ray,
      alpha: { from: 0.08, to: 0.2 },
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
    const by = 110 + (i * 113) % 340;
    const bx = -40 - i * 190;
    const bird = scene.add.graphics().setDepth(DEPTH.vfx + 4);
    bird.lineStyle(2, 0x1e293b, 0.72);
    bird.lineBetween(-7, -3, 0, 2);
    bird.lineBetween(0, 2, 7, -3);
    bird.setPosition(bx, by);
    scene.tweens.add({
      targets: bird,
      x: SCENIC_W + 80,
      y: by - 26,
      duration: 16000 + i * 2600,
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

/** 1. SAKURA VALLEY (64x40) — Pagoda Shrine Terrace, NW Goddess Temple, NE Tea Village, Koi River & Moon Bridge */
export function renderSakuraValley(scene: Phaser.Scene): ScenicRenderResult {
  const objects: Phaser.GameObjects.GameObject[] = [];
  const glows: Phaser.GameObjects.GameObject[] = [];
  const grid = buildScenicGrid('sakura_valley');
  const portals = getScenicGridPortals('sakura_valley');

  renderScenicTilemap(scene, grid, SAKURA_THEME, objects);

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

  // Landmark 1 (Center Terrace): Grand Pagoda Tea House + Vermilion Torii + Moon Bridge
  place(1024, 286, SCENIC_ART.pagoda, 1.32, 0.25);
  addScenicGlow(scene, 1024, 230, 220, 0xfbbf24, 0.24, 0.56, objects, glows);
  place(1024, 412, SCENIC_ART.torii, 1.12, 0.25);
  if (scene.textures.exists(SCENIC_ART.moonBridgeV)) {
    objects.push(
      scene.add.image(1024, 688, SCENIC_ART.moonBridgeV).setOrigin(0.5, 0.5).setScale(1.32).setDepth(DEPTH.floor + 2.2),
    );
  }

  // Landmark 2 (NW Terrace): Ancient Goddess Temple, Side 2.5D Staircases & Mossy Ruins
  const CP = DEEPWOOD_ATLAS_KEYS.cainosProps;
  const CS = DEEPWOOD_ATLAS_KEYS.cainosStruct;
  if (scene.textures.exists(CS)) {
    if (scene.textures.get(CS).has('arch_mossy')) {
      objects.push(scene.add.image(352, 344, CS, 'arch_mossy').setOrigin(0.5, 1).setScale(1.25).setDepth(computeYDepth(344, SCENIC_H, 0.22)));
    }
    if (scene.textures.get(CS).has('stairs_side_r')) {
      objects.push(scene.add.image(764, 392, CS, 'stairs_side_r').setOrigin(0.5, 1).setScale(0.95).setTint(0xf5e6dc).setDepth(DEPTH.floor + 1.5));
    }
    if (scene.textures.get(CS).has('stairs_side_l')) {
      objects.push(scene.add.image(1284, 392, CS, 'stairs_side_l').setOrigin(0.5, 1).setScale(0.95).setTint(0xf5e6dc).setDepth(DEPTH.floor + 1.5));
    }
  }
  // Cascading 2.5D cliff waterfall pouring off the eastern side of the Pagoda terrace
  if (scene.textures.exists('w1_env_river') && scene.anims.exists('w1_env_river')) {
    const wf = scene.add.sprite(1168, 384, 'w1_env_river').setAngle(90).setScale(1.0, 1.15).setTint(0x7dd3fc).setAlpha(0.85).setDepth(DEPTH.floor + 1.6);
    wf.play('w1_env_river');
    objects.push(wf);
  }
  if (scene.textures.exists('vfx_water_splash') && scene.anims.exists('vfx_water_splash')) {
    const sp = scene.add.sprite(1168, 422, 'vfx_water_splash').setScale(0.85).setAlpha(0.75).setBlendMode(Phaser.BlendModes.ADD).setDepth(DEPTH.vfx + 1);
    sp.play({ key: 'vfx_water_splash', repeat: -1 });
    objects.push(sp);
  }
  if (scene.textures.exists(CP)) {
    for (const [rx, ry, fr] of [
      [352, 236, 'goddess_statue'], [276, 256, 'pillar_intact'], [428, 256, 'pillar_ruined'],
      [352, 282, 'rune_altar'], [1664, 326, 'ruined_well'], [1600, 356, 'stone_bench'],
    ] as const) {
      if (scene.textures.get(CP).has(fr)) {
        objects.push(scene.add.image(rx, ry, CP, fr).setOrigin(0.5, 1).setScale(1.18).setDepth(computeYDepth(ry, SCENIC_H, 0.2)));
      }
    }
  }

  // Landmark 3 (NE Terrace): Riverside Tea Cottages (detailed timber cottages with windows & doors)
  place(1588, 304, HAVENFALL_ATLAS_KEYS.hhCottageRedDay, 0.92, 0.25);
  place(1760, 304, HAVENFALL_ATLAS_KEYS.hhInnDay, 0.85, 0.25);
  addScenicGlow(scene, 1588, 260, 150, 0xfbbf24, 0.2, 0.54, objects, glows);
  addScenicGlow(scene, 1760, 260, 150, 0xfbbf24, 0.2, 0.54, objects, glows);

  // Garden stone lanterns lining all 3 landmark stairways & river crossing
  for (const [lx, ly] of [
    [956, 378], [1092, 378], [956, 780], [1092, 780],
    [296, 392], [408, 392], [1592, 412], [1720, 412],
    [280, 900], [1768, 900],
  ]) {
    place(lx, ly, SCENIC_ART.lantern, 0.96, 0.18);
    addScenicGlow(scene, lx, ly - 24, 92, 0xfb923c, 0.24, 0.6, objects, glows);
  }

  scatterCozyFoliage(
    scene,
    grid,
    SAKURA_THEME,
    [
      [portals.west.x * 32 + 16, portals.west.y * 32 + 16, 130],
      [portals.east.x * 32 + 16, portals.east.y * 32 + 16, 130],
      [1024, 286, 180],
      [352, 260, 170],
      [1670, 296, 200],
      [1024, 688, 120],
    ],
    101,
    objects,
  );

  if (scene.textures.exists('w1_env_leaves') && scene.anims.exists('w1_env_leaves')) {
    for (const [px, py] of [[360, 340], [1024, 420], [1660, 360], [520, 920], [1520, 920]]) {
      const lv = scene.add.sprite(px, py, 'w1_env_leaves').setScale(1.7).setTint(0xf9a8d4).setAlpha(0.72).setDepth(DEPTH.vfx + 1);
      lv.play('w1_env_leaves');
      objects.push(lv);
    }
  }
  addSoftSunbeams(scene, [[420, 280], [1024, 340], [1620, 300]], 0xfde68a, objects);
  spawnSoaringBirds(scene, 6, objects);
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

/** 2. FROSTVEIL HIGHLANDS (64x40) — Snow Log Cabin Terrace, NE Ice Watchtower & Shrine, Frozen Mirror Lake */
export function renderFrostveilHighlands(scene: Phaser.Scene): ScenicRenderResult {
  const objects: Phaser.GameObjects.GameObject[] = [];
  const glows: Phaser.GameObjects.GameObject[] = [];
  const grid = buildScenicGrid('frostveil_highlands');
  const portals = getScenicGridPortals('frostveil_highlands');

  renderScenicTilemap(scene, grid, FROSTVEIL_THEME, objects);

  // Landmark 1 (NW Terrace): Cozy Snow Log Cabin + Hearth Bonfire
  if (scene.textures.exists(SCENIC_ART.snowCabin)) {
    objects.push(scene.add.image(496, 408, SCENIC_ART.snowCabin).setOrigin(0.5, 1).setScale(1.26).setDepth(computeYDepth(408, SCENIC_H, 0.25)));
  }
  addScenicGlow(scene, 496, 362, 240, 0xf59e0b, 0.26, 0.65, objects, glows);
  spawnChimneySmoke(scene, 544, 276, objects);
  if (scene.textures.exists(WAVE4_ASSET_KEYS.w5Bonfire1)) {
    objects.push(scene.add.image(616, 412, WAVE4_ASSET_KEYS.w5Bonfire1).setOrigin(0.5, 1).setScale(1.2).setDepth(computeYDepth(412, SCENIC_H, 0.2)));
    addScenicGlow(scene, 616, 392, 130, 0xf97316, 0.28, 0.62, objects, glows);
  }

  // Landmark 2 (NE Terrace): Frozen Citadel Watchtower & Ancient Stone Arch Shrine
  if (scene.textures.exists(WAVE4_ASSET_KEYS.blueTower)) {
    objects.push(scene.add.image(1568, 406, WAVE4_ASSET_KEYS.blueTower).setOrigin(0.5, 1).setScale(0.76).setTint(0xe0f2fe).setDepth(computeYDepth(406, SCENIC_H, 0.25)));
  }
  const CS = DEEPWOOD_ATLAS_KEYS.cainosStruct;
  if (scene.textures.exists(CS) && scene.textures.get(CS).has('arch_stone')) {
    objects.push(scene.add.image(1440, 414, CS, 'arch_stone').setOrigin(0.5, 1).setScale(1.2).setTint(0xdbeafe).setDepth(computeYDepth(414, SCENIC_H, 0.2)));
  }

  // Glowing Frost Crystal Spires flanking the alpine valley & lake shores
  if (scene.textures.exists(WAVE4_ASSET_KEYS.aetherCrystal)) {
    for (const [cx, cy, sc] of [[1024, 440, 1.3], [1660, 840, 1.2], [410, 860, 1.15]] as const) {
      objects.push(scene.add.image(cx, cy, WAVE4_ASSET_KEYS.aetherCrystal).setOrigin(0.5, 1).setScale(sc).setTint(0xbae6fd).setDepth(computeYDepth(cy, SCENIC_H, 0.2)));
      addScenicGlow(scene, cx, cy - 34, 145, 0x38bdf8, 0.22, 0.58, objects, glows);
    }
  }

  if (scene.textures.exists('w1_wx_aurora') && scene.anims.exists('w1_wx_aurora')) {
    for (const ax of [420, 1024, 1620]) {
      const au = scene.add.sprite(ax, 66, 'w1_wx_aurora').setDisplaySize(540, 120).setAlpha(0.56).setBlendMode(Phaser.BlendModes.ADD).setDepth(DEPTH.vfx + 1.5);
      au.play('w1_wx_aurora');
      objects.push(au);
    }
  }

  scatterCozyFoliage(
    scene,
    grid,
    FROSTVEIL_THEME,
    [
      [portals.west.x * 32 + 16, portals.west.y * 32 + 16, 130],
      [portals.east.x * 32 + 16, portals.east.y * 32 + 16, 130],
      [520, 390, 200],
      [1520, 390, 200],
      [1024, 440, 100],
    ],
    202,
    objects,
  );
  return { objects, glowObjects: glows };
}
