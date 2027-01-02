import type { TileCoord } from '../config/constants';
import { isScenicRiverTile } from './OverworldScenicGenerator';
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

function pickDrySpot(
  floor: number,
  rng: () => number,
  used: readonly TileCoord[],
  minX: number,
  maxX: number,
  minY: number,
  maxY: number,
  solidGrid?: readonly (readonly boolean[])[],
): TileCoord {
  for (let i = 0; i < 60; i += 1) {
    const x = minX + Math.floor(rng() * (maxX - minX + 1));
    const y = minY + Math.floor(rng() * (maxY - minY + 1));
    if (isScenicRiverTile(x, y, floor)) continue;
    if (solidGrid && solidGrid[y]?.[x]) continue;
    if (used.some((u) => Math.hypot(u.x - x, u.y - y) < 6)) continue;
    return { x, y };
  }
  return { x: minX, y: minY };
}

/**
 * Environmental Storytelling Landmarks ("Ở đó có gì nhỉ?") for Overworld maps:
 * 1. Ancient Tree with Beehive / Hidden Resource
 * 2. Broken Wooden Bridge (repairable or take detour)
 * 3. Conditionally Sealed Cave (level or crystal shard requirement)
 * 4. Rune Clue Ruin pointing toward a treasure site
 * 5. Mist-Shrouded Path that clears only at Dawn / Sunset / Night
 */
export function buildEnvPuzzleNodes(
  floor: number,
  rng: () => number = Math.random,
  solidGrid?: readonly (readonly boolean[])[],
): readonly EnvPuzzleSpec[] {
  const nodes: EnvPuzzleSpec[] = [];
  const used: TileCoord[] = [];
  const pick = (x0: number, x1: number, y0: number, y1: number): TileCoord => {
    const p = pickDrySpot(floor, rng, used, x0, x1, y0, y1, solidGrid);
    used.push(p);
    return p;
  };

  // 1. Ancient Tree Hive (high chance, fun interactive surprise!)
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

  // 2. Broken Bridge Shortcut (repair with 2 ore + 2 herb OR detour)
  if (rng() < 0.75) {
    const p = pick(22, 42, 36, 42);
    nodes.push({
      id: `env_broken_bridge_f${floor}_${p.x}_${p.y}`,
      kind: 'broken_bridge',
      tx: p.x,
      ty: p.y,
      titleVi: 'Cầu Gỗ Bị Hỏng',
      riddleVi: 'Ván cầu mục nát! Sửa bằng 2 Quặng Sắt + 2 Thảo Dược hoặc đi vòng qua cầu chính.',
      dest: { x: 32, y: 21 },
    });
  }

  // 3. Conditionally Sealed Cave (requires Level >= 3 OR >= 1 Crystal Shard)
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

  // 4. Rune Clue Ruin pointing toward a treasure bearing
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

  // 5. Mist-Shrouded Path visible/passable only during Dawn / Sunset / Night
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
