import type { DamageCategory, ElementType } from './elementConfig';
import type { Rarity, SpecialItemId, WeaponType } from '../items/ItemTypes';

export type WeaponSwingStyle =
  | 'arc'
  | 'heavy_cleave'
  | 'iaido'
  | 'whirlwind'
  | 'thrust'
  | 'twin_cross'
  | 'crush'
  | 'reap'
  | 'rapier_thrust'
  | 'ranged_bow'
  | 'ranged_staff'
  | 'flurry';

export type WeaponEvoStage = 0 | 1 | 2 | 3;

export interface WeaponArchetypeConfig {
  readonly id: WeaponType;
  readonly iconCode: string;
  readonly damageCategory: DamageCategory;
  readonly defaultElement: ElementType;
  readonly speedMult: number;
  readonly rangeMult: number;
  readonly arcMult: number;
  readonly damageMult: number;
  readonly knockbackMult: number;
  readonly lungeMult: number;
  readonly bonusCrit: number;
  readonly bonusCdr: number;
  readonly bonusLifesteal?: number;
  readonly extraComboSteps: number;
  readonly swingStyle: WeaponSwingStyle;
  readonly piercesShield: boolean;
  readonly finisherBreaksShield: boolean;
  readonly heavyImpact: boolean;
  readonly holdOriginX: number;
  readonly holdReach: number;
  readonly spriteScale: number;
  readonly colors: {
    readonly slash: number;
    readonly core: number;
    readonly glow: number;
    readonly css: string;
  };
  readonly names: Record<Rarity, readonly string[]>;
}

export const ALL_WEAPON_TYPES: readonly WeaponType[] = [
  'longsword',
  'greatsword',
  'katana',
  'battleaxe',
  'spear',
  'twin_daggers',
  'warhammer',
  'scythe',
  'rapier',
  'bow',
  'staff',
  'gauntlets',
];

