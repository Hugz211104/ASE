import type Phaser from 'phaser';
import { RUNES_CONFIG } from '../config/arpgConfig';
import { getWeaponEvoStage, WEAPON_ARCHETYPES, type WeaponEvoStage } from '../config/weaponsConfig';
import type { GearItem, Rarity, RuneId, SpecialItemId, WeaponType } from './ItemTypes';
import { getItemWeaponType } from './StatCalculator';

const W = 54;
const H = 24;
const CY = 12;

interface WeaponPalette {
  outline: string;
  grip: string;
  guardDark: string;
  guardLight: string;
  bladeDark: string;
  bladeMid: string;
  bladeEdge: string;
  rune: string;
  aura: string;
  gem: string;
}

const SPECIAL_PALETTES: Partial<Record<SpecialItemId, Partial<WeaponPalette>>> = {
  obsidian_fang: {
    bladeDark: '#111827',
    bladeMid: '#1e293b',
    bladeEdge: '#93c5fd',
    guardDark: '#334155',
    guardLight: '#cbd5e1',
    rune: '#38bdf8',
    aura: '#60a5fa',
    gem: '#38bdf8',
  },
  azure_edge: {
    bladeDark: '#0f766e',
    bladeMid: '#14b8a6',
    bladeEdge: '#ccfbf1',
    guardDark: '#134e4a',
    guardLight: '#5eead4',
    rune: '#99f6e4',
    aura: '#2dd4bf',
    gem: '#e0f2fe',
  },
  titan_cleaver: {
    bladeDark: '#431407',
    bladeMid: '#9a3412',
    bladeEdge: '#fde047',
    guardDark: '#7c2d12',
    guardLight: '#f59e0b',
    rune: '#fb923c',
    aura: '#f97316',
    gem: '#fef08a',
  },
  eclipse_katana: {
    bladeDark: '#2e1065',
    bladeMid: '#6b21a8',
    bladeEdge: '#f5d0fe',
    guardDark: '#581c87',
    guardLight: '#e879f9',
    rune: '#f0abfc',
    aura: '#d946ef',
    gem: '#fdf4ff',
  },
  bloodreaver_axe: {
    bladeDark: '#450a0a',
    bladeMid: '#991b1b',
    bladeEdge: '#fecaca',
    guardDark: '#7f1d1d',
    guardLight: '#f59e0b',
    rune: '#ef4444',
    aura: '#fb923c',
    gem: '#fef08a',
  },
  tempest_halberd: {
    bladeDark: '#064e3b',
    bladeMid: '#059669',
    bladeEdge: '#d1fae5',
    guardDark: '#065f46',
    guardLight: '#6ee7b7',
    rune: '#34d399',
    aura: '#a7f3d0',
    gem: '#fef08a',
  },
  nightfang_daggers: {
    bladeDark: '#042f2e',
    bladeMid: '#0f766e',
    bladeEdge: '#99f6e4',
    guardDark: '#115e59',
    guardLight: '#2dd4bf',
    rune: '#5eead4',
    aura: '#2dd4bf',
    gem: '#fde047',
  },
};

function getPalette(weaponType: WeaponType, rarity: Rarity, stage: WeaponEvoStage, specialId?: SpecialItemId): WeaponPalette {
  const arch = WEAPON_ARCHETYPES[weaponType];
  let base: WeaponPalette;
  if (rarity === 'legendary') {
    base = {
      outline: '#09090f',
      grip: '#431407',
      guardDark: '#b45309',
      guardLight: '#fde047',
      bladeDark: '#7c2d12',
      bladeMid: '#ea580c',
      bladeEdge: '#fef08a',
      rune: '#fb923c',
      aura: '#facc15',
      gem: '#ffffff',
    };
  } else if (rarity === 'epic') {
    base = {
      outline: '#090d16',
      grip: '#2e1065',
      guardDark: '#854d0e',
      guardLight: '#facc15',
      bladeDark: '#1e1b4b',
      bladeMid: '#4c1d95',
      bladeEdge: '#e9d5ff',
      rune: arch.colors.css,
      aura: '#f0abfc',
      gem: '#facc15',
    };
  } else if (rarity === 'rare') {
    base = {
      outline: '#090d16',
      grip: '#1e3a5f',
      guardDark: '#475569',
      guardLight: '#93c5fd',
      bladeDark: '#1e3a8a',
      bladeMid: '#3b82f6',
      bladeEdge: '#e0f2fe',
      rune: arch.colors.css,
      aura: '#38bdf8',
      gem: '#38bdf8',
    };
  } else {
    base = {
      outline: '#0b0f18',
      grip: '#5c3a21',
      guardDark: '#475569',
      guardLight: '#94a3b8',
      bladeDark: '#475569',
      bladeMid: '#94a3b8',
      bladeEdge: '#f1f5f9',
      rune: arch.colors.css,
      aura: arch.colors.css,
      gem: '#38bdf8',
    };
  }

  if (specialId && SPECIAL_PALETTES[specialId]) {
    base = { ...base, ...SPECIAL_PALETTES[specialId] };
  }
  // High upgrade stages gild the guard & intensify the rune/aura core
  if (stage >= 2) {
    base = { ...base, guardDark: '#92400e', guardLight: '#facc15' };
  }
  if (stage >= 3) {
    base = { ...base, guardLight: '#fef08a', gem: '#ffffff' };
  }
  return base;
}

class PixelCanvas {
  readonly canvas: HTMLCanvasElement;
  readonly ctx: CanvasRenderingContext2D;

