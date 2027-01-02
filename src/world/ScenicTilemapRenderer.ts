import Phaser from 'phaser';
import { DEEPWOOD_ATLAS_KEYS } from '../assets/EmeraldDeepwoodManifest';
import { SCENIC_ATLAS } from '../assets/ScenicTilesetManifest';
import { HAVENFALL_ATLAS_KEYS } from '../assets/Wave2HavenfallManifest';
import { WAVE4_ASSET_KEYS } from '../assets/Wave4SettlementManifest';
import { computeYDepth, DEPTH } from '../config/constants';
import {
  SCENIC_GRID_COLS,
  SCENIC_GRID_ROWS,
  scenicHash,
  type ScenicCell,
} from './ScenicTilemapLayout';

export const SCENIC_TILE_PX = 32;
export const SCENIC_WORLD_W = SCENIC_GRID_COLS * SCENIC_TILE_PX;
export const SCENIC_WORLD_H = SCENIC_GRID_ROWS * SCENIC_TILE_PX;

export interface ScenicTilemapTheme {
  readonly stealthixKey: string;
  readonly useCainosGrass: boolean;
  readonly grassTint: number;
  readonly waterTint: number;
  readonly cliffTint: number;
  readonly stoneTint: number;
  readonly bridgeTint: number;
  readonly treeTintA: number;
  readonly treeTintB: number;
  readonly bushTint: number;
  readonly hasLilyPads: boolean;
  readonly hasCattails: boolean;
  readonly hasMushrooms: boolean;
  readonly customTreeKeys?: readonly string[];
  readonly skipMossLogs?: boolean;
  readonly skyTopHex?: string;
  readonly skyBotHex?: string;
}

function ensureTransparentLilyTex(scene: Phaser.Scene): string {
  const key = '__sc_lily_lotus_alpha';
  if (scene.textures.exists(key)) return key;
  const c = document.createElement('canvas');
  c.width = 16;
  c.height = 16;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#15803d';
    ctx.fillRect(3, 5, 10, 7);
    ctx.fillRect(2, 6, 12, 5);
    ctx.fillStyle = '#22c55e';
    ctx.fillRect(4, 6, 8, 4);
    ctx.clearRect(11, 7, 3, 2);
    ctx.fillStyle = '#f9a8d4';
    ctx.fillRect(5, 4, 5, 4);
    ctx.fillStyle = '#fce7f3';
    ctx.fillRect(6, 5, 3, 2);
    const tex = scene.textures.addCanvas(key, c);
    tex?.setFilter(Phaser.Textures.FilterMode.NEAREST);
  }
  return key;
}

function cellAt(grid: readonly (readonly ScenicCell[])[], x: number, y: number): ScenicCell {
  if (x < 0 || x >= SCENIC_GRID_COLS || y < 0 || y >= SCENIC_GRID_ROWS) return 'grass';
  return grid[y][x];
}

function stampImg(
  scene: Phaser.Scene,
  x: number,
  y: number,
  key: string,
  frame: string | undefined,
  depth: number,
  out: Phaser.GameObjects.GameObject[],
  opts?: { tint?: number; scale?: number; originX?: number; originY?: number; alpha?: number },
): void {
  if (!scene.textures.exists(key)) return;
  if (frame && !scene.textures.get(key).has(frame)) return;
  const img = scene.add
    .image(Math.round(x), Math.round(y), key, frame)
    .setOrigin(opts?.originX ?? 0, opts?.originY ?? 0)
    .setDepth(depth);
  if (opts?.tint !== undefined && opts.tint !== 0xffffff) img.setTint(opts.tint);
  if (opts?.scale !== undefined) img.setScale(opts.scale);
  if (opts?.alpha !== undefined) img.setAlpha(opts.alpha);
  out.push(img);
}

/**
 * Renders a 40x25 ScenicCell grid using 100% REAL hand-pixeled tilesets:
 * Cainos Grass/Stone/Wall/Struct + Stealthix Spring/Autumn/Snow autotiles + Aamatniekss props.
 */
