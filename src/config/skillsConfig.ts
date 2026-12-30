export type SkillSlotKey = 'q' | 'e' | 'r';

export type ActiveSkillId =
  | 'gale_dash'
  | 'thunder_blink'
  | 'whirlwind_tempest'
  | 'quad_nova'
  | 'meteor_cataclysm'
  | 'glacial_lotus'
  | 'crimson_tempest'
  | 'judgement_of_heaven'
  | 'abyssal_void_slash';

export interface ActiveSkillConfig {
  readonly id: ActiveSkillId;
  readonly slot: SkillSlotKey;
  readonly starter: boolean;
  readonly icon: string;
  readonly color: string;
  readonly tint: number;
  readonly cooldownMs: number;
  readonly shortVi: string;
  readonly shortEn: string;
  readonly nameVi: string;
  readonly nameEn: string;
  readonly descVi: string;
  readonly descEn: string;
  readonly scrollNameVi: string;
  readonly scrollNameEn: string;
}

export const MAX_SKILL_RANK = 5;

export const ALL_ACTIVE_SKILLS: readonly ActiveSkillConfig[] = [
  // SLOT Q
  {
    id: 'gale_dash',
    slot: 'q',
    starter: true,
    icon: '💨',
    color: '#4cc9f0',
    tint: 0x4cc9f0,
    cooldownMs: 4000,
    shortVi: 'Q:LƯỚT',
    shortEn: 'Q:GALE',
    nameVi: 'Lướt Gió Xuyên Phá',
    nameEn: 'Gale Dash',
    descVi: 'Lao vút xuyên qua địch (260% CÔNG), phá vỡ khiên quái & tạo chấn động lúc đáp.',
    descEn: 'Pierce rapidly through enemies (260% ATK), breaking shields & slamming on impact.',
    scrollNameVi: 'Cuộn Sách: Lướt Gió',
    scrollNameEn: 'Scroll: Gale Dash',
  },
  {
    id: 'thunder_blink',
    slot: 'q',
    starter: false,
    icon: '⚡',
    color: '#38bdf8',
    tint: 0x38bdf8,
    cooldownMs: 4200,
    shortVi: 'Q:THUẤN LÔI',
    shortEn: 'Q:BLINK',
    nameVi: 'Lôi Điện Thuấn Di',
    nameEn: 'Thunder Blink',
    descVi: 'Dịch chuyển tức thì về hướng chuột (145px), giáng 2 cột Sét Trời (280% CÔNG) & lan Sét Chuỗi 3 mục tiêu!',
    descEn: 'Instantly blink toward cursor, calling 2 Sky Lightning pillars (280% ATK) & arcing Chain Lightning!',
    scrollNameVi: 'Cuộn Sách: Lôi Điện Thuấn Di',
    scrollNameEn: 'Scroll: Thunder Blink',
  },
  {
    id: 'whirlwind_tempest',
    slot: 'q',
    starter: false,
    icon: '🌪️',
    color: '#34d399',
    tint: 0x34d399,
    cooldownMs: 5000,
    shortVi: 'Q:LỐC KIẾM',
    shortEn: 'Q:CYCLONE',
    nameVi: 'Bão Tố Toàn Phong',
    nameEn: 'Cyclone Tempest',
    descVi: 'Hóa thành Lốc Xoáy lao tới xoay 360° chém 5 đợt liên tiếp (5×95% CÔNG), phá khiên & cuốn địch!',
    descEn: 'Become a roaming Cyclone spinning 360° for 5 rapid slashes (5×95% ATK), shredding & breaking shields!',
    scrollNameVi: 'Cuộn Sách: Bão Tố Toàn Phong',
    scrollNameEn: 'Scroll: Cyclone Tempest',
  },
  // SLOT E
  {
    id: 'quad_nova',
    slot: 'e',
    starter: true,
    icon: '💠',
    color: '#2ec4b6',
    tint: 0x2ec4b6,
    cooldownMs: 6000,
    shortVi: 'E:TỨ CHÉM',
    shortEn: 'E:NOVA',
    nameVi: 'Tứ Phương Trảm',
    nameEn: 'Quad Nova',
    descVi: 'Vẽ ấn vuông 4 đường kiếm sáng cực nhanh (4×95% CÔNG) kết thúc bằng vụ nổ Sao Sáng phá khiên.',
    descEn: 'Carve 4 blazing geometric sword cuts (4×95% ATK) culminating in a shield-breaking nova.',
    scrollNameVi: 'Cuộn Sách: Tứ Phương Trảm',
    scrollNameEn: 'Scroll: Quad Nova',
  },
  {
    id: 'meteor_cataclysm',
    slot: 'e',
    starter: false,
    icon: '☄️',
    color: '#f97316',
    tint: 0xf97316,
    cooldownMs: 6500,
    shortVi: 'E:THIÊN THẠCH',
    shortEn: 'E:METEOR',
    nameVi: 'Thiên Thạch Hỏa Ngục',
    nameEn: 'Inferno Cataclysm',
    descVi: 'Triệu hồi cột dung nham & vụ nổ Hỏa Ngục khổng lồ ngay tại vị trí con trỏ (360% CÔNG), nứt đất & phá toàn bộ khiên!',
    descEn: 'Summon a massive molten pillar & volcanic blast at cursor (360% ATK), cracking ground & shattering shields!',
    scrollNameVi: 'Cuộn Sách: Thiên Thạch Hỏa Ngục',
    scrollNameEn: 'Scroll: Inferno Cataclysm',
  },
  {
    id: 'glacial_lotus',
    slot: 'e',
    starter: false,
    icon: '❄️',
    color: '#67e8f9',
    tint: 0x67e8f9,
    cooldownMs: 6000,
    shortVi: 'E:LIÊN BĂNG',
    shortEn: 'E:LOTUS',
    nameVi: 'Liên Hoa Băng Giá',
    nameEn: 'Glacial Lotus',
    descVi: 'Nở rộ Liên Hoa Băng khổng lồ quanh người (290% CÔNG), đóng băng làm choáng toàn bộ địch 1.8s & hồi đầy Guard!',
    descEn: 'Bloom a giant Frost Lotus around Kael (290% ATK), freezing/staggering all foes for 1.8s & refilling Guard!',
    scrollNameVi: 'Cuộn Sách: Liên Hoa Băng Giá',
    scrollNameEn: 'Scroll: Glacial Lotus',
  },
  // SLOT R
  {
    id: 'crimson_tempest',
    slot: 'r',
    starter: true,
    icon: '🔥',
    color: '#ff4d6d',
    tint: 0xff4d6d,
    cooldownMs: 12000,
    shortVi: 'R:XUYÊN/BÃO',
    shortEn: 'R:ULT',
    nameVi: 'Xuyên Phá Đỏ / Liên Trảm',
    nameEn: 'Crimson Pierce / Tempest Flurry',
    descVi: 'Tuyệt kỹ kinh điển: Đơn kiếm bắn tia Xuyên Phá Đỏ (450% CÔNG) • Song Kiếm tung 8 nhát Liên Trảm + Chữ X hủy diệt!',
    descEn: 'Signature ultimate: Single-hand Crimson Beam (450% ATK) • Dual-wield 8-hit Tempest Flurry + X-Finisher!',
    scrollNameVi: 'Cuộn Sách: Tuyệt Kỹ Kinh Điển',
    scrollNameEn: 'Scroll: Signature Ultimate',
  },
  {
    id: 'judgement_of_heaven',
    slot: 'r',
    starter: false,
    icon: '⚔️',
    color: '#facc15',
    tint: 0xfacc15,
    cooldownMs: 13000,
    shortVi: 'R:PHÁN QUYẾT',
    shortEn: 'R:JUDGEMENT',
    nameVi: 'Thánh Kiếm Phán Quyết',
    nameEn: 'Judgement of Heaven',
    descVi: 'Giáng 5 cột Thánh Quang & Sét Trời liên hoàn (5×115% CÔNG) nghiền nát chiến trường + hồi ngay 22% Máu tối đa!',
    descEn: 'Call down 5 cascading Holy Pillars & Sky Lightning bolts (5×115% ATK) across enemies + heal 22% Max HP!',
    scrollNameVi: 'Cuộn Sách: Thánh Kiếm Phán Quyết',
    scrollNameEn: 'Scroll: Judgement of Heaven',
  },
  {
    id: 'abyssal_void_slash',
    slot: 'r',
    starter: false,
    icon: '🌀',
    color: '#c084fc',
    tint: 0xc084fc,
    cooldownMs: 13000,
    shortVi: 'R:HƯ KHÔNG',
    shortEn: 'R:ABYSS',
    nameVi: 'Hư Không Đoạn Diệt',
    nameEn: 'Abyssal Dimension Cut',
    descVi: 'Chém nát không gian 6 đợt toàn màn hình (6×105% CÔNG — 100% CHÍ MẠNG!), hút 12% Máu & kết liễu bằng vụ nổ Hư Không!',
    descEn: 'Unleash 6 screen-wide dimensional claw slashes (6×105% ATK — GUARANTEED CRITS!), leeching 12% HP!',
    scrollNameVi: 'Cuộn Sách: Hư Không Đoạn Diệt',
    scrollNameEn: 'Scroll: Abyssal Cut',
  },
];

export const SKILLS_BY_ID: Record<ActiveSkillId, ActiveSkillConfig> = Object.fromEntries(
  ALL_ACTIVE_SKILLS.map((s) => [s.id, s]),
) as Record<ActiveSkillId, ActiveSkillConfig>;

export const BOSS_DROP_SKILL_IDS: readonly ActiveSkillId[] = ALL_ACTIVE_SKILLS
  .filter((s) => !s.starter)
  .map((s) => s.id);

export const DEFAULT_EQUIPPED_SKILLS: Record<SkillSlotKey, ActiveSkillId> = {
  q: 'gale_dash',
  e: 'quad_nova',
  r: 'crimson_tempest',
};

export function getSkillRankDamageMult(rank: number): number {
  return 1 + Math.max(0, rank - 1) * 0.16;
}

export function getSkillRankCdMult(rank: number): number {
  return Math.max(0.7, 1 - Math.max(0, rank - 1) * 0.06);
}
