import { DEEPWOOD_AREAS } from '../config/emeraldDeepwoodLayout';
import { HAVENFALL_DISTRICTS } from '../config/havenfallLayout';
import { WORLD_CONFIG } from '../config/worldConfig';
import { REGION_IDS, type RegionDefinition } from './RegionTypes';

/**
 * Deterministic 32-bit FNV-1a hash deriving a stable non-zero Region seed
 * from (worldSeed, stableRegionId). Identical inputs always yield identical output.
 */
export function deriveRegionSeed(worldSeed: number, regionId: string): number {
  const input = `${Math.trunc(worldSeed) >>> 0}::${regionId}`;
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash === 0 ? 1 : hash;
}

const LEGACY_REGION_ALIASES: Readonly<Record<string, string>> = {
  TOWN: REGION_IDS.havenfall,
  town: REGION_IDS.havenfall,
  havenfall_town: REGION_IDS.havenfall,
  FIELD_1: REGION_IDS.emeraldDeepwood,
  field_1: REGION_IDS.emeraldDeepwood,
  emerald_forest: REGION_IDS.emeraldDeepwood,
  wolf_hollow: REGION_IDS.whisperingGlade,
  orc_steppes: REGION_IDS.ironFoothills,
};

function makeFieldEntryPoints(southTarget: string, northTarget: string) {
  return [
    { id: 'south_gate', tx: WORLD_CONFIG.field.southGate.tx, ty: WORLD_CONFIG.field.southGate.ty, targetRegionId: southTarget },
    { id: 'north_gate', tx: WORLD_CONFIG.field.northBossGate.tx, ty: WORLD_CONFIG.field.northBossGate.ty, targetRegionId: northTarget },
  ] as const;
}

/**
 * 10-region Overworld progression with gradual climate continuity (zero desert<->snow whiplash):
 * Village 1 (Havenfall, walled stone town)
 *   <-> [3 maps] Emerald Deepwood <-> Whispering Glade <-> Bramble Ridge
 *   <-> Village 2 (Timberbrook, wooden palisade farm village)
 *   <-> [4 maps] Amber Meadows <-> Stonebrook Crossing <-> Iron Foothills <-> King's Causeway
 *   <-> Grand City (Ironhaven Citadel, 38x30 royal stone metropolis)
 */
