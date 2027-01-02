import { ALL_ASPECT_IDS, ALL_RUNE_IDS, TALENT_NODES } from '../config/arpgConfig';
import { BALANCE } from '../config/balance';
import { ALL_ELEMENTS, type ElementType } from '../config/elementConfig';
import { ITEMS_CONFIG } from '../config/itemsConfig';
import {
  ALL_ACTIVE_SKILLS,
  DEFAULT_EQUIPPED_SKILLS,
  MAX_SKILL_RANK,
  SKILLS_BY_ID,
  type ActiveSkillId,
  type SkillSlotKey,
} from '../config/skillsConfig';
import { ALL_WEAPON_TYPES, inferWeaponType } from '../config/weaponsConfig';
import { SAVE_VERSION } from '../core/SaveSystem';
import { createStarterItems, isWeaponSlot } from './ItemGenerator';
import {
  ALL_EQUIP_SLOTS,
  ALL_MATERIALS,
  emptyMaterialBag,
  emptyRuneBag,
  type EquipSlot,
  type EquippedGear,
  type GearItem,
  type LegendaryAspectId,
  type MaterialBag,
  type Rarity,
  type RuneBag,
  type RuneId,
  type SaveSnapshot,
  type SpecialItemId,
  type TalentRanks,
  type WeaponType,
} from './ItemTypes';

export interface InventoryPersistState {
  heroClass: WeaponType;
  currentFloor: number;
  maxUnlockedFloor: number;
  dualBladesUnlocked: boolean;
  potions: number;
  atkPotions: number;
  defPotions: number;
  equipped: EquippedGear;
  bag: GearItem[];
  stashedMaterials: MaterialBag;
  tripMaterials: MaterialBag;
  runes: RuneBag;
  level: number;
  xp: number;
  talentPoints: number;
  talents: TalentRanks;
  learnedSkills: Set<ActiveSkillId>;
  equippedSkills: Record<SkillSlotKey, ActiveSkillId>;
  skillScrolls: Partial<Record<ActiveSkillId, number>>;
  skillRanks: Partial<Record<ActiveSkillId, number>>;
  openedChests: Set<string>;
  eliteCoreClaimedFloors: Set<number>;
  bestFloor: number;
  totalKills: number;
}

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

