import { WorldTileKind, type TileCoord } from '../config/constants';
import type { BiomeId } from '../config/environmentConfig';
import { WORLD_CONFIG, type CampConfig } from '../config/worldConfig';
import { buildSolidGrid, carveLine, carveRect, collectPathCoords, makeGrid } from './MapGridUtils';
import type { WorldMapData } from './WorldMapGenerator';

function createRng(seed: number): () => number {
  let s = seed | 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface ScenicOverworldPalette {
  readonly id: string;
  readonly nameVi: string;
  readonly riverColor: number;
  readonly riverEdgeColor: number;
  readonly flowerColors: readonly number[];
  readonly bridgeWoodColor: number;
  readonly ambientGlowColor: number;
  readonly riverCurveAmp: number;
  readonly riverBaseRow: number;
}

export const SCENIC_OVERWORLD_PALETTES: readonly ScenicOverworldPalette[] = [
  {
    id: 'meadow_brook',
    nameVi: 'Thung Lũng Suối Trong',
    riverColor: 0x38bdf8,
    riverEdgeColor: 0x0284c7,
    flowerColors: [0xfef08a, 0xf9a8d4, 0xbae6fd, 0xffffff],
    bridgeWoodColor: 0x92400e,
    ambientGlowColor: 0xfde68a,
    riverCurveAmp: 3.2,
    riverBaseRow: 31,
  },
  {
    id: 'whispering_glade',
    nameVi: 'Rừng Thông Gió Hát',
    riverColor: 0x2dd4bf,
    riverEdgeColor: 0x0f766e,
    flowerColors: [0xd9f99d, 0xfef08a, 0xc4b5fd, 0xffffff],
    bridgeWoodColor: 0x78350f,
    ambientGlowColor: 0xa7f3d0,
    riverCurveAmp: 4.0,
    riverBaseRow: 28,
  },
  {
    id: 'autumn_orchard',
    nameVi: 'Đồi Hoa Nắng Vàng',
    riverColor: 0x60a5fa,
    riverEdgeColor: 0x1d4ed8,
    flowerColors: [0xfdba74, 0xfde047, 0xfca5a5, 0xfef3c7],
    bridgeWoodColor: 0xa16207,
    ambientGlowColor: 0xfdba74,
    riverCurveAmp: 2.8,
    riverBaseRow: 34,
  },
  {
    id: 'citadel_plains',
    nameVi: 'Thảo Nguyên Hoàng Hôn',
    riverColor: 0x38bdf8,
    riverEdgeColor: 0x0369a1,
    flowerColors: [0xfde68a, 0xddd6fe, 0x93c5fd, 0xfecdd3],
    bridgeWoodColor: 0x854d0e,
    ambientGlowColor: 0xfef08a,
    riverCurveAmp: 3.5,
    riverBaseRow: 30,
  },
];

export function getScenicPaletteForFloor(floor: number): ScenicOverworldPalette {
  const idx = Math.max(0, Math.floor(floor) - 1) % SCENIC_OVERWORLD_PALETTES.length;
  return SCENIC_OVERWORLD_PALETTES[idx];
}

export function riverCenterRowAt(col: number, palette: ScenicOverworldPalette, seedOffset: number): number {
  return Math.round(palette.riverBaseRow + Math.sin((col + seedOffset) * 0.14) * palette.riverCurveAmp);
}

export function isScenicRiverTile(col: number, row: number, floor: number): boolean {
  if (col < 3 || col >= WORLD_CONFIG.field.cols - 3) return false;
  const palette = getScenicPaletteForFloor(floor);
  const centerRow = riverCenterRowAt(col, palette, floor * 7);
  return Math.abs(row - centerRow) <= 1;
}

/**
 * Generates wide-open, chill, Stardew-inspired Overworld countryside maps
 * (gentle winding dirt road, open wildflower meadows, organic outer tree framing —
 * zero dungeon maze walls!).
 */
export function generateScenicOverworldMap(
  floor: number,
  biomeId: BiomeId = 'emerald_forest',
  customSeed?: number,
): WorldMapData {
  const cfg = WORLD_CONFIG.field;
  const cols = cfg.cols;
  const rows = cfg.rows;
  const seed = customSeed ?? (floor * 9137 + 421);
  const rand = createRng(seed);
  const tiles = makeGrid(cols, rows, WorldTileKind.Grass);

  // Soft, organic tree border (2-4 tiles deep) framing the countryside without feeling like a box
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      const edgeDist = Math.min(r, c, rows - 1 - r, cols - 1 - c);
      if (edgeDist <= 1 || (edgeDist === 2 && rand() < 0.72) || (edgeDist === 3 && rand() < 0.34)) {
        tiles[r][c] = WorldTileKind.Tree;
      }
    }
  }

  // Gentle meandering country road connecting South Gate <-> Scenic Overlook <-> North Gate
  const sg = cfg.southGate;
  const ng = cfg.northBossGate;
  const mid1X = Math.round(cols * 0.5 + (rand() - 0.5) * 10);
  const mid2X = Math.round(cols * 0.5 + (rand() - 0.5) * 10);
  carveLine(tiles, sg.tx, sg.ty, mid1X, 44, 1, WorldTileKind.Dirt);
  carveLine(tiles, mid1X, 44, mid2X, 24, 1, WorldTileKind.Dirt);
  carveLine(tiles, mid2X, 24, ng.tx, ng.ty, 1, WorldTileKind.Dirt);

  // Cozy scenic side-trails to West & East overlooks
  const westSpot = { x: 14, y: 38 };
  const eastSpot = { x: cols - 15, y: 20 };
  carveLine(tiles, mid1X, 44, westSpot.x, westSpot.y, 1, WorldTileKind.Dirt);
  carveLine(tiles, mid2X, 24, eastSpot.x, eastSpot.y, 1, WorldTileKind.Dirt);

  // Open clearings at gates and scenic overlooks
  carveRect(tiles, sg.tx - 3, sg.ty - 3, sg.tx + 3, sg.ty + 1, WorldTileKind.Dirt);
  carveRect(tiles, ng.tx - 3, ng.ty - 1, ng.tx + 3, ng.ty + 3, WorldTileKind.Dirt);
  carveRect(tiles, westSpot.x - 2, westSpot.y - 2, westSpot.x + 2, westSpot.y + 2, WorldTileKind.Grass);
  carveRect(tiles, eastSpot.x - 2, eastSpot.y - 2, eastSpot.x + 2, eastSpot.y + 2, WorldTileKind.Grass);

  // Scatter small peaceful tree groves (never blocking roads or crowding the wide-open meadow)
  const groveCenters: TileCoord[] = [
    { x: 12, y: 14 }, { x: 50, y: 12 }, { x: 11, y: 50 }, { x: 52, y: 48 },
    { x: 20, y: 22 }, { x: 44, y: 38 },
  ];
  for (const g of groveCenters) {
    for (let dy = -2; dy <= 2; dy += 1) {
      for (let dx = -2; dx <= 2; dx += 1) {
        const tx = g.x + dx;
        const ty = g.y + dy;
        if (tx <= 4 || tx >= cols - 5 || ty <= 4 || ty >= rows - 5) continue;
        if (tiles[ty][tx] === WorldTileKind.Grass && dx * dx + dy * dy <= 4 && rand() < 0.55) {
          tiles[ty][tx] = WorldTileKind.Tree;
        }
      }
    }
  }

  // Spread 5 calm countryside camps cleanly off the main scenic road
  const camps: CampConfig[] = [
    { id: 'camp_sw', label: 'Bãi Cỏ Tây Nam', tx: 16, ty: 48, isEliteCamp: false, members: [{ kind: 'melee' }, { kind: 'ranged' }] },
    { id: 'camp_se', label: 'Ven Suối Đông Nam', tx: 48, ty: 46, isEliteCamp: false, members: [{ kind: 'melee' }, { kind: 'shield' }] },
    { id: 'camp_em', label: 'Đồi Hoa Đông', tx: eastSpot.x, ty: eastSpot.y, isEliteCamp: false, members: [{ kind: 'ranged' }, { kind: 'melee' }] },
    { id: 'camp_nw', label: 'Rừng Thông Tây Bắc', tx: 16, ty: 16, isEliteCamp: false, members: [{ kind: 'shield' }, { kind: 'ranged' }] },
    { id: 'camp_elite', label: 'Đài Cổ Thụ Bắc', tx: 46, ty: 14, isEliteCamp: true, members: [{ kind: 'shield', isElite: true }, { kind: 'ranged' }] },
  ];
  for (const camp of camps) {
    carveRect(tiles, camp.tx - 2, camp.ty - 2, camp.tx + 2, camp.ty + 2, WorldTileKind.Grass);
  }

  // Place shrines on scenic DRY meadow clearings strictly away from the river and off the main bridge!
  const shrineSpots: TileCoord[] = [
    { x: westSpot.x, y: 44 },
    { x: eastSpot.x, y: 18 },
  ];
  const oreSpots: TileCoord[] = [
    { x: 10, y: 18 }, { x: 54, y: 18 }, { x: 20, y: 52 }, { x: 46, y: 52 },
  ];
  const herbSpots: TileCoord[] = [
    { x: 22, y: 44 }, { x: 40, y: 44 }, { x: 24, y: 16 }, { x: 40, y: 18 }, { x: 18, y: 20 },
  ];
  const chestSpots: TileCoord[] = [
    { x: 10, y: 10 }, { x: 53, y: 53 },
  ];

  // Clear trees from all scenic POIs and enforce river collision (water is solid EXCEPT wooden bridge road tiles!)
  for (const p of [...shrineSpots, ...oreSpots, ...herbSpots, ...chestSpots]) {
    carveRect(tiles, p.x - 1, p.y - 1, p.x + 1, p.y + 1, WorldTileKind.Grass);
  }

  const solidGrid = buildSolidGrid(tiles);
  for (let col = 3; col < cols - 3; col += 1) {
    for (let row = 3; row < rows - 3; row += 1) {
      if (!isScenicRiverTile(col, row, floor)) continue;
      // Bridge tiles are dirt road tiles crossing the river — walkable! All other water tiles are solid!
      const isBridge = tiles[row][col] === WorldTileKind.Dirt;
      if (!isBridge) {
        solidGrid[row][col] = true;
      }
    }
  }

  return {
    mapId: `overworld_scenic_f${floor}_${seed}`,
    zone: 'FIELD',
    cols,
    rows,
    tiles,
    solidGrid,
    biomeIndex: 0,
    biomeId,
    pathCoords: collectPathCoords(tiles),
    camps,
    shrineSpots,
    oreSpots,
    herbSpots,
    chestSpots,
  };
}
