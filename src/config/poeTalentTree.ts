import type { TalentRanks } from '../items/ItemTypes';
import type { HeroClassId } from './heroClasses';

export type PoeBranchIndex = 0 | 1 | 2 | 3;

export interface PoeStatDelta {
  readonly atk?: number;
  readonly atkPct?: number;
  readonly maxHp?: number;
  readonly maxGuard?: number;
  readonly manaRegenPct?: number;
  readonly critChance?: number;
  readonly critDamageMult?: number;
  readonly attackSpeedPct?: number;
  readonly moveSpeedPct?: number;
  readonly cdr?: number;
  readonly lifesteal?: number;
  readonly parryBonusMs?: number;
  readonly thorns?: number;
  readonly counterBonusPct?: number;
  readonly armorPenPct?: number;
  readonly damageReducePct?: number;
  readonly goldFindPct?: number;
  readonly magicFindPct?: number;
  readonly dropRatePct?: number;
  readonly xpBonusPct?: number;
}

export interface PoeTreeNode {
  readonly id: string;
  readonly branch: PoeBranchIndex;
  readonly x: number;
  readonly y: number;
  readonly maxRank: number;
  readonly isKeystone: boolean;
  readonly isOrigin?: boolean;
  readonly color: string;
  readonly iconUrl: string;
  readonly nameVi: string;
  readonly descVi: string;
  readonly requires: readonly string[];
  readonly perRank: PoeStatDelta;
}

interface ClassTreeTheme {
  readonly originName: string;
  readonly branchNames: readonly [string, string, string, string];
  readonly branchColors: readonly [string, string, string, string];
  readonly primaryStat: keyof PoeStatDelta;
  readonly secondaryStat: keyof PoeStatDelta;
  readonly iconPool: readonly string[];
  readonly angleOffsetDeg: number;
  readonly keystones: readonly [
    string, string, string, string, string, string, string, string,
  ];
}

export const POE_TREE_WIDTH = 2200;
export const POE_TREE_HEIGHT = 1500;
export const POE_ORIGIN_X = 1100;
export const POE_ORIGIN_Y = 750;

const ICON_OFF = [
  'assets/icons/talents/brutal_might.png',
  'assets/icons/talents/lethal_edge.png',
  'assets/icons/talents/elemental_mastery.png',
  'assets/icons/talents/blood_thirst.png',
] as const;
const ICON_SPD = [
  'assets/icons/talents/swift_strikes.png',
  'assets/icons/talents/wind_runner.png',
  'assets/icons/talents/storm_conduit.png',
  'assets/icons/talents/phantom_reflex.png',
] as const;
const ICON_DEF = [
  'assets/icons/talents/titan_vitality.png',
  'assets/icons/talents/iron_counter.png',
  'assets/icons/talents/aegis_ward.png',
  'assets/icons/talents/immortal_bastion.png',
] as const;
const ICON_LUCK = [
  'assets/icons/talents/fortune_hunter.png',
  'assets/icons/talents/origin_core.png',
  'assets/icons/talents/tempest_avatar.png',
  'assets/icons/talents/warlord_wrath.png',
] as const;

