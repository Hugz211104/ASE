import type { WeaponType } from '../items/ItemTypes';
import type { ActiveSkillId, SkillSlotKey } from './skillsConfig';

export type HeroClassId = WeaponType;

export interface HeroClassConfig {
  readonly id: HeroClassId;
  readonly nameVi: string;
  readonly nameEn: string;
  readonly weaponLabelVi: string;
  readonly spriteKey: string;
  readonly portraitUrl: string;
  readonly accentCss: string;
  readonly starterSkills: Readonly<Record<SkillSlotKey, ActiveSkillId>>;
  readonly allowedSkills: readonly ActiveSkillId[];
  readonly masteryVi: string;
}

export const HERO_CLASSES: Readonly<Record<HeroClassId, HeroClassConfig>> = {
  longsword: {
    id: 'longsword',
    nameVi: 'Kiếm Sĩ',
    nameEn: 'Swordsman',
    weaponLabelVi: 'Trường Kiếm',
    spriteKey: 'w4_hero_longsword',
    portraitUrl: 'assets/wave4/classes/hero_longsword.png',
    accentCss: '#38bdf8',
    starterSkills: { q: 'gale_dash', e: 'quad_nova', r: 'crimson_tempest' },
    allowedSkills: ['gale_dash', 'whirlwind_tempest', 'quad_nova', 'healing_sanctuary', 'crimson_tempest', 'judgement_of_heaven'],
    masteryVi: 'Cân bằng công thủ • Combo liên hoàn & phản đòn chuẩn xác',
  },
  greatsword: {
    id: 'greatsword',
    nameVi: 'Đại Kiếm Sĩ',
    nameEn: 'Vanguard',
    weaponLabelVi: 'Đại Kiếm',
    spriteKey: 'w4_hero_greatsword',
    portraitUrl: 'assets/wave4/classes/hero_greatsword.png',
    accentCss: '#fb923c',
    starterSkills: { q: 'molten_spear', e: 'earth_spikes', r: 'judgement_of_heaven' },
    allowedSkills: ['molten_spear', 'whirlwind_tempest', 'earth_spikes', 'meteor_cataclysm', 'judgement_of_heaven', 'crimson_tempest'],
    masteryVi: 'Trọng kích phá khiên • Sát thương chém rộng cực đại',
  },
  katana: {
    id: 'katana',
    nameVi: 'Kiếm Khách',
    nameEn: 'Ronin',
    weaponLabelVi: 'Katana',
    spriteKey: 'w4_hero_katana',
    portraitUrl: 'assets/wave4/classes/hero_katana.png',
    accentCss: '#e2e8f0',
    starterSkills: { q: 'thunder_blink', e: 'quad_nova', r: 'abyssal_void_slash' },
    allowedSkills: ['thunder_blink', 'gale_dash', 'quad_nova', 'glacial_lotus', 'abyssal_void_slash', 'crimson_tempest'],
    masteryVi: 'Cư hợp rút kiếm tốc độ • Chí mạng & trảm ảnh trễ',
  },
  battleaxe: {
    id: 'battleaxe',
    nameVi: 'Cuồng Chiến',
    nameEn: 'Berserker',
    weaponLabelVi: 'Rìu Chiến',
    spriteKey: 'w4_hero_battleaxe',
    portraitUrl: 'assets/wave4/classes/hero_battleaxe.png',
    accentCss: '#ef4444',
    starterSkills: { q: 'whirlwind_tempest', e: 'earth_spikes', r: 'crimson_tempest' },
    allowedSkills: ['whirlwind_tempest', 'molten_spear', 'earth_spikes', 'meteor_cataclysm', 'crimson_tempest', 'tidal_cataclysm'],
    masteryVi: 'Lốc xoáy 360° • Càng đánh càng hung hãn phá vỡ đội hình',
  },
  spear: {
    id: 'spear',
    nameVi: 'Thương Sĩ',
    nameEn: 'Lancer',
    weaponLabelVi: 'Trường Thương',
    spriteKey: 'w4_hero_spear',
    portraitUrl: 'assets/wave4/classes/hero_spear.png',
    accentCss: '#60a5fa',
    starterSkills: { q: 'gale_dash', e: 'glacial_lotus', r: 'judgement_of_heaven' },
    allowedSkills: ['gale_dash', 'molten_spear', 'glacial_lotus', 'earth_spikes', 'judgement_of_heaven', 'tidal_cataclysm'],
    masteryVi: 'Tầm đâm xuyên thấu • Khắc chế quái khiên tuyến đầu',
  },
  twin_daggers: {
    id: 'twin_daggers',
    nameVi: 'Sát Thủ',
    nameEn: 'Assassin',
    weaponLabelVi: 'Song Đao',
    spriteKey: 'w4_hero_twin_daggers',
    portraitUrl: 'assets/wave4/classes/hero_twin_daggers.png',
    accentCss: '#c084fc',
    starterSkills: { q: 'thunder_blink', e: 'quad_nova', r: 'abyssal_void_slash' },
    allowedSkills: ['thunder_blink', 'gale_dash', 'quad_nova', 'glacial_lotus', 'abyssal_void_slash', 'crimson_tempest'],
    masteryVi: 'Ám sát tốc độ cực hạn • Thuấn di chớp nhoáng & chí mạng',
  },
  warhammer: {
    id: 'warhammer',
    nameVi: 'Thiết Chùy',
    nameEn: 'Paladin',
    weaponLabelVi: 'Chiến Chùy',
    spriteKey: 'w4_hero_warhammer',
    portraitUrl: 'assets/wave4/classes/hero_warhammer.png',
    accentCss: '#facc15',
    starterSkills: { q: 'molten_spear', e: 'healing_sanctuary', r: 'judgement_of_heaven' },
    allowedSkills: ['molten_spear', 'gale_dash', 'healing_sanctuary', 'earth_spikes', 'judgement_of_heaven', 'solar_laser_beam'],
    masteryVi: 'Nghiền nát giáp trụ • Hồi phục thánh quang & làm choáng',
  },
  scythe: {
    id: 'scythe',
    nameVi: 'Tử Thần',
    nameEn: 'Reaper',
    weaponLabelVi: 'Lưỡi Hái',
    spriteKey: 'w4_hero_scythe',
    portraitUrl: 'assets/wave4/classes/hero_scythe.png',
    accentCss: '#a855f7',
    starterSkills: { q: 'whirlwind_tempest', e: 'glacial_lotus', r: 'abyssal_void_slash' },
    allowedSkills: ['whirlwind_tempest', 'thunder_blink', 'glacial_lotus', 'meteor_cataclysm', 'abyssal_void_slash', 'tidal_cataclysm'],
    masteryVi: 'Thu hoạch linh hồn • Hút máu & chém xoáy diện rộng',
  },
  rapier: {
    id: 'rapier',
    nameVi: 'Kiếm Vũ',
    nameEn: 'Duelist',
    weaponLabelVi: 'Kiếm Đâm',
    spriteKey: 'w4_hero_rapier',
    portraitUrl: 'assets/wave4/classes/hero_rapier.png',
    accentCss: '#67e8f9',
    starterSkills: { q: 'gale_dash', e: 'quad_nova', r: 'solar_laser_beam' },
    allowedSkills: ['gale_dash', 'thunder_blink', 'quad_nova', 'glacial_lotus', 'solar_laser_beam', 'judgement_of_heaven'],
    masteryVi: 'Liên kích xuyên giáp • Tinh thông phản đòn Deflect',
  },
  bow: {
    id: 'bow',
    nameVi: 'Cung Thủ',
    nameEn: 'Ranger',
    weaponLabelVi: 'Trường Cung',
    spriteKey: 'w4_hero_bow',
    portraitUrl: 'assets/wave4/classes/hero_bow.png',
    accentCss: '#4ade80',
    starterSkills: { q: 'arrow_barrage', e: 'rain_of_arrows', r: 'piercing_gale_shot' },
    allowedSkills: ['arrow_barrage', 'gale_dash', 'rain_of_arrows', 'healing_sanctuary', 'piercing_gale_shot', 'judgement_of_heaven'],
    masteryVi: 'Thuần cung thuật vật lý • Tụ lực 3 tầng: +DMG → 3 mũi tên → 3 mũi xuyên thấu & nổ',
  },
  staff: {
    id: 'staff',
    nameVi: 'Pháp Sư',
    nameEn: 'Archmage',
    weaponLabelVi: 'Gậy Phép',
    spriteKey: 'w4_hero_staff',
    portraitUrl: 'assets/wave4/classes/hero_staff.png',
    accentCss: '#818cf8',
    starterSkills: { q: 'fireball_volley', e: 'meteor_cataclysm', r: 'solar_laser_beam' },
    allowedSkills: ['fireball_volley', 'thunder_blink', 'meteor_cataclysm', 'glacial_lotus', 'solar_laser_beam', 'tidal_cataclysm'],
    masteryVi: 'Tụ lực 3 tầng tăng tiến DMG, tầm bay & bán kính nổ cực đại',
  },
  gauntlets: {
    id: 'gauntlets',
    nameVi: 'Võ Sư',
    nameEn: 'Brawler',
    weaponLabelVi: 'Quyền Thủ',
    spriteKey: 'w4_hero_gauntlets',
    portraitUrl: 'assets/wave4/classes/hero_gauntlets.png',
    accentCss: '#f59e0b',
    starterSkills: { q: 'thunder_blink', e: 'earth_spikes', r: 'crimson_tempest' },
    allowedSkills: ['thunder_blink', 'whirlwind_tempest', 'earth_spikes', 'healing_sanctuary', 'crimson_tempest', 'judgement_of_heaven'],
    masteryVi: 'Liên hoàn quyền tốc độ cao • Áp sát phá giáp tức thì',
  },
};

export const ALL_HERO_CLASS_IDS: readonly HeroClassId[] = Object.keys(HERO_CLASSES) as HeroClassId[];

export function getHeroClass(id: HeroClassId | undefined): HeroClassConfig {
  return (id && HERO_CLASSES[id]) || HERO_CLASSES.longsword;
}

export function isWeaponAllowedForClass(classId: HeroClassId, weaponType: WeaponType | undefined): boolean {
  if (!weaponType) return false;
  return weaponType === classId;
}

export function isSkillAllowedForClass(classId: HeroClassId, skillId: ActiveSkillId): boolean {
  return getHeroClass(classId).allowedSkills.includes(skillId);
}
