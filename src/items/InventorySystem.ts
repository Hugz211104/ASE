import { ALL_ASPECT_IDS, ALL_RUNE_IDS, ORB_COSTS, TALENT_BY_ID, TALENT_NODES, xpRequiredForLevel } from '../config/arpgConfig';
import { BALANCE } from '../config/balance';
import { ALL_ELEMENTS, type ElementType } from '../config/elementConfig';
import { getUpgradeCost, ITEMS_CONFIG, MATERIAL_META, RARITY_META } from '../config/itemsConfig';
import {
  ALL_ACTIVE_SKILLS,
  BOSS_DROP_SKILL_IDS,
  DEFAULT_EQUIPPED_SKILLS,
  MAX_SKILL_RANK,
  SKILLS_BY_ID,
  type ActiveSkillId,
  type SkillSlotKey,
} from '../config/skillsConfig';
import { ALL_WEAPON_TYPES, inferWeaponType } from '../config/weaponsConfig';
import { EventBus } from '../core/EventBus';
import { SAVE_VERSION } from '../core/SaveSystem';
import { createBasicWeapon, createSpecialItem, createStarterItems, isWeaponSlot, rollSubStatsForSlot } from './ItemGenerator';
import {
  ALL_EQUIP_SLOTS,
  ALL_MATERIALS,
  emptyMaterialBag,
  emptyRuneBag,
  type ComputedStats,
  type EquipSlot,
  type EquippedGear,
  type GearItem,
  type LegendaryAspectId,
  type MaterialBag,
  type MaterialId,
  type Rarity,
  type RuneBag,
  type RuneId,
  type SaveSnapshot,
  type SpecialItemId,
  type TalentId,
  type TalentRanks,
  type WeaponType,
} from './ItemTypes';
import { computePlayerStats } from './StatCalculator';

const VALID_SLOTS = new Set<string>(ALL_EQUIP_SLOTS);
const VALID_RARITIES = new Set<string>(['common', 'rare', 'epic', 'legendary']);
const VALID_WEAPON_TYPES = new Set<string>(ALL_WEAPON_TYPES);
const VALID_ELEMENTS = new Set<string>(ALL_ELEMENTS);
const VALID_ASPECTS = new Set<string>(ALL_ASPECT_IDS);
const VALID_RUNES = new Set<string>(ALL_RUNE_IDS);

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
  const weaponType: WeaponType | undefined = !isWeaponSlot(slot)
    ? undefined
    : typeof o.weaponType === 'string' && VALID_WEAPON_TYPES.has(o.weaponType)
      ? (o.weaponType as WeaponType)
      : inferWeaponType(cleanName, specialId);

  const aspectId = typeof o.aspectId === 'string' && VALID_ASPECTS.has(o.aspectId) ? (o.aspectId as LegendaryAspectId) : undefined;
  const socketRune = typeof o.socketRune === 'string' && VALID_RUNES.has(o.socketRune) ? (o.socketRune as RuneId) : null;
  const element = isWeaponSlot(slot) && typeof o.element === 'string' && VALID_ELEMENTS.has(o.element) ? (o.element as ElementType) : undefined;

  return {
    id: o.id,
    name: cleanName,
    slot,
    rarity: o.rarity as Rarity,
    floor: Math.max(1, Number(o.floor) || 1),
    upgradeLevel: Math.max(0, Math.min(ITEMS_CONFIG.maxUpgradeLevel, Math.floor(Number(o.upgradeLevel) || 0))),
    oreSpent: Math.max(0, Math.floor(Number(o.oreSpent) || 0)),
    weaponType,
    element,
    aspectId,
    hasSocket: Boolean(o.hasSocket || socketRune),
    socketRune,
    corrupted: Boolean(o.corrupted),
    stats: { ...(o.stats as GearItem['stats']) },
    specialId,
  };
}

