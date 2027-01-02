import Phaser from 'phaser';

export const HAVENFALL_ATLAS_KEYS = {
  hyptosis: 'hf_hyptosis_castle_town',
  ansimuz: 'hf_ansimuz_town',
  ansimuzNpc: 'hf_ansimuz_npc',
  kenney: 'hf_kenney_tiny_town',
  cainosPlants: 'w1_cainos_plants',
  chicken: 'hf_wildlife_chicken',
  fox: 'hf_wildlife_fox',
  deer: 'hf_wildlife_deer',
  hhInnDay: 'hh_library_yellow_day',
  hhInnNight: 'hh_library_yellow_night',
  hhGuildDay: 'hh_armory_green_day',
  hhGuildNight: 'hh_armory_green_night',
  hhForgeDay: 'hh_blacksmith_day',
  hhForgeNight: 'hh_blacksmith_night',
  hhCottageRedDay: 'hh_house_red_day',
  hhCottageRedNight: 'hh_house_red_night',
  hhCottageBlueDay: 'hh_art_studio_blue_day',
  hhCottageBlueNight: 'hh_art_studio_blue_night',
  lnBlacksmith: 'ln_blacksmith',
  lnBarmaid: 'ln_barmaid',
  lnPriestess: 'ln_priestess',
  lnCaptain: 'ln_captain',
} as const;

interface FrameRect {
  readonly name: string;
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
}

const HYPTOSIS_FRAMES: readonly FrameRect[] = [
  { name: 'wall_top_light', x: 64, y: 64, w: 128, h: 32 },
  { name: 'wall_top_dark', x: 0, y: 64, w: 64, h: 32 },
  { name: 'wall_body_strip', x: 0, y: 96, w: 32, h: 64 },
  { name: 'wall_battlement', x: 64, y: 64, w: 128, h: 32 },
  { name: 'watchtower', x: 192, y: 64, w: 120, h: 128 },
  { name: 'gate_arch', x: 64, y: 96, w: 128, h: 96 },
  { name: 'gate_arch_twin', x: 320, y: 96, w: 192, h: 96 },
  { name: 'market_stall', x: 0, y: 288, w: 64, h: 64 },
  { name: 'anvil', x: 96, y: 288, w: 64, h: 32 },
  { name: 'ore_crates', x: 96, y: 256, w: 32, h: 32 },
  { name: 'gold_bin', x: 128, y: 256, w: 32, h: 32 },
  { name: 'apple_bin', x: 192, y: 288, w: 32, h: 32 },
  { name: 'banner_blue', x: 224, y: 224, w: 32, h: 64 },
  { name: 'banner_red', x: 256, y: 224, w: 32, h: 64 },
  { name: 'fountain', x: 288, y: 384, w: 64, h: 64 },
  { name: 'bench', x: 448, y: 313, w: 64, h: 38 },
  { name: 'street_lamp', x: 480, y: 352, w: 32, h: 96 },
  { name: 'stone_well', x: 448, y: 448, w: 64, h: 64 },
  { name: 'crate_stack', x: 224, y: 448, w: 96, h: 64 },
  { name: 'crate_single', x: 320, y: 480, w: 32, h: 32 },
  { name: 'crate_2stack', x: 352, y: 448, w: 32, h: 64 },
  { name: 'barrel', x: 320, y: 448, w: 32, h: 32 },
  { name: 'statue', x: 352, y: 416, w: 32, h: 96 },
  { name: 'lantern_small', x: 128, y: 224, w: 32, h: 32 },
];

const ANSIMUZ_FRAMES: readonly FrameRect[] = [
  { name: 'inn_building', x: 144, y: 10, w: 96, h: 108 },
  { name: 'inn_wing', x: 240, y: 46, w: 48, h: 66 },
  { name: 'gable_house', x: 288, y: 12, w: 48, h: 132 },
  // Exact tight bounding box with zero neighbor bleed pixels!
  { name: 'pine_single', x: 128, y: 40, w: 16, h: 78 },
  { name: 'pine_grove', x: 73, y: 18, w: 50, h: 99 },
  { name: 'wood_fence', x: 8, y: 16, w: 32, h: 16 },
  { name: 'wood_barrel', x: 144, y: 128, w: 16, h: 16 },
  { name: 'wood_chest', x: 128, y: 128, w: 16, h: 16 },
  { name: 'flower_patch', x: 96, y: 128, w: 16, h: 16 },
  { name: 'daisy_pair', x: 64, y: 144, w: 16, h: 16 },
];

const KENNEY_FRAMES: readonly FrameRect[] = [
  { name: 'slate_house', x: 0, y: 64, w: 64, h: 64 },
  { name: 'terracotta_house', x: 64, y: 64, w: 64, h: 64 },
  { name: 'castle_wall', x: 48, y: 128, w: 48, h: 48 },
];