const CLASS_TREE_THEMES: Readonly<Record<HeroClassId, ClassTreeTheme>> = {
  longsword: {
    originName: 'Trái Tim Kiếm Sĩ',
    branchNames: ['KIẾM KHÍ HOÀNG GIA', 'LIÊN TRẢM THẦN TỐC', 'THỦ THẾ KIẾM ĐẠO', 'VẬN MỆNH HIỆP SĨ'],
    branchColors: ['#f97316', '#38bdf8', '#4ade80', '#facc15'],
    primaryStat: 'atkPct', secondaryStat: 'parryBonusMs', iconPool: ICON_OFF, angleOffsetDeg: 0,
    keystones: ['Kiếm Đế Hộ Tâm', 'Trảm Phá Hư Không', 'Nhất Thiểm Cực Tốc', 'Linh Kiếm Vô Ảnh', 'Thiết Giáp Thánh Kỵ', 'Phản Đòn Tuyệt Đối', 'Kho Báu Vương Quốc', 'Thần Kiếm Phú Quý'],
  },
  greatsword: {
    originName: 'Lõi Cự Kiếm Cổ',
    branchNames: ['TRỌNG TRẢM ĐỊA CHẤN', 'PHÁ GIÁP CHIẾN THẦN', 'THÀNH LŨY SẮT ĐÁ', 'CHIẾN LỢI PHẨM VƯƠNG'],
    branchColors: ['#ef4444', '#f59e0b', '#84cc16', '#eab308'],
    primaryStat: 'atk', secondaryStat: 'armorPenPct', iconPool: ICON_OFF, angleOffsetDeg: 10,
    keystones: ['Cự Kiếm Diệt Thần', 'Nghiền Nát Thiết Giáp', 'Bão Chém Nặng Nề', 'Sức Mạnh Titan', 'Pháo Đài Bất Khuất', 'Lá Chắn Gai Sắt', 'Cướp Bóc Đế Vương', 'Mỏ Vàng Chiến Trường'],
  },
  katana: {
    originName: 'Tâm Pháp Cư Hợp',
    branchNames: ['CƯ HỢP NHẤT TRẢM', 'BÓNG TỐC ĐOẠN MỆNH', 'PHẢN KIẾM TỊNH TÂM', 'PHÚC DUYÊN ĐAO KHÁCH'],
    branchColors: ['#f43f5e', '#a855f7', '#2dd4bf', '#fbbf24'],
    primaryStat: 'critChance', secondaryStat: 'critDamageMult', iconPool: ICON_SPD, angleOffsetDeg: 20,
    keystones: ['Tử Kiếm Nhất Trảm', 'Huyết Ảnh Liên Kích', 'Vô Thanh Thiểm Bộ', 'Thần Phản Tức Thì', 'Tịnh Tâm Kiếm Vực', 'Đỡ Đòn Phản Sát', 'Túi Vàng Lãng Khách', 'Bí Tịch Đạo Môn'],
  },
  battleaxe: {
    originName: 'Huyết Nộ Chiến Rìu',
    branchNames: ['CUỒNG NỘ KHÁT MÁU', 'BỔ NÁT PHÒNG THỦ', 'THÂN THỂ BẤT TỬ', 'SĂN ĐẦU TIỀN THƯỞNG'],
    branchColors: ['#dc2626', '#fb923c', '#22c55e', '#facc15'],
    primaryStat: 'lifesteal', secondaryStat: 'atkPct', iconPool: ICON_OFF, angleOffsetDeg: -10,
    keystones: ['Cuồng Chiến Thần Nộ', 'Huyết Hải Thôn Phệ', 'Rìu Sét Xé Gió', 'Cuồng Tốc Điên Loạn', 'Bất Khuất Không Gục', 'Da Sắt Phản Thương', 'Kho Báu Chiến Tranh', 'Tài Phú Đẫm Máu'],
  },
  spear: {
    originName: 'Long Thương Tông',
    branchNames: ['XUYÊN PHÁ GIỚI HẠN', 'THƯƠNG VŨ CUỒNG PHONG', 'TRẬN PHÁP HỘ THÂN', 'THƯƠNG NHÂN MAY MẮN'],
    branchColors: ['#0ea5e9', '#6366f1', '#10b981', '#eab308'],
    primaryStat: 'armorPenPct', secondaryStat: 'critChance', iconPool: ICON_OFF, angleOffsetDeg: 14,
    keystones: ['Thương Long Phá Không', 'Đâm Xuyên Vạn Giáp', 'Bão Thương Bảy Bước', 'Đạp Gió Du Long', 'Bất Động Trận Pháp', 'Phản Thương Đoạn Kích', 'Lộc Trời Long Mạch', 'Chiến Thương Hoàng Kim'],
  },
  twin_daggers: {
    originName: 'Ấn Ký Sát Thủ',
    branchNames: ['ÁM KÍCH TỬ HUYỆT', 'VŨ ĐIỆU BÓNG ĐÊM', 'THÂN PHÁP MA ẢNH', 'ĐẠO TẶC SIÊU HẠNG'],
    branchColors: ['#e11d48', '#c084fc', '#14b8a6', '#f59e0b'],
    primaryStat: 'attackSpeedPct', secondaryStat: 'goldFindPct', iconPool: ICON_SPD, angleOffsetDeg: -18,
    keystones: ['Đoạt Mệnh Một Đòn', 'Song Chủy Cực Độc', 'Tốc Độ Ánh Sáng', 'Ảnh Thân Vô Hình', 'Né Tránh Tuyệt Đối', 'Khóa Đòn Bóng Tối', 'Bàn Tay Vàng Đạo Tặc', 'Mắt Cú Săn Báu Vật'],
  },
  warhammer: {
    originName: 'Thánh Chùy Bất Hoại',
    branchNames: ['CHẤN ĐỊA PHONG THẦN', 'XUNG LỰC THIẾT CHÙY', 'THIẾT BÍCH BẤT DIỆT', 'PHƯỚC LÀNH THÁNH ĐIỆN'],
    branchColors: ['#d97706', '#38bdf8', '#22c55e', '#fde047'],
    primaryStat: 'maxHp', secondaryStat: 'damageReducePct', iconPool: ICON_DEF, angleOffsetDeg: -6,
    keystones: ['Búa Thần Nứt Đất', 'Chấn Động Hoàng Kim', 'Thần Tốc Phán Quyết', 'Sấm Chớp Chùy Lực', 'Pháo Đài Thánh Giáp', 'Phản Đòn Sơn Hà', 'Ân Điển Đền Thờ', 'Kho Báu Thánh Tích'],
  },
  scythe: {
    originName: 'Tử Thần Hồn Ấn',
    branchNames: ['THU HOẠCH LINH HỒN', 'TỬ KHÍ OÁN LINH', 'BẤT TỬ HẮC ÁM', 'LỘC TỪ CÕI ÂM'],
    branchColors: ['#a855f7', '#f43f5e', '#10b981', '#eab308'],
    primaryStat: 'lifesteal', secondaryStat: 'cdr', iconPool: ICON_OFF, angleOffsetDeg: 25,
    keystones: ['Lưỡi Hái Đọa Thần', 'Hấp Huyết Hồn Linh', 'Tử Phong Đoạt Mệnh', 'Cổng Hư Không Mở', 'Bất Tử Cõi Chết', 'Gai Hắc Ám Phản Kích', 'Báu Vật U Minh', 'Thần Tài Cõi Âm'],
  },
  rapier: {
    originName: 'Tâm Kiếm Quý Tộc',
    branchNames: ['XUYÊN TÂM ĐỘC BỘ', 'KIẾM VŨ HOA LỆ', 'PHẢN ĐÒN HOÀN MỸ', 'QUÝ TỘC XA HOA'],
    branchColors: ['#ec4899', '#38bdf8', '#4ade80', '#facc15'],
    primaryStat: 'parryBonusMs', secondaryStat: 'critChance', iconPool: ICON_SPD, angleOffsetDeg: -24,
    keystones: ['Mũi Kiếm Xuyên Tim', 'Bách Hoa Liên Trảm', 'Vũ Điệu Gió Bạc', 'Lôi Bộ Chớp Nhoáng', 'Kiếm Thế Tối Thượng', 'Gương Phản Hoàng Gia', 'Gia Sản Quý Tộc', 'Hào Quang Danh Vọng'],
  },
  bow: {
    originName: 'Mắt Ưng Cổ Đại',
    branchNames: ['XẠ TIỄN TỤ LỰC 3 TẦNG', 'PHONG TIỄN LIÊN THANH', 'BỘ PHÁP KIỂM SOÁT', 'THỢ SĂN KHO BÁU'],
    branchColors: ['#22c55e', '#38bdf8', '#14b8a6', '#facc15'],
    primaryStat: 'critChance', secondaryStat: 'attackSpeedPct', iconPool: ICON_SPD, angleOffsetDeg: -12,
    keystones: ['Mũi Tên Xuyên Trời', 'Bão Nổ Tụ Lực', 'Tốc Bắn Cuồng Phong', 'Đôi Chân Thần Gió', 'Sinh Tồn Rừng Già', 'Bẫy Gai Phản Kích', 'Mắt Vàng Săn Thưởng', 'Vận May Thợ Săn'],
  },
  staff: {
    originName: 'Hạt Nhân Pháp Thuật',
    branchNames: ['MA PHÁP HỦY DIỆT', 'BÃO TỐ HƯ KHÔNG', 'KHIÊN MANA VĨNH CỬU', 'VẬN MỆNH GIẢ KIM'],
    branchColors: ['#8b5cf6', '#38bdf8', '#06b6d4', '#facc15'],
    primaryStat: 'cdr', secondaryStat: 'manaRegenPct', iconPool: ICON_LUCK, angleOffsetDeg: 18,
    keystones: ['Đại Pháp Sư Tai Ương', 'Hủy Diệt Nguyên Tố', 'Dòng Chảy Vô Tận', 'Lõi Mana Tối Thượng', 'Khiên Tinh Tú Bất Hoại', 'Phản Phép Cổ Ngữ', 'Đá Hiền Triết Rơi Đồ', 'Giả Kim Hoàng Kim'],
  },
  gauntlets: {
    originName: 'Bất Hoại Quyền Tâm',
    branchNames: ['BẠO QUYỀN PHÁ SƠN', 'LIÊN HOÀN QUYỀN CƯỚC', 'CƯƠNG THỂ VÔ SONG', 'VÕ SƯ TỤ TÀI'],
    branchColors: ['#f97316', '#f43f5e', '#84cc16', '#facc15'],
    primaryStat: 'attackSpeedPct', secondaryStat: 'maxHp', iconPool: ICON_DEF, angleOffsetDeg: -8,
    keystones: ['Thần Quyền Diệt Thế', 'Đấm Vỡ Thái Sơn', 'Liên Hoàn Vô Ảnh', 'Tốc Quyền Điện Quang', 'Kim Cương Bất Hoại', 'Chấn Phản Cương Khí', 'Võ Đài Bạc Vàng', 'Khí Vận Đệ Nhất'],
  },
};

