import { WorldTileKind, type TileCoord, type ZoneId } from '../config/constants';
import {
  buildScenicGrid,
  getScenicGridPortals,
  isScenicCellSolid,
  SCENIC_GRID_COLS,
  SCENIC_GRID_ROWS,
  type ScenicRegionKey,
} from './ScenicTilemapLayout';
import type { WorldMapData } from './WorldMapGenerator';

export type ScenicPlayableId = ScenicRegionKey;

export interface ScenicPlayableMeta {
  readonly floor: number;
  readonly id: ScenicPlayableId;
  readonly titleVi: string;
  readonly westPortal: TileCoord;
  readonly eastPortal: TileCoord;
  readonly minimapColors: {
    readonly grass: number;
    readonly water: number;
    readonly cliff: number;
    readonly path: number;
  };
  readonly prev: { readonly label: string; readonly zone: ZoneId; readonly floor: number; readonly spawnKey: 'north' | 'south'; readonly tint: number };
  readonly next: { readonly label: string; readonly zone: ZoneId; readonly floor: number; readonly spawnKey: 'north' | 'south'; readonly tint: number };
}

export const SCENIC_PLAYABLE_COLS = SCENIC_GRID_COLS;
export const SCENIC_PLAYABLE_ROWS = SCENIC_GRID_ROWS;
export const SCENIC_W = SCENIC_PLAYABLE_COLS * 32;
export const SCENIC_H = SCENIC_PLAYABLE_ROWS * 32;

export const SCENIC_PLAYABLE_LIST: readonly ScenicPlayableMeta[] = [
  {
    floor: 11,
    id: 'sakura_valley',
    titleVi: 'Thung Lũng Anh Đào (Sakura Valley)',
    westPortal: getScenicGridPortals('sakura_valley').west,
    eastPortal: getScenicGridPortals('sakura_valley').east,
    minimapColors: { grass: 0x5c8f58, water: 0x38bdf8, cliff: 0x4b4453, path: 0xe6d3b3 },
    prev: { label: '← Về Làng Havenfall', zone: 'TOWN', floor: 1, spawnKey: 'north', tint: 0xf472b6 },
    next: { label: 'Cao Nguyên Băng →', zone: 'FIELD', floor: 12, spawnKey: 'south', tint: 0x7dd3fc },
  },
  {
    floor: 12,
    id: 'frostveil_highlands',
    titleVi: 'Cao Nguyên Frostveil',
    westPortal: getScenicGridPortals('frostveil_highlands').west,
    eastPortal: getScenicGridPortals('frostveil_highlands').east,
    minimapColors: { grass: 0xcbe0f5, water: 0x3b82f6, cliff: 0x475569, path: 0x94a3b8 },
    prev: { label: '← Thung Lũng Anh Đào', zone: 'FIELD', floor: 11, spawnKey: 'north', tint: 0xf472b6 },
    next: { label: 'Đồng Cỏ Gió Vàng →', zone: 'FIELD', floor: 13, spawnKey: 'south', tint: 0xeab308 },
  },
  {
    floor: 13,
    id: 'goldenwind_plains',
    titleVi: 'Đồng Cỏ Gió Vàng (Goldenwind)',
    westPortal: getScenicGridPortals('goldenwind_plains').west,
    eastPortal: getScenicGridPortals('goldenwind_plains').east,
    minimapColors: { grass: 0xa3a642, water: 0x38bdf8, cliff: 0x6b5b45, path: 0xd9a86c },
    prev: { label: '← Cao Nguyên Băng', zone: 'FIELD', floor: 12, spawnKey: 'north', tint: 0x7dd3fc },
    next: { label: 'Rừng Linh Mộc →', zone: 'FIELD', floor: 14, spawnKey: 'south', tint: 0x2dd4bf },
  },
  {
    floor: 14,
    id: 'luminara_grove',
    titleVi: 'Rừng Linh Mộc Luminara',
    westPortal: getScenicGridPortals('luminara_grove').west,
    eastPortal: getScenicGridPortals('luminara_grove').east,
    minimapColors: { grass: 0x215954, water: 0x2dd4bf, cliff: 0x16383a, path: 0x688c88 },
    prev: { label: '← Đồng Cỏ Gió Vàng', zone: 'FIELD', floor: 13, spawnKey: 'north', tint: 0xeab308 },
    next: { label: 'Đảo Trời Aetherfall →', zone: 'FIELD', floor: 15, spawnKey: 'south', tint: 0x38bdf8 },
  },
  {
    floor: 15,
    id: 'aetherfall',
    titleVi: 'Đảo Trời Aetherfall',
    westPortal: getScenicGridPortals('aetherfall').west,
    eastPortal: getScenicGridPortals('aetherfall').east,
    minimapColors: { grass: 0x4ca875, water: 0x0284c7, cliff: 0x64748b, path: 0xe2e8f0 },
    prev: { label: '← Rừng Linh Mộc', zone: 'FIELD', floor: 14, spawnKey: 'north', tint: 0x2dd4bf },
    next: { label: 'Rừng Sâu Lục Bảo →', zone: 'FIELD', floor: 1, spawnKey: 'south', tint: 0x34d399 },
  },
];