class InventoryStore {
  currentFloor = 1;
  maxUnlockedFloor = 1;
  dualBladesUnlocked = false;
  potions: number = BALANCE.potion.startCount;
  equipped: EquippedGear = {
    mainHand: null,
    offHand: null,
    armor: null,
    helm: null,
    boots: null,
    ring: null,
    amulet: null,
  };
  bag: GearItem[] = [];
  stashedMaterials: MaterialBag = emptyMaterialBag();
  tripMaterials: MaterialBag = emptyMaterialBag();
  runes: RuneBag = emptyRuneBag();
  level = 1;
  xp = 0;
  talentPoints = 0;
  talents: TalentRanks = {};
  learnedSkills = new Set<ActiveSkillId>(['gale_dash', 'quad_nova', 'crimson_tempest']);
  equippedSkills: Record<SkillSlotKey, ActiveSkillId> = { ...DEFAULT_EQUIPPED_SKILLS };
  skillScrolls: Partial<Record<ActiveSkillId, number>> = {};
  skillRanks: Partial<Record<ActiveSkillId, number>> = { gale_dash: 1, quad_nova: 1, crimson_tempest: 1 };
  openedChests = new Set<string>();
  eliteCoreClaimedFloors = new Set<number>();
  bestFloor = 1;
  totalKills = 0;

  private onPersist?: () => void;

  setPersistCallback(fn: () => void): void { this.onPersist = fn; }

  initNewGame(): void {
    const starter = createStarterItems();
    this.currentFloor = 1;
    this.maxUnlockedFloor = 1;
    this.dualBladesUnlocked = false;
    this.potions = BALANCE.potion.startCount;
    this.equipped = {
      mainHand: starter.mainHand,
      offHand: null,
      armor: starter.armor,
      helm: null,
      boots: null,
      ring: null,
      amulet: null,
    };
    this.bag = [];
    this.stashedMaterials = emptyMaterialBag();
    this.tripMaterials = emptyMaterialBag();
    this.runes = emptyRuneBag();
    this.level = 1;
    this.xp = 0;
    this.talentPoints = 0;
    this.talents = {};
    this.learnedSkills = new Set<ActiveSkillId>(['gale_dash', 'quad_nova', 'crimson_tempest']);
    this.equippedSkills = { ...DEFAULT_EQUIPPED_SKILLS };
    this.skillScrolls = {};
    this.skillRanks = { gale_dash: 1, quad_nova: 1, crimson_tempest: 1 };
    this.openedChests.clear();
    this.eliteCoreClaimedFloors.clear();
    this.bestFloor = 1;
    this.totalKills = 0;
    this.emitChanged();
  }