function statLabel(k: keyof PoeStatDelta, v: number): string {
  switch (k) {
    case 'atk': return `+${v} CÔNG`;
    case 'atkPct': return `+${Math.round(v * 100)}% CÔNG`;
    case 'maxHp': return `+${v} Max HP`;
    case 'maxGuard': return `+${v} Max Mana`;
    case 'manaRegenPct': return `+${Math.round(v * 100)}% Hồi Mana`;
    case 'critChance': return `+${(v * 100).toFixed(1)}% Chí Mạng`;
    case 'critDamageMult': return `+${Math.round(v * 100)}% ST CM`;
    case 'attackSpeedPct': return `+${Math.round(v * 100)}% Tốc Đánh`;
    case 'moveSpeedPct': return `+${Math.round(v * 100)}% Tốc Chạy`;
    case 'cdr': return `+${(v * 100).toFixed(1)}% Giảm Hồi`;
    case 'lifesteal': return `+${(v * 100).toFixed(1)}% Hút Máu`;
    case 'parryBonusMs': return `+${v}ms Deflect`;
    case 'thorns': return `+${Math.round(v * 100)}% Phản ST`;
    case 'counterBonusPct': return `+${Math.round(v * 100)}% Khắc Hệ`;
    case 'armorPenPct': return `+${Math.round(v * 100)}% Xuyên Giáp`;
    case 'damageReducePct': return `+${Math.round(v * 100)}% Giảm ST`;
    case 'goldFindPct': return `+${Math.round(v * 100)}% Rơi Vàng`;
    case 'magicFindPct': return `+${Math.round(v * 100)}% May Mắn`;
    case 'dropRatePct': return `+${Math.round(v * 100)}% Rơi Đồ`;
    case 'xpBonusPct': return `+${Math.round(v * 100)}% EXP`;
  }
}

