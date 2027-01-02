import type { ElementType } from '../config/elementConfig';
import type { ActiveSkillId, SkillSlotKey } from '../config/skillsConfig';
import type { WorldSaveData } from '../world/persistence/WorldSaveSchema';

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

export type EquipSlot =
  | 'mainHand'
  | 'offHand'
  | 'armor'
  | 'helm'
  | 'boots'
  | 'ring'
  | 'amulet';

export const ALL_EQUIP_SLOTS: readonly EquipSlot[] = [
  'mainHand',
  'offHand',
  'armor',
  'helm',
  'boots',
  'ring',
  'amulet',
];

export type Rarity = 'common' | 'rare' | 'epic' | 'legendary';

export type WeaponType =
  | 'longsword'
  | 'greatsword'
  | 'katana'
  | 'battleaxe'
  | 'spear'
  | 'twin_daggers'
  | 'warhammer'
  | 'scythe'
  | 'rapier'
  | 'bow'
  | 'staff'
  | 'gauntlets';

export type SpecialItemId =
  | 'obsidian_fang'
  | 'azure_edge'
  | 'titan_cleaver'
  | 'eclipse_katana'
  | 'bloodreaver_axe'
  | 'tempest_halberd'
  | 'nightfang_daggers'
  | 'mjolnir_crusher'
  | 'soulreaper_scythe'
  | 'starlight_rapier'
  | 'windrunner_bow'
  | 'astral_archstaff'
  | 'dragon_claws'
  | 'shadowscale_coat';

export type LegendaryAspectId =
  | 'chain_lightning'
  | 'inferno_nova'
  | 'frost_shatter'
  | 'vampiric_frenzy'
  | 'executioner'
  | 'tempest_dash';

export type RuneId = 'ruby' | 'topaz' | 'sapphire' | 'amethyst' | 'emerald';

export type TalentId =
  | 'origin_core'
  // Berserker Branch
  | 'brutal_might'
  | 'lethal_edge'
  | 'blood_thirst'
  | 'elemental_mastery'
  | 'warlord_wrath'
  // Blade Dancer Branch
  | 'swift_strikes'
  | 'wind_runner'
  | 'storm_conduit'
  | 'phantom_reflex'
  | 'tempest_avatar'
  // Juggernaut Branch
  | 'titan_vitality'
  | 'iron_counter'
  | 'fortune_hunter'
  | 'aegis_ward'
  | 'immortal_bastion'
  // PoE2 Expanded Outer Ring Nodes
  | 'savage_cleave'
  | 'flame_conduit'
  | 'shadow_step'
  | 'arcane_echo'
  | 'iron_will'
  | 'mana_well';

export type RuneBag = Record<RuneId, number>;
export type TalentRanks = Partial<Record<TalentId, number>>;

export interface GearStats {
  atk?: number;
  maxHp?: number;
  critChance?: number;
  maxGuard?: number;
  cdr?: number;
  parryBonusMs?: number;
  lifesteal?: number;
  moveSpeedPct?: number;
  attackSpeedPct?: number;
  thorns?: number;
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
  element?: ElementType;
  specialId?: SpecialItemId;
  aspectId?: LegendaryAspectId;
  hasSocket?: boolean;
  socketRune?: RuneId | null;
  corrupted?: boolean;
  stars?: number;
  upgradePity?: number;
}

export interface EquippedGear {
  mainHand: GearItem | null;
  offHand: GearItem | null;
  armor: GearItem | null;
  helm?: GearItem | null;
  boots?: GearItem | null;
  ring?: GearItem | null;
  amulet?: GearItem | null;
}

export interface ComputedStats {
  atk: number;
  maxHp: number;
  critChance: number;
  critDamageMult: number;
  maxGuard: number;
  cdr: number;
  parryWindowMs: number;
  lifesteal: number;
  moveSpeedPct: number;
  attackSpeedPct: number;
  thorns: number;
  magicFindPct: number;
  xpBonusPct: number;
  counterBonusPct: number;
  chainLightningChance: number;
  dualBladesActive: boolean;
  upgradeGlowTier: number;
  mainWeaponType: WeaponType;
  mainElement: ElementType;
  offWeaponType: WeaponType | null;
  mainEvoStage: 0 | 1 | 2 | 3;
  offEvoStage: 0 | 1 | 2 | 3;
  activeAspects: readonly LegendaryAspectId[];
}

export interface SaveSnapshot {
  version: number;
  heroClass?: WeaponType;
  currentFloor: number;
  maxUnlockedFloor: number;
  dualBladesUnlocked: boolean;
  potions: number;
  atkPotions?: number;
  defPotions?: number;
  equipped: EquippedGear;
  bag: GearItem[];
  stashedMaterials: MaterialBag;
  tripMaterials?: MaterialBag;
  runes?: RuneBag;
  level?: number;
  xp?: number;
  talentPoints?: number;
  talents?: TalentRanks;
  learnedSkills?: ActiveSkillId[];
  equippedSkills?: Record<SkillSlotKey, ActiveSkillId>;
  skillScrolls?: Partial<Record<ActiveSkillId, number>>;
  skillRanks?: Partial<Record<ActiveSkillId, number>>;
  openedChests?: string[];
  worldState?: WorldSaveData;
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

export function emptyRuneBag(): RuneBag {
  return {
    ruby: 0,
    topaz: 0,
    sapphire: 0,
    amethyst: 0,
    emerald: 0,
  };
}
