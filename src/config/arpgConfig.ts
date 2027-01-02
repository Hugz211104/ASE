import type { LegendaryAspectId, RuneId, TalentId } from '../items/ItemTypes';

export interface AspectConfig {
  readonly id: LegendaryAspectId;
  readonly color: string;
  readonly tint: number;
  readonly nameVi: string;
  readonly nameEn: string;
  readonly descVi: string;
  readonly descEn: string;
}

export const ALL_ASPECT_IDS: readonly LegendaryAspectId[] = [
  'chain_lightning',
  'inferno_nova',
  'frost_shatter',
  'vampiric_frenzy',
  'executioner',
  'tempest_dash',
];

export const LEGENDARY_ASPECTS: Record<LegendaryAspectId, AspectConfig> = {
  chain_lightning: {
    id: 'chain_lightning',
    color: '#38bdf8',
    tint: 0x38bdf8,
    nameVi: 'Thiên Lôi Liên Hoàn',
    nameEn: 'Chain Lightning',
    descVi: '30% khi đánh trúng phóng tia sét nảy sang tối đa 3 quái gần đó (65% CÔNG).',
    descEn: '30% on hit to arc lightning bouncing to 3 nearby foes (65% ATK).',
  },
  inferno_nova: {
    id: 'inferno_nova',
    color: '#f97316',
    tint: 0xf97316,
    nameVi: 'Hỏa Ngục Bùng Nổ',
    nameEn: 'Inferno Detonation',
    descVi: 'Hạ gục quái gây vụ nổ lửa lớn diện rộng (130% CÔNG) thiêu rụi địch xung quanh.',
    descEn: 'Slaying foes detonates them in a fiery blast (130% ATK) scorching nearby enemies.',
  },
  frost_shatter: {
    id: 'frost_shatter',
    color: '#67e8f9',
    tint: 0x67e8f9,
    nameVi: 'Băng Giá Phá Toái',
    nameEn: 'Glacial Shatter',
    descVi: 'Đòn Chí Mạng tạo sóng băng nổ diện rộng (+45% CÔNG) đẩy lùi & làm tê liệt địch.',
    descEn: 'Critical hits trigger a frost nova (+45% ATK) blasting nearby foes.',
  },
  vampiric_frenzy: {
    id: 'vampiric_frenzy',
    color: '#f43f5e',
    tint: 0xf43f5e,
    nameVi: 'Huyết Cuồng Bất Diệt',
    nameEn: 'Crimson Hunger',
    descVi: 'Mỗi đòn thứ 4 giải phóng huyết sóng hồi ngay 7% Máu tối đa + sát thương chuẩn.',
    descEn: 'Every 4th hit unleashes a blood pulse healing 7% Max HP.',
  },
  executioner: {
    id: 'executioner',
    color: '#facc15',
    tint: 0xfacc15,
    nameVi: 'Án Tử Hành Quyết',
    nameEn: 'Executioner Verdict',
    descVi: 'Gây thêm +28% sát thương lên mục tiêu dưới 35% Máu (kể cả Boss!).',
    descEn: 'Deal +28% bonus damage to enemies below 35% HP (works on Bosses!).',
  },
  tempest_dash: {
    id: 'tempest_dash',
    color: '#a78bfa',
    tint: 0xa78bfa,
    nameVi: 'Lướt Bão Sấm Sét',
    nameEn: 'Tempest Blink',
    descVi: 'Lướt (Space) phóng lôi điện xung quanh gây 115% CÔNG & giảm 20% hồi chiêu Lướt.',
    descEn: 'Dashing (Space) strikes nearby enemies with lightning (115% ATK) & -20% Dash CD.',
  },
};

export interface RuneConfig {
  readonly id: RuneId;
  readonly color: string;
  readonly tint: number;
  readonly nameVi: string;
  readonly nameEn: string;
  readonly bonusTextVi: string;
  readonly bonusTextEn: string;
  readonly stats: {
    atk?: number;
    maxHp?: number;
    critChance?: number;
    cdr?: number;
    parryBonusMs?: number;
    lifesteal?: number;
    moveSpeedPct?: number;
    attackSpeedPct?: number;
  };
}

export const ALL_RUNE_IDS: readonly RuneId[] = ['ruby', 'topaz', 'sapphire', 'amethyst', 'emerald'];