function formatDelta(d: PoeStatDelta): string {
  return (Object.entries(d) as Array<[keyof PoeStatDelta, number | undefined]>)
    .filter(([, v]) => Boolean(v))
    .map(([k, v]) => statLabel(k, v!))
    .join(' • ');
}

function addStat(target: Record<string, number>, key: keyof PoeStatDelta, val: number): void {
  target[key] = (target[key] ?? 0) + val;
}

const MINOR_TEMPLATES: ReadonlyArray<readonly [keyof PoeStatDelta, number, string]> = [
  ['atk', 4, 'Sức Mạnh'],
  ['atkPct', 0.03, 'Uy Lực'],
  ['critChance', 0.02, 'Sắc Bén'],
  ['critDamageMult', 0.05, 'Tàn Bạo'],
  ['armorPenPct', 0.04, 'Xuyên Giáp'],
  ['counterBonusPct', 0.04, 'Khắc Hệ'],
];
const SPEED_TEMPLATES: ReadonlyArray<readonly [keyof PoeStatDelta, number, string]> = [
  ['attackSpeedPct', 0.03, 'Nhanh Nhẹn'],
  ['moveSpeedPct', 0.025, 'Phong Hành'],
  ['cdr', 0.02, 'Hội Tụ'],
  ['maxGuard', 10, 'Bể Mana'],
  ['manaRegenPct', 0.08, 'Dòng Mana'],
  ['lifesteal', 0.008, 'Hấp Huyết'],
];
const DEF_TEMPLATES: ReadonlyArray<readonly [keyof PoeStatDelta, number, string]> = [
  ['maxHp', 18, 'Sinh Lực'],
  ['damageReducePct', 0.025, 'Giáp Kiên'],
  ['parryBonusMs', 12, 'Phản Xạ'],
  ['thorns', 0.06, 'Gai Sắt'],
  ['maxGuard', 12, 'Nội Lực'],
  ['lifesteal', 0.006, 'Hồi Sinh'],
];
const FORTUNE_TEMPLATES: ReadonlyArray<readonly [keyof PoeStatDelta, number, string]> = [
  ['goldFindPct', 0.08, 'Tài Lộc'],
  ['magicFindPct', 0.05, 'May Mắn'],
  ['dropRatePct', 0.06, 'Rơi Đồ'],
  ['xpBonusPct', 0.08, 'Minh Mẫn'],
  ['goldFindPct', 0.1, 'Kim Tiền'],
  ['magicFindPct', 0.06, 'Hào Quang'],
];

