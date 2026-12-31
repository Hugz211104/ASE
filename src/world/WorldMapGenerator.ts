import { WorldTileKind, type TileCoord, type ZoneId } from '../config/constants';
import type { BiomeId } from '../config/environmentConfig';
import { collectHavenfallSolidTiles } from '../config/havenfallLayout';
import { WORLD_CONFIG, type CampConfig } from '../config/worldConfig';
import { generateEmeraldDeepwoodMap } from './EmeraldDeepwoodGenerator';
import { generateFieldMap } from './FieldMazeGenerator';
import { buildSolidGrid, carveLine, carveRect, collectPathCoords, makeGrid } from './MapGridUtils';

export { pickWalkableGoblinTile } from './MapGridUtils';

export interface WorldMapData {
  mapId: string;
  zone: ZoneId;
  cols: number;
  rows: number;
  tiles: WorldTileKind[][];
  solidGrid: boolean[][];
  biomeIndex: number;
  biomeId: BiomeId;
  pathCoords: TileCoord[];
  camps: CampConfig[];
  shrineSpots: TileCoord[];
  oreSpots: TileCoord[];
  herbSpots: TileCoord[];
  chestSpots: TileCoord[];
}

function generateTown(): WorldMapData {
  const cfg = WORLD_CONFIG.town;
  const tiles = makeGrid(cfg.cols, cfg.rows, WorldTileKind.Grass);

  carveRect(tiles, 0, 0, cfg.cols - 1, 0, WorldTileKind.Wall);
  carveRect(tiles, 0, cfg.rows - 1, cfg.cols - 1, cfg.rows - 1, WorldTileKind.Wall);
  carveRect(tiles, 0, 0, 0, cfg.rows - 1, WorldTileKind.Wall);
  carveRect(tiles, cfg.cols - 1, 0, cfg.cols - 1, cfg.rows - 1, WorldTileKind.Wall);

  carveRect(tiles, cfg.northExit.x1, 0, cfg.northExit.x2, cfg.plaza.y1, WorldTileKind.Dirt);
  carveRect(tiles, cfg.plaza.x1, cfg.plaza.y1, cfg.plaza.x2, cfg.plaza.y2, WorldTileKind.Stone);

  // Market Street south avenue (cobble core + flanking dirt walkways in front of stalls)
  carveRect(tiles, 12, cfg.plaza.y2 + 1, 17, 21, WorldTileKind.Dirt);
  carveRect(tiles, 14, cfg.plaza.y2 + 1, 16, cfg.rows - 2, WorldTileKind.Stone);

  // District connecting pathways: Inn (NW), Guild (NE), Residential (SW & SE)
  carveRect(tiles, 4, 5, 13, 6, WorldTileKind.Dirt);
  carveRect(tiles, 17, 5, 25, 6, WorldTileKind.Dirt);
  carveRect(tiles, 7, 16, 13, 17, WorldTileKind.Dirt);
  carveRect(tiles, 7, 17, 8, 20, WorldTileKind.Dirt);
  carveRect(tiles, 17, 16, 22, 17, WorldTileKind.Dirt);
  carveRect(tiles, 21, 17, 22, 20, WorldTileKind.Dirt);

  carveLine(tiles, cfg.blacksmith.tx - 1, cfg.blacksmith.ty, cfg.plaza.x1, cfg.blacksmith.ty, 1, WorldTileKind.Dirt);
  carveLine(tiles, cfg.plaza.x2, cfg.teleportGate.ty, cfg.teleportGate.tx + 1, cfg.teleportGate.ty, 1, WorldTileKind.Dirt);
  carveRect(tiles, cfg.blacksmith.tx - 1, cfg.blacksmith.ty - 1, cfg.blacksmith.tx + 2, cfg.blacksmith.ty + 2, WorldTileKind.Stone);
  carveRect(tiles, cfg.teleportGate.tx - 1, cfg.teleportGate.ty - 1, cfg.teleportGate.tx + 1, cfg.teleportGate.ty + 2, WorldTileKind.Stone);

  // Perimeter trees framing Havenfall without overlapping any district buildings or paths
  const decoTrees: TileCoord[] = [
    { x: 1, y: 2 }, { x: 1, y: 5 }, { x: 9, y: 2 }, { x: 10, y: 3 },
    { x: 20, y: 2 }, { x: 28, y: 2 }, { x: 28, y: 5 },
    { x: 1, y: 12 }, { x: 2, y: 14 }, { x: 28, y: 11 }, { x: 27, y: 14 },
    { x: 1, y: 19 }, { x: 1, y: 22 }, { x: 8, y: 22 },
    { x: 21, y: 22 }, { x: 28, y: 19 }, { x: 28, y: 22 },
  ];
  for (const t of decoTrees) tiles[t.y][t.x] = WorldTileKind.Tree;

  const solidGrid = buildSolidGrid(tiles);
  for (const s of collectHavenfallSolidTiles()) {
    if (s.y >= 0 && s.y < cfg.rows && s.x >= 0 && s.x < cfg.cols) {
      solidGrid[s.y][s.x] = true;
    }
  }

  return {
    mapId: `town_${Date.now()}`,
    zone: 'TOWN',
    cols: cfg.cols,
    rows: cfg.rows,
    tiles,
    solidGrid,
    biomeIndex: 0,
    biomeId: 'emerald_forest',
    pathCoords: collectPathCoords(tiles),
    camps: [],
    shrineSpots: [],
    oreSpots: [],
    herbSpots: [],
    chestSpots: [],
  };
}

function generateBossArena(biomeId: BiomeId): WorldMapData {
  const cfg = WORLD_CONFIG.bossArena;
  const tiles = makeGrid(cfg.cols, cfg.rows, WorldTileKind.Stone);
  carveRect(tiles, 0, 0, cfg.cols - 1, 0, WorldTileKind.Wall);
  carveRect(tiles, 0, cfg.rows - 1, cfg.cols - 1, cfg.rows - 1, WorldTileKind.Wall);
  carveRect(tiles, 0, 0, 0, cfg.rows - 1, WorldTileKind.Wall);
  carveRect(tiles, cfg.cols - 1, 0, cfg.cols - 1, cfg.rows - 1, WorldTileKind.Wall);
  for (const p of cfg.pillars) {
    tiles[p.ty][p.tx] = WorldTileKind.Pillar;
  }
  return {
    mapId: `boss_${biomeId}_${Date.now()}`,
    zone: 'BOSS_ARENA',
    cols: cfg.cols,
    rows: cfg.rows,
    tiles,
    solidGrid: buildSolidGrid(tiles),
    biomeIndex: 0,
    biomeId,
    pathCoords: [],
    camps: [],
    shrineSpots: [],
    oreSpots: [],
    herbSpots: [],
    chestSpots: [],
  };
}

export function generateWorldMap(
  zone: ZoneId,
  floor: number,
  biomeId: BiomeId = 'emerald_forest',
  customSeed?: number,
): WorldMapData {
  if (zone === 'TOWN') return generateTown();
  if (zone === 'FIELD') {
    if (floor === 1 && biomeId === 'emerald_forest') {
      return generateEmeraldDeepwoodMap(floor, customSeed ?? 6001);
    }
    return generateFieldMap(floor, biomeId, customSeed);
  }
  return generateBossArena(biomeId);
}
