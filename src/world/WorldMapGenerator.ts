import { WorldTileKind, type TileCoord, type ZoneId } from '../config/constants';
import type { BiomeId } from '../config/environmentConfig';
import { WORLD_CONFIG, type CampConfig } from '../config/worldConfig';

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

/**
 * Organic winding road carver: combines quadratic midpoint displacement with gentle drunkard
 * lateral jitter so paths meander naturally like Path of Exile / Diablo zones instead of straight grids.
 */
function carveOrganicRoad(
  tiles: WorldTileKind[][],
  ax: number,
  ay: number,
  bx: number,
  by: number,
  halfWidth: number,
  border: number,
  rand: () => number,
  pathTracker: TileCoord[],
): void {
  const rows = tiles.length;
  const cols = tiles[0].length;
  const clampX = (v: number) => Math.max(border + 2, Math.min(cols - border - 3, Math.round(v)));
  const clampY = (v: number) => Math.max(border + 2, Math.min(rows - border - 3, Math.round(v)));

  const dx = bx - ax;
  const dy = by - ay;
  const dist = Math.hypot(dx, dy) || 1;
  // Perpendicular bend for natural S/C curve
  const bend = (rand() - 0.5) * Math.min(18, dist * 0.65);
  const mx = clampX((ax + bx) / 2 + (-dy / dist) * bend);
  const my = clampY((ay + by) / 2 + (dx / dist) * bend);

  const steps = Math.max(8, Math.ceil(dist * 1.4));
  let jitterX = 0;
  let jitterY = 0;
  for (let i = 0; i <= steps; i += 1) {
    const t = i / steps;
    const inv = 1 - t;
    // Quadratic Bezier point
    const qx = inv * inv * ax + 2 * inv * t * mx + t * t * bx;
    const qy = inv * inv * ay + 2 * inv * t * my + t * t * by;
    // Gentle organic wander that vanishes cleanly near endpoints
    const amp = Math.sin(t * Math.PI);
    jitterX = jitterX * 0.65 + (rand() - 0.5) * 1.6 * amp;
    jitterY = jitterY * 0.65 + (rand() - 0.5) * 1.6 * amp;
    const cx = clampX(qx + jitterX);
    const cy = clampY(qy + jitterY);
    carveRect(tiles, cx - halfWidth, cy - halfWidth, cx + halfWidth, cy + halfWidth, WorldTileKind.Dirt);
    if (i % 2 === 0) pathTracker.push({ x: cx, y: cy });
  }
}

function buildSolidGrid(tiles: WorldTileKind[][]): boolean[][] {
  return tiles.map((row) =>
    row.map((t) => t === WorldTileKind.Tree || t === WorldTileKind.Wall || t === WorldTileKind.Pillar),
  );
}

function collectPathCoords(tiles: WorldTileKind[][]): TileCoord[] {
  const out: TileCoord[] = [];
  for (let y = 0; y < tiles.length; y += 1) {
    for (let x = 0; x < tiles[0].length; x += 1) {
      if (tiles[y][x] === WorldTileKind.Dirt || tiles[y][x] === WorldTileKind.Stone) {
        out.push({ x, y });
      }
    }
  }
  return out;
}

