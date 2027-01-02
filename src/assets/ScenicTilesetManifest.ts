import Phaser from 'phaser';
import {
  CAINOS_STONE_CLEAN_FRAMES,
  NINJA_ELEMENT_FRAMES,
  NINJA_FLOORDETAIL_FRAMES,
  NINJA_NATURE_FRAMES,
  NINJA_TEMPLE_FRAMES,
  NINJA_WATER_FRAMES,
  registerScenicAnimations,
  SCENIC_EXT,
  SCENIC_EXT_IMAGES,
  SCENIC_EXT_SHEETS,
  type ScenicRectFrame,
} from './ScenicExtraFrames';

export { SCENIC_ANIMS, SCENIC_EXT } from './ScenicExtraFrames';

export const SCENIC_ATLAS = {
  cainosGrass: 'w1_cainos_grass',
  cainosStone: 'w1_cainos_stone',
  cainosWall: 'w1_cainos_wall',
  stealthixSpring: 'w1_stealthix_spring',
  stealthixAutumn: 'w1_stealthix_autumn',
  stealthixSnow: 'w1_stealthix_snow',
  aamatTiles: 'w1_aamat_tiles',
  aamatDeco: 'w1_aamat_deco',
} as const;

export const SCENIC_ART = {
  sakuraTree: 'sc_art_sakura_tree',
  pagoda: 'sc_art_pagoda',
  torii: 'sc_art_torii',
  moonBridgeV: 'sc_art_moon_bridge_v',
  lantern: 'sc_art_lantern',
  snowCabin: 'sc_art_snow_cabin',
  snowPine: 'sc_art_snow_pine',
  windmill: 'sc_art_windmill',
  wheatPatch: 'sc_art_wheat_patch',
  shroomGlow: 'sc_art_shroom_glow',
  cloud: 'sc_art_cloud',
} as const;

const SCENIC_ART_FILES: ReadonlyArray<readonly [string, string]> = [
  [SCENIC_ART.sakuraTree, 'assets/generated/scenic_sakura_tree.png'],
  [SCENIC_ART.pagoda, 'assets/generated/scenic_pagoda.png'],
  [SCENIC_ART.torii, 'assets/generated/scenic_torii.png'],
  [SCENIC_ART.moonBridgeV, 'assets/generated/scenic_moon_bridge_v.png'],
  [SCENIC_ART.lantern, 'assets/generated/scenic_lantern.png'],
  [SCENIC_ART.snowCabin, 'assets/generated/scenic_snow_cabin.png'],
  [SCENIC_ART.snowPine, 'assets/generated/scenic_snow_pine.png'],
  [SCENIC_ART.windmill, 'assets/generated/scenic_windmill.png'],
  [SCENIC_ART.wheatPatch, 'assets/generated/scenic_wheat_patch.png'],
  [SCENIC_ART.shroomGlow, 'assets/generated/scenic_shroom_glow.png'],
  [SCENIC_ART.cloud, 'assets/generated/scenic_cloud.png'],
];

export function preloadScenicArtAssets(scene: Phaser.Scene): void {
  for (const [key, path] of SCENIC_ART_FILES) {
    if (!scene.textures.exists(key)) {
      scene.load.image(key, path);
    }
  }
  for (const [key, path] of SCENIC_EXT_IMAGES) {
    if (!scene.textures.exists(key)) {
      scene.load.image(key, path);
    }
  }
  for (const s of SCENIC_EXT_SHEETS) {
    if (!scene.textures.exists(s.key)) {
      scene.load.spritesheet(s.key, s.path, {
        frameWidth: s.frameWidth,
        frameHeight: s.frameHeight,
      });
    }
  }
}

type RectFrame = ScenicRectFrame;

/**
 * Shared 32x32 frame layout for Stealthix Nature (Spring 641x288, Autumn 480x288, Snow 640x288).
 * Includes base terrain, 8-way grass-on-water shorelines, 8-way grass-on-dirt edges, and props.
 */
