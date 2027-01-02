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
  readonly westPortal: TileCoord;
  readonly eastPortal: TileCoord;
  readonly prev: { readonly label: string; readonly zone: ZoneId; readonly floor: number; readonly spawnKey: 'north' | 'south'; readonly tint: number };
  readonly next: { readonly label: string; readonly zone: ZoneId; readonly floor: number; readonly spawnKey: 'north' | 'south'; readonly tint: number };
}

export const SCENIC_PLAYABLE_COLS = 40; // 40 * 32 = 1280px (matches SCENIC_W)
export const SCENIC_PLAYABLE_ROWS = 25; // 25 * 32 = 800px  (matches SCENIC_H)
export const SCENIC_W = 1280;
export const SCENIC_H = 800;

// Default west/east portals (each region overrides to sit strictly on solid dry ground/islands!)
export const SCENIC_PORTAL_WEST: TileCoord = { x: 4, y: 18 };
export const SCENIC_PORTAL_EAST: TileCoord = { x: 35, y: 18 };

export const SCENIC_PLAYABLE_LIST: readonly ScenicPlayableMeta[] = [
  {
    floor: 11,
    id: 'sakura_valley',
    titleVi: 'Thung Lũng Anh Đào (Sakura Valley)',
    westPortal: { x: 4, y: 18 },
    eastPortal: { x: 35, y: 18 },
    prev: { label: '← Về Làng Havenfall', zone: 'TOWN', floor: 1, spawnKey: 'north', tint: 0xf472b6 },
    next: { label: 'Cao Nguyên Băng →', zone: 'FIELD', floor: 12, spawnKey: 'south', tint: 0x7dd3fc },
  },
  {
    floor: 12,
    id: 'frostveil_highlands',
    titleVi: 'Cao Nguyên Frostveil',
    westPortal: { x: 4, y: 11 },
    eastPortal: { x: 35, y: 11 },
    prev: { label: '← Thung Lũng Anh Đào', zone: 'FIELD', floor: 11, spawnKey: 'north', tint: 0xf472b6 },
    next: { label: 'Đồng Cỏ Gió Vàng →', zone: 'FIELD', floor: 13, spawnKey: 'south', tint: 0xeab308 },
  },
  {
    floor: 13,
    id: 'goldenwind_plains',
    titleVi: 'Đồng Cỏ Gió Vàng (Goldenwind)',
    westPortal: { x: 4, y: 14 },
    eastPortal: { x: 35, y: 14 },
    prev: { label: '← Cao Nguyên Băng', zone: 'FIELD', floor: 12, spawnKey: 'north', tint: 0x7dd3fc },
    next: { label: 'Rừng Linh Mộc →', zone: 'FIELD', floor: 14, spawnKey: 'south', tint: 0x2dd4bf },
  },
  {
    floor: 14,
    id: 'luminara_grove',
    titleVi: 'Rừng Linh Mộc Luminara',
    westPortal: { x: 4, y: 14 },
    eastPortal: { x: 35, y: 14 },
    prev: { label: '← Đồng Cỏ Gió Vàng', zone: 'FIELD', floor: 13, spawnKey: 'north', tint: 0xeab308 },
    next: { label: 'Đảo Trời Aetherfall →', zone: 'FIELD', floor: 15, spawnKey: 'south', tint: 0x38bdf8 },
  },
  {
    floor: 15,
    id: 'aetherfall',
    titleVi: 'Đảo Trời Aetherfall',
    westPortal: { x: 5, y: 14 },
    eastPortal: { x: 34, y: 14 },
    prev: { label: '← Rừng Linh Mộc', zone: 'FIELD', floor: 14, spawnKey: 'north', tint: 0x2dd4bf },
    next: { label: 'Rừng Sâu Lục Bảo →', zone: 'FIELD', floor: 1, spawnKey: 'south', tint: 0x34d399 },
  },
];

export function getScenicPlayableMeta(floor: number): ScenicPlayableMeta | undefined {
  return SCENIC_PLAYABLE_LIST.find((m) => m.floor === floor);
}

export function isScenicPlayableFloor(floor: number): boolean {
  return getScenicPlayableMeta(floor) !== undefined;
}

export function isScenicPlayableMapId(mapId: string): boolean {
  return mapId.startsWith('scenic_playable_');
}

function inEllipse(px: number, py: number, cx: number, cy: number, rx: number, ry: number): boolean {
  const dx = (px - cx) / rx;
  const dy = (py - cy) / ry;
  return dx * dx + dy * dy <= 1;
}

function inRect(px: number, py: number, x1: number, y1: number, x2: number, y2: number): boolean {
  return px >= x1 && px <= x2 && py >= y1 && py <= y2;
}

/**
 * Pixel-accurate walkability matching each AS-ART-007 scenic diorama:
 * water, sky void, cliff horizons, and solid buildings block movement;
 * ONLY real visible bridges, islands, causeways, and dry meadows are walkable.
 */
