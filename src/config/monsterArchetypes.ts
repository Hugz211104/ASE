import type { EnemyKind } from './constants';

export type MonsterSpeciesId = 'slime' | 'goblin' | 'wolf' | 'snake' | 'centipede' | 'orc';

export interface MonsterSpeciesConfig {
  readonly id: MonsterSpeciesId;
  readonly nameVi: string;
  readonly nameEn: string;
  readonly baseKind: EnemyKind;
  readonly tint: number;
  readonly scale: number;
  readonly hpMult: number;
  readonly atkMult: number;
  readonly minFloor: number;
}

export const MONSTER_SPECIES: Readonly<Record<MonsterSpeciesId, MonsterSpeciesConfig>> = {
  slime: {
    id: 'slime',
    nameVi: 'Slime Lục Bảo',
    nameEn: 'Emerald Slime',
    baseKind: 'melee',
    tint: 0x4ade80,
    scale: 0.88,
    hpMult: 0.78,
    atkMult: 0.75,
    minFloor: 1,
  },
  goblin: {
    id: 'goblin',
    nameVi: 'Goblin Đạo Tặc',
    nameEn: 'Goblin Raider',
    baseKind: 'melee',
    tint: 0x84cc16,
    scale: 0.96,
    hpMult: 0.95,
    atkMult: 0.92,
    minFloor: 1,
  },
  wolf: {
    id: 'wolf',
    nameVi: 'Sói Hoang',
    nameEn: 'Timber Wolf',
    baseKind: 'melee',
    tint: 0x94a3b8,
    scale: 1.04,
    hpMult: 1.12,
    atkMult: 1.08,
    minFloor: 2,
  },
  snake: {
    id: 'snake',
    nameVi: 'Rắn Độc',
    nameEn: 'Venom Viper',
    baseKind: 'ranged',
    tint: 0xa3e635,
    scale: 0.92,
    hpMult: 0.92,
    atkMult: 1.1,
    minFloor: 2,
  },
  centipede: {
    id: 'centipede',
    nameVi: 'Rết Độc Khổng Lồ',
    nameEn: 'Giant Centipede',
    baseKind: 'shield',
    tint: 0xf97316,
    scale: 1.12,
    hpMult: 1.24,
    atkMult: 1.05,
    minFloor: 2,
  },
  orc: {
    id: 'orc',
    nameVi: 'Chiến Binh Orc',
    nameEn: 'Orc Brute',
    baseKind: 'shield',
    tint: 0x65a30d,
    scale: 1.24,
    hpMult: 1.48,
    atkMult: 1.28,
    minFloor: 3,
  },
};

export const FLOOR_SPECIES_POOLS: ReadonlyArray<readonly MonsterSpeciesId[]> = [
  ['slime', 'goblin'],
  ['wolf', 'snake', 'centipede', 'goblin'],
  ['orc', 'wolf', 'centipede', 'snake'],
];

/** Deterministic species selector matching overland progression (Slime/Goblin → Wolf/Snake/Centipede → Orc). */
export function pickSpeciesForFloor(floor: number, slotIndex: number): MonsterSpeciesConfig {
  const safeFloor = Math.max(1, Math.floor(floor));
  const poolIdx = Math.min(FLOOR_SPECIES_POOLS.length - 1, safeFloor - 1);
  const pool = FLOOR_SPECIES_POOLS[poolIdx];
  const id = pool[Math.abs(Math.floor(slotIndex)) % pool.length];
  return MONSTER_SPECIES[id];
}
