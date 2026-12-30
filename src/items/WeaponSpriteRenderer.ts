import type Phaser from 'phaser';
import { ELEMENT_META } from '../config/elementConfig';
import { getWeaponEvoStage, WEAPON_ARCHETYPES, type WeaponEvoStage } from '../config/weaponsConfig';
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

let textureMgr: Phaser.Textures.TextureManager | null = null;
const evolvedUrlCache = new Map<string, string>();

export function registerItemTextureManager(tm: Phaser.Textures.TextureManager): void {
  textureMgr = tm;
  evolvedUrlCache.clear();
}

function getWeaponIconId(item: GearItem, overrideUpgradeLevel?: number): string {
  const lvl = overrideUpgradeLevel ?? item.upgradeLevel;
  const stage = getWeaponEvoStage(lvl);
  if (item.specialId && WEAPON_SPECIAL_ICON[item.specialId] && stage < 3) {
    return WEAPON_SPECIAL_ICON[item.specialId]!;
  }
  const wt = getItemWeaponType(item);
  const rarityBase = item.rarity === 'legendary' ? 3 : item.rarity === 'epic' ? 2 : item.rarity === 'rare' ? 1 : 0;
  // Every upgrade milestone (+3, +6, +9) advances the physical weapon model tier up to Mythic (3)!
  const tier = Math.min(3, rarityBase + stage) as 0 | 1 | 2 | 3;
  return WEAPON_TIER_ICON[wt][tier];
}

export function getWeaponPackIconUrl(item: GearItem, overrideUpgradeLevel?: number): string {
  return `assets/icons/weapons/${getWeaponIconId(item, overrideUpgradeLevel)}.png`;
}

export function getRuneIconDataUrl(runeId: RuneId): string {
  return `assets/icons/raven/rune_${runeId}.png`;
}

function getBaseGearUrl(item: GearItem, overrideUpgradeLevel?: number): string {
  if (item.slot === 'armor') return `assets/icons/raven/armor_${item.rarity}.png`;
  if (item.slot === 'helm') return `assets/icons/raven/helm_${item.rarity}.png`;
  if (item.slot === 'boots') return `assets/icons/raven/boots_${item.rarity}.png`;
  if (item.slot === 'ring') return `assets/icons/raven/ring_${item.rarity}.png`;
  if (item.slot === 'amulet') return `assets/icons/raven/amulet_${item.rarity}.png`;
  return getWeaponPackIconUrl(item, overrideUpgradeLevel);
}

