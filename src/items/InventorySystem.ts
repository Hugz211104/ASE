import { ATK_ELIXIR_COST, DEF_ELIXIR_COST, ELIXIR_MAX_COUNT } from '../combat/ElixirAndMana';
import { TALENT_BY_ID, xpRequiredForLevel } from '../config/arpgConfig';
import { getPoeNode } from '../config/poeTalentTree';
import { BALANCE } from '../config/balance';
import { getHeroClass, isSkillAllowedForClass, isWeaponAllowedForClass, type HeroClassId } from '../config/heroClasses';
import { ITEMS_CONFIG, MATERIAL_META } from '../config/itemsConfig';
import {
  BOSS_DROP_SKILL_IDS,
  DEFAULT_EQUIPPED_SKILLS,
  MAX_SKILL_RANK,
  SKILLS_BY_ID,
  type ActiveSkillId,
  type SkillSlotKey,
} from '../config/skillsConfig';
import { EventBus } from '../core/EventBus';
import {
  brewPotionItem,
  chaosReforgeItem,
  craftRuneItem,
  exaltedPromoteItem,
  forgeBasicWeaponItem,
  forgeSpecialItem,
  fuseThreeItemsForStar,
  listFusionGroups,
  salvageBatchFromBag,
  salvageItemFromBag,
  unlockSocketOnEquipped,
  upgradeEquippedItem,
  vaalCorruptItem,
  type FusionGroup,
} from './InventoryCrafting';
import { applySnapshotToState, buildSnapshotFromState } from './InventorySerializer';
import { createStarterItems, isWeaponSlot } from './ItemGenerator';
import {
  ALL_MATERIALS,
  emptyMaterialBag,
  emptyRuneBag,
  type ComputedStats,
  type EquipSlot,
  type EquippedGear,
  type GearItem,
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
import { computePlayerStats, getItemWeaponType } from './StatCalculator';

class InventoryStore {
  heroClass: HeroClassId = 'longsword';
  currentFloor = 1;
  maxUnlockedFloor = 1;
  dualBladesUnlocked = false;
  potions: number = BALANCE.potion.startCount;
  atkPotions = 0;
  defPotions = 0;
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

  commitChange(persist = false): void {
    this.emitChanged();
    if (persist) this.onPersist?.();
  }

  initNewGame(classId: HeroClassId = 'longsword'): void {
    const cls = getHeroClass(classId);
    const starter = createStarterItems(cls.id);
    this.heroClass = cls.id;
    this.currentFloor = 1;
    this.maxUnlockedFloor = 1;
    this.dualBladesUnlocked = false;
    this.potions = BALANCE.potion.startCount;
    this.atkPotions = 0;
    this.defPotions = 0;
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
    this.learnedSkills = new Set<ActiveSkillId>([cls.starterSkills.q, cls.starterSkills.e, cls.starterSkills.r]);
    this.equippedSkills = { ...cls.starterSkills };
    this.skillScrolls = {};
    this.skillRanks = {
      [cls.starterSkills.q]: 1,
      [cls.starterSkills.e]: 1,
      [cls.starterSkills.r]: 1,
    };
    this.openedChests.clear();
    this.eliteCoreClaimedFloors.clear();
    this.bestFloor = 1;
    this.totalKills = 0;
    this.emitChanged();
  }

  switchHeroClass(classId: HeroClassId): { ok: boolean; reason?: string } {
    const cls = getHeroClass(classId);
    const curMain = this.equipped.mainHand;
    const curOff = this.equipped.offHand;
    const stashMain = Boolean(curMain && getItemWeaponType(curMain) !== cls.id);
    const stashOff = Boolean(curOff && getItemWeaponType(curOff) !== cls.id);
    const bagMatchIdx = stashMain
      ? this.bag.findIndex((i) => isWeaponSlot(i.slot) && getItemWeaponType(i) === cls.id)
      : -1;
    const netBagDelta = (stashMain ? 1 : 0) + (stashOff ? 1 : 0) - (bagMatchIdx >= 0 ? 1 : 0);
    if (this.bag.length + netBagDelta > ITEMS_CONFIG.maxBagSize) {
      return { ok: false, reason: 'Túi đầy — hãy dọn bớt trang bị trước khi đổi Class!' };
    }
    this.heroClass = cls.id;
    if (!curMain || stashMain) {
      const picked = bagMatchIdx >= 0 ? this.bag.splice(bagMatchIdx, 1)[0] : null;
      if (curMain) this.bag.push(curMain);
      if (picked) { picked.slot = 'mainHand'; this.equipped.mainHand = picked; }
      else this.equipped.mainHand = createStarterItems(cls.id).mainHand;
    }
    if (stashOff && curOff) { this.equipped.offHand = null; this.bag.push(curOff); }
    for (const sid of [cls.starterSkills.q, cls.starterSkills.e, cls.starterSkills.r]) {
      this.learnedSkills.add(sid);
      if (!this.skillRanks[sid]) this.skillRanks[sid] = 1;
    }
    this.equippedSkills = { ...cls.starterSkills };
    this.commitChange(true);
    return { ok: true };
  }

  loadSnapshot(snap: SaveSnapshot): boolean {
    const hadCorrupt = applySnapshotToState(this, snap);
    this.emitChanged();
    return hadCorrupt;
  }

  toSnapshot(): SaveSnapshot {
    return buildSnapshotFromState(this);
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
    this.commitChange(levelsGained > 0);
    return { levelsGained, newLevel: this.level, gainedXp };
  }

  isTalentUnlocked(id: TalentId | string): boolean {
    const poeNode = getPoeNode(this.heroClass, id);
    const rankMap = this.talents as Record<string, number | undefined>;
    if (poeNode) {
      if (poeNode.requires.length === 0) return true;
      return poeNode.requires.some((pid) => (rankMap[pid] ?? 0) > 0);
    }
    const node = TALENT_BY_ID[id as TalentId];
    if (!node) return false;
    if (node.requires.length === 0) return true;
    return node.requireAll
      ? node.requires.every((pid) => (this.talents[pid] ?? 0) > 0)
      : node.requires.some((pid) => (this.talents[pid] ?? 0) > 0);
  }

  canSpendTalent(id: TalentId | string): boolean {
    if (this.talentPoints <= 0) return false;
    const rankMap = this.talents as Record<string, number | undefined>;
    const poeNode = getPoeNode(this.heroClass, id);
    if (poeNode) {
      if ((rankMap[id] ?? 0) >= poeNode.maxRank) return false;
      return this.isTalentUnlocked(id);
    }
    const node = TALENT_BY_ID[id as TalentId];
    if (!node || (this.talents[id as TalentId] ?? 0) >= node.maxRank) return false;
    return this.isTalentUnlocked(id);
  }

  spendTalent(id: TalentId | string): boolean {
    if (!this.canSpendTalent(id)) return false;
    const rankMap = this.talents as Record<string, number | undefined>;
    rankMap[id] = (rankMap[id] ?? 0) + 1;
    this.talentPoints -= 1;
    this.commitChange(true);
    return true;
  }

  resetTalents(): boolean {
    const rankMap = this.talents as Record<string, number | undefined>;
    let spent = 0;
    for (const v of Object.values(rankMap)) spent += v ?? 0;
    const restored = Math.max(spent + this.talentPoints, this.level);
    if (spent <= 0 && restored === this.talentPoints) return false;
    this.talents = {};
    this.talentPoints = restored;
    this.commitChange(true);
    return true;
  }

  addRune(id: RuneId, qty = 1): void {
    if (qty <= 0) return;
    this.runes[id] = (this.runes[id] ?? 0) + qty;
    this.commitChange(true);
  }

  addSkillScroll(skillId: ActiveSkillId, qty = 1): void {
    if (qty <= 0 || !(skillId in SKILLS_BY_ID)) return;
    this.skillScrolls[skillId] = (this.skillScrolls[skillId] ?? 0) + qty;
    this.commitChange(true);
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
    if (!isSkillAllowedForClass(this.heroClass, skillId)) {
      return { ok: false, reason: `🔒 Kỹ năng này không thuộc cây kỹ năng của ${getHeroClass(this.heroClass).nameVi}!` };
    }
    const count = this.skillScrolls[skillId] ?? 0;
    if (count <= 0) return { ok: false, reason: 'Không có Cuộn Sách kỹ năng này!' };
    const cfg = SKILLS_BY_ID[skillId];
    if (!this.learnedSkills.has(skillId)) {
      this.skillScrolls[skillId] = count - 1;
      if ((this.skillScrolls[skillId] ?? 0) <= 0) delete this.skillScrolls[skillId];
      this.learnedSkills.add(skillId);
      this.skillRanks[skillId] = 1;
      this.equippedSkills[cfg.slot] = skillId;
      this.commitChange(true);
      return { ok: true, learned: true, newRank: 1 };
    }
    const curRank = this.skillRanks[skillId] ?? 1;
    if (curRank >= MAX_SKILL_RANK) {
      return { ok: false, reason: `Kỹ năng đã đạt Cấp Tối Đa (${MAX_SKILL_RANK})!` };
    }
    this.skillScrolls[skillId] = count - 1;
    if ((this.skillScrolls[skillId] ?? 0) <= 0) delete this.skillScrolls[skillId];
    this.skillRanks[skillId] = curRank + 1;
    this.commitChange(true);
    return { ok: true, learned: false, newRank: curRank + 1 };
  }

  equipActiveSkill(skillId: ActiveSkillId): boolean {
    if (!this.learnedSkills.has(skillId) || !isSkillAllowedForClass(this.heroClass, skillId)) return false;
    this.equippedSkills[SKILLS_BY_ID[skillId].slot] = skillId;
    this.commitChange(true);
    return true;
  }

  socketRuneIntoItem(item: GearItem, runeId: RuneId): { ok: boolean; reason?: string } {
    if (!item.hasSocket) return { ok: false, reason: 'No socket on item' };
    if ((this.runes[runeId] ?? 0) <= 0) return { ok: false, reason: 'No rune available' };
    if (item.socketRune) this.runes[item.socketRune] = (this.runes[item.socketRune] ?? 0) + 1;
    this.runes[runeId] -= 1;
    item.socketRune = runeId;
    this.commitChange(true);
    return { ok: true };
  }

  unsocketRuneFromItem(item: GearItem): boolean {
    if (!item.socketRune) return false;
    this.runes[item.socketRune] = (this.runes[item.socketRune] ?? 0) + 1;
    item.socketRune = null;
    this.commitChange(true);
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
      if (this.tripMaterials[id] > 0) {
        this.stashedMaterials[id] += this.tripMaterials[id];
        this.tripMaterials[id] = 0;
        moved = true;
      }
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
    this.commitChange(true);
    return true;
  }

  equipFromBag(itemId: string, targetSlot?: EquipSlot): { ok: boolean; reason?: string } {
    const idx = this.bag.findIndex((i) => i.id === itemId);
    if (idx === -1) return { ok: false, reason: 'Item not found' };
    const item = this.bag[idx];
    if (isWeaponSlot(item.slot)) {
      const wt = getItemWeaponType(item);
      if (!isWeaponAllowedForClass(this.heroClass, wt)) {
        return { ok: false, reason: `🔒 Khóa Class: chỉ dùng được cho ${getHeroClass(wt).nameVi}!` };
      }
    }
    let destSlot: EquipSlot = item.slot;
    if (targetSlot && isWeaponSlot(item.slot) && isWeaponSlot(targetSlot)) destSlot = targetSlot;
    if (destSlot === 'offHand' && !this.dualBladesUnlocked) {
      return { ok: false, reason: 'Hạ Boss Tầng 1 hoặc Rèn Azure Edge để mở Song Kiếm!' };
    }
    const prev = this.equipped[destSlot] ?? null;
    this.bag.splice(idx, 1);
    item.slot = destSlot;
    this.equipped[destSlot] = item;
    if (prev) this.bag.push(prev);
    this.commitChange(true);
    return { ok: true };
  }

  unequipSlot(slot: EquipSlot): { ok: boolean; reason?: string } {
    const cur = this.equipped[slot];
    if (!cur) return { ok: false, reason: 'Slot empty' };
    if (slot === 'mainHand') return { ok: false, reason: 'Không thể tháo trống vũ khí Tay Chính!' };
    if (this.bag.length >= ITEMS_CONFIG.maxBagSize) return { ok: false, reason: 'Túi đầy!' };
    this.equipped[slot] = null;
    this.bag.push(cur);
    this.commitChange(true);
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
    this.commitChange(true);
    return true;
  }

  salvageFromBag(itemId: string): { ore: number; crystal: number } | null {
    return salvageItemFromBag(this, itemId);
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
    return salvageBatchFromBag(this, itemIds);
  }

  upgradeEquipped(slot: EquipSlot): { ok: boolean; newLevel?: number; failed?: boolean; chancePct?: number; pityPct?: number; reason?: string } {
    return upgradeEquippedItem(this, slot);
  }

  unlockSocket(slot: EquipSlot): { ok: boolean; reason?: string } {
    return unlockSocketOnEquipped(this, slot);
  }

  craftRune(runeId: RuneId): { ok: boolean; reason?: string } {
    return craftRuneItem(this, runeId);
  }

  getFusionGroups(): FusionGroup[] {
    return listFusionGroups(this);
  }

  fuseThreeForStar(fusionKey: string): { ok: boolean; newStars?: number; itemName?: string; runesReturned?: number; reason?: string } {
    return fuseThreeItemsForStar(this, fusionKey);
  }

  chaosReforge(slot: EquipSlot): { ok: boolean; reason?: string } {
    return chaosReforgeItem(this, slot);
  }

  exaltedPromote(slot: EquipSlot): { ok: boolean; newRarity?: Rarity; reason?: string } {
    return exaltedPromoteItem(this, slot);
  }

  vaalCorrupt(slot: EquipSlot): { ok: boolean; outcome?: 'ascended' | 'overcharged' | 'scrambled'; reason?: string } {
    return vaalCorruptItem(this, slot);
  }

  forgeBasicWeapon(weaponType: WeaponType): { ok: boolean; item?: GearItem; reason?: string } {
    return forgeBasicWeaponItem(this, weaponType);
  }

  forgeSpecial(specialId: SpecialItemId): { ok: boolean; item?: GearItem; reason?: string } {
    return forgeSpecialItem(this, specialId);
  }

  brewPotion(): { ok: boolean; reason?: string } {
    return brewPotionItem(this);
  }

  brewAtkElixir(): { ok: boolean; reason?: string } {
    if (this.atkPotions >= ELIXIR_MAX_COUNT) return { ok: false, reason: 'Thuốc Công đầy (5/5)' };
    if (!this.consumeMaterials(ATK_ELIXIR_COST)) return { ok: false, reason: 'Thiếu 2 Thảo Dược + 2 Nanh Quái!' };
    this.atkPotions += 1;
    this.commitChange(true);
    return { ok: true };
  }

  brewDefElixir(): { ok: boolean; reason?: string } {
    if (this.defPotions >= ELIXIR_MAX_COUNT) return { ok: false, reason: 'Thuốc Thủ đầy (5/5)' };
    if (!this.consumeMaterials(DEF_ELIXIR_COST)) return { ok: false, reason: 'Thiếu 2 Thảo Dược + 2 Quặng Sắt!' };
    this.defPotions += 1;
    this.commitChange(true);
    return { ok: true };
  }

  getComputedStats(): ComputedStats {
    return computePlayerStats(this.equipped, this.talents);
  }
  private emitChanged(): void { EventBus.emit('inventory:changed', {}); }
}

export const InventorySystem = new InventoryStore();