  loadSnapshot(snap: SaveSnapshot): boolean {
    const starter = createStarterItems();
    const eqRaw = snap.equipped ?? ({} as EquippedGear);
    const mainHand = sanitizeGearItem(eqRaw.mainHand);
    const offHand = sanitizeGearItem(eqRaw.offHand);
    const armor = sanitizeGearItem(eqRaw.armor);
    const helm = sanitizeGearItem(eqRaw.helm);
    const boots = sanitizeGearItem(eqRaw.boots);
    const ring = sanitizeGearItem(eqRaw.ring);
    const amulet = sanitizeGearItem(eqRaw.amulet);
    const hadCorrupt = Boolean(
      (eqRaw.mainHand && !mainHand) || (eqRaw.offHand && !offHand) || (eqRaw.armor && !armor),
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
      helm,
      boots,
      ring,
      amulet,
    };
    this.bag = cleanBag;
    this.stashedMaterials = emptyMaterialBag();
    for (const id of ALL_MATERIALS) {
      this.stashedMaterials[id] = Math.max(0, Math.floor(Number(snap.stashedMaterials?.[id]) || 0));
    }
    this.runes = emptyRuneBag();
    for (const r of ALL_RUNE_IDS) {
      this.runes[r] = Math.max(0, Math.floor(Number(snap.runes?.[r]) || 0));
    }
    this.level = Math.max(1, Math.floor(Number(snap.level) || 1));
    this.xp = Math.max(0, Math.floor(Number(snap.xp) || 0));
    this.talentPoints = Math.max(0, Math.floor(Number(snap.talentPoints) || 0));
    this.talents = {};
    if (snap.talents && typeof snap.talents === 'object') {
      for (const node of TALENT_NODES) {
        const v = Math.floor(Number(snap.talents[node.id]) || 0);
        if (v > 0) this.talents[node.id] = Math.min(node.maxRank, v);
      }
    }
    this.learnedSkills = new Set<ActiveSkillId>(['gale_dash', 'quad_nova', 'crimson_tempest']);
    if (Array.isArray(snap.learnedSkills)) {
      for (const sid of snap.learnedSkills) {
        if (sid in SKILLS_BY_ID) this.learnedSkills.add(sid);
      }
    }
    this.equippedSkills = { ...DEFAULT_EQUIPPED_SKILLS };
    if (snap.equippedSkills) {
      for (const k of ['q', 'e', 'r'] as SkillSlotKey[]) {
        const sid = snap.equippedSkills[k];
        if (sid && sid in SKILLS_BY_ID && SKILLS_BY_ID[sid].slot === k && this.learnedSkills.has(sid)) {
          this.equippedSkills[k] = sid;
        }
      }
    }
    this.skillScrolls = {};
    if (snap.skillScrolls && typeof snap.skillScrolls === 'object') {
      for (const sk of ALL_ACTIVE_SKILLS) {
        const q = Math.floor(Number(snap.skillScrolls[sk.id]) || 0);
        if (q > 0) this.skillScrolls[sk.id] = q;
      }
    }
    this.skillRanks = { gale_dash: 1, quad_nova: 1, crimson_tempest: 1 };
    if (snap.skillRanks && typeof snap.skillRanks === 'object') {
      for (const sid of this.learnedSkills) {
        const rk = Math.floor(Number(snap.skillRanks[sid]) || 1);
        this.skillRanks[sid] = Math.max(1, Math.min(MAX_SKILL_RANK, rk));
      }
    }
    this.tripMaterials = emptyMaterialBag();
    for (const id of ALL_MATERIALS) {
      this.tripMaterials[id] = Math.max(0, Math.floor(Number(snap.tripMaterials?.[id]) || 0));
    }
    this.openedChests = new Set(Array.isArray(snap.openedChests) ? snap.openedChests.filter((k) => typeof k === 'string') : []);
    this.eliteCoreClaimedFloors.clear();
    this.bestFloor = Math.max(1, Number(snap.stats?.bestFloor) || 1);
    this.totalKills = Math.max(0, Number(snap.stats?.totalKills) || 0);
    this.emitChanged();
    return hadCorrupt || cleanBag.length !== rawBag.length;
  }