export function getGearPhaserTextureKey(item: GearItem, overrideUpgradeLevel?: number): string {
  if (item.slot === 'armor' || item.slot === 'helm' || item.slot === 'boots' || item.slot === 'ring' || item.slot === 'amulet') {
    return `ico_gear_${item.slot}_${item.rarity}`;
  }
  return `ico_wpn_${getWeaponIconId(item, overrideUpgradeLevel)}`;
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
 * Draws a crisp 16-bit pixel-art evolved sprite onto an offscreen canvas:
 * - Stage 0 (+0..2): Original 32x32 pixel art
 * - Stage 1 (+3..5): 1px crisp elemental/azure aura outline + metallic glint pixels
 * - Stage 2 (+6..8): 2px runic violet/elemental silhouette aura + orbiting pixel sparks
 * - Stage 3 (+9..10): Blazing Mythic golden-white aura, radial halo & 4-point star flares!
 */
function buildEvolvedSpriteCanvas(
  sourceImg: HTMLImageElement | HTMLCanvasElement,
  stage: WeaponEvoStage,
  auraColor: string,
  outerColor: string,
  size = 40,
): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d', { willReadFrequently: true })!;
  ctx.imageSmoothingEnabled = false;

  const drawSize = 32;
  const pad = Math.floor((size - drawSize) / 2);

  // Draw base 32x32 sprite into temp canvas to read crisp alpha mask
  const base = document.createElement('canvas');
  base.width = size;
  base.height = size;
  const bctx = base.getContext('2d', { willReadFrequently: true })!;
  bctx.imageSmoothingEnabled = false;
  bctx.drawImage(sourceImg, pad, pad, drawSize, drawSize);

  const imgData = bctx.getImageData(0, 0, size, size);
  const d = imgData.data;
  const isSolid = (x: number, y: number): boolean => {
    if (x < 0 || y < 0 || x >= size || y >= size) return false;
    return d[(y * size + x) * 4 + 3] >= 128;
  };

  // 1. Subtle radial energy halo behind Stage 2+ & Mythic Stage 3
  if (stage >= 2) {
    const rad = stage >= 3 ? size * 0.48 : size * 0.4;
    const grad = ctx.createRadialGradient(size / 2, size / 2, 2, size / 2, size / 2, rad);
    grad.addColorStop(0, stage >= 3 ? 'rgba(250, 204, 21, 0.52)' : `${auraColor}44`);
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }

  // 2. Crisp 2px outer mythic/runic silhouette outline (Stage 2+)
  if (stage >= 2) {
    ctx.fillStyle = stage >= 3 ? '#facc15' : outerColor;
    ctx.globalAlpha = stage >= 3 ? 0.82 : 0.62;
    for (let y = 1; y < size - 1; y += 1) {
      for (let x = 1; x < size - 1; x += 1) {
        if (isSolid(x, y)) continue;
        if (
          isSolid(x - 2, y) || isSolid(x + 2, y) || isSolid(x, y - 2) || isSolid(x, y + 2) ||
          isSolid(x - 1, y - 1) || isSolid(x + 1, y - 1) || isSolid(x - 1, y + 1) || isSolid(x + 1, y + 1)
        ) {
          ctx.fillRect(x, y, 1, 1);
        }
      }
    }
    ctx.globalAlpha = 1;
  }

  // 3. Crisp 1px inner energy edge outline (Stage 1+)
  if (stage >= 1) {
    ctx.fillStyle = stage >= 3 ? '#fef08a' : auraColor;
    ctx.globalAlpha = stage >= 3 ? 0.96 : stage === 2 ? 0.9 : 0.82;
    for (let y = 1; y < size - 1; y += 1) {
      for (let x = 1; x < size - 1; x += 1) {
        if (isSolid(x, y)) continue;
        if (isSolid(x - 1, y) || isSolid(x + 1, y) || isSolid(x, y - 1) || isSolid(x, y + 1)) {
          ctx.fillRect(x, y, 1, 1);
        }
      }
    }
    ctx.globalAlpha = 1;
  }

  // 4. Composite the exact crisp 32x32 PNG sprite on top
  ctx.drawImage(base, 0, 0);

  // 5. Crisp 16-bit pixel star glints & mythic wing-sparks!
  const drawStar = (cx: number, cy: number, arm: number, col: string): void => {
    ctx.fillStyle = col;
    ctx.fillRect(cx - arm, cy, arm * 2 + 1, 1);
    ctx.fillRect(cx, cy - arm, 1, arm * 2 + 1);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(cx, cy, 1, 1);
  };

  if (stage === 1) {
    drawStar(size - 9, 9, 2, '#e0f2fe');
  } else if (stage === 2) {
    drawStar(size - 8, 8, 2, auraColor);
    drawStar(9, size - 10, 1, '#e9d5ff');
    ctx.fillStyle = auraColor;
    ctx.fillRect(7, 11, 2, 2);
    ctx.fillRect(size - 10, size - 9, 2, 2);
  } else if (stage >= 3) {
    drawStar(size - 7, 7, 3, '#fde047');
    drawStar(8, 10, 2, '#fef08a');
    drawStar(size - 9, size - 8, 2, auraColor);
    drawStar(9, size - 8, 1, '#ffffff');
    // Mythic floating crest pixels at top corners
    ctx.fillStyle = '#facc15';
    ctx.fillRect(size / 2 - 1, 2, 2, 2);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(size / 2, 1, 1, 1);
  }

  return c;
}

