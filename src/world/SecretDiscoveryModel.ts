import { WorldTileKind, type TileCoord } from '../config/constants';
import { isScenicRiverTile } from './OverworldScenicGenerator';
import type { DayPhase } from './WorldClock';

export type SecretNodeKind =
  | 'hidden_treasure'
  | 'secret_cave'
  | 'ancient_map'
  | 'shortcut'
  | 'time_sanctuary';

export interface SecretNodeSpec {
  readonly id: string;
  readonly kind: SecretNodeKind;
  readonly tx: number;
  readonly ty: number;
  readonly nameVi: string;
  readonly hintVi: string;
  readonly activePhases?: readonly DayPhase[];
  readonly shortcutDest?: TileCoord;
}

export function isTimeSanctuaryOpen(spec: SecretNodeSpec, phase: DayPhase): boolean {
  if (spec.kind !== 'time_sanctuary' || !spec.activePhases || spec.activePhases.length === 0) {
    return true;
  }
  return spec.activePhases.includes(phase);
}

function hasRoadOrPlazaNearby(
  tiles: readonly (readonly WorldTileKind[])[],
  x: number,
  y: number,
  radius: number,
): boolean {
  if (tiles[y]?.[x] !== WorldTileKind.Grass) return true;
  for (let dy = -radius; dy <= radius; dy += 1) {
    for (let dx = -radius; dx <= radius; dx += 1) {
      const k = tiles[y + dy]?.[x + dx];
      if (k === WorldTileKind.Dirt || k === WorldTileKind.Stone) return true;
    }
  }
  return false;
}

function hasTreeCoverNearby(
  tiles: readonly (readonly WorldTileKind[])[],
  x: number,
  y: number,
  radius: number,
): boolean {
  for (let dy = -radius; dy <= radius; dy += 1) {
    for (let dx = -radius; dx <= radius; dx += 1) {
      if (tiles[y + dy]?.[x + dx] === WorldTileKind.Tree) return true;
    }
  }
  return false;
}

function pickRandomDryTile(
  floor: number,
  rng: () => number,
  used: readonly TileCoord[],
  minX: number,
  maxX: number,
  minY: number,
  maxY: number,
  solidGrid?: readonly (readonly boolean[])[],
  tiles?: readonly (readonly WorldTileKind[])[],
  mapId?: string,
  requireTreeCover = false,
): TileCoord {
  const hasScenicRiver = !mapId || mapId.startsWith('overworld_scenic_');
  const roadRadius = requireTreeCover ? 2 : 1;

  for (let attempt = 0; attempt < 120; attempt += 1) {
    const x = minX + Math.floor(rng() * (maxX - minX + 1));
    const y = minY + Math.floor(rng() * (maxY - minY + 1));
    if (hasScenicRiver && isScenicRiverTile(x, y, floor)) continue;
    if (solidGrid && solidGrid[y]?.[x]) continue;
    if (tiles) {
      if (hasRoadOrPlazaNearby(tiles, x, y, roadRadius)) continue;
      if (requireTreeCover && !hasTreeCoverNearby(tiles, x, y, 2)) continue;
    }
    if (used.some((u) => Math.hypot(u.x - x, u.y - y) < 6)) continue;
    return { x, y };
  }
  // Safe fallback scanning dry off-road grass tiles (never drop hidden chest onto a road!)
  for (let y = minY; y <= maxY; y += 1) {
    for (let x = minX; x <= maxX; x += 1) {
      if (hasScenicRiver && isScenicRiverTile(x, y, floor)) continue;
      if (solidGrid && solidGrid[y]?.[x]) continue;
      if (tiles && hasRoadOrPlazaNearby(tiles, x, y, 1)) continue;
      if (used.some((u) => Math.hypot(u.x - x, u.y - y) < 4)) continue;
      return { x, y };
    }
  }
  return { x: minX, y: minY };
}

/**
 * Generates randomized Exploration & Secret Discovery sites per Overworld map visit:
 * each secret has a real spawn chance (present or absent!) and a randomized dry-land
 * non-overlapping coordinate tucked AWAY from roads/plazas. Hidden Treasures require
 * forest/tree cover so they never sit exposed on main avenues.
 */