export function getScenicPlayableMeta(floor: number): ScenicPlayableMeta | undefined {
  return SCENIC_PLAYABLE_LIST.find((m) => m.floor === floor);
}

export function getScenicPlayableByMapId(mapId?: string): ScenicPlayableMeta | undefined {
  if (!mapId) return undefined;
  return SCENIC_PLAYABLE_LIST.find((m) => mapId.includes(m.id));
}

export function isScenicPlayableFloor(floor: number): boolean {
  return getScenicPlayableMeta(floor) !== undefined;
}

export function isScenicPlayableMapId(mapId: string): boolean {
  return mapId.startsWith('scenic_playable_');
}

function inTileRect(x: number, y: number, x1: number, y1: number, x2: number, y2: number): boolean {
  return x >= x1 && x <= x2 && y >= y1 && y <= y2;
}

function isBuildingFootprint(id: ScenicPlayableId, x: number, y: number): boolean {
  if (id === 'sakura_valley') {
    return inTileRect(x, y, 30, 5, 33, 8) || inTileRect(x, y, 48, 6, 51, 9) || inTileRect(x, y, 54, 6, 57, 9);
  }
  if (id === 'frostveil_highlands') {
    return inTileRect(x, y, 13, 9, 17, 12) || inTileRect(x, y, 47, 9, 50, 12);
  }
  if (id === 'goldenwind_plains') {
    return inTileRect(x, y, 14, 7, 17, 10) || inTileRect(x, y, 42, 7, 52, 10);
  }
  if (id === 'aetherfall') {
    return (
      inTileRect(x, y, 29, 12, 34, 15) ||
      inTileRect(x, y, 23, 13, 27, 16) ||
      inTileRect(x, y, 36, 13, 40, 16) ||
      inTileRect(x, y, 23, 21, 25, 23) ||
      inTileRect(x, y, 38, 21, 40, 23)
    );
  }
  return false;
}

export function buildScenicPlayableWorldMap(floor: number): WorldMapData {
  const meta = getScenicPlayableMeta(floor) ?? SCENIC_PLAYABLE_LIST[0];
  const cols = SCENIC_PLAYABLE_COLS;
  const rows = SCENIC_PLAYABLE_ROWS;
  const grid = buildScenicGrid(meta.id);

  const tiles: WorldTileKind[][] = Array.from({ length: rows }, (_, y) =>
    Array.from({ length: cols }, (__, x) => {
      if (x === 0 || y === 0 || x === cols - 1 || y === rows - 1) return WorldTileKind.Wall;
      const cell = grid[y][x];
      if (isScenicCellSolid(cell) || isBuildingFootprint(meta.id, x, y)) return WorldTileKind.Wall;
      if (cell === 'dirt' || cell === 'stone' || cell === 'bridge' || cell === 'stairs') {
        return WorldTileKind.Dirt;
      }
      return WorldTileKind.Grass;
    }),
  );

  // Guarantee both portals stay open & walkable
  for (const p of [meta.westPortal, meta.eastPortal]) {
    tiles[p.y][p.x] = WorldTileKind.Dirt;
  }

  const solidGrid = tiles.map((row) => row.map((t) => t === WorldTileKind.Wall));
  const pathCoords: TileCoord[] = [];
  for (let y = 1; y < rows - 1; y += 1) {
    for (let x = 1; x < cols - 1; x += 1) {
      if (tiles[y][x] === WorldTileKind.Dirt) pathCoords.push({ x, y });
    }
  }

  return {
    mapId: `scenic_playable_${meta.id}_f${meta.floor}`,
    zone: 'FIELD',
    cols,
    rows,
    tiles,
    solidGrid,
    biomeIndex: 0,
    biomeId: 'emerald_forest',
    pathCoords,
    camps: [],
    shrineSpots: [],
    oreSpots: [],
    herbSpots: [],
    chestSpots: [],
  };
}
