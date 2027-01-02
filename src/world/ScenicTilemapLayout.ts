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

export const SCENIC_GRID_COLS = 64;
export const SCENIC_GRID_ROWS = 40;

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
      const w = Math.sin(x * 0.55 + y * 0.48) * wobble;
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

function carveStairs(g: ScenicCell[][], x1: number, y1: number, rows = 2): void {
  for (let dy = 0; dy < rows; dy += 1) {
    setCell(g, x1, y1 + dy, 'stairs');
    setCell(g, x1 + 1, y1 + dy, 'stairs');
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
 * Handcrafted 64x40 (2048x1280px) multi-landmark RPG tilemap layouts for all 5 scenic regions.
 * Single source of truth for rendering, collision, minimap, NPCs, puzzles, and treasure chests.
 */
export function buildScenicGrid(id: ScenicRegionKey): ScenicCell[][] {
  if (id === 'sakura_valley') {
    const g = makeGrid('grass');
    // 1. North-Center Pagoda Shrine Terrace (2.5D cliff + stairs)
    fillPlateauWithCliff(g, 24, 3, 39, 10, 2);
    carveStairs(g, 31, 11, 2);
    // 2. NW Ancient Goddess Temple Terrace (Secret Puzzle Landmark)
    fillPlateauWithCliff(g, 5, 4, 16, 10, 2);
    carveStairs(g, 10, 11, 2);
    // 3. NE Riverside Tea Village Terrace (Cozy Cottages & Well)
    fillPlateauWithCliff(g, 46, 4, 58, 11, 2);
    carveStairs(g, 51, 12, 2);
    // Winding Koi River flowing across mid-valley
    for (let x = 0; x < SCENIC_GRID_COLS; x += 1) {
      const cy = Math.round(21 + Math.sin(x * 0.13) * 2.2);
      setCell(g, x, cy - 1, 'water');
      setCell(g, x, cy, 'water');
      setCell(g, x, cy + 1, 'water');
    }
    // Main South-Bank East-West stone/dirt avenue linking West Portal -> Moon Bridge -> East Portal
    for (let x = 2; x < SCENIC_GRID_COLS - 2; x += 1) {
      const py = Math.round(29 + Math.sin(x * 0.11) * 0.9);
      setCell(g, x, py, 'dirt');
      setCell(g, x, py + 1, 'dirt');
    }
    // North-Bank scenic promenade linking NW Temple <-> Center Pagoda <-> NE Tea Village
    for (let x = 10; x <= 53; x += 1) {
      setCell(g, x, 14, 'dirt');
      setCell(g, x, 15, 'dirt');
    }
    // Central North-South Shrine Avenue crossing the Koi River via a wide snag-free Moon Bridge
    for (let y = 9; y <= 35; y += 1) {
      for (const bx of [30, 31, 32]) {
        if (g[y][bx] === 'water') setCell(g, bx, y, 'bridge');
        else if (bx >= 31 && g[y][bx] !== 'stairs') setCell(g, bx, y, 'stone');
      }
    }
    // Scenic Lotus Zen Pond in SE Blossom Garden + plunge pool under Pagoda cliff waterfall
    fillEllipse(g, 51, 34, 4.5, 2.5, 'water', 0.1);
    fillEllipse(g, 36.5, 13.2, 1.5, 1.0, 'water', 0.04);
    sprinkleFlowers(g, 11, 0.28);
    return g;
  }

  if (id === 'frostveil_highlands') {
    const g = makeGrid('grass');
    // 1. High Alpine Snow Cliff Backdrop across far north
    fillPlateauWithCliff(g, 2, 1, 61, 4, 2);
    // 2. NW Cozy Log Cabin Terrace + Stairs
    fillPlateauWithCliff(g, 9, 8, 22, 14, 2);
    carveStairs(g, 15, 15, 2);
    // 3. NE Frozen Watchtower & Ancient Shrine Terrace + Stairs
    fillPlateauWithCliff(g, 42, 8, 55, 14, 2);
    carveStairs(g, 48, 15, 2);
    // Winding East-West snow-stone trade road (West Portal y=18 -> East Portal y=18)
    for (let x = 2; x < SCENIC_GRID_COLS - 2; x += 1) {
      const py = Math.round(18 + Math.sin(x * 0.12) * 0.9);
      setCell(g, x, py, 'dirt');
      setCell(g, x, py + 1, 'dirt');
    }
    // Expansive Frozen Mirror Lake in lower center
    fillEllipse(g, 32, 28, 14, 6.2, 'water', 0.12);
    // Scenic Southern Lakeside Trail looping cleanly around south shore
    for (let x = 14; x <= 50; x += 1) {
      setCell(g, x, 36, 'dirt');
    }
    for (let y = 19; y <= 36; y += 1) {
      setCell(g, 14, y, 'dirt');
      setCell(g, 50, y, 'dirt');
    }
    sprinkleFlowers(g, 22, 0.08);
    return g;
  }

  if (id === 'goldenwind_plains') {
    const g = makeGrid('grass');
    // 1. NW Windmill Hilltop Terrace
    fillPlateauWithCliff(g, 9, 5, 22, 12, 2);
    carveStairs(g, 15, 13, 2);
    // 2. NE Harvest Farmstead Terrace (3 Farmhouses + Barn)
    fillPlateauWithCliff(g, 39, 5, 55, 12, 2);
    carveStairs(g, 46, 13, 2);
    // 3. SW Scenic Overlook Shrine Hill
    fillPlateauWithCliff(g, 6, 27, 17, 33, 2);
    carveStairs(g, 11, 34, 2);
    // Main East-West sunlit country dirt road (West Portal y=20 -> East Portal y=20)
    for (let x = 2; x < SCENIC_GRID_COLS - 2; x += 1) {
      const py = Math.round(20 + Math.sin(x * 0.11) * 1.0);
      setCell(g, x, py, 'dirt');
      setCell(g, x, py + 1, 'dirt');
    }
    // Spur dirt roads linking Windmill, Farmstead & SW Shrine stairs to main road
    for (let y = 15; y <= 21; y += 1) {
      setCell(g, 15, y, 'dirt');
      setCell(g, 16, y, 'dirt');
      setCell(g, 46, y, 'dirt');
      setCell(g, 47, y, 'dirt');
    }
    for (let y = 21; y <= 36; y += 1) {
      if (g[y][11] === 'grass' || g[y][11] === 'flower') setCell(g, 11, y, 'dirt');
      if (g[y][12] === 'grass' || g[y][12] === 'flower') setCell(g, 12, y, 'dirt');
    }
    // Sunlit Spring Pond & Winding Brook across SE Meadow
    fillEllipse(g, 36, 30, 4.5, 2.8, 'water', 0.12);
    for (let x = 38; x < SCENIC_GRID_COLS; x += 1) {
      const cy = Math.round(30 + Math.sin(x * 0.22) * 1.8);
      setCell(g, x, cy, 'water');
      setCell(g, x, cy + 1, 'water');
    }
    // South spur road crossing the brook over a real wooden bridge at x=47..48
    for (let y = 21; y <= 37; y += 1) {
      for (const bx of [47, 48]) {
        if (g[y][bx] === 'water') setCell(g, bx, y, 'bridge');
        else setCell(g, bx, y, 'dirt');
      }
    }
    // Plunge pool beneath NE Farmstead cliff waterfall
    fillEllipse(g, 40, 15.2, 1.6, 1.1, 'water', 0.04);
    sprinkleFlowers(g, 33, 0.34);
    return g;
  }

  if (id === 'luminara_grove') {
    const g = makeGrid('grass');
    // 1. NW Ancient Ruin Terrace + Stairs
    fillPlateauWithCliff(g, 4, 3, 18, 9, 2);
    carveStairs(g, 10, 10, 2);
    // 2. NE Arcane Crystal Glade Terrace + Stairs
    fillPlateauWithCliff(g, 45, 3, 59, 9, 2);
    carveStairs(g, 51, 10, 2);
    // Expansive Bioluminescent Lagoon ringing the central sanctuary island
    fillEllipse(g, 32, 22, 16, 8.8, 'water', 0.12);
    // Central World-Tree Sanctuary Island
    fillEllipse(g, 32, 21.5, 8.2, 4.8, 'grass', 0.08);
    // Main East-West Mossy Stone Avenue crossing West & East bridges
    for (let x = 2; x < SCENIC_GRID_COLS - 2; x += 1) {
      for (const py of [21, 22]) {
        if (g[py][x] === 'water') setCell(g, x, py, 'bridge');
        else setCell(g, x, py, 'stone');
      }
    }
    // South Stone Avenue crossing vertical South bridge up to World-Tree
    for (let y = 24; y <= 37; y += 1) {
      for (const px of [31, 32]) {
        if (g[y][px] === 'water') setCell(g, px, y, 'bridge');
        else setCell(g, px, y, 'stone');
      }
    }
    // Northern mossy arch plaza on dry north bank
    for (let y = 9; y <= 11; y += 1) {
      setCell(g, 31, y, 'stone');
      setCell(g, 32, y, 'stone');
    }
    // Twin glowing plunge pools beneath NW & NE mossy cliff waterfalls
    fillEllipse(g, 15, 12.2, 1.6, 1.1, 'water', 0.05);
    fillEllipse(g, 49, 12.2, 1.6, 1.1, 'water', 0.05);
    sprinkleFlowers(g, 44, 0.25);
    return g;
  }

  // AETHERFALL — Grand 64x40 Floating Sky-Cliff Citadel Archipelago
  const g = makeGrid('void');
  // Main Central Sky Citadel Island
  fillEllipse(g, 32, 19, 17, 9.5, 'grass', 0.06);
  for (let x = 14; x <= 50; x += 1) {
    for (let y = 30; y >= 15; y -= 1) {
      if (g[y][x] === 'grass' && g[y + 1]?.[x] === 'void') {
        setCell(g, x, y + 1, 'cliff');
        setCell(g, x, y + 2, 'cliff');
        break;
      }
    }
  }
  // White-slate royal plaza inside main island
  fillEllipse(g, 32, 18.5, 11.5, 5.8, 'stone', 0.04);
  // Crystal spring basin at south edge feeding twin waterfalls
  fillEllipse(g, 32, 25.5, 5.2, 2.0, 'water', 0.05);

  // West & East Satellite Islands (with cobblestone welcome paths!)
  fillEllipse(g, 8, 21, 5.8, 4.2, 'grass', 0.06);
  fillEllipse(g, 56, 21, 5.8, 4.2, 'grass', 0.06);
  for (const [x1, x2] of [[2, 14], [50, 62]] as const) {
    for (let x = x1; x <= x2; x += 1) {
      for (let y = 27; y >= 16; y -= 1) {
        if (g[y][x] === 'grass' && g[y + 1]?.[x] === 'void') {
          setCell(g, x, y + 1, 'cliff');
          setCell(g, x, y + 2, 'cliff');
          break;
        }
      }
    }
  }
  // Twin Stone Skybridges + cobblestone approach paths to both portals
  for (let x = 5; x <= 18; x += 1) {
    for (const y of [20, 21]) {
      setCell(g, x, y, g[y][x] === 'void' ? 'bridge' : 'stone');
    }
  }
  for (let x = 46; x <= 59; x += 1) {
    for (const y of [20, 21]) {
      setCell(g, x, y, g[y][x] === 'void' ? 'bridge' : 'stone');
    }
  }
  sprinkleFlowers(g, 55, 0.22);
  return g;
}

export function getScenicGridPortals(id: ScenicRegionKey): { west: TileCoord; east: TileCoord } {
  if (id === 'sakura_valley') return { west: { x: 5, y: 29 }, east: { x: 58, y: 29 } };
  if (id === 'frostveil_highlands') return { west: { x: 5, y: 18 }, east: { x: 58, y: 18 } };
  if (id === 'goldenwind_plains') return { west: { x: 5, y: 20 }, east: { x: 58, y: 20 } };
  if (id === 'luminara_grove') return { west: { x: 5, y: 21 }, east: { x: 58, y: 21 } };
  return { west: { x: 6, y: 21 }, east: { x: 57, y: 21 } };
}
