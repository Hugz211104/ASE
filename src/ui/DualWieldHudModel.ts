import { DAMAGE_CATEGORY_META, ELEMENT_META } from '../config/elementConfig';
import { RARITY_META } from '../config/itemsConfig';
import { getWeaponEvoStage, WEAPON_ARCHETYPES, WEAPON_EVO_META, type WeaponEvoStage } from '../config/weaponsConfig';
import type { GearItem, WeaponType } from '../items/ItemTypes';
import { getItemElement, getItemWeaponType } from '../items/StatCalculator';

export type WeaponSlotState = 'equipped' | 'empty' | 'locked_dual' | 'two_handed_blocked';

export interface WeaponSlotView {
  readonly slot: 'mainHand' | 'offHand';
  readonly state: WeaponSlotState;
  readonly handTag: string;
  readonly name: string;
  readonly upgradeText: string;
  readonly rarityColor: string;
  readonly rarityLabel: string;
  readonly weaponType?: WeaponType;
  readonly weaponTypeLabel: string;
  readonly damageSummary: string;
  readonly elementLabel: string;
  readonly elementColor: string;
  readonly damageTypeLabel: string;
  readonly damageTypeColor: string;
  readonly evoStage: WeaponEvoStage;
  readonly evoBadgeColor: string;
  readonly borderAccent: string;
  readonly tooltipLines: readonly string[];
}

const TWO_HANDED_TYPES: ReadonlySet<WeaponType> = new Set<WeaponType>([
  'greatsword',
  'battleaxe',
  'spear',
  'warhammer',
  'scythe',
  'bow',
  'staff',
]);

export function isTwoHandedWeaponType(wt: WeaponType): boolean {
  return TWO_HANDED_TYPES.has(wt);
}

const WEAPON_LABELS_VI: Readonly<Record<WeaponType, string>> = {
  longsword: 'Trường Kiếm',
  greatsword: 'Đại Kiếm',
  katana: 'Katana',
  battleaxe: 'Chiến Rìu',
  spear: 'Trường Thương',
  twin_daggers: 'Song Đoản Kiếm',
  warhammer: 'Chiến Chùy',
  scythe: 'Lưỡi Hái',
  rapier: 'Liễu Kiếm',
  bow: 'Cung',
  staff: 'Pháp Trượng',
  gauntlets: 'Găng Tay',
};

const WEAPON_LABELS_EN: Readonly<Record<WeaponType, string>> = {
  longsword: 'Longsword',
  greatsword: 'Greatsword',
  katana: 'Katana',
  battleaxe: 'Battleaxe',
  spear: 'Spear',
  twin_daggers: 'Twin Daggers',
  warhammer: 'Warhammer',
  scythe: 'Scythe',
  rapier: 'Rapier',
  bow: 'Bow',
  staff: 'Staff',
  gauntlets: 'Gauntlets',
};

const RARITY_LABELS_VI: Readonly<Record<GearItem['rarity'], string>> = {
  common: 'Thường',
  rare: 'Hiếm',
  epic: 'Sử Thi',
  legendary: 'Huyền Thoại',
};

function buildTooltipLines(item: GearItem, isVi: boolean, wtLabel: string, elemLabel: string, dmgLabel: string): string[] {
  const lines: string[] = [
    `${item.name}${item.upgradeLevel > 0 ? ` +${item.upgradeLevel}` : ''}`,
    `${isVi ? RARITY_LABELS_VI[item.rarity] : RARITY_META[item.rarity].label} • ${wtLabel} (T${item.floor})`,
    `${isVi ? 'Nguyên tố' : 'Element'}: ${elemLabel} | ${isVi ? 'Sát thương' : 'Type'}: ${dmgLabel}`,
  ];
  const s = item.stats;
  const statBits: string[] = [];
  if (s.atk) statBits.push(`ATK +${s.atk}`);
  if (s.critChance) statBits.push(`CRIT +${Math.round(s.critChance * 100)}%`);
  if (s.cdr) statBits.push(`CDR +${Math.round(s.cdr * 100)}%`);
  if (s.lifesteal) statBits.push(`LS +${Math.round(s.lifesteal * 100)}%`);
  if (s.attackSpeedPct) statBits.push(`ASPD +${Math.round(s.attackSpeedPct * 100)}%`);
  if (s.maxGuard) statBits.push(`GUARD +${s.maxGuard}`);
  if (statBits.length > 0) lines.push(statBits.join(' • '));
  return lines;
}

