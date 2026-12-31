import type { TileCoord } from './constants';

export type DeepwoodAreaId =
  | 'forest_entrance'
  | 'green_meadow'
  | 'ancient_woods'
  | 'crystal_creek'
  | 'abandoned_camp'
  | 'ancient_ruins';

export interface DeepwoodAreaSpec {
  readonly id: DeepwoodAreaId;
  readonly name: string;
  readonly center: TileCoord;
  readonly accessTile: TileCoord;
  readonly radiusTiles: number;
}

export interface DeepwoodRouteSpec {
  readonly id: string;
  readonly name: string;
  readonly waypoints: readonly TileCoord[];
}

export const DEEPWOOD_AREAS: readonly DeepwoodAreaSpec[] = [
  {
    id: 'forest_entrance',
    name: 'Forest Entrance',
    center: { x: 32, y: 56 },
    accessTile: { x: 32, y: 58 },
    radiusTiles: 6,
  },
  {
    id: 'green_meadow',
    name: 'Green Meadow',
    center: { x: 32, y: 42 },
    accessTile: { x: 32, y: 44 },
    radiusTiles: 8,
  },
  {
    id: 'ancient_woods',
    name: 'Ancient Woods',
    center: { x: 14, y: 20 },
    accessTile: { x: 16, y: 22 },
    radiusTiles: 7,
  },
  {
    id: 'crystal_creek',
    name: 'Crystal Creek',
    center: { x: 50, y: 35 },
    accessTile: { x: 47, y: 36 },
    radiusTiles: 7,
  },
  {
    id: 'abandoned_camp',
    name: 'Abandoned Camp',
    center: { x: 14, y: 43 },
    accessTile: { x: 16, y: 45 },
    radiusTiles: 6,
  },
  {
    id: 'ancient_ruins',
    name: 'Ancient Ruins',
    center: { x: 32, y: 15 },
    accessTile: { x: 32, y: 18 },
    radiusTiles: 8,
  },
];

/**
 * Three meaningful exploration routes that branch from Forest Entrance / Green Meadow
 * and reconnect cleanly at Ancient Ruins & North Boss Gate (32, 4).
 */
export const DEEPWOOD_ROUTES: readonly DeepwoodRouteSpec[] = [
  {
    id: 'route_main_trail',
    name: 'Main Forest Trail',
    waypoints: [
      { x: 32, y: 60 },
      { x: 32, y: 54 },
      { x: 32, y: 43 },
      { x: 32, y: 30 },
      { x: 32, y: 16 },
      { x: 32, y: 4 },
    ],
  },
  {
    id: 'route_ancient_woods',
    name: 'Western Camp & Ancient Woods Route',
    waypoints: [
      { x: 32, y: 55 },
      { x: 22, y: 52 },
      { x: 14, y: 44 },
      { x: 13, y: 32 },
      { x: 14, y: 20 },
      { x: 23, y: 16 },
      { x: 32, y: 15 },
    ],
  },
  {
    id: 'route_crystal_creek',
    name: 'Eastern Crystal Creek & Ruins Route',
    waypoints: [
      { x: 32, y: 43 },
      { x: 43, y: 43 },
      { x: 47, y: 36 },
      { x: 54, y: 36 },
      { x: 53, y: 24 },
      { x: 43, y: 16 },
      { x: 32, y: 15 },
    ],
  },
];

/** Crystal Creek water channel (x: 49..52, y: 26..46) with traversable bridge at y: 35..37 */
export const DEEPWOOD_CREEK_BOUNDS = {
  x1: 49,
  x2: 52,
  y1: 26,
  y2: 46,
  bridgeY1: 35,
  bridgeY2: 37,
  waterfallTx: 50,
  waterfallTy: 25,
} as const;

export function collectDeepwoodWaterSolidTiles(): TileCoord[] {
  const out: TileCoord[] = [];
  const c = DEEPWOOD_CREEK_BOUNDS;
  for (let y = c.y1; y <= c.y2; y += 1) {
    if (y >= c.bridgeY1 && y <= c.bridgeY2) continue; // Wooden/stone bridge is explicitly walkable!
    for (let x = c.x1; x <= c.x2; x += 1) {
      out.push({ x, y });
    }
  }
  return out;
}

/** Modular solid collision tiles for major ruin pillars, statue base, cliff, camp props & giant oak trunks only (canopies & doorways stay passable!) */
export const DEEPWOOD_LANDMARK_SOLIDS: readonly TileCoord[] = [
  // Ancient Ruins flanking pillars, statue plinth, ruined well & stone bench (doorway x:31..33 stays open!)
  { x: 27, y: 13 }, { x: 27, y: 17 },
  { x: 37, y: 13 }, { x: 37, y: 17 },
  { x: 32, y: 12 }, { x: 32, y: 13 },
  { x: 29, y: 15 }, { x: 35, y: 16 },
  // Crystal Creek waterfall cliff rock ledge behind cascade (keeps East route waypoint 53,24 open!)
  { x: 48, y: 24 }, { x: 49, y: 24 }, { x: 50, y: 24 }, { x: 51, y: 24 }, { x: 52, y: 24 },
  { x: 49, y: 25 }, { x: 50, y: 25 }, { x: 51, y: 25 }, { x: 52, y: 25 },
  // Abandoned Camp supply crates, barrels & campfire ring (paths stay open!)
  { x: 11, y: 40 }, { x: 13, y: 40 }, { x: 14, y: 41 }, { x: 13, y: 43 },
  // Forest Entrance arch side piers & boulders
  { x: 29, y: 58 }, { x: 35, y: 58 }, { x: 26, y: 40 },
  // Standalone oak & pine tree trunks (canopies remain passable!)
  { x: 14, y: 18 }, { x: 10, y: 21 }, { x: 18, y: 15 },
  { x: 36, y: 40 }, { x: 27, y: 55 }, { x: 37, y: 55 },
  { x: 25, y: 12 }, { x: 38, y: 12 },
];