const STEALTHIX_CORE_FRAMES: readonly RectFrame[] = [
  // Base 32x32 fills (row 2)
  { name: 'grass', x: 0, y: 64, w: 32, h: 32 },
  { name: 'water', x: 32, y: 64, w: 32, h: 32 },
  { name: 'dirt', x: 64, y: 64, w: 32, h: 32 },
  { name: 'stone', x: 96, y: 64, w: 32, h: 32 },
  // Props (rows 0-1)
  { name: 'pine', x: 0, y: 0, w: 32, h: 64 },
  { name: 'shrub', x: 32, y: 32, w: 32, h: 32 },
  { name: 'sign', x: 64, y: 0, w: 32, h: 32 },
  { name: 'mush_red', x: 96, y: 0, w: 32, h: 32 },
  { name: 'mush_duo', x: 96, y: 32, w: 32, h: 32 },
  { name: 'rock', x: 64, y: 32, w: 32, h: 32 },
  { name: 'log', x: 128, y: 0, w: 32, h: 32 },
  // Grass island in Water (cols 5..7, rows 3..5 => x=160..256, y=96..192)
  { name: 'gw_tl', x: 160, y: 96, w: 32, h: 32 },
  { name: 'gw_t', x: 192, y: 96, w: 32, h: 32 },
  { name: 'gw_tr', x: 224, y: 96, w: 32, h: 32 },
  { name: 'gw_l', x: 160, y: 128, w: 32, h: 32 },
  { name: 'gw_c', x: 192, y: 128, w: 32, h: 32 },
  { name: 'gw_r', x: 224, y: 128, w: 32, h: 32 },
  { name: 'gw_bl', x: 160, y: 160, w: 32, h: 32 },
  { name: 'gw_b', x: 192, y: 160, w: 32, h: 32 },
  { name: 'gw_br', x: 224, y: 160, w: 32, h: 32 },
  // Water pool inside Grass (cols 8..9, rows 3..5 => x=256..320, y=96..192)
  { name: 'wg_tl', x: 256, y: 96, w: 32, h: 32 },
  { name: 'wg_tr', x: 288, y: 96, w: 32, h: 32 },
  { name: 'wg_bl', x: 256, y: 128, w: 32, h: 32 },
  { name: 'wg_br', x: 288, y: 128, w: 32, h: 32 },
  // Grass island on Dirt (cols 0..2, rows 3..5 => x=0..96, y=96..192)
  { name: 'gd_tl', x: 0, y: 96, w: 32, h: 32 },
  { name: 'gd_t', x: 32, y: 96, w: 32, h: 32 },
  { name: 'gd_tr', x: 64, y: 96, w: 32, h: 32 },
  { name: 'gd_l', x: 0, y: 128, w: 32, h: 32 },
  { name: 'gd_c', x: 32, y: 128, w: 32, h: 32 },
  { name: 'gd_r', x: 64, y: 128, w: 32, h: 32 },
  { name: 'gd_bl', x: 0, y: 160, w: 32, h: 32 },
  { name: 'gd_b', x: 32, y: 160, w: 32, h: 32 },
  { name: 'gd_br', x: 64, y: 160, w: 32, h: 32 },
  // Dirt hole in Grass (cols 3..4, rows 3..5 => x=96..160, y=96..192)
  { name: 'dg_tl', x: 96, y: 96, w: 32, h: 32 },
  { name: 'dg_tr', x: 128, y: 96, w: 32, h: 32 },
  { name: 'dg_bl', x: 96, y: 128, w: 32, h: 32 },
  { name: 'dg_br', x: 128, y: 128, w: 32, h: 32 },
];

/**
 * Aamatniekss Forest Decorations (256x256, 16px native art -> render at scale 2 for crisp 32px parity).
 */
