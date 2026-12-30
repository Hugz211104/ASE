import { BALANCE } from '../config/balance';
import { getUpgradeCost, ITEMS_CONFIG, MATERIAL_META, RARITY_META } from '../config/itemsConfig';
import { ALL_WEAPON_TYPES, inferWeaponType } from '../config/weaponsConfig';
import { EventBus } from '../core/EventBus';
import { createBasicWeapon, createSpecialItem, createStarterItems } from './ItemGenerator';
import {
  ALL_MATERIALS,
  emptyMaterialBag,
  type ComputedStats,
  type EquipSlot,
  type EquippedGear,
  type GearItem,
  type MaterialBag,
  type MaterialId,
  type Rarity,
  type SaveSnapshot,
  type SpecialItemId,
  type WeaponType,
} from './ItemTypes';
import { computePlayerStats } from './StatCalculator';

const VALID_SLOTS = new Set<string>(['mainHand', 'offHand', 'armor']);
const VALID_RARITIES = new Set<string>(['common', 'rare', 'epic']);
const VALID_WEAPON_TYPES = new Set<string>(ALL_WEAPON_TYPES);
const LEGACY_SPECIAL_MAP: Record<string, { id: SpecialItemId; name: string }> = {
  elucidator: { id: 'obsidian_fang', name: 'Obsidian Fang' },
  dark_repulser: { id: 'azure_edge', name: 'Azure Edge' },
  blackwyrm_coat: { id: 'shadowscale_coat', name: 'Shadowscale Coat' },
};
const LEGACY_NAME_MAP: Record<string, string> = {
  'Anneal Blade': 'Iron Longsword',
  'Aincrad Blade': 'Spire Blade',
};

function sanitizeGearItem(raw: unknown): GearItem | null {
  if (!raw || typeof raw !== 'object') return null;
  const o = raw as Record<string, unknown>;
  if (typeof o.id !== 'string' || !o.id || typeof o.name !== 'string' || !o.name) return null;
  if (typeof o.slot !== 'string' || !VALID_SLOTS.has(o.slot)) return null;
  if (typeof o.rarity !== 'string' || !VALID_RARITIES.has(o.rarity)) return null;
  if (!o.stats || typeof o.stats !== 'object' || Array.isArray(o.stats)) return null;
  const legacy = typeof o.specialId === 'string' ? LEGACY_SPECIAL_MAP[o.specialId] : undefined;
  const cleanName = legacy ? legacy.name : (LEGACY_NAME_MAP[o.name] ?? o.name);
  const specialId = legacy ? legacy.id : (o.specialId as SpecialItemId | undefined);
  const slot = o.slot as EquipSlot;
  const weaponType: WeaponType | undefined =
    slot === 'armor'
      ? undefined
      : typeof o.weaponType === 'string' && VALID_WEAPON_TYPES.has(o.weaponType)
        ? (o.weaponType as WeaponType)
        : inferWeaponType(cleanName, specialId);

  return {
    id: o.id,
    name: cleanName,
    slot,
    rarity: o.rarity as Rarity,
    floor: Math.max(1, Number(o.floor) || 1),
    upgradeLevel: Math.max(0, Math.min(ITEMS_CONFIG.maxUpgradeLevel, Math.floor(Number(o.upgradeLevel) || 0))),
    oreSpent: Math.max(0, Math.floor(Number(o.oreSpent) || 0)),
    weaponType,
    stats: { ...(o.stats as GearItem['stats']) },
    specialId,
  };
}

class InventoryStore {
  currentFloor = 1;
  maxUnlockedFloor = 1;
  dualBladesUnlocked = false;
  potions: number = BALANCE.potion.startCount;
  equipped: EquippedGear = { mainHand: null, offHand: null, armor: null };
  bag: GearItem[] = [];
  stashedMaterials: MaterialBag = emptyMaterialBag();
  tripMaterials: MaterialBag = emptyMaterialBag();
  openedChests = new Set<string>();
  eliteCoreClaimedFloors = new Set<number>();
  bestFloor = 1;
  totalKills = 0;

  private onPersist?: () => void;

  setPersistCallback(fn: () => void): void { this.onPersist = fn; }

  initNewGame(): void {
    const starter = createStarterItems();
    this.currentFloor = 1; this.maxUnlockedFloor = 1; this.dualBladesUnlocked = false;
    this.potions = BALANCE.potion.startCount;
    this.equipped = { mainHand: starter.mainHand, offHand: null, armor: starter.armor };
    this.bag = []; this.stashedMaterials = emptyMaterialBag(); this.tripMaterials = emptyMaterialBag();
    this.openedChests.clear(); this.eliteCoreClaimedFloors.clear();
    this.bestFloor = 1; this.totalKills = 0;
    this.emitChanged();
  }