function getEvoPalette(item: GearItem): { aura: string; outer: string } {
  const isWpn = item.slot === 'mainHand' || item.slot === 'offHand';
  if (isWpn) {
    const wt = getItemWeaponType(item);
    const elem = item.element ?? WEAPON_ARCHETYPES[wt].defaultElement;
    const aura = elem !== 'physical' ? ELEMENT_META[elem].color : WEAPON_ARCHETYPES[wt].colors.css;
    const outer = item.rarity === 'legendary' ? '#fb923c' : '#c084fc';
    return { aura, outer };
  }
  if (item.rarity === 'legendary') return { aura: '#fb923c', outer: '#facc15' };
  if (item.rarity === 'epic') return { aura: '#c084fc', outer: '#a855f7' };
  if (item.rarity === 'rare') return { aura: '#38bdf8', outer: '#818cf8' };
  return { aura: '#7dd3fc', outer: '#c084fc' };
}

export function getGearIconDataUrl(item: GearItem, overrideUpgradeLevel?: number): string {
  const lvl = overrideUpgradeLevel ?? item.upgradeLevel;
  const stage = getWeaponEvoStage(lvl);
  const rawUrl = getBaseGearUrl(item, lvl);

  // Stage 0 (+0..2) uses raw crisp PNG directly; Stage 1+ (+3/+6/+9) composites live pixel evolution!
  if (stage === 0 || !textureMgr) return rawUrl;

  const texKey = getGearPhaserTextureKey(item, lvl);
  if (!textureMgr.exists(texKey)) return rawUrl;

  const { aura, outer } = getEvoPalette(item);
  const cacheKey = `${texKey}_s${stage}_${aura}_${outer}`;
  const cached = evolvedUrlCache.get(cacheKey);
  if (cached) return cached;

  const srcImg = textureMgr.get(texKey).getSourceImage() as HTMLImageElement | HTMLCanvasElement | null;
  if (!srcImg) return rawUrl;

  const evolved = buildEvolvedSpriteCanvas(srcImg, stage, aura, outer, 40);
  const dataUrl = evolved.toDataURL('image/png');
  evolvedUrlCache.set(cacheKey, dataUrl);
  return dataUrl;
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
 * Generates Kael's in-hand horizontal Phaser canvas texture directly from the item's
 * EXACT evolved 40x40 pixel sprite rotated to face right (+x).
 * Guarantees 1:1 visual parity between Blacksmith Upgrade Preview, Bag, HUD, Ground Drop, and Kael's hand!
 */
export function ensureWeaponTexture(scene: Phaser.Scene, item: GearItem | null | undefined): string {
  if (!item) return 'sword_blade';
  const iconId = getWeaponIconId(item);
  const srcKey = `ico_wpn_${iconId}`;
  const wt = getItemWeaponType(item);
  const stage = getWeaponEvoStage(item.upgradeLevel);
  const { aura, outer } = getEvoPalette(item);
  const outKey = `hand_${iconId}_${wt}_${item.rarity}_s${stage}_${aura.replace('#', '')}`;

  if (scene.textures.exists(outKey)) return outKey;
  if (!scene.textures.exists(srcKey)) return 'sword_blade';

  const sourceImg = scene.textures.get(srcKey).getSourceImage() as HTMLImageElement | HTMLCanvasElement | null;
  if (!sourceImg) return 'sword_blade';

  const evolved = stage > 0 ? buildEvolvedSpriteCanvas(sourceImg, stage, aura, outer, 40) : sourceImg;

  const cw = 52;
  const ch = 40;
  const canvas = document.createElement('canvas');
  canvas.width = cw;
  canvas.height = ch;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;

  // Rotate the '/' diagonal sprite into a crisp horizontal right-facing held weapon!
  const rotRad = wt === 'bow' ? (3 * Math.PI) / 4 : Math.PI / 4;
  ctx.save();
  ctx.translate(cw * 0.5, ch * 0.5);
  ctx.rotate(rotRad);
  const baseDraw = wt === 'greatsword' || wt === 'spear' || wt === 'scythe' ? 38 : 34;
  const drawSize = stage > 0 ? baseDraw : baseDraw - 4;
  ctx.drawImage(evolved, -drawSize / 2, -drawSize / 2, drawSize, drawSize);
  ctx.restore();

  scene.textures.addCanvas(outKey, canvas);
  return outKey;
}
