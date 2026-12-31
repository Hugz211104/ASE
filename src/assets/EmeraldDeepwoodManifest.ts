import Phaser from 'phaser';
import { HAVENFALL_ATLAS_KEYS } from './Wave2HavenfallManifest';

export const DEEPWOOD_ATLAS_KEYS = {
  cainosProps: 'w1_cainos_props',
  cainosStruct: 'w1_cainos_struct',
  cainosWall: 'w1_cainos_wall',
  stealthixSpring: 'w1_stealthix_spring',
  campTent: 'twt_camp_tent',
} as const;

interface FrameRect {
  readonly name: string;
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
}

const CAINOS_PROPS_FRAMES: readonly FrameRect[] = [
  { name: 'sign_east', x: 96, y: 158, w: 32, h: 36 },
  { name: 'sign_west', x: 96, y: 222, w: 32, h: 36 },
  { name: 'crate_tall', x: 160, y: 16, w: 32, h: 48 },
  { name: 'crate_small', x: 160, y: 84, w: 32, h: 40 },
  { name: 'barrel_wood', x: 160, y: 152, w: 32, h: 40 },
  { name: 'chest_wood', x: 96, y: 28, w: 32, h: 36 },
  { name: 'rune_pillar_tall', x: 224, y: 90, w: 32, h: 70 },
  { name: 'rune_stone', x: 224, y: 182, w: 32, h: 48 },
  { name: 'goddess_statue', x: 444, y: 16, w: 44, h: 80 },
  { name: 'pillar_intact', x: 352, y: 170, w: 36, h: 80 },
  { name: 'pillar_ruined', x: 414, y: 188, w: 36, h: 62 },
  { name: 'rune_altar', x: 350, y: 266, w: 98, h: 76 },
  { name: 'ruined_well', x: 418, y: 356, w: 58, h: 54 },
  { name: 'stone_bench', x: 290, y: 16, w: 60, h: 44 },
  { name: 'boulder_large', x: 0, y: 428, w: 64, h: 48 },
  { name: 'rock_med', x: 126, y: 480, w: 34, h: 30 },
  { name: 'rock_small', x: 64, y: 484, w: 30, h: 26 },
];

const CAINOS_STRUCT_FRAMES: readonly FrameRect[] = [
  { name: 'arch_stone', x: 406, y: 24, w: 84, h: 70 },
  { name: 'arch_mossy', x: 406, y: 126, w: 80, h: 68 },
  { name: 'bridge_stone', x: 32, y: 32, w: 64, h: 96 },
  { name: 'stairs_mossy', x: 32, y: 160, w: 64, h: 96 },
];

const CAINOS_WALL_FRAMES: readonly FrameRect[] = [
  { name: 'cliff_l', x: 32, y: 192, w: 32, h: 64 },
  { name: 'cliff_m', x: 64, y: 192, w: 32, h: 64 },
  { name: 'cliff_m2', x: 96, y: 192, w: 32, h: 64 },
  { name: 'cliff_r', x: 128, y: 192, w: 32, h: 64 },
];

const STEALTHIX_FRAMES: readonly FrameRect[] = [
  { name: 'pine_tree', x: 0, y: 0, w: 32, h: 48 },
  { name: 'shrub_cone', x: 32, y: 32, w: 32, h: 32 },
  { name: 'sign_board', x: 64, y: 0, w: 32, h: 32 },
  { name: 'mushroom_red', x: 96, y: 0, w: 32, h: 32 },
  { name: 'fallen_log', x: 128, y: 0, w: 32, h: 32 },
  { name: 'rock_moss', x: 64, y: 32, w: 32, h: 32 },
  { name: 'water_tile', x: 32, y: 64, w: 32, h: 32 },
  // Shoreline transitions (mapped from grass-island-in-water block at 160,96,96,96)
  { name: 'bank_left', x: 224, y: 128, w: 32, h: 32 },  // Grass on left, water on right
  { name: 'bank_right', x: 160, y: 128, w: 32, h: 32 }, // Water on left, grass on right
  { name: 'bank_top', x: 192, y: 160, w: 32, h: 32 },   // Grass above, water below
  { name: 'bank_bottom', x: 192, y: 96, w: 32, h: 32 }, // Water above, grass below
  { name: 'bank_tl', x: 256, y: 96, w: 32, h: 32 },
  { name: 'bank_tr', x: 288, y: 96, w: 32, h: 32 },
  { name: 'bank_bl', x: 256, y: 128, w: 32, h: 32 },
  { name: 'bank_br', x: 288, y: 128, w: 32, h: 32 },
];

const HYPTOSIS_EXTRA_FRAMES: readonly FrameRect[] = [
  { name: 'waterfall_tall', x: 192, y: 416, w: 32, h: 96 },
];

function addNearestFrames(scene: Phaser.Scene, key: string, frames: readonly FrameRect[]): void {
  if (!scene.textures.exists(key)) return;
  const tex = scene.textures.get(key);
  tex.setFilter(Phaser.Textures.FilterMode.NEAREST);
  for (const f of frames) {
    if (!tex.has(f.name)) {
      tex.add(f.name, 0, f.x, f.y, f.w, f.h);
    }
  }
}

export function preloadEmeraldDeepwoodAssets(scene: Phaser.Scene): void {
  const images: ReadonlyArray<[string, string]> = [
    [DEEPWOOD_ATLAS_KEYS.cainosProps, 'assets/external/environment/cainos_props.png'],
    [DEEPWOOD_ATLAS_KEYS.cainosStruct, 'assets/external/environment/cainos_struct.png'],
    [DEEPWOOD_ATLAS_KEYS.cainosWall, 'assets/external/environment/cainos_wall_tiles.png'],
    [DEEPWOOD_ATLAS_KEYS.stealthixSpring, 'assets/external/environment/stealthix_nature_spring.png'],
    [DEEPWOOD_ATLAS_KEYS.campTent, 'assets/external/environment/twt_camp_tent.png'],
  ];
  for (const [key, path] of images) {
    if (!scene.textures.exists(key)) {
      scene.load.image(key, path);
    }
  }
}

export function registerEmeraldDeepwoodFrames(scene: Phaser.Scene): void {
  addNearestFrames(scene, DEEPWOOD_ATLAS_KEYS.cainosProps, CAINOS_PROPS_FRAMES);
  addNearestFrames(scene, DEEPWOOD_ATLAS_KEYS.cainosStruct, CAINOS_STRUCT_FRAMES);
  addNearestFrames(scene, DEEPWOOD_ATLAS_KEYS.cainosWall, CAINOS_WALL_FRAMES);
  addNearestFrames(scene, DEEPWOOD_ATLAS_KEYS.stealthixSpring, STEALTHIX_FRAMES);
  addNearestFrames(scene, HAVENFALL_ATLAS_KEYS.hyptosis, HYPTOSIS_EXTRA_FRAMES);
  if (scene.textures.exists(DEEPWOOD_ATLAS_KEYS.campTent)) {
    scene.textures.get(DEEPWOOD_ATLAS_KEYS.campTent).setFilter(Phaser.Textures.FilterMode.NEAREST);
  }
}