const BRANCH_TEMPLATES = [MINOR_TEMPLATES, SPEED_TEMPLATES, DEF_TEMPLATES, FORTUNE_TEMPLATES] as const;
const BRANCH_ICONS = [ICON_OFF, ICON_SPD, ICON_DEF, ICON_LUCK] as const;
const BASE_ANGLES_DEG = [225, 315, 135, 45] as const;

const treeCache = new Map<HeroClassId, readonly PoeTreeNode[]>();
const nodeMapCache = new Map<HeroClassId, ReadonlyMap<string, PoeTreeNode>>();

/**
 * Generates an expansive 85-node PoE 2-style radial Constellation Tree unique to each HeroClass.
 * Every regular node supports 3 upgrades; all 8 Keystones support 1 upgrade.
 * Coordinates live in a 2200x1500 pan/zoom canvas with zero overlapping nodes.
 */
export function buildClassTalentTree(classId: HeroClassId): readonly PoeTreeNode[] {
  const cached = treeCache.get(classId);
  if (cached) return cached;

  const theme = CLASS_TREE_THEMES[classId];
  const nodes: PoeTreeNode[] = [];

  // Central Class Origin Node (maxRank: 3)
  const originDelta: Record<string, number> = { maxHp: 15, atk: 3 };
  addStat(originDelta, theme.primaryStat, theme.primaryStat === 'maxHp' ? 20 : theme.primaryStat === 'parryBonusMs' ? 12 : theme.primaryStat === 'atk' ? 4 : 0.02);
  nodes.push({
    id: 'origin_core',
    branch: 0,
    x: POE_ORIGIN_X,
    y: POE_ORIGIN_Y,
    maxRank: 3,
    isKeystone: false,
    isOrigin: true,
    color: theme.branchColors[0],
    iconUrl: 'assets/icons/talents/origin_core.png',
    nameVi: theme.originName,
    descVi: `Gốc Thiên Phú ${theme.originName}: ${formatDelta(originDelta)} mỗi bậc.`,
    requires: [],
    perRank: originDelta,
  });

  // 4 Distinct Cardinal Branches × 21 nodes each (19 regular maxRank 3 + 2 Keystones maxRank 1) = 84 nodes
  for (let b = 0; b < 4; b += 1) {
    const branch = b as PoeBranchIndex;
    const baseDeg = BASE_ANGLES_DEG[b] + theme.angleOffsetDeg;
    const color = theme.branchColors[b];
    const templates = BRANCH_TEMPLATES[b];
    const icons = BRANCH_ICONS[b];

    const ringNodes: Array<{ id: string; x: number; y: number }> = [];
    // Polar placement: 6 rings (radius 145..625) with wide angular spread -> ZERO overlaps!
    const layoutSpecs: ReadonlyArray<{ r: number; aOff: number; req: readonly number[]; ks?: 0 | 1 }> = [
      // Trunk (0..2)
      { r: 150, aOff: 0, req: [-1] },
      { r: 235, aOff: -11, req: [0] },
      { r: 235, aOff: 11, req: [0] },
      // Inner Fork (3..6)
      { r: 325, aOff: -20, req: [1] },
      { r: 325, aOff: -6, req: [1] },
      { r: 325, aOff: 6, req: [2] },
      { r: 325, aOff: 20, req: [2] },
      // Mid Web (7..11)
      { r: 420, aOff: -24, req: [3] },
      { r: 420, aOff: -12, req: [3, 4] },
      { r: 420, aOff: 0, req: [4, 5] },
      { r: 420, aOff: 12, req: [5, 6] },
      { r: 420, aOff: 24, req: [6] },
      // Outer Ring (12..16)
      { r: 515, aOff: -22, req: [7] },
      { r: 515, aOff: -11, req: [8] },
      { r: 515, aOff: 0, req: [9] },
      { r: 515, aOff: 11, req: [10] },
      { r: 515, aOff: 22, req: [11] },
      // Keystone Approaches (17..18)
      { r: 590, aOff: -16, req: [12, 13] },
      { r: 590, aOff: 16, req: [15, 16] },
      // Twin Keystones (19..20)
      { r: 665, aOff: -16, req: [17], ks: 0 },
      { r: 665, aOff: 16, req: [18], ks: 1 },
    ];

    for (let i = 0; i < layoutSpecs.length; i += 1) {
      const spec = layoutSpecs[i];
      const rad = ((baseDeg + spec.aOff) * Math.PI) / 180;
      const x = Math.round(POE_ORIGIN_X + Math.cos(rad) * spec.r * 1.24);
      const y = Math.round(POE_ORIGIN_Y + Math.sin(rad) * spec.r * 0.94);
      const id = `poe_b${b}_n${i}`;
      const isKs = spec.ks !== undefined;
      const reqIds = spec.req.map((ri) => (ri < 0 ? 'origin_core' : `poe_b${b}_n${ri}`));
      ringNodes.push({ id, x, y });

      const delta: Record<string, number> = {};
      if (isKs) {
        const t1 = templates[(i + b) % templates.length];
        const t2 = templates[(i + b + 2) % templates.length];
        addStat(delta, t1[0], t1[1] * 3.5);
        addStat(delta, t2[0], t2[1] * 3);
        addStat(delta, theme.secondaryStat, theme.secondaryStat === 'maxHp' ? 45 : theme.secondaryStat === 'parryBonusMs' ? 28 : 0.06);
      } else {
        const tpl = templates[(i + b) % templates.length];
        addStat(delta, tpl[0], tpl[1]);
        if (i % 4 === 2) {
          addStat(delta, theme.primaryStat, theme.primaryStat === 'maxHp' ? 12 : theme.primaryStat === 'parryBonusMs' ? 8 : theme.primaryStat === 'atk' ? 3 : 0.015);
        }
      }

      const ksName = isKs ? theme.keystones[b * 2 + spec.ks!] : '';
      const regName = `${templates[(i + b) % templates.length][2]} • ${theme.branchNames[b].split(' ')[0]} ${i + 1}`;

      nodes.push({
        id,
        branch,
        x,
        y,
        maxRank: isKs ? 1 : 3,
        isKeystone: isKs,
        color: isKs ? '#facc15' : color,
        iconUrl: icons[(i + b) % icons.length],
        nameVi: isKs ? `[ĐỈNH] ${ksName}` : regName,
        descVi: `${isKs ? 'ĐỈNH NHÁNH ĐẶC BIỆT: ' : ''}${formatDelta(delta)}${isKs ? '' : ' mỗi bậc.'}`,
        requires: reqIds,
        perRank: delta,
      });
    }
  }

  treeCache.set(classId, nodes);
  nodeMapCache.set(classId, new Map(nodes.map((n) => [n.id, n])));
  return nodes;
}

