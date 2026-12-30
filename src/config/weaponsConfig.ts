import type { Rarity, SpecialItemId, WeaponType } from '../items/ItemTypes';

export type WeaponSwingStyle =
  | 'arc'
  | 'heavy_cleave'
  | 'iaido'
  | 'whirlwind'
  | 'thrust'
  | 'twin_cross';

export type WeaponEvoStage = 0 | 1 | 2 | 3;

export interface WeaponArchetypeConfig {
  readonly id: WeaponType;
  readonly iconCode: string;
  readonly speedMult: number;
  readonly rangeMult: number;
  readonly arcMult: number;
  readonly damageMult: number;
  readonly knockbackMult: number;
  readonly lungeMult: number;
  readonly bonusCrit: number;
  readonly bonusCdr: number;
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
];

export const WEAPON_ARCHETYPES: Record<WeaponType, WeaponArchetypeConfig> = {
  longsword: {
    id: 'longsword',
    iconCode: 'KIẾM',
    speedMult: 1.0,
    rangeMult: 1.02,
    arcMult: 1.02,
    damageMult: 1.0,
    knockbackMult: 1.0,
    lungeMult: 1.0,
    bonusCrit: 0,
    bonusCdr: 0,
    extraComboSteps: 0,
    swingStyle: 'arc',
    piercesShield: false,
    finisherBreaksShield: false,
    heavyImpact: false,
    holdOriginX: 0.14,
    holdReach: 4,
    spriteScale: 1.0,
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
    holdOriginX: 0.12,
    holdReach: 5,
    spriteScale: 1.18,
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
    speedMult: 1.24,
    rangeMult: 1.16,
    arcMult: 0.96,
    damageMult: 0.98,
    knockbackMult: 0.78,
    lungeMult: 1.2,
    bonusCrit: 0.1,
    bonusCdr: 0.04,
    extraComboSteps: 0,
    swingStyle: 'iaido',
    piercesShield: false,
    finisherBreaksShield: false,
    heavyImpact: false,
    holdOriginX: 0.14,
    holdReach: 4,
    spriteScale: 1.06,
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
    holdOriginX: 0.18,
    holdReach: 4,
    spriteScale: 1.12,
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
    speedMult: 1.08,
    rangeMult: 1.52,
    arcMult: 0.58,
    damageMult: 1.08,
    knockbackMult: 1.2,
    lungeMult: 1.25,
    bonusCrit: 0.06,
    bonusCdr: 0,
    extraComboSteps: 0,
    swingStyle: 'thrust',
    piercesShield: true,
    finisherBreaksShield: false,
    heavyImpact: false,
    holdOriginX: 0.22,
    holdReach: 5,
    spriteScale: 1.16,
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
    speedMult: 1.4,
    rangeMult: 0.86,
    arcMult: 0.92,
    damageMult: 0.8,
    knockbackMult: 0.65,
    lungeMult: 1.32,
    bonusCrit: 0.14,
    bonusCdr: 0.08,
    extraComboSteps: 1,
    swingStyle: 'twin_cross',
    piercesShield: false,
    finisherBreaksShield: false,
    heavyImpact: false,
    holdOriginX: 0.18,
    holdReach: 3,
    spriteScale: 0.92,
    colors: { slash: 0x2dd4bf, core: 0xccfbf1, glow: 0x0d9488, css: '#2dd4bf' },
    names: {
      common: ['Iron Dirk', 'Bandit Fang', 'Quick Kris', 'Shadow Knife'],
      rare: ['Venom Kukri', 'Gale Stiletto', 'Jade Ripper', 'Nightclaw'],
      epic: ['Eclipse Twinfang', 'Viper Soulblade', 'Phantom Talons', 'Abyssal Kris'],
      legendary: ['Whisper of Eternity', 'Venomlord Fangs', 'Astral Reaper'],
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
  if (lower.includes('dagger') || lower.includes('dirk') || lower.includes('kris') || lower.includes('kukri') || lower.includes('stiletto') || lower.includes('fang') || lower.includes('knife') || lower.includes('talon') || lower.includes('ripper')) {
    return 'twin_daggers';
  }
  return 'longsword';
}
