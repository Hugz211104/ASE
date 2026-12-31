export type SkillSlotKey = 'q' | 'e' | 'r';

export type ActiveSkillId =
  // Slot Q (5 skills)
  | 'gale_dash'
  | 'thunder_blink'
  | 'whirlwind_tempest'
  | 'fireball_volley'
  | 'molten_spear'
  | 'arrow_barrage'
  // Slot E (6 skills)
  | 'quad_nova'
  | 'meteor_cataclysm'
  | 'glacial_lotus'
  | 'earth_spikes'
  | 'healing_sanctuary'
  | 'rain_of_arrows'
  // Slot R (6 skills)
  | 'crimson_tempest'
  | 'judgement_of_heaven'
  | 'abyssal_void_slash'
  | 'solar_laser_beam'
  | 'tidal_cataclysm'
  | 'piercing_gale_shot';

export interface ActiveSkillConfig {
  readonly id: ActiveSkillId;
  readonly slot: SkillSlotKey;
  readonly starter: boolean;
  readonly icon: string;
  readonly iconUrl: string;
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
  // ==================== SLOT Q ====================
  {
    id: 'gale_dash',
    slot: 'q',
    starter: true,
    icon: '💨',
    iconUrl: 'assets/skills/gale_dash.png',
    color: '#4cc9f0',
    tint: 0x4cc9f0,
    cooldownMs: 4000,
    shortVi: 'Q:LƯỚT',
    shortEn: 'Q:GALE',
    nameVi: 'Lướt Gió Xuyên Phá',
    nameEn: 'Gale Dash',
    descVi: 'Lao vút xuyên qua địch (175% CÔNG), phá vỡ khiên quái & tạo chấn động lúc đáp.',
    descEn: 'Pierce rapidly through enemies (175% ATK), breaking shields & slamming on impact.',
    scrollNameVi: 'Cuộn Sách: Lướt Gió',
    scrollNameEn: 'Scroll: Gale Dash',
  },
  {
    id: 'thunder_blink',
    slot: 'q',
    starter: false,
    icon: '⚡',
    iconUrl: 'assets/skills/thunder_blink.png',
    color: '#38bdf8',
    tint: 0x38bdf8,
    cooldownMs: 4200,
    shortVi: 'Q:THUẤN LÔI',
    shortEn: 'Q:BLINK',
    nameVi: 'Lôi Điện Thuấn Di',
    nameEn: 'Thunder Blink',
    descVi: 'Dịch chuyển tức thì về hướng chuột (145px), giáng 2 cột Sét Trời (185% CÔNG) & lan Sét Chuỗi!',
    descEn: 'Instantly blink toward cursor, calling 2 Sky Lightning pillars (185% ATK) & arcing Chain Lightning!',
    scrollNameVi: 'Cuộn Sách: Lôi Điện Thuấn Di',
    scrollNameEn: 'Scroll: Thunder Blink',
  },
  {
    id: 'whirlwind_tempest',
    slot: 'q',
    starter: false,
    icon: '🌪️',
    iconUrl: 'assets/skills/whirlwind_tempest.png',
    color: '#34d399',
    tint: 0x34d399,
    cooldownMs: 5000,
    shortVi: 'Q:LỐC KIẾM',
    shortEn: 'Q:CYCLONE',
    nameVi: 'Bão Tố Toàn Phong',
    nameEn: 'Cyclone Tempest',
    descVi: 'Hóa thành Lốc Xoáy lao tới xoay 360° chém 5 đợt liên tiếp (5×48% CÔNG), phá khiên & cuốn địch!',
    descEn: 'Become a roaming Cyclone spinning 360° for 5 rapid slashes (5×48% ATK), shredding & breaking shields!',
    scrollNameVi: 'Cuộn Sách: Bão Tố Toàn Phong',
    scrollNameEn: 'Scroll: Cyclone Tempest',
  },
  {
    id: 'fireball_volley',
    slot: 'q',
    starter: false,
    icon: '🔥',
    iconUrl: 'assets/skills/fireball_volley.png',
    color: '#fb923c',
    tint: 0xfb923c,
    cooldownMs: 4400,
    shortVi: 'Q:HỎA CẦU',
    shortEn: 'Q:FIREBALL',
    nameVi: 'Liên Hoàn Hỏa Cầu',
    nameEn: 'Fireball Volley',
    descVi: 'Bắn 3 quả Hỏa Cầu rực cháy theo hình quạt hướng chuột, bay xa 190px & phát nổ (3×68% CÔNG), phá khiên!',
    descEn: 'Launch 3 blazing Fireballs in a fan toward cursor (190px range), exploding on impact (3×68% ATK)!',
    scrollNameVi: 'Cuộn Sách: Liên Hoàn Hỏa Cầu',
    scrollNameEn: 'Scroll: Fireball Volley',
  },
  {
    id: 'molten_spear',
    slot: 'q',
    starter: false,
    icon: '☄️',
    iconUrl: 'assets/skills/molten_spear.png',
    color: '#f97316',
    tint: 0xf97316,
    cooldownMs: 4600,
    shortVi: 'Q:THƯƠNG LỬA',
    shortEn: 'Q:MOLTEN',
    nameVi: 'Thương Dung Nham',
    nameEn: 'Molten Spear',
    descVi: 'Phóng mũi Thương Dung Nham xuyên thẳng 210px về hướng chuột (195% CÔNG), thiêu rụi & xuyên phá mọi khiên!',
    descEn: 'Hurl a piercing Molten Spear 210px along your aim line (195% ATK), melting through all shields!',
    scrollNameVi: 'Cuộn Sách: Thương Dung Nham',
    scrollNameEn: 'Scroll: Molten Spear',
  },