export const DEFAULT_REGIONS: readonly RegionDefinition[] = [
  {
    id: REGION_IDS.havenfall,
    name: 'Havenfall',
    zone: 'TOWN',
    floor: 1,
    biome: 'emerald_forest',
    cols: WORLD_CONFIG.town.cols,
    rows: WORLD_CONFIG.town.rows,
    recommendedLevel: 1,
    defaultSeedSalt: 'havenfall_v1',
    neighborRegionIds: [REGION_IDS.emeraldDeepwood, REGION_IDS.sakuraValley],
    entryPoints: [
      { id: 'center', tx: WORLD_CONFIG.town.spawnCenter.tx, ty: WORLD_CONFIG.town.spawnCenter.ty },
      { id: 'north_gate', tx: WORLD_CONFIG.town.spawnFromNorth.tx, ty: WORLD_CONFIG.town.spawnFromNorth.ty, targetRegionId: REGION_IDS.emeraldDeepwood },
    ],
    pois: HAVENFALL_DISTRICTS.map((d) => ({
      id: `havenfall:${d.id}`,
      name: d.name,
      tx: d.tx,
      ty: d.ty,
      discoveryRadiusTiles: 4,
    })),
    mapGenerator: 'handcrafted_town',
  },
  // --- 3 connecting maps: Havenfall <-> Timberbrook ---
  {
    id: REGION_IDS.emeraldDeepwood,
    name: 'Emerald Deepwood',
    zone: 'FIELD',
    floor: 1,
    biome: 'emerald_forest',
    cols: WORLD_CONFIG.field.cols,
    rows: WORLD_CONFIG.field.rows,
    recommendedLevel: 1,
    defaultSeedSalt: 'emerald_deepwood_v1',
    neighborRegionIds: [REGION_IDS.havenfall, REGION_IDS.whisperingGlade],
    entryPoints: makeFieldEntryPoints(REGION_IDS.havenfall, REGION_IDS.whisperingGlade),
    pois: DEEPWOOD_AREAS.map((a) => ({
      id: `deepwood:${a.id}`,
      name: a.name,
      tx: a.center.x,
      ty: a.center.y,
      discoveryRadiusTiles: a.radiusTiles,
    })),
    mapGenerator: 'hybrid_emerald_deepwood',
  },
  {
    id: REGION_IDS.whisperingGlade,
    name: 'Whispering Glade',
    zone: 'FIELD',
    floor: 2,
    biome: 'emerald_forest',
    cols: WORLD_CONFIG.field.cols,
    rows: WORLD_CONFIG.field.rows,
    recommendedLevel: 3,
    defaultSeedSalt: 'whispering_glade_v1',
    neighborRegionIds: [REGION_IDS.emeraldDeepwood, REGION_IDS.brambleRidge],
    entryPoints: makeFieldEntryPoints(REGION_IDS.emeraldDeepwood, REGION_IDS.brambleRidge),
    pois: [
      { id: 'glade:wolf_den', name: 'Hang Sói Sương Sớm', tx: 22, ty: 38, discoveryRadiusTiles: 5 },
      { id: 'glade:viper_brook', name: 'Suối Rắn Độc', tx: 42, ty: 24, discoveryRadiusTiles: 5 },
    ],
    mapGenerator: 'procedural_field',
  },
  {
    id: REGION_IDS.brambleRidge,
    name: 'Bramble Ridge',
    zone: 'FIELD',
    floor: 3,
    biome: 'emerald_forest',
    cols: WORLD_CONFIG.field.cols,
    rows: WORLD_CONFIG.field.rows,
    recommendedLevel: 5,
    defaultSeedSalt: 'bramble_ridge_v1',
    neighborRegionIds: [REGION_IDS.whisperingGlade, REGION_IDS.timberbrook],
    entryPoints: makeFieldEntryPoints(REGION_IDS.whisperingGlade, REGION_IDS.timberbrook),
    pois: [
      { id: 'bramble:watchpost', name: 'Trạm Gác Gỗ Đồi Gai', tx: 32, ty: 32, discoveryRadiusTiles: 5 },
      { id: 'bramble:centipede_hollow', name: 'Ổ Rết Cổ Thụ', tx: 46, ty: 18, discoveryRadiusTiles: 5 },
    ],
    mapGenerator: 'procedural_field',
  },
  // --- Village 2: Timberbrook (Wooden Palisade Farm Village) ---
  {
    id: REGION_IDS.timberbrook,
    name: 'Timberbrook',
    zone: 'TOWN',
    floor: 4,
    biome: 'emerald_forest',
    cols: WORLD_CONFIG.town.cols,
    rows: WORLD_CONFIG.town.rows,
    recommendedLevel: 5,
    defaultSeedSalt: 'timberbrook_v1',
    neighborRegionIds: [REGION_IDS.brambleRidge, REGION_IDS.amberMeadows],
    entryPoints: [
      { id: 'south_gate', tx: 15, ty: 21, targetRegionId: REGION_IDS.brambleRidge },
      { id: 'north_gate', tx: 15, ty: 3, targetRegionId: REGION_IDS.amberMeadows },
    ],
    pois: [
      { id: 'timberbrook:campfire_square', name: 'Quảng Trường Lửa Trại', tx: 15, ty: 12, discoveryRadiusTiles: 4 },
      { id: 'timberbrook:ranger_lodge', name: 'Nhà Kiểm Lâm Gỗ', tx: 23, ty: 6, discoveryRadiusTiles: 4 },
      { id: 'timberbrook:pasture', name: 'Đồng Cỏ Nông Trại', tx: 6, ty: 18, discoveryRadiusTiles: 4 },
    ],
    mapGenerator: 'handcrafted_town',
  },
  // --- 4 connecting maps: Timberbrook <-> Ironhaven Citadel ---
  {
    id: REGION_IDS.amberMeadows,
    name: 'Amber Meadows',
    zone: 'FIELD',
    floor: 4,
    biome: 'emerald_forest',
    cols: WORLD_CONFIG.field.cols,
    rows: WORLD_CONFIG.field.rows,
    recommendedLevel: 7,
    defaultSeedSalt: 'amber_meadows_v1',
    neighborRegionIds: [REGION_IDS.timberbrook, REGION_IDS.stonebrookCrossing],
    entryPoints: makeFieldEntryPoints(REGION_IDS.timberbrook, REGION_IDS.stonebrookCrossing),
    pois: [
      { id: 'amber:golden_field', name: 'Cánh Đồng Lúa Vàng', tx: 26, ty: 36, discoveryRadiusTiles: 5 },
      { id: 'amber:wolf_trail', name: 'Đường Mòn Bầy Sói', tx: 42, ty: 20, discoveryRadiusTiles: 5 },
    ],
    mapGenerator: 'procedural_field',
  },
  {
    id: REGION_IDS.stonebrookCrossing,
    name: 'Stonebrook Crossing',
    zone: 'FIELD',
    floor: 5,
    biome: 'azure_coast',
    cols: WORLD_CONFIG.field.cols,
    rows: WORLD_CONFIG.field.rows,
    recommendedLevel: 9,
    defaultSeedSalt: 'stonebrook_crossing_v1',
    neighborRegionIds: [REGION_IDS.amberMeadows, REGION_IDS.ironFoothills],
    entryPoints: makeFieldEntryPoints(REGION_IDS.amberMeadows, REGION_IDS.ironFoothills),
    pois: [
      { id: 'stonebrook:bridge', name: 'Cầu Đá Sông Xanh', tx: 32, ty: 34, discoveryRadiusTiles: 5 },
      { id: 'stonebrook:ruined_pier', name: 'Bến Đá Cổ', tx: 18, ty: 22, discoveryRadiusTiles: 5 },
    ],
    mapGenerator: 'procedural_field',
  },
  {
    id: REGION_IDS.ironFoothills,
    name: 'Iron Foothills',
    zone: 'FIELD',
    floor: 6,
    biome: 'ashen_ruins',
    cols: WORLD_CONFIG.field.cols,
    rows: WORLD_CONFIG.field.rows,
    recommendedLevel: 11,
    defaultSeedSalt: 'iron_foothills_v1',
    neighborRegionIds: [REGION_IDS.stonebrookCrossing, REGION_IDS.kingsCauseway],
    entryPoints: makeFieldEntryPoints(REGION_IDS.stonebrookCrossing, REGION_IDS.kingsCauseway),
    pois: [
      { id: 'iron_hills:orc_outpost', name: 'Tiền Đồn Orc', tx: 32, ty: 30, discoveryRadiusTiles: 6 },
      { id: 'iron_hills:mine_shaft', name: 'Hầm Mỏ Quặng Sắt', tx: 46, ty: 18, discoveryRadiusTiles: 5 },
    ],
    mapGenerator: 'procedural_field',
  },
  {
    id: REGION_IDS.kingsCauseway,
    name: "King's Causeway",
    zone: 'FIELD',
    floor: 7,
    biome: 'ashen_ruins',
    cols: WORLD_CONFIG.field.cols,
    rows: WORLD_CONFIG.field.rows,
    recommendedLevel: 13,
    defaultSeedSalt: 'kings_causeway_v1',
    neighborRegionIds: [REGION_IDS.ironFoothills, REGION_IDS.ironhaven],
    entryPoints: makeFieldEntryPoints(REGION_IDS.ironFoothills, REGION_IDS.ironhaven),
    pois: [
      { id: 'causeway:royal_gate', name: 'Trạm Kiểm Soát Hoàng Gia', tx: 32, ty: 18, discoveryRadiusTiles: 5 },
    ],
    mapGenerator: 'procedural_field',
  },
  // --- Grand City: Ironhaven Citadel (38x30 Royal Stone Metropolis) ---
  {
    id: REGION_IDS.ironhaven,
    name: 'Ironhaven Citadel',
    zone: 'TOWN',
    floor: 8,
    biome: 'emerald_forest',
    cols: 38,
    rows: 30,
    recommendedLevel: 14,
    defaultSeedSalt: 'ironhaven_citadel_v1',
    neighborRegionIds: [REGION_IDS.kingsCauseway],
    entryPoints: [
      { id: 'center', tx: 19, ty: 17 },
      { id: 'south_gate', tx: 19, ty: 27, targetRegionId: REGION_IDS.kingsCauseway },
    ],
    pois: [
      { id: 'ironhaven:grand_citadel', name: 'Thành Trì Hoàng Gia', tx: 19, ty: 7, discoveryRadiusTiles: 5 },
      { id: 'ironhaven:cathedral', name: 'Đại Thánh Đường', tx: 9, ty: 9, discoveryRadiusTiles: 4 },
      { id: 'ironhaven:barracks', name: 'Doanh Trại Kỵ Sĩ', tx: 29, ty: 9, discoveryRadiusTiles: 4 },
      { id: 'ironhaven:grand_market', name: 'Đại Lộ Thương Nhân', tx: 19, ty: 21, discoveryRadiusTiles: 5 },
    ],
    mapGenerator: 'handcrafted_town',
  },
  // --- West-branch Scenic Regions (T11..T15) looping from Havenfall -> Emerald Deepwood ---
  {
    id: REGION_IDS.sakuraValley,
    name: 'Thung Lũng Anh Đào',
    zone: 'FIELD',
    floor: 11,
    biome: 'emerald_forest',
    cols: 64,
    rows: 40,
    recommendedLevel: 1,
    defaultSeedSalt: 'sakura_valley_v1',
    neighborRegionIds: [REGION_IDS.havenfall, REGION_IDS.frostveilHighlands],
    entryPoints: [
      { id: 'west_gate', tx: 5, ty: 29, targetRegionId: REGION_IDS.havenfall },
      { id: 'east_gate', tx: 58, ty: 29, targetRegionId: REGION_IDS.frostveilHighlands },
    ],
    pois: [
      { id: 'sakura:pagoda', name: 'Trà Quán Bảo Tháp', tx: 32, ty: 9, discoveryRadiusTiles: 6 },
      { id: 'sakura:temple', name: 'Đền Tượng Cổ Tây Bắc', tx: 11, ty: 8, discoveryRadiusTiles: 6 },
      { id: 'sakura:village', name: 'Làng Trà Đông Bắc', tx: 52, ty: 9, discoveryRadiusTiles: 6 },
    ],
    mapGenerator: 'procedural_field',
  },
  {
    id: REGION_IDS.frostveilHighlands,
    name: 'Cao Nguyên Frostveil',
    zone: 'FIELD',
    floor: 12,
    biome: 'emerald_forest',
    cols: 64,
    rows: 40,
    recommendedLevel: 2,
    defaultSeedSalt: 'frostveil_highlands_v1',
    neighborRegionIds: [REGION_IDS.sakuraValley, REGION_IDS.goldenwindPlains],
    entryPoints: [
      { id: 'west_gate', tx: 5, ty: 18, targetRegionId: REGION_IDS.sakuraValley },
      { id: 'east_gate', tx: 58, ty: 18, targetRegionId: REGION_IDS.goldenwindPlains },
    ],
    pois: [
      { id: 'frostveil:cabin', name: 'Nhà Gỗ Lò Sưởi Tuyết', tx: 16, ty: 12, discoveryRadiusTiles: 6 },
      { id: 'frostveil:tower', name: 'Tháp Canh Băng Giá', tx: 49, ty: 12, discoveryRadiusTiles: 6 },
      { id: 'frostveil:lake', name: 'Hồ Gương Đóng Băng', tx: 32, ty: 28, discoveryRadiusTiles: 6 },
    ],
    mapGenerator: 'procedural_field',
  },
  {
    id: REGION_IDS.goldenwindPlains,
    name: 'Đồng Cỏ Gió Vàng',
    zone: 'FIELD',
    floor: 13,
    biome: 'emerald_forest',
    cols: 64,
    rows: 40,
    recommendedLevel: 3,
    defaultSeedSalt: 'goldenwind_plains_v1',
    neighborRegionIds: [REGION_IDS.frostveilHighlands, REGION_IDS.luminaraGrove],
    entryPoints: [
      { id: 'west_gate', tx: 5, ty: 20, targetRegionId: REGION_IDS.frostveilHighlands },
      { id: 'east_gate', tx: 58, ty: 20, targetRegionId: REGION_IDS.luminaraGrove },
    ],
    pois: [
      { id: 'goldenwind:windmill', name: 'Đồi Cối Xay Gió', tx: 15, ty: 10, discoveryRadiusTiles: 6 },
      { id: 'goldenwind:farm', name: 'Nông Trại Mùa Thu', tx: 47, ty: 10, discoveryRadiusTiles: 6 },
      { id: 'goldenwind:shrine', name: 'Đồi Tượng Tây Nam', tx: 12, ty: 31, discoveryRadiusTiles: 6 },
    ],
    mapGenerator: 'procedural_field',
  },
  {
    id: REGION_IDS.luminaraGrove,
    name: 'Rừng Linh Mộc Luminara',
    zone: 'FIELD',
    floor: 14,
    biome: 'emerald_forest',
    cols: 64,
    rows: 40,
    recommendedLevel: 4,
    defaultSeedSalt: 'luminara_grove_v1',
    neighborRegionIds: [REGION_IDS.goldenwindPlains, REGION_IDS.aetherfall],
    entryPoints: [
      { id: 'west_gate', tx: 5, ty: 21, targetRegionId: REGION_IDS.goldenwindPlains },
      { id: 'east_gate', tx: 58, ty: 21, targetRegionId: REGION_IDS.aetherfall },
    ],
    pois: [
      { id: 'luminara:world_tree', name: 'Cổ Thụ Thánh Đảo', tx: 32, ty: 22, discoveryRadiusTiles: 6 },
      { id: 'luminara:ruins', name: 'Phế Tích Rêu Tây Bắc', tx: 11, ty: 7, discoveryRadiusTiles: 6 },
      { id: 'luminara:glade', name: 'Giếng Cổ Đông Bắc', tx: 52, ty: 7, discoveryRadiusTiles: 6 },
    ],
    mapGenerator: 'procedural_field',
  },
  {
    id: REGION_IDS.aetherfall,
    name: 'Đảo Trời Aetherfall',
    zone: 'FIELD',
    floor: 15,
    biome: 'emerald_forest',
    cols: 64,
    rows: 40,
    recommendedLevel: 5,
    defaultSeedSalt: 'aetherfall_v1',
    neighborRegionIds: [REGION_IDS.luminaraGrove, REGION_IDS.emeraldDeepwood],
    entryPoints: [
      { id: 'west_gate', tx: 6, ty: 21, targetRegionId: REGION_IDS.luminaraGrove },
      { id: 'east_gate', tx: 57, ty: 21, targetRegionId: REGION_IDS.emeraldDeepwood },
    ],
    pois: [
      { id: 'aetherfall:citadel', name: 'Thánh Điện Mây Trời', tx: 32, ty: 18, discoveryRadiusTiles: 6 },
      { id: 'aetherfall:falls', name: 'Thác Nước Song Sinh', tx: 32, ty: 26, discoveryRadiusTiles: 5 },
    ],
    mapGenerator: 'procedural_field',
  },
];

