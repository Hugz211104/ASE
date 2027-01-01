export type EditorAssetCategory = 'buildings' | 'fantasy' | 'nature' | 'props' | 'poi';

export interface EditorAssetDef {
  readonly id: string;
  readonly category: EditorAssetCategory;
  readonly nameVi: string;
  readonly textureKey: string;
  readonly frame?: string;
  readonly defaultScale: number;
  readonly originY: number;
  readonly solidFootprint?: { readonly w: number; readonly h: number };
  readonly poiKind?: 'shrine' | 'camp' | 'elite_camp' | 'ore' | 'herb' | 'chest' | 'spawn' | 'magic_circle';
  readonly accentColor?: string;
}

// Keep pure string keys here so Node-environment Vitest tests never pull Phaser via manifest imports.
const K = {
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
  gateArchway: 'w4_gate_archway',
  shrineAltar: 'w4_shrine_altar',
  lanternPost: 'w4_lantern_post',
  aetherCrystal: 'w4_aether_crystal',
  sacredWorldTree: 'w4_sacred_world_tree',
  arcaneObelisk: 'w4_arcane_obelisk',
} as const;
const CP = 'w1_cainos_props';
const CS = 'w1_cainos_struct';
const ST = 'w1_stealthix_spring';
const HY = 'hf_hyptosis_castle_town';
const CAMP_TENT = 'twt_camp_tent';
const P = 'w1_cainos_plants';
const A = 'hf_ansimuz_town';

export const EDITOR_ASSET_CATEGORIES: ReadonlyArray<{ readonly id: EditorAssetCategory; readonly labelVi: string }> = [
  { id: 'buildings', labelVi: '🏰 Công Trình' },
  { id: 'fantasy', labelVi: '✨ Kỳ Quan' },
  { id: 'nature', labelVi: '🌲 Thiên Nhiên' },
  { id: 'props', labelVi: '🏮 Đạo Cụ' },
  { id: 'poi', labelVi: '⚔ Gameplay' },
];

