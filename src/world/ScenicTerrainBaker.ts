import Phaser from 'phaser';
import { SCENIC_ATLAS } from '../assets/ScenicTilesetManifest';
import {
  SCENIC_GRID_COLS,
  SCENIC_GRID_ROWS,
  scenicHash,
  type ScenicCell,
  type ScenicRegionKey,
} from './ScenicTilemapLayout';

import { SCENIC_BAKE_PALETTES as PALETTES, type BakePalette } from './ScenicTerrainPalettes';

const T = 32;
const WORLD_W = SCENIC_GRID_COLS * T;
const WORLD_H = SCENIC_GRID_ROWS * T;

function cellAt(grid: readonly (readonly ScenicCell[])[], x: number, y: number): ScenicCell {
  if (x < 0 || x >= SCENIC_GRID_COLS || y < 0 || y >= SCENIC_GRID_ROWS) {
    return 'grass';
  }
  return grid[y][x];
}

function isLand(c: ScenicCell): boolean {
  return c === 'grass' || c === 'flower' || c === 'plateau' || c === 'dirt' || c === 'stone' || c === 'stairs';
}

function isWaterOrBridge(c: ScenicCell): boolean {
  return c === 'water' || c === 'bridge';
}

function pxFill(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string): void {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

function paintGrassTile(
  ctx: CanvasRenderingContext2D,
  grid: readonly (readonly ScenicCell[])[],
  tx: number,
  ty: number,
  pal: BakePalette,
  cainosGrassImg: HTMLImageElement | null,
  seed: number,
): void {
  const x = tx * T;
  const y = ty * T;
  const h = scenicHash(tx, ty, seed);

  if (pal.isSnow) {
    pxFill(ctx, x, y, T, T, pal.grassBase);
    // Soft sculpted snowdrift contour bands
    if (h < 0.35) {
      pxFill(ctx, x + 2, y + 4, 22, 6, pal.grassLight);
      pxFill(ctx, x + 6, y + 20, 18, 6, pal.grassDark);
    } else if (h < 0.7) {
      pxFill(ctx, x + 8, y + 8, 20, 8, pal.grassLight);
      pxFill(ctx, x + 2, y + 22, 16, 4, pal.grassDark);
    }
    // Crisp sparkle flecks on snow
    if (h > 0.78) pxFill(ctx, x + Math.floor(h * 22) + 4, y + Math.floor(scenicHash(ty, tx, seed) * 20) + 4, 2, 2, '#ffffff');
    if (scenicHash(tx + 3, ty, seed + 5) < 0.28) {
      pxFill(ctx, x + Math.floor(scenicHash(tx, ty, seed + 11) * 24) + 2, y + 14, 4, 2, '#b8d4ee');
    }
    return;
  }

  // Stamp real Cainos pixel-art grass when available, then harmonize with biome wash
  if (cainosGrassImg) {
    const col = Math.floor(h * 4) % 4;
    const row = Math.floor(scenicHash(tx, ty, seed + 3) * 4) % 4;
    const srcX = (cellAt(grid, tx, ty) === 'flower' ? col + 4 : col) * 32;
    ctx.drawImage(cainosGrassImg, srcX, row * 32, 32, 32, x, y, T, T);
    pxFill(ctx, x, y, T, T, pal.grassTintRgba);
  } else {
    pxFill(ctx, x, y, T, T, pal.grassBase);
  }

  // Organic micro grass blades & dappled patches so terrain never looks flat
  if (h < 0.42) {
    pxFill(ctx, x + Math.floor(h * 30) + 2, y + Math.floor(scenicHash(ty, tx, seed + 2) * 22) + 4, 6, 4, pal.grassDark);
  } else if (h > 0.68) {
    pxFill(ctx, x + Math.floor(scenicHash(tx, ty, seed + 9) * 20) + 4, y + 10, 6, 4, pal.grassLight);
  }

  // Gentle fallen petals / bioluminescent moss specks
  if (pal.petalSpots && h > 0.72) {
    const pc = pal.petalSpots[Math.floor(scenicHash(tx, ty, seed + 13) * pal.petalSpots.length)];
    const px = x + Math.floor(scenicHash(tx + 1, ty, seed + 15) * 22) + 4;
    const py = y + Math.floor(scenicHash(tx, ty + 1, seed + 17) * 22) + 4;
    pxFill(ctx, px, py, 3, 2, pc);
    pxFill(ctx, px + 5, py + 4, 2, 2, pc);
  }
  // Subtle bioluminescent ground aura speckles around Luminara woods
  if (pal.isBiolum && h < 0.14) {
    pxFill(ctx, x + 10, y + 12, 6, 4, 'rgba(45, 212, 191, 0.24)');
    pxFill(ctx, x + 12, y + 13, 2, 2, 'rgba(153, 246, 228, 0.55)');
  }
}

function paintPathOrStone(
  ctx: CanvasRenderingContext2D,
  grid: readonly (readonly ScenicCell[])[],
  tx: number,
  ty: number,
  cell: ScenicCell,
  pal: BakePalette,
  seed: number,
): void {
  const x = tx * T;
  const y = ty * T;
  const h = scenicHash(tx, ty, seed + 21);

  if (cell === 'dirt' || cell === 'stairs') {
    const nSame = cellAt(grid, tx, ty - 1) === 'dirt' || cellAt(grid, tx, ty - 1) === 'stone' || cellAt(grid, tx, ty - 1) === 'stairs' || cellAt(grid, tx, ty - 1) === 'bridge';
    const sSame = cellAt(grid, tx, ty + 1) === 'dirt' || cellAt(grid, tx, ty + 1) === 'stone' || cellAt(grid, tx, ty + 1) === 'stairs' || cellAt(grid, tx, ty + 1) === 'bridge';
    const wSame = cellAt(grid, tx - 1, ty) === 'dirt' || cellAt(grid, tx - 1, ty) === 'stone' || cellAt(grid, tx - 1, ty) === 'stairs' || cellAt(grid, tx - 1, ty) === 'bridge';
    const eSame = cellAt(grid, tx + 1, ty) === 'dirt' || cellAt(grid, tx + 1, ty) === 'stone' || cellAt(grid, tx + 1, ty) === 'stairs' || cellAt(grid, tx + 1, ty) === 'bridge';

    // Fill organic rounded corners where path meets grass
    pxFill(ctx, x, y, T, T, pal.dirtBase);
    if (!nSame && !wSame) { pxFill(ctx, x, y, 4, 4, pal.grassBase); pxFill(ctx, x + 4, y, 2, 2, pal.grassLip); }
    if (!nSame && !eSame) { pxFill(ctx, x + T - 4, y, 4, 4, pal.grassBase); pxFill(ctx, x + T - 6, y, 2, 2, pal.grassLip); }
    if (!sSame && !wSame) { pxFill(ctx, x, y + T - 4, 4, 4, pal.grassBase); }
    if (!sSame && !eSame) { pxFill(ctx, x + T - 4, y + T - 4, 4, 4, pal.grassBase); }
    // Crisp dark edge + overhanging turf teeth
    if (!nSame) {
      pxFill(ctx, x + (wSame ? 0 : 4), y, T - (wSame ? 0 : 4) - (eSame ? 0 : 4), 2, pal.dirtEdge);
      pxFill(ctx, x + 4, y + 2, 6, 2, pal.grassLip);
      pxFill(ctx, x + 18, y + 2, 8, 2, pal.grassLip);
    }
    if (!sSame) pxFill(ctx, x + (wSame ? 0 : 4), y + T - 2, T - (wSame ? 0 : 4) - (eSame ? 0 : 4), 2, pal.dirtEdge);
    if (!wSame) pxFill(ctx, x, y + (nSame ? 0 : 4), 2, T - (nSame ? 0 : 4) - (sSame ? 0 : 4), pal.dirtEdge);
    if (!eSame) pxFill(ctx, x + T - 2, y + (nSame ? 0 : 4), 2, T - (nSame ? 0 : 4) - (sSame ? 0 : 4), pal.dirtEdge);
    // Warm dirt pebble grain (zero cyan seams!)
    pxFill(ctx, x + 4 + Math.floor(h * 14), y + 6, 6, 4, pal.dirtMid);
    pxFill(ctx, x + 14 + Math.floor(scenicHash(ty, tx, seed) * 10), y + 18, 4, 4, pal.dirtDark);
    if (h > 0.55) pxFill(ctx, x + 8, y + 22, 3, 2, pal.dirtDark);
    if (h < 0.35) pxFill(ctx, x + 20, y + 10, 4, 2, pal.stoneLight);
    return;
  }

  // Seamless mortared stone plaza / avenue (ZERO alpha cutouts!)
  pxFill(ctx, x, y, T, T, pal.stoneMortar);
  const alt = (tx + ty) % 2 === 0;
  // Two crisp staggered ashlar slabs per 32x32 tile
  pxFill(ctx, x + 1, y + 1, 14, 14, alt ? pal.stoneBase : pal.stoneLight);
  pxFill(ctx, x + 17, y + 1, 14, 14, alt ? pal.stoneLight : pal.stoneBase);
  pxFill(ctx, x + 1, y + 17, 18, 14, alt ? pal.stoneLight : pal.stoneBase);
  pxFill(ctx, x + 21, y + 17, 10, 14, alt ? pal.stoneBase : pal.stoneLight);
  // Subtle top bevel highlight & gentle organic stone variation (zero distracting dark dashes!)
  pxFill(ctx, x + 2, y + 2, 12, 2, pal.stoneLight);
  pxFill(ctx, x + 2, y + 18, 16, 2, pal.stoneLight);
  if (h > 0.72) pxFill(ctx, x + 6, y + 9, 6, 3, pal.stoneLight);
  else if (h < 0.22) pxFill(ctx, x + 20, y + 22, 5, 3, 'rgba(0,0,0,0.06)');
  // Beveled stone curb on outer plaza edges
  const isEdge = (nx: number, ny: number): boolean => {
    const nc = cellAt(grid, nx, ny);
    return nc !== 'stone' && nc !== 'bridge' && nc !== 'stairs' && nc !== 'dirt';
  };
  if (isEdge(tx, ty - 1)) pxFill(ctx, x, y, T, 3, pal.stoneEdge);
  if (isEdge(tx, ty + 1)) pxFill(ctx, x, y + T - 3, T, 3, pal.stoneEdge);
  if (isEdge(tx - 1, ty)) pxFill(ctx, x, y, 3, T, pal.stoneEdge);
  if (isEdge(tx + 1, ty)) pxFill(ctx, x + T - 3, y, 3, T, pal.stoneEdge);
}

function paintWaterTile(
  ctx: CanvasRenderingContext2D,
  grid: readonly (readonly ScenicCell[])[],
  tx: number,
  ty: number,
  pal: BakePalette,
  seed: number,
): void {
  const x = tx * T;
  const y = ty * T;
  const h = scenicHash(tx, ty, seed + 41);
  const nL = isLand(cellAt(grid, tx, ty - 1));
  const sL = isLand(cellAt(grid, tx, ty + 1));
  const wL = isLand(cellAt(grid, tx - 1, ty));
  const eL = isLand(cellAt(grid, tx + 1, ty));
  const deep = !nL && !sL && !wL && !eL &&
    isWaterOrBridge(cellAt(grid, tx, ty - 2)) &&
    isWaterOrBridge(cellAt(grid, tx, ty + 2));

  pxFill(ctx, x, y, T, T, deep ? pal.waterDeep : pal.waterMid);
  // Shallow glowing shelf near shore
  if (nL || sL || wL || eL) {
    if (nL) pxFill(ctx, x, y, T, 10, pal.waterShallow);
    if (sL) pxFill(ctx, x, y + T - 8, T, 8, pal.waterShallow);
    if (wL) pxFill(ctx, x, y, 8, T, pal.waterShallow);
    if (eL) pxFill(ctx, x + T - 8, y, 8, T, pal.waterShallow);
  }
  // Organic 4px pixel-stepped rounded shoreline corners matching bank color
  if (nL && wL) pxFill(ctx, x, y, 6, 6, pal.grassBase);
  if (nL && eL) pxFill(ctx, x + T - 6, y, 6, 6, pal.grassBase);
  if (sL && wL) pxFill(ctx, x, y + T - 6, 6, 6, pal.grassBase);
  if (sL && eL) pxFill(ctx, x + T - 6, y + T - 6, 6, 6, pal.grassBase);
  // Undercut shadow & crisp pixel foam rims
  if (nL) {
    pxFill(ctx, x, y, T, 4, pal.bankShadow);
    pxFill(ctx, x + 2, y + 4, T - 4, 2, pal.waterFoam);
  }
  if (sL) pxFill(ctx, x + 2, y + T - 4, T - 4, 2, pal.waterFoam);
  if (wL) pxFill(ctx, x + 2, y + 2, 2, T - 4, pal.waterFoam);
  if (eL) pxFill(ctx, x + T - 4, y + 2, 2, T - 4, pal.waterFoam);

  if (pal.isIce) {
    // Diagonal translucent crystal mirror reflections across frozen lake
    if ((tx + ty) % 3 === 0) {
      for (let i = 0; i < 6; i += 1) {
        pxFill(ctx, x + 4 + i * 4, y + 24 - i * 4, 5, 3, 'rgba(255,255,255,0.38)');
      }
    }
    if (h > 0.75) {
      pxFill(ctx, x + 6, y + 10, 12, 1, 'rgba(255,255,255,0.65)');
      pxFill(ctx, x + 12, y + 11, 2, 6, 'rgba(224,242,254,0.55)');
    }
  } else {
    // Subtle horizontal shimmer streaks
    if (h > 0.62) pxFill(ctx, x + 4 + Math.floor(h * 10), y + 12, 10, 2, 'rgba(224, 252, 255, 0.34)');
    if (pal.isBiolum && deep && h < 0.35) pxFill(ctx, x + 8, y + 16, 12, 3, 'rgba(45, 212, 191, 0.28)');
  }
}

function paintNaturalCliff(
  ctx: CanvasRenderingContext2D,
  grid: readonly (readonly ScenicCell[])[],
  tx: number,
  ty: number,
  pal: BakePalette,
  seed: number,
): void {
  const x = tx * T;
  const y = ty * T;
  const h = scenicHash(tx, ty, seed + 55);
  const isTopCliffRow = cellAt(grid, tx, ty - 1) !== 'cliff';
  const isBottomCliffRow = cellAt(grid, tx, ty + 1) !== 'cliff';
  const leftOpen = cellAt(grid, tx - 1, ty) !== 'cliff';
  const rightOpen = cellAt(grid, tx + 1, ty) !== 'cliff';

  pxFill(ctx, x, y, T, T, isTopCliffRow ? pal.cliffMid : pal.cliffDark);
  // Layered stratified rock masonry (handcrafted pixel feel)
  const bandY = isTopCliffRow ? y + 12 : y + 8;
  pxFill(ctx, x + (leftOpen ? 2 : 0), bandY, T - (leftOpen ? 2 : 0) - (rightOpen ? 2 : 0), 8, isTopCliffRow ? pal.cliffDark : pal.cliffCrack);
  pxFill(ctx, x + 4 + Math.floor(h * 12), y + 6, 10, 4, pal.cliffTop);
  pxFill(ctx, x + 2 + Math.floor(scenicHash(ty, tx, seed) * 14), y + 18, 2, 12, pal.cliffCrack);
  if (h > 0.5) pxFill(ctx, x + 20, y + 10, 2, 14, pal.cliffCrack);
  // Overhanging turf/snow lip along the top edge of every natural terrace!
  if (isTopCliffRow) {
    pxFill(ctx, x, y, T, 6, pal.grassLip);
    for (let sx = 0; sx < T; sx += 8) {
      const dip = 6 + Math.floor(scenicHash(tx * 4 + sx, ty, seed) * 5);
      pxFill(ctx, x + sx, y, 6, dip, pal.grassLip);
      pxFill(ctx, x + sx, y + dip, 6, 2, pal.grassDark);
    }
    if (pal.isSnow) pxFill(ctx, x, y, T, 5, '#ffffff');
    // Hanging emerald vines on Luminara cliffs
    if (pal.isBiolum && h > 0.45) {
      const vx = x + 6 + Math.floor(h * 16);
      pxFill(ctx, vx, y + 6, 2, 18, '#34d399');
      pxFill(ctx, vx + 2, y + 12, 2, 8, '#5eead4');
    }
  }
  // Soft drop shadow cast beneath front cliff onto lower meadow
  if (isBottomCliffRow && !pal.isFloating) {
    pxFill(ctx, x, y + T, T, 8, 'rgba(6, 11, 20, 0.34)');
    pxFill(ctx, x, y + T + 8, T, 6, 'rgba(6, 11, 20, 0.14)');
  }
  // Crisp chamfered side outline
  if (leftOpen) pxFill(ctx, x, y, 2, T, pal.cliffCrack);
  if (rightOpen) pxFill(ctx, x + T - 2, y, 2, T, pal.cliffCrack);
}

/** Paints detailed tapered rocky undersides, stalactite spurs & hanging vines beneath Aetherfall islands. */
function paintFloatingUndersides(
  ctx: CanvasRenderingContext2D,
  grid: readonly (readonly ScenicCell[])[],
  pal: BakePalette,
): void {
  for (let x = 0; x < SCENIC_GRID_COLS; x += 1) {
    let bottomCliff = -1;
    let islandCenter = 32;
    let halfWidth = 17;
    if (x <= 15) { islandCenter = 8; halfWidth = 6.2; }
    else if (x >= 49) { islandCenter = 56; halfWidth = 6.2; }
    for (let y = SCENIC_GRID_ROWS - 1; y >= 15; y -= 1) {
      if (grid[y][x] === 'cliff') {
        bottomCliff = y;
        break;
      }
    }
    if (bottomCliff < 0) continue;
    const dist = Math.min(1, Math.abs(x - islandCenter) / halfWidth);
    const bell = Math.max(0, 1 - dist * dist);
    const baseDepth = halfWidth > 10 ? 96 : 62;
    const jag = Math.floor(scenicHash(x, bottomCliff, 91) * 44) - 10;
    const colH = Math.max(18, Math.round(bell * baseDepth + jag + (x % 3 === 0 ? 18 : 0)));
    const startY = (bottomCliff + 1) * T;
    const wx = x * T;

    // Tapered craggy limestone/slate rock strata descending into cloud abyss
    for (let dy = 0; dy < colH; dy += 8) {
      const ratio = dy / colH;
      const shade = ratio < 0.28 ? pal.cliffMid : ratio < 0.65 ? pal.cliffDark : pal.cliffCrack;
      const narrow = Math.floor(ratio * 10);
      const w = Math.max(6, T - narrow);
      const ox = Math.floor((T - w) / 2);
      pxFill(ctx, wx + ox, startY + dy, w, Math.min(10, colH - dy), shade);
      if (dy % 16 === 0 && ratio < 0.72) {
        pxFill(ctx, wx + ox + 2, startY + dy, Math.max(2, w - 8), 2, '#94a3b8');
      }
    }
    // Small jagged hanging rock point
    pxFill(ctx, wx + 12, startY + colH - 2, 8, 10, pal.cliffCrack);
    pxFill(ctx, wx + 14, startY + colH + 8, 4, 6, pal.cliffCrack);
    // Occasional detached floating pebble chunk hovering underneath the island
    if (scenicHash(x, 7, 113) < 0.26) {
      const fy = startY + colH + 22 + Math.floor(scenicHash(x, 3, 127) * 20);
      pxFill(ctx, wx + 10, fy, 12, 8, pal.cliffDark);
      pxFill(ctx, wx + 12, fy, 8, 2, '#94a3b8');
    }
    // Hanging sky-vines trailing off the cliff edge
    if (scenicHash(x, 11, 139) < 0.32) {
      const vh = 20 + Math.floor(scenicHash(x, 19, 149) * 34);
      const vx = wx + 8 + Math.floor(scenicHash(x, 23, 151) * 14);
      pxFill(ctx, vx, startY - 6, 3, vh, '#3d9960');
      pxFill(ctx, vx, startY - 4, 2, vh - 4, '#5ee089');
    }
  }
}

function getHtmlImage(scene: Phaser.Scene, key: string): HTMLImageElement | null {
  if (!scene.textures.exists(key)) return null;
  const img = scene.textures.get(key).getSourceImage() as HTMLImageElement | null;
  return img && img.width > 0 ? img : null;
}

/**
 * Bakes the static 64x40 scenic terrain (ground, curved roads, mortared plazas, organic multi-tone
 * shorelines, natural cliffs, and Aetherfall rocky island undersides) into ONE NEAREST canvas texture.
 */
export function bakeScenicTerrain(
  scene: Phaser.Scene,
  regionId: ScenicRegionKey,
  grid: readonly (readonly ScenicCell[])[],
): string {
  const key = `__sc_baked_${regionId}`;
  if (scene.textures.exists(key)) return key;

  const pal = PALETTES[regionId];
  const seed = regionId.length * 19 + 13;
  const c = document.createElement('canvas');
  c.width = WORLD_W;
  c.height = WORLD_H;
  const ctx = c.getContext('2d');
  if (!ctx) return key;
  ctx.imageSmoothingEnabled = false;

  const cainosGrassImg = getHtmlImage(scene, SCENIC_ATLAS.cainosGrass);

  // Pass 1: Base grass / flower / plateau terrain (skip void sky on Aetherfall!)
  for (let y = 0; y < SCENIC_GRID_ROWS; y += 1) {
    for (let x = 0; x < SCENIC_GRID_COLS; x += 1) {
      const cell = grid[y][x];
      if (cell === 'void') continue;
      if (cell === 'cliff' && pal.isFloating) continue;
      paintGrassTile(ctx, grid, x, y, pal, cainosGrassImg, seed);
    }
  }

  // Pass 2: Soft organic plateau overhanging grass lips on non-cliff edges
  for (let y = 0; y < SCENIC_GRID_ROWS; y += 1) {
    for (let x = 0; x < SCENIC_GRID_COLS; x += 1) {
      if (grid[y][x] !== 'plateau') continue;
      const px = x * T;
      const py = y * T;
      const nCell = cellAt(grid, x, y - 1);
      if (nCell !== 'plateau' && nCell !== 'dirt' && nCell !== 'stone' && nCell !== 'stairs') {
        pxFill(ctx, px, py, T, 3, pal.grassLight);
        pxFill(ctx, px, py + 3, T, 2, pal.cliffDark);
      }
      if (cellAt(grid, x - 1, y) !== 'plateau') pxFill(ctx, px, py, 3, T, pal.grassDark);
      if (cellAt(grid, x + 1, y) !== 'plateau') pxFill(ctx, px + T - 3, py, 3, T, pal.grassDark);
    }
  }

  // Pass 3: Roads, stone plazas, water basins & bridges
  for (let y = 0; y < SCENIC_GRID_ROWS; y += 1) {
    for (let x = 0; x < SCENIC_GRID_COLS; x += 1) {
      const cell = grid[y][x];
      if (cell === 'dirt' || cell === 'stone' || cell === 'stairs') {
        paintPathOrStone(ctx, grid, x, y, cell, pal, seed);
      } else if (cell === 'water') {
        paintWaterTile(ctx, grid, x, y, pal, seed);
      } else if (cell === 'bridge') {
        if (!pal.isFloating) paintWaterTile(ctx, grid, x, y, pal, seed);
        paintPathOrStone(ctx, grid, x, y, 'stone', pal, seed);
      }
    }
  }

  // Pass 4: Natural 2.5D rock/moss/snow cliffs
  for (let y = 0; y < SCENIC_GRID_ROWS; y += 1) {
    for (let x = 0; x < SCENIC_GRID_COLS; x += 1) {
      if (grid[y][x] === 'cliff') paintNaturalCliff(ctx, grid, x, y, pal, seed);
    }
  }

  // Pass 5: Tapered craggy rocky undersides beneath Aetherfall floating islands
  if (pal.isFloating) {
    paintFloatingUndersides(ctx, grid, pal);
  }

  const tex = scene.textures.addCanvas(key, c);
  tex?.setFilter(Phaser.Textures.FilterMode.NEAREST);
  return key;
}
