import Phaser from 'phaser';

export interface ScenicRectFrame {
  readonly name: string;
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
}

export const SCENIC_EXT = {
  ninjaNature: 'sc_ext_ninja_nature',
  ninjaElement: 'sc_ext_ninja_element',
  ninjaFloorDetail: 'sc_ext_ninja_floordetail',
  ninjaTemple: 'sc_ext_ninja_temple',
  ninjaWater: 'sc_ext_ninja_water',
  wfBlue: 'sc_ext_wf_blue',
  wfGlow: 'sc_ext_wf_glow',
  millPropeller: 'sc_ext_mill_prop',
  flagBlue: 'sc_ext_flag_blue',
  flagYellow: 'sc_ext_flag_yellow',
  flagRed: 'sc_ext_flag_red',
  plantSway: 'sc_ext_plant_sway',
  waterRipple: 'sc_ext_water_ripple',
  leafPink: 'sc_ext_leaf_pink',
  leafGreen: 'sc_ext_leaf_green',
  snowFlake: 'sc_ext_snow_flake',
  lilyLotus: 'sc_ext_lily_lotus',
  skyDay: 'sc_ext_sky_day',
  skySunset: 'sc_ext_sky_sunset',
  skyNight: 'sc_ext_sky_night',
  skyCloudsMid: 'sc_ext_sky_clouds_mid',
  skyCloudsNear: 'sc_ext_sky_clouds_near',
} as const;

export const SCENIC_ANIMS = {
  wfBlue: 'sc_wf_blue',
  wfGlow: 'sc_wf_glow',
  millSpin: 'sc_mill_spin',
  flagBlue: 'sc_flag_blue',
  flagYellow: 'sc_flag_yellow',
  flagRed: 'sc_flag_red',
  plantSway: 'sc_plant_sway',
  waterRipple: 'sc_water_ripple',
} as const;

export const SCENIC_EXT_IMAGES: ReadonlyArray<readonly [string, string]> = [
  [SCENIC_EXT.ninjaNature, 'assets/external/scenic/ninja_nature.png'],
  [SCENIC_EXT.ninjaElement, 'assets/external/scenic/ninja_element.png'],
  [SCENIC_EXT.ninjaFloorDetail, 'assets/external/scenic/ninja_floordetail.png'],
  [SCENIC_EXT.ninjaTemple, 'assets/external/scenic/ninja_temple.png'],
  [SCENIC_EXT.ninjaWater, 'assets/external/scenic/ninja_water.png'],
  [SCENIC_EXT.leafPink, 'assets/external/scenic/ninja_leaf_pink.png'],
  [SCENIC_EXT.leafGreen, 'assets/external/scenic/ninja_leaf_green.png'],
  [SCENIC_EXT.snowFlake, 'assets/external/scenic/ninja_snow_flake.png'],
  [SCENIC_EXT.lilyLotus, 'assets/external/scenic/lily_lotus_16x16.png'],
  [SCENIC_EXT.skyDay, 'assets/external/scenic/sky_aether_day.png'],
  [SCENIC_EXT.skySunset, 'assets/external/scenic/sky_aether_sunset.png'],
  [SCENIC_EXT.skyNight, 'assets/external/scenic/sky_aether_night.png'],
  [SCENIC_EXT.skyCloudsMid, 'assets/external/scenic/sky_aether_clouds_mid.png'],
  [SCENIC_EXT.skyCloudsNear, 'assets/external/scenic/sky_aether_clouds_near.png'],
];

