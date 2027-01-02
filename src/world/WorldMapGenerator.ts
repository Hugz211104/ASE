import { WorldTileKind, type TileCoord, type WorldLayer, type ZoneId } from '../config/constants';
import type { BiomeId } from '../config/environmentConfig';
import { collectHavenfallSolidTiles } from '../config/havenfallLayout';
import { WORLD_CONFIG, type CampConfig } from '../config/worldConfig';
import { generateEmeraldDeepwoodMap } from './EmeraldDeepwoodGenerator';
import { generateFieldMap } from './FieldMazeGenerator';
import { buildSolidGrid, carveRect, collectPathCoords, makeGrid } from './MapGridUtils';
import { generateScenicOverworldMap } from './OverworldScenicGenerator';
import { buildScenicPlayableWorldMap, isScenicPlayableFloor } from './ScenicPlayableMaps';
import { buildGuildHallWorldMap, isGuildHallFloor } from './GuildHallInteriorData';
import { getSettlementStyle } from './WorldLayerRules';
import {
  customMapToWorldMapData,
  loadAssignedOverworldMap,
  loadPlaytestMap,
  type PlacedProp,
} from './custom/CustomMapSchema';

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
  customProps?: readonly PlacedProp[];
}

function generateTown(): WorldMapData {
  const cfg = WORLD_CONFIG.town;
  const tiles = makeGrid(cfg.cols, cfg.rows, WorldTileKind.Grass);

  carveRect(tiles, 0, 0, cfg.cols - 1, 0, WorldTileKind.Wall);
  carveRect(tiles, 0, cfg.rows - 1, cfg.cols - 1, cfg.rows - 1, WorldTileKind.Wall);
  carveRect(tiles, 0, 0, 0, cfg.rows - 1, WorldTileKind.Wall);
  carveRect(tiles, cfg.cols - 1, 0, cfg.cols - 1, cfg.rows - 1, WorldTileKind.Wall);

  // Grand North-South Royal Stone Avenue (North Gate -> Central Plaza -> Market Boulevard)
  carveRect(tiles, cfg.northExit.x1, 0, cfg.northExit.x2, cfg.plaza.y1, WorldTileKind.Stone);
  carveRect(tiles, cfg.plaza.x1, cfg.plaza.y1, cfg.plaza.x2, cfg.plaza.y2, WorldTileKind.Stone);

  // Market Boulevard: clean uniform gravel market aprons (x=21..35) flanking central stone cobble avenue (x=26..30)
  // Every single one of the 6 stalls (x=22..23 & x=32..33, y=29..35) stands 100% on gravel, never half on grass!
  carveRect(tiles, 21, cfg.plaza.y2 + 1, 35, 37, WorldTileKind.Dirt);
  carveRect(tiles, 26, cfg.plaza.y2 + 1, 30, cfg.rows - 2, WorldTileKind.Stone);

  // Upper Ward Boulevard: Fallen Sky-Cathedral Stone Court (NW) <-> Central Avenue <-> Guild Stone Court (NE)
  carveRect(tiles, 7, 9, 48, 11, WorldTileKind.Dirt);
  carveRect(tiles, 7, 3, 18, 9, WorldTileKind.Stone);   // Full stone foundation under Cathedral & Ruins
  carveRect(tiles, 39, 5, 48, 11, WorldTileKind.Stone); // Full stone foundation under Guild Hall

  // Mid East-West Grand Boulevard: West Scenic Gate -> Blacksmith Stone Apron -> Plaza -> East Waystone Spire
  carveRect(tiles, 3, 20, 48, 22, WorldTileKind.Dirt);
  carveRect(tiles, 5, 17, 15, 22, WorldTileKind.Stone); // Full stone courtyard under Forge & Anvil
  carveRect(tiles, cfg.teleportGate.tx - 2, cfg.teleportGate.ty - 1, cfg.teleportGate.tx + 2, cfg.teleportGate.ty + 2, WorldTileKind.Stone);
  // Connector lane from East Waystone down to East Lotus Pond & SE Residential Street
  carveRect(tiles, 44, 22, 46, 30, WorldTileKind.Dirt);

  // South Residential Streets — strictly IN FRONT OF houses (y=34..36), NEVER cutting underneath house footprints!
  carveRect(tiles, 6, 34, 21, 36, WorldTileKind.Dirt);  // SW Street in front of Inn (29..32) & Cottage (30..32)
  carveRect(tiles, 12, 22, 13, 34, WorldTileKind.Dirt); // West artisan-to-inn connector lane (clear of houses)
  carveRect(tiles, 35, 35, 51, 37, WorldTileKind.Dirt); // SE Street in front of Manor (30..33) & Garden Cottage (31..33)

  // Perimeter & park trees aligned 1-to-1 with real oak & pine sprites placed by HavenfallRenderer
  const decoTrees: TileCoord[] = [
    { x: 2, y: 6 }, { x: 20, y: 6 }, { x: 36, y: 6 }, { x: 53, y: 6 },
    { x: 2, y: 15 }, { x: 53, y: 15 },
    { x: 2, y: 26 }, { x: 53, y: 26 },
    { x: 2, y: 39 }, { x: 20, y: 40 }, { x: 35, y: 40 }, { x: 53, y: 39 },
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

function generateTimberbrook(): WorldMapData {
  const cols = 30;
  const rows = 24;
  const tiles = makeGrid(cols, rows, WorldTileKind.Grass);
  carveRect(tiles, 0, 0, cols - 1, 0, WorldTileKind.Wall);
  carveRect(tiles, 0, rows - 1, cols - 1, rows - 1, WorldTileKind.Wall);
  carveRect(tiles, 0, 0, 0, rows - 1, WorldTileKind.Wall);
  carveRect(tiles, cols - 1, 0, cols - 1, rows - 1, WorldTileKind.Wall);

  // Open North & South rustic dirt roads passing straight through the timber village!
  carveRect(tiles, 14, 0, 16, rows - 1, WorldTileKind.Dirt);
  // Central dirt campfire clearing (NOT stone plaza!)
  carveRect(tiles, 11, 9, 19, 15, WorldTileKind.Dirt);
  carveRect(tiles, 5, 11, 25, 13, WorldTileKind.Dirt);
  carveRect(tiles, 6, 7, 14, 8, WorldTileKind.Dirt);
  carveRect(tiles, 16, 7, 24, 8, WorldTileKind.Dirt);

  const solidGrid = buildSolidGrid(tiles);
  // Solid building footprints matching Timberbrook's wooden cottages & towers
  for (const [bx, by, bw, bh] of [
    [4, 3, 3, 3], [22, 3, 4, 3], [3, 10, 3, 3], [4, 17, 3, 3], [23, 17, 3, 3],
    [11, 2, 2, 2], [17, 2, 2, 2],
  ]) {
    for (let dy = 0; dy < bh; dy += 1) {
      for (let dx = 0; dx < bw; dx += 1) solidGrid[by + dy][bx + dx] = true;
    }
  }
  return {
    mapId: `timberbrook_${Date.now()}`,
    zone: 'TOWN',
    cols,
    rows,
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

function generateIronhavenCitadel(): WorldMapData {
  // Grand Royal City: 38x30 (significantly larger than both villages!)
  const cols = 38;
  const rows = 30;
  const tiles = makeGrid(cols, rows, WorldTileKind.Grass);
  carveRect(tiles, 0, 0, cols - 1, 0, WorldTileKind.Wall);
  carveRect(tiles, 0, rows - 1, cols - 1, rows - 1, WorldTileKind.Wall);
  carveRect(tiles, 0, 0, 0, rows - 1, WorldTileKind.Wall);
  carveRect(tiles, cols - 1, 0, cols - 1, rows - 1, WorldTileKind.Wall);

  // Grand double-wide royal cobblestone boulevard & central citadel plaza
  carveRect(tiles, 17, 8, 21, rows - 1, WorldTileKind.Stone);
  carveRect(tiles, 11, 10, 27, 20, WorldTileKind.Stone);
  carveRect(tiles, 5, 14, 33, 16, WorldTileKind.Stone);
  carveRect(tiles, 6, 22, 32, 24, WorldTileKind.Dirt);

  const solidGrid = buildSolidGrid(tiles);
  for (const [bx, by, bw, bh] of [
    [15, 2, 8, 6], [6, 4, 5, 6], [27, 4, 5, 6],
    [12, 5, 2, 3], [24, 5, 2, 3], [14, 25, 2, 3], [22, 25, 2, 3],
    [5, 15, 3, 3], [5, 21, 3, 3], [30, 15, 3, 3], [30, 21, 3, 3],
  ]) {
    for (let dy = 0; dy < bh; dy += 1) {
      for (let dx = 0; dx < bw; dx += 1) {
        if (by + dy < rows && bx + dx < cols) solidGrid[by + dy][bx + dx] = true;
      }
    }
  }
  return {
    mapId: `ironhaven_citadel_${Date.now()}`,
    zone: 'TOWN',
    cols,
    rows,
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

export function generateWorldMap(
  zone: ZoneId,
  floor: number,
  biomeId: BiomeId = 'emerald_forest',
  customSeed?: number,
  layer?: WorldLayer,
): WorldMapData {
  if (zone === 'TOWN') {
    if (isGuildHallFloor(floor)) return buildGuildHallWorldMap();
    const style = getSettlementStyle(floor);
    if (style === 'grand_city') return generateIronhavenCitadel();
    if (style === 'wood_village') return generateTimberbrook();
    return generateTown();
  }
  if (zone === 'FIELD') {
    if (floor === 99) {
      const playtest = loadPlaytestMap();
      if (playtest) return customMapToWorldMapData(playtest, 99);
    }
    if (layer === 'overworld') {
      if (isScenicPlayableFloor(floor)) return buildScenicPlayableWorldMap(floor);
      const assigned = loadAssignedOverworldMap(floor);
      if (assigned) return customMapToWorldMapData(assigned, floor);
    }
    if (floor === 1 && biomeId === 'emerald_forest' && layer !== 'dungeon') {
      return generateEmeraldDeepwoodMap(floor, customSeed ?? 6001);
    }
    if (layer === 'overworld') {
      return generateScenicOverworldMap(floor, biomeId, customSeed);
    }
    return generateFieldMap(floor, biomeId, customSeed);
  }
  return generateBossArena(biomeId);
}
