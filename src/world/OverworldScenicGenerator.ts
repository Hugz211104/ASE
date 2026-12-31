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
  readonly runeColor: number;
  readonly godRayColor: number;
  readonly petalColor: number;
  readonly riverCurveAmp: number;
  readonly riverBaseRow: number;
}

export const SCENIC_OVERWORLD_PALETTES: readonly ScenicOverworldPalette[] = [
  {
    id: 'aether_crystal_valley',
    nameVi: 'Thung Lũng Pha Lê Aether',
    riverColor: 0x38bdf8,
    riverEdgeColor: 0x0284c7,
    flowerColors: [0xbae6fd, 0xfef08a, 0xc4b5fd, 0xffffff],
    bridgeWoodColor: 0x92400e,
    ambientGlowColor: 0x7dd3fc,
    runeColor: 0x38bdf8,
    godRayColor: 0xe0f2fe,
    petalColor: 0xbae6fd,
    riverCurveAmp: 2.6,
    riverBaseRow: 31,
  },
  {
    id: 'spirit_world_tree',
    nameVi: 'Thánh Địa Cổ Thụ Tinh Linh',
    riverColor: 0x2dd4bf,
    riverEdgeColor: 0x0f766e,
    flowerColors: [0xa7f3d0, 0xfef08a, 0xf9a8d4, 0xffffff],
    bridgeWoodColor: 0x78350f,
    ambientGlowColor: 0x6ee7b7,
    runeColor: 0x34d399,
    godRayColor: 0xfef9c3,
    petalColor: 0xd9f99d,
    riverCurveAmp: 3.0,
    riverBaseRow: 30,
  },
  {
    id: 'sakura_sunlit_ruins',
    nameVi: 'Thành Cổ Hoa Anh Đào',
    riverColor: 0x60a5fa,
    riverEdgeColor: 0x1d4ed8,
    flowerColors: [0xf9a8d4, 0xfde047, 0xfdba74, 0xfef3c7],
    bridgeWoodColor: 0xa16207,
    ambientGlowColor: 0xfdba74,
    runeColor: 0xfbbf24,
    godRayColor: 0xfef08a,
    petalColor: 0xf9a8d4,
    riverCurveAmp: 2.4,
    riverBaseRow: 32,
  },
  {
    id: 'arcane_leyline_highlands',
    nameVi: 'Cao Nguyên Pháp Trận Cổ Đại',
    riverColor: 0x818cf8,
    riverEdgeColor: 0x3730a3,
    flowerColors: [0xddd6fe, 0xfde68a, 0x93c5fd, 0xf5d0fe],
    bridgeWoodColor: 0x6b21a8,
    ambientGlowColor: 0xc084fc,
    runeColor: 0xc084fc,
    godRayColor: 0xe9d5ff,
    petalColor: 0xe9d5ff,
    riverCurveAmp: 2.8,
    riverBaseRow: 31,
  },
];

export function getScenicPaletteForFloor(floor: number): ScenicOverworldPalette {
  const idx = Math.max(0, Math.floor(floor) - 1) % SCENIC_OVERWORLD_PALETTES.length;
  return SCENIC_OVERWORLD_PALETTES[idx];
}

export function riverCenterRowAt(col: number, palette: ScenicOverworldPalette, seedOffset: number): number {
  return Math.round(palette.riverBaseRow + Math.sin((col + seedOffset) * 0.12) * palette.riverCurveAmp);
}

export function isScenicRiverTile(col: number, row: number, floor: number): boolean {
  if (col < 3 || col >= WORLD_CONFIG.field.cols - 3) return false;
  const palette = getScenicPaletteForFloor(floor);
  const centerRow = riverCenterRowAt(col, palette, floor * 7);
  return Math.abs(row - centerRow) <= 1;
}