export function renderScenicTilemap(
  scene: Phaser.Scene,
  grid: readonly (readonly ScenicCell[])[],
  theme: ScenicTilemapTheme,
  objects: Phaser.GameObjects.GameObject[],
): void {
  const S = theme.stealthixKey;
  const CG = SCENIC_ATLAS.cainosGrass;
  const CS = SCENIC_ATLAS.cainosStone;
  const CW = DEEPWOOD_ATLAS_KEYS.cainosWall;
  const ST = DEEPWOOD_ATLAS_KEYS.cainosStruct;
  const AD = SCENIC_ATLAS.aamatDeco;
  const lilyKey = theme.hasLilyPads ? ensureTransparentLilyTex(scene) : '';

  // Optional sky backdrop ONLY for Aetherfall floating archipelago
  if (theme.skyTopHex && theme.skyBotHex) {
    const skyKey = `__sc_sky_${theme.skyTopHex.slice(1)}_${theme.skyBotHex.slice(1)}`;
    if (!scene.textures.exists(skyKey)) {
      const c = document.createElement('canvas');
      c.width = 4;
      c.height = SCENIC_WORLD_H;
      const ctx = c.getContext('2d');
      if (ctx) {
        const gr = ctx.createLinearGradient(0, 0, 0, SCENIC_WORLD_H);
        gr.addColorStop(0, theme.skyTopHex);
        gr.addColorStop(0.55, '#38bdf8');
        gr.addColorStop(1, theme.skyBotHex);
        ctx.fillStyle = gr;
        ctx.fillRect(0, 0, 4, SCENIC_WORLD_H);
        scene.textures.addCanvas(skyKey, c);
      }
    }
    objects.push(
      scene.add
        .image(0, 0, skyKey)
        .setOrigin(0, 0)
        .setDisplaySize(SCENIC_WORLD_W, SCENIC_WORLD_H)
        .setDepth(DEPTH.floor - 2),
    );
  }

  for (let y = 0; y < SCENIC_GRID_ROWS; y += 1) {
    for (let x = 0; x < SCENIC_GRID_COLS; x += 1) {
      const cell = grid[y][x];
      if (cell === 'void') continue;
      const wx = x * SCENIC_TILE_PX;
      const wy = y * SCENIC_TILE_PX;
      const h = scenicHash(x, y, 31);
      const gi = Math.floor(h * 16) % 16;

      if (cell === 'grass' || cell === 'flower' || cell === 'plateau') {
        const frame = cell === 'flower' ? `gf_${gi}` : `g_${gi}`;
        if (theme.useCainosGrass && scene.textures.exists(CG)) {
          stampImg(scene, wx, wy, CG, frame, DEPTH.floor, objects, { tint: theme.grassTint });
        } else {
          stampImg(scene, wx, wy, S, 'grass', DEPTH.floor, objects, { tint: theme.grassTint });
        }
        // True 2.5D stone parapet rims framing north, west, and east edges (leave open where a path enters!)
        if (cell === 'plateau') {
          const nCell = cellAt(grid, x, y - 1);
          if (nCell !== 'plateau' && nCell !== 'dirt' && nCell !== 'stone' && nCell !== 'stairs') {
            stampImg(scene, wx, wy, CW, 'wall_top_edge', DEPTH.floor + 0.9, objects, { tint: theme.cliffTint });
          }
          if (cellAt(grid, x - 1, y) !== 'plateau') {
            stampImg(scene, wx, wy, CW, 'wall_side_l', DEPTH.floor + 0.9, objects, { tint: theme.cliffTint });
          }
          if (cellAt(grid, x + 1, y) !== 'plateau') {
            stampImg(scene, wx + 22, wy, CW, 'wall_side_r', DEPTH.floor + 0.9, objects, { tint: theme.cliffTint });
          }
        }
      } else if (cell === 'dirt') {
        stampImg(scene, wx, wy, S, 'dirt', DEPTH.floor, objects);
        // Organic serrated grass tufts overlapping dirt edges where adjacent to grass (skip on snow!)
        if (!theme.skipMossLogs && cellAt(grid, x, y - 1) === 'grass' && h > 0.45) {
          stampImg(scene, wx + 16, wy + 4, AD, 'grass_tuft', DEPTH.floor + 0.5, objects, {
            originX: 0.5,
            originY: 0.5,
            scale: 1.1,
            tint: theme.bushTint,
          });
        }
      } else if (cell === 'stone') {
        const stFrame = `st_${gi % 8}`;
        if (scene.textures.exists(CS)) {
          stampImg(scene, wx, wy, CS, stFrame, DEPTH.floor, objects, { tint: theme.stoneTint });
        } else {
          stampImg(scene, wx, wy, CG, `slab_${gi % 4}`, DEPTH.floor, objects, { tint: theme.stoneTint });
        }
      } else if (cell === 'water') {
        stampImg(scene, wx, wy, S, 'water', DEPTH.floor, objects, { tint: theme.waterTint });
        // Crisp pixel shoreline foam & undercut bank edges where water meets land (zero green cutouts!)
        const nLand = cellAt(grid, x, y - 1) !== 'water' && cellAt(grid, x, y - 1) !== 'bridge';
        const sLand = cellAt(grid, x, y + 1) !== 'water' && cellAt(grid, x, y + 1) !== 'bridge';
        const wLand = cellAt(grid, x - 1, y) !== 'water' && cellAt(grid, x - 1, y) !== 'bridge';
        const eLand = cellAt(grid, x + 1, y) !== 'water' && cellAt(grid, x + 1, y) !== 'bridge';
        if (nLand) {
          objects.push(scene.add.rectangle(wx + 16, wy + 2, 32, 4, 0x163854, 0.45).setDepth(DEPTH.floor + 0.25));
          objects.push(scene.add.rectangle(wx + 16, wy + 5, 32, 2, 0xe0f2fe, 0.55).setDepth(DEPTH.floor + 0.26));
        }
        if (sLand) objects.push(scene.add.rectangle(wx + 16, wy + 30, 32, 3, 0xe0f2fe, 0.45).setDepth(DEPTH.floor + 0.25));
        if (wLand) objects.push(scene.add.rectangle(wx + 2, wy + 16, 3, 32, 0xe0f2fe, 0.45).setDepth(DEPTH.floor + 0.25));
        if (eLand) objects.push(scene.add.rectangle(wx + 30, wy + 16, 3, 32, 0xe0f2fe, 0.45).setDepth(DEPTH.floor + 0.25));
        const openWater = !nLand && !sLand && !wLand && !eLand;
        if (openWater && h > 0.84 && scene.textures.exists('w1_env_river') && scene.anims.exists('w1_env_river')) {
          const rip = scene.add
            .sprite(wx + 16, wy + 16, 'w1_env_river')
            .setScale(0.75)
            .setAlpha(0.42)
            .setDepth(DEPTH.floor + 0.6);
          rip.play({ key: 'w1_env_river', startFrame: Math.floor(h * 8) % 8 });
          objects.push(rip);
        }
        if (theme.hasLilyPads && openWater && h < 0.08 && lilyKey) {
          stampImg(scene, wx + 16, wy + 16, lilyKey, undefined, DEPTH.floor + 0.7, objects, {
            originX: 0.5,
            originY: 0.5,
            scale: 1.4,
          });
        }
      } else if (cell === 'cliff') {
        const leftIsCliff = cellAt(grid, x - 1, y) === 'cliff';
        const rightIsCliff = cellAt(grid, x + 1, y) === 'cliff';
        const isAlcove = leftIsCliff && rightIsCliff && x % 7 === 0;
        const cf = !leftIsCliff
          ? 'cliff_l'
          : !rightIsCliff
            ? 'cliff_r'
            : isAlcove
              ? 'cliff_window'
              : x % 2 === 0
                ? 'cliff_m'
                : 'cliff_m2';
        // Draw base grass behind bottom edge of cliff if not sky void
        if (!theme.skyTopHex) {
          stampImg(scene, wx, wy, theme.useCainosGrass ? CG : S, theme.useCainosGrass ? `g_${gi}` : 'grass', DEPTH.floor - 0.1, objects, {
            tint: theme.grassTint,
          });
        }
        // Only stamp the 64px tall 2.5D cliff face on the TOP row of each 2-row cliff band
        if (cellAt(grid, x, y - 1) !== 'cliff') {
          stampImg(scene, wx, wy, CW, cf, DEPTH.floor + 0.85, objects, { tint: theme.cliffTint });
          // Grounded 2.5D cast drop-shadow beneath cliff face so elevation height pops immediately
          if (!theme.skyTopHex) {
            objects.push(
              scene.add.rectangle(wx + 16, wy + 68, 32, 12, 0x060b14, 0.28).setDepth(DEPTH.floor + 0.72),
            );
          }
        }
      } else if (cell === 'stairs') {
        stampImg(scene, wx, wy, S, 'dirt', DEPTH.floor, objects);
        if (cellAt(grid, x - 1, y) !== 'stairs' && cellAt(grid, x, y - 1) !== 'stairs') {
          stampImg(scene, wx, wy - 4, ST, 'stairs_mossy', DEPTH.floor + 1.1, objects, {
            tint: theme.stoneTint,
            scale: 1,
          });
        }
      } else if (cell === 'bridge') {
        // Underlying water (or sky void) so real bridge sprites visibly span across water/sky
        if (!theme.skyTopHex) {
          stampImg(scene, wx, wy, S, 'water', DEPTH.floor, objects, { tint: theme.waterTint });
        }
        const hasStone = scene.textures.exists(CS);
        stampImg(scene, wx, wy, hasStone ? CS : S, hasStone ? `st_${gi % 4}` : 'stone', DEPTH.floor + 1.2, objects, {
          tint: theme.bridgeTint,
        });
      }
    }
  }

  // Bankside cattails & pebbles along water edges (exact cozy RPG riverbank feel!)
  if (theme.hasCattails && scene.textures.exists(AD)) {
    for (let y = 1; y < SCENIC_GRID_ROWS - 1; y += 1) {
      for (let x = 1; x < SCENIC_GRID_COLS - 1; x += 1) {
        const c = grid[y][x];
        if (c !== 'grass' && c !== 'flower') continue;
        const nearWater =
          cellAt(grid, x, y - 1) === 'water' ||
          cellAt(grid, x, y + 1) === 'water' ||
          cellAt(grid, x - 1, y) === 'water' ||
          cellAt(grid, x + 1, y) === 'water';
        if (!nearWater) continue;
        const h = scenicHash(x, y, 71);
        if (h < 0.24) {
          const py = y * SCENIC_TILE_PX + 28;
          stampImg(scene, x * SCENIC_TILE_PX + 16, py, AD, 'cattails', computeYDepth(py, SCENIC_WORLD_H, 0.15), objects, {
            originX: 0.5,
            originY: 1,
            scale: 1.35,
            tint: theme.bushTint,
          });
        }
      }
    }
  }
}