const AAMAT_DECO_FRAMES: readonly RectFrame[] = [
  { name: 'bush_lush', x: 12, y: 2, w: 36, h: 30 },
  { name: 'log_mossy', x: 74, y: 0, w: 42, h: 34 },
  { name: 'shrub_round', x: 134, y: 6, w: 20, h: 20 },
  { name: 'mush_pair', x: 168, y: 8, w: 18, h: 16 },
  { name: 'mush_big', x: 202, y: 6, w: 18, h: 18 },
  { name: 'mush_trio', x: 232, y: 8, w: 16, h: 18 },
  { name: 'grass_tuft', x: 6, y: 68, w: 18, h: 24 },
  { name: 'cattails', x: 66, y: 64, w: 26, h: 30 },
  { name: 'pebbles', x: 136, y: 108, w: 16, h: 14 },
  { name: 'rock_small', x: 168, y: 106, w: 18, h: 16 },
  { name: 'rock_cairn', x: 162, y: 130, w: 26, h: 24 },
  { name: 'oak_lush', x: 10, y: 140, w: 72, h: 102 },
  { name: 'pine_lush', x: 162, y: 160, w: 44, h: 78 },
];

/**
 * Aamatniekss Forest Tiles (128x240, 16px native -> render at scale 2).
 */
const AAMAT_TILE_FRAMES: readonly RectFrame[] = [
  { name: 'lily_lotus', x: 112, y: 208, w: 16, h: 16 },
  { name: 'lily_pad', x: 110, y: 224, w: 18, h: 16 },
  { name: 'water_rock', x: 102, y: 170, w: 22, h: 20 },
];

/** Extra 2.5D elevation frames from cainos_wall_tiles.png (512x512) */
const CAINOS_WALL_25D_FRAMES: readonly RectFrame[] = [
  { name: 'wall_top_edge', x: 384, y: 32, w: 32, h: 10 },
  { name: 'wall_side_l', x: 288, y: 32, w: 10, h: 32 },
  { name: 'wall_side_r', x: 342, y: 32, w: 10, h: 32 },
  { name: 'cliff_window', x: 192, y: 192, w: 32, h: 64 },
];

/** Extra 2.5D vertical bridge & side-facing staircase frames from cainos_struct.png (512x512) */
const CAINOS_STRUCT_25D_FRAMES: readonly RectFrame[] = [
  { name: 'bridge_stone_v', x: 32, y: 32, w: 64, h: 96 },
  { name: 'stairs_side_r', x: 176, y: 288, w: 88, h: 96 },
  { name: 'stairs_side_l', x: 56, y: 384, w: 88, h: 96 },
];

function registerRects(scene: Phaser.Scene, key: string, frames: readonly RectFrame[]): void {
  if (!scene.textures.exists(key)) return;
  const tex = scene.textures.get(key);
  tex.setFilter(Phaser.Textures.FilterMode.NEAREST);
  const src = tex.getSourceImage() as { width?: number; height?: number } | null;
  const maxW = src?.width ?? 1024;
  const maxH = src?.height ?? 1024;
  for (const f of frames) {
    if (f.x + f.w > maxW || f.y + f.h > maxH) continue;
    if (!tex.has(f.name)) {
      tex.add(f.name, 0, f.x, f.y, f.w, f.h);
    }
  }
}