export class RegionRegistryStore {
  private readonly definitions = new Map<string, RegionDefinition>();
  private readonly aliases = new Map<string, string>(Object.entries(LEGACY_REGION_ALIASES));

  constructor(initialRegions: readonly RegionDefinition[] = DEFAULT_REGIONS) {
    for (const def of initialRegions) {
      this.register(def, false);
    }
    this.validateConnections();
  }

  register(def: RegionDefinition, validateNeighborsNow = true): void {
    if (!def.id || !/^[a-z0-9_]+$/.test(def.id)) {
      throw new Error(`Invalid Region ID "${def.id}": must be lowercase snake_case.`);
    }
    if (this.definitions.has(def.id)) {
      throw new Error(`Duplicate Region ID "${def.id}".`);
    }
    if (def.cols <= 0 || def.rows <= 0) {
      throw new Error(`Invalid Region dimensions for "${def.id}": ${def.cols}x${def.rows}.`);
    }
    if (def.entryPoints.length === 0) {
      throw new Error(`Region "${def.id}" must define at least one entry point.`);
    }
    for (const ep of def.entryPoints) {
      if (!ep.id || ep.tx < 0 || ep.ty < 0 || ep.tx >= def.cols || ep.ty >= def.rows) {
        throw new Error(
          `Invalid entry point "${ep.id}" (${ep.tx},${ep.ty}) in Region "${def.id}" (${def.cols}x${def.rows}).`,
        );
      }
    }
    this.definitions.set(def.id, def);
    if (validateNeighborsNow) {
      this.validateConnections();
    }
  }