/**
 * Populates cozy, organic multi-species vegetation (trees, bushes, ferns, mushrooms, logs, rocks)
 * STRICTLY on safe open grass tiles — NEVER on roads, bridges, stairs, water, or portal clearings!
 */
export function scatterCozyFoliage(
  scene: Phaser.Scene,
  grid: readonly (readonly ScenicCell[])[],
  theme: ScenicTilemapTheme,
  keepClearZones: ReadonlyArray<readonly [number, number, number]>,
  seed: number,
  objects: Phaser.GameObjects.GameObject[],
): void {
  const AD = SCENIC_ATLAS.aamatDeco;
  const CP = HAVENFALL_ATLAS_KEYS.cainosPlants;
  const W4 = WAVE4_ASSET_KEYS;

  const isClear = (tx: number, ty: number): boolean => {
    const c = cellAt(grid, tx, ty);
    if (c !== 'grass' && c !== 'flower') return false;
    // Never crowd roads, stairs, bridges, cliffs, water, or sky voids!
    for (let dy = -1; dy <= 1; dy += 1) {
      for (let dx = -1; dx <= 1; dx += 1) {
        const n = cellAt(grid, tx + dx, ty + dy);
        if (n === 'dirt' || n === 'stone' || n === 'bridge' || n === 'stairs' || n === 'water' || n === 'cliff' || n === 'void') {
          return false;
        }
      }
    }
    const px = tx * SCENIC_TILE_PX + 16;
    const py = ty * SCENIC_TILE_PX + 16;
    for (const [cx, cy, rad] of keepClearZones) {
      if (Math.hypot(px - cx, py - cy) < rad) return false;
    }
    return true;
  };

  const occupied = new Set<string>();
  const canPlaceTree = (tx: number, ty: number): boolean => {
    if (!isClear(tx, ty)) return false;
    for (let dy = -2; dy <= 2; dy += 1) {
      for (let dx = -2; dx <= 2; dx += 1) {
        if (occupied.has(`${tx + dx},${ty + dy}`)) return false;
      }
    }
    return true;
  };

  // Pass 1: Rich multi-species trees (Aamatniekss Lush Oaks/Pines + Cainos Oaks + Wave5 Pines)
  for (let y = 2; y < SCENIC_GRID_ROWS - 1; y += 1) {
    for (let x = 2; x < SCENIC_GRID_COLS - 2; x += 1) {
      const h = scenicHash(x, y, seed);
      if (h > 0.24 || !canPlaceTree(x, y)) continue;
      occupied.add(`${x},${y}`);
      const px = x * SCENIC_TILE_PX + 16;
      const py = y * SCENIC_TILE_PX + 28;
      const tint = h < 0.12 ? theme.treeTintA : theme.treeTintB;
      const depth = computeYDepth(py, SCENIC_WORLD_H, 0.3);

      // Soft contact shadow under every tree
      objects.push(scene.add.ellipse(px, py - 4, 52, 16, 0x091118, 0.28).setDepth(DEPTH.floor + 1.1));

      const pick = Math.floor(scenicHash(x, y, seed + 5) * 4);
      if (theme.customTreeKeys && theme.customTreeKeys.length > 0) {
        const ck = theme.customTreeKeys[pick % theme.customTreeKeys.length];
        stampImg(scene, px, py, ck, undefined, depth, objects, { originX: 0.5, originY: 1, scale: 1.32 });
      } else if (pick === 0 && scene.textures.exists(AD)) {
        stampImg(scene, px, py, AD, 'oak_lush', depth, objects, { originX: 0.5, originY: 1, scale: 1.28, tint });
      } else if (pick === 1 && scene.textures.exists(AD)) {
        stampImg(scene, px, py, AD, 'pine_lush', depth, objects, { originX: 0.5, originY: 1, scale: 1.32, tint });
      } else if (pick === 2 && scene.textures.exists(CP)) {
        const fr = x % 2 === 0 ? 'oak_large_1' : 'oak_large_2';
        stampImg(scene, px, py, CP, fr, depth, objects, { originX: 0.5, originY: 1, scale: 1.12, tint });
      } else if (scene.textures.exists(W4.w5TreePine1)) {
        const k = y % 2 === 0 ? W4.w5TreePine1 : W4.w5TreePine2;
        stampImg(scene, px, py, k, undefined, depth, objects, { originX: 0.5, originY: 1, scale: 1.18, tint });
      }
    }
  }

  // Pass 2: Cozy understory — bushes, mossy logs, red mushrooms, mossy boulders & grass tufts
  for (let y = 1; y < SCENIC_GRID_ROWS - 1; y += 1) {
    for (let x = 1; x < SCENIC_GRID_COLS - 1; x += 1) {
      if (occupied.has(`${x},${y}`) || !isClear(x, y)) continue;
      const h = scenicHash(x, y, seed + 19);
      if (h > 0.22) continue;
      const px = x * SCENIC_TILE_PX + 16;
      const py = y * SCENIC_TILE_PX + 26;
      const depth = computeYDepth(py, SCENIC_WORLD_H, 0.12);
      if (h < 0.06 && !theme.skipMossLogs) {
        stampImg(scene, px, py, AD, 'bush_lush', depth, objects, { originX: 0.5, originY: 1, scale: 1.3, tint: theme.bushTint });
      } else if (h < 0.11 && !theme.skipMossLogs) {
        stampImg(scene, px, py, AD, 'shrub_round', depth, objects, { originX: 0.5, originY: 1, scale: 1.4, tint: theme.bushTint });
      } else if (h < 0.15 && theme.hasMushrooms) {
        const mf = h < 0.125 ? 'mush_trio' : h < 0.14 ? 'mush_pair' : 'mush_big';
        stampImg(scene, px, py, AD, mf, depth, objects, { originX: 0.5, originY: 1, scale: 1.45 });
      } else if (h < 0.185) {
        stampImg(scene, px, py, AD, 'rock_cairn', depth, objects, { originX: 0.5, originY: 1, scale: 1.35, tint: theme.cliffTint });
      } else if (!theme.skipMossLogs) {
        stampImg(scene, px, py, AD, 'log_mossy', depth, objects, { originX: 0.5, originY: 1, scale: 1.25 });
      }
    }
  }
}
