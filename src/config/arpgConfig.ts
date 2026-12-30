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
  readonly branch: 'berserker' | 'bladedancer' | 'juggernaut';
  readonly maxRank: number;
  readonly color: string;
  readonly nameVi: string;
  readonly nameEn: string;
  readonly descVi: string;
  readonly descEn: string;
}

export const TALENT_NODES: readonly TalentNodeConfig[] = [
  // Berserker Branch
  {
    id: 'brutal_might',
    branch: 'berserker',
    maxRank: 5,
    color: '#f97316',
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
    nameVi: 'Khát Máu Chiến Trường',
    nameEn: 'Bloodthirst',
    descVi: '+2.5% Hút Máu trên mọi đòn đánh mỗi bậc.',
    descEn: '+2.5% Lifesteal on all hits per rank.',
  },
  // Blade Dancer Branch
  {
    id: 'swift_strikes',
    branch: 'bladedancer',
    maxRank: 5,
    color: '#38bdf8',
    nameVi: 'Vũ Điệu Kiếm Ảnh',
    nameEn: 'Swift Strikes',
    descVi: '+6% Tốc Độ Đánh mỗi bậc.',
    descEn: '+6% Attack Speed per rank.',
  },
  {
    id: 'wind_runner',
    branch: 'bladedancer',
    maxRank: 5,
    color: '#2dd4bf',
    nameVi: 'Bộ Pháp Lướt Gió',
    nameEn: 'Wind Runner',
    descVi: '+5% Tốc Độ Chạy & +4% Giảm Hồi Chiêu mỗi bậc.',
    descEn: '+5% Move Speed & +4% CDR per rank.',
  },
  {
    id: 'storm_conduit',
    branch: 'bladedancer',
    maxRank: 3,
    color: '#a78bfa',
    nameVi: 'Lôi Thần Cộng Hưởng',
    nameEn: 'Storm Conduit',
    descVi: '+10% tỉ lệ phóng Sét Chuỗi khi đánh trúng (cộng dồn với đồ Huyền Thoại).',
    descEn: '+10% chance to arc Chain Lightning on hit (stacks with Legendary).',
  },
  // Juggernaut Branch
  {
    id: 'titan_vitality',
    branch: 'juggernaut',
    maxRank: 5,
    color: '#22c55e',
    nameVi: 'Thể Phách Khổng Lồ',
    nameEn: 'Titan Vitality',
    descVi: '+24 Max HP & +14 Max Guard mỗi bậc.',
    descEn: '+24 Max HP & +14 Max Guard per rank.',
  },
  {
    id: 'iron_counter',
    branch: 'juggernaut',
    maxRank: 3,
    color: '#eab308',
    nameVi: 'Bậc Thầy Phản Đòn',
    nameEn: 'Master Counter',
    descVi: '+35ms cửa sổ Phản Đòn & +15% Phản Sát Thương (Thorns) mỗi bậc.',
    descEn: '+35ms Parry window & +15% Thorns damage per rank.',
  },
  {
    id: 'fortune_hunter',
    branch: 'juggernaut',
    maxRank: 3,
    color: '#fb923c',
    nameVi: 'Thợ Săn Kho Báu',
    nameEn: 'Fortune Hunter',
    descVi: '+8% tỉ lệ rơi đồ Hiếm/Sử Thi/Huyền Thoại & +15% Kinh Nghiệm mỗi bậc.',
    descEn: '+8% Magic Find (Rare/Epic/Legendary) & +15% XP gain per rank.',
  },
];

export const ORB_COSTS = {
  chaosReforge: { crystal_shard: 4, monster_fang: 8 },
  exaltedPromote: { iron_ore: 18, crystal_shard: 10, boss_core: 3 },
  vaalCorrupt: { crystal_shard: 6, boss_core: 2 },
} as const;

export function xpRequiredForLevel(level: number): number {
  return Math.round(90 + (level - 1) * 65 + Math.pow(level - 1, 1.55) * 28);
}

export type ShrineKind = 'frenzy' | 'conduit' | 'aegis';

export const SHRINE_CONFIG: Record<
  ShrineKind,
  { color: string; tint: number; durationMs: number; nameVi: string; nameEn: string; descVi: string; descEn: string }
> = {
  frenzy: {
    color: '#f97316',
    tint: 0xf97316,
    durationMs: 25000,
    nameVi: 'ĐÀI CUỒNG NỘ',
    nameEn: 'FRENZY SHRINE',
    descVi: '+40% Tốc Đánh • +25% Tốc Chạy • +25% Chí Mạng',
    descEn: '+40% Atk Speed • +25% Move Speed • +25% Crit',
  },
  conduit: {
    color: '#38bdf8',
    tint: 0x38bdf8,
    durationMs: 22000,
    nameVi: 'ĐÀI THẦN SẤM',
    nameEn: 'CONDUIT SHRINE',
    descVi: 'Tự động giáng sét liên tục vào quái xung quanh!',
    descEn: 'Continuously blasts nearby enemies with lightning!',
  },
  aegis: {
    color: '#facc15',
    tint: 0xfacc15,
    durationMs: 25000,
    nameVi: 'ĐÀI BẤT TỬ',
    nameEn: 'AEGIS SHRINE',
    descVi: 'Hồi đầy Máu • Giảm 45% sát thương • Phản đòn cực mạnh',
    descEn: 'Full Heal • -45% Damage Taken • Heavy Thorns',
  },
};