const CAINOS_PLANT_FRAMES: readonly FrameRect[] = [
  { name: 'oak_large_1', x: 16, y: 8, w: 128, h: 152 },
  { name: 'oak_large_2', x: 154, y: 12, w: 112, h: 148 },
  { name: 'oak_med_3', x: 288, y: 24, w: 96, h: 136 },
  { name: 'bush_1', x: 150, y: 184, w: 48, h: 46 },
  { name: 'bush_2', x: 210, y: 180, w: 56, h: 52 },
  { name: 'bush_3', x: 342, y: 186, w: 52, h: 48 },
];

function addFrames(scene: Phaser.Scene, key: string, frames: readonly FrameRect[]): void {
  if (!scene.textures.exists(key)) return;
  const tex = scene.textures.get(key);
  tex.setFilter(Phaser.Textures.FilterMode.NEAREST);
  for (const f of frames) {
    if (!tex.has(f.name)) {
      tex.add(f.name, 0, f.x, f.y, f.w, f.h);
    }
  }
}

export function preloadWave2HavenfallAssets(scene: Phaser.Scene): void {
  const images: ReadonlyArray<[string, string]> = [
    [HAVENFALL_ATLAS_KEYS.hyptosis, 'assets/external/havenfall/hyptosis_castle_town.png'],
    [HAVENFALL_ATLAS_KEYS.ansimuz, 'assets/external/havenfall/ansimuz_town_sprites.png'],
    [HAVENFALL_ATLAS_KEYS.kenney, 'assets/external/havenfall/kenney_tiny_town.png'],
    [HAVENFALL_ATLAS_KEYS.cainosPlants, 'assets/external/environment/cainos_plants.png'],
    [HAVENFALL_ATLAS_KEYS.hhInnDay, 'assets/external/havenfall/hh_library_yellow_day.png'],
    [HAVENFALL_ATLAS_KEYS.hhInnNight, 'assets/external/havenfall/hh_library_yellow_night.png'],
    [HAVENFALL_ATLAS_KEYS.hhGuildDay, 'assets/external/havenfall/hh_armory_green_day.png'],
    [HAVENFALL_ATLAS_KEYS.hhGuildNight, 'assets/external/havenfall/hh_armory_green_night.png'],
    [HAVENFALL_ATLAS_KEYS.hhForgeDay, 'assets/external/havenfall/hh_blacksmith_day.png'],
    [HAVENFALL_ATLAS_KEYS.hhForgeNight, 'assets/external/havenfall/hh_blacksmith_night.png'],
    [HAVENFALL_ATLAS_KEYS.hhCottageRedDay, 'assets/external/havenfall/hh_house_red_day.png'],
    [HAVENFALL_ATLAS_KEYS.hhCottageRedNight, 'assets/external/havenfall/hh_house_red_night.png'],
    [HAVENFALL_ATLAS_KEYS.hhCottageBlueDay, 'assets/external/havenfall/hh_art_studio_blue_day.png'],
    [HAVENFALL_ATLAS_KEYS.hhCottageBlueNight, 'assets/external/havenfall/hh_art_studio_blue_night.png'],
  ];
  for (const [key, path] of images) {
    if (!scene.textures.exists(key)) {
      scene.load.image(key, path);
    }
  }

  const npcSheets: ReadonlyArray<[string, string, number, number]> = [
    [HAVENFALL_ATLAS_KEYS.lnBlacksmith, 'assets/external/havenfall/ln_blacksmith.png', 34, 34],
    [HAVENFALL_ATLAS_KEYS.lnBarmaid, 'assets/external/havenfall/ln_barmaid.png', 34, 34],
    [HAVENFALL_ATLAS_KEYS.lnPriestess, 'assets/external/havenfall/ln_priestess.png', 32, 32],
    [HAVENFALL_ATLAS_KEYS.lnCaptain, 'assets/external/havenfall/ln_captain.png', 32, 32],
  ];
  for (const [key, path, fw, fh] of npcSheets) {
    if (!scene.textures.exists(key)) {
      scene.load.spritesheet(key, path, { frameWidth: fw, frameHeight: fh });
    }
  }

  if (!scene.textures.exists(HAVENFALL_ATLAS_KEYS.ansimuzNpc)) {
    scene.load.spritesheet(HAVENFALL_ATLAS_KEYS.ansimuzNpc, 'assets/external/havenfall/ansimuz_npc.png', {
      frameWidth: 16,
      frameHeight: 16,
    });
  }
  if (!scene.textures.exists(HAVENFALL_ATLAS_KEYS.chicken)) {
    scene.load.spritesheet(HAVENFALL_ATLAS_KEYS.chicken, 'assets/external/havenfall/wildlife_chicken_walk.png', {
      frameWidth: 32,
      frameHeight: 32,
    });
  }
  if (!scene.textures.exists(HAVENFALL_ATLAS_KEYS.fox)) {
    scene.load.spritesheet(HAVENFALL_ATLAS_KEYS.fox, 'assets/external/havenfall/wildlife_fox.png', {
      frameWidth: 64,
      frameHeight: 64,
    });
  }
  if (!scene.textures.exists(HAVENFALL_ATLAS_KEYS.deer)) {
    scene.load.spritesheet(HAVENFALL_ATLAS_KEYS.deer, 'assets/external/havenfall/wildlife_deer.png', {
      frameWidth: 64,
      frameHeight: 96,
    });
  }
}