/**
 * Generates lush, high-fantasy anime Overworld maps (inspired by SAO Aincrad,
 * Shangri-La Frontier, Overlord & Log Horizon): sculpted glades, ancient stone
 * sanctuaries, arcane leyline plazas, winding trails, and zero empty green voids.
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

  // 1. Lush organic forest framing around the perimeter (3-5 tiles deep)
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      const edgeDist = Math.min(r, c, rows - 1 - r, cols - 1 - c);
      if (
        edgeDist <= 2 ||
        (edgeDist === 3 && rand() < 0.78) ||
        (edgeDist === 4 && rand() < 0.45)
      ) {
        tiles[r][c] = WorldTileKind.Tree;
      }
    }
  }

  // 2. Sculpted forest groves dividing the 64x64 map into distinct enchanted vistas
  const groveCenters: readonly TileCoord[] = [
    { x: 10, y: 12 }, { x: 24, y: 10 }, { x: 40, y: 10 }, { x: 54, y: 12 },
    { x: 9, y: 24 }, { x: 23, y: 24 }, { x: 41, y: 24 }, { x: 55, y: 24 },
    { x: 9, y: 40 }, { x: 23, y: 39 }, { x: 41, y: 39 }, { x: 55, y: 40 },
    { x: 10, y: 53 }, { x: 23, y: 54 }, { x: 41, y: 54 }, { x: 54, y: 53 },
  ];
  for (const g of groveCenters) {
    for (let dy = -3; dy <= 3; dy += 1) {
      for (let dx = -3; dx <= 3; dx += 1) {
        const tx = g.x + dx;
        const ty = g.y + dy;
        if (tx <= 3 || tx >= cols - 4 || ty <= 3 || ty >= rows - 4) continue;
        if (isScenicRiverTile(tx, ty, floor)) continue;
        const d2 = dx * dx + dy * dy;
        if (d2 <= 5 || (d2 <= 9 && rand() < 0.55)) {
          tiles[ty][tx] = WorldTileKind.Tree;
        }
      }
    }
  }

  // 3. Monumental Fantasy Plazas & Ancient Courtyards (carved in Stone so every quadrant feels handcrafted!)
  const northSanctuary = { x: 32, y: 18 }; // Grand Leyline / World-Tree Sanctuary
  const southPlaza = { x: 32, y: 45 }; // Southern Gathering & Ruin Approach
  const nwRuins = { x: 15, y: 17 }; // NW Ancient Marble Ruins Courtyard
  const neCrystal = { x: 49, y: 17 }; // NE Aether Crystal & Monolith Terrace
  const swCamp = { x: 15, y: 46 }; // SW Enchanted Blossom & Shrine Glade
  const seGrove = { x: 49, y: 46 }; // SE Sacred Spirit Grove

  carveRect(tiles, northSanctuary.x - 4, northSanctuary.y - 3, northSanctuary.x + 4, northSanctuary.y + 3, WorldTileKind.Stone);
  carveRect(tiles, southPlaza.x - 3, southPlaza.y - 2, southPlaza.x + 3, southPlaza.y + 2, WorldTileKind.Stone);
  carveRect(tiles, nwRuins.x - 3, nwRuins.y - 3, nwRuins.x + 3, nwRuins.y + 3, WorldTileKind.Stone);
  carveRect(tiles, neCrystal.x - 3, neCrystal.y - 3, neCrystal.x + 3, neCrystal.y + 3, WorldTileKind.Stone);
  carveRect(tiles, swCamp.x - 3, swCamp.y - 3, swCamp.x + 3, swCamp.y + 3, WorldTileKind.Grass);
  carveRect(tiles, seGrove.x - 3, seGrove.y - 3, seGrove.x + 3, seGrove.y + 3, WorldTileKind.Grass);

  // 4. Grand Royal Causeway + Branching Enchanted Trails connecting every landmark!
  const sg = cfg.southGate;
  const ng = cfg.northBossGate;
  carveLine(tiles, sg.tx, sg.ty, southPlaza.x, southPlaza.y, 1, WorldTileKind.Dirt);
  carveLine(tiles, southPlaza.x, southPlaza.y, northSanctuary.x, northSanctuary.y, 1, WorldTileKind.Dirt);
  carveLine(tiles, northSanctuary.x, northSanctuary.y, ng.tx, ng.ty, 1, WorldTileKind.Dirt);

  // East/West enchanted scenic trails linking the 4 quadrant plazas
  carveLine(tiles, northSanctuary.x, northSanctuary.y, nwRuins.x, nwRuins.y, 1, WorldTileKind.Dirt);
  carveLine(tiles, northSanctuary.x, northSanctuary.y, neCrystal.x, neCrystal.y, 1, WorldTileKind.Dirt);
  carveLine(tiles, southPlaza.x, southPlaza.y, swCamp.x, swCamp.y, 1, WorldTileKind.Dirt);
  carveLine(tiles, southPlaza.x, southPlaza.y, seGrove.x, seGrove.y, 1, WorldTileKind.Dirt);

  // Re-stamp central stone courtyards cleanly over trail intersections
  carveRect(tiles, northSanctuary.x - 3, northSanctuary.y - 2, northSanctuary.x + 3, northSanctuary.y + 2, WorldTileKind.Stone);
  carveRect(tiles, sg.tx - 3, sg.ty - 3, sg.tx + 3, sg.ty + 1, WorldTileKind.Stone);
  carveRect(tiles, ng.tx - 3, ng.ty - 1, ng.tx + 3, ng.ty + 3, WorldTileKind.Stone);

  // Decorative ancient stone pillars at the 4 outer corners of the Grand Sanctuary
  const pillarCoords: readonly TileCoord[] = [
    { x: northSanctuary.x - 4, y: northSanctuary.y - 3 },
    { x: northSanctuary.x + 4, y: northSanctuary.y - 3 },
    { x: northSanctuary.x - 4, y: northSanctuary.y + 3 },
    { x: northSanctuary.x + 4, y: northSanctuary.y + 3 },
  ];
  for (const p of pillarCoords) {
    tiles[p.y][p.x] = WorldTileKind.Pillar;
  }

  // 5. Five thematic fantasy encounter camps nestled in the 4 quadrants + elite sanctuary
  const camps: CampConfig[] = [
    { id: 'camp_sw', label: 'Vườn Hoa Ma Pháp', tx: swCamp.x, ty: swCamp.y, isEliteCamp: false, members: [{ kind: 'melee' }, { kind: 'ranged' }] },
    { id: 'camp_se', label: 'Thánh Địa Suối Ngọc', tx: seGrove.x, ty: seGrove.y, isEliteCamp: false, members: [{ kind: 'melee' }, { kind: 'shield' }] },
    { id: 'camp_ne', label: 'Đài Pha Lê Aether', tx: neCrystal.x, ty: neCrystal.y, isEliteCamp: false, members: [{ kind: 'ranged' }, { kind: 'melee' }] },
    { id: 'camp_nw', label: 'Phế Tích Cổ Ngữ', tx: nwRuins.x, ty: nwRuins.y, isEliteCamp: false, members: [{ kind: 'shield' }, { kind: 'ranged' }] },
    { id: 'camp_elite', label: 'Pháp Trận Trung Tâm', tx: northSanctuary.x, ty: northSanctuary.y - 6, isEliteCamp: true, members: [{ kind: 'shield', isElite: true }, { kind: 'ranged' }] },
  ];
  for (const camp of camps) {
    carveRect(tiles, camp.tx - 2, camp.ty - 2, camp.tx + 2, camp.ty + 2, WorldTileKind.Grass);
  }

  // 6. Dry-land POIs placed strictly off the river and away from bridge bottlenecks
  const shrineSpots: TileCoord[] = [
    { x: swCamp.x + 4, y: swCamp.y },
    { x: neCrystal.x - 4, y: neCrystal.y },
  ];
  const oreSpots: TileCoord[] = [
    { x: 12, y: 15 }, { x: 52, y: 15 }, { x: 19, y: 51 }, { x: 45, y: 51 },
  ];
  const herbSpots: TileCoord[] = [
    { x: 25, y: 44 }, { x: 39, y: 44 }, { x: 24, y: 18 }, { x: 40, y: 18 }, { x: 46, y: 48 },
  ];
  const chestSpots: TileCoord[] = [
    { x: 13, y: 14 }, { x: 51, y: 49 },
  ];

  for (const p of [...shrineSpots, ...oreSpots, ...herbSpots, ...chestSpots]) {
    if (tiles[p.y][p.x] === WorldTileKind.Tree || tiles[p.y][p.x] === WorldTileKind.Pillar) {
      tiles[p.y][p.x] = WorldTileKind.Grass;
    }
  }

  // 7. Build solid collision grid and enforce impassable river water (only the bridge is walkable!)
  const solidGrid = buildSolidGrid(tiles);
  for (let col = 3; col < cols - 3; col += 1) {
    for (let row = 3; row < rows - 3; row += 1) {
      if (!isScenicRiverTile(col, row, floor)) continue;
      const isBridge = tiles[row][col] === WorldTileKind.Dirt || tiles[row][col] === WorldTileKind.Stone;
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
