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
  spawnAnimatedBanners,
  spawnAnimatedWaterfall,
  spawnDriftingSprites,
  spawnGlowingFireflies,
  spawnSwayingWildflowers,
} from './ScenicAtmosphere';
import { buildScenicGrid, getScenicGridPortals } from './ScenicTilemapLayout';
import {
  renderScenicTilemap,
  scatterCozyFoliage,
  type ScenicTilemapTheme,
} from './ScenicTilemapRenderer';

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
  addUnifiedGlow(scene, x, y, size, tint, dayAlpha, nightAlpha, objects, glows);
}

export function addSoftSunbeams(
  scene: Phaser.Scene,
  spots: ReadonlyArray<readonly [number, number]>,
  tint: number,
  objects: Phaser.GameObjects.GameObject[],
  glows?: Phaser.GameObjects.GameObject[],
): void {
  const sink = glows ?? [];
  addMoodSunbeams(scene, spots, tint, objects, sink, 0.15);
}

export function spawnSoaringBirds(
  scene: Phaser.Scene,
  count: number,
  objects: Phaser.GameObjects.GameObject[],
): void {
  for (let i = 0; i < count; i += 1) {
    const by = 110 + ((i * 113) % 340);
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
    const puff = scene.add.image(x, y, SCENIC_ART.cloud).setScale(0.14).setAlpha(0.55).setDepth(DEPTH.vfx + 2);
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

const NN = SCENIC_EXT.ninjaNature;
const NE = SCENIC_EXT.ninjaElement;
const NT = SCENIC_EXT.ninjaTemple;

const SAKURA_THEME: ScenicTilemapTheme = {
  regionId: 'sakura_valley',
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
  treePool: [
    { key: SCENIC_ART.sakuraTree, scale: 1.26 },
    { key: SCENIC_ART.sakuraTree, scale: 1.08, tint: 0xffeef6 },
    { key: SCENIC_ART.sakuraTree, scale: 1.38, tint: 0xffdae8 },
    { key: NN, frame: 'bamboo_tall', scale: 1.65 },
  ],
};

/** 1. SAKURA VALLEY (64x40) — Pagoda Shrine, NW Goddess Temple, NE Tea Village, Koi River & Moon Bridge */
export function renderSakuraValley(scene: Phaser.Scene): ScenicRenderResult {
  const objects: Phaser.GameObjects.GameObject[] = [];
  const glows: Phaser.GameObjects.GameObject[] = [];
  const grid = buildScenicGrid('sakura_valley');
  const portals = getScenicGridPortals('sakura_valley');

  renderScenicTilemap(scene, grid, SAKURA_THEME, objects);

  const place = (x: number, y: number, key: string, scale = 1, bias = 0.2, frame?: string): Phaser.GameObjects.Image | null => {
    if (!scene.textures.exists(key)) return null;
    if (frame && !scene.textures.get(key).has(frame)) return null;
    const img = scene.add
      .image(Math.round(x), Math.round(y), key, frame)
      .setOrigin(0.5, 1)
      .setScale(scale)
      .setDepth(computeYDepth(y, SCENIC_H, bias));
    objects.push(img);
    return img;
  };

  // Landmark 1 (Center Terrace): Ornamental medallion, Grand Pagoda, Torii & fluttering banners
  if (scene.textures.exists(NT)) {
    objects.push(scene.add.image(1024, 240, NT, 'medallion_gold').setOrigin(0.5, 0.5).setScale(2.55).setTint(0xfbe8ee).setAlpha(0.72).setDepth(DEPTH.floor + 1.3));
  }
  place(1024, 286, SCENIC_ART.pagoda, 1.36, 0.25);
  addUnifiedGlow(scene, 1024, 224, 240, 0xfbbf24, 0.24, 0.62, objects, glows);
  place(1024, 412, SCENIC_ART.torii, 1.16, 0.25);
  spawnAnimatedBanners(scene, 'red', [[922, 342], [1126, 342], [932, 418], [1116, 418]], 2.1, objects);

  // Cleanly centered wide Moon Bridge spanning bx=30..32 (center x=1008) covering full river span
  if (scene.textures.exists(SCENIC_ART.moonBridgeV)) {
    objects.push(scene.add.image(1008, 688, SCENIC_ART.moonBridgeV).setOrigin(0.5, 0.5).setScale(1.62, 1.5).setDepth(DEPTH.floor + 2.2));
  }

  // Side 2.5D Staircases & animated 8-frame Heosphorus cliff waterfall
  const CP = DEEPWOOD_ATLAS_KEYS.cainosProps;
  const CS = DEEPWOOD_ATLAS_KEYS.cainosStruct;
  if (scene.textures.exists(CS)) {
    if (scene.textures.get(CS).has('arch_mossy')) place(352, 344, CS, 1.28, 0.22, 'arch_mossy');
    if (scene.textures.get(CS).has('stairs_side_r')) {
      objects.push(scene.add.image(764, 392, CS, 'stairs_side_r').setOrigin(0.5, 1).setScale(0.95).setTint(0xf5e6dc).setDepth(DEPTH.floor + 1.5));
    }
    if (scene.textures.get(CS).has('stairs_side_l')) {
      objects.push(scene.add.image(1284, 392, CS, 'stairs_side_l').setOrigin(0.5, 1).setScale(0.95).setTint(0xf5e6dc).setDepth(DEPTH.floor + 1.5));
    }
  }
  spawnAnimatedWaterfall(scene, 1168, 352, 76, 46, false, objects, { tint: 0xbae6fd });

  // Landmark 2 (NW Terrace): Ancient Goddess Temple & Sanctuary Medallion
  if (scene.textures.exists(NT)) {
    objects.push(scene.add.image(352, 240, NT, 'medallion_silver').setOrigin(0.5, 0.5).setScale(2.1).setTint(0xfce7f3).setAlpha(0.68).setDepth(DEPTH.floor + 1.3));
  }
  if (scene.textures.exists(CP)) {
    for (const [rx, ry, fr] of [
      [352, 236, 'goddess_statue'], [276, 256, 'pillar_intact'], [428, 256, 'pillar_ruined'],
      [352, 282, 'rune_altar'], [1664, 336, 'ruined_well'], [1600, 358, 'stone_bench'],
    ] as const) {
      place(rx, ry, CP, 1.2, 0.2, fr);
    }
  }

  // Landmark 3 (NE Terrace): Warm Tea Cottages (synced with WorldClock day/night textures!) & Village Props
  const c1 = place(1588, 304, HAVENFALL_ATLAS_KEYS.hhCottageRedDay, 0.94, 0.25);
  if (c1) {
    c1.setData('hfDayKey', HAVENFALL_ATLAS_KEYS.hhCottageRedDay).setData('hfNightKey', HAVENFALL_ATLAS_KEYS.hhCottageRedNight);
    glows.push(c1);
  }
  const c2 = place(1760, 304, HAVENFALL_ATLAS_KEYS.hhInnDay, 0.87, 0.25);
  if (c2) {
    c2.setData('hfDayKey', HAVENFALL_ATLAS_KEYS.hhInnDay).setData('hfNightKey', HAVENFALL_ATLAS_KEYS.hhInnNight);
    glows.push(c2);
  }
  addUnifiedGlow(scene, 1588, 260, 165, 0xfbbf24, 0.18, 0.6, objects, glows);
  addUnifiedGlow(scene, 1760, 260, 165, 0xfbbf24, 0.18, 0.6, objects, glows);
  if (scene.textures.exists(NE)) {
    place(1522, 342, NE, 1.4, 0.18, 'cart_sacks');
    place(1742, 346, NE, 1.35, 0.18, 'crate_stack');
    place(1690, 352, NE, 1.45, 0.18, 'barrel');
    place(906, 360, NE, 1.5, 0.18, 'shrine_box');
  }
  // Bamboo grove accents flanking SE Lotus Pond & Tea Village
  if (scene.textures.exists(NN)) {
    for (const [bx, by] of [[1480, 1020], [1508, 1030], [1810, 1040], [1836, 1050], [1484, 240], [1838, 240]]) {
      place(bx, by, NN, 1.7, 0.22, 'bamboo_tall');
    }
  }

  // Garden stone lanterns lining all 3 landmark stairways & river crossing
  for (const [lx, ly] of [
    [956, 378], [1092, 378], [948, 780], [1082, 780],
    [296, 392], [408, 392], [1592, 412], [1720, 412],
    [280, 900], [1768, 900],
  ]) {
    place(lx, ly, SCENIC_ART.lantern, 0.98, 0.18);
    addUnifiedGlow(scene, lx, ly - 24, 100, 0xfb923c, 0.24, 0.68, objects, glows);
  }

  scatterCozyFoliage(
    scene,
    grid,
    SAKURA_THEME,
    [
      [portals.west.x * 32 + 16, portals.west.y * 32 + 16, 130],
      [portals.east.x * 32 + 16, portals.east.y * 32 + 16, 130],
      [1024, 276, 185],
      [352, 260, 175],
      [1670, 296, 210],
      [1008, 688, 130],
      [1168, 390, 75],
    ],
    101,
    objects,
    { treeChance: 0.3, minTreeDist: 2, sway: true },
  );

  spawnSwayingWildflowers(
    scene,
    [[890, 760], [1140, 760], [460, 980], [1420, 1060], [240, 560], [1780, 560]],
    0xfbcfe8,
    1.7,
    objects,
  );
  // Crisp drifting pink sakura petals across the valley
  spawnDriftingSprites(scene, SCENIC_EXT.leafPink, 20, 109, { scale: 1.75, alpha: 0.88, vx: 170, vy: 220, duration: 7800 }, objects);
  if (scene.textures.exists('w1_env_leaves') && scene.anims.exists('w1_env_leaves')) {
    for (const [px, py] of [[360, 340], [1024, 420], [1660, 360]]) {
      const lv = scene.add.sprite(px, py, 'w1_env_leaves').setScale(1.6).setTint(0xf9a8d4).setAlpha(0.68).setDepth(DEPTH.vfx + 1);
      lv.play('w1_env_leaves');
      objects.push(lv);
    }
  }
  addMoodSunbeams(scene, [[420, 280], [1024, 340], [1620, 300]], 0xfde68a, objects, glows, 0.14);
  spawnSoaringBirds(scene, 6, objects);
  return { objects, glowObjects: glows };
}

const FROSTVEIL_THEME: ScenicTilemapTheme = {
  regionId: 'frostveil_highlands',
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
  skipMossLogs: true,
  isSnow: true,
  treePool: [
    { key: SCENIC_ART.snowPine, scale: 1.16 },
    { key: NN, frame: 'cluster_snow_pine1', scale: 1.52 },
    { key: NN, frame: 'cluster_snow_pine2', scale: 1.48 },
    { key: NN, frame: 'tall_snow', scale: 1.56 },
    { key: NN, frame: 'tree_snow_pine1', scale: 1.92 },
  ],
};

/** 2. FROSTVEIL HIGHLANDS (64x40) — Sculpted Alpine Ridge, Snow Cabin Hearth, Watchtower & Frozen Mirror Lake */
export function renderFrostveilHighlands(scene: Phaser.Scene): ScenicRenderResult {
  const objects: Phaser.GameObjects.GameObject[] = [];
  const glows: Phaser.GameObjects.GameObject[] = [];
  const grid = buildScenicGrid('frostveil_highlands');
  const portals = getScenicGridPortals('frostveil_highlands');

  renderScenicTilemap(scene, grid, FROSTVEIL_THEME, objects);

  const place = (x: number, y: number, key: string, scale = 1, bias = 0.22, frame?: string, tint = 0xffffff): void => {
    if (!scene.textures.exists(key)) return;
    if (frame && !scene.textures.get(key).has(frame)) return;
    const img = scene.add.image(Math.round(x), Math.round(y), key, frame).setOrigin(0.5, 1).setScale(scale).setDepth(computeYDepth(y, SCENIC_H, bias));
    if (tint !== 0xffffff) img.setTint(tint);
    objects.push(img);
  };

  // Sculpted alpine mountain rock formations & evergreens dressing the north ridge (eliminates bare concrete wall!)
  if (scene.textures.exists(NN)) {
    for (let x = 140; x <= 1900; x += 155) {
      const fr = x % 310 === 0 ? 'rock_slate_lg' : 'rock_slate_mid';
      place(x, 168 + ((x * 7) % 16), NN, 2.05, 0.16, fr, 0xd8e8f8);
      place(x + 76, 152, NN, 1.55, 0.14, 'boulder_snow', 0xf8fbff);
      place(x + 36, 156, NN, 1.48, 0.18, 'cluster_snow_pine1', 0xf0f8ff);
    }
  }

  // Landmark 1 (NW Terrace): Cozy Snow Log Cabin + Hearth Bonfire + Village Props
  place(496, 408, SCENIC_ART.snowCabin, 1.28, 0.25);
  addUnifiedGlow(scene, 496, 362, 260, 0xf59e0b, 0.24, 0.72, objects, glows);
  spawnChimneySmoke(scene, 544, 276, objects);
  if (scene.textures.exists(WAVE4_ASSET_KEYS.w5Bonfire1)) {
    place(616, 412, WAVE4_ASSET_KEYS.w5Bonfire1, 1.25, 0.2);
    addUnifiedGlow(scene, 616, 392, 145, 0xf97316, 0.28, 0.68, objects, glows);
  }
  if (scene.textures.exists(NE)) {
    place(386, 416, NE, 1.38, 0.18, 'cart_sacks');
    place(678, 410, NE, 1.32, 0.18, 'crate_stack');
    place(566, 426, NE, 1.45, 0.18, 'barrel');
  }
  spawnAnimatedBanners(scene, 'blue', [[416, 412], [656, 412]], 2.0, objects);

  // Landmark 2 (NE Terrace): Frozen Citadel Watchtower, Temple Medallion & Arch Shrine
  if (scene.textures.exists(NT)) {
    objects.push(scene.add.image(1510, 392, NT, 'medallion_silver').setOrigin(0.5, 0.5).setScale(2.15).setTint(0xdbeafe).setAlpha(0.7).setDepth(DEPTH.floor + 1.3));
    place(1408, 410, NT, 1.55, 0.2, 'pillar_tall', 0xdbeafe);
    place(1632, 410, NT, 1.55, 0.2, 'pillar_broken', 0xdbeafe);
  }
  place(1568, 406, WAVE4_ASSET_KEYS.blueTower, 0.8, 0.25, undefined, 0xcbe8ff);
  const CS = DEEPWOOD_ATLAS_KEYS.cainosStruct;
  if (scene.textures.exists(CS) && scene.textures.get(CS).has('arch_stone')) {
    place(1440, 414, CS, 1.22, 0.2, 'arch_stone', 0xdbeafe);
  }

  // Glowing Frost Crystal Spires & ice shards ringing the alpine valley and mirror lake
  for (const [cx, cy, sc] of [[1024, 440, 1.36], [1660, 840, 1.24], [410, 860, 1.22], [1024, 1138, 1.12]] as const) {
    place(cx, cy, WAVE4_ASSET_KEYS.aetherCrystal, sc, 0.22, undefined, 0xbae6fd);
    addUnifiedGlow(scene, cx, cy - 34, 165, 0x38bdf8, 0.22, 0.66, objects, glows);
  }
  if (scene.textures.exists(NN)) {
    for (const [ix, iy] of [[700, 720], [1340, 720], [640, 1020], [1400, 1020], [1024, 670]]) {
      place(ix, iy, NN, 1.9, 0.16, 'ice_spikes');
    }
  }

  // Dancing Northern Aurora brightening at twilight/night
  if (scene.textures.exists('w1_wx_aurora') && scene.anims.exists('w1_wx_aurora')) {
    for (const ax of [420, 1024, 1620]) {
      const au = scene.add.sprite(ax, 66, 'w1_wx_aurora').setDisplaySize(580, 130).setAlpha(0.32).setBlendMode(Phaser.BlendModes.ADD).setDepth(DEPTH.vfx + 1.5);
      au.setData('scDayAlpha', 0.22).setData('scNightAlpha', 0.78).setData('hfGlowDayAlpha', 0.18).setData('hfGlowNightAlpha', 0.78);
      au.play('w1_wx_aurora');
      objects.push(au);
      glows.push(au);
    }
  }

  scatterCozyFoliage(
    scene,
    grid,
    FROSTVEIL_THEME,
    [
      [portals.west.x * 32 + 16, portals.west.y * 32 + 16, 130],
      [portals.east.x * 32 + 16, portals.east.y * 32 + 16, 130],
      [520, 390, 215],
      [1520, 390, 215],
      [1024, 440, 110],
      [1024, 1138, 80],
    ],
    202,
    objects,
    { treeChance: 0.28, minTreeDist: 2 },
  );

  // Gentle crisp snowfall drifting across Frostveil Highlands
  spawnDriftingSprites(scene, SCENIC_EXT.snowFlake, 26, 209, { scale: 1.65, alpha: 0.88, vx: -140, vy: 280, duration: 7200 }, objects);
  spawnGlowingFireflies(scene, 10, 217, [0xbae6fd, 0x7dd3fc, 0xe0f2fe], objects, glows);
  return { objects, glowObjects: glows };
}