export function getPoeTreeBranchMeta(classId: HeroClassId): ReadonlyArray<{ name: string; color: string; x: number; y: number }> {
  const theme = CLASS_TREE_THEMES[classId];
  return [0, 1, 2, 3].map((b) => {
    const rad = (((BASE_ANGLES_DEG[b] + theme.angleOffsetDeg) * Math.PI) / 180);
    return {
      name: theme.branchNames[b],
      color: theme.branchColors[b],
      x: Math.round(POE_ORIGIN_X + Math.cos(rad) * 390 * 1.24),
      y: Math.round(POE_ORIGIN_Y + Math.sin(rad) * 390 * 0.94 - 165),
    };
  });
}

export function getPoeNode(classId: HeroClassId, id: string): PoeTreeNode | undefined {
  if (!nodeMapCache.has(classId)) buildClassTalentTree(classId);
  return nodeMapCache.get(classId)?.get(id);
}

export function computePoeTreeTotals(classId: HeroClassId, talents: TalentRanks): Required<PoeStatDelta> {
  const totals: Record<string, number> = {
    atk: 0, atkPct: 0, maxHp: 0, maxGuard: 0, manaRegenPct: 0,
    critChance: 0, critDamageMult: 0, attackSpeedPct: 0, moveSpeedPct: 0,
    cdr: 0, lifesteal: 0, parryBonusMs: 0, thorns: 0, counterBonusPct: 0,
    armorPenPct: 0, damageReducePct: 0, goldFindPct: 0, magicFindPct: 0,
    dropRatePct: 0, xpBonusPct: 0,
  };
  const nodes = buildClassTalentTree(classId);
  const rankMap = talents as Record<string, number | undefined>;
  for (const n of nodes) {
    const rk = Math.min(n.maxRank, Math.max(0, rankMap[n.id] ?? 0));
    if (rk <= 0) continue;
    for (const [k, v] of Object.entries(n.perRank)) {
      if (v) totals[k] = (totals[k] ?? 0) + v * rk;
    }
  }
  return totals as unknown as Required<PoeStatDelta>;
}