export const RUNES_CONFIG: Record<RuneId, RuneConfig> = {
  ruby: {
    id: 'ruby',
    color: '#ef4444',
    tint: 0xef4444,
    nameVi: 'Ngọc Hỏa (Ruby)',
    nameEn: 'Ruby of Fury',
    bonusTextVi: '+7 CÔNG • +4% Chí Mạng',
    bonusTextEn: '+7 ATK • +4% Crit',
    stats: { atk: 7, critChance: 0.04 },
  },
  topaz: {
    id: 'topaz',
    color: '#facc15',
    tint: 0xfacc15,
    nameVi: 'Ngọc Lôi (Topaz)',
    nameEn: 'Topaz of Haste',
    bonusTextVi: '+10% Tốc Đánh • +4% Chí Mạng',
    bonusTextEn: '+10% Atk Speed • +4% Crit',
    stats: { attackSpeedPct: 0.1, critChance: 0.04 },
  },
  sapphire: {
    id: 'sapphire',
    color: '#38bdf8',
    tint: 0x38bdf8,
    nameVi: 'Ngọc Băng (Sapphire)',
    nameEn: 'Sapphire of Flow',
    bonusTextVi: '+9% Giảm Hồi Chiêu • +20 HP',
    bonusTextEn: '+9% CDR • +20 HP',
    stats: { cdr: 0.09, maxHp: 20 },
  },
  amethyst: {
    id: 'amethyst',
    color: '#c084fc',
    tint: 0xc084fc,
    nameVi: 'Ngọc Huyết (Amethyst)',
    nameEn: 'Amethyst of Leech',
    bonusTextVi: '+4% Hút Máu • +30 Max HP',
    bonusTextEn: '+4% Lifesteal • +30 Max HP',
    stats: { lifesteal: 0.04, maxHp: 30 },
  },
  emerald: {
    id: 'emerald',
    color: '#22c55e',
    tint: 0x22c55e,
    nameVi: 'Ngọc Gió (Emerald)',
    nameEn: 'Emerald of Gale',
    bonusTextVi: '+10% Tốc Chạy • +40ms Phản Đòn',
    bonusTextEn: '+10% Move Speed • +40ms Parry',
    stats: { moveSpeedPct: 0.1, parryBonusMs: 40 },
  },
};

export interface TalentNodeConfig {
  readonly id: TalentId;
  readonly branch: 'core' | 'berserker' | 'bladedancer' | 'juggernaut';
  readonly maxRank: number;
  readonly color: string;
  readonly iconUrl: string;
  /** Normalized SVG coordinates on a 900x410 skill tree canvas */
  readonly x: number;
  readonly y: number;
  /** Parent prerequisites: at least 1 rank required in ANY parent (or ALL for keystones) */
  readonly requires: readonly TalentId[];
  readonly requireAll?: boolean;
  readonly isKeystone?: boolean;
  readonly nameVi: string;
  readonly nameEn: string;
  readonly descVi: string;
  readonly descEn: string;
}