  constructor(readonly w: number, readonly h: number) {
    this.canvas = document.createElement('canvas');
    this.canvas.width = w;
    this.canvas.height = h;
    this.ctx = this.canvas.getContext('2d', { willReadFrequently: true })!;
    this.ctx.imageSmoothingEnabled = false;
  }

  px(x: number, y: number, color: string, alpha = 1): void {
    const ix = Math.round(x);
    const iy = Math.round(y);
    if (ix < 0 || ix >= this.w || iy < 0 || iy >= this.h) return;
    this.ctx.globalAlpha = alpha;
    this.ctx.fillStyle = color;
    this.ctx.fillRect(ix, iy, 1, 1);
    this.ctx.globalAlpha = 1;
  }

  rect(x: number, y: number, w: number, h: number, color: string, alpha = 1): void {
    this.ctx.globalAlpha = alpha;
    this.ctx.fillStyle = color;
    this.ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
    this.ctx.globalAlpha = 1;
  }

  sym(x: number, dy: number, color: string, alpha = 1): void {
    this.px(x, CY - dy, color, alpha);
    if (dy !== 0) this.px(x, CY + dy, color, alpha);
  }

  symRect(x: number, dyTop: number, w: number, h: number, color: string, alpha = 1): void {
    this.rect(x, CY - dyTop - h + 1, w, h, color, alpha);
    this.rect(x, CY + dyTop, w, h, color, alpha);
  }

  addOutline(outlineColor: string): void {
    const img = this.ctx.getImageData(0, 0, this.w, this.h);
    const d = img.data;
    const solid = (x: number, y: number): boolean => {
      if (x < 0 || x >= this.w || y < 0 || y >= this.h) return false;
      return d[(y * this.w + x) * 4 + 3] >= 200;
    };
    const toMark: Array<[number, number]> = [];
    for (let y = 0; y < this.h; y += 1) {
      for (let x = 0; x < this.w; x += 1) {
        if (solid(x, y)) continue;
        if (solid(x - 1, y) || solid(x + 1, y) || solid(x, y - 1) || solid(x, y + 1)) {
          toMark.push([x, y]);
        }
      }
    }
    this.ctx.fillStyle = outlineColor;
    for (const [x, y] of toMark) this.ctx.fillRect(x, y, 1, 1);
  }
}

function drawLongsword(p: PixelCanvas, pal: WeaponPalette, stage: WeaponEvoStage, lvl: number): void {
  // Pommel & Grip
  p.rect(4, CY - 1, 6, 3, pal.grip);
  p.rect(2, CY - 2, 2, 5, stage >= 1 ? pal.guardLight : pal.guardDark);
  if (stage >= 2) p.px(2, CY, pal.gem);
  if (stage >= 3) { p.px(1, CY, pal.aura); p.sym(2, 3, pal.guardLight); }

  // Crossguard — evolves from flat bar -> winged guard -> swept golden horns -> radiant crest
  if (stage === 0) {
    p.rect(10, CY - 4, 2, 9, pal.guardDark);
    p.rect(10, CY - 3, 1, 7, pal.guardLight);
  } else if (stage === 1) {
    p.rect(10, CY - 5, 2, 11, pal.guardDark);
    p.rect(11, CY - 6, 2, 2, pal.guardLight);
    p.rect(11, CY + 5, 2, 2, pal.guardLight);
    p.px(10, CY, pal.gem);
  } else if (stage === 2) {
    p.rect(9, CY - 5, 3, 11, pal.guardDark);
    p.rect(11, CY - 7, 3, 2, pal.guardLight);
    p.rect(11, CY + 6, 3, 2, pal.guardLight);
    p.sym(14, 7, pal.rune);
    p.rect(10, CY - 1, 2, 3, pal.gem);
  } else {
    p.rect(9, CY - 6, 3, 13, pal.guardDark);
    p.rect(11, CY - 8, 4, 2, pal.guardLight);
    p.rect(11, CY + 7, 4, 2, pal.guardLight);
    p.sym(15, 8, pal.aura);
    p.sym(16, 7, pal.rune);
    p.rect(10, CY - 1, 3, 3, pal.gem);
  }

  // Blade length grows noticeably with stage
  const len = stage === 0 ? 22 : stage === 1 ? 26 : stage === 2 ? 31 : 36;
  const x0 = 12;
  const halfH = stage >= 2 ? 2 : 2;

  for (let i = 0; i < len; i += 1) {
    const x = x0 + i;
    const taper = i > len - 6 ? Math.floor((i - (len - 6)) / 2) : 0;
    const hh = Math.max(0, halfH - taper);
    for (let dy = -hh; dy <= hh; dy += 1) {
      let col = pal.bladeMid;
      if (Math.abs(dy) === hh) col = pal.bladeEdge;
      else if (dy === 0 && stage >= 1 && i < len - 5) col = stage >= 2 ? pal.rune : pal.bladeDark;
      else if (dy > 0) col = pal.bladeDark;
      p.px(x, CY + dy, col);
    }
    // Stage 1+: subtle fuller gleams; Stage 2+: ricasso side-flanges & glowing rune ticks
    if (stage >= 2 && (i === 5 || i === 6)) {
      p.sym(x, 3, pal.guardLight);
    }
    if (stage >= 2 && i > 8 && i < len - 7 && i % 4 === 0) {
      p.px(x, CY, '#ffffff');
    }
    // Stage 3: floating outer energy wing-prongs + blazing spine
    if (stage === 3 && i >= 6 && i <= len - 8 && i % 2 === 0) {
      p.sym(x, 4, pal.aura, 0.85);
      if (i % 6 === 0) p.sym(x, 5, '#ffffff', 0.9);
    }
  }
  // Extra tip gleam for higher upgrades inside stage
  p.px(x0 + len, CY, lvl >= 4 ? '#ffffff' : pal.bladeEdge);
  if (stage >= 3) {
    p.px(x0 + len + 1, CY, pal.aura);
    p.px(x0 + len + 2, CY, '#ffffff');
  }
}

