import type { ThemedMapSpec } from '../config/themedMapsConfig';

export const enum ThemedTileKind {
  Ground = 0,
  Path = 1,
  Liquid = 2,
  Obstacle = 3,
  Stone = 4,
}

export interface GeneratedThemedMap {
  readonly spec: ThemedMapSpec;
  readonly tiles: ThemedTileKind[][];
  readonly solidGrid: boolean[][];
  readonly spawn: { readonly tx: number; readonly ty: number };
}

function fillRect(
  tiles: ThemedTileKind[][],
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  kind: ThemedTileKind,
): void {
  const rows = tiles.length;
  const cols = tiles[0].length;
  for (let y = Math.max(0, y1); y <= Math.min(rows - 1, y2); y += 1) {
    for (let x = Math.max(0, x1); x <= Math.min(cols - 1, x2); x += 1) {
      tiles[y][x] = kind;
    }
  }
}

function fillEllipse(
  tiles: ThemedTileKind[][],
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  kind: ThemedTileKind,
): void {
  const rows = tiles.length;
  const cols = tiles[0].length;
  for (let y = Math.max(0, Math.floor(cy - ry)); y <= Math.min(rows - 1, Math.ceil(cy + ry)); y += 1) {
    for (let x = Math.max(0, Math.floor(cx - rx)); x <= Math.min(cols - 1, Math.ceil(cx + rx)); x += 1) {
      const dx = (x - cx) / rx;
      const dy = (y - cy) / ry;
      if (dx * dx + dy * dy <= 1) tiles[y][x] = kind;
    }
  }
}

function hash(x: number, y: number, salt: number): number {
  let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(salt, 1442695041);
  n = (n ^ (n >>> 13)) >>> 0;
  return (Math.imul(n, 1274126177) >>> 0) / 0xffffffff;
}

/**
 * Generates deterministic, handcrafted-style 40x30 layouts for each of the 6 themed maps.
 * Every map guarantees walkable bridges/causeways from spawn to the central landmark & borders.
 */