export function buildFloorSecretNodes(
  floor: number,
  rng: () => number = Math.random,
  solidGrid?: readonly (readonly boolean[])[],
  tiles?: readonly (readonly WorldTileKind[])[],
  mapId?: string,
): readonly SecretNodeSpec[] {
  const nodes: SecretNodeSpec[] = [];
  const used: TileCoord[] = [];
  const reserve = (
    minX: number,
    maxX: number,
    minY: number,
    maxY: number,
    requireTreeCover = false,
  ): TileCoord => {
    const p = pickRandomDryTile(floor, rng, used, minX, maxX, minY, maxY, solidGrid, tiles, mapId, requireTreeCover);
    used.push(p);
    return p;
  };

  // Hidden Treasures tucked deep near forest cover (75% first, 50% second)
  if (rng() < 0.75) {
    const p = reserve(6, 25, 6, 25, true);
    nodes.push({
      id: `secret_treasure_1_f${floor}_${p.x}_${p.y}`,
      kind: 'hidden_treasure',
      tx: p.x,
      ty: p.y,
      nameVi: 'Kho Báu Ẩn',
      hintVi: `Rương cổ lấp lánh ẩn tại tọa độ (${p.x}, ${p.y})!`,
    });
  }
  if (rng() < 0.5) {
    const p = reserve(39, 57, 39, 57, true);
    nodes.push({
      id: `secret_treasure_2_f${floor}_${p.x}_${p.y}`,
      kind: 'hidden_treasure',
      tx: p.x,
      ty: p.y,
      nameVi: 'Kho Báu Ẩn',
      hintVi: `Ánh vàng le lói tại tọa độ (${p.x}, ${p.y})!`,
    });
  }

  // Secret Cave: 45% chance
  if (rng() < 0.45) {
    const p = reserve(7, 24, 38, 56, true);
    nodes.push({
      id: `secret_cave_f${floor}_${p.x}_${p.y}`,
      kind: 'secret_cave',
      tx: p.x,
      ty: p.y,
      nameVi: 'Hang Động Bí Mật',
      hintVi: `Khe đá cổ phủ sương ở (${p.x}, ${p.y})!`,
    });
  }

  // Ancient Map: 55% chance (only when at least one hidden treasure or secret cave exists!)
  const secretsForMap = nodes.filter((n) => n.kind === 'hidden_treasure' || n.kind === 'secret_cave');
  if (secretsForMap.length > 0 && rng() < 0.55) {
    const p = reserve(18, 46, 38, 54);
    const clues = secretsForMap.map((s) => `${s.nameVi} (${s.tx},${s.ty})`).join(' • ');
    nodes.push({
      id: `ancient_map_f${floor}_${p.x}_${p.y}`,
      kind: 'ancient_map',
      tx: p.x,
      ty: p.y,
      nameVi: 'Bản Đồ Cổ Đại',
      hintVi: `Bản Đồ Cổ tiết lộ: ${clues}!`,
    });
  }

  // One-time Shortcut Rune Gate: 50% chance
  if (rng() < 0.5) {
    const p = reserve(18, 46, 42, 55);
    nodes.push({
      id: `shortcut_gate_f${floor}_${p.x}_${p.y}`,
      kind: 'shortcut',
      tx: p.x,
      ty: p.y,
      nameVi: 'Cổng Tắt Cổ Ngữ',
      hintVi: 'Mở khóa 1 lần để dịch chuyển tắt thẳng lên Pháp Trận Bắc!',
      shortcutDest: { x: 32, y: 20 },
    });
  }

  // Time-Limited Sanctuary: 60% chance
  if (rng() < 0.6) {
    const p = reserve(38, 56, 8, 24);
    const isNightSanctuary = floor % 2 === 1;
    nodes.push({
      id: `time_sanctuary_f${floor}_${p.x}_${p.y}`,
      kind: 'time_sanctuary',
      tx: p.x,
      ty: p.y,
      nameVi: isNightSanctuary ? 'Thánh Địa Ánh Trăng' : 'Đền Hoàng Hôn Vàng',
      hintVi: isNightSanctuary
        ? 'Chỉ mở cửa vào BAN ĐÊM (19:00 – 05:00)!'
        : 'Chỉ mở cửa lúc BÌNH MINH (05:00 – 07:00) hoặc HOÀNG HÔN (17:00 – 19:00)!',
      activePhases: isNightSanctuary ? ['night'] : ['dawn', 'sunset'],
    });
  }

  return nodes;
}