  loadSnapshot(snap: SaveSnapshot): boolean {
    const starter = createStarterItems();
    const mainHand = sanitizeGearItem(snap.equipped?.mainHand);
    const offHand = sanitizeGearItem(snap.equipped?.offHand);
    const armor = sanitizeGearItem(snap.equipped?.armor);
    const hadCorrupt = Boolean(
      (snap.equipped?.mainHand && !mainHand) || (snap.equipped?.offHand && !offHand) || (snap.equipped?.armor && !armor),
    );
    const rawBag = Array.isArray(snap.bag) ? snap.bag : [];
    const cleanBag = rawBag.map(sanitizeGearItem).filter((x): x is GearItem => x !== null).slice(0, ITEMS_CONFIG.maxBagSize);

    this.currentFloor = Math.max(1, Number(snap.currentFloor) || 1);
    this.maxUnlockedFloor = Math.max(1, Number(snap.maxUnlockedFloor) || 1);
    this.dualBladesUnlocked = Boolean(snap.dualBladesUnlocked);
    this.potions = Math.max(0, Math.min(BALANCE.potion.maxCount, Number(snap.potions ?? BALANCE.potion.startCount) || 0));
    this.equipped = {
      mainHand: mainHand ?? starter.mainHand,
      offHand: this.dualBladesUnlocked ? offHand : null,
      armor: armor ?? starter.armor,
    };
    this.bag = cleanBag;
    this.stashedMaterials = emptyMaterialBag();
    for (const id of ALL_MATERIALS) {
      this.stashedMaterials[id] = Math.max(0, Math.floor(Number(snap.stashedMaterials?.[id]) || 0));
    }
    this.tripMaterials = emptyMaterialBag();
    this.openedChests = new Set(Array.isArray(snap.openedChests) ? snap.openedChests.filter((k) => typeof k === 'string') : []);
    this.eliteCoreClaimedFloors.clear();
    this.bestFloor = Math.max(1, Number(snap.stats?.bestFloor) || 1);
    this.totalKills = Math.max(0, Number(snap.stats?.totalKills) || 0);
    this.emitChanged();
    return hadCorrupt || cleanBag.length !== rawBag.length;
  }

  toSnapshot(): SaveSnapshot {
    return {
      version: 1,
      currentFloor: this.currentFloor,
      maxUnlockedFloor: this.maxUnlockedFloor,
      dualBladesUnlocked: this.dualBladesUnlocked,
      potions: this.potions,
      equipped: this.equipped,
      bag: this.bag,
      stashedMaterials: { ...this.stashedMaterials },
      openedChests: [...this.openedChests],
      stats: { bestFloor: Math.max(this.bestFloor, this.maxUnlockedFloor), totalKills: this.totalKills },
    };
  }

  isChestOpened(floor: number, tx: number, ty: number): boolean { return this.openedChests.has(`${floor}:${tx}:${ty}`); }
  markChestOpened(floor: number, tx: number, ty: number): void { this.openedChests.add(`${floor}:${tx}:${ty}`); this.onPersist?.(); }
  clearFloorChests(floor: number): void {
    const prefix = `${floor}:`;
    for (const k of [...this.openedChests]) if (k.startsWith(prefix)) this.openedChests.delete(k);
    this.eliteCoreClaimedFloors.delete(floor);
  }
  claimEliteCore(floor: number): boolean {
    if (this.eliteCoreClaimedFloors.has(floor)) return false;
    this.eliteCoreClaimedFloors.add(floor);
    return true;
  }

  addTripMaterial(id: MaterialId, qty: number): void {
    if (qty <= 0) return;
    this.tripMaterials[id] = (this.tripMaterials[id] ?? 0) + qty;
    this.emitChanged();
  }

  stashTripMaterials(): boolean {
    let moved = false;
    for (const id of ALL_MATERIALS) {
      if (this.tripMaterials[id] > 0) { this.stashedMaterials[id] += this.tripMaterials[id]; this.tripMaterials[id] = 0; moved = true; }
    }
    if (moved) this.emitChanged();
    return moved;
  }

  loseTripMaterials(ratio: number): string {
    const lostParts: string[] = [];
    for (const id of ALL_MATERIALS) {
      const qty = this.tripMaterials[id];
      if (qty > 0) {
        const lost = Math.round(qty * ratio);
        this.tripMaterials[id] = Math.max(0, qty - lost);
        if (lost > 0) lostParts.push(`-${lost} ${MATERIAL_META[id].label}`);
      }
    }
    this.emitChanged();
    return lostParts.length > 0 ? `Lost: ${lostParts.join(', ')}` : 'No trip materials lost!';
  }

  getTotalMaterial(id: MaterialId): number { return (this.stashedMaterials[id] ?? 0) + (this.tripMaterials[id] ?? 0); }

  hasMaterials(cost: Partial<MaterialBag>): boolean {
    for (const [k, v] of Object.entries(cost)) {
      if (v && this.getTotalMaterial(k as MaterialId) < v) return false;
    }
    return true;
  }

