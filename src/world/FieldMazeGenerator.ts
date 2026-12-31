import { WorldTileKind, type TileCoord } from '../config/constants';
import type { BiomeId } from '../config/environmentConfig';
import { WORLD_CONFIG, type CampConfig } from '../config/worldConfig';
import {
  buildSolidGrid,
  carveCircle,
  carveLine,
  carveRect,
  collectPathCoords,
  ensureReachable,
  isWalkableKind,
  makeGrid,
} from './MapGridUtils';
import type { WorldMapData } from './WorldMapGenerator';

/**
 * PoE2-Style Procedural Labyrinth / Winding Maze Field Generator:
 * Fills the 64x64 biome with solid walls/forest/caverns, then carves an 8x8 macro-cell
 * randomized DFS labyrinth with ~34% braiding loops, organic 3-tile jagged corridors,
 * spacious 5x5..7x7 Monster Camp chambers, Shrine Sanctuaries, and dead-end Secret Chest alcoves!
 */
export function generateFieldMap(floor: number, biomeId: BiomeId, customSeed?: number): WorldMapData {
  const cfg = WORLD_CONFIG.field;
  const { cols, rows, borderTiles } = cfg;
  const tiles = makeGrid(cols, rows, WorldTileKind.Tree);
  const biomeIndex = ((Math.max(1, floor) - 1) % cfg.biomes.length);

  let seed = (customSeed ?? ((Date.now() ^ Math.floor(Math.random() * 0xffffffff) ^ (floor * 7919)) >>> 0)) || 1337;
  const rand = (): number => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 0xffffffff;
  };
  const randInt = (min: number, max: number): number => min + Math.floor(rand() * (max - min + 1));

  // 1. 8x8 Macro-Cell Labyrinth Grid (centers at 7 + gx*7, 7 + gy*7 -> [7..56])
  const GW = 8;
  const GH = 8;
  const cellCenter = (gx: number, gy: number): TileCoord => ({
    x: 7 + gx * 7,
    y: 7 + gy * 7,
  });

  const centers: TileCoord[][] = Array.from({ length: GH }, (_, gy) =>
    Array.from({ length: GW }, (_, gx) => {
      const base = cellCenter(gx, gy);
      const isEdge = gx === 0 || gx === GW - 1 || gy === 0 || gy === GH - 1;
      return {
        x: isEdge ? base.x : base.x + randInt(-1, 1),
        y: isEdge ? base.y : base.y + randInt(-1, 1),
      };
    }),
  );

  const adj: Array<Array<Array<[number, number]>>> = Array.from({ length: GH }, () =>
    Array.from({ length: GW }, () => []),
  );
  const hasEdge = (ax: number, ay: number, bx: number, by: number): boolean =>
    adj[ay][ax].some(([nx, ny]) => nx === bx && ny === by);
  const addEdge = (ax: number, ay: number, bx: number, by: number): void => {
    if (hasEdge(ax, ay, bx, by)) return;
    adj[ay][ax].push([bx, by]);
    adj[by][bx].push([ax, ay]);
  };

  // Randomized DFS Recursive Backtracker starting from South Gate entry cell (4, 7)
  const visitedCell = Array.from({ length: GH }, () => Array<boolean>(GW).fill(false));
  const stack: Array<[number, number]> = [[4, 7]];
  visitedCell[7][4] = true;
  const dirs4: ReadonlyArray<[number, number]> = [[1, 0], [-1, 0], [0, 1], [0, -1]];

  while (stack.length > 0) {
    const [cx, cy] = stack[stack.length - 1];
    const neighbors: Array<[number, number]> = [];
    for (const [dx, dy] of dirs4) {
      const nx = cx + dx;
      const ny = cy + dy;
      if (nx >= 0 && nx < GW && ny >= 0 && ny < GH && !visitedCell[ny][nx]) {
        neighbors.push([nx, ny]);
      }
    }
    if (neighbors.length === 0) {
      stack.pop();
      continue;
    }
    const [nx, ny] = neighbors[Math.floor(rand() * neighbors.length)];
    addEdge(cx, cy, nx, ny);
    visitedCell[ny][nx] = true;
    stack.push([nx, ny]);
  }

  // PoE2 Braiding: open ~30% extra loop corridors while preserving dead-end alcoves for Secret Chests
  const deadEndCandidates: Array<[number, number]> = [];
  for (let gy = 0; gy < GH; gy += 1) {
    for (let gx = 0; gx < GW; gx += 1) {
      if (adj[gy][gx].length === 1 && !(gx === 4 && gy === 7) && !(gx === 4 && gy === 0)) {
        deadEndCandidates.push([gx, gy]);
      }
    }
  }
  const protectedDeadEnds = new Set<string>();
  deadEndCandidates.sort(() => rand() - 0.5);
  for (const [dx, dy] of deadEndCandidates.slice(0, 3)) {
    protectedDeadEnds.add(`${dx},${dy}`);
  }

  for (let gy = 0; gy < GH; gy += 1) {
    for (let gx = 0; gx < GW; gx += 1) {
      if (protectedDeadEnds.has(`${gx},${gy}`)) continue;
      if (gx + 1 < GW && !hasEdge(gx, gy, gx + 1, gy) && !protectedDeadEnds.has(`${gx + 1},${gy}`) && rand() < 0.3) {
        addEdge(gx, gy, gx + 1, gy);
      }
      if (gy + 1 < GH && !hasEdge(gx, gy, gx, gy + 1) && !protectedDeadEnds.has(`${gx},${gy + 1}`) && rand() < 0.3) {
        addEdge(gx, gy, gx, gy + 1);
      }
    }
  }

  // 2. Carve organic 3-tile-wide corridors + center Dirt trail
  const carveCorridor = (a: TileCoord, b: TileCoord): void => {
    const midX = Math.round((a.x + b.x) / 2) + (Math.abs(a.x - b.x) < 2 ? randInt(-1, 1) : 0);
    const midY = Math.round((a.y + b.y) / 2) + (Math.abs(a.y - b.y) < 2 ? randInt(-1, 1) : 0);
    carveLine(tiles, a.x, a.y, midX, midY, 1, WorldTileKind.Grass, borderTiles);
    carveLine(tiles, midX, midY, b.x, b.y, 1, WorldTileKind.Grass, borderTiles);
    carveLine(tiles, a.x, a.y, midX, midY, 0, WorldTileKind.Dirt, borderTiles);
    carveLine(tiles, midX, midY, b.x, b.y, 0, WorldTileKind.Dirt, borderTiles);
  };

  for (let gy = 0; gy < GH; gy += 1) {
    for (let gx = 0; gx < GW; gx += 1) {
      const a = centers[gy][gx];
      carveCircle(tiles, a.x, a.y, 1.8, WorldTileKind.Grass, borderTiles);
      for (const [nx, ny] of adj[gy][gx]) {
        if (nx > gx || ny > gy) carveCorridor(a, centers[ny][nx]);
      }
    }
  }

  // 3. Carve South Gate Sanctuary & North Boss Gate Forecourt
  const sg = cfg.southGate;
  const ng = cfg.northBossGate;
  carveCircle(tiles, sg.tx, sg.ty - 1, 3.2, WorldTileKind.Grass, borderTiles);
  carveRect(tiles, sg.tx - 2, sg.ty - 2, sg.tx + 2, sg.ty + 1, WorldTileKind.Dirt);
  carveCorridor({ x: sg.tx, y: sg.ty - 1 }, centers[7][3]);
  carveCorridor({ x: sg.tx, y: sg.ty - 1 }, centers[7][4]);

  carveCircle(tiles, ng.tx, ng.ty + 1, 3.2, WorldTileKind.Grass, borderTiles);
  carveRect(tiles, ng.tx - 2, ng.ty - 1, ng.tx + 2, ng.ty + 2, WorldTileKind.Dirt);
  carveCorridor({ x: ng.tx, y: ng.ty + 1 }, centers[0][3]);
  carveCorridor({ x: ng.tx, y: ng.ty + 1 }, centers[0][4]);

  // 4. Carve 5 spacious Monster Camp Chambers across labyrinth quadrants
  const usedCells = new Set<string>(['3,7', '4,7', '3,0', '4,0']);
  const pickCellInBox = (x1: number, x2: number, y1: number, y2: number): [number, number] => {
    const pool: Array<[number, number]> = [];
    for (let gy = y1; gy <= y2; gy += 1) {
      for (let gx = x1; gx <= x2; gx += 1) {
        if (!usedCells.has(`${gx},${gy}`)) pool.push([gx, gy]);
      }
    }
    if (pool.length === 0) return [x1, y1];
    const chosen = pool[Math.floor(rand() * pool.length)];
    usedCells.add(`${chosen[0]},${chosen[1]}`);
    return chosen;
  };

  const campBoxes: Array<[number, number, number, number]> = [
    [0, 2, 5, 7],
    [5, 7, 5, 7],
    [0, 2, 2, 4],
    [5, 7, 2, 4],
    [2, 5, 1, 2],
  ];

  const camps: CampConfig[] = [];
  cfg.camps.forEach((tpl, i) => {
    const [x1, x2, y1, y2] = campBoxes[i % campBoxes.length];
    const [gx, gy] = pickCellInBox(x1, x2, y1, y2);
    const c = centers[gy][gx];
    const chamberR = tpl.isEliteCamp ? 3.5 : 3.0;
    carveCircle(tiles, c.x, c.y, chamberR, WorldTileKind.Grass, borderTiles);
    carveCircle(tiles, c.x, c.y, 1.6, WorldTileKind.Dirt, borderTiles);
    camps.push({ ...tpl, tx: c.x, ty: c.y });
  });

  // 5. Place 2 Diablo Shrines in mid-maze sanctuary chambers
  const shrineSpots: TileCoord[] = [];
  for (const [x1, x2, y1, y2] of [[1, 3, 3, 5], [4, 6, 2, 5]] as Array<[number, number, number, number]>) {
    const [gx, gy] = pickCellInBox(x1, x2, y1, y2);
    const c = centers[gy][gx];
    carveCircle(tiles, c.x, c.y, 2.4, WorldTileKind.Grass, borderTiles);
    carveRect(tiles, c.x - 1, c.y - 1, c.x + 1, c.y + 1, WorldTileKind.Dirt);
    shrineSpots.push({ x: c.x, y: c.y });
  }

  // 6. Place 2 Secret Chests inside labyrinth dead-ends
  const chestSpots: TileCoord[] = [];
  const remainingDeadEnds: Array<[number, number]> = [];
  for (let gy = 0; gy < GH; gy += 1) {
    for (let gx = 0; gx < GW; gx += 1) {
      if (!usedCells.has(`${gx},${gy}`) && adj[gy][gx].length === 1) {
        remainingDeadEnds.push([gx, gy]);
      }
    }
  }
  remainingDeadEnds.sort(() => rand() - 0.5);
  for (let i = 0; i < 2; i += 1) {
    let gx: number;
    let gy: number;
    if (remainingDeadEnds.length > 0) {
      [gx, gy] = remainingDeadEnds.pop()!;
      usedCells.add(`${gx},${gy}`);
    } else {
      [gx, gy] = i === 0 ? pickCellInBox(0, 1, 5, 7) : pickCellInBox(6, 7, 0, 2);
    }
    const c = centers[gy][gx];
    carveCircle(tiles, c.x, c.y, 2.1, WorldTileKind.Grass, borderTiles);
    tiles[c.y][c.x] = WorldTileKind.Dirt;
    chestSpots.push({ x: c.x, y: c.y });
  }

  // 7. Sprinkle Biome Pillars along exposed labyrinth walls without pinching 1-tile corridors
  for (let y = borderTiles; y < rows - borderTiles; y += 1) {
    for (let x = borderTiles; x < cols - borderTiles; x += 1) {
      if (tiles[y][x] !== WorldTileKind.Tree) continue;
      const wN = isWalkableKind(tiles[y - 1][x]);
      const wS = isWalkableKind(tiles[y + 1][x]);
      const wW = isWalkableKind(tiles[y][x - 1]);
      const wE = isWalkableKind(tiles[y][x + 1]);
      const touchesFloor = wN || wS || wW || wE;
      // Avoid creating awkward 1-tile choke pillars squeezed between opposing walkways
      const pinches = (wN && wS) || (wW && wE);
      if (touchesFloor && !pinches && rand() < 0.22) {
        tiles[y][x] = WorldTileKind.Pillar;
      }
    }
  }

  // 8. BFS Guaranteed Reachability verification across all POIs
  const reachable = ensureReachable(
    tiles,
    sg.tx,
    sg.ty,
    [
      { x: ng.tx, y: ng.ty },
      ...camps.map((c) => ({ x: c.tx, y: c.ty })),
      ...shrineSpots,
      ...chestSpots,
    ],
    borderTiles,
  );

  // 9. Place Ore & Herb nodes strictly on guaranteed reachable walkable maze tiles
  const walkablePool: TileCoord[] = [];
  for (let y = borderTiles + 1; y < rows - borderTiles - 1; y += 1) {
    for (let x = borderTiles + 1; x < cols - borderTiles - 1; x += 1) {
      if (reachable[y * cols + x] && tiles[y][x] === WorldTileKind.Grass) {
        if (Math.hypot(x - sg.tx, y - sg.ty) < 5) continue;
        if (Math.hypot(x - ng.tx, y - ng.ty) < 5) continue;
        walkablePool.push({ x, y });
      }
    }
  }
  const pickHarvestNodes = (count: number, minDist: number, existing: TileCoord[]): TileCoord[] => {
    const picked: TileCoord[] = [];
    for (let tries = 0; tries < 500 && picked.length < count && walkablePool.length > 0; tries += 1) {
      const cand = walkablePool[Math.floor(rand() * walkablePool.length)];
      if ([...existing, ...picked].some((p) => Math.hypot(p.x - cand.x, p.y - cand.y) < minDist)) continue;
      picked.push(cand);
    }
    return picked;
  };

  const occupied = [...chestSpots, ...shrineSpots, ...camps.map((c) => ({ x: c.tx, y: c.ty }))];
  const oreSpots = pickHarvestNodes(cfg.harvest.oreCount, 6, occupied);
  const herbSpots = pickHarvestNodes(cfg.harvest.herbCount, 5, [...occupied, ...oreSpots]);

  return {
    mapId: `maze_${floor}_${biomeId}_${seed.toString(36)}`,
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