export const TALENT_NODES: readonly TalentNodeConfig[] = [
  // ==================== CENTRAL ORIGIN CORE ====================
  {
    id: 'origin_core',
    branch: 'core',
    maxRank: 3,
    color: '#facc15',
    iconUrl: 'assets/icons/talents/origin_core.png',
    x: 450,
    y: 205,
    requires: [],
    nameVi: 'Hạt Nhân Aether',
    nameEn: 'Aether Core',
    descVi: 'Nút Khởi Nguyên: +4 CÔNG, +16 Max HP & +2% Chí Mạng mỗi bậc. Mở khóa cả 3 Nhánh Cây Kỹ Năng!',
    descEn: 'Origin Node: +4 ATK, +16 Max HP & +2% Crit per rank. Unlocks all 3 Skill Tree branches!',
  },

  // ==================== BERSERKER (TOP-LEFT CRIMSON CONSTELLATION) ====================
  {
    id: 'brutal_might',
    branch: 'berserker',
    maxRank: 5,
    color: '#f97316',
    iconUrl: 'assets/icons/talents/brutal_might.png',
    x: 330,
    y: 145,
    requires: ['origin_core'],
    nameVi: 'Sức Mạnh Cuồng Chiến',
    nameEn: 'Brutal Might',
    descVi: '+5% tổng CÔNG mỗi bậc.',
    descEn: '+5% total ATK per rank.',
  },
  {
    id: 'lethal_edge',
    branch: 'berserker',
    maxRank: 5,
    color: '#facc15',
    iconUrl: 'assets/icons/talents/lethal_edge.png',
    x: 210,
    y: 85,
    requires: ['brutal_might'],
    nameVi: 'Lưỡi Kiếm Tử Thần',
    nameEn: 'Lethal Edge',
    descVi: '+3% Tỉ Lệ Chí Mạng & +8% Sát Thương Chí Mạng mỗi bậc.',
    descEn: '+3% Crit Chance & +8% Crit Damage per rank.',
  },
  {
    id: 'blood_thirst',
    branch: 'berserker',
    maxRank: 3,
    color: '#f43f5e',
    iconUrl: 'assets/icons/talents/blood_thirst.png',
    x: 210,
    y: 195,
    requires: ['brutal_might'],
    nameVi: 'Khát Máu Chiến Trường',
    nameEn: 'Bloodthirst',
    descVi: '+2% Hút Máu trên mọi đòn đánh mỗi bậc.',
    descEn: '+2% Lifesteal on all hits per rank.',
  },
  {
    id: 'elemental_mastery',
    branch: 'berserker',
    maxRank: 3,
    color: '#fb923c',
    iconUrl: 'assets/icons/talents/elemental_mastery.png',
    x: 118,
    y: 140,
    requires: ['lethal_edge', 'blood_thirst'],
    nameVi: 'Thông Thạo Khắc Chế',
    nameEn: 'Elemental Mastery',
    descVi: '+10% Sát Thương Khắc Chế Nguyên Tố & Vũ Khí mỗi bậc!',
    descEn: '+10% Super-Effective Elemental & Weapon Counter damage per rank!',
  },
  {
    id: 'warlord_wrath',
    branch: 'berserker',
    maxRank: 1,
    color: '#ef4444',
    iconUrl: 'assets/icons/talents/warlord_wrath.png',
    x: 56,
    y: 66,
    requires: ['lethal_edge', 'elemental_mastery'],
    requireAll: true,
    isKeystone: true,
    nameVi: '[ĐỈNH] Cuồng Nộ Chiến Thần',
    nameEn: '[KEYSTONE] Warlord Wrath',
    descVi: 'ĐỈNH NHÁNH: +14% tổng CÔNG, +25% ST Chí Mạng & +12% ST Khắc Chế!',
    descEn: 'KEYSTONE: +14% total ATK, +25% Crit Damage & +12% Counter Damage!',
  },

  // ==================== BLADE DANCER (TOP-RIGHT AZURE CONSTELLATION) ====================
  {
    id: 'swift_strikes',
    branch: 'bladedancer',
    maxRank: 5,
    color: '#38bdf8',
    iconUrl: 'assets/icons/talents/swift_strikes.png',
    x: 570,
    y: 145,
    requires: ['origin_core'],
    nameVi: 'Vũ Điệu Kiếm Ảnh',
    nameEn: 'Swift Strikes',
    descVi: '+5% Tốc Độ Đánh mỗi bậc.',
    descEn: '+5% Attack Speed per rank.',
  },
  {
    id: 'wind_runner',
    branch: 'bladedancer',
    maxRank: 5,
    color: '#2dd4bf',
    iconUrl: 'assets/icons/talents/wind_runner.png',
    x: 690,
    y: 85,
    requires: ['swift_strikes'],
    nameVi: 'Bộ Pháp Lướt Gió',
    nameEn: 'Wind Runner',
    descVi: '+4% Tốc Độ Chạy & +3% Giảm Hồi Chiêu mỗi bậc.',
    descEn: '+4% Move Speed & +3% CDR per rank.',
  },
  {
    id: 'storm_conduit',
    branch: 'bladedancer',
    maxRank: 3,
    color: '#a78bfa',
    iconUrl: 'assets/icons/talents/storm_conduit.png',
    x: 690,
    y: 195,
    requires: ['swift_strikes'],
    nameVi: 'Lôi Thần Cộng Hưởng',
    nameEn: 'Storm Conduit',
    descVi: '+10% tỉ lệ phóng Sét Chuỗi khi đánh trúng (cộng dồn với đồ Huyền Thoại).',
    descEn: '+10% chance to arc Chain Lightning on hit (stacks with Legendary).',
  },
  {
    id: 'phantom_reflex',
    branch: 'bladedancer',
    maxRank: 3,
    color: '#67e8f9',
    iconUrl: 'assets/icons/talents/phantom_reflex.png',
    x: 782,
    y: 140,
    requires: ['wind_runner', 'storm_conduit'],
    nameVi: 'Phản Xạ Ảo Ảnh',
    nameEn: 'Phantom Reflex',
    descVi: '+5% Giảm Hồi Chiêu & +4% Tỉ Lệ Chí Mạng mỗi bậc.',
    descEn: '+5% CDR & +4% Crit Chance per rank.',
  },
  {
    id: 'tempest_avatar',
    branch: 'bladedancer',
    maxRank: 1,
    color: '#38bdf8',
    iconUrl: 'assets/icons/talents/tempest_avatar.png',
    x: 844,
    y: 66,
    requires: ['wind_runner', 'phantom_reflex'],
    requireAll: true,
    isKeystone: true,
    nameVi: '[ĐỈNH] Hóa Thân Bão Tố',
    nameEn: '[KEYSTONE] Tempest Avatar',
    descVi: 'ĐỈNH NHÁNH: +18% Tốc Đánh, +12% Tốc Chạy & +15% Sét Chuỗi!',
    descEn: 'KEYSTONE: +18% Attack Speed, +12% Move Speed & +15% Chain Lightning!',
  },

  // ==================== JUGGERNAUT (BOTTOM EMERALD CONSTELLATION) ====================
  {
    id: 'titan_vitality',
    branch: 'juggernaut',
    maxRank: 5,
    color: '#22c55e',
    iconUrl: 'assets/icons/talents/titan_vitality.png',
    x: 450,
    y: 292,
    requires: ['origin_core'],
    nameVi: 'Thể Phách Khổng Lồ',
    nameEn: 'Titan Vitality',
    descVi: '+22 Max HP & +12 Max Guard mỗi bậc.',
    descEn: '+22 Max HP & +12 Max Guard per rank.',
  },
  {
    id: 'iron_counter',
    branch: 'juggernaut',
    maxRank: 3,
    color: '#eab308',
    iconUrl: 'assets/icons/talents/iron_counter.png',
    x: 330,
    y: 342,
    requires: ['titan_vitality'],
    nameVi: 'Bậc Thầy Phản Đòn',
    nameEn: 'Master Counter',
    descVi: '+30ms cửa sổ Phản Đòn & +12% Phản Sát Thương (Thorns) mỗi bậc.',
    descEn: '+30ms Parry window & +12% Thorns damage per rank.',
  },
  {
    id: 'fortune_hunter',
    branch: 'juggernaut',
    maxRank: 3,
    color: '#fb923c',
    iconUrl: 'assets/icons/talents/fortune_hunter.png',
    x: 570,
    y: 342,
    requires: ['titan_vitality'],
    nameVi: 'Thợ Săn Kho Báu',
    nameEn: 'Fortune Hunter',
    descVi: '+8% tỉ lệ rơi đồ Hiếm/Sử Thi/Huyền Thoại & +15% Kinh Nghiệm mỗi bậc.',
    descEn: '+8% Magic Find & +15% XP gain per rank.',
  },
  {
    id: 'aegis_ward',
    branch: 'juggernaut',
    maxRank: 3,
    color: '#4ade80',
    iconUrl: 'assets/icons/talents/aegis_ward.png',
    x: 450,
    y: 365,
    requires: ['iron_counter', 'fortune_hunter'],
    nameVi: 'Thánh Giáp Hộ Mệnh',
    nameEn: 'Aegis Ward',
    descVi: '+28 Max HP, +18 Max Guard & +15ms Phản Đòn mỗi bậc.',
    descEn: '+28 Max HP, +18 Max Guard & +15ms Parry window per rank.',
  },
  {
    id: 'immortal_bastion',
    branch: 'juggernaut',
    maxRank: 1,
    color: '#facc15',
    iconUrl: 'assets/icons/talents/immortal_bastion.png',
    x: 685,
    y: 365,
    requires: ['aegis_ward', 'fortune_hunter'],
    requireAll: true,
    isKeystone: true,
    nameVi: '[ĐỈNH] Pháo Đài Bất Diệt',
    nameEn: '[KEYSTONE] Immortal Bastion',
    descVi: 'ĐỈNH NHÁNH: +90 Max HP, +45 Max Guard, +45ms Phản Đòn & +25% Phản ST!',
    descEn: 'KEYSTONE: +90 Max HP, +45 Max Guard, +45ms Parry & +25% Thorns!',
  },
  // ==================== POE 2 EXPANDED OUTER RING (+6 NODES = 22 TOTAL) ====================
  { id: 'savage_cleave', branch: 'berserker', maxRank: 3, color: '#ef4444', iconUrl: 'assets/icons/talents/brutal_might.png', x: 105, y: 215, requires: ['blood_thirst'], nameVi: 'Trảm Sát Tàn Bạo', nameEn: 'Savage Cleave', descVi: '+7 CÔNG & +5% ST Chí Mạng mỗi bậc.', descEn: '+7 ATK & +5% Crit DMG per rank.' },
  { id: 'flame_conduit', branch: 'berserker', maxRank: 3, color: '#f97316', iconUrl: 'assets/icons/talents/elemental_mastery.png', x: 250, y: 62, requires: ['lethal_edge'], nameVi: 'Huyết Mạch Nguyên Tố', nameEn: 'Elemental Vein', descVi: '+6% sát thương khắc hệ & +4% Chí Mạng mỗi bậc.', descEn: '+6% counter DMG & +4% Crit per rank.' },
  { id: 'shadow_step', branch: 'bladedancer', maxRank: 3, color: '#22d3ee', iconUrl: 'assets/icons/talents/wind_runner.png', x: 650, y: 62, requires: ['storm_conduit'], nameVi: 'Ảnh Bộ Huyễn Ảnh', nameEn: 'Shadow Step', descVi: '+5% Tốc Chạy & +6% Tốc Đánh mỗi bậc.', descEn: '+5% Move SPD & +6% ASPD per rank.' },
  { id: 'arcane_echo', branch: 'bladedancer', maxRank: 3, color: '#a855f7', iconUrl: 'assets/icons/talents/phantom_reflex.png', x: 795, y: 215, requires: ['phantom_reflex'], nameVi: 'Dư Âm Cổ Ngữ', nameEn: 'Arcane Echo', descVi: '+4% Giảm Hồi Chiêu & +10 Max Mana mỗi bậc.', descEn: '+4% CDR & +10 Max Mana per rank.' },
  { id: 'iron_will', branch: 'juggernaut', maxRank: 3, color: '#eab308', iconUrl: 'assets/icons/talents/iron_counter.png', x: 215, y: 365, requires: ['iron_counter'], nameVi: 'Ý Chí Sắt Đá', nameEn: 'Iron Will', descVi: '+25 Max HP & +20ms cửa sổ Deflect mỗi bậc.', descEn: '+25 Max HP & +20ms Deflect window per rank.' },
  { id: 'mana_well', branch: 'juggernaut', maxRank: 3, color: '#38bdf8', iconUrl: 'assets/icons/talents/titan_vitality.png', x: 450, y: 270, requires: ['origin_core'], nameVi: 'Suối Nguồn Ma Lực', nameEn: 'Mana Well', descVi: '+18 Max Mana & +3% Giảm Hồi Chiêu mỗi bậc.', descEn: '+18 Max Mana & +3% CDR per rank.' },
];

