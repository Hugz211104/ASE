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
  MaterialId,
  Rarity,
  RuneBag,
  RuneId,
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

export const MAX_ITEM_STARS = 5;
export const UNLOCK_SOCKET_COST: Partial<Record<MaterialId, number>> = { crystal_shard: 2, iron_ore: 2 };
export const CRAFT_RUNE_COST: Partial<Record<MaterialId, number>> = { crystal_shard: 3, iron_ore: 2 };

export function getUpgradeSuccessRate(upgradeLevel: number, pityBonus = 0): number {
  const base =
    upgradeLevel < 3 ? 1
    : upgradeLevel === 3 ? 0.8
    : upgradeLevel === 4 ? 0.7
    : upgradeLevel === 5 ? 0.6
    : upgradeLevel === 6 ? 0.5
    : upgradeLevel === 7 ? 0.4
    : 0.3;
  return Math.min(1, Number((base + pityBonus).toFixed(2)));
}

export function getFusionKey(item: GearItem): string {
  return `${item.slot}|${item.name.trim().toLowerCase()}|${item.rarity}|${item.weaponType ?? ''}`;
}

export interface FusionGroup {
  readonly key: string;
  readonly target: GearItem;
  readonly targetEquippedSlot?: EquipSlot;
  readonly totalCount: number;
  readonly canFuse: boolean;
}

export function listFusionGroups(host: Pick<CraftingHost, 'equipped' | 'bag'>): FusionGroup[] {
  const map = new Map<string, { target: GearItem; targetEquippedSlot?: EquipSlot; items: GearItem[] }>();
  const addItem = (item: GearItem, eqSlot?: EquipSlot): void => {
    const key = getFusionKey(item);
    const cur = map.get(key);
    if (!cur) {
      map.set(key, { target: item, targetEquippedSlot: eqSlot, items: [item] });
      return;
    }
    cur.items.push(item);
    if (!cur.targetEquippedSlot && eqSlot) {
      cur.target = item;
      cur.targetEquippedSlot = eqSlot;
    } else if (!cur.targetEquippedSlot && !eqSlot && item.upgradeLevel > cur.target.upgradeLevel) {
      cur.target = item;
    }
  };
  for (const [slot, it] of Object.entries(host.equipped) as Array<[EquipSlot, GearItem | null | undefined]>) {
    if (it) addItem(it, slot);
  }
  for (const it of host.bag) addItem(it);

  const out: FusionGroup[] = [];
  for (const [key, g] of map.entries()) {
    if (g.items.length < 2) continue;
    const stars = g.target.stars ?? 0;
    out.push({
      key,
      target: g.target,
      targetEquippedSlot: g.targetEquippedSlot,
      totalCount: g.items.length,
      canFuse: g.items.length >= 3 && stars < MAX_ITEM_STARS,
    });
  }
  out.sort((a, b) => Number(b.canFuse) - Number(a.canFuse) || b.totalCount - a.totalCount);
  return out;
}

export function fuseThreeItemsForStar(
  host: CraftingHost,
  fusionKey: string,
): { ok: boolean; newStars?: number; itemName?: string; runesReturned?: number; reason?: string } {
  const group = listFusionGroups(host).find((g) => g.key === fusionKey);
  if (!group) return { ok: false, reason: 'Cần đủ 3 trang bị giống nhau!' };
  if (group.totalCount < 3) return { ok: false, reason: `Chưa đủ 3 món (hiện có ${group.totalCount}/3)` };
  const target = group.target;
  if ((target.stars ?? 0) >= MAX_ITEM_STARS) return { ok: false, reason: `Đã đạt tối đa ${MAX_ITEM_STARS}★!` };

  // Consume exactly 2 matching copies from bag (never consume the target item itself)
  const fodderIds: string[] = [];
  let runesReturned = 0;
  for (const b of host.bag) {
    if (b.id === target.id) continue;
    if (getFusionKey(b) === fusionKey) {
      fodderIds.push(b.id);
      if (b.socketRune) {
        host.runes[b.socketRune] = (host.runes[b.socketRune] ?? 0) + 1;
        runesReturned += 1;
      }
      target.oreSpent += b.oreSpent;
      if (fodderIds.length === 2) break;
    }
  }
  if (fodderIds.length < 2) return { ok: false, reason: 'Cần ít nhất 2 bản sao nằm trong Túi Đồ!' };
  const removeSet = new Set(fodderIds);
  host.bag = host.bag.filter((b) => !removeSet.has(b.id));
  target.stars = (target.stars ?? 0) + 1;
  host.commitChange(true);
  return { ok: true, newStars: target.stars, itemName: target.name, runesReturned };
}

export function unlockSocketOnEquipped(host: CraftingHost, slot: EquipSlot): { ok: boolean; reason?: string } {
  const item = host.equipped[slot];
  if (!item) return { ok: false, reason: 'Chưa mặc trang bị ở ô này!' };
  if (item.hasSocket) return { ok: false, reason: 'Trang bị đã có lỗ khảm ngọc!' };
  if (!host.consumeMaterials(UNLOCK_SOCKET_COST)) return { ok: false, reason: 'Thiếu 2 Mảnh Pha Lê + 2 Quặng Sắt!' };
  item.hasSocket = true;
  host.commitChange(true);
  return { ok: true };
}

export function craftRuneItem(host: CraftingHost, runeId: RuneId): { ok: boolean; reason?: string } {
  if (!host.consumeMaterials(CRAFT_RUNE_COST)) return { ok: false, reason: 'Thiếu 3 Mảnh Pha Lê + 2 Quặng Sắt!' };
  host.runes[runeId] = (host.runes[runeId] ?? 0) + 1;
  host.commitChange(true);
  return { ok: true };
}

export function upgradeEquippedItem(
  host: CraftingHost,
  slot: EquipSlot,
  rng: () => number = Math.random,
): { ok: boolean; newLevel?: number; failed?: boolean; chancePct?: number; pityPct?: number; reason?: string } {
  const item = host.equipped[slot];
  if (!item) return { ok: false, reason: 'Slot empty' };
  if (item.upgradeLevel >= ITEMS_CONFIG.maxUpgradeLevel) return { ok: false, reason: 'Max level +10' };
  const cost = getUpgradeCost(item.upgradeLevel);
  if (!host.consumeMaterials(cost)) return { ok: false, reason: 'Not enough materials' };
  item.oreSpent += cost.iron_ore ?? 0;

  const chance = getUpgradeSuccessRate(item.upgradeLevel, item.upgradePity ?? 0);
  if (rng() <= chance) {
    item.upgradeLevel += 1;
    item.upgradePity = 0;
    host.commitChange(true);
    return { ok: true, newLevel: item.upgradeLevel, chancePct: Math.round(chance * 100), pityPct: 0 };
  }

  // Safe failure: never breaks or downgrades item; builds guaranteed pity bonus!
  const step = item.upgradeLevel >= 6 ? 0.25 : 0.2;
  item.upgradePity = Math.min(1, Number(((item.upgradePity ?? 0) + step).toFixed(2)));
  host.commitChange(true);
  return {
    ok: false,
    failed: true,
    chancePct: Math.round(chance * 100),
    pityPct: Math.round(item.upgradePity * 100),
    reason: `Đập trượt (${Math.round(chance * 100)}%) — Không rớt cấp! Bảo hiểm +${Math.round(step * 100)}%`,
  };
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
