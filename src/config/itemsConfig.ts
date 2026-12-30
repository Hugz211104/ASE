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
  rare: { label: 'RARE', color: '#38bdf8', tint: 0x38bdf8, mult: 1.22, subStatCount: 1, salvageOre: 4, salvageCrystal: 1 },
  epic: { label: 'EPIC', color: '#c084fc', tint: 0xc084fc, mult: 1.45, subStatCount: 2, salvageOre: 7, salvageCrystal: 2 },
  legendary: { label: 'LEGENDARY', color: '#fb923c', tint: 0xfb923c, mult: 1.72, subStatCount: 3, salvageOre: 12, salvageCrystal: 4 },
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
  upgradeStatBonusPerLevel: 0.08,
  floorScalePerFloor: 0.14,
  baseSwordAtk: 8,
  baseArmorHp: 24,
  baseHelmHp: 16,
  baseBootsHp: 12,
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
    melee: { fangChance: 0.72, fangMin: 1, fangMax: 2, gearChance: 0.1, weights: { common: 78, rare: 20, epic: 2, legendary: 0 } },
    ranged: { fangChance: 0.72, fangMin: 1, fangMax: 2, gearChance: 0.1, weights: { common: 78, rare: 20, epic: 2, legendary: 0 } },
    shield: { fangChance: 0.9, fangMin: 1, fangMax: 2, crystalChance: 0.25, gearChance: 0.15, weights: { common: 68, rare: 27, epic: 5, legendary: 0 } },
    elite: { bossCore: 1, crystal: 2, gearChance: 0.5, weights: { common: 20, rare: 60, epic: 17, legendary: 3 } },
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
      desc: 'ATK 26 • +10% Crit • Án Tử Hành Quyết',
      cost: { iron_ore: 18, crystal_shard: 10, boss_core: 4 },
      stats: { atk: 26, critChance: 0.1 },
    },
    {
      id: 'azure_edge',
      name: 'Azure Edge',
      slot: 'offHand',
      weaponType: 'longsword',
      aspectId: 'chain_lightning',
      desc: 'ATK 24 • +10% CDR • Thiên Lôi Liên Hoàn',
      cost: { iron_ore: 18, crystal_shard: 10, boss_core: 4 },
      stats: { atk: 24, cdr: 0.1 },
    },
    {
      id: 'titan_cleaver',
      name: 'Titan Cleaver',
      slot: 'mainHand',
      weaponType: 'greatsword',
      aspectId: 'inferno_nova',
      desc: 'ATK 30 • +8% Crit • Hỏa Ngục Bùng Nổ',
      cost: { iron_ore: 20, crystal_shard: 10, boss_core: 4 },
      stats: { atk: 30, critChance: 0.08 },
    },
    {
      id: 'eclipse_katana',
      name: 'Eclipse Katana',
      slot: 'mainHand',
      weaponType: 'katana',
      aspectId: 'frost_shatter',
      desc: 'ATK 25 • +14% Crit • +8% CDR • Băng Giá Phá Toái',
      cost: { iron_ore: 18, crystal_shard: 10, boss_core: 4 },
      stats: { atk: 25, critChance: 0.14, cdr: 0.08 },
    },
    {
      id: 'bloodreaver_axe',
      name: 'Bloodreaver Labrys',
      slot: 'mainHand',
      weaponType: 'battleaxe',
      aspectId: 'vampiric_frenzy',
      desc: 'ATK 29 • +8% Crit • +4% Hút Máu • Huyết Cuồng',
      cost: { iron_ore: 20, monster_fang: 14, boss_core: 4 },
      stats: { atk: 29, critChance: 0.08, lifesteal: 0.04 },
    },
    {
      id: 'tempest_halberd',
      name: 'Tempest Halberd',
      slot: 'mainHand',
      weaponType: 'spear',
      aspectId: 'chain_lightning',
      desc: 'ATK 27 • +9% Crit • +10% Tốc Đánh • Thiên Lôi',
      cost: { iron_ore: 18, crystal_shard: 10, boss_core: 4 },
      stats: { atk: 27, critChance: 0.09, attackSpeedPct: 0.1 },
    },
    {
      id: 'nightfang_daggers',
      name: 'Nightfang Talons',
      slot: 'mainHand',
      weaponType: 'twin_daggers',
      aspectId: 'tempest_dash',
      desc: 'ATK 22 • +15% Crit • +10% CDR • Lướt Bão Sấm',
      cost: { iron_ore: 16, monster_fang: 14, crystal_shard: 8, boss_core: 4 },
      stats: { atk: 22, critChance: 0.15, cdr: 0.1 },
    },
    {
      id: 'shadowscale_coat',
      name: 'Shadowscale Coat',
      slot: 'armor',
      aspectId: 'vampiric_frenzy',
      desc: '+60 HP • +35 Guard • +40ms Parry',
      cost: { iron_ore: 16, monster_fang: 12, boss_core: 3 },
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