function drawGreatsword(p: PixelCanvas, pal: WeaponPalette, stage: WeaponEvoStage, _lvl: number): void {
  // Heavy long grip + counterweight pommel
  p.rect(2, CY - 1, 9, 3, pal.grip);
  p.rect(1, CY - 2, 2, 5, pal.guardLight);
  if (stage >= 2) p.rect(0, CY - 1, 2, 3, pal.gem);

  // Massive crossguard
  const gh = stage === 0 ? 5 : stage === 1 ? 7 : stage === 2 ? 8 : 9;
  p.rect(11, CY - gh, 3, gh * 2 + 1, pal.guardDark);
  p.rect(12, CY - gh + 1, 2, gh * 2 - 1, pal.guardLight);
  if (stage >= 1) {
    p.sym(14, gh, pal.guardLight);
    p.sym(15, gh - 1, pal.bladeEdge);
  }
  if (stage >= 2) {
    p.rect(11, CY - 1, 3, 3, pal.gem);
    p.sym(16, gh, pal.rune);
  }

  // Colossal slab blade
  const len = stage === 0 ? 25 : stage === 1 ? 29 : stage === 2 ? 33 : 37;
  const x0 = 14;
  for (let i = 0; i < len; i += 1) {
    const x = x0 + i;
    const isTip = i > len - 6;
    const baseHalf = stage >= 2 ? 4 : 3;
    const hh = isTip ? Math.max(0, baseHalf - Math.floor((i - (len - 6)) * 0.8)) : baseHalf;

    // Stage 1+: notched ricasso; Stage 2+: dragon-tooth serrations along upper/lower edge
    const notch = (stage >= 1 && i >= 2 && i <= 4) || (stage >= 2 && i >= 10 && i <= len - 8 && i % 6 === 0);
    const drawHalf = notch ? Math.max(1, hh - 1) : hh;

    for (let dy = -drawHalf; dy <= drawHalf; dy += 1) {
      let col = pal.bladeMid;
      if (Math.abs(dy) === drawHalf) col = pal.bladeEdge;
      else if (Math.abs(dy) <= (stage === 3 ? 1 : 0) && i > 2 && i < len - 5) {
        col = stage >= 2 ? (dy === 0 ? '#ffffff' : pal.rune) : pal.bladeDark;
      } else if (dy > 0) col = pal.bladeDark;
      p.px(x, CY + dy, col);
    }
    // Stage 3: Split volcanic/relic energy prongs & molten floating edge flares
    if (stage === 3 && i >= 8 && i <= len - 6 && i % 3 === 0) {
      p.sym(x, drawHalf + 2, pal.aura, 0.88);
    }
  }

  if (stage === 3) {
    // Split twin blazing prongs at the tip!
    const tx = x0 + len - 2;
    p.sym(tx + 1, 2, pal.bladeEdge);
    p.sym(tx + 2, 2, pal.rune);
    p.sym(tx + 3, 1, pal.aura);
    p.px(tx + 2, CY, '#ffffff');
    p.px(tx + 4, CY, '#ffffff');
  } else {
    p.px(x0 + len, CY, pal.bladeEdge);
  }
}

function drawKatana(p: PixelCanvas, pal: WeaponPalette, stage: WeaponEvoStage, _lvl: number): void {
  // Tsuka (wrapped hilt) with diamond cloth wrap
  p.rect(3, CY, 8, 2, pal.grip);
  for (let x = 4; x <= 9; x += 2) p.px(x, CY, pal.guardLight);
  p.rect(2, CY, 1, 2, pal.guardDark);

  // Tsuba (handguard) — evolves from tiny disc -> ornate hex -> crescent bloom -> spirit halo
  if (stage === 0) {
    p.rect(11, CY - 2, 2, 6, pal.guardDark);
  } else if (stage === 1) {
    p.rect(11, CY - 3, 2, 8, pal.guardLight);
    p.px(11, CY, pal.gem);
  } else if (stage === 2) {
    p.rect(10, CY - 4, 3, 9, pal.guardDark);
    p.rect(11, CY - 4, 2, 9, pal.guardLight);
    p.px(13, CY - 5, pal.rune);
    p.px(13, CY + 5, pal.rune);
    p.px(11, CY, pal.gem);
  } else {
    p.rect(10, CY - 5, 3, 11, pal.guardLight);
    p.sym(13, 6, pal.aura);
    p.sym(9, 5, pal.rune);
    p.rect(11, CY - 1, 2, 3, '#ffffff');
  }

  // Sleek upward-curving blade (subtle sori curvature!)
  const len = stage === 0 ? 25 : stage === 1 ? 29 : stage === 2 ? 34 : 39;
  const x0 = 13;
  for (let i = 0; i < len; i += 1) {
    const x = x0 + i;
    const t = i / len;
    const curveY = Math.round(CY + 1 - t * t * (stage >= 2 ? 4.5 : 3.2));
    const thick = i > len - 4 ? 1 : 2;
    // Spine (mune)
    p.px(x, curveY - 1, pal.bladeDark);
    // Body + hamon wave
    p.px(x, curveY, stage >= 1 && i % 3 === 0 ? pal.bladeEdge : pal.bladeMid);
    // Razor cutting edge (ha)
    if (thick >= 2) {
      p.px(x, curveY + 1, stage >= 2 ? (i % 2 === 0 ? '#ffffff' : pal.rune) : pal.bladeEdge);
    }
    // Stage 2+: luminous sakura/violet edge wake
    if (stage >= 2 && i > 4 && i < len - 2) {
      p.px(x, curveY + 2, pal.aura, stage === 3 ? 0.8 : 0.45);
    }
    // Stage 3: phantom upper energy twin-curve
    if (stage === 3 && i > 8 && i % 2 === 0) {
      p.px(x, curveY - 3, pal.aura, 0.75);
    }
  }
  const tipY = Math.round(CY + 1 - (stage >= 2 ? 4.5 : 3.2));
  p.px(x0 + len, tipY, '#ffffff');
  if (stage >= 3) p.px(x0 + len + 1, tipY - 1, pal.aura);
}

