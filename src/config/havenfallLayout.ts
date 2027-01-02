import type { TileCoord } from './constants';

export type HavenfallDistrictId =
  | 'central_plaza'
  | 'adventurer_guild'
  | 'blacksmith_district'
  | 'market_street'
  | 'residential_district'
  | 'adventurer_inn'
  | 'town_gate';

export interface HavenfallBuildingSpec {
  readonly id: string;
  readonly district: HavenfallDistrictId;
  readonly label: string;
  /** Top-left tile coordinate */
  readonly tx: number;
  readonly ty: number;
  /** Width & height in 32px tiles (solid collision footprint matches this rect) */
  readonly w: number;
  readonly h: number;
  readonly roofColor: number;
  readonly roofTrimColor: number;
  readonly wallColor: number;
  readonly accentColor: number;
  readonly hasChimney?: boolean;
  readonly signText?: string;
}

export interface HavenfallStallSpec {
  readonly id: string;
  readonly tx: number;
  readonly ty: number;
  readonly w: number;
  readonly stripeA: number;
  readonly stripeB: number;
  readonly goodsColor: number;
}

export interface HavenfallDistrictMarker {
  readonly id: HavenfallDistrictId;
  readonly name: string;
  readonly tx: number;
  readonly ty: number;
  /** Walkable entrance tile verified reachable by BFS */
  readonly accessTile: TileCoord;
}

/**
 * Mondstadt-inspired 56x42 Fallen Sky-Paradise Citadel layout for Havenfall:
 * - Upper NW Terrace: Shattered Sky-Cathedral & Lore Ruins of the Fall
 * - Upper NE Ward: Adventurer Guild Quarter (Lễ Tân Aria)
 * - West Artisan Ward: Blacksmith Forge (Thợ Rèn Brom) & West Scenic Branch Portal
 * - Grand Central Plaza: Compass Medallion, Healing Fountain & Bard Lyra
 * - East Waystone & Lotus Garden: 100-Floor Spire Gate & Angler Torin
 * - South Market Boulevard & SW/SE Residential Quarters (Adventurer Inn Mira & Cottages)
 */
export const HAVENFALL_BUILDINGS: readonly HavenfallBuildingSpec[] = [
  // 1. Fallen Sky-Cathedral Sanctuary (NW Upper Terrace — Lore Landmark!)
  {
    id: 'fallen_cathedral',
    district: 'town_gate',
    label: 'FALLEN SKY-CATHEDRAL',
    tx: 8,
    ty: 4,
    w: 7,
    h: 4,
    roofColor: 0x1d4ed8,
    roofTrimColor: 0x93c5fd,
    wallColor: 0xe2e8f0,
    accentColor: 0x38bdf8,
    signText: 'SANCTUM',
  },
  // 2. Adventurer Guild Hall (NE Upper Ward)
  {
    id: 'guild_hall',
    district: 'adventurer_guild',
    label: 'ADVENTURER GUILD',
    tx: 40,
    ty: 5,
    w: 7,
    h: 4,
    roofColor: 0x1e3a5f,
    roofTrimColor: 0x38bdf8,
    wallColor: 0xcbd5e1,
    accentColor: 0xfacc15,
    signText: 'GUILD',
  },
  // 3. Blacksmith Forge (West Artisan Ward — behind Thợ Rèn Brom at 13,20)
  {
    id: 'blacksmith_forge',
    district: 'blacksmith_district',
    label: 'BLACKSMITH',
    tx: 6,
    ty: 17,
    w: 5,
    h: 4,
    roofColor: 0x334155,
    roofTrimColor: 0xf97316,
    wallColor: 0x64748b,
    accentColor: 0xfb923c,
    hasChimney: true,
    signText: 'FORGE',
  },
  // 4. Adventurer Inn (SW Residential Quarter — faces south onto y=34..35 street)
  {
    id: 'inn_hall',
    district: 'adventurer_inn',
    label: 'ADVENTURER INN',
    tx: 6,
    ty: 29,
    w: 6,
    h: 4,
    roofColor: 0x7c2d12,
    roofTrimColor: 0xf59e0b,
    wallColor: 0xd6c7b2,
    accentColor: 0xfef08a,
    hasChimney: true,
    signText: 'INN',
  },
  // 5. West Residential Cottage (aligned with Inn, faces south onto y=34..35 street!)
  {
    id: 'cottage_sw',
    district: 'residential_district',
    label: 'WEST COTTAGE',
    tx: 14,
    ty: 30,
    w: 4,
    h: 3,
    roofColor: 0x9a3412,
    roofTrimColor: 0xfdba74,
    wallColor: 0xe7dcc8,
    accentColor: 0x86efac,
    hasChimney: true,
  },
  // 6. East Artisan Manor (SE Quarter — faces south onto y=35..36 street)
  {
    id: 'cottage_se',
    district: 'residential_district',
    label: 'EAST ARTISAN MANOR',
    tx: 39,
    ty: 30,
    w: 5,
    h: 4,
    roofColor: 0x374151,
    roofTrimColor: 0x93c5fd,
    wallColor: 0xd9d2c5,
    accentColor: 0x60a5fa,
  },
  // 7. South-East Timber House (SE Quarter — faces south onto y=35..36 street)
  {
    id: 'cottage_se_2',
    district: 'residential_district',
    label: 'GARDEN COTTAGE',
    tx: 47,
    ty: 31,
    w: 4,
    h: 3,
    roofColor: 0xb45309,
    roofTrimColor: 0xfde68a,
    wallColor: 0xe7dcc8,
    accentColor: 0xfacc15,
    hasChimney: true,
  },
];