  toSnapshot(): SaveSnapshot {
    return {
      version: SAVE_VERSION,
      currentFloor: this.currentFloor,
      maxUnlockedFloor: this.maxUnlockedFloor,
      dualBladesUnlocked: this.dualBladesUnlocked,
      potions: this.potions,
      equipped: { ...this.equipped },
      bag: this.bag,
      stashedMaterials: { ...this.stashedMaterials },
      tripMaterials: { ...this.tripMaterials },
      runes: { ...this.runes },
      level: this.level,
      xp: this.xp,
      talentPoints: this.talentPoints,
      talents: { ...this.talents },
      learnedSkills: [...this.learnedSkills],
      equippedSkills: { ...this.equippedSkills },
      skillScrolls: { ...this.skillScrolls },
      skillRanks: { ...this.skillRanks },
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

  addXp(rawAmount: number): { levelsGained: number; newLevel: number; gainedXp: number } {
    if (rawAmount <= 0) return { levelsGained: 0, newLevel: this.level, gainedXp: 0 };
    const bonus = this.getComputedStats().xpBonusPct;
    const gainedXp = Math.max(1, Math.round(rawAmount * (1 + bonus)));
    this.xp += gainedXp;
    let levelsGained = 0;
    while (this.xp >= xpRequiredForLevel(this.level)) {
      this.xp -= xpRequiredForLevel(this.level);
      this.level += 1;
      this.talentPoints += 1;
      levelsGained += 1;
    }
    this.emitChanged();
    if (levelsGained > 0) this.onPersist?.();
    return { levelsGained, newLevel: this.level, gainedXp };
  }

  isTalentUnlocked(id: TalentId): boolean {
    const node = TALENT_BY_ID[id];
    if (!node) return false;
    if (node.requires.length === 0) return true;
    if (node.requireAll) {
      return node.requires.every((pid) => (this.talents[pid] ?? 0) > 0);
    }
    return node.requires.some((pid) => (this.talents[pid] ?? 0) > 0);
  }

  canSpendTalent(id: TalentId): boolean {
    if (this.talentPoints <= 0) return false;
    const node = TALENT_BY_ID[id];
    if (!node) return false;
    if ((this.talents[id] ?? 0) >= node.maxRank) return false;
    return this.isTalentUnlocked(id);
  }

  spendTalent(id: TalentId): boolean {
    if (!this.canSpendTalent(id)) return false;
    const cur = this.talents[id] ?? 0;
    this.talents[id] = cur + 1;
    this.talentPoints -= 1;
    this.emitChanged();
    this.onPersist?.();
    return true;
  }

  resetTalents(): boolean {
    let spent = 0;
    for (const node of TALENT_NODES) {
      spent += this.talents[node.id] ?? 0;
    }
    if (spent <= 0) return false;
    this.talents = {};
    this.talentPoints += spent;
    this.emitChanged();
    this.onPersist?.();
    return true;
  }

  addRune(id: RuneId, qty = 1): void {
    if (qty <= 0) return;
    this.runes[id] = (this.runes[id] ?? 0) + qty;
    this.emitChanged();
    this.onPersist?.();
  }

  addSkillScroll(skillId: ActiveSkillId, qty = 1): void {
    if (qty <= 0 || !(skillId in SKILLS_BY_ID)) return;
    this.skillScrolls[skillId] = (this.skillScrolls[skillId] ?? 0) + qty;
    this.emitChanged();
    this.onPersist?.();
  }

  rollBossSkillScroll(): ActiveSkillId {
    const unlearned = BOSS_DROP_SKILL_IDS.filter((id) => !this.learnedSkills.has(id));
    if (unlearned.length > 0 && Math.random() < 0.85) {
      return unlearned[Math.floor(Math.random() * unlearned.length)];
    }
    return BOSS_DROP_SKILL_IDS[Math.floor(Math.random() * BOSS_DROP_SKILL_IDS.length)];
  }

  getSkillRank(skillId: ActiveSkillId): number {
    return this.learnedSkills.has(skillId) ? Math.max(1, this.skillRanks[skillId] ?? 1) : 0;
  }

  getTotalScrollCount(): number {
    let n = 0;
    for (const v of Object.values(this.skillScrolls)) n += v ?? 0;
    return n;
  }

  useSkillScroll(skillId: ActiveSkillId): { ok: boolean; learned?: boolean; newRank?: number; reason?: string } {
    const count = this.skillScrolls[skillId] ?? 0;
    if (count <= 0) return { ok: false, reason: 'Không có Cuộn Sách kỹ năng này!' };
    const cfg = SKILLS_BY_ID[skillId];
    if (!this.learnedSkills.has(skillId)) {
      this.skillScrolls[skillId] = count - 1;
      if ((this.skillScrolls[skillId] ?? 0) <= 0) delete this.skillScrolls[skillId];
      this.learnedSkills.add(skillId);
      this.skillRanks[skillId] = 1;
      this.equippedSkills[cfg.slot] = skillId; // Auto-equip newly learned Boss skill!
      this.emitChanged();
      this.onPersist?.();
      return { ok: true, learned: true, newRank: 1 };
    }
    const curRank = this.skillRanks[skillId] ?? 1;
    if (curRank >= MAX_SKILL_RANK) {
      return { ok: false, reason: `Kỹ năng đã đạt Cấp Tối Đa (${MAX_SKILL_RANK})!` };
    }
    this.skillScrolls[skillId] = count - 1;
    if ((this.skillScrolls[skillId] ?? 0) <= 0) delete this.skillScrolls[skillId];
    this.skillRanks[skillId] = curRank + 1;
    this.emitChanged();
    this.onPersist?.();
    return { ok: true, learned: false, newRank: curRank + 1 };
  }

  equipActiveSkill(skillId: ActiveSkillId): boolean {
    if (!this.learnedSkills.has(skillId)) return false;
    const cfg = SKILLS_BY_ID[skillId];
    this.equippedSkills[cfg.slot] = skillId;
    this.emitChanged();
    this.onPersist?.();
    return true;
  }

  socketRuneIntoItem(item: GearItem, runeId: RuneId): { ok: boolean; reason?: string } {
    if (!item.hasSocket) return { ok: false, reason: 'No socket on item' };
    if ((this.runes[runeId] ?? 0) <= 0) return { ok: false, reason: 'No rune available' };
    if (item.socketRune) {
      this.runes[item.socketRune] = (this.runes[item.socketRune] ?? 0) + 1;
    }
    this.runes[runeId] -= 1;
    item.socketRune = runeId;
    this.emitChanged();
    this.onPersist?.();
    return { ok: true };
  }

  unsocketRuneFromItem(item: GearItem): boolean {
    if (!item.socketRune) return false;
    this.runes[item.socketRune] = (this.runes[item.socketRune] ?? 0) + 1;
    item.socketRune = null;
    this.emitChanged();
    this.onPersist?.();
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
    this.bag.push(item);
    this.emitChanged();
    this.onPersist?.();
    return true;
  }

  equipFromBag(itemId: string, targetSlot?: EquipSlot): { ok: boolean; reason?: string } {
    const idx = this.bag.findIndex((i) => i.id === itemId);
    if (idx === -1) return { ok: false, reason: 'Item not found' };
    const item = this.bag[idx];
    let destSlot: EquipSlot = item.slot;
    if (targetSlot && isWeaponSlot(item.slot) && isWeaponSlot(targetSlot)) {
      destSlot = targetSlot;
    }
    if (destSlot === 'offHand' && !this.dualBladesUnlocked) {
      return { ok: false, reason: 'Hạ Boss Tầng 1 hoặc Rèn Azure Edge để mở Song Kiếm!' };
    }
    const prev = this.equipped[destSlot] ?? null;
    this.bag.splice(idx, 1);
    item.slot = destSlot;
    this.equipped[destSlot] = item;
    if (prev) this.bag.push(prev);
    this.emitChanged();
    this.onPersist?.();
    return { ok: true };
  }

  unequipSlot(slot: EquipSlot): { ok: boolean; reason?: string } {
    const cur = this.equipped[slot];
    if (!cur) return { ok: false, reason: 'Slot empty' };
    if (slot === 'mainHand') return { ok: false, reason: 'Không thể tháo trống vũ khí Tay Chính!' };
    if (this.bag.length >= ITEMS_CONFIG.maxBagSize) return { ok: false, reason: 'Túi đầy!' };
    this.equipped[slot] = null;
    this.bag.push(cur);
    this.emitChanged();
    this.onPersist?.();
    return { ok: true };
  }

  swapWeaponHands(): boolean {
    if (!this.dualBladesUnlocked || !this.equipped.offHand) return false;
    const m = this.equipped.mainHand;
    const o = this.equipped.offHand;
    if (m) m.slot = 'offHand';
    o.slot = 'mainHand';
    this.equipped.mainHand = o;
    this.equipped.offHand = m;
    this.emitChanged();
    this.onPersist?.();
    return true;
  }

  salvageFromBag(itemId: string): { ore: number; crystal: number } | null {
    const idx = this.bag.findIndex((i) => i.id === itemId);
    if (idx === -1) return null;
    const item = this.bag.splice(idx, 1)[0];
    if (item.socketRune) {
      this.runes[item.socketRune] = (this.runes[item.socketRune] ?? 0) + 1;
    }
    const meta = RARITY_META[item.rarity];
    const ore = meta.salvageOre + Math.floor(item.oreSpent * ITEMS_CONFIG.salvageRefundRatio);
    const crystal = meta.salvageCrystal;
    this.stashedMaterials.iron_ore += ore;
    this.stashedMaterials.crystal_shard += crystal;
    this.emitChanged();
    this.onPersist?.();
    return { ore, crystal };
  }

  salvageAllCommon(): { count: number; ore: number; crystal: number; runesReturned: number } {
    return this.salvageByMaxRarity('common');
  }

  salvageByMaxRarity(maxRarity: 'common' | 'rare' | 'epic'): { count: number; ore: number; crystal: number; runesReturned: number } {
    const allowed: Record<'common' | 'rare' | 'epic', readonly Rarity[]> = {
      common: ['common'],
      rare: ['common', 'rare'],
      epic: ['common', 'rare', 'epic'],
    };
    const set = new Set<Rarity>(allowed[maxRarity]);
    const ids = this.bag.filter((i) => set.has(i.rarity)).map((i) => i.id);
    return this.salvageBatch(ids);
  }

  salvageBatch(itemIds: readonly string[]): { count: number; ore: number; crystal: number; runesReturned: number } {
    if (itemIds.length === 0) return { count: 0, ore: 0, crystal: 0, runesReturned: 0 };
    const idSet = new Set<string>(itemIds);
    let count = 0;
    let ore = 0;
    let crystal = 0;
    let runesReturned = 0;
    for (let i = this.bag.length - 1; i >= 0; i -= 1) {
      if (!idSet.has(this.bag[i].id)) continue;
      const item = this.bag.splice(i, 1)[0];
      if (item.socketRune) {
        this.runes[item.socketRune] = (this.runes[item.socketRune] ?? 0) + 1;
        runesReturned += 1;
      }
      const meta = RARITY_META[item.rarity];
      ore += meta.salvageOre + Math.floor(item.oreSpent * ITEMS_CONFIG.salvageRefundRatio);
      crystal += meta.salvageCrystal;
      count += 1;
    }
    if (count > 0) {
      this.stashedMaterials.iron_ore += ore;
      this.stashedMaterials.crystal_shard += crystal;
      this.emitChanged();
      this.onPersist?.();
    }
    return { count, ore, crystal, runesReturned };
  }

  upgradeEquipped(slot: EquipSlot): { ok: boolean; newLevel?: number; reason?: string } {
    const item = this.equipped[slot];
    if (!item) return { ok: false, reason: 'Slot empty' };
    if (item.upgradeLevel >= ITEMS_CONFIG.maxUpgradeLevel) return { ok: false, reason: 'Max level +10' };
    const cost = getUpgradeCost(item.upgradeLevel);
    if (!this.consumeMaterials(cost)) return { ok: false, reason: 'Not enough materials' };
    item.oreSpent += cost.iron_ore ?? 0;
    item.upgradeLevel += 1;
    this.emitChanged();
    this.onPersist?.();
    return { ok: true, newLevel: item.upgradeLevel };
  }

  // PoE2 Orb 1: Chaos Reforge — rerolls all affixes & aspect cleanly
  chaosReforge(slot: EquipSlot): { ok: boolean; reason?: string } {
    const item = this.equipped[slot];
    if (!item) return { ok: false, reason: 'Slot empty' };
    if (item.corrupted) return { ok: false, reason: 'Vật phẩm đã Tha Hóa — không thể tẩy!' };
    if (!this.consumeMaterials(ORB_COSTS.chaosReforge)) return { ok: false, reason: 'Thiếu nguyên liệu!' };
    item.stats = rollSubStatsForSlot(item.slot, item.rarity, item.floor);
    if (item.rarity === 'legendary' || item.aspectId) {
      item.aspectId = ALL_ASPECT_IDS[Math.floor(Math.random() * ALL_ASPECT_IDS.length)];
    }
    this.emitChanged();
    this.onPersist?.();
    return { ok: true };
  }

  // PoE2 Orb 2: Exalted Promote — upgrades rarity tier + adds socket / legendary aspect!
  exaltedPromote(slot: EquipSlot): { ok: boolean; newRarity?: Rarity; reason?: string } {
    const item = this.equipped[slot];
    if (!item) return { ok: false, reason: 'Slot empty' };
    if (item.corrupted) return { ok: false, reason: 'Vật phẩm đã Tha Hóa!' };
    const order: Rarity[] = ['common', 'rare', 'epic', 'legendary'];
    const idx = order.indexOf(item.rarity);
    if (idx < 0 || idx >= order.length - 1) return { ok: false, reason: 'Đã đạt phẩm HUYỀN THOẠI!' };
    if (!this.consumeMaterials(ORB_COSTS.exaltedPromote)) return { ok: false, reason: 'Thiếu nguyên liệu!' };

    const nextRarity = order[idx + 1];
    const ratio = RARITY_META[nextRarity].mult / RARITY_META[item.rarity].mult;
    item.rarity = nextRarity;
    if (item.stats.atk) item.stats.atk = Math.round(item.stats.atk * ratio);
    if (item.stats.maxHp) item.stats.maxHp = Math.round(item.stats.maxHp * ratio);
    if (item.stats.maxGuard) item.stats.maxGuard = Math.round(item.stats.maxGuard * ratio);
    // Add bonus sub-stat from higher tier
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
    this.emitChanged();
    this.onPersist?.();
    return { ok: true, newRarity: nextRarity };
  }

  // PoE2 Orb 3: Vaal Corrupt Gamble — thrilling high-risk corruption lock!
  vaalCorrupt(slot: EquipSlot): { ok: boolean; outcome?: 'ascended' | 'overcharged' | 'scrambled'; reason?: string } {
    const item = this.equipped[slot];
    if (!item) return { ok: false, reason: 'Slot empty' };
    if (item.corrupted) return { ok: false, reason: 'Vật phẩm đã Tha Hóa rồi!' };
    if (!this.consumeMaterials(ORB_COSTS.vaalCorrupt)) return { ok: false, reason: 'Thiếu nguyên liệu!' };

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
    this.emitChanged();
    this.onPersist?.();
    return { ok: true, outcome };
  }

  forgeBasicWeapon(weaponType: WeaponType): { ok: boolean; item?: GearItem; reason?: string } {
    const rec = ITEMS_CONFIG.basicWeaponRecipes.find((r) => r.weaponType === weaponType);
    if (!rec) return { ok: false, reason: 'Unknown weapon blueprint' };
    if (this.bag.length >= ITEMS_CONFIG.maxBagSize) return { ok: false, reason: 'Bag full (30/30)' };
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
    if (this.bag.length >= ITEMS_CONFIG.maxBagSize) return { ok: false, reason: 'Bag full (30/30)' };
    if (!this.consumeMaterials(rec.cost)) return { ok: false, reason: 'Not enough materials' };
    const item = createSpecialItem(specialId, this.currentFloor);
    if (specialId === 'azure_edge' && !this.dualBladesUnlocked) {
      this.dualBladesUnlocked = true;
      EventBus.emit('ui:toast', { message: 'DUAL BLADES SLOT UNLOCKED!', color: '#4cc9f0' });
    }
    this.bag.push(item);
    this.emitChanged();
    this.onPersist?.();
    return { ok: true, item };
  }

  brewPotion(): { ok: boolean; reason?: string } {
    if (this.potions >= BALANCE.potion.maxCount) return { ok: false, reason: 'Potions full (5/5)' };
    if (!this.consumeMaterials(ITEMS_CONFIG.alchemy.cost)) return { ok: false, reason: 'Not enough materials' };
    this.potions += 1;
    this.emitChanged();
    this.onPersist?.();
    return { ok: true };
  }

  getComputedStats(): ComputedStats {
    return computePlayerStats(this.equipped, this.talents);
  }
  private emitChanged(): void { EventBus.emit('inventory:changed', {}); }
}

export const InventorySystem = new InventoryStore();