function drawBattleaxe(p: PixelCanvas, pal: WeaponPalette, stage: WeaponEvoStage, _lvl: number): void {
  // Long reinforced haft/shaft
  const shaftLen = stage === 0 ? 28 : stage === 1 ? 31 : stage === 2 ? 35 : 39;
  p.rect(3, CY - 1, shaftLen, 3, pal.grip);
  p.rect(2, CY - 2, 2, 5, pal.guardDark);
  // Metal shaft bands
  for (let x = 8; x < shaftLen; x += 6) {
    p.rect(x, CY - 1, 2, 3, stage >= 2 ? pal.guardLight : pal.guardDark);
  }

  const headX = 3 + shaftLen - 9;

  // Top spear-spike crown (Stage 1+)
  if (stage >= 1) {
    const spikeLen = stage === 1 ? 5 : stage === 2 ? 8 : 11;
    for (let i = 0; i < spikeLen; i += 1) {
      const x = headX + 8 + i;
      const hh = i < 3 ? 1 : 0;
      for (let dy = -hh; dy <= hh; dy += 1) p.px(x, CY + dy, dy === 0 ? pal.bladeEdge : pal.bladeMid);
    }
    if (stage === 3) p.px(headX + 8 + spikeLen, CY, '#ffffff');
  }

  // Axe Blade Head!
  // Stage 0: Heavy single-sided war axe (extends downward/upward asymmetrically)
  // Stage 1+: EVOLVES INTO DOUBLE-HEADED LABRYS!
  const drawHalfHead = (dir: 1 | -1): void => {
    const reachY = stage === 0 ? 7 : stage === 1 ? 7 : stage === 2 ? 9 : 10;
    const widthX = stage >= 2 ? 11 : 9;
    for (let dy = 2; dy <= reachY; dy += 1) {
      const flare = Math.floor((dy / reachY) * 4);
      const xStart = headX - flare + (stage >= 2 && dy >= reachY - 1 ? -2 : 0); // hooked beard!
      const xEnd = headX + widthX + flare - 3;
      for (let x = xStart; x <= xEnd; x += 1) {
        const isEdge = dy >= reachY - 1 || x === xEnd || x === xStart;
        let col = pal.bladeMid;
        if (isEdge) col = stage >= 2 && dy === reachY ? pal.rune : pal.bladeEdge;
        else if (dy < reachY - 3) col = pal.bladeDark;
        p.px(x, CY + dir * dy, col);
      }
      // Stage 3: blazing furnace outer crescent energy!
      if (stage === 3 && dy >= reachY - 2) {
        p.px(headX + widthX + flare - 1, CY + dir * (dy + 1), pal.aura, 0.9);
        p.px(headX - flare - 2, CY + dir * (dy + 1), pal.aura, 0.9);
      }
    }
  };

  drawHalfHead(1);
  if (stage >= 1) {
    drawHalfHead(-1); // Double-headed labrys evolution at +3!
  } else {
    // Stage 0 back hammer-spike
    p.rect(headX + 1, CY - 4, 4, 3, pal.bladeDark);
    p.rect(headX + 2, CY - 5, 2, 1, pal.bladeEdge);
  }

  // Central socket collar + glowing furnace core (Stage 2+)
  p.rect(headX + 1, CY - 2, 6, 5, pal.guardDark);
  p.rect(headX + 2, CY - 1, 4, 3, stage >= 2 ? pal.rune : pal.guardLight);
  if (stage >= 2) p.px(headX + 4, CY, '#ffffff');
}

