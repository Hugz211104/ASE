import { WorldTileKind, type TileCoord, type ZoneId } from '../config/constants';
import type { BiomeId } from '../config/environmentConfig';
import { WORLD_CONFIG } from '../config/worldConfig';

export interface WorldMapData {
  zone: ZoneId;
  cols: number;
  rows: number;
  tiles: WorldTileKind[][];
  solidGrid: boolean[][];
  biomeIndex: number;
  biomeId: BiomeId;
  pathCoords: TileCoord[];
  oreSpots: TileCoord[];
  herbSpots: TileCoord[];
  chestSpots: TileCoord[];
}

function makeGrid(cols: number, rows: number, fill: WorldTileKind): WorldTileKind[][] {
  return Array.from({ length: rows }, () => Array<WorldTileKind>(cols).fill(fill));
}

function carveRect(tiles: WorldTileKind[][], x1: number, y1: number, x2: number, y2: number, kind: WorldTileKind): void {
  const rows = tiles.length;
  const cols = tiles[0].length;
  for (let y = Math.max(0, y1); y <= Math.min(rows - 1, y2); y += 1) {
    for (let x = Math.max(0, x1); x <= Math.min(cols - 1, x2); x += 1) {
      tiles[y][x] = kind;
    }
  }
}

function carveLine(
  tiles: WorldTileKind[][],
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  halfWidth: number,
  kind: WorldTileKind,
): void {
  const steps = Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1), 1);
  for (let i = 0; i <= steps; i += 1) {
    const t = i / steps;
    const cx = Math.round(x1 + (x2 - x1) * t);
    const cy = Math.round(y1 + (y2 - y1) * t);
    carveRect(tiles, cx - halfWidth, cy - halfWidth, cx + halfWidth, cy + halfWidth, kind);
  }
}

function buildSolidGrid(tiles: WorldTileKind[][]): boolean[][] {
  return tiles.map((row) =>
    row.map((t) => t === WorldTileKind.Tree || t === WorldTileKind.Wall || t === WorldTileKind.Pillar),
  );
}

function collectPathCoords(tiles: WorldTileKind[][]): TileCoord[] {
  const out: TileCoord[] = [];
  for (let y = 0; y < tiles.length; y += 2) {
    for (let x = 0; x < tiles[0].length; x += 2) {
      if (tiles[y][x] === WorldTileKind.Dirt || tiles[y][x] === WorldTileKind.Stone) {
        out.push({ x, y });
      }
    }
  }
  return out;
}

function generateTown(): WorldMapData {
  const cfg = WORLD_CONFIG.town;
  const tiles = makeGrid(cfg.cols, cfg.rows, WorldTileKind.Grass);

  // Outer wall border
  carveRect(tiles, 0, 0, cfg.cols - 1, 0, WorldTileKind.Wall);
  carveRect(tiles, 0, cfg.rows - 1, cfg.cols - 1, cfg.rows - 1, WorldTileKind.Wall);
  carveRect(tiles, 0, 0, 0, cfg.rows - 1, WorldTileKind.Wall);
  carveRect(tiles, cfg.cols - 1, 0, cfg.cols - 1, cfg.rows - 1, WorldTileKind.Wall);

  // North exit opening to Field
  carveRect(tiles, cfg.northExit.x1, 0, cfg.northExit.x2, cfg.plaza.y1, WorldTileKind.Dirt);

  // Stone plaza in center
  carveRect(tiles, cfg.plaza.x1, cfg.plaza.y1, cfg.plaza.x2, cfg.plaza.y2, WorldTileKind.Stone);

  // Paths connecting plaza to Blacksmith & Teleport Gate
  carveLine(tiles, cfg.blacksmith.tx - 1, cfg.blacksmith.ty, cfg.plaza.x1, cfg.blacksmith.ty, 1, WorldTileKind.Dirt);
  carveLine(tiles, cfg.plaza.x2, cfg.teleportGate.ty, cfg.teleportGate.tx + 1, cfg.teleportGate.ty, 1, WorldTileKind.Dirt);
  carveRect(tiles, cfg.blacksmith.tx - 1, cfg.blacksmith.ty - 1, cfg.blacksmith.tx + 2, cfg.blacksmith.ty + 2, WorldTileKind.Stone);
  carveRect(tiles, cfg.teleportGate.tx - 1, cfg.teleportGate.ty - 1, cfg.teleportGate.tx + 1, cfg.teleportGate.ty + 2, WorldTileKind.Stone);

  // Decorative corner trees inside town
  const decoTrees: TileCoord[] = [
    { x: 2, y: 2 }, { x: 4, y: 3 }, { x: 3, y: 17 }, { x: 5, y: 20 },
    { x: 26, y: 2 }, { x: 25, y: 4 }, { x: 26, y: 18 }, { x: 24, y: 20 },
    { x: 9, y: 4 }, { x: 21, y: 4 }, { x: 10, y: 20 }, { x: 20, y: 20 },
  ];
  for (const t of decoTrees) tiles[t.y][t.x] = WorldTileKind.Tree;

  return {
    zone: 'TOWN',
    cols: cfg.cols,
    rows: cfg.rows,
    tiles,
    solidGrid: buildSolidGrid(tiles),
    biomeIndex: 0,
    biomeId: 'emerald_forest',
    pathCoords: collectPathCoords(tiles),
    oreSpots: [],
    herbSpots: [],
    chestSpots: [],
  };
}