export const WEAPON_ARCHETYPES: Record<WeaponType, WeaponArchetypeConfig> = {
  longsword: {
    id: 'longsword',
    iconCode: 'KIẾM',
    damageCategory: 'slash',
    defaultElement: 'physical',
    speedMult: 1.0,
    rangeMult: 1.02,
    arcMult: 1.02,
    damageMult: 1.08,
    knockbackMult: 1.0,
    lungeMult: 1.0,
    bonusCrit: 0,
    bonusCdr: 0,
    extraComboSteps: 0,
    swingStyle: 'arc',
    piercesShield: false,
    finisherBreaksShield: false,
    heavyImpact: false,
    holdOriginX: 0.22,
    holdReach: 5,
    spriteScale: 0.96,
    colors: { slash: 0x38bdf8, core: 0xe0fbfc, glow: 0x0ea5e9, css: '#38bdf8' },
    names: {
      common: ['Iron Longsword', 'Steel Knightblade', 'Footman Saber', 'Bronze Claymore'],
      rare: ['Azure Broadsword', 'Cobalt Brand', 'Frostguard Blade', 'Tempest Saber'],
      epic: ['Starlight Sovereign', 'Spire Blade', 'Astral Edge', 'Celestial Brand'],
      legendary: ['Dawnbreaker Sovereign', 'Aetherborn Excalibur', 'Sundered Crownblade'],
    },
  },
  greatsword: {
    id: 'greatsword',
    iconCode: 'ĐẠI KIẾM',
    damageCategory: 'slash',
    defaultElement: 'fire',
    speedMult: 0.72,
    rangeMult: 1.36,
    arcMult: 1.3,
    damageMult: 1.45,
    knockbackMult: 1.7,
    lungeMult: 0.85,
    bonusCrit: 0.04,
    bonusCdr: 0,
    extraComboSteps: 0,
    swingStyle: 'heavy_cleave',
    piercesShield: false,
    finisherBreaksShield: true,
    heavyImpact: true,
    holdOriginX: 0.18,
    holdReach: 6,
    spriteScale: 1.15,
    colors: { slash: 0xf97316, core: 0xfef08a, glow: 0xea580c, css: '#fb923c' },
    names: {
      common: ['Iron Greatsword', 'Heavy Zweihander', 'Squire Claymore', 'Crag Slab'],
      rare: ['Sunsteel Claymore', 'Molten Greatsword', 'Colossus Blade', 'Brimstone Cleaver'],
      epic: ['Dragonbone Greatsword', 'Solaris Breaker', 'Cataclysm Slab', 'Worldsplitter'],
      legendary: ['Doombringer Titan', 'Solaris Cataclysm', 'Sunderer of Kings'],
    },
  },
  katana: {
    id: 'katana',
    iconCode: 'THÁI ĐAO',
    damageCategory: 'slash',
    defaultElement: 'shadow',
    speedMult: 1.24,
    rangeMult: 1.16,
    arcMult: 0.96,
    damageMult: 1.08,
    knockbackMult: 0.78,
    lungeMult: 1.2,
    bonusCrit: 0.1,
    bonusCdr: 0.04,
    extraComboSteps: 0,
    swingStyle: 'iaido',
    piercesShield: false,
    finisherBreaksShield: false,
    heavyImpact: false,
    holdOriginX: 0.22,
    holdReach: 5,
    spriteScale: 1.04,
    colors: { slash: 0xe879f9, core: 0xfdf4ff, glow: 0xc026d3, css: '#e879f9' },
    names: {
      common: ['Steel Uchigatana', 'Ronin Katana', 'Ashwood Tachi', 'Mist Blade'],
      rare: ['Sakura Edge', 'Moonlit Odachi', 'Violet Wind Katana', 'Silver Tempest'],
      epic: ['Void Lotus Katana', 'Phantom Severer', 'Starfall Odachi', 'Crimson Muramasa'],
      legendary: ['Kagura Starweaver', 'Celestial Muramasa', 'Eclipse Voidblade'],
    },
  },
  battleaxe: {
    id: 'battleaxe',
    iconCode: 'CHIẾN RÌU',
    damageCategory: 'slash',
    defaultElement: 'fire',
    speedMult: 0.8,
    rangeMult: 1.14,
    arcMult: 1.4,
    damageMult: 1.32,
    knockbackMult: 1.55,
    lungeMult: 0.92,
    bonusCrit: 0.07,
    bonusCdr: 0,
    extraComboSteps: 0,
    swingStyle: 'whirlwind',
    piercesShield: false,
    finisherBreaksShield: true,
    heavyImpact: true,
    holdOriginX: 0.22,
    holdReach: 5,
    spriteScale: 1.08,
    colors: { slash: 0xef4444, core: 0xfed7aa, glow: 0xdc2626, css: '#f87171' },
    names: {
      common: ['Iron Waraxe', 'Nordic Hatchet', 'Raider Cleaver', 'Heavy Chopper'],
      rare: ['Crimson Labrys', 'Berserker Great-Axe', 'Ironfang Reaver', 'Flame Hew'],
      epic: ['Doomcaller Labrys', 'Bloodmoon Ravager', 'Hellforge Axe', 'Tyrant Splitter'],
      legendary: ['Khorne Worldcleaver', 'Infernal Bloodreaver', 'Ragnarok Labrys'],
    },
  },
  spear: {
    id: 'spear',
    iconCode: 'TRƯỜNG THƯƠNG',
    damageCategory: 'pierce',
    defaultElement: 'lightning',
    speedMult: 1.08,
    rangeMult: 1.52,
    arcMult: 0.58,
    damageMult: 1.14,
    knockbackMult: 1.2,
    lungeMult: 1.25,
    bonusCrit: 0.06,
    bonusCdr: 0,
    extraComboSteps: 0,
    swingStyle: 'thrust',
    piercesShield: true,
    finisherBreaksShield: false,
    heavyImpact: false,
    holdOriginX: 0.24,
    holdReach: 6,
    spriteScale: 1.14,
    colors: { slash: 0x10b981, core: 0xd1fae5, glow: 0x059669, css: '#34d399' },
    names: {
      common: ['Iron Pike', 'Militia Spear', 'Ash Halberd', 'Scout Lance'],
      rare: ['Emerald Partisan', 'Gale Halberd', 'Valkyrie Pike', 'Stormpiercer'],
      epic: ['Dragonspire Lance', 'Aether Halberd', 'Zephyr Impaler', 'Skybreaker Pike'],
      legendary: ['Gungnir Stormlance', 'Imperial Dragonhalberd', 'Heavenspiercer'],
    },
  },
  twin_daggers: {
    id: 'twin_daggers',
    iconCode: 'ĐOẢN ĐAO',
    damageCategory: 'pierce',
    defaultElement: 'shadow',
    speedMult: 1.4,
    rangeMult: 0.86,
    arcMult: 0.92,
    damageMult: 0.92,
    knockbackMult: 0.65,
    lungeMult: 1.32,
    bonusCrit: 0.14,
    bonusCdr: 0.08,
    extraComboSteps: 1,
    swingStyle: 'twin_cross',
    piercesShield: false,
    finisherBreaksShield: false,
    heavyImpact: false,
    holdOriginX: 0.24,
    holdReach: 4,
    spriteScale: 0.88,
    colors: { slash: 0x2dd4bf, core: 0xccfbf1, glow: 0x0d9488, css: '#2dd4bf' },
    names: {
      common: ['Iron Dirk', 'Bandit Fang', 'Quick Kris', 'Shadow Knife'],
      rare: ['Venom Kukri', 'Gale Stiletto', 'Jade Ripper', 'Nightclaw'],
      epic: ['Eclipse Twinfang', 'Viper Soulblade', 'Phantom Talons', 'Abyssal Kris'],
      legendary: ['Whisper of Eternity', 'Venomlord Fangs', 'Astral Reaper'],
    },
  },
  warhammer: {
    id: 'warhammer',
    iconCode: 'CHIẾN CHÙY',
    damageCategory: 'blunt',
    defaultElement: 'lightning',
    speedMult: 0.68,
    rangeMult: 1.18,
    arcMult: 1.35,
    damageMult: 1.52,
    knockbackMult: 2.0,
    lungeMult: 0.8,
    bonusCrit: 0.05,
    bonusCdr: 0,
    extraComboSteps: 0,
    swingStyle: 'crush',
    piercesShield: true,
    finisherBreaksShield: true,
    heavyImpact: true,
    holdOriginX: 0.22,
    holdReach: 5,
    spriteScale: 1.12,
    colors: { slash: 0xfacc15, core: 0xfef9c3, glow: 0xca8a04, css: '#fbbf24' },
    names: {
      common: ['Iron Maul', 'Oak Warhammer', 'Smith Crusher', 'Bronze Mace'],
      rare: ['Thunder Maul', 'Frostiron Hammer', 'Cobalt Morningstar', 'Bastion Crusher'],
      epic: ['Stormbreaker Maul', 'Obsidian Flanged Mace', 'Titan Earthshaker', 'Aether Hammer'],
      legendary: ['Mjolnir Judgment', 'Sovereign Worldbreaker', 'Golden Thundermaul'],
    },
  },
  scythe: {
    id: 'scythe',
    iconCode: 'LƯỠI HÁI',
    damageCategory: 'slash',
    defaultElement: 'shadow',
    speedMult: 0.94,
    rangeMult: 1.44,
    arcMult: 1.65,
    damageMult: 1.16,
    knockbackMult: 1.05,
    lungeMult: 1.08,
    bonusCrit: 0.08,
    bonusCdr: 0.04,
    bonusLifesteal: 0.05,
    extraComboSteps: 0,
    swingStyle: 'reap',
    piercesShield: false,
    finisherBreaksShield: true,
    heavyImpact: true,
    holdOriginX: 0.22,
    holdReach: 6,
    spriteScale: 1.14,
    colors: { slash: 0xa855f7, core: 0xf5d0fe, glow: 0x7e22ce, css: '#c084fc' },
    names: {
      common: ['Iron Harvester', 'Rusty War-Scythe', 'Dusk Sickle', 'Grim Reaper'],
      rare: ['Frostbite Scythe', 'Moonlit Crescent', 'Azure Harvester', 'Nightfall Scythe'],
      epic: ['Soulreaver Scythe', 'Abyssal Harvester', 'Bloodmoon Crescent', 'Wraith Scythe'],
      legendary: ['Thanatos Eclipse', 'Sovereign Soulharvester', 'Crimson Deathscythe'],
    },
  },
  rapier: {
    id: 'rapier',
    iconCode: 'KIẾM ĐÂM',
    damageCategory: 'pierce',
    defaultElement: 'holy',
    speedMult: 1.38,
    rangeMult: 1.24,
    arcMult: 0.56,
    damageMult: 1.04,
    knockbackMult: 0.7,
    lungeMult: 1.35,
    bonusCrit: 0.16,
    bonusCdr: 0.06,
    extraComboSteps: 1,
    swingStyle: 'rapier_thrust',
    piercesShield: true,
    finisherBreaksShield: false,
    heavyImpact: false,
    holdOriginX: 0.2,
    holdReach: 5,
    spriteScale: 1.02,
    colors: { slash: 0xfef08a, core: 0xffffff, glow: 0xeab308, css: '#fef08a' },
    names: {
      common: ['Iron Foil', 'Duelist Rapier', 'Steel Estoc', 'Silver Needle'],
      rare: ['Azure Estoc', 'Frostneedle Rapier', 'Noble Epee', 'Gale Piercer'],
      epic: ['Crimson Fleur', 'Starlight Estoc', 'Royal Seraph Foil', 'Phantom Rapier'],
      legendary: ['Radiant Lambent', 'Sovereign Sunneedle', 'Celestial Estoc'],
    },
  },
  bow: {
    id: 'bow',
    iconCode: 'CUNG TÊN',
    damageCategory: 'pierce',
    defaultElement: 'ice',
    speedMult: 1.15,
    rangeMult: 1.0,
    arcMult: 1.0,
    damageMult: 1.28,
    knockbackMult: 0.95,
    lungeMult: 0.15,
    bonusCrit: 0.16,
    bonusCdr: 0.05,
    extraComboSteps: 0,
    swingStyle: 'ranged_bow',
    piercesShield: true,
    finisherBreaksShield: false,
    heavyImpact: false,
    holdOriginX: 0.36,
    holdReach: 6,
    spriteScale: 0.96,
    colors: { slash: 0x38bdf8, core: 0xe0f2fe, glow: 0x0284c7, css: '#67e8f9' },
    names: {
      common: ['Hunter Shortbow', 'Ash Longbow', 'Scout Recurve', 'Oak Bow'],
      rare: ['Frostwind Recurve', 'Azure Warbow', 'Ranger Longbow', 'Stormstring Bow'],
      epic: ['Crimson Wingbow', 'Dragonhorn Recurve', 'Valkyrie Greatbow', 'Starfall Bow'],
      legendary: ['Astral Sunbow', 'Windrunner Sovereign', 'Apollo Starbow'],
    },
  },
  staff: {
    id: 'staff',
    iconCode: 'PHÁP TRƯỢNG',
    damageCategory: 'magic',
    defaultElement: 'fire',
    speedMult: 0.95,
    rangeMult: 1.0,
    arcMult: 1.0,
    damageMult: 1.24,
    knockbackMult: 1.1,
    lungeMult: 0.1,
    bonusCrit: 0.08,
    bonusCdr: 0.14,
    extraComboSteps: 0,
    swingStyle: 'ranged_staff',
    piercesShield: true,
    finisherBreaksShield: true,
    heavyImpact: false,
    holdOriginX: 0.24,
    holdReach: 6,
    spriteScale: 1.08,
    colors: { slash: 0xc084fc, core: 0xfef08a, glow: 0x9333ea, css: '#d8b4fe' },
    names: {
      common: ['Apprentice Staff', 'Oak Spellrod', 'Runed Crook', 'Acolyte Wand'],
      rare: ['Sapphire Scepter', 'Frostcrystal Staff', 'Arcane Conduit', 'Stormcaller Rod'],
      epic: ['Voidgem Archstaff', 'Crimson Orb Scepter', 'Astral Magus Staff', 'Eclipse Spire'],
      legendary: ['Emerald Worldstaff', 'Archmage Solaris', 'Staff of Aether'],
    },
  },
  gauntlets: {
    id: 'gauntlets',
    iconCode: 'QUYỀN VUỐT',
    damageCategory: 'blunt',
    defaultElement: 'fire',
    speedMult: 1.52,
    rangeMult: 0.84,
    arcMult: 1.08,
    damageMult: 0.96,
    knockbackMult: 1.25,
    lungeMult: 1.45,
    bonusCrit: 0.11,
    bonusCdr: 0.06,
    extraComboSteps: 1,
    swingStyle: 'flurry',
    piercesShield: false,
    finisherBreaksShield: true,
    heavyImpact: true,
    holdOriginX: 0.3,
    holdReach: 5,
    spriteScale: 0.92,
    colors: { slash: 0xfb923c, core: 0xfef08a, glow: 0xea580c, css: '#fb923c' },
    names: {
      common: ['Iron Knuckles', 'Steel Katar', 'Brawler Claws', 'Spiked Gauntlets'],
      rare: ['Cobalt Talons', 'Stormfist Claws', 'Frostiron Katar', 'Azure Gauntlets'],
      epic: ['Voidfang Claws', 'Abyssal Katar', 'Crimson Rippers', 'Shadowfist'],
      legendary: ['Dragonlord Claws', 'Sunfire Gauntlets', 'Fist of the Titan'],
    },
  },
};