  // ==================== SLOT E ====================
  {
    id: 'quad_nova',
    slot: 'e',
    starter: true,
    icon: '💠',
    iconUrl: 'assets/skills/quad_nova.png',
    color: '#2ec4b6',
    tint: 0x2ec4b6,
    cooldownMs: 6000,
    shortVi: 'E:TỨ CHÉM',
    shortEn: 'E:NOVA',
    nameVi: 'Tứ Phương Trảm',
    nameEn: 'Quad Nova',
    descVi: 'Vẽ ấn vuông 4 đường kiếm sáng cực nhanh (4×62% CÔNG) kết thúc bằng vòng Ma Pháp Nổ phá khiên.',
    descEn: 'Carve 4 blazing geometric sword cuts (4×62% ATK) culminating in an arcane shield-breaking nova.',
    scrollNameVi: 'Cuộn Sách: Tứ Phương Trảm',
    scrollNameEn: 'Scroll: Quad Nova',
  },
  {
    id: 'meteor_cataclysm',
    slot: 'e',
    starter: false,
    icon: '💥',
    iconUrl: 'assets/skills/meteor_cataclysm.png',
    color: '#f97316',
    tint: 0xf97316,
    cooldownMs: 6500,
    shortVi: 'E:THIÊN THẠCH',
    shortEn: 'E:METEOR',
    nameVi: 'Thiên Thạch Hỏa Ngục',
    nameEn: 'Inferno Cataclysm',
    descVi: 'Triệu hồi cột dung nham, vụ nổ & bão đá tại con trỏ (230% CÔNG), nứt đất & phá toàn bộ khiên!',
    descEn: 'Summon a molten pillar, explosion & rock shatter at cursor (230% ATK), cracking ground & shields!',
    scrollNameVi: 'Cuộn Sách: Thiên Thạch Hỏa Ngục',
    scrollNameEn: 'Scroll: Inferno Cataclysm',
  },
  {
    id: 'glacial_lotus',
    slot: 'e',
    starter: false,
    icon: '❄️',
    iconUrl: 'assets/skills/glacial_lotus.png',
    color: '#67e8f9',
    tint: 0x67e8f9,
    cooldownMs: 6000,
    shortVi: 'E:LIÊN BĂNG',
    shortEn: 'E:LOTUS',
    nameVi: 'Liên Hoa Băng Giá',
    nameEn: 'Glacial Lotus',
    descVi: 'Triệu hồi Liên Hoa Băng & Gai Tinh Thể (190% CÔNG), đóng băng choáng địch 1.8s & hồi đầy Guard!',
    descEn: 'Bloom Frost Lotus & Crystal Spikes (190% ATK), freezing all foes for 1.8s & refilling Guard!',
    scrollNameVi: 'Cuộn Sách: Liên Hoa Băng Giá',
    scrollNameEn: 'Scroll: Glacial Lotus',
  },
  {
    id: 'earth_spikes',
    slot: 'e',
    starter: false,
    icon: '🪨',
    iconUrl: 'assets/skills/earth_spikes.png',
    color: '#d97706',
    tint: 0xd97706,
    cooldownMs: 5800,
    shortVi: 'E:ĐỊA GAI',
    shortEn: 'E:SPIKES',
    nameVi: 'Địa Gai Trói Buộc',
    nameEn: 'Earth Spikes & Roots',
    descVi: 'Kích nổ 5 cụm Địa Gai & Rễ Cổ Thụ nối dài tới con trỏ (195% CÔNG), phá khiên & trói choáng 1.5s!',
    descEn: 'Erupt 5 jagged Earth Spikes & entangling Roots toward cursor (195% ATK), breaking shields & rooting 1.5s!',
    scrollNameVi: 'Cuộn Sách: Địa Gai Trói Buộc',
    scrollNameEn: 'Scroll: Earth Spikes',
  },
  {
    id: 'healing_sanctuary',
    slot: 'e',
    starter: false,
    icon: '💚',
    iconUrl: 'assets/skills/healing_sanctuary.png',
    color: '#4ade80',
    tint: 0x4ade80,
    cooldownMs: 8500,
    shortVi: 'E:HỒI SINH',
    shortEn: 'E:HEAL',
    nameVi: 'Thánh Vực Hồi Sinh',
    nameEn: 'Healing Sanctuary',
    descVi: 'Mở Thánh Vực Hồi Sinh: hồi ngay 25% Máu tối đa + đầy Guard, đồng thời nổ sóng đẩy lùi địch (150% CÔNG)!',
    descEn: 'Invoke a Healing Aura restoring 25% Max HP + full Guard while blasting back nearby foes (150% ATK)!',
    scrollNameVi: 'Cuộn Sách: Thánh Vực Hồi Sinh',
    scrollNameEn: 'Scroll: Healing Sanctuary',
  },

