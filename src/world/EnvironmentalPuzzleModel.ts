import { WorldTileKind, type TileCoord } from '../config/constants';
import { getScenicPaletteForFloor, isScenicRiverTile, riverCenterRowAt } from './OverworldScenicGenerator';
import type { DayPhase } from './WorldClock';

export type EnvPuzzleKind =
  | 'ancient_tree_hive'
  | 'broken_bridge'
  | 'sealed_cave'
  | 'rune_clue_ruin'
  | 'mist_path';

export interface EnvPuzzleSpec {
  readonly id: string;
  readonly kind: EnvPuzzleKind;
  readonly tx: number;
  readonly ty: number;
  readonly titleVi: string;
  readonly riddleVi: string;
  readonly dest?: TileCoord;
  readonly requiredLevel?: number;
  readonly requiredCrystals?: number;
  readonly openPhases?: readonly DayPhase[];
}

export function canOpenSealedCave(
  spec: EnvPuzzleSpec,
  playerLevel: number,
  crystalShards: number,
): { ok: boolean; reasonVi: string } {
  const reqLv = spec.requiredLevel ?? 3;
  const reqCr = spec.requiredCrystals ?? 1;
  if (playerLevel >= reqLv || crystalShards >= reqCr) {
    return { ok: true, reasonVi: '' };
  }
  return {
    ok: false,
    reasonVi: `Phong ấn khóa! Cần đạt LV.${reqLv} hoặc mang theo ${reqCr} Mảnh Pha Lê.`,
  };
}

export function isMistPathOpen(spec: EnvPuzzleSpec, phase: DayPhase): boolean {
  if (!spec.openPhases || spec.openPhases.length === 0) return true;
  return spec.openPhases.includes(phase);
}

function isNearRoadOrPlaza(
  tiles: readonly (readonly WorldTileKind[])[] | undefined,
  x: number,
  y: number,
  radius: number,
): boolean {
  if (!tiles) return false;
  if (tiles[y]?.[x] !== WorldTileKind.Grass) return true;
  for (let dy = -radius; dy <= radius; dy += 1) {
    for (let dx = -radius; dx <= radius; dx += 1) {
      const k = tiles[y + dy]?.[x + dx];
      if (k === WorldTileKind.Dirt || k === WorldTileKind.Stone) return true;
    }
  }
  return false;
}

function pickRoadSafeDrySpot(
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
): TileCoord {
  const hasScenicRiver = !mapId || mapId.startsWith('overworld_scenic_');
  for (let i = 0; i < 80; i += 1) {
    const x = minX + Math.floor(rng() * (maxX - minX + 1));
    const y = minY + Math.floor(rng() * (maxY - minY + 1));
    if (hasScenicRiver && isScenicRiverTile(x, y, floor)) continue;
    if (solidGrid && solidGrid[y]?.[x]) continue;
    if (isNearRoadOrPlaza(tiles, x, y, 1)) continue;
    if (used.some((u) => Math.hypot(u.x - x, u.y - y) < 6)) continue;
    return { x, y };
  }
  for (let y = minY; y <= maxY; y += 2) {
    for (let x = minX; x <= maxX; x += 2) {
      if (hasScenicRiver && isScenicRiverTile(x, y, floor)) continue;
      if (solidGrid && solidGrid[y]?.[x]) continue;
      if (tiles && tiles[y]?.[x] !== WorldTileKind.Grass) continue;
      if (used.some((u) => Math.hypot(u.x - x, u.y - y) < 4)) continue;
      return { x, y };
    }
  }
  return { x: minX, y: minY };
}

function pickRiverBridgeSpot(
  floor: number,
  rng: () => number,
  tiles?: readonly (readonly WorldTileKind[])[],
  mapId?: string,
): { tx: number; ty: number; dest: TileCoord; orient: 'vertical' | 'horizontal' } | null {
  if (mapId?.startsWith('emerald_deepwood_')) {
    // Crystal Creek runs vertically at x=49..52, y=26..46 (main stone bridge is at y=35..37)
    return { tx: 50, ty: 41, dest: { x: 54, y: 41 }, orient: 'vertical' };
  }
  if (mapId && !mapId.startsWith('overworld_scenic_')) {
    return null;
  }
  const palette = getScenicPaletteForFloor(floor);
  const cols: number[] = [];
  for (let x = 18; x <= 25; x += 1) cols.push(x);
  for (let x = 39; x <= 46; x += 1) cols.push(x);
  const candidates = cols.filter((col) => {
    const ry = riverCenterRowAt(col, palette, floor * 7);
    const k = tiles?.[ry]?.[col];
    return k !== WorldTileKind.Dirt && k !== WorldTileKind.Stone;
  });
  if (candidates.length === 0) return null;
  const tx = candidates[Math.floor(rng() * candidates.length)];
  const ty = riverCenterRowAt(tx, palette, floor * 7);
  return { tx, ty, dest: { x: tx, y: ty - 3 }, orient: 'horizontal' };
}