function drawSpear(p: PixelCanvas, pal: WeaponPalette, stage: WeaponEvoStage, _lvl: number): void {
  // Extra-long polearm shaft
  const shaftEnd = stage === 0 ? 31 : stage === 1 ? 33 : stage === 2 ? 35 : 37;
  p.rect(2, CY - 1, shaftEnd - 2, 2, pal.grip);
  p.rect(1, CY - 1, 2, 3, pal.guardDark);
  if (stage >= 1) {
    for (let x = 7; x < shaftEnd - 3; x += 7) p.rect(x, CY - 1, 2, 3, pal.guardLight);
  }
  if (stage >= 2) {
    for (let x = 10; x < shaftEnd - 4; x += 7) p.px(x, CY, pal.rune);
  }

  // Collar + red/elemental war tassel (Stage 1+)
  p.rect(shaftEnd - 2, CY - 2, 3, 5, pal.guardLight);
  if (stage >= 1) {
    const tasselCol = stage >= 3 ? pal.aura : stage === 2 ? pal.rune : '#ef4444';
    p.rect(shaftEnd - 4, CY + 2, 3, 2, tasselCol);
    p.rect(shaftEnd - 6, CY + 3, 3, 2, tasselCol);
    if (stage >= 2) {
      p.rect(shaftEnd - 4, CY - 4, 3, 2, tasselCol);
    }
  }

  // Spearhead evolution:
  // Stage 0: Classic leaf spearhead
  // Stage 1: Winged partisan lance
  // Stage 2: Ornate Halberd (swept crescent axe wing + back armor-spike!)
  // Stage 3: Divine Dragon-Trident Halberd with blazing energy prongs!
  const headLen = stage === 0 ? 11 : stage === 1 ? 13 : stage === 2 ? 15 : 16;
  for (let i = 0; i < headLen; i += 1) {
    const x = shaftEnd + 1 + i;
    const hh = i < 3 ? 2 : i < headLen - 4 ? (stage >= 2 ? 2 : 1) : i < headLen - 1 ? 1 : 0;
    for (let dy = -hh; dy <= hh; dy += 1) {
      let col = pal.bladeMid;
      if (Math.abs(dy) === hh) col = pal.bladeEdge;
      else if (dy === 0 && stage >= 1) col = stage >= 2 ? '#ffffff' : pal.rune;
      p.px(x, CY + dy, col);
    }
  }

  if (stage === 1) {
    // Winged partisan side-prongs
    p.sym(shaftEnd + 1, 3, pal.guardLight);
    p.sym(shaftEnd + 2, 4, pal.bladeEdge);
    p.sym(shaftEnd + 3, 3, pal.bladeMid);
  } else if (stage >= 2) {
    // Swept Halberd crescent axe-wing on lower side + armor-piercing beak on upper side!
    for (let dy = 3; dy <= (stage === 3 ? 8 : 7); dy += 1) {
      const span = dy <= 5 ? 5 : 7;
      for (let dx = -2; dx < span - 2; dx += 1) {
        const isEdge = dy >= (stage === 3 ? 7 : 6) || dx === span - 3;
        p.px(shaftEnd + dx, CY + dy, isEdge ? pal.bladeEdge : pal.bladeMid);
      }
    }
    // Upper hooked beak / energy wing
    p.rect(shaftEnd - 1, CY - 5, 4, 3, pal.bladeMid);
    p.rect(shaftEnd + 1, CY - 7, 3, 2, pal.bladeEdge);
    p.px(shaftEnd + 4, CY - 6, pal.rune);
  }
  if (stage === 3) {
    // Divine dragon-lance floating energy trident prongs!
    for (let i = 3; i <= 12; i += 2) {
      p.sym(shaftEnd + i, 4 + Math.floor(i / 6), pal.aura, 0.85);
    }
    p.px(shaftEnd + headLen + 1, CY, '#ffffff');
  }
}

function drawTwinDaggers(p: PixelCanvas, pal: WeaponPalette, stage: WeaponEvoStage, _lvl: number): void {
  // Compact assassin grip + ring pommel
  p.rect(5, CY - 1, 6, 3, pal.grip);
  p.rect(2, CY - 2, 3, 5, pal.guardDark);
  p.px(3, CY, '#000000', 0); // ring pommel look
  p.px(2, CY, pal.guardLight);
  if (stage >= 1) {
    // Knuckle-guard crescent
    p.rect(5, CY + 2, 6, 1, pal.guardLight);
    p.px(11, CY + 2, pal.guardLight);
  }

  // Swept dagger guard
  p.rect(11, CY - 3, 2, 7, pal.guardDark);
  p.rect(11, CY - 2, 2, 5, pal.guardLight);
  if (stage >= 2) {
    p.sym(13, 4, pal.rune);
    p.px(11, CY, pal.gem);
  }

  // Blade evolves from straight dirk -> curved serrated kukri -> dual-hook venom fang -> shadow-reaper twin-fang!
  const len = stage === 0 ? 15 : stage === 1 ? 18 : stage === 2 ? 22 : 26;
  const x0 = 13;
  for (let i = 0; i < len; i += 1) {
    const x = x0 + i;
    const t = i / len;
    const curveY = stage === 0 ? CY : Math.round(CY + Math.sin(t * Math.PI) * (stage >= 2 ? 2.5 : 1.6));
    const hh = i > len - 4 ? 0 : 1;
    p.px(x, curveY - hh, pal.bladeEdge);
    p.px(x, curveY, stage >= 2 && i % 2 === 0 ? pal.rune : pal.bladeMid);
    if (hh >= 1) p.px(x, curveY + hh, pal.bladeDark);

    // Stage 1+: serrated spine notches
    if (stage >= 1 && i > 4 && i < len - 5 && i % 4 === 0) {
      p.px(x, curveY - 2, pal.bladeEdge);
    }
    // Stage 2+: reverse venom fang hook near the tip
    if (stage >= 2 && i === len - 6) {
      p.px(x, curveY + 2, pal.bladeEdge);
      p.px(x - 1, curveY + 3, pal.rune);
    }
    // Stage 3: floating twin phantom energy blade parallel to the fang!
    if (stage === 3 && i >= 3 && i <= len - 2) {
      p.px(x + 2, curveY - 4, i % 2 === 0 ? '#ffffff' : pal.aura, 0.9);
      p.px(x + 1, curveY + 4, pal.aura, 0.72);
    }
  }
  p.px(x0 + len, CY, '#ffffff');
}

