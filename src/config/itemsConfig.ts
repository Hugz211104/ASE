import type { EnemyKind } from '../config/constants';
import type { EquipSlot, LegendaryAspectId, MaterialBag, MaterialId, Rarity, SpecialItemId, WeaponType } from '../items/ItemTypes';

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
  legendary: { label: 'LEGENDARY', color: '#fb923c', tint: 0xfb923c, mult: 2.05, subStatCount: 3, salvageOre: 12, salvageCrystal: 4 },
};

export interface BasicWeaponRecipe {
  readonly weaponType: WeaponType;
  readonly name: string;
  readonly slot: EquipSlot;
  readonly baseAtk: number;
  readonly bonusCrit?: number;
  readonly bonusCdr?: number;
  readonly cost: Partial<MaterialBag>;
}

export interface SpecialRecipe {
  readonly id: SpecialItemId;
  readonly name: string;
  readonly slot: EquipSlot;
  readonly weaponType?: WeaponType;
  readonly aspectId?: LegendaryAspectId;
  readonly desc: string;
  readonly cost: Partial<MaterialBag>;
  readonly stats: {
    atk?: number;
    maxHp?: number;
    critChance?: number;
    maxGuard?: number;
    cdr?: number;
    parryBonusMs?: number;
    lifesteal?: number;
    attackSpeedPct?: number;
    moveSpeedPct?: number;
  };
}

