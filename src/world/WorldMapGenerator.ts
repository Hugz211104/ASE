import { WorldTileKind, type TileCoord, type ZoneId } from '../config/constants';
import type { BiomeId } from '../config/environmentConfig';
import { WORLD_CONFIG, type CampConfig } from '../config/worldConfig';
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

  carveLine(tiles, cfg.blacksmith.tx - 1, cfg.blacksmith.ty, cfg.plaza.x1, cfg.blacksmith.ty, 1, WorldTileKind.Dirt);
  carveLine(tiles, cfg.plaza.x2, cfg.teleportGate.ty, cfg.teleportGate.tx + 1, cfg.teleportGate.ty, 1, WorldTileKind.Dirt);
  carveRect(tiles, cfg.blacksmith.tx - 1, cfg.blacksmith.ty - 1, cfg.blacksmith.tx + 2, cfg.blacksmith.ty + 2, WorldTileKind.Stone);
  carveRect(tiles, cfg.teleportGate.tx - 1, cfg.teleportGate.ty - 1, cfg.teleportGate.tx + 1, cfg.teleportGate.ty + 2, WorldTileKind.Stone);

  const decoTrees: TileCoord[] = [
    { x: 2, y: 2 }, { x: 4, y: 3 }, { x: 3, y: 17 }, { x: 5, y: 20 },
    { x: 26, y: 2 }, { x: 25, y: 4 }, { x: 26, y: 18 }, { x: 24, y: 20 },
    { x: 9, y: 4 }, { x: 21, y: 4 }, { x: 10, y: 20 }, { x: 20, y: 20 },
  ];
  for (const t of decoTrees) tiles[t.y][t.x] = WorldTileKind.Tree;

  return {
    mapId: `town_${Date.now()}`,
    zone: 'TOWN',
    cols: cfg.cols,
    rows: cfg.rows,
    tiles,
    solidGrid: buildSolidGrid(tiles),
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
  if (zone === 'FIELD') return generateFieldMap(floor, biomeId, customSeed);
  return generateBossArena(biomeId);
}
