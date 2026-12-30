export type MaterialId =
  | 'iron_ore'
  | 'monster_fang'
  | 'healing_herb'
  | 'crystal_shard'
  | 'boss_core';

export const ALL_MATERIALS: readonly MaterialId[] = [
  'iron_ore',
  'monster_fang',
  'healing_herb',
  'crystal_shard',
  'boss_core',
];

export type MaterialBag = Record<MaterialId, number>;

export type EquipSlot = 'mainHand' | 'offHand' | 'armor';
export type Rarity = 'common' | 'rare' | 'epic';
export type WeaponType =
  | 'longsword'
  | 'greatsword'
  | 'katana'
  | 'battleaxe'
  | 'spear'
  | 'twin_daggers';

export type SpecialItemId =
  | 'obsidian_fang'
  | 'azure_edge'
  | 'titan_cleaver'
  | 'eclipse_katana'
  | 'bloodreaver_axe'
  | 'tempest_halberd'
  | 'nightfang_daggers'
  | 'shadowscale_coat';

export interface GearStats {
  atk?: number;
  maxHp?: number;
  critChance?: number;
  maxGuard?: number;
  cdr?: number;
  parryBonusMs?: number;
}

export interface GearItem {
  id: string;
  name: string;
  slot: EquipSlot;
  rarity: Rarity;
  floor: number;
  upgradeLevel: number;
  oreSpent: number;
  stats: GearStats;
  weaponType?: WeaponType;
  specialId?: SpecialItemId;
}

export interface EquippedGear {
  mainHand: GearItem | null;
  offHand: GearItem | null;
  armor: GearItem | null;
}

export interface ComputedStats {
  atk: number;
  maxHp: number;
  critChance: number;
  maxGuard: number;
  cdr: number;
  parryWindowMs: number;
  dualBladesActive: boolean;
  upgradeGlowTier: number;
  mainWeaponType: WeaponType;
  offWeaponType: WeaponType | null;
  mainEvoStage: 0 | 1 | 2 | 3;
  offEvoStage: 0 | 1 | 2 | 3;
}

export interface SaveSnapshot {
  version: number;
  currentFloor: number;
  maxUnlockedFloor: number;
  dualBladesUnlocked: boolean;
  potions: number;
  equipped: EquippedGear;
  bag: GearItem[];
  stashedMaterials: MaterialBag;
  openedChests?: string[];
  stats: {
    bestFloor: number;
    totalKills: number;
  };
}

export function emptyMaterialBag(): MaterialBag {
  return {
    iron_ore: 0,
    monster_fang: 0,
    healing_herb: 0,
    crystal_shard: 0,
    boss_core: 0,
  };
}