export const ITEMS_CONFIG = {
  maxBagSize: 30,
  maxUpgradeLevel: 10,
  upgradeStatBonusPerLevel: 0.12,
  floorScalePerFloor: 0.18,
  baseSwordAtk: 10,
  baseArmorHp: 28,
  baseHelmHp: 18,
  baseBootsHp: 14,
  loot: {
    magnetRadiusPx: 68,
    magnetSpeed: 240,
    pickupRadiusPx: 22,
    compareRadiusPx: 48,
  },
  alchemy: {
    cost: { healing_herb: 2, crystal_shard: 1 } as Partial<MaterialBag>,
  },
  salvageRefundRatio: 0.5,
  dropRates: {
    melee: { fangChance: 0.82, fangMin: 1, fangMax: 2, gearChance: 0.28, weights: { common: 66, rare: 26, epic: 6, legendary: 2 } },
    ranged: { fangChance: 0.82, fangMin: 1, fangMax: 2, gearChance: 0.28, weights: { common: 66, rare: 26, epic: 6, legendary: 2 } },
    shield: { fangChance: 1.0, fangMin: 2, fangMax: 2, crystalChance: 0.35, gearChance: 0.42, weights: { common: 42, rare: 40, epic: 13, legendary: 5 } },
    elite: { bossCore: 1, crystal: 2, gearChance: 1.0, weights: { common: 0, rare: 50, epic: 34, legendary: 16 } },
  } as Record<EnemyKind | 'elite', { fangChance?: number; fangMin?: number; fangMax?: number; crystalChance?: number; bossCore?: number; crystal?: number; gearChance: number; weights: Record<Rarity, number> }>,
  swordNames: {
    common: ['Iron Blade', 'Scout Rapier', 'Steel Edge', 'Bronze Sword'],
    rare: ['Azure Saber', 'Frost Fang', 'Cobalt Brand', 'Tempest Edge'],
    epic: ['Starlight Edge', 'Spire Blade', 'Void Breaker', 'Astral Saber'],
    legendary: ['Solstice Sovereign', 'Aetherborn Reliquary', 'Sundered Crownblade', 'Dawnbreaker'],
  } as Record<Rarity, readonly string[]>,
  armorNames: {
    common: ['Cloth Cloak', 'Leather Vest', 'Guard Tunic', 'Ranger Coat'],
    rare: ['Midnight Coat', 'Sapphire Mantle', 'Ironweave Cloak', 'Gale Jacket'],
    epic: ['Phantom Shroud', 'Aegis Mantle', 'Starlight Coat', 'Vanguard Plate'],
    legendary: ['Dragonlord Cuirass', 'Immortal Seraph Mantle', 'Abyssal Regalia', 'Sovereign Plate'],
  } as Record<Rarity, readonly string[]>,
  helmNames: {
    common: ['Iron Cap', 'Scout Hood', 'Steel Bascinet', 'Leather Coif'],
    rare: ['Valkyrie Visor', 'Frostcrest Helm', 'Knight Sallet', 'Storm Hood'],
    epic: ['Crown of Aether', 'Obsidian Greathelm', 'Astral Circlet', 'Dread Visage'],
    legendary: ['Diadem of the Spire', 'Sunfire Crown', 'Abyssal Halo', 'Warlord Horns'],
  } as Record<Rarity, readonly string[]>,
  bootsNames: {
    common: ['Leather Boots', 'Scout Greaves', 'Iron Sabatons', 'Traveler Treads'],
    rare: ['Gale Striders', 'Cobalt Greaves', 'Shadowstep Boots', 'Ranger Sabatons'],
    epic: ['Tempest Treads', 'Starlight Greaves', 'Phantom Striders', 'Valkyrie Boots'],
    legendary: ['Quicksilver Wings', 'Thunderstep Greaves', 'Voidwalker Treads', 'Blaze Sabatons'],
  } as Record<Rarity, readonly string[]>,
  ringNames: {
    common: ['Copper Band', 'Iron Signet', 'Silver Loop', 'Squire Ring'],
    rare: ['Sapphire Band', 'Bloodstone Ring', 'Stormcoil Signet', 'Fang Ring'],
    epic: ['Astral Seal', 'Crimson Halo', 'Void Eye Band', 'Aether Signet'],
    legendary: ['Ring of Eternal Fury', 'Sovereign Coil', 'Starfire Signet', 'Ouroboros Band'],
  } as Record<Rarity, readonly string[]>,
  amuletNames: {
    common: ['Bone Charm', 'Iron Pendant', 'Glass Talisman', 'Scout Locket'],
    rare: ['Azure Medallion', 'Wolfheart Choker', 'Frostgem Amulet', 'Wind Pendant'],
    epic: ['Starlight Relic', 'Dragon Tear', 'Void Prism', 'Seraph Cross'],
    legendary: ['Heart of the Spire', 'Eye of the Tempest', 'Phoenix Medallion', 'Aegis Relic'],
  } as Record<Rarity, readonly string[]>,
  basicWeaponRecipes: [
    { weaponType: 'longsword', name: 'Steel Knightblade', slot: 'mainHand', baseAtk: 13, cost: { iron_ore: 3 } },
    { weaponType: 'greatsword', name: 'Iron Greatsword', slot: 'mainHand', baseAtk: 17, bonusCrit: 0.04, cost: { iron_ore: 3 } },
    { weaponType: 'katana', name: 'Ronin Katana', slot: 'mainHand', baseAtk: 12, bonusCrit: 0.08, cost: { iron_ore: 3 } },
    { weaponType: 'battleaxe', name: 'Nordic Waraxe', slot: 'mainHand', baseAtk: 16, bonusCrit: 0.05, cost: { iron_ore: 3 } },
    { weaponType: 'spear', name: 'Iron Halberd', slot: 'mainHand', baseAtk: 14, bonusCrit: 0.05, cost: { iron_ore: 3 } },
    { weaponType: 'twin_daggers', name: 'Shadow Kukri', slot: 'mainHand', baseAtk: 11, bonusCrit: 0.1, bonusCdr: 0.06, cost: { iron_ore: 3 } },
  ] as readonly BasicWeaponRecipe[],
  specialRecipes: [
    {
      id: 'obsidian_fang',
      name: 'Obsidian Fang',
      slot: 'mainHand',
      weaponType: 'longsword',
      aspectId: 'executioner',
      desc: 'ATK 38 • +15% Crit • Án Tử Hành Quyết',
      cost: { iron_ore: 12, crystal_shard: 6, boss_core: 2 },
      stats: { atk: 38, critChance: 0.15 },
    },
    {
      id: 'azure_edge',
      name: 'Azure Edge',
      slot: 'offHand',
      weaponType: 'longsword',
      aspectId: 'chain_lightning',
      desc: 'ATK 34 • +15% CDR • Thiên Lôi Liên Hoàn',
      cost: { iron_ore: 12, crystal_shard: 6, boss_core: 2 },
      stats: { atk: 34, cdr: 0.15 },
    },
    {
      id: 'titan_cleaver',
      name: 'Titan Cleaver',
      slot: 'mainHand',
      weaponType: 'greatsword',
      aspectId: 'inferno_nova',
      desc: 'ATK 46 • +10% Crit • Hỏa Ngục Bùng Nổ',
      cost: { iron_ore: 14, crystal_shard: 6, boss_core: 2 },
      stats: { atk: 46, critChance: 0.1 },
    },
    {
      id: 'eclipse_katana',
      name: 'Eclipse Katana',
      slot: 'mainHand',
      weaponType: 'katana',
      aspectId: 'frost_shatter',
      desc: 'ATK 36 • +20% Crit • +10% CDR • Băng Giá Phá Toái',
      cost: { iron_ore: 12, crystal_shard: 7, boss_core: 2 },
      stats: { atk: 36, critChance: 0.2, cdr: 0.1 },
    },
    {
      id: 'bloodreaver_axe',
      name: 'Bloodreaver Labrys',
      slot: 'mainHand',
      weaponType: 'battleaxe',
      aspectId: 'vampiric_frenzy',
      desc: 'ATK 44 • +12% Crit • +5% Hút Máu • Huyết Cuồng',
      cost: { iron_ore: 14, monster_fang: 10, boss_core: 2 },
      stats: { atk: 44, critChance: 0.12, lifesteal: 0.05 },
    },
    {
      id: 'tempest_halberd',
      name: 'Tempest Halberd',
      slot: 'mainHand',
      weaponType: 'spear',
      aspectId: 'chain_lightning',
      desc: 'ATK 40 • +12% Crit • +12% Tốc Đánh • Thiên Lôi',
      cost: { iron_ore: 12, crystal_shard: 6, boss_core: 2 },
      stats: { atk: 40, critChance: 0.12, attackSpeedPct: 0.12 },
    },
    {
      id: 'nightfang_daggers',
      name: 'Nightfang Talons',
      slot: 'mainHand',
      weaponType: 'twin_daggers',
      aspectId: 'tempest_dash',
      desc: 'ATK 32 • +22% Crit • +15% CDR • Lướt Bão Sấm',
      cost: { iron_ore: 10, monster_fang: 10, crystal_shard: 5, boss_core: 2 },
      stats: { atk: 32, critChance: 0.22, cdr: 0.15 },
    },
    {
      id: 'shadowscale_coat',
      name: 'Shadowscale Coat',
      slot: 'armor',
      aspectId: 'vampiric_frenzy',
      desc: '+60 HP • +35 Guard • +40ms Parry',
      cost: { iron_ore: 10, monster_fang: 8, boss_core: 2 },
      stats: { maxHp: 60, maxGuard: 35, parryBonusMs: 40 },
    },
  ] as readonly SpecialRecipe[],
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