export const SCENIC_EXT_SHEETS: ReadonlyArray<{
  readonly key: string;
  readonly path: string;
  readonly frameWidth: number;
  readonly frameHeight: number;
}> = [
  { key: SCENIC_EXT.wfBlue, path: 'assets/external/scenic/heo_waterfall_blue_48x48_8f.png', frameWidth: 48, frameHeight: 48 },
  { key: SCENIC_EXT.wfGlow, path: 'assets/external/scenic/heo_waterfall_glow_48x48_8f.png', frameWidth: 48, frameHeight: 48 },
  { key: SCENIC_EXT.millPropeller, path: 'assets/external/scenic/ninja_mill_propeller_64x64_4f.png', frameWidth: 64, frameHeight: 64 },
  { key: SCENIC_EXT.flagBlue, path: 'assets/external/scenic/ninja_flag_blue_16x16_4f.png', frameWidth: 16, frameHeight: 16 },
  { key: SCENIC_EXT.flagYellow, path: 'assets/external/scenic/ninja_flag_yellow_16x16_4f.png', frameWidth: 16, frameHeight: 16 },
  { key: SCENIC_EXT.flagRed, path: 'assets/external/scenic/ninja_flag_red_16x16_4f.png', frameWidth: 16, frameHeight: 16 },
  { key: SCENIC_EXT.plantSway, path: 'assets/external/scenic/ninja_plant_sway_16x16_4f.png', frameWidth: 16, frameHeight: 16 },
  { key: SCENIC_EXT.waterRipple, path: 'assets/external/scenic/ninja_water_ripples_16x16_4f.png', frameWidth: 16, frameHeight: 16 },
];

/** Clean interior & beveled border frames for cainos_stone_ground.png (256x256, verified against pixel grid). */
export const CAINOS_STONE_CLEAN_FRAMES: readonly ScenicRectFrame[] = [
  { name: 'st_clean_0', x: 32, y: 32, w: 32, h: 32 },
  { name: 'st_clean_1', x: 160, y: 32, w: 32, h: 32 },
  { name: 'st_clean_2', x: 192, y: 32, w: 32, h: 32 },
  { name: 'st_tl', x: 0, y: 0, w: 32, h: 32 },
  { name: 'st_t', x: 32, y: 0, w: 32, h: 32 },
  { name: 'st_tr', x: 64, y: 0, w: 32, h: 32 },
  { name: 'st_l', x: 0, y: 32, w: 32, h: 32 },
  { name: 'st_c', x: 32, y: 32, w: 32, h: 32 },
  { name: 'st_r', x: 64, y: 32, w: 32, h: 32 },
  { name: 'st_bl', x: 0, y: 64, w: 32, h: 32 },
  { name: 'st_b', x: 32, y: 64, w: 32, h: 32 },
  { name: 'st_br', x: 64, y: 64, w: 32, h: 32 },
];