export const TALENT_BY_ID: Record<TalentId, TalentNodeConfig> = Object.fromEntries(
  TALENT_NODES.map((n) => [n.id, n]),
) as Record<TalentId, TalentNodeConfig>;

export type ShrineKind = 'frenzy' | 'conduit' | 'aegis';

export interface ShrineConfig {
  readonly id: ShrineKind;
  readonly durationMs: number;
  readonly color: string;
  readonly tint: number;
  readonly nameVi: string;
  readonly nameEn: string;
  readonly descVi: string;
  readonly descEn: string;
}

export const SHRINE_CONFIG: Record<ShrineKind, ShrineConfig> = {
  frenzy: {
    id: 'frenzy',
    durationMs: 25000,
    color: '#fb923c',
    tint: 0xf97316,
    nameVi: 'Đền Cuồng Nộ',
    nameEn: 'Frenzy Shrine',
    descVi: '+40% Tốc Đánh, +25% Tốc Chạy, +25% Chí Mạng (25s)',
    descEn: '+40% Attack Speed, +25% Move Speed, +25% Crit (25s)',
  },
  conduit: {
    id: 'conduit',
    durationMs: 22000,
    color: '#38bdf8',
    tint: 0x38bdf8,
    nameVi: 'Đền Thiên Lôi',
    nameEn: 'Conduit Shrine',
    descVi: 'Tự động giáng sét liên tục vào quái xung quanh (22s)',
    descEn: 'Automatically strikes nearby enemies with lightning bolts (22s)',
  },
  aegis: {
    id: 'aegis',
    durationMs: 25000,
    color: '#4ade80',
    tint: 0x22c55e,
    nameVi: 'Đền Thánh Khiên',
    nameEn: 'Aegis Shrine',
    descVi: 'Hồi đầy Máu, giảm 45% sát thương nhận & +80% Phản ST (25s)',
    descEn: 'Full Heal, -45% damage taken & +80% Thorns (25s)',
  },
};

export const ORB_COSTS = {
  chaosReforge: { crystal_shard: 2, monster_fang: 3 },
  exaltedPromote: { crystal_shard: 4, boss_core: 1 },
  vaalCorrupt: { crystal_shard: 3, monster_fang: 5 },
} as const;

export function xpRequiredForLevel(level: number): number {
  return Math.round(90 + (Math.max(1, level) - 1) * 65 + Math.pow(Math.max(0, level - 1), 1.45) * 24);
}