/**
 * Environmental Storytelling Landmarks ("Ở đó có gì nhỉ?") for Overworld maps:
 * 1. Ancient Tree with Beehive / Hidden Resource (off roads & water)
 * 2. Broken Wooden Bridge (placed strictly ON actual river water, never on dry roads!)
 * 3. Conditionally Sealed Cave (level or crystal shard requirement)
 * 4. Rune Clue Ruin pointing toward a treasure site
 * 5. Mist-Shrouded Path that clears only at Dawn / Sunset / Night
 */
export function buildEnvPuzzleNodes(
  floor: number,
  rng: () => number = Math.random,
  solidGrid?: readonly (readonly boolean[])[],
  tiles?: readonly (readonly WorldTileKind[])[],
  mapId?: string,
): readonly EnvPuzzleSpec[] {
  const nodes: EnvPuzzleSpec[] = [];
  const used: TileCoord[] = [];
  const pick = (x0: number, x1: number, y0: number, y1: number): TileCoord => {
    const p = pickRoadSafeDrySpot(floor, rng, used, x0, x1, y0, y1, solidGrid, tiles, mapId);
    used.push(p);
    return p;
  };

  if (rng() < 0.85) {
    const p = pick(16, 46, 12, 24);
    nodes.push({
      id: `env_tree_hive_f${floor}_${p.x}_${p.y}`,
      kind: 'ancient_tree_hive',
      tx: p.x,
      ty: p.y,
      titleVi: 'Cây Cổ Thụ Có Tổ Ong',
      riddleVi: 'Tiếng ong vo ve phát ra từ hốc cây cổ thụ — nhấn [F] để lấy mật & thảo dược!',
    });
  }

  if (rng() < 0.75) {
    const br = pickRiverBridgeSpot(floor, rng, tiles, mapId);
    if (br) {
      used.push({ x: br.tx, y: br.ty });
      nodes.push({
        id: `env_broken_bridge_f${floor}_${br.tx}_${br.ty}`,
        kind: 'broken_bridge',
        tx: br.tx,
        ty: br.ty,
        titleVi: 'Cầu Gỗ Bị Hỏng',
        riddleVi: 'Ván cầu bắc qua sông mục nát! Sửa bằng 2 Quặng Sắt + 2 Thảo Dược hoặc đi vòng qua cầu chính.',
        dest: br.dest,
      });
    }
  }

  if (rng() < 0.7) {
    const p = pick(8, 22, 10, 22);
    nodes.push({
      id: `env_sealed_cave_f${floor}_${p.x}_${p.y}`,
      kind: 'sealed_cave',
      tx: p.x,
      ty: p.y,
      titleVi: 'Hang Phong Ấn Cổ',
      riddleVi: 'Ký hiệu ma thuật khóa cửa hang — cần LV.3 hoặc 1 Mảnh Pha Lê để khai mở!',
      requiredLevel: 3,
      requiredCrystals: 1,
    });
  }

  if (rng() < 0.8) {
    const p = pick(20, 44, 43, 52);
    nodes.push({
      id: `env_rune_clue_f${floor}_${p.x}_${p.y}`,
      kind: 'rune_clue_ruin',
      tx: p.x,
      ty: p.y,
      titleVi: 'Bia Đá Ký Hiệu Cổ',
      riddleVi: 'Tàn tích khắc mũi tên chỉ về phía Bắc & Đông Nam — nơi ẩn giấu kho báu và hang đá!',
    });
  }

  if (rng() < 0.75) {
    const p = pick(38, 54, 40, 52);
    nodes.push({
      id: `env_mist_path_f${floor}_${p.x}_${p.y}`,
      kind: 'mist_path',
      tx: p.x,
      ty: p.y,
      titleVi: 'Lối Mòn Sương Mù',
      riddleVi: 'Làn sương kỳ bí chỉ tan ra vào BÌNH MINH, HOÀNG HÔN hoặc BAN ĐÊM!',
      openPhases: ['dawn', 'sunset', 'night'],
      dest: { x: 48, y: 18 },
    });
  }

  return nodes;
}