/** Pure view-model builder for Main-Hand & Off-Hand HUD slots driven directly by InventorySystem. */
export function buildWeaponSlotView(
  slot: 'mainHand' | 'offHand',
  item: GearItem | null,
  mainHand: GearItem | null,
  dualBladesUnlocked: boolean,
  lang: 'vi' | 'en',
): WeaponSlotView {
  const isVi = lang === 'vi';
  const handTag = slot === 'mainHand' ? (isVi ? 'TAY CHÍNH' : 'MAIN') : (isVi ? 'TAY PHỤ' : 'OFF');

  if (item) {
    const wt = getItemWeaponType(item);
    const arch = WEAPON_ARCHETYPES[wt];
    const elem = getItemElement(item);
    const eMeta = ELEMENT_META[elem];
    const cMeta = DAMAGE_CATEGORY_META[arch.damageCategory];
    const stage = getWeaponEvoStage(item.upgradeLevel);
    const wtLabel = isVi ? WEAPON_LABELS_VI[wt] : WEAPON_LABELS_EN[wt];
    const elemLabel = isVi ? eMeta.nameVi : eMeta.nameEn;
    const dmgLabel = isVi ? cMeta.nameVi : cMeta.nameEn;
    const rarLabel = isVi ? RARITY_LABELS_VI[item.rarity] : RARITY_META[item.rarity].label;

    return {
      slot,
      state: 'equipped',
      handTag,
      name: item.name,
      upgradeText: item.upgradeLevel > 0 ? `+${item.upgradeLevel}` : '',
      rarityColor: RARITY_META[item.rarity].color,
      rarityLabel: rarLabel,
      weaponType: wt,
      weaponTypeLabel: wtLabel,
      damageSummary: item.stats.atk ? `ATK +${item.stats.atk}` : '',
      elementLabel: elemLabel,
      elementColor: eMeta.color,
      damageTypeLabel: dmgLabel,
      damageTypeColor: cMeta.color,
      evoStage: stage,
      evoBadgeColor: WEAPON_EVO_META[stage].badgeCss,
      borderAccent: slot === 'mainHand' ? '#facc15' : arch.colors.css,
      tooltipLines: buildTooltipLines(item, isVi, wtLabel, elemLabel, dmgLabel),
    };
  }

  // Empty / Restricted states
  const mainIsTwoHanded = mainHand ? isTwoHandedWeaponType(getItemWeaponType(mainHand)) : false;
  if (slot === 'offHand' && !dualBladesUnlocked) {
    return {
      slot,
      state: 'locked_dual',
      handTag,
      name: isVi ? 'Khóa Song Kiếm' : 'Dual Wield Locked',
      upgradeText: '',
      rarityColor: '#64748b',
      rarityLabel: isVi ? 'Chưa mở' : 'Locked',
      weaponTypeLabel: isVi ? 'Hạ Boss T1 để mở' : 'Clear F1 Boss',
      damageSummary: '',
      elementLabel: '—',
      elementColor: '#64748b',
      damageTypeLabel: '—',
      damageTypeColor: '#64748b',
      evoStage: 0,
      evoBadgeColor: '#64748b',
      borderAccent: '#475569',
      tooltipLines: [isVi ? 'Tay phụ chưa mở khóa (hạ Boss Tầng 1 để mở Song Kiếm).' : 'Off-hand locked (defeat Floor 1 Boss to unlock Dual Wield).'],
    };
  }

  if (slot === 'offHand' && mainIsTwoHanded) {
    return {
      slot,
      state: 'two_handed_blocked',
      handTag,
      name: isVi ? 'Đang cầm 2 tay' : '2H Occupied',
      upgradeText: '',
      rarityColor: '#94a3b8',
      rarityLabel: '2H',
      weaponTypeLabel: isVi ? 'Vũ khí chính 2 tay' : 'Two-Handed Main',
      damageSummary: '',
      elementLabel: '—',
      elementColor: '#64748b',
      damageTypeLabel: '—',
      damageTypeColor: '#64748b',
      evoStage: 0,
      evoBadgeColor: '#64748b',
      borderAccent: '#64748b',
      tooltipLines: [isVi ? 'Tay phụ đang hỗ trợ vũ khí 2 tay ở tay chính.' : 'Off-hand is supporting a two-handed main weapon.'],
    };
  }

  return {
    slot,
    state: 'empty',
    handTag,
    name: isVi ? 'Trống' : 'Empty',
    upgradeText: '',
    rarityColor: '#94a3b8',
    rarityLabel: '—',
    weaponTypeLabel: isVi ? 'Mở túi [I] trang bị' : 'Equip in Bag [I]',
    damageSummary: '',
    elementLabel: '—',
    elementColor: '#64748b',
    damageTypeLabel: '—',
    damageTypeColor: '#64748b',
    evoStage: 0,
    evoBadgeColor: '#64748b',
    borderAccent: '#475569',
    tooltipLines: [isVi ? 'Ô trang bị trống — mở Túi [I] để gắn vũ khí.' : 'Empty slot — open Inventory [I] to equip a weapon.'],
  };
}
