import { WorldTileKind, type TileCoord, type ZoneId } from '../config/constants';
import type { WorldMapData } from './WorldMapGenerator';

export type ScenicPlayableId =
  | 'sakura_valley'
  | 'frostveil_highlands'
  | 'goldenwind_plains'
  | 'luminara_grove'
  | 'aetherfall';

export interface ScenicPlayableMeta {
  readonly floor: number;
  readonly id: ScenicPlayableId;
  readonly titleVi: string;
  readonly prev: { readonly label: string; readonly zone: ZoneId; readonly floor: number; readonly spawnKey: 'north' | 'south'; readonly tint: number };
  readonly next: { readonly label: string; readonly zone: ZoneId; readonly floor: number; readonly spawnKey: 'north' | 'south'; readonly tint: number };
}

export const SCENIC_PLAYABLE_LIST: readonly ScenicPlayableMeta[] = [
  {
    floor: 11,
    id: 'sakura_valley',
    titleVi: 'Thung Lũng Anh Đào (Sakura Valley)',
    prev: { label: '← Về Làng Havenfall', zone: 'TOWN', floor: 1, spawnKey: 'north', tint: 0xf472b6 },
    next: { label: 'Cao Nguyên Băng →', zone: 'FIELD', floor: 12, spawnKey: 'south', tint: 0x7dd3fc },
  },
  {
    floor: 12,
    id: 'frostveil_highlands',
    titleVi: 'Cao Nguyên Frostveil',
    prev: { label: '← Thung Lũng Anh Đào', zone: 'FIELD', floor: 11, spawnKey: 'north', tint: 0xf472b6 },
    next: { label: 'Đồng Cỏ Gió Vàng →', zone: 'FIELD', floor: 13, spawnKey: 'south', tint: 0xeab308 },
  },
  {
    floor: 13,
    id: 'goldenwind_plains',
    titleVi: 'Đồng Cỏ Gió Vàng (Goldenwind)',
    prev: { label: '← Cao Nguyên Băng', zone: 'FIELD', floor: 12, spawnKey: 'north', tint: 0x7dd3fc },
    next: { label: 'Rừng Linh Mộc →', zone: 'FIELD', floor: 14, spawnKey: 'south', tint: 0x2dd4bf },
  },
  {
    floor: 14,
    id: 'luminara_grove',
    titleVi: 'Rừng Linh Mộc Luminara',
    prev: { label: '← Đồng Cỏ Gió Vàng', zone: 'FIELD', floor: 13, spawnKey: 'north', tint: 0xeab308 },
    next: { label: 'Đảo Trời Aetherfall →', zone: 'FIELD', floor: 15, spawnKey: 'south', tint: 0x38bdf8 },
  },
  {
    floor: 15,
    id: 'aetherfall',
    titleVi: 'Đảo Trời Aetherfall',
    prev: { label: '← Rừng Linh Mộc', zone: 'FIELD', floor: 14, spawnKey: 'north', tint: 0x2dd4bf },
    next: { label: 'Rừng Sâu Lục Bảo →', zone: 'FIELD', floor: 1, spawnKey: 'south', tint: 0x34d399 },
  },
];

export const SCENIC_PLAYABLE_COLS = 40; // 40 * 32 = 1280px (matches SCENIC_W)
export const SCENIC_PLAYABLE_ROWS = 25; // 25 * 32 = 800px  (matches SCENIC_H)
export const SCENIC_PORTAL_WEST: TileCoord = { x: 3, y: 13 };
export const SCENIC_PORTAL_EAST: TileCoord = { x: 36, y: 13 };

export function getScenicPlayableMeta(floor: number): ScenicPlayableMeta | undefined {
  return SCENIC_PLAYABLE_LIST.find((m) => m.floor === floor);
}

export function isScenicPlayableFloor(floor: number): boolean {
  return getScenicPlayableMeta(floor) !== undefined;
}

export function isScenicPlayableMapId(mapId: string): boolean {
  return mapId.startsWith('scenic_playable_');
}

export function buildScenicPlayableWorldMap(floor: number): WorldMapData {
  const meta = getScenicPlayableMeta(floor) ?? SCENIC_PLAYABLE_LIST[0];
  const cols = SCENIC_PLAYABLE_COLS;
  const rows = SCENIC_PLAYABLE_ROWS;
  const tiles: WorldTileKind[][] = Array.from({ length: rows }, (_, y) =>
    Array.from({ length: cols }, (__, x) =>
      x === 0 || y === 0 || x === cols - 1 || y === rows - 1
        ? WorldTileKind.Wall
        : y >= 11 && y <= 15
          ? WorldTileKind.Dirt
          : WorldTileKind.Grass,
    ),
  );
  const solidGrid = tiles.map((row) => row.map((t) => t === WorldTileKind.Wall));
  const pathCoords: TileCoord[] = [];
  for (let x = 2; x < cols - 2; x += 1) pathCoords.push({ x, y: 13 });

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
    shrineSpots: [{ x: 20, y: 13 }],
    oreSpots: [{ x: 10, y: 18 }, { x: 30, y: 18 }],
    herbSpots: [{ x: 12, y: 9 }, { x: 28, y: 9 }],
    chestSpots: [{ x: 20, y: 18 }],
  };
}

export const SCENIC_W = 1280;
export const SCENIC_H = 800;
