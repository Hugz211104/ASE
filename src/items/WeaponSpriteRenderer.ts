import type Phaser from 'phaser';
import { ELEMENT_META } from '../config/elementConfig';
import { getWeaponEvoStage, WEAPON_ARCHETYPES } from '../config/weaponsConfig';
import { ALL_MATERIALS, type GearItem, type MaterialId, type Rarity, type RuneId, type SpecialItemId, type WeaponType } from './ItemTypes';
import { getItemWeaponType } from './StatCalculator';

const WEAPON_TIER_ICON: Record<WeaponType, readonly [string, string, string, string]> = {
  longsword: ['h24', 'h01', 'h12', 'h10'],
  greatsword: ['h18', 'h14', 'h07', 'h11'],
  katana: ['h28', 'h05', 'h26', 'h23'],
  battleaxe: ['w_battleaxe_0', 'w_battleaxe_1', 'w_battleaxe_2', 'w_battleaxe_3'],
  spear: ['w_spear_0', 'w_spear_1', 'w_spear_2', 'w_spear_3'],
  twin_daggers: ['h02', 'h20', 'h22', 'h06'],
  warhammer: ['w_warhammer_0', 'w_warhammer_1', 'w_warhammer_2', 'w_warhammer_3'],
  scythe: ['w_scythe_0', 'w_scythe_1', 'w_scythe_2', 'w_scythe_3'],
  rapier: ['w_rapier_0', 'w_rapier_1', 'w_rapier_2', 'w_rapier_3'],
  bow: ['w_bow_0', 'w_bow_1', 'w_bow_2', 'w_bow_3'],
  staff: ['w_staff_0', 'w_staff_1', 'w_staff_2', 'w_staff_3'],
  gauntlets: ['w_gauntlets_0', 'w_gauntlets_1', 'w_gauntlets_2', 'w_gauntlets_3'],
};

const WEAPON_SPECIAL_ICON: Partial<Record<SpecialItemId, string>> = {
  obsidian_fang: 'h29',
  azure_edge: 'h08',
  titan_cleaver: 'h04',
  eclipse_katana: 'h15',
  bloodreaver_axe: 'w_battleaxe_sp',
  tempest_halberd: 'w_spear_sp',
  nightfang_daggers: 'h03',
  mjolnir_crusher: 'w_warhammer_3',
  soulreaper_scythe: 'w_scythe_3',
  starlight_rapier: 'w_rapier_3',
  windrunner_bow: 'w_bow_3',
  astral_archstaff: 'w_staff_3',
  dragon_claws: 'w_gauntlets_3',
};

export const MATERIAL_ICON_URL: Record<MaterialId, string> = {
  iron_ore: 'assets/icons/rpg/iron_ore.png',
  monster_fang: 'assets/icons/rpg/monster_fang.png',
  healing_herb: 'assets/icons/rpg/healing_herb.png',
  crystal_shard: 'assets/icons/rpg/crystal_shard.png',
  boss_core: 'assets/icons/rpg/boss_core.png',
};

const GEAR_SLOTS_RAVEN = ['armor', 'helm', 'boots', 'ring', 'amulet'] as const;
const RARITIES: readonly Rarity[] = ['common', 'rare', 'epic', 'legendary'];
const RUNES: readonly RuneId[] = ['ruby', 'topaz', 'sapphire', 'amethyst', 'emerald'];

function getWeaponIconId(item: GearItem, overrideUpgradeLevel?: number): string {
  const lvl = overrideUpgradeLevel ?? item.upgradeLevel;
  const stage = getWeaponEvoStage(lvl);
  if (item.specialId && WEAPON_SPECIAL_ICON[item.specialId] && stage < 3) {
    return WEAPON_SPECIAL_ICON[item.specialId]!;
  }
  const wt = getItemWeaponType(item);
  const rarityBoost = item.rarity === 'legendary' ? 3 : item.rarity === 'epic' ? 2 : item.rarity === 'rare' ? 1 : 0;
  const tier = Math.min(3, Math.max(stage, rarityBoost)) as 0 | 1 | 2 | 3;
  return WEAPON_TIER_ICON[wt][tier];
}

export function getWeaponPackIconUrl(item: GearItem, overrideUpgradeLevel?: number): string {
  return `assets/icons/weapons/${getWeaponIconId(item, overrideUpgradeLevel)}.png`;
}

export function getRuneIconDataUrl(runeId: RuneId): string {
  return `assets/icons/raven/rune_${runeId}.png`;
}

export function getGearIconDataUrl(item: GearItem, overrideUpgradeLevel?: number): string {
  if (item.slot === 'armor') return `assets/icons/raven/armor_${item.rarity}.png`;
  if (item.slot === 'helm') return `assets/icons/raven/helm_${item.rarity}.png`;
  if (item.slot === 'boots') return `assets/icons/raven/boots_${item.rarity}.png`;
  if (item.slot === 'ring') return `assets/icons/raven/ring_${item.rarity}.png`;
  if (item.slot === 'amulet') return `assets/icons/raven/amulet_${item.rarity}.png`;
  return getWeaponPackIconUrl(item, overrideUpgradeLevel);
}

