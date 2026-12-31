import { ALL_ASPECT_IDS, ALL_RUNE_IDS } from '../config/arpgConfig';
import type { EnemyKind } from '../config/constants';
import type { ElementType } from '../config/elementConfig';
import { ITEMS_CONFIG, RARITY_META } from '../config/itemsConfig';
import { ALL_WEAPON_TYPES, WEAPON_ARCHETYPES } from '../config/weaponsConfig';
import type {
  EquipSlot,
  GearItem,
  GearStats,
  LegendaryAspectId,
  MaterialId,
  Rarity,
  RuneId,
  SpecialItemId,
  WeaponType,
} from './ItemTypes';

let itemSeq = 1;

function makeId(prefix = 'g'): string {
  return `${prefix}_${Date.now().toString(36)}_${(itemSeq++).toString(36)}`;
}

function pick<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

export function isWeaponSlot(slot: EquipSlot): boolean {
  return slot === 'mainHand' || slot === 'offHand';
}

/**
 * Pure helper scaling loot rarity weights with dungeon/world floor:
 * higher floors steadily lower Common share and boost Rare, Epic, and Legendary odds.
 */
export function computeFloorRarityWeights(base: Record<Rarity, number>, floor: number): Record<Rarity, number> {
  const f = Math.max(1, Math.floor(floor));
  const extra = f - 1;
  return {
    common: Math.max(14, base.common * Math.pow(0.91, extra)),
    rare: base.rare * (1 + extra * 0.14),
    epic: base.epic * (1 + extra * 0.24),
    legendary: (base.legendary ?? 0) * (1 + extra * 0.35),
  };
}

function rollRarity(weights: Record<Rarity, number>, magicFindPct = 0): Rarity {
  const mf = 1 + Math.min(0.45, Math.max(0, magicFindPct));
  const wCommon = weights.common;
  const wRare = weights.rare * mf;
  const wEpic = weights.epic * mf * 1.08;
  const wLeg = (weights.legendary ?? 0) * mf * 1.15;
  const total = wCommon + wRare + wEpic + wLeg;
  const r = Math.random() * total;
  if (r < wCommon) return 'common';
  if (r < wCommon + wRare) return 'rare';
  if (r < wCommon + wRare + wEpic) return 'epic';
  return 'legendary';
}

export function createStarterItems(weaponType: WeaponType = 'longsword'): { mainHand: GearItem; armor: GearItem } {
  const arch = WEAPON_ARCHETYPES[weaponType] ?? WEAPON_ARCHETYPES.longsword;
  return {
    mainHand: {
      id: makeId('st'),
      name: arch.names.common[0] ?? 'Iron Longsword',
      slot: 'mainHand',
      rarity: 'common',
      floor: 1,
      upgradeLevel: 0,
      oreSpent: 0,
      weaponType,
      element: 'physical',
      stats: { atk: Math.max(8, Math.round(10 * arch.damageMult)) },
    },
    armor: {
      id: makeId('st'),
      name: 'Starter Coat',
      slot: 'armor',
      rarity: 'common',
      floor: 1,
      upgradeLevel: 0,
      oreSpent: 0,
      stats: { maxHp: 20, maxGuard: 10 },
    },
  };
}

export function createBasicWeapon(weaponType: WeaponType, floor: number): GearItem {
  const safeFloor = Math.max(1, floor);
  const rec = ITEMS_CONFIG.basicWeaponRecipes.find((r) => r.weaponType === weaponType) ?? ITEMS_CONFIG.basicWeaponRecipes[0];
  const scale = 1 + (safeFloor - 1) * ITEMS_CONFIG.floorScalePerFloor;
  const stats: GearStats = { atk: Math.round(rec.baseAtk * scale) };
  if (rec.bonusCrit) stats.critChance = rec.bonusCrit;
  if (rec.bonusCdr) stats.cdr = rec.bonusCdr;
  return {
    id: makeId('bw'),
    name: rec.name,
    slot: rec.slot,
    rarity: safeFloor >= 2 ? 'rare' : 'common',
    floor: safeFloor,
    upgradeLevel: 0,
    oreSpent: 0,
    weaponType: rec.weaponType,
    element: WEAPON_ARCHETYPES[rec.weaponType].defaultElement,
    hasSocket: safeFloor >= 2,
    stats,
  };
}

export function createSpecialItem(specialId: SpecialItemId, floor: number): GearItem {
  const rec = ITEMS_CONFIG.specialRecipes.find((r) => r.id === specialId)!;
  return {
    id: makeId('sp'),
    name: rec.name,
    slot: rec.slot,
    rarity: 'epic',
    floor: Math.max(1, floor),
    upgradeLevel: 0,
    oreSpent: 0,
    weaponType: rec.weaponType,
    element: rec.element ?? (rec.weaponType ? WEAPON_ARCHETYPES[rec.weaponType].defaultElement : undefined),
    aspectId: rec.aspectId,
    hasSocket: true,
    stats: { ...rec.stats },
    specialId,
  };
}