export interface WeaponEvoMeta {
  readonly stage: WeaponEvoStage;
  readonly minLevel: number;
  readonly scaleBoost: number;
  readonly glowColor: number;
  readonly badgeCss: string;
}

export const WEAPON_EVO_META: Record<WeaponEvoStage, WeaponEvoMeta> = {
  0: { stage: 0, minLevel: 0, scaleBoost: 1.0, glowColor: 0x94a3b8, badgeCss: '#94a3b8' },
  1: { stage: 1, minLevel: 3, scaleBoost: 1.07, glowColor: 0x38bdf8, badgeCss: '#38bdf8' },
  2: { stage: 2, minLevel: 6, scaleBoost: 1.14, glowColor: 0xc084fc, badgeCss: '#c084fc' },
  3: { stage: 3, minLevel: 9, scaleBoost: 1.22, glowColor: 0xfacc15, badgeCss: '#facc15' },
};

export function getWeaponEvoStage(upgradeLevel: number): WeaponEvoStage {
  if (upgradeLevel >= 9) return 3;
  if (upgradeLevel >= 6) return 2;
  if (upgradeLevel >= 3) return 1;
  return 0;
}

const SPECIAL_WEAPON_MAP: Partial<Record<SpecialItemId, WeaponType>> = {
  obsidian_fang: 'longsword',
  azure_edge: 'longsword',
  titan_cleaver: 'greatsword',
  eclipse_katana: 'katana',
  bloodreaver_axe: 'battleaxe',
  tempest_halberd: 'spear',
  nightfang_daggers: 'twin_daggers',
  mjolnir_crusher: 'warhammer',
  soulreaper_scythe: 'scythe',
  starlight_rapier: 'rapier',
  windrunner_bow: 'bow',
  astral_archstaff: 'staff',
  dragon_claws: 'gauntlets',
};

