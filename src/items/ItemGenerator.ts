import type { EnemyKind } from '../config/constants';
import { ITEMS_CONFIG, RARITY_META } from '../config/itemsConfig';
import type { EquipSlot, GearItem, GearStats, MaterialId, Rarity, SpecialItemId } from './ItemTypes';

let itemSeq = 1;

function makeId(prefix = 'g'): string {
  return `${prefix}_${Date.now().toString(36)}_${(itemSeq++).toString(36)}`;
}

function pick<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function rollRarity(weights: Record<Rarity, number>): Rarity {
  const total = weights.common + weights.rare + weights.epic;
  const r = Math.random() * total;
  if (r < weights.common) return 'common';
  if (r < weights.common + weights.rare) return 'rare';
  return 'epic';
}

export function createStarterItems(): { mainHand: GearItem; armor: GearItem } {
  return {
    mainHand: {
      id: makeId('st'),
      name: 'Iron Longsword',
      slot: 'mainHand',
      rarity: 'common',
      floor: 1,
      upgradeLevel: 0,
      oreSpent: 0,
      stats: { atk: 10 },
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

export function createSpecialItem(
  specialId: SpecialItemId,
  floor: number,
): GearItem {
  const rec = ITEMS_CONFIG.specialRecipes.find((r) => r.id === specialId)!;
  return {
    id: makeId('sp'),
    name: rec.name,
    slot: rec.slot,
    rarity: 'epic',
    floor: Math.max(1, floor),
    upgradeLevel: 0,
    oreSpent: 0,
    stats: { ...rec.stats },
    specialId,
  };
}

export function rollGearItem(
  floor: number,
  forcedRarity?: Rarity,
  forcedSlot?: EquipSlot,
): GearItem {
  const safeFloor = Math.max(1, floor);
  const rarity = forcedRarity ?? rollRarity({ common: 65, rare: 28, epic: 7 });
  const slot: EquipSlot =
    forcedSlot ?? (Math.random() < 0.36 ? 'armor' : Math.random() < 0.65 ? 'mainHand' : 'offHand');

  const meta = RARITY_META[rarity];
  const scale = (1 + (safeFloor - 1) * ITEMS_CONFIG.floorScalePerFloor) * meta.mult;
  const stats: GearStats = {};

  if (slot === 'armor') {
    stats.maxHp = Math.round((ITEMS_CONFIG.baseArmorHp + Math.random() * 10) * scale);
  } else {
    stats.atk = Math.round((ITEMS_CONFIG.baseSwordAtk + Math.random() * 5) * scale);
  }

  const subPool: Array<'critChance' | 'maxGuard' | 'cdr'> = ['critChance', 'maxGuard', 'cdr'];
  for (let i = 0; i < meta.subStatCount && subPool.length > 0; i += 1) {
    const idx = Math.floor(Math.random() * subPool.length);
    const stat = subPool.splice(idx, 1)[0];
    if (stat === 'critChance') stats.critChance = Number(((0.04 + Math.random() * 0.05) * meta.mult).toFixed(2));
    else if (stat === 'maxGuard') stats.maxGuard = Math.round((12 + Math.random() * 12) * scale * 0.7);
    else stats.cdr = Number(((0.04 + Math.random() * 0.04) * meta.mult).toFixed(2));
  }

  const namePool = slot === 'armor' ? ITEMS_CONFIG.armorNames[rarity] : ITEMS_CONFIG.swordNames[rarity];
  return {
    id: makeId(),
    name: pick(namePool),
    slot,
    rarity,
    floor: safeFloor,
    upgradeLevel: 0,
    oreSpent: 0,
    stats,
  };
}

export interface RolledDrop {
  materials: Array<{ id: MaterialId; qty: number }>;
  gear?: GearItem;
}

export function rollEnemyDrops(kind: EnemyKind | 'elite', floor: number, allowBossCore = true): RolledDrop {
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

  const gear = Math.random() < table.gearChance ? rollGearItem(floor, rollRarity(table.weights)) : undefined;
  return { materials, gear };
}