export function rollSubStatsForSlot(slot: EquipSlot, rarity: Rarity, floor: number): GearStats {
  const meta = RARITY_META[rarity];
  const scale = (1 + (Math.max(1, floor) - 1) * ITEMS_CONFIG.floorScalePerFloor) * meta.mult;
  const stats: GearStats = {};

  if (slot === 'armor') {
    stats.maxHp = Math.round((ITEMS_CONFIG.baseArmorHp + Math.random() * 10) * scale);
    stats.maxGuard = Math.round((10 + Math.random() * 8) * scale * 0.7);
  } else if (slot === 'helm') {
    stats.maxHp = Math.round((ITEMS_CONFIG.baseHelmHp + Math.random() * 8) * scale);
    stats.maxGuard = Math.round((8 + Math.random() * 8) * scale * 0.65);
  } else if (slot === 'boots') {
    stats.maxHp = Math.round((ITEMS_CONFIG.baseBootsHp + Math.random() * 6) * scale);
    stats.moveSpeedPct = Number(((0.06 + Math.random() * 0.06) * meta.mult).toFixed(2));
  } else if (slot === 'ring') {
    stats.atk = Math.round((4 + Math.random() * 4) * scale);
    stats.critChance = Number(((0.03 + Math.random() * 0.04) * meta.mult).toFixed(2));
  } else if (slot === 'amulet') {
    stats.atk = Math.round((5 + Math.random() * 4) * scale);
    stats.cdr = Number(((0.04 + Math.random() * 0.04) * meta.mult).toFixed(2));
  } else {
    stats.atk = Math.round((ITEMS_CONFIG.baseSwordAtk + Math.random() * 5) * scale);
  }

  const subPool: Array<'critChance' | 'maxGuard' | 'cdr' | 'lifesteal' | 'moveSpeedPct' | 'attackSpeedPct' | 'thorns' | 'parryBonusMs'> =
    isWeaponSlot(slot)
      ? ['critChance', 'cdr', 'lifesteal', 'attackSpeedPct', 'maxGuard']
      : slot === 'boots'
        ? ['cdr', 'maxGuard', 'parryBonusMs', 'attackSpeedPct', 'thorns']
        : slot === 'ring' || slot === 'amulet'
          ? ['lifesteal', 'attackSpeedPct', 'moveSpeedPct', 'critChance', 'cdr', 'parryBonusMs']
          : ['maxGuard', 'thorns', 'parryBonusMs', 'cdr', 'lifesteal'];

  for (let i = 0; i < meta.subStatCount && subPool.length > 0; i += 1) {
    const idx = Math.floor(Math.random() * subPool.length);
    const stat = subPool.splice(idx, 1)[0];
    if (stat === 'critChance' && !stats.critChance) stats.critChance = Number(((0.04 + Math.random() * 0.04) * meta.mult).toFixed(2));
    else if (stat === 'maxGuard' && !stats.maxGuard) stats.maxGuard = Math.round((12 + Math.random() * 12) * scale * 0.7);
    else if (stat === 'cdr' && !stats.cdr) stats.cdr = Number(((0.04 + Math.random() * 0.04) * meta.mult).toFixed(2));
    else if (stat === 'lifesteal') stats.lifesteal = Number(((0.02 + Math.random() * 0.025) * meta.mult).toFixed(3));
    else if (stat === 'moveSpeedPct' && !stats.moveSpeedPct) stats.moveSpeedPct = Number(((0.04 + Math.random() * 0.04) * meta.mult).toFixed(2));
    else if (stat === 'attackSpeedPct') stats.attackSpeedPct = Number(((0.05 + Math.random() * 0.05) * meta.mult).toFixed(2));
    else if (stat === 'thorns') stats.thorns = Number(((0.12 + Math.random() * 0.1) * meta.mult).toFixed(2));
    else if (stat === 'parryBonusMs') stats.parryBonusMs = Math.round(18 + Math.random() * 24 * meta.mult);
  }

  return stats;
}

function rollRandomSlot(): EquipSlot {
  const r = Math.random();
  if (r < 0.36) return 'mainHand';
  if (r < 0.48) return 'offHand';
  if (r < 0.62) return 'armor';
  if (r < 0.73) return 'helm';
  if (r < 0.83) return 'boots';
  if (r < 0.92) return 'ring';
  return 'amulet';
}

