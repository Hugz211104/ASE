import type { EnemyKind } from '../config/constants';
import type { EquipSlot, MaterialBag, MaterialId, Rarity } from '../items/ItemTypes';

export const MATERIAL_META: Record<MaterialId, { label: string; color: string; tint: number }> = {
  iron_ore: { label: 'Iron Ore', color: '#94a3b8', tint: 0x94a3b8 },
  monster_fang: { label: 'Monster Fang', color: '#fde68a', tint: 0xfde68a },
  healing_herb: { label: 'Healing Herb', color: '#86efac', tint: 0x86efac },
  crystal_shard: { label: 'Crystal Shard', color: '#38bdf8', tint: 0x38bdf8 },
  boss_core: { label: 'Boss Core', color: '#c084fc', tint: 0xc084fc },
};

export const RARITY_META: Record<
  Rarity,
  {
    label: string;
    color: string;
    tint: number;
    mult: number;
    subStatCount: number;
    salvageOre: number;
    salvageCrystal: number;
  }
> = {
  common: { label: 'COMMON', color: '#e2e8f0', tint: 0xe2e8f0, mult: 1.0, subStatCount: 0, salvageOre: 2, salvageCrystal: 0 },
  rare: { label: 'RARE', color: '#38bdf8', tint: 0x38bdf8, mult: 1.3, subStatCount: 1, salvageOre: 4, salvageCrystal: 1 },
  epic: { label: 'EPIC', color: '#c084fc', tint: 0xc084fc, mult: 1.65, subStatCount: 2, salvageOre: 7, salvageCrystal: 2 },
};

export const ITEMS_CONFIG = {
  maxBagSize: 24,
  maxUpgradeLevel: 10,
  upgradeStatBonusPerLevel: 0.12,
  floorScalePerFloor: 0.18,
  baseSwordAtk: 10,
  baseArmorHp: 28,
  loot: {
    magnetRadiusPx: 60,
    magnetSpeed: 220,
    pickupRadiusPx: 20,
    compareRadiusPx: 44,
  },
  alchemy: {
    cost: { healing_herb: 2, crystal_shard: 1 } as Partial<MaterialBag>,
  },
  salvageRefundRatio: 0.5,
  dropRates: {
    melee: { fangChance: 0.8, fangMin: 1, fangMax: 2, gearChance: 0.22, weights: { common: 75, rare: 22, epic: 3 } },
    ranged: { fangChance: 0.8, fangMin: 1, fangMax: 2, gearChance: 0.22, weights: { common: 75, rare: 22, epic: 3 } },
    shield: { fangChance: 1.0, fangMin: 2, fangMax: 2, crystalChance: 0.3, gearChance: 0.35, weights: { common: 50, rare: 40, epic: 10 } },
    elite: { bossCore: 1, crystal: 2, gearChance: 1.0, weights: { common: 0, rare: 70, epic: 30 } },
  } as Record<EnemyKind | 'elite', { fangChance?: number; fangMin?: number; fangMax?: number; crystalChance?: number; bossCore?: number; crystal?: number; gearChance: number; weights: Record<Rarity, number> }>,
  swordNames: {
    common: ['Iron Blade', 'Scout Rapier', 'Steel Edge', 'Bronze Sword'],
    rare: ['Azure Saber', 'Frost Fang', 'Cobalt Brand', 'Tempest Edge'],
    epic: ['Starlight Edge', 'Spire Blade', 'Void Breaker', 'Astral Saber'],
  } as Record<Rarity, readonly string[]>,
  armorNames: {
    common: ['Cloth Cloak', 'Leather Vest', 'Guard Tunic', 'Ranger Coat'],
    rare: ['Midnight Coat', 'Sapphire Mantle', 'Ironweave Cloak', 'Gale Jacket'],
    epic: ['Phantom Shroud', 'Aegis Mantle', 'Starlight Coat', 'Vanguard Plate'],
  } as Record<Rarity, readonly string[]>,
  specialRecipes: [
    {
      id: 'obsidian_fang' as const,
      name: 'Obsidian Fang',
      slot: 'mainHand' as EquipSlot,
      desc: 'ATK 38 • +15% Crit',
      cost: { iron_ore: 12, crystal_shard: 6, boss_core: 2 } as Partial<MaterialBag>,
      stats: { atk: 38, critChance: 0.15 },
    },
    {
      id: 'azure_edge' as const,
      name: 'Azure Edge',
      slot: 'offHand' as EquipSlot,
      desc: 'ATK 34 • +15% CDR (Unlocks Dual)',
      cost: { iron_ore: 12, crystal_shard: 6, boss_core: 2 } as Partial<MaterialBag>,
      stats: { atk: 34, cdr: 0.15 },
    },
    {
      id: 'shadowscale_coat' as const,
      name: 'Shadowscale Coat',
      slot: 'armor' as EquipSlot,
      desc: '+60 HP • +35 Guard • +40ms Parry',
      cost: { iron_ore: 10, monster_fang: 8, boss_core: 2 } as Partial<MaterialBag>,
      stats: { maxHp: 60, maxGuard: 35, parryBonusMs: 40 },
    },
  ],
} as const;

export function getUpgradeCost(currentLevel: number): Partial<MaterialBag> {
  const nextLvl = currentLevel + 1;
  if (nextLvl <= 4) {
    return {
      iron_ore: 3 * nextLvl,
      monster_fang: 2 * nextLvl,
    };
  }
  if (nextLvl <= 7) {
    return {
      iron_ore: 4 * nextLvl,
      monster_fang: 2 * nextLvl,
      crystal_shard: 2 * (nextLvl - 4),
    };
  }
  return {
    iron_ore: 5 * nextLvl,
    monster_fang: 3 * nextLvl,
    crystal_shard: 4,
    boss_core: 1,
  };
}
