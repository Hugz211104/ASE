import type { TileCoord } from '../config/constants';

export type ScenicRegionKey =
  | 'sakura_valley'
  | 'frostveil_highlands'
  | 'goldenwind_plains'
  | 'luminara_grove'
  | 'aetherfall';

export type ScenicCell =
  | 'grass'
  | 'flower'
  | 'dirt'
  | 'stone'
  | 'water'
  | 'cliff'
  | 'plateau'
  | 'stairs'
  | 'bridge'
  | 'void';

export const SCENIC_GRID_COLS = 40;
export const SCENIC_GRID_ROWS = 25;

export function scenicHash(x: number, y: number, seed = 17): number {
  const n = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453123;
  return n - Math.floor(n);
}

export function isScenicCellSolid(cell: ScenicCell): boolean {
  return cell === 'water' || cell === 'cliff' || cell === 'void';
}

function makeGrid(fill: ScenicCell): ScenicCell[][] {
  return Array.from({ length: SCENIC_GRID_ROWS }, () =>
    Array.from({ length: SCENIC_GRID_COLS }, () => fill),
  );
}

function setCell(g: ScenicCell[][], x: number, y: number, c: ScenicCell): void {
  if (x >= 0 && x < SCENIC_GRID_COLS && y >= 0 && y < SCENIC_GRID_ROWS) {
    g[y][x] = c;
  }
}

function fillEllipse(
  g: ScenicCell[][],
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  c: ScenicCell,
  wobble = 0.08,
): void {
  for (let y = Math.floor(cy - ry - 2); y <= Math.ceil(cy + ry + 2); y += 1) {
    for (let x = Math.floor(cx - rx - 2); x <= Math.ceil(cx + rx + 2); x += 1) {
      const dx = (x - cx) / rx;
      const dy = (y - cy) / ry;
      const w = Math.sin(x * 0.65 + y * 0.55) * wobble;
      if (dx * dx + dy * dy + w <= 1) setCell(g, x, y, c);
    }
  }
}

function fillPlateauWithCliff(
  g: ScenicCell[][],
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  cliffRows = 2,
): void {
  for (let y = y1; y <= y2; y += 1) {
    for (let x = x1; x <= x2; x += 1) {
      const corner = (x === x1 || x === x2) && (y === y1 || y === y2);
      if (!corner) setCell(g, x, y, 'plateau');
    }
  }
  for (let cy = 1; cy <= cliffRows; cy += 1) {
    for (let x = x1; x <= x2; x += 1) {
      const corner = (x === x1 || x === x2) && cy === cliffRows;
      if (!corner) setCell(g, x, y2 + cy, 'cliff');
    }
  }
}

function sprinkleFlowers(g: ScenicCell[][], seed: number, chance = 0.24): void {
  for (let y = 1; y < SCENIC_GRID_ROWS - 1; y += 1) {
    for (let x = 1; x < SCENIC_GRID_COLS - 1; x += 1) {
      if (g[y][x] === 'grass' && scenicHash(x, y, seed) < chance) {
        g[y][x] = 'flower';
      }
    }
  }
}

/**
 * Handcrafted 40x25 cozy RPG tilemap layouts for all 5 scenic regions.
 * Single source of truth for BOTH rendering and collision/minimap.
 */