/** Verified 16px-grid frames from Ninja Adventure TilesetNature.png (384x336). */
export const NINJA_NATURE_FRAMES: readonly ScenicRectFrame[] = [
  // Single trees (row 0, y=0, 32x32)
  { name: 'tree_green_round', x: 0, y: 0, w: 32, h: 32 },
  { name: 'tree_pine_green', x: 32, y: 0, w: 32, h: 32 },
  { name: 'tree_dead', x: 64, y: 0, w: 32, h: 32 },
  { name: 'tree_ancient', x: 96, y: 0, w: 32, h: 32 },
  { name: 'tree_snow_pine1', x: 128, y: 0, w: 32, h: 32 },
  { name: 'tree_snow_pine2', x: 160, y: 0, w: 32, h: 32 },
  { name: 'tree_snow_round', x: 192, y: 0, w: 32, h: 32 },
  { name: 'tree_sakura_sm', x: 224, y: 0, w: 32, h: 32 },
  { name: 'tree_autumn_sm', x: 256, y: 0, w: 32, h: 32 },
  { name: 'tree_moss_sm', x: 288, y: 0, w: 32, h: 32 },
  // Dense 3-tree clusters (y=32, 64x48)
  { name: 'cluster_pine', x: 0, y: 32, w: 64, h: 48 },
  { name: 'cluster_green', x: 64, y: 32, w: 64, h: 48 },
  { name: 'cluster_snow_round', x: 128, y: 32, w: 64, h: 48 },
  { name: 'cluster_sakura', x: 192, y: 32, w: 64, h: 48 },
  { name: 'cluster_lime', x: 256, y: 32, w: 64, h: 48 },
  { name: 'cluster_olive', x: 320, y: 32, w: 64, h: 48 },
  // Second cluster row (y=80, 64x48)
  { name: 'cluster_dead', x: 0, y: 80, w: 64, h: 48 },
  { name: 'cluster_snow_pine1', x: 64, y: 80, w: 64, h: 48 },
  { name: 'cluster_snow_pine2', x: 128, y: 80, w: 64, h: 48 },
  // Tall majestic trees (y=288, 48x48)
  { name: 'tall_sakura', x: 0, y: 288, w: 48, h: 48 },
  { name: 'tall_green', x: 48, y: 288, w: 48, h: 48 },
  { name: 'tall_snow', x: 96, y: 288, w: 48, h: 48 },
  { name: 'tall_autumn', x: 144, y: 288, w: 48, h: 48 },
  // Shrubs, flowers & bamboo
  { name: 'shrub_a', x: 16, y: 160, w: 16, h: 16 },
  { name: 'shrub_b', x: 32, y: 160, w: 16, h: 16 },
  { name: 'fern_a', x: 64, y: 160, w: 16, h: 16 },
  { name: 'fern_b', x: 128, y: 160, w: 16, h: 16 },
  { name: 'bamboo_tall', x: 176, y: 128, w: 16, h: 48 },
  { name: 'sunflower', x: 16, y: 176, w: 16, h: 16 },
  { name: 'clover', x: 32, y: 176, w: 16, h: 16 },
  { name: 'flower_red', x: 48, y: 176, w: 16, h: 16 },
  { name: 'daisy', x: 96, y: 176, w: 16, h: 16 },
  // Boulders, snow rocks & ice spikes
  { name: 'boulder_moss', x: 0, y: 192, w: 32, h: 32 },
  { name: 'boulder_snow', x: 32, y: 192, w: 32, h: 32 },
  { name: 'ice_shard', x: 64, y: 192, w: 16, h: 16 },
  { name: 'snow_pile', x: 80, y: 192, w: 16, h: 16 },
  { name: 'ice_spikes', x: 144, y: 192, w: 16, h: 16 },
  { name: 'snow_mound', x: 160, y: 192, w: 16, h: 16 },
  { name: 'snow_tuft', x: 128, y: 208, w: 16, h: 16 },
  { name: 'snow_tuft2', x: 144, y: 208, w: 16, h: 16 },
  // Crystal clusters (y=224, 16x16)
  { name: 'crystal_amber', x: 0, y: 224, w: 16, h: 16 },
  { name: 'crystal_cyan', x: 16, y: 224, w: 16, h: 16 },
  { name: 'crystal_violet', x: 32, y: 224, w: 16, h: 16 },
  { name: 'crystal_jade', x: 48, y: 224, w: 16, h: 16 },
  // Rocky cliff formations (grey slate, y=224..272)
  { name: 'rock_slate_sm', x: 240, y: 224, w: 32, h: 32 },
  { name: 'rock_slate_lg', x: 272, y: 224, w: 48, h: 48 },
  { name: 'rock_slate_tall', x: 336, y: 224, w: 32, h: 48 },
  { name: 'rock_slate_mid', x: 240, y: 256, w: 32, h: 32 },
  // Mossy log
  { name: 'log_moss', x: 192, y: 224, w: 16, h: 48 },
];

/** Verified 16px-grid frames from Ninja Adventure TilesetElement.png (256x240). */
export const NINJA_ELEMENT_FRAMES: readonly ScenicRectFrame[] = [
  { name: 'barrel', x: 16, y: 0, w: 16, h: 16 },
  { name: 'well_water', x: 80, y: 0, w: 16, h: 16 },
  { name: 'well_stone', x: 96, y: 16, w: 16, h: 16 },
  { name: 'well_roofed', x: 112, y: 16, w: 16, h: 32 },
  { name: 'sign_post', x: 0, y: 32, w: 16, h: 16 },
  { name: 'shrine_box', x: 16, y: 32, w: 16, h: 16 },
  { name: 'stele_a', x: 64, y: 32, w: 16, h: 16 },
  { name: 'stele_b', x: 80, y: 32, w: 16, h: 16 },
  { name: 'hay_bale', x: 128, y: 32, w: 16, h: 16 },
  { name: 'cart_empty', x: 0, y: 48, w: 32, h: 32 },
  { name: 'cart_sacks', x: 32, y: 48, w: 32, h: 32 },
  { name: 'crate_stack', x: 64, y: 48, w: 32, h: 32 },
  { name: 'lantern_tall', x: 96, y: 48, w: 16, h: 32 },
  { name: 'wheat_patch_sm', x: 192, y: 64, w: 16, h: 32 },
  { name: 'wheat_field', x: 208, y: 64, w: 48, h: 48 },
];