export function registerWave2HavenfallFrames(scene: Phaser.Scene): void {
  addFrames(scene, HAVENFALL_ATLAS_KEYS.hyptosis, HYPTOSIS_FRAMES);
  addFrames(scene, HAVENFALL_ATLAS_KEYS.ansimuz, ANSIMUZ_FRAMES);
  addFrames(scene, HAVENFALL_ATLAS_KEYS.kenney, KENNEY_FRAMES);
  addFrames(scene, HAVENFALL_ATLAS_KEYS.cainosPlants, CAINOS_PLANT_FRAMES);

  const nearestKeys: readonly string[] = [
    HAVENFALL_ATLAS_KEYS.ansimuzNpc,
    HAVENFALL_ATLAS_KEYS.chicken,
    HAVENFALL_ATLAS_KEYS.fox,
    HAVENFALL_ATLAS_KEYS.deer,
    HAVENFALL_ATLAS_KEYS.hhInnDay,
    HAVENFALL_ATLAS_KEYS.hhInnNight,
    HAVENFALL_ATLAS_KEYS.hhGuildDay,
    HAVENFALL_ATLAS_KEYS.hhGuildNight,
    HAVENFALL_ATLAS_KEYS.hhForgeDay,
    HAVENFALL_ATLAS_KEYS.hhForgeNight,
    HAVENFALL_ATLAS_KEYS.hhCottageRedDay,
    HAVENFALL_ATLAS_KEYS.hhCottageRedNight,
    HAVENFALL_ATLAS_KEYS.hhCottageBlueDay,
    HAVENFALL_ATLAS_KEYS.hhCottageBlueNight,
    HAVENFALL_ATLAS_KEYS.lnBlacksmith,
    HAVENFALL_ATLAS_KEYS.lnBarmaid,
    HAVENFALL_ATLAS_KEYS.lnPriestess,
    HAVENFALL_ATLAS_KEYS.lnCaptain,
  ];
  for (const k of nearestKeys) {
    if (scene.textures.exists(k)) {
      scene.textures.get(k).setFilter(Phaser.Textures.FilterMode.NEAREST);
    }
  }

  const idleAnims: ReadonlyArray<[string, string, number, number]> = [
    ['ln_blacksmith_idle', HAVENFALL_ATLAS_KEYS.lnBlacksmith, 4, 6],
    ['ln_barmaid_idle', HAVENFALL_ATLAS_KEYS.lnBarmaid, 4, 5],
    ['ln_priestess_idle', HAVENFALL_ATLAS_KEYS.lnPriestess, 4, 5],
    ['ln_captain_idle', HAVENFALL_ATLAS_KEYS.lnCaptain, 3, 4],
  ];
  for (const [animKey, texKey, endFrame, fps] of idleAnims) {
    if (scene.textures.exists(texKey) && !scene.anims.exists(animKey)) {
      scene.anims.create({
        key: animKey,
        frames: scene.anims.generateFrameNumbers(texKey, { start: 0, end: endFrame }),
        frameRate: fps,
        repeat: -1,
      });
    }
  }

  if (scene.textures.exists(HAVENFALL_ATLAS_KEYS.chicken) && !scene.anims.exists('hf_chicken_walk')) {
    scene.anims.create({
      key: 'hf_chicken_walk',
      frames: scene.anims.generateFrameNumbers(HAVENFALL_ATLAS_KEYS.chicken, { start: 12, end: 15 }),
      frameRate: 6,
      repeat: -1,
    });
  }
  if (scene.textures.exists(HAVENFALL_ATLAS_KEYS.fox) && !scene.anims.exists('hf_fox_walk')) {
    scene.anims.create({
      key: 'hf_fox_walk',
      frames: scene.anims.generateFrameNumbers(HAVENFALL_ATLAS_KEYS.fox, { start: 4, end: 7 }),
      frameRate: 6,
      repeat: -1,
    });
  }
  if (scene.textures.exists(HAVENFALL_ATLAS_KEYS.deer) && !scene.anims.exists('hf_deer_walk')) {
    scene.anims.create({
      key: 'hf_deer_walk',
      frames: scene.anims.generateFrameNumbers(HAVENFALL_ATLAS_KEYS.deer, { start: 8, end: 11 }),
      frameRate: 5,
      repeat: -1,
    });
  }
}