export function buildScenicGrid(id: ScenicRegionKey): ScenicCell[][] {
  if (id === 'sakura_valley') {
    const g = makeGrid('grass');
    // Raised 2.5D shrine terrace in north-center (for Pagoda & Torii)
    fillPlateauWithCliff(g, 14, 2, 25, 7, 2);
    // Mossy stone stairs climbing up to the shrine terrace
    for (let y = 8; y <= 9; y += 1) {
      setCell(g, 19, y, 'stairs');
      setCell(g, 20, y, 'stairs');
    }
    // Winding koi stream flowing west -> east through middle
    for (let x = 0; x < SCENIC_GRID_COLS; x += 1) {
      const cy = Math.round(13.5 + Math.sin(x * 0.19) * 1.6);
      setCell(g, x, cy - 1, 'water');
      setCell(g, x, cy, 'water');
      setCell(g, x, cy + 1, 'water');
    }
    // Main south-bank winding dirt & stepping-stone trail (West Portal y=18 -> East Portal y=18)
    for (let x = 1; x < SCENIC_GRID_COLS - 1; x += 1) {
      const py = Math.round(18 + Math.sin(x * 0.16) * 0.7);
      setCell(g, x, py, 'dirt');
      setCell(g, x, py + 1, 'dirt');
    }
    // North-south shrine road from south trail -> central bridge -> stairs -> pagoda
    for (let y = 6; y <= 23; y += 1) {
      for (const bx of [19, 20]) {
        if (g[y][bx] === 'water') setCell(g, bx, y, 'bridge');
        else if (g[y][bx] !== 'stairs') setCell(g, bx, y, 'stone');
      }
    }
    // Small scenic garden pond in SE meadow
    fillEllipse(g, 31, 21, 3.2, 1.8, 'water', 0.1);
    sprinkleFlowers(g, 11, 0.28);
    return g;
  }

  if (id === 'frostveil_highlands') {
    const g = makeGrid('grass');
    // Raised 2.5D snowy cliff ridge across north & NW cabin terrace
    fillPlateauWithCliff(g, 2, 1, 37, 4, 2);
    fillPlateauWithCliff(g, 8, 5, 17, 8, 2);
    // Stairs down from cabin terrace to main snowy trail
    for (let y = 9; y <= 10; y += 1) {
      setCell(g, 12, y, 'stairs');
      setCell(g, 13, y, 'stairs');
    }
    // Winding East-West snowy stone trail along north shore (West Portal y=11 -> East Portal y=11)
    for (let x = 1; x < SCENIC_GRID_COLS - 1; x += 1) {
      const py = Math.round(11 + Math.sin(x * 0.17) * 0.7);
      setCell(g, x, py, 'dirt');
      setCell(g, x, py + 1, 'dirt');
    }
    // Organic frozen mirror lake in lower center (clean, unbroken alpine ice)
    fillEllipse(g, 20, 17.5, 9.5, 4.2, 'water', 0.12);
    sprinkleFlowers(g, 22, 0.1);
    return g;
  }

  if (id === 'goldenwind_plains') {
    const g = makeGrid('grass');
    // Raised 2.5D windmill hill in NW & rustic farm terrace in NE
    fillPlateauWithCliff(g, 8, 3, 17, 7, 2);
    fillPlateauWithCliff(g, 24, 3, 33, 7, 2);
    for (let y = 8; y <= 9; y += 1) {
      setCell(g, 13, y, 'stairs');
      setCell(g, 14, y, 'stairs');
      setCell(g, 27, y, 'stairs');
      setCell(g, 28, y, 'stairs');
    }
    // Main East-West sunlit country dirt road (West Portal y=14 -> East Portal y=14)
    for (let x = 1; x < SCENIC_GRID_COLS - 1; x += 1) {
      const py = Math.round(14 + Math.sin(x * 0.15) * 0.8);
      setCell(g, x, py, 'dirt');
      setCell(g, x, py + 1, 'dirt');
    }
    // Spur dirt paths up to windmill stairs & farmhouse stairs
    for (let y = 10; y <= 14; y += 1) {
      setCell(g, 13, y, 'dirt');
      setCell(g, 14, y, 'dirt');
      setCell(g, 27, y, 'dirt');
      setCell(g, 28, y, 'dirt');
    }
    // Organic sunlit spring pond & winding brook in SE meadow
    fillEllipse(g, 22, 19.5, 3.2, 2.0, 'water', 0.12);
    for (let x = 23; x < SCENIC_GRID_COLS; x += 1) {
      const cy = Math.round(19.5 + Math.sin(x * 0.32) * 1.3);
      setCell(g, x, cy, 'water');
      setCell(g, x, cy + 1, 'water');
    }
    // South spur road crossing the brook over a real bridge at x=29..30
    for (let y = 15; y <= 23; y += 1) {
      for (const bx of [29, 30]) {
        if (g[y][bx] === 'water') setCell(g, bx, y, 'bridge');
        else setCell(g, bx, y, 'dirt');
      }
    }
    sprinkleFlowers(g, 33, 0.34);
    return g;
  }

  if (id === 'luminara_grove') {
    const g = makeGrid('grass');
    // Outer raised 2.5D mossy ancient forest terraces (NW & NE)
    fillPlateauWithCliff(g, 2, 1, 12, 4, 2);
    fillPlateauWithCliff(g, 27, 1, 37, 4, 2);
    // Crescent bioluminescent lagoon wrapping around the central sanctuary island
    fillEllipse(g, 20, 14, 11.5, 5.8, 'water', 0.12);
    // Central sanctuary island (raised lush meadow)
    fillEllipse(g, 20, 13.5, 5.8, 3.2, 'grass', 0.08);
    // East-West mossy cobblestone path cleanly crossing West & East bridges
    for (let x = 1; x < SCENIC_GRID_COLS - 1; x += 1) {
      for (const py of [13, 14]) {
        if (g[py][x] === 'water') setCell(g, x, py, 'bridge');
        else setCell(g, x, py, 'stone');
      }
    }
    // South stone path crossing vertical South bridge up to World-Tree sanctuary
    for (let y = 15; y <= 23; y += 1) {
      for (const px of [19, 20]) {
        if (g[y][px] === 'water') setCell(g, px, y, 'bridge');
        else setCell(g, px, y, 'stone');
      }
    }
    // Northern mossy arch plaza (stops cleanly at the arch, no dead-end tail!)
    setCell(g, 19, 6, 'stone');
    setCell(g, 20, 6, 'stone');
    setCell(g, 19, 7, 'stone');
    setCell(g, 20, 7, 'stone');
    sprinkleFlowers(g, 44, 0.26);
    return g;
  }

  // AETHERFALL — Floating sky-cliff archipelago suspended above clouds
  const g = makeGrid('void');
  // Main central floating island with sculpted 2.5D rocky cliff undersides
  fillEllipse(g, 20, 12.5, 11.2, 6.2, 'grass', 0.07);
  // Add rocky cliff band along southern underside of main island
  for (let x = 9; x <= 31; x += 1) {
    for (let y = 19; y >= 10; y -= 1) {
      if (g[y][x] === 'grass' && g[y + 1]?.[x] === 'void') {
        setCell(g, x, y + 1, 'cliff');
        setCell(g, x, y + 2, 'cliff');
        break;
      }
    }
  }
  // White-slate citadel courtyard plaza inside main island
  fillEllipse(g, 20, 12.5, 7.6, 3.8, 'stone', 0.04);
  // Crystal spring basin at south edge feeding twin waterfalls
  fillEllipse(g, 20, 16.5, 3.6, 1.3, 'water', 0.05);

  // West & East satellite floating islands
  fillEllipse(g, 5, 14, 3.8, 2.6, 'grass', 0.06);
  fillEllipse(g, 34, 14, 3.8, 2.6, 'grass', 0.06);
  for (const [x1, x2] of [[1, 9], [30, 38]] as const) {
    for (let x = x1; x <= x2; x += 1) {
      for (let y = 18; y >= 11; y -= 1) {
        if (g[y][x] === 'grass' && g[y + 1]?.[x] === 'void') {
          setCell(g, x, y + 1, 'cliff');
          setCell(g, x, y + 2, 'cliff');
          break;
        }
      }
    }
  }
  // Twin stone skybridges linking satellite islands -> central citadel
  for (const [bx1, bx2] of [[8, 10], [29, 31]] as const) {
    for (let x = bx1; x <= bx2; x += 1) {
      setCell(g, x, 13, 'bridge');
      setCell(g, x, 14, 'bridge');
    }
  }
  sprinkleFlowers(g, 55, 0.22);
  return g;
}

export function getScenicGridPortals(id: ScenicRegionKey): { west: TileCoord; east: TileCoord } {
  if (id === 'sakura_valley') return { west: { x: 4, y: 18 }, east: { x: 35, y: 18 } };
  if (id === 'frostveil_highlands') return { west: { x: 4, y: 11 }, east: { x: 35, y: 11 } };
  if (id === 'goldenwind_plains') return { west: { x: 4, y: 14 }, east: { x: 35, y: 14 } };
  if (id === 'luminara_grove') return { west: { x: 4, y: 14 }, east: { x: 35, y: 14 } };
  return { west: { x: 5, y: 14 }, east: { x: 34, y: 14 } };
}
