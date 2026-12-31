import { ALL_ASPECT_IDS, ORB_COSTS } from '../config/arpgConfig';
import { BALANCE } from '../config/balance';
import { getUpgradeCost, ITEMS_CONFIG, RARITY_META } from '../config/itemsConfig';
import { EventBus } from '../core/EventBus';
import { createBasicWeapon, createSpecialItem, rollSubStatsForSlot } from './ItemGenerator';
import type {
  EquipSlot,
  EquippedGear,
  GearItem,
  MaterialBag,
  Rarity,
  RuneBag,
  SpecialItemId,
  WeaponType,
} from './ItemTypes';

export interface CraftingHost {
  currentFloor: number;
  dualBladesUnlocked: boolean;
  potions: number;
  equipped: EquippedGear;
  bag: GearItem[];
  stashedMaterials: MaterialBag;
  runes: RuneBag;
  consumeMaterials(cost: Partial<MaterialBag>): boolean;
  commitChange(persist?: boolean): void;
}

export function salvageItemFromBag(host: CraftingHost, itemId: string): { ore: number; crystal: number } | null {
  const idx = host.bag.findIndex((i) => i.id === itemId);
  if (idx === -1) return null;
  const item = host.bag.splice(idx, 1)[0];
  if (item.socketRune) {
    host.runes[item.socketRune] = (host.runes[item.socketRune] ?? 0) + 1;
  }
  const meta = RARITY_META[item.rarity];
  const ore = meta.salvageOre + Math.floor(item.oreSpent * ITEMS_CONFIG.salvageRefundRatio);
  const crystal = meta.salvageCrystal;
  host.stashedMaterials.iron_ore += ore;
  host.stashedMaterials.crystal_shard += crystal;
  host.commitChange(true);
  return { ore, crystal };
}

export function salvageBatchFromBag(
  host: CraftingHost,
  itemIds: readonly string[],
): { count: number; ore: number; crystal: number; runesReturned: number } {
  if (itemIds.length === 0) return { count: 0, ore: 0, crystal: 0, runesReturned: 0 };
  const idSet = new Set<string>(itemIds);
  let count = 0;
  let ore = 0;
  let crystal = 0;
  let runesReturned = 0;
  for (let i = host.bag.length - 1; i >= 0; i -= 1) {
    if (!idSet.has(host.bag[i].id)) continue;
    const item = host.bag.splice(i, 1)[0];
    if (item.socketRune) {
      host.runes[item.socketRune] = (host.runes[item.socketRune] ?? 0) + 1;
      runesReturned += 1;
    }
    const meta = RARITY_META[item.rarity];
    ore += meta.salvageOre + Math.floor(item.oreSpent * ITEMS_CONFIG.salvageRefundRatio);
    crystal += meta.salvageCrystal;
    count += 1;
  }
  if (count > 0) {
    host.stashedMaterials.iron_ore += ore;
    host.stashedMaterials.crystal_shard += crystal;
    host.commitChange(true);
  }
  return { count, ore, crystal, runesReturned };
}

export function upgradeEquippedItem(host: CraftingHost, slot: EquipSlot): { ok: boolean; newLevel?: number; reason?: string } {
  const item = host.equipped[slot];
  if (!item) return { ok: false, reason: 'Slot empty' };
  if (item.upgradeLevel >= ITEMS_CONFIG.maxUpgradeLevel) return { ok: false, reason: 'Max level +10' };
  const cost = getUpgradeCost(item.upgradeLevel);
  if (!host.consumeMaterials(cost)) return { ok: false, reason: 'Not enough materials' };
  item.oreSpent += cost.iron_ore ?? 0;
  item.upgradeLevel += 1;
  host.commitChange(true);
  return { ok: true, newLevel: item.upgradeLevel };
}

export function chaosReforgeItem(host: CraftingHost, slot: EquipSlot): { ok: boolean; reason?: string } {
  const item = host.equipped[slot];
  if (!item) return { ok: false, reason: 'Slot empty' };
  if (item.corrupted) return { ok: false, reason: 'Vật phẩm đã Tha Hóa — không thể tẩy!' };
  if (!host.consumeMaterials(ORB_COSTS.chaosReforge)) return { ok: false, reason: 'Thiếu nguyên liệu!' };
  item.stats = rollSubStatsForSlot(item.slot, item.rarity, item.floor);
  if (item.rarity === 'legendary' || item.aspectId) {
    item.aspectId = ALL_ASPECT_IDS[Math.floor(Math.random() * ALL_ASPECT_IDS.length)];
  }
  host.commitChange(true);
  return { ok: true };
}