  consumeMaterials(cost: Partial<MaterialBag>): boolean {
    if (!this.hasMaterials(cost)) return false;
    for (const [k, v] of Object.entries(cost)) {
      const id = k as MaterialId;
      let rem = v ?? 0;
      const fromStash = Math.min(this.stashedMaterials[id], rem);
      this.stashedMaterials[id] -= fromStash;
      rem -= fromStash;
      if (rem > 0) this.tripMaterials[id] = Math.max(0, this.tripMaterials[id] - rem);
    }
    this.emitChanged();
    return true;
  }

  addGearToBag(item: GearItem): boolean {
    if (this.bag.length >= ITEMS_CONFIG.maxBagSize) return false;
    this.bag.push(item); this.emitChanged(); return true;
  }

  equipFromBag(itemId: string): { ok: boolean; reason?: string } {
    const idx = this.bag.findIndex((i) => i.id === itemId);
    if (idx === -1) return { ok: false, reason: 'Item not found' };
    const item = this.bag[idx];
    if (item.slot === 'offHand' && !this.dualBladesUnlocked) return { ok: false, reason: 'Defeat Floor 1 Boss or forge Azure Edge!' };
    const prev = this.equipped[item.slot];
    this.bag.splice(idx, 1); this.equipped[item.slot] = item;
    if (prev) this.bag.push(prev);
    this.emitChanged(); this.onPersist?.();
    return { ok: true };
  }

  salvageFromBag(itemId: string): { ore: number; crystal: number } | null {
    const idx = this.bag.findIndex((i) => i.id === itemId);
    if (idx === -1) return null;
    const item = this.bag.splice(idx, 1)[0];
    const meta = RARITY_META[item.rarity];
    const ore = meta.salvageOre + Math.floor(item.oreSpent * ITEMS_CONFIG.salvageRefundRatio);
    const crystal = meta.salvageCrystal;
    this.stashedMaterials.iron_ore += ore;
    this.stashedMaterials.crystal_shard += crystal;
    this.emitChanged(); this.onPersist?.();
    return { ore, crystal };
  }

  upgradeEquipped(slot: EquipSlot): { ok: boolean; newLevel?: number; reason?: string } {
    const item = this.equipped[slot];
    if (!item) return { ok: false, reason: 'Slot empty' };
    if (item.upgradeLevel >= ITEMS_CONFIG.maxUpgradeLevel) return { ok: false, reason: 'Max level +10' };
    const cost = getUpgradeCost(item.upgradeLevel);
    if (!this.consumeMaterials(cost)) return { ok: false, reason: 'Not enough materials' };
    item.oreSpent += cost.iron_ore ?? 0;
    item.upgradeLevel += 1;
    this.emitChanged(); this.onPersist?.();
    return { ok: true, newLevel: item.upgradeLevel };
  }

  forgeBasicWeapon(weaponType: WeaponType): { ok: boolean; item?: GearItem; reason?: string } {
    const rec = ITEMS_CONFIG.basicWeaponRecipes.find((r) => r.weaponType === weaponType);
    if (!rec) return { ok: false, reason: 'Unknown weapon blueprint' };
    if (this.bag.length >= ITEMS_CONFIG.maxBagSize) return { ok: false, reason: 'Bag full (24/24)' };
    if (!this.consumeMaterials(rec.cost)) return { ok: false, reason: 'Not enough materials' };
    const item = createBasicWeapon(weaponType, this.currentFloor);
    this.bag.push(item);
    this.emitChanged();
    this.onPersist?.();
    return { ok: true, item };
  }

  forgeSpecial(specialId: SpecialItemId): { ok: boolean; item?: GearItem; reason?: string } {
    const rec = ITEMS_CONFIG.specialRecipes.find((r) => r.id === specialId);
    if (!rec) return { ok: false, reason: 'Unknown recipe' };
    if (this.bag.length >= ITEMS_CONFIG.maxBagSize) return { ok: false, reason: 'Bag full (24/24)' };
    if (!this.consumeMaterials(rec.cost)) return { ok: false, reason: 'Not enough materials' };
    const item = createSpecialItem(specialId, this.currentFloor);
    if (specialId === 'azure_edge' && !this.dualBladesUnlocked) {
      this.dualBladesUnlocked = true;
      EventBus.emit('ui:toast', { message: 'DUAL BLADES SLOT UNLOCKED!', color: '#4cc9f0' });
    }
    this.bag.push(item); this.emitChanged(); this.onPersist?.();
    return { ok: true, item };
  }

  brewPotion(): { ok: boolean; reason?: string } {
    if (this.potions >= BALANCE.potion.maxCount) return { ok: false, reason: 'Potions full (5/5)' };
    if (!this.consumeMaterials(ITEMS_CONFIG.alchemy.cost)) return { ok: false, reason: 'Not enough materials' };
    this.potions += 1; this.emitChanged(); this.onPersist?.();
    return { ok: true };
  }

  getComputedStats(): ComputedStats { return computePlayerStats(this.equipped); }
  private emitChanged(): void { EventBus.emit('inventory:changed', {}); }
}

export const InventorySystem = new InventoryStore();