function renderWeaponPixelCanvas(
  weaponType: WeaponType,
  rarity: Rarity,
  upgradeLevel: number,
  specialId?: SpecialItemId,
): HTMLCanvasElement {
  const stage = getWeaponEvoStage(upgradeLevel);
  const pal = getPalette(weaponType, rarity, stage, specialId);
  const pc = new PixelCanvas(W, H);

  if (weaponType === 'longsword') drawLongsword(pc, pal, stage, upgradeLevel);
  else if (weaponType === 'greatsword') drawGreatsword(pc, pal, stage, upgradeLevel);
  else if (weaponType === 'katana') drawKatana(pc, pal, stage, upgradeLevel);
  else if (weaponType === 'battleaxe') drawBattleaxe(pc, pal, stage, upgradeLevel);
  else if (weaponType === 'spear') drawSpear(pc, pal, stage, upgradeLevel);
  else drawTwinDaggers(pc, pal, stage, upgradeLevel);

  pc.addOutline(pal.outline);
  return pc.canvas;
}

const iconCache = new Map<string, string>();

export function getWeaponTextureKey(item: GearItem, overrideUpgradeLevel?: number): string {
  const wt = getItemWeaponType(item);
  const lvl = overrideUpgradeLevel ?? item.upgradeLevel;
  const stage = getWeaponEvoStage(lvl);
  return `wpn_${wt}_${item.rarity}_${item.specialId ?? 'std'}_s${stage}_l${lvl}`;
}

export function ensureWeaponTexture(scene: Phaser.Scene, item: GearItem | null | undefined): string {
  if (!item) return 'sword_blade';
  const key = getWeaponTextureKey(item);
  if (!scene.textures.exists(key)) {
    const wt = getItemWeaponType(item);
    const canvas = renderWeaponPixelCanvas(wt, item.rarity, item.upgradeLevel, item.specialId);
    scene.textures.addCanvas(key, canvas);
  }
  return key;
}

export function getWeaponIconDataUrl(item: GearItem, overrideUpgradeLevel?: number): string {
  const lvl = overrideUpgradeLevel ?? item.upgradeLevel;
  const key = getWeaponTextureKey(item, lvl);
  const cached = iconCache.get(key);
  if (cached) return cached;

  const wt = getItemWeaponType(item);
  const stage = getWeaponEvoStage(lvl);
  const src = renderWeaponPixelCanvas(wt, item.rarity, lvl, item.specialId);
  const arch = WEAPON_ARCHETYPES[wt];

  const out = document.createElement('canvas');
  out.width = W * 2;
  out.height = H * 2;
  const ctx = out.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;

  // Subtle radial energy glow behind evolved or legendary weapons
  if (stage >= 1 || item.rarity === 'legendary') {
    const grad = ctx.createRadialGradient(out.width * 0.56, out.height * 0.5, 4, out.width * 0.56, out.height * 0.5, out.width * 0.48);
    grad.addColorStop(
      0,
      item.rarity === 'legendary'
        ? 'rgba(251,146,60,0.52)'
        : stage >= 3
          ? 'rgba(250,204,21,0.42)'
          : stage === 2
            ? 'rgba(192,132,252,0.34)'
            : `${arch.colors.css}38`,
    );
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, out.width, out.height);
  }

  ctx.drawImage(src, 0, 0, out.width, out.height);
  const url = out.toDataURL('image/png');
  iconCache.set(key, url);
  return url;
}

function getGearTierColors(rarity: Rarity, stage: WeaponEvoStage, specialId?: SpecialItemId): { main: string; trim: string; gem: string } {
  if (specialId === 'shadowscale_coat') return { main: '#1e1b4b', trim: '#c084fc', gem: '#38bdf8' };
  if (rarity === 'legendary') return { main: '#7c2d12', trim: '#fde047', gem: '#ffffff' };
  if (rarity === 'epic') return { main: '#3b0764', trim: stage >= 2 ? '#facc15' : '#c084fc', gem: '#f0abfc' };
  if (rarity === 'rare') return { main: '#1d4ed8', trim: stage >= 2 ? '#facc15' : '#38bdf8', gem: '#bae6fd' };
  return { main: '#475569', trim: stage >= 2 ? '#facc15' : '#94a3b8', gem: '#e2e8f0' };
}