export function exaltedPromoteItem(host: CraftingHost, slot: EquipSlot): { ok: boolean; newRarity?: Rarity; reason?: string } {
  const item = host.equipped[slot];
  if (!item) return { ok: false, reason: 'Slot empty' };
  if (item.corrupted) return { ok: false, reason: 'Vật phẩm đã Tha Hóa!' };
  const order: Rarity[] = ['common', 'rare', 'epic', 'legendary'];
  const idx = order.indexOf(item.rarity);
  if (idx < 0 || idx >= order.length - 1) return { ok: false, reason: 'Đã đạt phẩm HUYỀN THOẠI!' };
  if (!host.consumeMaterials(ORB_COSTS.exaltedPromote)) return { ok: false, reason: 'Thiếu nguyên liệu!' };

  const nextRarity = order[idx + 1];
  const ratio = RARITY_META[nextRarity].mult / RARITY_META[item.rarity].mult;
  item.rarity = nextRarity;
  if (item.stats.atk) item.stats.atk = Math.round(item.stats.atk * ratio);
  if (item.stats.maxHp) item.stats.maxHp = Math.round(item.stats.maxHp * ratio);
  if (item.stats.maxGuard) item.stats.maxGuard = Math.round(item.stats.maxGuard * ratio);
  const extra = rollSubStatsForSlot(item.slot, nextRarity, item.floor);
  for (const [k, v] of Object.entries(extra)) {
    if ((item.stats as Record<string, number | undefined>)[k] === undefined && v !== undefined) {
      (item.stats as Record<string, number | undefined>)[k] = v;
    }
  }
  item.hasSocket = true;
  if (nextRarity === 'legendary' && !item.aspectId) {
    item.aspectId = ALL_ASPECT_IDS[Math.floor(Math.random() * ALL_ASPECT_IDS.length)];
  }
  host.commitChange(true);
  return { ok: true, newRarity: nextRarity };
}

export function vaalCorruptItem(
  host: CraftingHost,
  slot: EquipSlot,
): { ok: boolean; outcome?: 'ascended' | 'overcharged' | 'scrambled'; reason?: string } {
  const item = host.equipped[slot];
  if (!item) return { ok: false, reason: 'Slot empty' };
  if (item.corrupted) return { ok: false, reason: 'Vật phẩm đã Tha Hóa rồi!' };
  if (!host.consumeMaterials(ORB_COSTS.vaalCorrupt)) return { ok: false, reason: 'Thiếu nguyên liệu!' };

  item.corrupted = true;
  const roll = Math.random();
  let outcome: 'ascended' | 'overcharged' | 'scrambled';
  if (roll < 0.45) {
    outcome = 'ascended';
    if (item.stats.atk) item.stats.atk = Math.round(item.stats.atk * 1.24);
    if (item.stats.maxHp) item.stats.maxHp = Math.round(item.stats.maxHp * 1.24);
    if (item.stats.maxGuard) item.stats.maxGuard = Math.round(item.stats.maxGuard * 1.2);
    item.stats.critChance = Number(((item.stats.critChance ?? 0) + 0.06).toFixed(2));
    item.hasSocket = true;
    if (!item.aspectId) item.aspectId = ALL_ASPECT_IDS[Math.floor(Math.random() * ALL_ASPECT_IDS.length)];
  } else if (roll < 0.8) {
    outcome = 'overcharged';
    item.upgradeLevel = Math.min(ITEMS_CONFIG.maxUpgradeLevel, item.upgradeLevel + 2);
    item.hasSocket = true;
  } else {
    outcome = 'scrambled';
    item.stats = rollSubStatsForSlot(item.slot, item.rarity, item.floor);
  }
  host.commitChange(true);
  return { ok: true, outcome };
}

export function forgeBasicWeaponItem(host: CraftingHost, weaponType: WeaponType): { ok: boolean; item?: GearItem; reason?: string } {
  const rec = ITEMS_CONFIG.basicWeaponRecipes.find((r) => r.weaponType === weaponType);
  if (!rec) return { ok: false, reason: 'Unknown weapon blueprint' };
  if (host.bag.length >= ITEMS_CONFIG.maxBagSize) return { ok: false, reason: 'Bag full (30/30)' };
  if (!host.consumeMaterials(rec.cost)) return { ok: false, reason: 'Not enough materials' };
  const item = createBasicWeapon(weaponType, host.currentFloor);
  host.bag.push(item);
  host.commitChange(true);
  return { ok: true, item };
}

export function forgeSpecialItem(host: CraftingHost, specialId: SpecialItemId): { ok: boolean; item?: GearItem; reason?: string } {
  const rec = ITEMS_CONFIG.specialRecipes.find((r) => r.id === specialId);
  if (!rec) return { ok: false, reason: 'Unknown recipe' };
  if (host.bag.length >= ITEMS_CONFIG.maxBagSize) return { ok: false, reason: 'Bag full (30/30)' };
  if (!host.consumeMaterials(rec.cost)) return { ok: false, reason: 'Not enough materials' };
  const item = createSpecialItem(specialId, host.currentFloor);
  if (specialId === 'azure_edge' && !host.dualBladesUnlocked) {
    host.dualBladesUnlocked = true;
    EventBus.emit('ui:toast', { message: 'DUAL BLADES SLOT UNLOCKED!', color: '#4cc9f0' });
  }
  host.bag.push(item);
  host.commitChange(true);
  return { ok: true, item };
}

export function brewPotionItem(host: CraftingHost): { ok: boolean; reason?: string } {
  if (host.potions >= BALANCE.potion.maxCount) return { ok: false, reason: 'Potions full (5/5)' };
  if (!host.consumeMaterials(ITEMS_CONFIG.alchemy.cost)) return { ok: false, reason: 'Not enough materials' };
  host.potions += 1;
  host.commitChange(true);
  return { ok: true };
}