export function inferWeaponType(name: string, specialId?: SpecialItemId): WeaponType {
  if (specialId && SPECIAL_WEAPON_MAP[specialId]) return SPECIAL_WEAPON_MAP[specialId]!;
  const lower = name.toLowerCase();
  if (lower.includes('greatsword') || lower.includes('claymore') || lower.includes('zweihander') || lower.includes('cleaver') || lower.includes('slab') || lower.includes('splitter')) {
    return 'greatsword';
  }
  if (lower.includes('katana') || lower.includes('odachi') || lower.includes('tachi') || lower.includes('muramasa') || lower.includes('sakura') || lower.includes('lotus')) {
    return 'katana';
  }
  if (lower.includes('axe') || lower.includes('labrys') || lower.includes('hatchet') || lower.includes('chopper') || lower.includes('reaver') || lower.includes('ravager')) {
    return 'battleaxe';
  }
  if (lower.includes('spear') || lower.includes('pike') || lower.includes('lance') || lower.includes('halberd') || lower.includes('partisan') || lower.includes('impaler')) {
    return 'spear';
  }
  if (lower.includes('hammer') || lower.includes('maul') || lower.includes('mace') || lower.includes('crusher') || lower.includes('mjolnir') || lower.includes('morningstar')) {
    return 'warhammer';
  }
  if (lower.includes('scythe') || lower.includes('sickle') || lower.includes('harvester') || lower.includes('reaper')) {
    return 'scythe';
  }
  if (lower.includes('rapier') || lower.includes('estoc') || lower.includes('foil') || lower.includes('epee') || lower.includes('needle')) {
    return 'rapier';
  }
  if (lower.includes('bow') || lower.includes('recurve') || lower.includes('crossbow')) {
    return 'bow';
  }
  if (lower.includes('staff') || lower.includes('wand') || lower.includes('scepter') || lower.includes('rod') || lower.includes('crook')) {
    return 'staff';
  }
  if (lower.includes('claw') || lower.includes('gauntlet') || lower.includes('katar') || lower.includes('knuckle') || lower.includes('fist')) {
    return 'gauntlets';
  }
  if (lower.includes('dagger') || lower.includes('dirk') || lower.includes('kris') || lower.includes('kukri') || lower.includes('stiletto') || lower.includes('fang') || lower.includes('knife') || lower.includes('talon') || lower.includes('ripper')) {
    return 'twin_daggers';
  }
  return 'longsword';
}
