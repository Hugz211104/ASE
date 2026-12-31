import type { EnemyKind } from './constants';

export type MonsterSpeciesId =
  | 'slime'
  | 'goblin'
  | 'skeleton'
  | 'wolf'
  | 'snake'
  | 'centipede'
  | 'orc'
  | 'shadow_lancer'
  | 'void_cultist'
  | 'frost_sentinel';

export interface MonsterSpeciesConfig {
  readonly id: MonsterSpeciesId;
  readonly nameVi: string;
  readonly nameEn: string;
  readonly baseKind: EnemyKind;
  readonly textureKey: string;
  readonly tint: number;
  readonly scale: number;
  readonly hpMult: number;
  readonly atkMult: number;
  readonly minFloor: number;
}

export const MONSTER_SPECIES: Readonly<Record<MonsterSpeciesId, MonsterSpeciesConfig>> = {
  slime: {
    id: 'slime',
    nameVi: 'Đạo Tặc Đỏ',
    nameEn: 'Crimson Raider',
    baseKind: 'melee',
    textureKey: 'w4_mob_raider_red',
    tint: 0xffffff,
    scale: 0.94,
    hpMult: 0.82,
    atkMult: 0.78,
    minFloor: 1,
  },
  goblin: {
    id: 'goblin',
    nameVi: 'Xương Kiếm Sĩ',
    nameEn: 'Bone Swordsman',
    baseKind: 'melee',
    textureKey: 'w4_mob_skeleton_white',
    tint: 0xffffff,
    scale: 1.0,
    hpMult: 0.96,
    atkMult: 0.94,
    minFloor: 1,
  },
  skeleton: {
    id: 'skeleton',
    nameVi: 'Cốt Binh Hoàng Kim',
    nameEn: 'Gilded Skeleton',
    baseKind: 'melee',
    textureKey: 'w4_mob_skeleton_gold',
    tint: 0xffffff,
    scale: 1.04,
    hpMult: 1.08,
    atkMult: 1.04,
    minFloor: 1,
  },
  wolf: {
    id: 'wolf',
    nameVi: 'Cung Thủ Lửa',
    nameEn: 'Flame Archer',
    baseKind: 'ranged',
    textureKey: 'w4_mob_archer_red',
    tint: 0xffffff,
    scale: 0.98,
    hpMult: 0.95,
    atkMult: 1.08,
    minFloor: 1,
  },
  snake: {
    id: 'snake',
    nameVi: 'Xạ Thủ Hư Không',
    nameEn: 'Void Archer',
    baseKind: 'ranged',
    textureKey: 'w4_mob_archer_purple',
    tint: 0xffffff,
    scale: 1.0,
    hpMult: 0.96,
    atkMult: 1.12,
    minFloor: 2,
  },
  centipede: {
    id: 'centipede',
    nameVi: 'Thương Sĩ Mặt Trời',
    nameEn: 'Sun-Forged Spearman',
    baseKind: 'shield',
    textureKey: 'w4_mob_lancer_yellow',
    tint: 0xffffff,
    scale: 1.06,
    hpMult: 1.24,
    atkMult: 1.08,
    minFloor: 2,
  },
  orc: {
    id: 'orc',
    nameVi: 'Cuồng Chiến Sĩ Huyết',
    nameEn: 'Crimson Berserker',
    baseKind: 'shield',
    textureKey: 'w4_mob_warrior_red',
    tint: 0xffffff,
    scale: 1.14,
    hpMult: 1.44,
    atkMult: 1.26,
    minFloor: 2,
  },
  shadow_lancer: {
    id: 'shadow_lancer',
    nameVi: 'Hắc Thiết Kỵ Thương',
    nameEn: 'Shadow Lancer',
    baseKind: 'shield',
    textureKey: 'w4_mob_lancer_black',
    tint: 0xffffff,
    scale: 1.12,
    hpMult: 1.38,
    atkMult: 1.24,
    minFloor: 3,
  },
  void_cultist: {
    id: 'void_cultist',
    nameVi: 'Tà Pháp Sư Hư Không',
    nameEn: 'Abyssal Cultist',
    baseKind: 'ranged',
    textureKey: 'w4_mob_monk_purple',
    tint: 0xffffff,
    scale: 1.04,
    hpMult: 1.1,
    atkMult: 1.22,
    minFloor: 3,
  },
  frost_sentinel: {
    id: 'frost_sentinel',
    nameVi: 'Vệ Binh Băng Thiết',
    nameEn: 'Frost Sentinel',
    baseKind: 'shield',
    textureKey: 'w4_mob_warrior_blue',
    tint: 0xffffff,
    scale: 1.12,
    hpMult: 1.35,
    atkMult: 1.18,
    minFloor: 2,
  },
};

export const FLOOR_SPECIES_POOLS: ReadonlyArray<readonly MonsterSpeciesId[]> = [
  ['slime', 'goblin', 'wolf', 'skeleton'],
  ['skeleton', 'snake', 'centipede', 'frost_sentinel', 'orc'],
  ['orc', 'shadow_lancer', 'void_cultist', 'frost_sentinel', 'snake'],
];

/** Deterministic species selector matching overland & dungeon progression. */
export function pickSpeciesForFloor(floor: number, slotIndex: number): MonsterSpeciesConfig {
  const safeFloor = Math.max(1, Math.floor(floor));
  const poolIdx = Math.min(FLOOR_SPECIES_POOLS.length - 1, safeFloor - 1);
  const pool = FLOOR_SPECIES_POOLS[poolIdx];
  const id = pool[Math.abs(Math.floor(slotIndex)) % pool.length];
  return MONSTER_SPECIES[id];
}