export function registerScenicTilesetFrames(scene: Phaser.Scene): void {
  // Register 32x32 grass, wildflower & stepping-stone frames from Cainos Grass (256x256)
  if (scene.textures.exists(SCENIC_ATLAS.cainosGrass)) {
    const tex = scene.textures.get(SCENIC_ATLAS.cainosGrass);
    tex.setFilter(Phaser.Textures.FilterMode.NEAREST);
    for (let r = 0; r < 4; r += 1) {
      for (let c = 0; c < 4; c += 1) {
        const gName = `g_${r * 4 + c}`;
        if (!tex.has(gName)) tex.add(gName, 0, c * 32, r * 32, 32, 32);
        const fName = `gf_${r * 4 + c}`;
        if (!tex.has(fName)) tex.add(fName, 0, (c + 4) * 32, r * 32, 32, 32);
      }
    }
    const stonePaths: readonly RectFrame[] = [
      { name: 'slab_0', x: 0, y: 128, w: 32, h: 32 },
      { name: 'slab_1', x: 32, y: 128, w: 32, h: 32 },
      { name: 'slab_2', x: 64, y: 128, w: 32, h: 32 },
      { name: 'slab_3', x: 96, y: 128, w: 32, h: 32 },
      { name: 'step_h0', x: 128, y: 144, w: 32, h: 32 },
      { name: 'step_h1', x: 160, y: 144, w: 32, h: 32 },
      { name: 'step_v0', x: 80, y: 160, w: 32, h: 32 },
      { name: 'step_single', x: 128, y: 192, w: 32, h: 32 },
    ];
    registerRects(scene, SCENIC_ATLAS.cainosGrass, stonePaths);
  }

  // Register clean interior & 3x3 beveled border frames from Cainos Stone (256x256)
  if (scene.textures.exists(SCENIC_ATLAS.cainosStone)) {
    const tex = scene.textures.get(SCENIC_ATLAS.cainosStone);
    tex.setFilter(Phaser.Textures.FilterMode.NEAREST);
    for (let i = 0; i < 8; i += 1) {
      const name = `st_${i}`;
      if (!tex.has(name)) {
        const cleanX = i % 2 === 0 ? 32 : 160;
        tex.add(name, 0, cleanX, 32, 32, 32);
      }
    }
    registerRects(scene, SCENIC_ATLAS.cainosStone, CAINOS_STONE_CLEAN_FRAMES);
  }

  registerRects(scene, SCENIC_ATLAS.stealthixSpring, STEALTHIX_CORE_FRAMES);
  registerRects(scene, SCENIC_ATLAS.stealthixAutumn, STEALTHIX_CORE_FRAMES);
  registerRects(scene, SCENIC_ATLAS.stealthixSnow, STEALTHIX_CORE_FRAMES);
  registerRects(scene, SCENIC_ATLAS.aamatDeco, AAMAT_DECO_FRAMES);
  registerRects(scene, SCENIC_ATLAS.aamatTiles, AAMAT_TILE_FRAMES);
  registerRects(scene, SCENIC_ATLAS.cainosWall, CAINOS_WALL_25D_FRAMES);
  registerRects(scene, 'w1_cainos_struct', CAINOS_STRUCT_25D_FRAMES);

  // Register verified external pixel-art packs (NEAREST filtering + named frames + animations)
  registerRects(scene, SCENIC_EXT.ninjaNature, NINJA_NATURE_FRAMES);
  registerRects(scene, SCENIC_EXT.ninjaElement, NINJA_ELEMENT_FRAMES);
  registerRects(scene, SCENIC_EXT.ninjaFloorDetail, NINJA_FLOORDETAIL_FRAMES);
  registerRects(scene, SCENIC_EXT.ninjaTemple, NINJA_TEMPLE_FRAMES);
  registerRects(scene, SCENIC_EXT.ninjaWater, NINJA_WATER_FRAMES);
  for (const [key] of SCENIC_EXT_IMAGES) {
    if (scene.textures.exists(key)) {
      scene.textures.get(key).setFilter(Phaser.Textures.FilterMode.NEAREST);
    }
  }
  for (const s of SCENIC_EXT_SHEETS) {
    if (scene.textures.exists(s.key)) {
      scene.textures.get(s.key).setFilter(Phaser.Textures.FilterMode.NEAREST);
    }
  }
  registerScenicAnimations(scene);

  for (const [key] of SCENIC_ART_FILES) {
    if (scene.textures.exists(key)) {
      scene.textures.get(key).setFilter(Phaser.Textures.FilterMode.NEAREST);
    }
  }
}
