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