function finalizeIconCanvas(pc: PixelCanvas, rarity: Rarity, stage: WeaponEvoStage): string {
  pc.addOutline('#090d16');
  const out = document.createElement('canvas');
  out.width = pc.w * 2;
  out.height = pc.h * 2;
  const ctx = out.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  if (rarity === 'legendary' || stage >= 2) {
    const grad = ctx.createRadialGradient(out.width / 2, out.height / 2, 2, out.width / 2, out.height / 2, out.width * 0.48);
    grad.addColorStop(0, rarity === 'legendary' ? 'rgba(251,146,60,0.48)' : 'rgba(192,132,252,0.32)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, out.width, out.height);
  }
  ctx.drawImage(pc.canvas, 0, 0, out.width, out.height);
  return out.toDataURL('image/png');
}

export function getArmorIconDataUrl(item: GearItem, overrideUpgradeLevel?: number): string {
  const lvl = overrideUpgradeLevel ?? item.upgradeLevel;
  const stage = getWeaponEvoStage(lvl);
  const key = `arm_${item.rarity}_${item.specialId ?? 'std'}_s${stage}`;
  const cached = iconCache.get(key);
  if (cached) return cached;

  const pc = new PixelCanvas(28, 24);
  const { main, trim, gem } = getGearTierColors(item.rarity, stage, item.specialId);

  pc.rect(9, 4, 10, 15, main);
  pc.rect(7, 13, 14, 8, main);
  pc.rect(6, 17, 16, 4, main);
  pc.rect(11, 3, 6, 3, trim);
  pc.rect(13, 6, 2, 14, trim);
  const pw = stage === 0 ? 3 : stage === 1 ? 4 : 5;
  pc.rect(9 - pw, 5, pw + 1, 4 + (stage >= 2 ? 1 : 0), trim);
  pc.rect(18, 5, pw + 1, 4 + (stage >= 2 ? 1 : 0), trim);
  if (stage >= 1 || item.rarity === 'legendary') pc.rect(12, 8, 4, 3, gem);
  if (stage >= 2) {
    pc.rect(6, 20, 16, 1, trim);
    pc.px(13, 9, '#38bdf8');
    pc.px(14, 9, '#38bdf8');
  }
  if (stage >= 3 || item.rarity === 'legendary') {
    pc.px(5, 4, '#facc15');
    pc.px(22, 4, '#facc15');
    pc.px(13, 2, '#fef08a');
    pc.px(14, 2, '#fef08a');
  }
  const url = finalizeIconCanvas(pc, item.rarity, stage);
  iconCache.set(key, url);
  return url;
}

export function getHelmIconDataUrl(item: GearItem, overrideUpgradeLevel?: number): string {
  const lvl = overrideUpgradeLevel ?? item.upgradeLevel;
  const stage = getWeaponEvoStage(lvl);
  const key = `hlm_${item.rarity}_s${stage}`;
  const cached = iconCache.get(key);
  if (cached) return cached;

  const pc = new PixelCanvas(28, 24);
  const { main, trim, gem } = getGearTierColors(item.rarity, stage);
  // Dome & visor
  pc.rect(9, 6, 10, 12, main);
  pc.rect(7, 9, 14, 9, main);
  pc.rect(10, 4, 8, 3, trim);
  pc.rect(8, 12, 12, 2, '#090d16'); // visor slit
  pc.rect(10, 12, 3, 2, gem); // glowing eyes
  pc.rect(15, 12, 3, 2, gem);
  pc.rect(13, 6, 2, 11, trim);
  // Horns / crown wings at higher tiers
  if (stage >= 1 || item.rarity !== 'common') {
    pc.rect(5, 7, 2, 5, trim);
    pc.rect(21, 7, 2, 5, trim);
    pc.px(4, 5, trim);
    pc.px(23, 5, trim);
  }
  if (stage >= 2 || item.rarity === 'legendary') {
    pc.rect(12, 2, 4, 3, '#facc15');
    pc.px(3, 3, '#fef08a');
    pc.px(24, 3, '#fef08a');
  }
  const url = finalizeIconCanvas(pc, item.rarity, stage);
  iconCache.set(key, url);
  return url;
}

export function getBootsIconDataUrl(item: GearItem, overrideUpgradeLevel?: number): string {
  const lvl = overrideUpgradeLevel ?? item.upgradeLevel;
  const stage = getWeaponEvoStage(lvl);
  const key = `bts_${item.rarity}_s${stage}`;
  const cached = iconCache.get(key);
  if (cached) return cached;

  const pc = new PixelCanvas(28, 24);
  const { main, trim, gem } = getGearTierColors(item.rarity, stage);
  // Pair of medieval greaves
  pc.rect(5, 5, 6, 11, main);
  pc.rect(5, 14, 9, 5, main);
  pc.rect(5, 5, 6, 2, trim);
  pc.rect(15, 6, 6, 11, main);
  pc.rect(15, 15, 9, 5, main);
  pc.rect(15, 6, 6, 2, trim);
  // Speed wings!
  if (stage >= 1 || item.rarity !== 'common') {
    pc.rect(2, 7, 3, 2, trim);
    pc.rect(3, 9, 2, 2, gem);
    pc.rect(21, 8, 3, 2, trim);
    pc.rect(21, 10, 2, 2, gem);
  }
  if (stage >= 2 || item.rarity === 'legendary') {
    pc.px(1, 5, '#fef08a');
    pc.px(25, 6, '#fef08a');
  }
  const url = finalizeIconCanvas(pc, item.rarity, stage);
  iconCache.set(key, url);
  return url;
}

export function getRingIconDataUrl(item: GearItem, overrideUpgradeLevel?: number): string {
  const lvl = overrideUpgradeLevel ?? item.upgradeLevel;
  const stage = getWeaponEvoStage(lvl);
  const key = `rng_${item.rarity}_s${stage}`;
  const cached = iconCache.get(key);
  if (cached) return cached;

  const pc = new PixelCanvas(28, 24);
  const { main, trim, gem } = getGearTierColors(item.rarity, stage);
  // Band
  pc.rect(9, 8, 10, 2, trim);
  pc.rect(9, 17, 10, 2, trim);
  pc.rect(7, 10, 2, 7, trim);
  pc.rect(19, 10, 2, 7, trim);
  pc.rect(8, 9, 2, 2, main);
  pc.rect(18, 9, 2, 2, main);
  // Crest gemstone
  pc.rect(11, 4, 6, 6, trim);
  pc.rect(12, 5, 4, 4, gem);
  pc.px(13, 6, '#ffffff');
  if (stage >= 2 || item.rarity === 'legendary') {
    pc.px(9, 4, '#facc15');
    pc.px(18, 4, '#facc15');
    pc.px(13, 2, '#fef08a');
    pc.px(14, 2, '#fef08a');
  }
  const url = finalizeIconCanvas(pc, item.rarity, stage);
  iconCache.set(key, url);
  return url;
}

export function getAmuletIconDataUrl(item: GearItem, overrideUpgradeLevel?: number): string {
  const lvl = overrideUpgradeLevel ?? item.upgradeLevel;
  const stage = getWeaponEvoStage(lvl);
  const key = `amu_${item.rarity}_s${stage}`;
  const cached = iconCache.get(key);
  if (cached) return cached;

  const pc = new PixelCanvas(28, 24);
  const { main, trim, gem } = getGearTierColors(item.rarity, stage);
  // Chain arc
  pc.rect(10, 3, 8, 1, trim);
  pc.rect(8, 4, 2, 3, trim);
  pc.rect(18, 4, 2, 3, trim);
  pc.rect(9, 7, 2, 3, trim);
  pc.rect(17, 7, 2, 3, trim);
  // Pendant medallion
  pc.rect(10, 10, 8, 9, trim);
  pc.rect(11, 11, 6, 7, main);
  pc.rect(12, 12, 4, 5, gem);
  pc.px(13, 13, '#ffffff');
  pc.rect(12, 19, 4, 2, trim);
  if (stage >= 2 || item.rarity === 'legendary') {
    pc.px(8, 14, '#fef08a');
    pc.px(19, 14, '#fef08a');
    pc.px(13, 21, '#facc15');
  }
  const url = finalizeIconCanvas(pc, item.rarity, stage);
  iconCache.set(key, url);
  return url;
}

export function getRuneIconDataUrl(runeId: RuneId): string {
  const key = `rune_${runeId}`;
  const cached = iconCache.get(key);
  if (cached) return cached;

  const col = RUNES_CONFIG[runeId].color;
  const pc = new PixelCanvas(18, 18);
  // Cut faceted diamond gem
  pc.rect(7, 2, 4, 2, '#ffffff');
  pc.rect(5, 4, 8, 3, col);
  pc.rect(3, 7, 12, 4, col);
  pc.rect(5, 11, 8, 3, col);
  pc.rect(7, 14, 4, 2, col);
  pc.rect(6, 5, 3, 3, '#ffffff');
  pc.addOutline('#090d16');

  const out = document.createElement('canvas');
  out.width = 36;
  out.height = 36;
  const ctx = out.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(pc.canvas, 0, 0, 36, 36);
  const url = out.toDataURL('image/png');
  iconCache.set(key, url);
  return url;
}

const HEDGY_TIER_MAP: Record<WeaponType, readonly [string, string, string, string]> = {
  longsword: ['h24', 'h01', 'h12', 'h10'],
  greatsword: ['h18', 'h14', 'h07', 'h11'],
  katana: ['h28', 'h05', 'h26', 'h23'],
  battleaxe: ['h21', 'h17', 'h16', 'h00'],
  spear: ['h09', 'h25', 'h13', 'h27'],
  twin_daggers: ['h02', 'h20', 'h22', 'h06'],
};

const HEDGY_SPECIAL_MAP: Partial<Record<SpecialItemId, string>> = {
  obsidian_fang: 'h29',
  azure_edge: 'h08',
  titan_cleaver: 'h04',
  eclipse_katana: 'h15',
  bloodreaver_axe: 'h16',
  tempest_halberd: 'h13',
  nightfang_daggers: 'h03',
};

export const MATERIAL_ICON_URL: Record<string, string> = {
  iron_ore: 'assets/icons/rpg/iron_ore.png',
  monster_fang: 'assets/icons/rpg/monster_fang.png',
  healing_herb: 'assets/icons/rpg/healing_herb.png',
  crystal_shard: 'assets/icons/rpg/crystal_shard.png',
  boss_core: 'assets/icons/rpg/boss_core.png',
};

export function getWeaponPackIconUrl(item: GearItem, overrideUpgradeLevel?: number): string {
  const lvl = overrideUpgradeLevel ?? item.upgradeLevel;
  const stage = getWeaponEvoStage(lvl);
  if (item.specialId && HEDGY_SPECIAL_MAP[item.specialId] && stage < 3) {
    return `assets/icons/weapons/${HEDGY_SPECIAL_MAP[item.specialId]}.png`;
  }
  const wt = getItemWeaponType(item);
  const rarityBoost = item.rarity === 'legendary' ? 3 : item.rarity === 'epic' ? 2 : item.rarity === 'rare' ? 1 : 0;
  const tier = Math.min(3, Math.max(stage, rarityBoost)) as 0 | 1 | 2 | 3;
  return `assets/icons/weapons/${HEDGY_TIER_MAP[wt][tier]}.png`;
}

export function getGearIconDataUrl(item: GearItem, overrideUpgradeLevel?: number): string {
  if (item.slot === 'armor') {
    const lvl = overrideUpgradeLevel ?? item.upgradeLevel;
    if (item.rarity === 'common' && lvl < 3) return 'assets/icons/rpg/tunic.png';
    if (item.rarity === 'rare' && lvl < 3) return 'assets/icons/rpg/plate.png';
    return getArmorIconDataUrl(item, overrideUpgradeLevel);
  }
  if (item.slot === 'helm') {
    const lvl = overrideUpgradeLevel ?? item.upgradeLevel;
    if (item.rarity === 'common' && lvl < 3) return 'assets/icons/rpg/helm.png';
    return getHelmIconDataUrl(item, overrideUpgradeLevel);
  }
  if (item.slot === 'boots') {
    const lvl = overrideUpgradeLevel ?? item.upgradeLevel;
    if (item.rarity === 'common' && lvl < 3) return 'assets/icons/rpg/boots.png';
    return getBootsIconDataUrl(item, overrideUpgradeLevel);
  }
  if (item.slot === 'ring') return getRingIconDataUrl(item, overrideUpgradeLevel);
  if (item.slot === 'amulet') return getAmuletIconDataUrl(item, overrideUpgradeLevel);
  return getWeaponPackIconUrl(item, overrideUpgradeLevel);
}