function ensureReachable(
  tiles: WorldTileKind[][],
  startX: number,
  startY: number,
  targets: readonly TileCoord[],
): void {
  const rows = tiles.length;
  const cols = tiles[0].length;
  const visited = new Uint8Array(rows * cols);
  const walkable = (x: number, y: number): boolean => {
    if (x < 0 || y < 0 || x >= cols || y >= rows) return false;
    const k = tiles[y][x];
    return k !== WorldTileKind.Tree && k !== WorldTileKind.Wall && k !== WorldTileKind.Pillar;
  };
  const qx: number[] = [startX];
  const qy: number[] = [startY];
  visited[startY * cols + startX] = 1;
  let head = 0;
  const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  while (head < qx.length) {
    const cx = qx[head];
    const cy = qy[head];
    head += 1;
    for (const [dx, dy] of dirs) {
      const nx = cx + dx;
      const ny = cy + dy;
      if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;
      const idx = ny * cols + nx;
      if (visited[idx] || !walkable(nx, ny)) continue;
      visited[idx] = 1;
      qx.push(nx);
      qy.push(ny);
    }
  }
  for (const tgt of targets) {
    const idx = tgt.y * cols + tgt.x;
    if (!visited[idx]) {
      carveLine(tiles, startX, startY, tgt.x, tgt.y, 1, WorldTileKind.Dirt);
    }
  }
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

function generateField(floor: number, biomeId: BiomeId, customSeed?: number): WorldMapData {
  const cfg = WORLD_CONFIG.field;
  const { cols, rows, borderTiles } = cfg;
  const tiles = makeGrid(cols, rows, WorldTileKind.Grass);
  const biomeIndex = ((Math.max(1, floor) - 1) % cfg.biomes.length);

  // Outer impenetrable biome border (Forest trees / Ocean water / Cave wall / Crystal wall)
  for (let y = 0; y < rows; y += 1) {
    for (let x = 0; x < cols; x += 1) {
      if (x < borderTiles || x >= cols - borderTiles || y < borderTiles || y >= rows - borderTiles) {
        tiles[y][x] = WorldTileKind.Tree;
      }
    }
  }

  // Fresh random seed every run so road networks & POI placements are truly procedural!
  let seed = (customSeed ?? ((Date.now() ^ Math.floor(Math.random() * 0xffffffff) ^ (floor * 7919)) >>> 0)) || 1337;
  const rand = (): number => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 0xffffffff;
  };
  const randInt = (min: number, max: number): number => min + Math.floor(rand() * (max - min + 1));

  const reserved = Array.from({ length: rows }, () => Array<boolean>(cols).fill(false));
  const markClearCircle = (cx: number, cy: number, r: number): void => {
    const r2 = r * r;
    for (let y = Math.max(borderTiles, cy - r); y <= Math.min(rows - borderTiles - 1, cy + r); y += 1) {
      for (let x = Math.max(borderTiles, cx - r); x <= Math.min(cols - borderTiles - 1, cx + r); x += 1) {
        if ((x - cx) * (x - cx) + (y - cy) * (y - cy) <= r2) reserved[y][x] = true;
      }
    }
  };

  // 1. Carve organic meandering main highway from South Gate -> 3 randomized waypoints -> North Boss Gate
  const spineWaypoints: TileCoord[] = [
    { x: cfg.southGate.tx, y: cfg.southGate.ty },
    { x: randInt(13, 50), y: randInt(42, 49) },
    { x: randInt(12, 51), y: randInt(27, 36) },
    { x: randInt(13, 50), y: randInt(13, 21) },
    { x: cfg.northBossGate.tx, y: cfg.northBossGate.ty },
  ];
  // Encourage dramatic S-curve bends when waypoints align too closely
  if (Math.abs(spineWaypoints[1].x - spineWaypoints[2].x) < 12) {
    spineWaypoints[2].x = spineWaypoints[1].x > 32 ? randInt(12, 24) : randInt(40, 52);
  }
  if (Math.abs(spineWaypoints[2].x - spineWaypoints[3].x) < 12) {
    spineWaypoints[3].x = spineWaypoints[2].x > 32 ? randInt(12, 25) : randInt(39, 52);
  }

  const roadAnchors: TileCoord[] = [];
  for (let i = 0; i < spineWaypoints.length - 1; i += 1) {
    const a = spineWaypoints[i];
    const b = spineWaypoints[i + 1];
    carveOrganicRoad(tiles, a.x, a.y, b.x, b.y, 1, borderTiles, rand, roadAnchors);
  }

  carveRect(tiles, cfg.southGate.tx - 2, cfg.southGate.ty - 2, cfg.southGate.tx + 2, cfg.southGate.ty + 1, WorldTileKind.Dirt);
  carveRect(tiles, cfg.northBossGate.tx - 2, cfg.northBossGate.ty - 1, cfg.northBossGate.tx + 2, cfg.northBossGate.ty + 2, WorldTileKind.Dirt);
  markClearCircle(cfg.southGate.tx, cfg.southGate.ty, cfg.gateClearRadiusTiles);
  markClearCircle(cfg.northBossGate.tx, cfg.northBossGate.ty, cfg.gateClearRadiusTiles);
  for (const wp of spineWaypoints) markClearCircle(wp.x, wp.y, 3);

  // 2. Procedurally place 5 Monster Camps (well-spaced across quadrants, Elite Camp in northern half)
  const campTemplates = cfg.camps;
  const camps: CampConfig[] = [];
  const usedSpots: TileCoord[] = [
    { x: cfg.southGate.tx, y: cfg.southGate.ty },
    { x: cfg.northBossGate.tx, y: cfg.northBossGate.ty },
  ];

  const pickSpacedSpot = (minX: number, maxX: number, minY: number, maxY: number, minDist: number): TileCoord => {
    for (let tries = 0; tries < 220; tries += 1) {
      const x = randInt(minX, maxX);
      const y = randInt(minY, maxY);
      if (usedSpots.every((s) => Math.hypot(s.x - x, s.y - y) >= minDist)) {
        return { x, y };
      }
    }
    return { x: randInt(minX, maxX), y: randInt(minY, maxY) };
  };

  const zonesForCamps: Array<[number, number, number, number]> = [
    [9, 26, 36, 52],   // SW
    [38, 54, 36, 52],  // SE
    [9, 26, 18, 34],   // NW
    [38, 54, 18, 34],  // NE
    [14, 50, 10, 22],  // Elite deep north!
  ];

  campTemplates.forEach((tpl, i) => {
    const [x1, x2, y1, y2] = zonesForCamps[i % zonesForCamps.length];
    const pos = pickSpacedSpot(x1, x2, y1, y2, 12);
    usedSpots.push(pos);
    camps.push({ ...tpl, tx: pos.x, ty: pos.y });
    markClearCircle(pos.x, pos.y, cfg.campClearRadiusTiles);
    // Connect each camp to its nearest main-highway anchor via an organic winding branch trail!
    let nearest = spineWaypoints[2];
    let bestD = Infinity;
    for (const a of roadAnchors) {
      const d = Math.hypot(a.x - pos.x, a.y - pos.y);
      if (d < bestD) { bestD = d; nearest = a; }
    }
    carveOrganicRoad(tiles, pos.x, pos.y, nearest.x, nearest.y, 1, borderTiles, rand, roadAnchors);
  });

  // Add 1–2 scenic loop shortcuts connecting neighboring camps so the map feels open & non-linear!
  if (camps.length >= 4) {
    carveOrganicRoad(tiles, camps[0].tx, camps[0].ty, camps[2].tx, camps[2].ty, 0, borderTiles, rand, roadAnchors);
    if (rand() < 0.75) {
      carveOrganicRoad(tiles, camps[1].tx, camps[1].ty, camps[3].tx, camps[3].ty, 0, borderTiles, rand, roadAnchors);
    }
  }

  // 3. Procedurally place 2 Diablo Shrines along scenic junctions + 2 Secret Chest alcoves
  const shrineSpots: TileCoord[] = [
    pickSpacedSpot(10, 52, 30, 50, 9),
    pickSpacedSpot(10, 52, 12, 29, 9),
  ];
  for (const sh of shrineSpots) {
    usedSpots.push(sh);
    markClearCircle(sh.x, sh.y, 3);
    let nearest = roadAnchors[0] ?? spineWaypoints[1];
    let bestD = Infinity;
    for (const a of roadAnchors) {
      const d = Math.hypot(a.x - sh.x, a.y - sh.y);
      if (d < bestD) { bestD = d; nearest = a; }
    }
    carveOrganicRoad(tiles, sh.x, sh.y, nearest.x, nearest.y, 0, borderTiles, rand, roadAnchors);
  }

  const chestSpots: TileCoord[] = [
    pickSpacedSpot(6, 18, 44, 57, 8),
    pickSpacedSpot(46, 58, 7, 22, 8),
  ];
  for (const ch of chestSpots) {
    usedSpots.push(ch);
    markClearCircle(ch.x, ch.y, 3);
    let nearest = roadAnchors[0] ?? spineWaypoints[2];
    let bestD = Infinity;
    for (const a of roadAnchors) {
      const d = Math.hypot(a.x - ch.x, a.y - ch.y);
      if (d < bestD) { bestD = d; nearest = a; }
    }
    carveOrganicRoad(tiles, ch.x, ch.y, nearest.x, nearest.y, 0, borderTiles, rand, roadAnchors);
  }

  // Reserve all dirt roads + 1-tile shoulder so trees/pillars never block paths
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

  // 4. Scatter natural organic forest / stalagmite / crystal clusters on open terrain
  for (let i = 0; i < 48; i += 1) {
    const cx = randInt(borderTiles + 2, cols - borderTiles - 3);
    const cy = randInt(borderTiles + 2, rows - borderTiles - 3);
    const clusterR = rand() > 0.5 ? 2 : 1;
    const kind = rand() > 0.22 ? WorldTileKind.Tree : WorldTileKind.Pillar;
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

  // 5. BFS Guaranteed Reachability verification across all POIs!
  ensureReachable(tiles, cfg.southGate.tx, cfg.southGate.ty, [
    { x: cfg.northBossGate.tx, y: cfg.northBossGate.ty },
    ...camps.map((c) => ({ x: c.tx, y: c.ty })),
    ...shrineSpots,
    ...chestSpots,
  ]);

  // 6. Place ore & herb nodes on open grass
  const pickOpenGrass = (count: number, minDist: number, existing: TileCoord[]): TileCoord[] => {
    const picked: TileCoord[] = [];
    for (let tries = 0; tries < 400 && picked.length < count; tries += 1) {
      const x = randInt(borderTiles + 3, cols - borderTiles - 4);
      const y = randInt(borderTiles + 3, rows - borderTiles - 4);
      if (tiles[y][x] !== WorldTileKind.Grass) continue;
      if (Math.hypot(x - cfg.southGate.tx, y - cfg.southGate.ty) < 5) continue;
      if (Math.hypot(x - cfg.northBossGate.tx, y - cfg.northBossGate.ty) < 5) continue;
      if ([...existing, ...picked].some((p) => Math.hypot(p.x - x, p.y - y) < minDist)) continue;
      picked.push({ x, y });
    }
    return picked;
  };

  const oreSpots = pickOpenGrass(cfg.harvest.oreCount, 7, [...chestSpots, ...shrineSpots]);
  const herbSpots = pickOpenGrass(cfg.harvest.herbCount, 6, [...chestSpots, ...shrineSpots, ...oreSpots]);

  return {
    mapId: `field_${floor}_${biomeId}_${seed.toString(36)}`,
    zone: 'FIELD',
    cols,
    rows,
    tiles,
    solidGrid: buildSolidGrid(tiles),
    biomeIndex,
    biomeId,
    pathCoords: collectPathCoords(tiles),
    camps,
    shrineSpots,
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

export function generateWorldMap(zone: ZoneId, floor: number, biomeId: BiomeId = 'emerald_forest', customSeed?: number): WorldMapData {
  if (zone === 'TOWN') return generateTown();
  if (zone === 'FIELD') return generateField(floor, biomeId, customSeed);
  return generateBossArena(biomeId);
}