export function generateThemedMap(spec: ThemedMapSpec): GeneratedThemedMap {
  const { cols, rows, layout } = spec;
  const salt = spec.id.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  const tiles: ThemedTileKind[][] = Array.from({ length: rows }, () =>
    Array<ThemedTileKind>(cols).fill(ThemedTileKind.Ground),
  );

  // Perimeter organic tree/rock border (except storm_island which floats in sky abyss!)
  if (layout === 'storm_island') {
    fillRect(tiles, 0, 0, cols - 1, rows - 1, ThemedTileKind.Liquid);
    fillEllipse(tiles, 20, 15, 14, 10, ThemedTileKind.Ground);
    fillEllipse(tiles, 20, 15, 6, 4.5, ThemedTileKind.Stone);
    fillRect(tiles, 18, 4, 22, 26, ThemedTileKind.Path);
    fillRect(tiles, 7, 13, 33, 17, ThemedTileKind.Path);
    fillEllipse(tiles, 20, 15, 4.5, 3.5, ThemedTileKind.Stone);
  } else {
    for (let y = 0; y < rows; y += 1) {
      for (let x = 0; x < cols; x += 1) {
        const edge = Math.min(x, y, cols - 1 - x, rows - 1 - y);
        if (edge <= 1 || (edge === 2 && hash(x, y, salt) < 0.65)) {
          tiles[y][x] = ThemedTileKind.Obstacle;
        }
      }
    }

    if (layout === 'bridge_shrine') {
      // Reflecting lotus river band with north-south vermilion bridge & shrine terrace
      fillRect(tiles, 3, 12, cols - 4, 18, ThemedTileKind.Liquid);
      fillEllipse(tiles, 20, 15, 10, 4.6, ThemedTileKind.Liquid);
      fillRect(tiles, 18, 3, 22, 27, ThemedTileKind.Path);
      fillRect(tiles, 15, 4, 25, 9, ThemedTileKind.Stone);
      fillRect(tiles, 6, 20, 33, 22, ThemedTileKind.Path);
    } else if (layout === 'sunken_oasis') {
      // Central emerald desert oasis surrounded by sandstone loop trail & north sun altar
      fillEllipse(tiles, 20, 16, 7.5, 4.5, ThemedTileKind.Liquid);
      fillRect(tiles, 10, 9, 30, 11, ThemedTileKind.Path);
      fillRect(tiles, 10, 21, 30, 23, ThemedTileKind.Path);
      fillRect(tiles, 10, 9, 12, 23, ThemedTileKind.Path);
      fillRect(tiles, 28, 9, 30, 23, ThemedTileKind.Path);
      fillRect(tiles, 18, 3, 22, 11, ThemedTileKind.Path);
      fillRect(tiles, 18, 22, 22, 27, ThemedTileKind.Path);
      fillRect(tiles, 15, 4, 25, 8, ThemedTileKind.Stone);
    } else if (layout === 'frozen_lake') {
      // Frozen mirror lake with crystalline cross-causeways & northern starlight dais
      fillEllipse(tiles, 20, 16, 11.5, 6.2, ThemedTileKind.Liquid);
      fillRect(tiles, 18, 3, 22, 27, ThemedTileKind.Path);
      fillRect(tiles, 6, 15, 34, 17, ThemedTileKind.Path);
      fillEllipse(tiles, 20, 16, 3.8, 2.8, ThemedTileKind.Stone);
      fillRect(tiles, 15, 4, 25, 8, ThemedTileKind.Stone);
    } else if (layout === 'crater_moat') {
      // Glowing magma caldera ring surrounding an obsidian central forge island
      fillEllipse(tiles, 20, 15, 13, 8.8, ThemedTileKind.Liquid);
      fillEllipse(tiles, 20, 15, 6.8, 4.8, ThemedTileKind.Ground);
      fillEllipse(tiles, 20, 15, 5.2, 3.6, ThemedTileKind.Stone);
      fillRect(tiles, 18, 3, 22, 27, ThemedTileKind.Path);
      fillRect(tiles, 5, 14, 35, 16, ThemedTileKind.Path);
    } else if (layout === 'boardwalk_marsh') {
      // Scattered bioluminescent marsh pools linked by raised timber boardwalks
      fillEllipse(tiles, 11, 11, 5.5, 3.6, ThemedTileKind.Liquid);
      fillEllipse(tiles, 29, 11, 5.5, 3.6, ThemedTileKind.Liquid);
      fillEllipse(tiles, 11, 20, 5.2, 3.4, ThemedTileKind.Liquid);
      fillEllipse(tiles, 29, 20, 5.2, 3.4, ThemedTileKind.Liquid);
      fillRect(tiles, 18, 3, 22, 27, ThemedTileKind.Path);
      fillRect(tiles, 6, 14, 34, 16, ThemedTileKind.Path);
      fillRect(tiles, 16, 5, 24, 9, ThemedTileKind.Stone);
    }

    // Scattered natural interior accents (never blocking paths/stone!)
    for (let y = 4; y < rows - 4; y += 1) {
      for (let x = 4; x < cols - 4; x += 1) {
        if (tiles[y][x] !== ThemedTileKind.Ground) continue;
        if (Math.abs(x - 20) <= 3 || Math.abs(y - 15) <= 2) continue;
        if (hash(x, y, salt + 77) < 0.045) {
          tiles[y][x] = ThemedTileKind.Obstacle;
        }
      }
    }
  }

  // Always keep south-center spawn & north entrance clear
  fillRect(tiles, 18, rows - 5, 22, rows - 3, ThemedTileKind.Path);
  const solidGrid = tiles.map((row) =>
    row.map((t) => t === ThemedTileKind.Obstacle || t === ThemedTileKind.Liquid),
  );
  return { spec, tiles, solidGrid, spawn: { tx: 20, ty: rows - 4 } };
}