  validateConnections(): void {
    for (const def of this.definitions.values()) {
      for (const neighborId of def.neighborRegionIds) {
        if (!this.definitions.has(neighborId)) {
          throw new Error(`Region "${def.id}" references unknown neighbor "${neighborId}".`);
        }
      }
      for (const ep of def.entryPoints) {
        if (ep.targetRegionId && !this.definitions.has(ep.targetRegionId)) {
          throw new Error(
            `Entry point "${ep.id}" in Region "${def.id}" references unknown target "${ep.targetRegionId}".`,
          );
        }
      }
    }
  }

  resolveRegionId(idOrAlias: string): string | null {
    if (this.definitions.has(idOrAlias)) return idOrAlias;
    const mapped = this.aliases.get(idOrAlias);
    return mapped && this.definitions.has(mapped) ? mapped : null;
  }

  resolveZoneToRegionId(zone: string, floor: number): string | null {
    if (zone === 'TOWN') {
      if (floor >= 8) return REGION_IDS.ironhaven;
      if (floor >= 4) return REGION_IDS.timberbrook;
      return REGION_IDS.havenfall;
    }
    if (zone === 'FIELD') {
      const byFloor: Readonly<Record<number, string>> = {
        1: REGION_IDS.emeraldDeepwood,
        2: REGION_IDS.whisperingGlade,
        3: REGION_IDS.brambleRidge,
        4: REGION_IDS.amberMeadows,
        5: REGION_IDS.stonebrookCrossing,
        6: REGION_IDS.ironFoothills,
        7: REGION_IDS.kingsCauseway,
        11: REGION_IDS.sakuraValley,
        12: REGION_IDS.frostveilHighlands,
        13: REGION_IDS.goldenwindPlains,
        14: REGION_IDS.luminaraGrove,
        15: REGION_IDS.aetherfall,
      };
      if (byFloor[floor]) return byFloor[floor];
    }
    return this.resolveRegionId(`${zone}_${floor}`);
  }

  has(id: string): boolean {
    return this.definitions.has(id);
  }

  get(id: string): RegionDefinition | undefined {
    const resolved = this.resolveRegionId(id);
    return resolved ? this.definitions.get(resolved) : undefined;
  }

  getAll(): readonly RegionDefinition[] {
    return Array.from(this.definitions.values());
  }
}

export const RegionRegistry = new RegionRegistryStore();
