import Phaser from 'phaser';

export const WAVE4_ASSET_KEYS = {
  blueCastle: 'w4_ts_blue_castle',
  blueMonastery: 'w4_ts_blue_monastery',
  blueBarracks: 'w4_ts_blue_barracks',
  blueTower: 'w4_ts_blue_tower',
  blueHouse1: 'w4_ts_blue_house1',
  blueHouse2: 'w4_ts_blue_house2',
  yellowHouse1: 'w4_ts_yellow_house1',
  yellowHouse2: 'w4_ts_yellow_house2',
  yellowHouse3: 'w4_ts_yellow_house3',
  yellowArchery: 'w4_ts_yellow_archery',
  yellowTower: 'w4_ts_yellow_tower',
  redTower: 'w4_ts_red_tower',
  redBarracks: 'w4_ts_red_barracks',
  hypnoProps: 'w4_hypno_props',
  gateArchway: 'w4_gate_archway',
  shrineAltar: 'w4_shrine_altar',
  lanternPost: 'w4_lantern_post',
  aetherCrystal: 'w4_aether_crystal',
  sacredWorldTree: 'w4_sacred_world_tree',
  arcaneObelisk: 'w4_arcane_obelisk',
  w5House1: 'w5_house_1',
  w5House2: 'w5_house_2',
  w5House3: 'w5_house_3',
  w5House4: 'w5_house_4',
  w5House5: 'w5_house_5',
  w5House6: 'w5_house_6',
  w5TreeOak1: 'w5_tree_oak_1',
  w5TreeOak2: 'w5_tree_oak_2',
  w5TreePine1: 'w5_tree_pine_1',
  w5TreePine2: 'w5_tree_pine_2',
  w5Furnace1: 'w5_furnace_1',
  w5Furnace2: 'w5_furnace_2',
  w5Anvil1: 'w5_anvil_1',
  w5Anvil2: 'w5_anvil_2',
  w5Workbench1: 'w5_workbench_1',
  w5Workbench2: 'w5_workbench_2',
  w5Bonfire1: 'w5_bonfire_1',
  w5Cooking1: 'w5_cooking_1',
  w5Sawmill: 'w5_sawmill',
  w5Bridge1: 'w5_bridge_1',
  w5Bridge2: 'w5_bridge_2',
  w5Bridge3: 'w5_bridge_3',
  w5Torch: 'w5_torch',
  w5Candle: 'w5_candle',
  guiPortraitFrame: 'gui_portrait_frame',
  guiPanelGold: 'gui_panel_gold',
  guiPanelCrimson: 'gui_panel_crimson',
} as const;