export function formatPoeStatList(t: Required<PoeStatDelta>): string[] {
  const pct = (v: number): string => `+${Math.round(v * 100)}%`;
  return [
    `CÔNG: +${Math.round(t.atk)} (${pct(t.atkPct)})`,
    `HP: +${Math.round(t.maxHp)} • MANA: +${Math.round(t.maxGuard)}`,
    `HỒI MANA: ${pct(t.manaRegenPct)}`,
    `CHÍ MẠNG: ${pct(t.critChance)} • ST CM: ${pct(t.critDamageMult)}`,
    `XUYÊN GIÁP: ${pct(t.armorPenPct)} • KHẮC HỆ: ${pct(t.counterBonusPct)}`,
    `GIẢM ST: ${pct(Math.min(0.5, t.damageReducePct))} • PHẢN ST: ${pct(t.thorns)}`,
    `HÚT MÁU: ${(t.lifesteal * 100).toFixed(1)}% • DEFLECT: +${Math.round(t.parryBonusMs)}ms`,
    `TĐ ĐÁNH: ${pct(t.attackSpeedPct)} • TĐ CHẠY: ${pct(t.moveSpeedPct)}`,
    `GIẢM HỒI: ${pct(t.cdr)} • EXP: ${pct(t.xpBonusPct)}`,
    `RƠI VÀNG: ${pct(t.goldFindPct)}`,
    `MAY MẮN: ${pct(t.magicFindPct)} • RƠI ĐỒ: ${pct(t.dropRatePct)}`,
  ];
}