export function getGearPhaserTextureKey(item: GearItem): string {
  if (item.slot === 'armor' || item.slot === 'helm' || item.slot === 'boots' || item.slot === 'ring' || item.slot === 'amulet') {
    return `ico_gear_${item.slot}_${item.rarity}`;
  }
  return `ico_wpn_${getWeaponIconId(item)}`;
}

export function getMaterialPhaserTextureKey(id: MaterialId): string {
  return `ico_mat_${id}`;
}

export function getRunePhaserTextureKey(id: RuneId): string {
  return `ico_rune_${id}`;
}

export function getScrollPhaserTextureKey(): string {
  return 'ico_scroll';
}

/**
 * Preloads all 32x32 pixel-art weapon, armor, accessory, material, rune & scroll PNGs
 * into Phaser so ground drops and Kael's in-hand weapon match Bag/HUD 1:1.
 */
export function preloadItemIcons(scene: Phaser.Scene): void {
  const uniqueWeapons = new Set<string>();
  for (const list of Object.values(WEAPON_TIER_ICON)) {
    for (const id of list) uniqueWeapons.add(id);
  }
  for (const id of Object.values(WEAPON_SPECIAL_ICON)) {
    if (id) uniqueWeapons.add(id);
  }
  for (const id of uniqueWeapons) {
    scene.load.image(`ico_wpn_${id}`, `assets/icons/weapons/${id}.png`);
  }
  for (const slot of GEAR_SLOTS_RAVEN) {
    for (const rar of RARITIES) {
      scene.load.image(`ico_gear_${slot}_${rar}`, `assets/icons/raven/${slot}_${rar}.png`);
    }
  }
  for (const mat of ALL_MATERIALS) {
    scene.load.image(`ico_mat_${mat}`, MATERIAL_ICON_URL[mat]);
  }
  for (const r of RUNES) {
    scene.load.image(`ico_rune_${r}`, `assets/icons/raven/rune_${r}.png`);
  }
  scene.load.image('ico_scroll', 'assets/icons/raven/scroll.png');
}

/**
 * Generates an in-hand horizontal Phaser canvas texture built DIRECTLY from the item's
 * exact 32x32 PNG sprite rotated to face right (+x), plus subtle evolution/element aura glow.
 * Guarantees 1:1 visual parity between Ground Drop, Loot Popup, Bag/HUD Icon, and Kael's hand!
 */
export function ensureWeaponTexture(scene: Phaser.Scene, item: GearItem | null | undefined): string {
  if (!item) return 'sword_blade';
  const iconId = getWeaponIconId(item);
  const srcKey = `ico_wpn_${iconId}`;
  const wt = getItemWeaponType(item);
  const stage = getWeaponEvoStage(item.upgradeLevel);
  const elem = item.element ?? WEAPON_ARCHETYPES[wt].defaultElement;
  const outKey = `hand_${iconId}_${wt}_${item.rarity}_s${stage}_${elem}`;

  if (scene.textures.exists(outKey)) return outKey;
  if (!scene.textures.exists(srcKey)) return 'sword_blade';

  const sourceImg = scene.textures.get(srcKey).getSourceImage() as HTMLImageElement | HTMLCanvasElement | null;
  if (!sourceImg) return 'sword_blade';

  const cw = 48;
  const ch = 36;
  const canvas = document.createElement('canvas');
  canvas.width = cw;
  canvas.height = ch;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;

  // Evolution / Legendary / Elemental aura glow behind the exact sprite
  if (stage >= 1 || item.rarity === 'legendary' || elem !== 'physical') {
    const glowCss =
      item.rarity === 'legendary'
        ? '#fb923c'
        : stage >= 3
          ? '#facc15'
          : elem !== 'physical'
            ? ELEMENT_META[elem].color
            : WEAPON_ARCHETYPES[wt].colors.css;
    const rad = stage >= 3 ? 21 : stage === 2 ? 17 : 13;
    const grad = ctx.createRadialGradient(cw * 0.56, ch * 0.5, 2, cw * 0.56, ch * 0.5, rad);
    grad.addColorStop(0, `${glowCss}66`);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, cw, ch);
  }

  // Rotate the 32x32 '/' diagonal PNG into a crisp horizontal right-facing held weapon!
  // Standard '/' blades/axes/spears/hammers/scythes/rapiers/staffs/claws have handle bottom-left & tip top-right -> +45 deg aligns tip straight right (+x).
  // Bows ('/' wood belly top-left, string bottom-right) -> +135 deg aligns bow arc facing straight right (+x)!
  const rotRad = wt === 'bow' ? (3 * Math.PI) / 4 : Math.PI / 4;
  ctx.save();
  ctx.translate(cw * 0.5, ch * 0.5);
  ctx.rotate(rotRad);
  const drawSize = wt === 'greatsword' || wt === 'spear' || wt === 'scythe' ? 32 : 28;
  ctx.drawImage(sourceImg, -drawSize / 2, -drawSize / 2, drawSize, drawSize);
  ctx.restore();

  scene.textures.addCanvas(outKey, canvas);
  return outKey;
}