export const HAVENFALL_STALLS: readonly HavenfallStallSpec[] = [
  // Grand Market Boulevard (South avenue flanking central cobble walkway x=26..30)
  { id: 'stall_w1', tx: 22, ty: 29, w: 2, stripeA: 0xdc2626, stripeB: 0xfef3c7, goodsColor: 0x4ade80 },
  { id: 'stall_w2', tx: 22, ty: 32, w: 2, stripeA: 0x2563eb, stripeB: 0xfef3c7, goodsColor: 0xfacc15 },
  { id: 'stall_w3', tx: 22, ty: 35, w: 2, stripeA: 0x7c3aed, stripeB: 0xfef3c7, goodsColor: 0xf472b6 },
  { id: 'stall_e1', tx: 32, ty: 29, w: 2, stripeA: 0x16a34a, stripeB: 0xfef3c7, goodsColor: 0xfb923c },
  { id: 'stall_e2', tx: 32, ty: 32, w: 2, stripeA: 0xd97706, stripeB: 0xfef3c7, goodsColor: 0xc084fc },
  { id: 'stall_e3', tx: 32, ty: 35, w: 2, stripeA: 0x0284c7, stripeB: 0xfef3c7, goodsColor: 0x38bdf8 },
];

export const HAVENFALL_GATE_TOWERS: readonly TileCoord[] = [
  { x: 24, y: 1 }, { x: 25, y: 1 },
  { x: 31, y: 1 }, { x: 32, y: 1 },
];

export const HAVENFALL_LAMP_POSTS: readonly TileCoord[] = [
  { x: 21, y: 15 }, { x: 35, y: 15 },
  { x: 21, y: 26 }, { x: 35, y: 26 },
  { x: 25, y: 10 }, { x: 31, y: 10 },
  { x: 25, y: 31 }, { x: 31, y: 31 },
  { x: 16, y: 19 }, { x: 39, y: 19 },
  { x: 10, y: 27 }, { x: 43, y: 29 },
];

export const HAVENFALL_BENCHES: readonly TileCoord[] = [
  { x: 24, y: 18 }, { x: 32, y: 18 },
  { x: 24, y: 24 }, { x: 32, y: 24 },
  { x: 38, y: 11 }, { x: 21, y: 11 },
];

/** Solid decorative landmarks & street props (verified non-blocking for BFS & NPC paths) */
export const HAVENFALL_PROP_SOLIDS: readonly TileCoord[] = [
  { x: 11, y: 38 }, // SW Residential stone well (clear of road)
  { x: 32, y: 16 }, // Plaza monument statue
  { x: 11, y: 19 }, // Forge ore crates
  { x: 16, y: 6 },  // Fallen Sky-Cathedral Goddess Statue
  { x: 21, y: 15 }, { x: 35, y: 15 }, { x: 21, y: 26 }, { x: 35, y: 26 },
  { x: 25, y: 10 }, { x: 31, y: 10 }, { x: 25, y: 31 }, { x: 31, y: 31 },
  { x: 16, y: 19 }, { x: 39, y: 19 }, { x: 10, y: 27 }, { x: 43, y: 29 },
  { x: 24, y: 18 }, { x: 32, y: 18 }, { x: 24, y: 24 }, { x: 32, y: 24 },
  { x: 38, y: 11 }, { x: 21, y: 11 },
];

export const HAVENFALL_FLOWER_BEDS: readonly TileCoord[] = [
  { x: 22, y: 16 }, { x: 34, y: 16 },
  { x: 19, y: 13 }, { x: 37, y: 13 },
  { x: 5, y: 38 }, { x: 19, y: 38 },
  { x: 37, y: 38 }, { x: 52, y: 38 },
];

export const HAVENFALL_DISTRICTS: readonly HavenfallDistrictMarker[] = [
  { id: 'central_plaza', name: 'Quảng Trường Trung Tâm', tx: 28, ty: 21, accessTile: { x: 28, y: 24 } },
  { id: 'adventurer_guild', name: 'Hội Mạo Hiểm Giả', tx: 43, ty: 8, accessTile: { x: 43, y: 10 } },
  { id: 'blacksmith_district', name: 'Khu Thợ Rèn', tx: 10, ty: 20, accessTile: { x: 13, y: 20 } },
  { id: 'market_street', name: 'Đại Lộ Phố Chợ', tx: 28, ty: 33, accessTile: { x: 28, y: 33 } },
  { id: 'residential_district', name: 'Khu Dân Cư Đông Nam', tx: 42, ty: 34, accessTile: { x: 41, y: 36 } },
  { id: 'adventurer_inn', name: 'Quán Trọ Lữ Khách', tx: 9, ty: 32, accessTile: { x: 9, y: 34 } },
  { id: 'town_gate', name: 'Cổng Bắc & Thánh Đường Đổ Nát', tx: 28, ty: 3, accessTile: { x: 28, y: 4 } },
];

export function collectHavenfallSolidTiles(): TileCoord[] {
  const out: TileCoord[] = [];
  for (const b of HAVENFALL_BUILDINGS) {
    for (let dy = 0; dy < b.h; dy += 1) {
      for (let dx = 0; dx < b.w; dx += 1) {
        out.push({ x: b.tx + dx, y: b.ty + dy });
      }
    }
  }
  for (const s of HAVENFALL_STALLS) {
    for (let dx = 0; dx < s.w; dx += 1) {
      out.push({ x: s.tx + dx, y: s.ty });
    }
  }
  for (const g of HAVENFALL_GATE_TOWERS) {
    out.push({ x: g.x, y: g.y });
  }
  for (const p of HAVENFALL_PROP_SOLIDS) {
    out.push({ x: p.x, y: p.y });
  }
  return out;
}