  // ==================== SLOT R ====================
  {
    id: 'crimson_tempest',
    slot: 'r',
    starter: true,
    icon: '🔥',
    iconUrl: 'assets/skills/crimson_tempest.png',
    color: '#ff4d6d',
    tint: 0xff4d6d,
    cooldownMs: 12000,
    shortVi: 'R:XUYÊN/BÃO',
    shortEn: 'R:ULT',
    nameVi: 'Xuyên Phá Đỏ / Liên Trảm',
    nameEn: 'Crimson Pierce / Tempest Flurry',
    descVi: 'Tuyệt kỹ kinh điển: Đơn kiếm bắn tia Xuyên Phá Đỏ (265% CÔNG) • Song Kiếm tung 8 nhát Liên Trảm + Chữ X!',
    descEn: 'Signature ultimate: Single Crimson Beam (265% ATK) • Dual-wield 8-hit Tempest Flurry + X-Finisher!',
    scrollNameVi: 'Cuộn Sách: Tuyệt Kỹ Kinh Điển',
    scrollNameEn: 'Scroll: Signature Ultimate',
  },
  {
    id: 'judgement_of_heaven',
    slot: 'r',
    starter: false,
    icon: '⚔️',
    iconUrl: 'assets/skills/judgement_of_heaven.png',
    color: '#facc15',
    tint: 0xfacc15,
    cooldownMs: 13000,
    shortVi: 'R:SAO BĂNG',
    shortEn: 'R:STARFALL',
    nameVi: 'Thánh Kiếm Sao Băng',
    nameEn: 'Starfall Judgement',
    descVi: 'Giáng 5 đợt Sao Băng & Thánh Quang (5×72% CÔNG) nghiền nát chiến trường + hồi ngay 18% Máu tối đa!',
    descEn: 'Call down 5 cascading Starfall impacts & Holy Pillars (5×72% ATK) + heal 18% Max HP!',
    scrollNameVi: 'Cuộn Sách: Thánh Kiếm Sao Băng',
    scrollNameEn: 'Scroll: Starfall Judgement',
  },
  {
    id: 'abyssal_void_slash',
    slot: 'r',
    starter: false,
    icon: '🌀',
    iconUrl: 'assets/skills/abyssal_void_slash.png',
    color: '#c084fc',
    tint: 0xc084fc,
    cooldownMs: 13000,
    shortVi: 'R:HƯ KHÔNG',
    shortEn: 'R:ABYSS',
    nameVi: 'Hư Không Đoạn Diệt',
    nameEn: 'Abyssal Rift Slash',
    descVi: 'Mở Cổng Hư Không chém 6 đợt toàn màn hình (6×68% CÔNG — CHÍ MẠNG!), hút 10% Máu!',
    descEn: 'Tear open a Void Portal unleashing 6 screen-wide crit slashes (6×68% ATK) & leech 10% HP!',
    scrollNameVi: 'Cuộn Sách: Hư Không Đoạn Diệt',
    scrollNameEn: 'Scroll: Abyssal Rift',
  },
  {
    id: 'solar_laser_beam',
    slot: 'r',
    starter: false,
    icon: '☀️',
    iconUrl: 'assets/skills/solar_laser_beam.png',
    color: '#fef08a',
    tint: 0xfef08a,
    cooldownMs: 12500,
    shortVi: 'R:QUANG TIỄN',
    shortEn: 'R:LASER',
    nameVi: 'Thái Dương Quang Tiễn',
    nameEn: 'Solar Laser Cannon',
    descVi: 'Khai hỏa đại pháo Laser Thái Dương dài 280px theo hướng chuột qua 4 nhịp (4×82% = 328% CÔNG), phá tan khiên!',
    descEn: 'Fire a blinding 280px Solar Laser beam toward cursor over 4 pulses (4×82% = 328% ATK), melting shields!',
    scrollNameVi: 'Cuộn Sách: Thái Dương Quang Tiễn',
    scrollNameEn: 'Scroll: Solar Laser',
  },
  {
    id: 'tidal_cataclysm',
    slot: 'r',
    starter: false,
    icon: '🌊',
    iconUrl: 'assets/skills/tidal_cataclysm.png',
    color: '#38bdf8',
    tint: 0x38bdf8,
    cooldownMs: 12500,
    shortVi: 'R:HỒNG THỦY',
    shortEn: 'R:TSUNAMI',
    nameVi: 'Đại Hồng Thủy Long Tuyền',
    nameEn: 'Tidal Geyser Cataclysm',
    descVi: 'Triệu hồi 6 cột Thủy Long Phun Trào & bão đá dội khắp chiến trường (6×62% CÔNG), làm choáng tất cả địch 1.4s!',
    descEn: 'Summon 6 surging Water Geysers & rock bursts across foes (6×62% ATK), staggering all enemies 1.4s!',
    scrollNameVi: 'Cuộn Sách: Đại Hồng Thủy',
    scrollNameEn: 'Scroll: Tidal Cataclysm',
  },
  // ==================== PHYSICAL ARCHER SKILLS ====================
  {
    id: 'arrow_barrage',
    slot: 'q',
    starter: true,
    icon: '🏹',
    iconUrl: 'assets/skills/arrow_barrage.png',
    color: '#4ade80',
    tint: 0x4ade80,
    cooldownMs: 3600,
    shortVi: 'Q:LOẠN TIỄN',
    shortEn: 'Q:BARRAGE',
    nameVi: 'Liên Tiễn Bật Nhảy',
    nameEn: 'Evade Arrow Barrage',
    descVi: 'Bắn 5 mũi tên vật lý hình quạt hướng chuột (5×58% CÔNG, xuyên mục tiêu) đồng thời lộn lùi giữ khoảng cách!',
    descEn: 'Fire a 5-arrow physical fan volley (5×58% ATK, piercing) while vaulting backward to kite!',
    scrollNameVi: 'Cuộn Sách: Liên Tiễn Bật Nhảy',
    scrollNameEn: 'Scroll: Evade Arrow Barrage',
  },
  {
    id: 'rain_of_arrows',
    slot: 'e',
    starter: true,
    icon: '🌧️',
    iconUrl: 'assets/skills/rain_of_arrows.png',
    color: '#facc15',
    tint: 0xfacc15,
    cooldownMs: 6500,
    shortVi: 'E:MƯA TÊN',
    shortEn: 'E:ARROWS',
    nameVi: 'Mưa Tên Trời Giáng',
    nameEn: 'Rain of Arrows',
    descVi: 'Bắn tên lên trời trút xuống 3 đợt mưa tên tại vị trí chuột (3×78% CÔNG, bán kính 82px), phá tan khiên quái!',
    descEn: 'Rain 3 piercing arrow volleys onto the cursor zone (3×78% ATK, 82px radius), breaking shields!',
    scrollNameVi: 'Cuộn Sách: Mưa Tên Trời Giáng',
    scrollNameEn: 'Scroll: Rain of Arrows',
  },
  {
    id: 'piercing_gale_shot',
    slot: 'r',
    starter: true,
    icon: '🌪️',
    iconUrl: 'assets/skills/piercing_gale_shot.png',
    color: '#34d399',
    tint: 0x34d399,
    cooldownMs: 11000,
    shortVi: 'R:THIÊN TIỄN',
    shortEn: 'R:GALE SHOT',
    nameVi: 'Thiên Tiễn Xuyên Phá',
    nameEn: 'Piercing Gale Volley',
    descVi: 'Khai cung cuồng phong bắn 3 đợt liên hoàn × 3 siêu mũi tên xuyên thấu (9 mũi × 65% CÔNG + nổ xung kích), phá khiên!',
    descEn: 'Unleash 3 rapid waves of 3 hurricane piercing-explosive arrows (9×65% ATK), shredding lines & bosses!',
    scrollNameVi: 'Cuộn Sách: Thiên Tiễn Xuyên Phá',
    scrollNameEn: 'Scroll: Piercing Gale Volley',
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
  return 1 + Math.max(0, rank - 1) * 0.09;
}

export function getSkillRankCdMult(rank: number): number {
  return Math.max(0.7, 1 - Math.max(0, rank - 1) * 0.06);
}