const WAVE4_IMAGES: ReadonlyArray<readonly [string, string]> = [
  [WAVE4_ASSET_KEYS.blueCastle, 'assets/wave4/ts_blue_castle.png'],
  [WAVE4_ASSET_KEYS.blueMonastery, 'assets/wave4/ts_blue_monastery.png'],
  [WAVE4_ASSET_KEYS.blueBarracks, 'assets/wave4/ts_blue_barracks.png'],
  [WAVE4_ASSET_KEYS.blueTower, 'assets/wave4/ts_blue_tower.png'],
  [WAVE4_ASSET_KEYS.blueHouse1, 'assets/wave4/ts_blue_house1.png'],
  [WAVE4_ASSET_KEYS.blueHouse2, 'assets/wave4/ts_blue_house2.png'],
  [WAVE4_ASSET_KEYS.yellowHouse1, 'assets/wave4/ts_yellow_house1.png'],
  [WAVE4_ASSET_KEYS.yellowHouse2, 'assets/wave4/ts_yellow_house2.png'],
  [WAVE4_ASSET_KEYS.yellowHouse3, 'assets/wave4/ts_yellow_house3.png'],
  [WAVE4_ASSET_KEYS.yellowArchery, 'assets/wave4/ts_yellow_archery.png'],
  [WAVE4_ASSET_KEYS.yellowTower, 'assets/wave4/ts_yellow_tower.png'],
  [WAVE4_ASSET_KEYS.redTower, 'assets/wave4/ts_red_tower.png'],
  [WAVE4_ASSET_KEYS.redBarracks, 'assets/wave4/ts_red_barracks.png'],
  [WAVE4_ASSET_KEYS.hypnoProps, 'assets/wave4/hypno_props.png'],
  [WAVE4_ASSET_KEYS.gateArchway, 'assets/generated/gate_archway.png'],
  [WAVE4_ASSET_KEYS.shrineAltar, 'assets/generated/shrine_altar.png'],
  [WAVE4_ASSET_KEYS.lanternPost, 'assets/generated/lantern_post.png'],
  [WAVE4_ASSET_KEYS.aetherCrystal, 'assets/generated/aether_crystal_spire.png'],
  [WAVE4_ASSET_KEYS.sacredWorldTree, 'assets/generated/sacred_world_tree.png'],
  [WAVE4_ASSET_KEYS.arcaneObelisk, 'assets/generated/arcane_rune_obelisk.png'],
  [WAVE4_ASSET_KEYS.w5House1, 'assets/wave5/w5_house_1.png'],
  [WAVE4_ASSET_KEYS.w5House2, 'assets/wave5/w5_house_2.png'],
  [WAVE4_ASSET_KEYS.w5House3, 'assets/wave5/w5_house_3.png'],
  [WAVE4_ASSET_KEYS.w5House4, 'assets/wave5/w5_house_4.png'],
  [WAVE4_ASSET_KEYS.w5House5, 'assets/wave5/w5_house_5.png'],
  [WAVE4_ASSET_KEYS.w5House6, 'assets/wave5/w5_house_6.png'],
  [WAVE4_ASSET_KEYS.w5TreeOak1, 'assets/wave5/w5_tree_oak_1.png'],
  [WAVE4_ASSET_KEYS.w5TreeOak2, 'assets/wave5/w5_tree_oak_2.png'],
  [WAVE4_ASSET_KEYS.w5TreePine1, 'assets/wave5/w5_tree_pine_1.png'],
  [WAVE4_ASSET_KEYS.w5TreePine2, 'assets/wave5/w5_tree_pine_2.png'],
  [WAVE4_ASSET_KEYS.w5Furnace1, 'assets/wave5/w5_furnace_1.png'],
  [WAVE4_ASSET_KEYS.w5Furnace2, 'assets/wave5/w5_furnace_2.png'],
  [WAVE4_ASSET_KEYS.w5Anvil1, 'assets/wave5/w5_anvil_1.png'],
  [WAVE4_ASSET_KEYS.w5Anvil2, 'assets/wave5/w5_anvil_2.png'],
  [WAVE4_ASSET_KEYS.w5Workbench1, 'assets/wave5/w5_workbench_1.png'],
  [WAVE4_ASSET_KEYS.w5Workbench2, 'assets/wave5/w5_workbench_2.png'],
  [WAVE4_ASSET_KEYS.w5Bonfire1, 'assets/wave5/w5_bonfire_1.png'],
  [WAVE4_ASSET_KEYS.w5Cooking1, 'assets/wave5/w5_cooking_1.png'],
  [WAVE4_ASSET_KEYS.w5Sawmill, 'assets/wave5/pc_sawmill.png'],
  [WAVE4_ASSET_KEYS.w5Bridge1, 'assets/wave5/w5_bridge_1.png'],
  [WAVE4_ASSET_KEYS.w5Bridge2, 'assets/wave5/w5_bridge_2.png'],
  [WAVE4_ASSET_KEYS.w5Bridge3, 'assets/wave5/w5_bridge_3.png'],
  [WAVE4_ASSET_KEYS.w5Torch, 'assets/wave5/pc_torch.png'],
  [WAVE4_ASSET_KEYS.w5Candle, 'assets/wave5/pc_candle.png'],
  [WAVE4_ASSET_KEYS.guiPortraitFrame, 'assets/gui/portrait_frame.png'],
  [WAVE4_ASSET_KEYS.guiPanelGold, 'assets/gui/panel_gold.png'],
  [WAVE4_ASSET_KEYS.guiPanelCrimson, 'assets/gui/panel_crimson.png'],
];

export function preloadWave4SettlementAssets(scene: Phaser.Scene): void {
  for (const [key, path] of WAVE4_IMAGES) {
    if (!scene.textures.exists(key)) {
      scene.load.image(key, path);
    }
  }
}

export function registerWave4NearestFilters(scene: Phaser.Scene): void {
  for (const [key] of WAVE4_IMAGES) {
    if (scene.textures.exists(key)) {
      scene.textures.get(key).setFilter(Phaser.Textures.FilterMode.NEAREST);
    }
  }
}