export function rollGearItem(
  floor: number,
  forcedRarity?: Rarity,
  forcedSlot?: EquipSlot,
  forcedWeaponType?: WeaponType,
  magicFindPct = 0,
): GearItem {
  const safeFloor = Math.max(1, floor);
  const rarity =
    forcedRarity ??
    rollRarity(computeFloorRarityWeights({ common: 60, rare: 28, epic: 9, legendary: 3 }, safeFloor), magicFindPct);
  const slot: EquipSlot = forcedSlot ?? rollRandomSlot();

  const stats = rollSubStatsForSlot(slot, rarity, safeFloor);
  let weaponType: WeaponType | undefined;
  let element: ElementType | undefined;
  let name: string;

  if (isWeaponSlot(slot)) {
    weaponType = forcedWeaponType ?? pick(ALL_WEAPON_TYPES);
    const arch = WEAPON_ARCHETYPES[weaponType];
    if (stats.atk) stats.atk = Math.round(stats.atk * (0.88 + arch.damageMult * 0.14));
    name = pick(arch.names[rarity]);
    const nonPhys: readonly ElementType[] = ['fire', 'ice', 'lightning', 'shadow', 'holy'];
    element =
      rarity === 'common'
        ? (Math.random() < 0.35 ? arch.defaultElement : 'physical')
        : rarity === 'rare'
          ? (Math.random() < 0.65 ? arch.defaultElement : pick(nonPhys))
          : (Math.random() < 0.45 ? arch.defaultElement : pick(nonPhys));
  } else if (slot === 'armor') {
    name = pick(ITEMS_CONFIG.armorNames[rarity]);
  } else if (slot === 'helm') {
    name = pick(ITEMS_CONFIG.helmNames[rarity]);
  } else if (slot === 'boots') {
    name = pick(ITEMS_CONFIG.bootsNames[rarity]);
  } else if (slot === 'ring') {
    name = pick(ITEMS_CONFIG.ringNames[rarity]);
  } else {
    name = pick(ITEMS_CONFIG.amuletNames[rarity]);
  }

  const aspectId: LegendaryAspectId | undefined =
    rarity === 'legendary' || (rarity === 'epic' && Math.random() < 0.18) ? pick(ALL_ASPECT_IDS) : undefined;
  const hasSocket =
    rarity === 'legendary' || (rarity === 'epic' && Math.random() < 0.7) || (rarity === 'rare' && Math.random() < 0.25);

  return {
    id: makeId(),
    name,
    slot,
    rarity,
    floor: safeFloor,
    upgradeLevel: 0,
    oreSpent: 0,
    weaponType,
    element,
    aspectId,
    hasSocket,
    socketRune: null,
    stats,
  };
}

export interface RolledDrop {
  materials: Array<{ id: MaterialId; qty: number }>;
  gear?: GearItem;
  rune?: RuneId;
}

export function rollEnemyDrops(
  kind: EnemyKind | 'elite',
  floor: number,
  allowBossCore = true,
  magicFindPct = 0,
): RolledDrop {
  const table = ITEMS_CONFIG.dropRates[kind];
  const materials: Array<{ id: MaterialId; qty: number }> = [];

  if (table.fangChance && Math.random() < table.fangChance) {
    const min = table.fangMin ?? 1;
    const max = table.fangMax ?? min;
    materials.push({ id: 'monster_fang', qty: min + Math.floor(Math.random() * (max - min + 1)) });
  }
  if (table.crystalChance && Math.random() < table.crystalChance) {
    materials.push({ id: 'crystal_shard', qty: 1 });
  }
  if (table.crystal) {
    materials.push({ id: 'crystal_shard', qty: table.crystal });
  }
  if (table.bossCore && allowBossCore) {
    materials.push({ id: 'boss_core', qty: table.bossCore });
  }
  if (Math.random() < 0.16) {
    materials.push({ id: 'healing_herb', qty: 1 });
  }

  const gearChance = Math.min(0.75, table.gearChance * (1 + Math.min(0.35, magicFindPct) * 0.4 + Math.max(0, floor - 1) * 0.03));
  const floorWeights = computeFloorRarityWeights(table.weights, floor);
  const gear = Math.random() < gearChance ? rollGearItem(floor, rollRarity(floorWeights, magicFindPct), undefined, undefined, magicFindPct) : undefined;
  const runeChance = kind === 'elite' ? 0.25 : kind === 'shield' ? 0.05 : 0.02;
  const rune = Math.random() < runeChance * (1 + Math.min(0.35, magicFindPct) * 0.4) ? pick(ALL_RUNE_IDS) : undefined;

  return { materials, gear, rune };
}