function isPixelSolidForRegion(id: ScenicPlayableId, px: number, py: number): boolean {
  if (id === 'sakura_valley') {
    const riverCy = 445 + Math.sin(px * 0.0055) * 46;
    const riverHw = 72 + Math.cos(px * 0.009) * 10;
    const onMoonBridge = inRect(px, py, 586, 360, 694, 535);
    if (Math.abs(py - riverCy) < riverHw && !onMoonBridge) return true;
    // Pagoda Tea House footprint
    if (inRect(px, py, 565, 115, 715, 222)) return true;
    return false;
  }
  if (id === 'frostveil_highlands') {
    // Sky & distant twilight mountain ridge impassable
    if (py < 210) return true;
    // Warm timber log cabin footprint
    if (inRect(px, py, 330, 215, 490, 315)) return true;
    // Frozen mirror lake basin impassable
    if (inEllipse(px, py, 640, 525, 360, 128)) return true;
    return false;
  }
  if (id === 'goldenwind_plains') {
    // Sunset horizon sky impassable
    if (py < 200) return true;
    // Windmill tower & timber farmhouses
    if (inRect(px, py, 395, 200, 485, 285)) return true;
    if (inRect(px, py, 825, 225, 935, 310)) return true;
    if (inRect(px, py, 980, 265, 1080, 345)) return true;
    // SE spring pond & brook blocked except across arched wooden bridge at (925, 588)
    const onBrookBridge = inRect(px, py, 875, 548, 975, 628);
    if (!onBrookBridge) {
      if (inEllipse(px, py, 740, 622, 46, 26)) return true;
      if (px >= 735 && Math.abs(py - (620 + Math.sin(px * 0.012) * 32)) < 22) return true;
    }
    return false;
  }
  if (id === 'luminara_grove') {
    // Crescent bioluminescent lagoon blocked except strictly on the 3 real arched bridges
    const onWestBridge = inRect(px, py, 345, 424, 488, 502);
    const onEastBridge = inRect(px, py, 792, 424, 935, 502);
    const onSouthBridge = inRect(px, py, 595, 498, 685, 622);
    if (!onWestBridge && !onEastBridge && !onSouthBridge) {
      const outer = Math.pow((px - 640) / 360, 2) + Math.pow((py - 455) / 160, 2);
      const inner = Math.pow((px - 640) / 168, 2) + Math.pow((py - 435) / 92, 2);
      if (outer <= 1.0 && inner >= 1.0) return true;
    }
    return false;
  }
  // Aetherfall: ONLY the 3 floating islands and 2 arched skybridges are walkable!
  const onMainIsland = inEllipse(px, py, 640, 395, 340, 158);
  const onWestIsland = inEllipse(px, py, 165, 455, 118, 64);
  const onEastIsland = inEllipse(px, py, 1115, 450, 120, 66);
  const onWestBridge = inRect(px, py, 240, 405, 345, 470);
  const onEastBridge = inRect(px, py, 935, 405, 1040, 470);
  if (!onMainIsland && !onWestIsland && !onEastIsland && !onWestBridge && !onEastBridge) return true;
  // Castle Keep, flanking citadel buildings & courtyard pool/waterfalls
  if (inRect(px, py, 535, 215, 745, 322)) return true;
  if (inRect(px, py, 420, 268, 520, 348)) return true;
  if (inRect(px, py, 760, 268, 860, 348)) return true;
  if (inRect(px, py, 405, 442, 480, 488)) return true;
  if (inRect(px, py, 800, 442, 875, 488)) return true;
  if (inEllipse(px, py, 640, 520, 115, 26)) return true;
  return false;
}

export function buildScenicPlayableWorldMap(floor: number): WorldMapData {
  const meta = getScenicPlayableMeta(floor) ?? SCENIC_PLAYABLE_LIST[0];
  const cols = SCENIC_PLAYABLE_COLS;
  const rows = SCENIC_PLAYABLE_ROWS;

  const tiles: WorldTileKind[][] = Array.from({ length: rows }, (_, y) =>
    Array.from({ length: cols }, (__, x) => {
      if (x === 0 || y === 0 || x === cols - 1 || y === rows - 1) return WorldTileKind.Wall;
      const px = x * 32 + 16;
      const py = y * 32 + 16;
      return isPixelSolidForRegion(meta.id, px, py) ? WorldTileKind.Wall : WorldTileKind.Grass;
    }),
  );

  // Guarantee west/east portals stay 100% open & walkable
  for (const p of [meta.westPortal, meta.eastPortal]) {
    for (let dy = -1; dy <= 1; dy += 1) {
      for (let dx = -1; dx <= 1; dx += 1) {
        const ty = p.y + dy;
        const tx = p.x + dx;
        if (ty > 0 && ty < rows - 1 && tx > 0 && tx < cols - 1 && meta.id !== 'aetherfall') {
          tiles[ty][tx] = WorldTileKind.Dirt;
        }
      }
    }
    tiles[p.y][p.x] = WorldTileKind.Dirt;
  }

  const solidGrid = tiles.map((row) => row.map((t) => t === WorldTileKind.Wall));
  const pathCoords: TileCoord[] = [];
  for (let y = 1; y < rows - 1; y += 1) {
    for (let x = 1; x < cols - 1; x += 1) {
      if (!solidGrid[y][x] && Math.abs(y - meta.westPortal.y) <= 1) pathCoords.push({ x, y });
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