function generateField(floor: number, biomeId: BiomeId): WorldMapData {
  const cfg = WORLD_CONFIG.field;
  const { cols, rows, borderTiles } = cfg;
  const tiles = makeGrid(cols, rows, WorldTileKind.Grass);
  const biomeIndex = ((Math.max(1, floor) - 1) % cfg.biomes.length);

  // Outer 2-tile impenetrable tree border
  for (let y = 0; y < rows; y += 1) {
    for (let x = 0; x < cols; x += 1) {
      if (x < borderTiles || x >= cols - borderTiles || y < borderTiles || y >= rows - borderTiles) {
        tiles[y][x] = WorldTileKind.Tree;
      }
    }
  }

  // Deterministic pseudo-random seeded by floor
  let seed = (floor * 7919 + 1337) >>> 0;
  const rand = (): number => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 0xffffffff;
  };

  // Protected clear mask (roads, gates, camp arenas)
  const reserved = Array.from({ length: rows }, () => Array<boolean>(cols).fill(false));
  const markClearCircle = (cx: number, cy: number, r: number): void => {
    const r2 = r * r;
    for (let y = Math.max(borderTiles, cy - r); y <= Math.min(rows - borderTiles - 1, cy + r); y += 1) {
      for (let x = Math.max(borderTiles, cx - r); x <= Math.min(cols - borderTiles - 1, cx + r); x += 1) {
        if ((x - cx) * (x - cx) + (y - cy) * (y - cy) <= r2) reserved[y][x] = true;
      }
    }
  };

  // Main dirt highway: South Gate -> Crossroads -> North Boss Gate
  carveLine(tiles, cfg.southGate.tx, cfg.southGate.ty, cfg.crossroads.tx, cfg.crossroads.ty, 1, WorldTileKind.Dirt);
  carveLine(tiles, cfg.crossroads.tx, cfg.crossroads.ty, cfg.northBossGate.tx, cfg.northBossGate.ty, 1, WorldTileKind.Dirt);
  carveRect(tiles, cfg.southGate.tx - 2, cfg.southGate.ty - 2, cfg.southGate.tx + 2, cfg.southGate.ty + 1, WorldTileKind.Dirt);
  carveRect(tiles, cfg.northBossGate.tx - 2, cfg.northBossGate.ty - 1, cfg.northBossGate.tx + 2, cfg.northBossGate.ty + 2, WorldTileKind.Dirt);

  markClearCircle(cfg.southGate.tx, cfg.southGate.ty, cfg.gateClearRadiusTiles);
  markClearCircle(cfg.northBossGate.tx, cfg.northBossGate.ty, cfg.gateClearRadiusTiles);
  markClearCircle(cfg.crossroads.tx, cfg.crossroads.ty, 4);

  // Branch roads to all 5 camps
  for (const camp of cfg.camps) {
    const anchorY = camp.ty > 40 ? 48 : camp.ty > 20 ? 30 : 12;
    carveLine(tiles, cfg.crossroads.tx, anchorY, camp.tx, camp.ty, 1, WorldTileKind.Dirt);
    markClearCircle(camp.tx, camp.ty, cfg.campClearRadiusTiles);
  }

  // Reserve all dirt road tiles + 1-tile shoulder
  for (let y = borderTiles; y < rows - borderTiles; y += 1) {
    for (let x = borderTiles; x < cols - borderTiles; x += 1) {
      if (tiles[y][x] === WorldTileKind.Dirt) {
        for (let dy = -1; dy <= 1; dy += 1) {
          for (let dx = -1; dx <= 1; dx += 1) {
            const ny = y + dy;
            const nx = x + dx;
            if (ny >= 0 && ny < rows && nx >= 0 && nx < cols) reserved[ny][nx] = true;
          }
        }
      }
    }
  }

  // Reserve hidden chest corners so they are always reachable
  const chestSpots: TileCoord[] = [
    { x: 6, y: 56 },
    { x: 57, y: 8 },
  ];
  for (const ch of chestSpots) {
    carveLine(tiles, ch.x, ch.y, ch.x < 32 ? 14 : 48, ch.y < 32 ? 14 : 50, 0, WorldTileKind.Dirt);
    markClearCircle(ch.x, ch.y, 3);
  }

  // Scatter natural tree/rock clusters on non-reserved grass
  for (let i = 0; i < 42; i += 1) {
    const cx = borderTiles + 2 + Math.floor(rand() * (cols - borderTiles * 2 - 4));
    const cy = borderTiles + 2 + Math.floor(rand() * (rows - borderTiles * 2 - 4));
    const clusterR = rand() > 0.55 ? 2 : 1;
    const kind = rand() > 0.18 ? WorldTileKind.Tree : WorldTileKind.Pillar;
    for (let dy = -clusterR; dy <= clusterR; dy += 1) {
      for (let dx = -clusterR; dx <= clusterR; dx += 1) {
        const x = cx + dx;
        const y = cy + dy;
        if (x < borderTiles || x >= cols - borderTiles || y < borderTiles || y >= rows - borderTiles) continue;
        if (reserved[y][x] || tiles[y][x] !== WorldTileKind.Grass) continue;
        if (dx * dx + dy * dy <= clusterR * clusterR && rand() < 0.72) {
          tiles[y][x] = kind;
        }
      }
    }
  }

  // Place 6 ore spots & 5 herb spots on clear grass
  const pickOpenGrass = (count: number, minDist: number, existing: TileCoord[]): TileCoord[] => {
    const picked: TileCoord[] = [];
    for (let tries = 0; tries < 400 && picked.length < count; tries += 1) {
      const x = borderTiles + 3 + Math.floor(rand() * (cols - borderTiles * 2 - 6));
      const y = borderTiles + 3 + Math.floor(rand() * (rows - borderTiles * 2 - 6));
      if (tiles[y][x] !== WorldTileKind.Grass) continue;
      if (Math.hypot(x - cfg.southGate.tx, y - cfg.southGate.ty) < 5) continue;
      if (Math.hypot(x - cfg.northBossGate.tx, y - cfg.northBossGate.ty) < 5) continue;
      const tooClose = [...existing, ...picked].some((p) => Math.hypot(p.x - x, p.y - y) < minDist);
      if (tooClose) continue;
      picked.push({ x, y });
    }
    return picked;
  };

  const oreSpots = pickOpenGrass(cfg.harvest.oreCount, 7, chestSpots);
  const herbSpots = pickOpenGrass(cfg.harvest.herbCount, 6, [...chestSpots, ...oreSpots]);

  return {
    zone: 'FIELD',
    cols,
    rows,
    tiles,
    solidGrid: buildSolidGrid(tiles),
    biomeIndex,
    biomeId,
    pathCoords: collectPathCoords(tiles),
    oreSpots,
    herbSpots,
    chestSpots,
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
    zone: 'BOSS_ARENA',
    cols: cfg.cols,
    rows: cfg.rows,
    tiles,
    solidGrid: buildSolidGrid(tiles),
    biomeIndex: 0,
    biomeId,
    pathCoords: [],
    oreSpots: [],
    herbSpots: [],
    chestSpots: [],
  };
}

export function generateWorldMap(zone: ZoneId, floor: number, biomeId: BiomeId = 'emerald_forest'): WorldMapData {
  if (zone === 'TOWN') return generateTown();
  if (zone === 'FIELD') return generateField(floor, biomeId);
  return generateBossArena(biomeId);
}