/** Verified 16px-grid frames from Ninja Adventure TilesetTemple.png (320x240). */
export const NINJA_TEMPLE_FRAMES: readonly ScenicRectFrame[] = [
  { name: 'pillar_tall', x: 0, y: 0, w: 16, h: 48 },
  { name: 'pillar_broken', x: 32, y: 0, w: 16, h: 48 },
  { name: 'medallion_gold', x: 80, y: 48, w: 48, h: 48 },
  { name: 'medallion_silver', x: 128, y: 48, w: 48, h: 48 },
  { name: 'arch_gate', x: 192, y: 128, w: 80, h: 48 },
  { name: 'statue_guardian', x: 16, y: 192, w: 32, h: 48 },
  { name: 'basin_water', x: 176, y: 192, w: 48, h: 48 },
  { name: 'rubble_lg', x: 192, y: 176, w: 16, h: 16 },
  { name: 'rubble_sm', x: 208, y: 176, w: 16, h: 16 },
  { name: 'tablet', x: 128, y: 208, w: 48, h: 32 },
  { name: 'stairs_stone', x: 32, y: 144, w: 48, h: 48 },
];

/** Verified 16px-grid frames from Ninja Adventure TilesetFloorDetail.png (256x80). */
export const NINJA_FLOORDETAIL_FRAMES: readonly ScenicRectFrame[] = [
  { name: 'leaf_orange', x: 16, y: 0, w: 16, h: 16 },
  { name: 'daisy_flat', x: 32, y: 0, w: 16, h: 16 },
  { name: 'pebbles_gold', x: 48, y: 0, w: 16, h: 16 },
  { name: 'pebbles_slate', x: 0, y: 16, w: 16, h: 16 },
  { name: 'snow_pebble', x: 160, y: 0, w: 16, h: 16 },
  { name: 'tuft_green_1', x: 0, y: 32, w: 16, h: 16 },
  { name: 'tuft_green_2', x: 48, y: 32, w: 16, h: 16 },
  { name: 'flower_patch_red', x: 80, y: 32, w: 16, h: 16 },
  { name: 'sprout_green', x: 96, y: 32, w: 16, h: 16 },
  { name: 'clover_green', x: 112, y: 32, w: 16, h: 16 },
  { name: 'tuft_snow_1', x: 0, y: 48, w: 16, h: 16 },
  { name: 'tuft_snow_2', x: 48, y: 48, w: 16, h: 16 },
  { name: 'flower_patch_snow', x: 80, y: 48, w: 16, h: 16 },
  { name: 'sprout_snow', x: 96, y: 48, w: 16, h: 16 },
];

/** Verified lotus / lily pad frame from Ninja Adventure TilesetWater.png (448x272). */
export const NINJA_WATER_FRAMES: readonly ScenicRectFrame[] = [
  { name: 'lily_pad', x: 160, y: 48, w: 16, h: 16 },
  { name: 'boat_wood', x: 416, y: 0, w: 32, h: 16 },
];

export function registerScenicAnimations(scene: Phaser.Scene): void {
  const mk = (animKey: string, texKey: string, end: number, frameRate: number): void => {
    if (scene.anims.exists(animKey) || !scene.textures.exists(texKey)) return;
    scene.anims.create({
      key: animKey,
      frames: scene.anims.generateFrameNumbers(texKey, { start: 0, end }),
      frameRate,
      repeat: -1,
    });
  };
  mk(SCENIC_ANIMS.wfBlue, SCENIC_EXT.wfBlue, 7, 10);
  mk(SCENIC_ANIMS.wfGlow, SCENIC_EXT.wfGlow, 7, 9);
  mk(SCENIC_ANIMS.millSpin, SCENIC_EXT.millPropeller, 3, 6);
  mk(SCENIC_ANIMS.flagBlue, SCENIC_EXT.flagBlue, 3, 7);
  mk(SCENIC_ANIMS.flagYellow, SCENIC_EXT.flagYellow, 3, 7);
  mk(SCENIC_ANIMS.flagRed, SCENIC_EXT.flagRed, 3, 7);
  mk(SCENIC_ANIMS.plantSway, SCENIC_EXT.plantSway, 3, 4);
  mk(SCENIC_ANIMS.waterRipple, SCENIC_EXT.waterRipple, 3, 4);
}
