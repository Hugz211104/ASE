import { WorldTileKind, type TileCoord } from '../config/constants';
import {
  DEEPWOOD_AREAS,
  DEEPWOOD_CREEK_BOUNDS,
  DEEPWOOD_LANDMARK_SOLIDS,
  DEEPWOOD_ROUTES,
  collectDeepwoodWaterSolidTiles,
} from '../config/emeraldDeepwoodLayout';
import { WORLD_CONFIG, type CampConfig } from '../config/worldConfig';
import {
  buildSolidGrid,
  carveCircle,
  carveLine,
  carveRect,
  collectPathCoords,
  makeGrid,
} from './MapGridUtils';
import type { WorldMapData } from './WorldMapGenerator';

/**
 * AS-006 Hybrid Handcrafted + Deterministic Seeded Generator for Emerald Deepwood (Field T1).
 * Preserves FieldMazeGenerator.ts for higher dungeon floors & other biomes.
 */
export function generateEmeraldDeepwoodMap(floor = 1, customSeed = 6001): WorldMapData {
  const cfg = WORLD_CONFIG.field;
  const { cols, rows, borderTiles } = cfg;
  const tiles = makeGrid(cols, rows, WorldTileKind.Tree);

  // 1. Handcrafted 6 Major Areas (spacious open clearings, never a narrow maze)
  for (const area of DEEPWOOD_AREAS) {
    carveCircle(tiles, area.center.x, area.center.y, area.radiusTiles, WorldTileKind.Grass, borderTiles);
  }

  // Ancient Ruins stone sanctuary terrace (x: 26..38, y: 11..19)
  carveRect(tiles, 26, 11, 38, 19, WorldTileKind.Stone);
  carveRect(tiles, 30, 10, 34, 20, WorldTileKind.Dirt);

  // South Gate (Havenfall exit) & North Boss Gate clearings
  const sg = cfg.southGate;
  const ng = cfg.northBossGate;
  carveCircle(tiles, sg.tx, sg.ty - 1, 4.2, WorldTileKind.Grass, borderTiles);
  carveRect(tiles, sg.tx - 2, sg.ty - 2, sg.tx + 2, sg.ty + 1, WorldTileKind.Dirt);
  carveCircle(tiles, ng.tx, ng.ty + 1, 4.2, WorldTileKind.Grass, borderTiles);
  carveRect(tiles, ng.tx - 2, ng.ty - 1, ng.tx + 2, ng.ty + 2, WorldTileKind.Dirt);

  // 2. Ensure all 5 habitat camp clearings are open grass before carving trails so dirt roads stay continuous
  const campCoords: ReadonlyArray<[number, number]> = [
    [27, 45], // Green Meadow SW edge
    [41, 44], // Green Meadow SE toward Creek
    [16, 44], // Abandoned Camp outskirts
    [54, 30], // East Creek overlook
    [15, 22], // Ancient Woods Elite Grove
  ];
  for (const [cx, cy] of campCoords) {
    carveCircle(tiles, cx, cy, 2.5, WorldTileKind.Grass, borderTiles);
  }

  // 3. Carve all 3 Reconnecting Exploration Routes in TWO passes so Grass never erases earlier Dirt trails!
  // Pass A: wide grassy corridors (4-5 tiles) for open sightlines & room to maneuver
  for (const route of DEEPWOOD_ROUTES) {
    for (let i = 0; i < route.waypoints.length - 1; i += 1) {
      const a = route.waypoints[i];
      const b = route.waypoints[i + 1];
      carveLine(tiles, a.x, a.y, b.x, b.y, 2, WorldTileKind.Grass, borderTiles);
    }
  }
  carveLine(tiles, 18, 43, 28, 43, 2, WorldTileKind.Grass, borderTiles);

  // Crystal Creek open valley + Stone Bridge grass apron (before dirt pass so road connects seamlessly!)
  const ck = DEEPWOOD_CREEK_BOUNDS;
  carveRect(tiles, ck.x1 - 3, ck.y1 - 2, ck.x2 + 4, ck.y2 + 2, WorldTileKind.Grass);

  // Pass B: continuous organic dirt trails carved strictly AFTER all grass clearings
  let seed = (customSeed || 6001) >>> 0;
  const nextRand = (): number => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 0xffffffff;
  };
  const jitter = (): number => Math.floor(nextRand() * 3) - 1;

  for (const route of DEEPWOOD_ROUTES) {
    const hw = 1;
    for (let i = 0; i < route.waypoints.length - 1; i += 1) {
      const a = route.waypoints[i];
      const b = route.waypoints[i + 1];
      const midX = Math.max(borderTiles + 1, Math.min(cols - borderTiles - 2, Math.round((a.x + b.x) / 2) + jitter()));
      const midY = Math.max(borderTiles + 1, Math.min(rows - borderTiles - 2, Math.round((a.y + b.y) / 2) + jitter()));
      carveLine(tiles, a.x, a.y, midX, midY, hw, WorldTileKind.Dirt, borderTiles);
      carveLine(tiles, midX, midY, b.x, b.y, hw, WorldTileKind.Dirt, borderTiles);
    }
  }

  // Extra cross-connection between Abandoned Camp & Green Meadow for open exploration
  carveLine(tiles, 18, 43, 28, 43, 1, WorldTileKind.Dirt, borderTiles);

  // Flush east/west dirt approaches connecting cleanly into the Crystal Creek stone bridge (y: 35..37)
  carveLine(tiles, ck.x1 - 6, ck.bridgeY1 + 1, ck.x1, ck.bridgeY1 + 1, 1, WorldTileKind.Dirt, borderTiles);
  carveLine(tiles, ck.x2, ck.bridgeY1 + 1, ck.x2 + 6, ck.bridgeY1 + 1, 1, WorldTileKind.Dirt, borderTiles);
  carveRect(tiles, ck.x1 - 1, ck.bridgeY1, ck.x2 + 1, ck.bridgeY2, WorldTileKind.Stone);

  // 3. Build solidGrid & stamp water + modular ruin/trunk solids (bridge & doorways stay open!)
  const solidGrid = buildSolidGrid(tiles);
  for (const w of collectDeepwoodWaterSolidTiles()) {
    if (w.y >= 0 && w.y < rows && w.x >= 0 && w.x < cols) {
      solidGrid[w.y][w.x] = true;
    }
  }
  for (const s of DEEPWOOD_LANDMARK_SOLIDS) {
    if (s.y >= 0 && s.y < rows && s.x >= 0 && s.x < cols) {
      solidGrid[s.y][s.x] = true;
    }
  }

  // 4. Habitat-placed Monster Camps (preserving all 5 existing camps & enemy rosters!)
  const camps: CampConfig[] = cfg.camps.map((base, idx) => {
    const [tx, ty] = campCoords[idx] ?? [base.tx, base.ty];
    return { ...base, tx, ty };
  });

  // 5. Deterministic secondary resource & discovery spots (never overlapping solids)
  const pickWalkable = (candidates: ReadonlyArray<TileCoord>): TileCoord[] =>
    candidates.filter((c) => c.x >= borderTiles && c.x < cols - borderTiles && !solidGrid[c.y][c.x]);

  const shrineSpots = pickWalkable([
    { x: 32, y: 16 }, // Ancient Ruins Altar
    { x: 47, y: 28 }, // Crystal Creek Waterfall overlook
  ]);

  const oreSpots = pickWalkable([
    { x: 22, y: 50 },
    { x: 44, y: 46 },
    { x: 55, y: 40 },
    { x: 10, y: 34 },
    { x: 20, y: 16 },
    { x: 42, y: 15 },
  ]);

  const herbSpots = pickWalkable([
    { x: 28, y: 44 },
    { x: 37, y: 45 },
    { x: 12, y: 25 },
    { x: 46, y: 32 },
    { x: 29, y: 24 },
  ]);

  const chestSpots = pickWalkable([
    { x: 12, y: 42 }, // Abandoned Camp forgotten chest
    { x: 36, y: 15 }, // Ancient Ruins treasure alcove
  ]);

  return {
    mapId: `emerald_deepwood_f${floor}_${customSeed}`,
    zone: 'FIELD',
    cols,
    rows,
    tiles,
    solidGrid,
    biomeIndex: 0,
    biomeId: 'emerald_forest',
    pathCoords: collectPathCoords(tiles),
    camps,
    shrineSpots,
    oreSpots,
    herbSpots,
    chestSpots,
  };
}
