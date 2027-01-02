import type { TileCoord } from '../config/constants';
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

/**
 * Generates deterministic, dry-land Exploration & Secret Discovery sites for each Overworld map:
 * - 2 Hidden Treasures tucked away in outer alcoves
 * - 1 Secret Cave Entrance shrouded in mist
 * - 1 Ancient Map relic that reveals the exact hint & glowing beacons for hidden secrets
 * - 1 One-time Shortcut Rune Gate linking South Approach <-> North Sanctuary
 * - 1 Time-Limited Sanctuary (Night-only on odd floors, Dawn/Sunset-only on even floors)
 */
export function buildFloorSecretNodes(floor: number): readonly SecretNodeSpec[] {
  const isNightSanctuary = floor % 2 === 1;
  return [
    {
      id: `secret_treasure_nw_f${floor}`,
      kind: 'hidden_treasure',
      tx: 11,
      ty: 13,
      nameVi: 'Kho Báu Ẩn Tây Bắc',
      hintVi: 'Một chiếc rương phủ rêu lấp lánh ẩn sâu sau tán cây Tây Bắc!',
    },
    {
      id: `secret_treasure_se_f${floor}`,
      kind: 'hidden_treasure',
      tx: 52,
      ty: 50,
      nameVi: 'Kho Báu Ẩn Đông Nam',
      hintVi: 'Ánh vàng le lói phát ra từ góc khuất ven rừng Đông Nam!',
    },
    {
      id: `secret_cave_f${floor}`,
      kind: 'secret_cave',
      tx: 10,
      ty: 46,
      nameVi: 'Hang Động Bí Mật',
      hintVi: 'Hơi sương lạnh thổi ra từ khe đá cổ phía Tây Nam — hãy tiến lại nhấn [F]!',
    },
    {
      id: `ancient_map_f${floor}`,
      kind: 'ancient_map',
      tx: 27,
      ty: 45,
      nameVi: 'Bản Đồ Cổ Đại',
      hintVi: 'Bản Đồ Cổ tiết lộ: Kho Báu Ẩn ở Tây Bắc (11,13) & Đông Nam (52,50), Hang Bí Mật ở Tây Nam (10,46)!',
    },
    {
      id: `shortcut_gate_f${floor}`,
      kind: 'shortcut',
      tx: 26,
      ty: 49,
      nameVi: 'Cổng Tắt Cổ Ngữ',
      hintVi: 'Mở khóa 1 lần để dịch chuyển tắt thẳng lên Pháp Trận Bắc!',
      shortcutDest: { x: 32, y: 20 },
    },
    {
      id: `time_sanctuary_f${floor}`,
      kind: 'time_sanctuary',
      tx: 50,
      ty: 16,
      nameVi: isNightSanctuary ? 'Thánh Địa Ánh Trăng' : 'Đền Hoàng Hôn Vàng',
      hintVi: isNightSanctuary
        ? 'Chỉ mở cửa vào BAN ĐÊM (19:00 – 05:00)!'
        : 'Chỉ mở cửa lúc BÌNH MINH (05:00 – 07:00) hoặc HOÀNG HÔN (17:00 – 19:00)!',
      activePhases: isNightSanctuary ? ['night'] : ['dawn', 'sunset'],
    },
  ];
}