export function sanitizeGearItem(raw: unknown): GearItem | null {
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

export function applySnapshotToState(state: InventoryPersistState, snap: SaveSnapshot): boolean {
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

  const inferredClass: WeaponType =
    typeof snap.heroClass === 'string' && VALID_WEAPON_TYPES.has(snap.heroClass)
      ? (snap.heroClass as WeaponType)
      : (mainHand?.weaponType ?? 'longsword');
  state.heroClass = inferredClass;
  state.currentFloor = Math.max(1, Number(snap.currentFloor) || 1);
  state.maxUnlockedFloor = Math.max(1, Number(snap.maxUnlockedFloor) || 1);
  state.dualBladesUnlocked = Boolean(snap.dualBladesUnlocked);
  state.potions = Math.max(0, Math.min(BALANCE.potion.maxCount, Number(snap.potions ?? BALANCE.potion.startCount) || 0));
  state.equipped = {
    mainHand: mainHand ?? starter.mainHand,
    offHand: state.dualBladesUnlocked ? offHand : null,
    armor: armor ?? starter.armor,
    helm,
    boots,
    ring,
    amulet,
  };
  state.bag = cleanBag;
  state.stashedMaterials = emptyMaterialBag();
  for (const id of ALL_MATERIALS) {
    state.stashedMaterials[id] = Math.max(0, Math.floor(Number(snap.stashedMaterials?.[id]) || 0));
  }
  state.runes = emptyRuneBag();
  for (const r of ALL_RUNE_IDS) {
    state.runes[r] = Math.max(0, Math.floor(Number(snap.runes?.[r]) || 0));
  }
  state.level = Math.max(1, Math.floor(Number(snap.level) || 1));
  state.xp = Math.max(0, Math.floor(Number(snap.xp) || 0));
  state.talentPoints = Math.max(0, Math.floor(Number(snap.talentPoints) || 0));
  state.talents = {};
  if (snap.talents && typeof snap.talents === 'object') {
    const tOut = state.talents as Record<string, number>;
    for (const node of TALENT_NODES) {
      const v = Math.floor(Number(snap.talents[node.id]) || 0);
      if (v > 0) state.talents[node.id] = Math.min(node.maxRank, v);
    }
    for (const [k, rawVal] of Object.entries(snap.talents as Record<string, unknown>)) {
      if (!k.startsWith('poe_')) continue;
      const v = Math.floor(Number(rawVal) || 0);
      if (v > 0) tOut[k] = Math.min(3, v);
    }
  }
  const spentTotal = Object.values(state.talents).reduce((sum, v) => sum + (v ?? 0), 0);
  if (spentTotal + state.talentPoints < state.level) {
    state.talentPoints = state.level - spentTotal;
  }
  state.learnedSkills = new Set<ActiveSkillId>(['gale_dash', 'quad_nova', 'crimson_tempest']);
  if (Array.isArray(snap.learnedSkills)) {
    for (const sid of snap.learnedSkills) {
      if (sid in SKILLS_BY_ID) state.learnedSkills.add(sid);
    }
  }
  state.equippedSkills = { ...DEFAULT_EQUIPPED_SKILLS };
  if (snap.equippedSkills) {
    for (const k of ['q', 'e', 'r'] as SkillSlotKey[]) {
      const sid = snap.equippedSkills[k];
      if (sid && sid in SKILLS_BY_ID && SKILLS_BY_ID[sid].slot === k && state.learnedSkills.has(sid)) {
        state.equippedSkills[k] = sid;
      }
    }
  }
  state.skillScrolls = {};
  if (snap.skillScrolls && typeof snap.skillScrolls === 'object') {
    for (const sk of ALL_ACTIVE_SKILLS) {
      const q = Math.floor(Number(snap.skillScrolls[sk.id]) || 0);
      if (q > 0) state.skillScrolls[sk.id] = q;
    }
  }
  state.skillRanks = { gale_dash: 1, quad_nova: 1, crimson_tempest: 1 };
  if (snap.skillRanks && typeof snap.skillRanks === 'object') {
    for (const sid of state.learnedSkills) {
      const rk = Math.floor(Number(snap.skillRanks[sid]) || 1);
      state.skillRanks[sid] = Math.max(1, Math.min(MAX_SKILL_RANK, rk));
    }
  }
  state.tripMaterials = emptyMaterialBag();
  for (const id of ALL_MATERIALS) {
    state.tripMaterials[id] = Math.max(0, Math.floor(Number(snap.tripMaterials?.[id]) || 0));
  }
  state.openedChests = new Set(Array.isArray(snap.openedChests) ? snap.openedChests.filter((k) => typeof k === 'string') : []);
  state.eliteCoreClaimedFloors.clear();
  state.bestFloor = Math.max(1, Number(snap.stats?.bestFloor) || 1);
  state.totalKills = Math.max(0, Number(snap.stats?.totalKills) || 0);
  state.atkPotions = Math.max(0, Math.min(5, Math.floor(Number(snap.atkPotions) || 0)));
  state.defPotions = Math.max(0, Math.min(5, Math.floor(Number(snap.defPotions) || 0)));
  return hadCorrupt || cleanBag.length !== rawBag.length;
}

export function buildSnapshotFromState(state: InventoryPersistState): SaveSnapshot {
  return {
    version: SAVE_VERSION,
    heroClass: state.heroClass,
    currentFloor: state.currentFloor,
    maxUnlockedFloor: state.maxUnlockedFloor,
    dualBladesUnlocked: state.dualBladesUnlocked,
    potions: state.potions,
    atkPotions: state.atkPotions,
    defPotions: state.defPotions,
    equipped: { ...state.equipped },
    bag: state.bag,
    stashedMaterials: { ...state.stashedMaterials },
    tripMaterials: { ...state.tripMaterials },
    runes: { ...state.runes },
    level: state.level,
    xp: state.xp,
    talentPoints: state.talentPoints,
    talents: { ...state.talents },
    learnedSkills: [...state.learnedSkills],
    equippedSkills: { ...state.equippedSkills },
    skillScrolls: { ...state.skillScrolls },
    skillRanks: { ...state.skillRanks },
    openedChests: [...state.openedChests],
    stats: { bestFloor: Math.max(state.bestFloor, state.maxUnlockedFloor), totalKills: state.totalKills },
  };
}