export const EDITOR_ASSET_CATALOG: readonly EditorAssetDef[] = [
  // 1. BUILDINGS (Wave4 Medieval Villages & Castles)
  { id: 'blue_castle', category: 'buildings', nameVi: 'Lâu Đài Hoàng Gia', textureKey: K.blueCastle, defaultScale: 0.72, originY: 0.88, solidFootprint: { w: 5, h: 3 } },
  { id: 'blue_monastery', category: 'buildings', nameVi: 'Tu Viện Xanh', textureKey: K.blueMonastery, defaultScale: 0.7, originY: 0.88, solidFootprint: { w: 4, h: 3 } },
  { id: 'blue_barracks', category: 'buildings', nameVi: 'Doanh Trại Xanh', textureKey: K.blueBarracks, defaultScale: 0.72, originY: 0.88, solidFootprint: { w: 3, h: 2 } },
  { id: 'blue_tower', category: 'buildings', nameVi: 'Tháp Canh Xanh', textureKey: K.blueTower, defaultScale: 0.66, originY: 0.9, solidFootprint: { w: 2, h: 2 } },
  { id: 'blue_house1', category: 'buildings', nameVi: 'Nhà Thành Thị 1', textureKey: K.blueHouse1, defaultScale: 0.72, originY: 0.88, solidFootprint: { w: 3, h: 2 } },
  { id: 'blue_house2', category: 'buildings', nameVi: 'Nhà Thành Thị 2', textureKey: K.blueHouse2, defaultScale: 0.72, originY: 0.88, solidFootprint: { w: 3, h: 2 } },
  { id: 'yellow_house1', category: 'buildings', nameVi: 'Nhà Mái Tranh 1', textureKey: K.yellowHouse1, defaultScale: 0.72, originY: 0.88, solidFootprint: { w: 3, h: 2 } },
  { id: 'yellow_house2', category: 'buildings', nameVi: 'Nhà Mái Tranh 2', textureKey: K.yellowHouse2, defaultScale: 0.72, originY: 0.88, solidFootprint: { w: 3, h: 2 } },
  { id: 'yellow_house3', category: 'buildings', nameVi: 'Nhà Nông Trại', textureKey: K.yellowHouse3, defaultScale: 0.72, originY: 0.88, solidFootprint: { w: 3, h: 2 } },
  { id: 'yellow_archery', category: 'buildings', nameVi: 'Trại Cung Thủ', textureKey: K.yellowArchery, defaultScale: 0.68, originY: 0.88, solidFootprint: { w: 3, h: 2 } },
  { id: 'yellow_tower', category: 'buildings', nameVi: 'Tháp Gỗ Biên Ải', textureKey: K.yellowTower, defaultScale: 0.66, originY: 0.9, solidFootprint: { w: 2, h: 2 } },
  { id: 'red_barracks', category: 'buildings', nameVi: 'Pháo Đài Đỏ', textureKey: K.redBarracks, defaultScale: 0.74, originY: 0.88, solidFootprint: { w: 3, h: 2 } },
  { id: 'red_tower', category: 'buildings', nameVi: 'Tháp Canh Đỏ', textureKey: K.redTower, defaultScale: 0.66, originY: 0.9, solidFootprint: { w: 2, h: 2 } },
  { id: 'camp_tent', category: 'buildings', nameVi: 'Lều Thám Hiểm', textureKey: CAMP_TENT, defaultScale: 1.0, originY: 0.92, solidFootprint: { w: 2, h: 2 } },
  { id: 'hh_inn_day', category: 'buildings', nameVi: 'Thư Viện / Nhà Trọ', textureKey: 'hh_library_yellow_day', defaultScale: 1.0, originY: 0.9, solidFootprint: { w: 4, h: 3 } },
  { id: 'hh_guild_day', category: 'buildings', nameVi: 'Hội Mạo Hiểm', textureKey: 'hh_armory_green_day', defaultScale: 1.0, originY: 0.9, solidFootprint: { w: 4, h: 3 } },
  { id: 'hh_forge_day', category: 'buildings', nameVi: 'Lò Rèn Cổ Điển', textureKey: 'hh_blacksmith_day', defaultScale: 1.0, originY: 0.9, solidFootprint: { w: 3, h: 2 } },
  { id: 'hh_house_red', category: 'buildings', nameVi: 'Nhà Mái Đỏ', textureKey: 'hh_house_red_day', defaultScale: 1.0, originY: 0.9, solidFootprint: { w: 3, h: 2 } },
  { id: 'hh_studio_blue', category: 'buildings', nameVi: 'Xưởng Phép Xanh', textureKey: 'hh_art_studio_blue_day', defaultScale: 1.0, originY: 0.9, solidFootprint: { w: 3, h: 2 } },
  { id: 'hy_watchtower', category: 'buildings', nameVi: 'Tháp Canh Đá', textureKey: HY, frame: 'watchtower', defaultScale: 1.0, originY: 0.92, solidFootprint: { w: 3, h: 2 } },
  { id: 'hy_gate_arch', category: 'buildings', nameVi: 'Cổng Thành Đá', textureKey: HY, frame: 'gate_arch', defaultScale: 1.0, originY: 0.9 },
  { id: 'hy_gate_twin', category: 'buildings', nameVi: 'Cổng Thành Đôi', textureKey: HY, frame: 'gate_arch_twin', defaultScale: 1.0, originY: 0.9 },
  { id: 'hy_market', category: 'buildings', nameVi: 'Quầy Chợ Phiên', textureKey: HY, frame: 'market_stall', defaultScale: 1.0, originY: 0.92, solidFootprint: { w: 2, h: 1 } },
  { id: 'w5_house_1', category: 'buildings', nameVi: 'Nhà Cổ Lớn A', textureKey: 'w5_house_1', defaultScale: 0.85, originY: 0.9, solidFootprint: { w: 4, h: 2 } },
  { id: 'w5_house_2', category: 'buildings', nameVi: 'Nhà Cổ Lớn B', textureKey: 'w5_house_2', defaultScale: 0.85, originY: 0.9, solidFootprint: { w: 4, h: 2 } },
  { id: 'w5_house_3', category: 'buildings', nameVi: 'Nhà Cổ Lớn C', textureKey: 'w5_house_3', defaultScale: 0.85, originY: 0.9, solidFootprint: { w: 4, h: 2 } },
  { id: 'w5_house_4', category: 'buildings', nameVi: 'Nhà Làng Vừa A', textureKey: 'w5_house_4', defaultScale: 0.9, originY: 0.9, solidFootprint: { w: 3, h: 2 } },
  { id: 'w5_house_5', category: 'buildings', nameVi: 'Nhà Làng Vừa B', textureKey: 'w5_house_5', defaultScale: 0.9, originY: 0.9, solidFootprint: { w: 3, h: 2 } },
  { id: 'w5_house_6', category: 'buildings', nameVi: 'Nhà Làng Vừa C', textureKey: 'w5_house_6', defaultScale: 0.9, originY: 0.9, solidFootprint: { w: 3, h: 2 } },

  // 2. HIGH-FANTASY WONDERS (SAO / Shangri-La / Overlord / Log Horizon)
  { id: 'sacred_world_tree', category: 'fantasy', nameVi: 'Cổ Thụ Thế Giới', textureKey: K.sacredWorldTree, defaultScale: 1.35, originY: 0.82, solidFootprint: { w: 2, h: 2 } },
  { id: 'aether_crystal', category: 'fantasy', nameVi: 'Pha Lê Aether', textureKey: K.aetherCrystal, defaultScale: 1.0, originY: 0.82, solidFootprint: { w: 2, h: 1 } },
  { id: 'arcane_obelisk', category: 'fantasy', nameVi: 'Trụ Cổ Ngữ Bay', textureKey: K.arcaneObelisk, defaultScale: 0.95, originY: 0.8, solidFootprint: { w: 1, h: 1 } },
  { id: 'gate_archway', category: 'fantasy', nameVi: 'Cổng Vòm Đá Cổ', textureKey: K.gateArchway, defaultScale: 1.1, originY: 0.75 },
  { id: 'shrine_altar', category: 'fantasy', nameVi: 'Đền Thờ Cổ Đại', textureKey: K.shrineAltar, defaultScale: 1.0, originY: 0.72, solidFootprint: { w: 1, h: 1 } },
  { id: 'magic_circle', category: 'fantasy', nameVi: 'Pháp Trận Xoay', textureKey: K.arcaneObelisk, defaultScale: 1.0, originY: 0.5, poiKind: 'magic_circle', accentColor: '#38bdf8' },
  { id: 'goddess_statue', category: 'fantasy', nameVi: 'Tượng Nữ Thần', textureKey: CP, frame: 'goddess_statue', defaultScale: 1.0, originY: 0.95, solidFootprint: { w: 1, h: 1 } },
  { id: 'arch_mossy', category: 'fantasy', nameVi: 'Vòm Đá Rêu', textureKey: CS, frame: 'arch_mossy', defaultScale: 1.0, originY: 0.95 },
  { id: 'arch_stone', category: 'fantasy', nameVi: 'Vòm Đá Cổ', textureKey: CS, frame: 'arch_stone', defaultScale: 1.0, originY: 0.95 },
  { id: 'rune_altar', category: 'fantasy', nameVi: 'Bệ Đá Cổ Ngữ', textureKey: CP, frame: 'rune_altar', defaultScale: 1.0, originY: 0.85, solidFootprint: { w: 2, h: 1 } },
  { id: 'rune_pillar_tall', category: 'fantasy', nameVi: 'Cột Cổ Ngữ Cao', textureKey: CP, frame: 'rune_pillar_tall', defaultScale: 1.0, originY: 0.95, solidFootprint: { w: 1, h: 1 } },
  { id: 'rune_stone', category: 'fantasy', nameVi: 'Đá Khắc Rune', textureKey: CP, frame: 'rune_stone', defaultScale: 1.0, originY: 0.95, solidFootprint: { w: 1, h: 1 } },
  { id: 'hy_statue', category: 'fantasy', nameVi: 'Tượng Hiệp Sĩ', textureKey: HY, frame: 'statue', defaultScale: 1.0, originY: 0.95, solidFootprint: { w: 1, h: 1 } },
  { id: 'hy_fountain', category: 'fantasy', nameVi: 'Đài Phun Nước', textureKey: HY, frame: 'fountain', defaultScale: 1.0, originY: 0.88, solidFootprint: { w: 2, h: 2 } },

  // 3. NATURE & TREES
  { id: 'oak_large_1', category: 'nature', nameVi: 'Cây Sồi Lớn 1', textureKey: P, frame: 'oak_large_1', defaultScale: 1.0, originY: 0.95, solidFootprint: { w: 1, h: 1 } },
  { id: 'oak_large_2', category: 'nature', nameVi: 'Cây Sồi Lớn 2', textureKey: P, frame: 'oak_large_2', defaultScale: 1.0, originY: 0.95, solidFootprint: { w: 1, h: 1 } },
  { id: 'oak_med_3', category: 'nature', nameVi: 'Cây Sồi Vừa', textureKey: P, frame: 'oak_med_3', defaultScale: 1.0, originY: 0.95, solidFootprint: { w: 1, h: 1 } },
  { id: 'pine_single', category: 'nature', nameVi: 'Cây Thông Cao', textureKey: A, frame: 'pine_single', defaultScale: 2.0, originY: 0.95, solidFootprint: { w: 1, h: 1 } },
  { id: 'bush_1', category: 'nature', nameVi: 'Bụi Hoa Xanh', textureKey: P, frame: 'bush_1', defaultScale: 1.0, originY: 0.95 },
  { id: 'boulder_large', category: 'nature', nameVi: 'Tảng Đá Lớn', textureKey: CP, frame: 'boulder_large', defaultScale: 1.0, originY: 0.9, solidFootprint: { w: 2, h: 1 } },
  { id: 'fallen_log', category: 'nature', nameVi: 'Khúc Gỗ Đổ', textureKey: ST, frame: 'fallen_log', defaultScale: 1.0, originY: 0.9 },
  { id: 'bridge_stone', category: 'nature', nameVi: 'Cầu Đá Cổ', textureKey: CS, frame: 'bridge_stone', defaultScale: 1.0, originY: 0.9 },
  { id: 'stairs_mossy', category: 'nature', nameVi: 'Bậc Thang Rêu', textureKey: CS, frame: 'stairs_mossy', defaultScale: 1.0, originY: 0.9 },
  { id: 'st_pine', category: 'nature', nameVi: 'Thông Rừng', textureKey: ST, frame: 'pine_tree', defaultScale: 1.2, originY: 0.95, solidFootprint: { w: 1, h: 1 } },
  { id: 'st_shrub', category: 'nature', nameVi: 'Bụi Cây Nón', textureKey: ST, frame: 'shrub_cone', defaultScale: 1.0, originY: 0.92 },
  { id: 'st_mushroom', category: 'nature', nameVi: 'Nấm Đỏ Rừng', textureKey: ST, frame: 'mushroom_red', defaultScale: 1.0, originY: 0.9 },
  { id: 'hy_waterfall', category: 'nature', nameVi: 'Thác Nước Cao', textureKey: HY, frame: 'waterfall_tall', defaultScale: 1.0, originY: 0.95 },
  { id: 'w5_tree_oak_1', category: 'nature', nameVi: 'Đại Thụ Xanh A', textureKey: 'w5_tree_oak_1', defaultScale: 0.95, originY: 0.92, solidFootprint: { w: 1, h: 1 } },
  { id: 'w5_tree_oak_2', category: 'nature', nameVi: 'Đại Thụ Xanh B', textureKey: 'w5_tree_oak_2', defaultScale: 0.95, originY: 0.92, solidFootprint: { w: 1, h: 1 } },
  { id: 'w5_tree_pine_1', category: 'nature', nameVi: 'Thông Cao Nguyên A', textureKey: 'w5_tree_pine_1', defaultScale: 0.95, originY: 0.92, solidFootprint: { w: 1, h: 1 } },
  { id: 'w5_tree_pine_2', category: 'nature', nameVi: 'Thông Cao Nguyên B', textureKey: 'w5_tree_pine_2', defaultScale: 0.95, originY: 0.92, solidFootprint: { w: 1, h: 1 } },
  { id: 'w5_bridge_1', category: 'nature', nameVi: 'Cầu Đá Ngang A', textureKey: 'w5_bridge_1', defaultScale: 0.95, originY: 0.65 },
  { id: 'w5_bridge_2', category: 'nature', nameVi: 'Cầu Gỗ Ngang B', textureKey: 'w5_bridge_2', defaultScale: 0.95, originY: 0.65 },
  { id: 'w5_bridge_3', category: 'nature', nameVi: 'Cầu Dây Nhỏ C', textureKey: 'w5_bridge_3', defaultScale: 0.95, originY: 0.65 },

  // 4. PROPS & LIGHTS
  { id: 'lantern_post', category: 'props', nameVi: 'Trụ Đèn Đường', textureKey: K.lanternPost, defaultScale: 1.0, originY: 0.88 },
  { id: 'stone_bench', category: 'props', nameVi: 'Ghế Đá', textureKey: CP, frame: 'stone_bench', defaultScale: 1.0, originY: 0.9 },
  { id: 'ruined_well', category: 'props', nameVi: 'Giếng Cổ', textureKey: CP, frame: 'ruined_well', defaultScale: 1.0, originY: 0.9, solidFootprint: { w: 1, h: 1 } },
  { id: 'pillar_intact', category: 'props', nameVi: 'Cột Đá Nguyên', textureKey: CP, frame: 'pillar_intact', defaultScale: 1.0, originY: 0.95, solidFootprint: { w: 1, h: 1 } },
  { id: 'pillar_ruined', category: 'props', nameVi: 'Cột Đá Vỡ', textureKey: CP, frame: 'pillar_ruined', defaultScale: 1.0, originY: 0.95, solidFootprint: { w: 1, h: 1 } },
  { id: 'crate_tall', category: 'props', nameVi: 'Thùng Gỗ', textureKey: CP, frame: 'crate_tall', defaultScale: 1.0, originY: 0.95, solidFootprint: { w: 1, h: 1 } },
  { id: 'barrel_wood', category: 'props', nameVi: 'Thùng Rượu', textureKey: CP, frame: 'barrel_wood', defaultScale: 1.0, originY: 0.95, solidFootprint: { w: 1, h: 1 } },
  { id: 'sign_board', category: 'props', nameVi: 'Bảng Thông Báo', textureKey: ST, frame: 'sign_board', defaultScale: 1.0, originY: 0.95 },
  { id: 'sign_east', category: 'props', nameVi: 'Biển Chỉ Đông', textureKey: CP, frame: 'sign_east', defaultScale: 1.0, originY: 0.95 },
  { id: 'sign_west', category: 'props', nameVi: 'Biển Chỉ Tây', textureKey: CP, frame: 'sign_west', defaultScale: 1.0, originY: 0.95 },
  { id: 'hy_lamp', category: 'props', nameVi: 'Đèn Thành Phố', textureKey: HY, frame: 'street_lamp', defaultScale: 1.0, originY: 0.95 },
  { id: 'hy_banner_blue', category: 'props', nameVi: 'Cờ Hoàng Gia', textureKey: HY, frame: 'banner_blue', defaultScale: 1.0, originY: 0.95 },
  { id: 'hy_banner_red', category: 'props', nameVi: 'Cờ Chiến Trận', textureKey: HY, frame: 'banner_red', defaultScale: 1.0, originY: 0.95 },
  { id: 'hy_well', category: 'props', nameVi: 'Giếng Đá Lớn', textureKey: HY, frame: 'stone_well', defaultScale: 1.0, originY: 0.9, solidFootprint: { w: 2, h: 1 } },
  { id: 'hy_anvil', category: 'props', nameVi: 'Đe Thợ Rèn', textureKey: HY, frame: 'anvil', defaultScale: 1.0, originY: 0.9, solidFootprint: { w: 1, h: 1 } },
  { id: 'hy_ore_crates', category: 'props', nameVi: 'Hòm Quặng', textureKey: HY, frame: 'ore_crates', defaultScale: 1.0, originY: 0.9 },
  { id: 'hy_apple_bin', category: 'props', nameVi: 'Thùng Táo', textureKey: HY, frame: 'apple_bin', defaultScale: 1.0, originY: 0.9 },
  { id: 'hy_gold_bin', category: 'props', nameVi: 'Thùng Vàng', textureKey: HY, frame: 'gold_bin', defaultScale: 1.0, originY: 0.9 },
  { id: 'w5_furnace_1', category: 'props', nameVi: 'Lò Luyện Kim A', textureKey: 'w5_furnace_1', defaultScale: 0.72, originY: 0.9, solidFootprint: { w: 2, h: 1 } },
  { id: 'w5_furnace_2', category: 'props', nameVi: 'Lò Luyện Kim B', textureKey: 'w5_furnace_2', defaultScale: 0.72, originY: 0.9, solidFootprint: { w: 2, h: 1 } },
  { id: 'w5_anvil_1', category: 'props', nameVi: 'Quầy Đe Rèn A', textureKey: 'w5_anvil_1', defaultScale: 0.72, originY: 0.9, solidFootprint: { w: 2, h: 1 } },
  { id: 'w5_anvil_2', category: 'props', nameVi: 'Quầy Đe Rèn B', textureKey: 'w5_anvil_2', defaultScale: 0.72, originY: 0.9, solidFootprint: { w: 1, h: 1 } },
  { id: 'w5_workbench_1', category: 'props', nameVi: 'Bàn Chế Tạo A', textureKey: 'w5_workbench_1', defaultScale: 0.78, originY: 0.9, solidFootprint: { w: 2, h: 1 } },
  { id: 'w5_workbench_2', category: 'props', nameVi: 'Bàn Chế Tạo B', textureKey: 'w5_workbench_2', defaultScale: 0.78, originY: 0.9, solidFootprint: { w: 2, h: 1 } },
  { id: 'w5_bonfire_1', category: 'props', nameVi: 'Lửa Trại Đá', textureKey: 'w5_bonfire_1', defaultScale: 1.15, originY: 0.85 },
  { id: 'w5_cooking_1', category: 'props', nameVi: 'Quầy Nấu Ăn', textureKey: 'w5_cooking_1', defaultScale: 0.8, originY: 0.9, solidFootprint: { w: 2, h: 1 } },
  { id: 'w5_sawmill', category: 'props', nameVi: 'Xưởng Cưa Gỗ', textureKey: 'w5_sawmill', defaultScale: 1.1, originY: 0.9, solidFootprint: { w: 1, h: 1 } },
  { id: 'w5_torch', category: 'props', nameVi: 'Đuốc Tường', textureKey: 'w5_torch', defaultScale: 1.4, originY: 0.9 },
  { id: 'w5_candle', category: 'props', nameVi: 'Nến Cổ Đại', textureKey: 'w5_candle', defaultScale: 1.5, originY: 0.9 },

  // 5. GAMEPLAY POIs
  { id: 'poi_shrine', category: 'poi', nameVi: 'Đền Buff [F]', textureKey: K.shrineAltar, defaultScale: 0.9, originY: 0.72, poiKind: 'shrine', accentColor: '#34d399' },
  { id: 'poi_camp', category: 'poi', nameVi: 'Trại Quái Thường', textureKey: K.redTower, defaultScale: 0.45, originY: 0.8, poiKind: 'camp', accentColor: '#f87171' },
  { id: 'poi_elite_camp', category: 'poi', nameVi: 'Trại Quái Tinh Anh', textureKey: K.redBarracks, defaultScale: 0.45, originY: 0.8, poiKind: 'elite_camp', accentColor: '#facc15' },
  { id: 'poi_ore', category: 'poi', nameVi: 'Mạch Quặng', textureKey: K.aetherCrystal, defaultScale: 0.55, originY: 0.75, poiKind: 'ore', accentColor: '#60a5fa' },
  { id: 'poi_herb', category: 'poi', nameVi: 'Thảo Dược', textureKey: P, frame: 'bush_1', defaultScale: 0.9, originY: 0.85, poiKind: 'herb', accentColor: '#4ade80' },
  { id: 'poi_chest', category: 'poi', nameVi: 'Rương Báu', textureKey: CP, frame: 'chest_wood', defaultScale: 1.0, originY: 0.85, poiKind: 'chest', accentColor: '#fbbf24' },
];

export const EDITOR_ASSET_MAP: ReadonlyMap<string, EditorAssetDef> = new Map(
  EDITOR_ASSET_CATALOG.map((item) => [item.id, item]),
);
