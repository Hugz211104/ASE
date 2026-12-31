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

export const HAVENFALL_BUILDINGS: readonly HavenfallBuildingSpec[] = [
  // F. Adventurer Inn (NW Quadrant)
  {
    id: 'inn_hall',
    district: 'adventurer_inn',
    label: 'ADVENTURER INN',
    tx: 3,
    ty: 2,
    w: 5,
    h: 3,
    roofColor: 0x7c2d12,
    roofTrimColor: 0xf59e0b,
    wallColor: 0xd6c7b2,
    accentColor: 0xfef08a,
    hasChimney: true,
    signText: 'INN',
  },
  // B. Adventurer Guild (NE Quadrant)
  {
    id: 'guild_hall',
    district: 'adventurer_guild',
    label: 'ADVENTURER GUILD',
    tx: 21,
    ty: 2,
    w: 6,
    h: 3,
    roofColor: 0x1e3a5f,
    roofTrimColor: 0x38bdf8,
    wallColor: 0xcbd5e1,
    accentColor: 0xfacc15,
    signText: 'GUILD',
  },
  // C. Blacksmith Forge (West Wing, directly behind existing NPC at 8,10 & anvil at 9,10)
  {
    id: 'blacksmith_forge',
    district: 'blacksmith_district',
    label: 'BLACKSMITH',
    tx: 2,
    ty: 8,
    w: 4,
    h: 3,
    roofColor: 0x334155,
    roofTrimColor: 0xf97316,
    wallColor: 0x64748b,
    accentColor: 0xfb923c,
    hasChimney: true,
    signText: 'FORGE',
  },
  // E. Residential Cottages (SW & SE Quadrants — distinct roof & trim palettes)
  {
    id: 'cottage_sw',
    district: 'residential_district',
    label: 'WEST COTTAGE',
    tx: 3,
    ty: 18,
    w: 4,
    h: 3,
    roofColor: 0x9a3412,
    roofTrimColor: 0xfdba74,
    wallColor: 0xe7dcc8,
    accentColor: 0x86efac,
    hasChimney: true,
  },
  {
    id: 'cottage_se',
    district: 'residential_district',
    label: 'EAST COTTAGE',
    tx: 23,
    ty: 18,
    w: 4,
    h: 3,
    roofColor: 0x374151,
    roofTrimColor: 0x93c5fd,
    wallColor: 0xd9d2c5,
    accentColor: 0x60a5fa,
  },
];

export const HAVENFALL_STALLS: readonly HavenfallStallSpec[] = [
  // D. Market Street (South avenue flanking central walkway x=14..16)
  { id: 'stall_w1', tx: 10, ty: 18, w: 2, stripeA: 0xdc2626, stripeB: 0xfef3c7, goodsColor: 0x4ade80 },
  { id: 'stall_w2', tx: 10, ty: 20, w: 2, stripeA: 0x2563eb, stripeB: 0xfef3c7, goodsColor: 0xfacc15 },
  { id: 'stall_e1', tx: 18, ty: 18, w: 2, stripeA: 0x16a34a, stripeB: 0xfef3c7, goodsColor: 0xfb923c },
  { id: 'stall_e2', tx: 18, ty: 20, w: 2, stripeA: 0xd97706, stripeB: 0xfef3c7, goodsColor: 0xc084fc },
];

export const HAVENFALL_GATE_TOWERS: readonly TileCoord[] = [
  { x: 12, y: 1 },
  { x: 13, y: 1 },
  { x: 17, y: 1 },
  { x: 18, y: 1 },
];

export const HAVENFALL_LAMP_POSTS: readonly TileCoord[] = [
  { x: 10, y: 7 },
  { x: 20, y: 7 },
  { x: 11, y: 16 },
  { x: 19, y: 16 },
  { x: 8, y: 6 },
  { x: 21, y: 6 },
  { x: 13, y: 19 },
  { x: 17, y: 19 },
];

export const HAVENFALL_BENCHES: readonly TileCoord[] = [
  { x: 12, y: 10 },
  { x: 18, y: 10 },
  { x: 11, y: 14 },
  { x: 18, y: 14 },
  { x: 3, y: 6 },
  { x: 26, y: 6 },
];

/** Solid decorative landmarks & street props (verified non-blocking for BFS & NPC paths) */
export const HAVENFALL_PROP_SOLIDS: readonly TileCoord[] = [
  { x: 8, y: 18 },  // Residential stone well
  { x: 17, y: 8 },  // Plaza monument statue
  { x: 6, y: 9 },   // Forge ore crates
  { x: 10, y: 7 }, { x: 20, y: 7 }, { x: 11, y: 16 }, { x: 19, y: 16 }, // Corner street lamps
  { x: 12, y: 10 }, { x: 18, y: 10 }, { x: 11, y: 14 }, { x: 18, y: 14 }, // Plaza benches
  { x: 3, y: 6 }, { x: 26, y: 6 }, // Inn & Guild side benches
];

export const HAVENFALL_FLOWER_BEDS: readonly TileCoord[] = [
  { x: 11, y: 12 },
  { x: 19, y: 12 },
  { x: 2, y: 16 },
  { x: 7, y: 17 },
  { x: 22, y: 17 },
  { x: 27, y: 16 },
];

export const HAVENFALL_DISTRICTS: readonly HavenfallDistrictMarker[] = [
  { id: 'central_plaza', name: 'Central Plaza', tx: 15, ty: 12, accessTile: { x: 15, y: 14 } },
  { id: 'adventurer_guild', name: 'Adventurer Guild', tx: 24, ty: 4, accessTile: { x: 23, y: 6 } },
  { id: 'blacksmith_district', name: 'Blacksmith District', tx: 6, ty: 10, accessTile: { x: 8, y: 10 } },
  { id: 'market_street', name: 'Market Street', tx: 15, ty: 19, accessTile: { x: 15, y: 19 } },
  { id: 'residential_district', name: 'Residential District', tx: 5, ty: 19, accessTile: { x: 8, y: 19 } },
  { id: 'adventurer_inn', name: 'Adventurer Inn', tx: 5, ty: 4, accessTile: { x: 5, y: 6 } },
  { id: 'town_gate', name: 'Town Gate', tx: 15, ty: 2, accessTile: { x: 15, y: 3 } },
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
