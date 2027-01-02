import Phaser from 'phaser';
import { DEEPWOOD_ATLAS_KEYS } from '../assets/EmeraldDeepwoodManifest';
import { SCENIC_ANIMS, SCENIC_ATLAS, SCENIC_EXT } from '../assets/ScenicTilesetManifest';
import { HAVENFALL_ATLAS_KEYS } from '../assets/Wave2HavenfallManifest';
import { WAVE4_ASSET_KEYS } from '../assets/Wave4SettlementManifest';
import { computeYDepth, DEPTH } from '../config/constants';
import { bakeScenicTerrain } from './ScenicTerrainBaker';
import {
  SCENIC_GRID_COLS,
  SCENIC_GRID_ROWS,
  scenicHash,
  type ScenicCell,
  type ScenicRegionKey,
} from './ScenicTilemapLayout';

export const SCENIC_TILE_PX = 32;
export const SCENIC_WORLD_W = SCENIC_GRID_COLS * SCENIC_TILE_PX;
export const SCENIC_WORLD_H = SCENIC_GRID_ROWS * SCENIC_TILE_PX;

export interface TreeChoice {
  readonly key: string;
  readonly frame?: string;
  readonly scale: number;
  readonly tint?: number;
}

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
  readonly treePool?: readonly TreeChoice[];
  readonly skipMossLogs?: boolean;
  readonly isSnow?: boolean;
  readonly isBiolum?: boolean;
  readonly skyTopHex?: string;
  readonly skyBotHex?: string;
  readonly regionId?: ScenicRegionKey;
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
): Phaser.GameObjects.Image | null {
  if (!scene.textures.exists(key)) return null;
  if (frame && !scene.textures.get(key).has(frame)) return null;
  const img = scene.add
    .image(Math.round(x), Math.round(y), key, frame)
    .setOrigin(opts?.originX ?? 0, opts?.originY ?? 0)
    .setDepth(depth);
  if (opts?.tint !== undefined && opts.tint !== 0xffffff) img.setTint(opts.tint);
  if (opts?.scale !== undefined) img.setScale(opts.scale);
  if (opts?.alpha !== undefined) img.setAlpha(opts.alpha);
  out.push(img);
  return img;
}

function inferRegionId(theme: ScenicTilemapTheme): ScenicRegionKey {
  if (theme.regionId) return theme.regionId;
  if (theme.skyTopHex) return 'aetherfall';
  if (theme.isSnow) return 'frostveil_highlands';
  if (theme.isBiolum) return 'luminara_grove';
  return 'sakura_valley';
}

/**
 * Renders a 64x40 ScenicCell grid using a single baked NEAREST-filtered canvas terrain
 * (zero subpixel seams, organic shorelines, craggy floating island undersides), then overlays
 * crisp 2.5D stairs, animated water ripples, lotus pads, cattails, and shoreline grass tufts.
 */
export function renderScenicTilemap(
  scene: Phaser.Scene,
  grid: readonly (readonly ScenicCell[])[],
  theme: ScenicTilemapTheme,
  objects: Phaser.GameObjects.GameObject[],
): void {
  const regionId = inferRegionId(theme);
  const bakedKey = bakeScenicTerrain(scene, regionId, grid);
  if (scene.textures.exists(bakedKey)) {
    objects.push(
      scene.add.image(0, 0, bakedKey).setOrigin(0, 0).setDepth(DEPTH.floor),
    );
  }

  const ST = DEEPWOOD_ATLAS_KEYS.cainosStruct;
  const AD = SCENIC_ATLAS.aamatDeco;
  const LL = SCENIC_EXT.lilyLotus;

  for (let y = 0; y < SCENIC_GRID_ROWS; y += 1) {
    for (let x = 0; x < SCENIC_GRID_COLS; x += 1) {
      const cell = grid[y][x];
      const wx = x * SCENIC_TILE_PX;
      const wy = y * SCENIC_TILE_PX;
      const h = scenicHash(x, y, 31);

      if (cell === 'stairs') {
        if (cellAt(grid, x - 1, y) !== 'stairs' && cellAt(grid, x, y - 1) !== 'stairs') {
          stampImg(scene, wx, wy - 4, ST, 'stairs_mossy', DEPTH.floor + 1.1, objects, {
            tint: theme.stoneTint,
            scale: 1,
          });
        }
      } else if (cell === 'water') {
        const nLand = cellAt(grid, x, y - 1) !== 'water' && cellAt(grid, x, y - 1) !== 'bridge';
        const sLand = cellAt(grid, x, y + 1) !== 'water' && cellAt(grid, x, y + 1) !== 'bridge';
        const wLand = cellAt(grid, x - 1, y) !== 'water' && cellAt(grid, x - 1, y) !== 'bridge';
        const eLand = cellAt(grid, x + 1, y) !== 'water' && cellAt(grid, x + 1, y) !== 'bridge';
        const openWater = !nLand && !sLand && !wLand && !eLand;

        if (!theme.isSnow && openWater && h > 0.87 && scene.textures.exists(SCENIC_EXT.waterRipple) && scene.anims.exists(SCENIC_ANIMS.waterRipple)) {
          const rip = scene.add
            .sprite(wx + 16, wy + 16, SCENIC_EXT.waterRipple)
            .setScale(1.3)
            .setAlpha(theme.isBiolum ? 0.65 : 0.48)
            .setDepth(DEPTH.floor + 0.6);
          if (theme.isBiolum) rip.setTint(0x99f6e4);
          rip.play({ key: SCENIC_ANIMS.waterRipple, startFrame: Math.floor(h * 4) % 4 });
          objects.push(rip);
        }
        if (theme.hasLilyPads && openWater && h < 0.08 && scene.textures.exists(LL)) {
          stampImg(scene, wx + 16, wy + 16, LL, undefined, DEPTH.floor + 0.7, objects, {
            originX: 0.5,
            originY: 0.5,
            scale: 1.45,
            tint: theme.isBiolum ? 0xb5fff0 : 0xffffff,
          });
        }
      }
    }
  }

  // Bankside cattails & reeds along water edges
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
        if (h < 0.28) {
          const py = y * SCENIC_TILE_PX + 28;
          stampImg(scene, x * SCENIC_TILE_PX + 16, py, AD, 'cattails', computeYDepth(py, SCENIC_WORLD_H, 0.15), objects, {
            originX: 0.5,
            originY: 1,
            scale: 1.32,
            tint: theme.bushTint,
          });
        }
      }
    }
  }
}

/**
 * Populates organic, multi-species vegetation strictly on clear open grass tiles —
 * NEVER on roads, bridges, stairs, water, cliffs, or portal clearings.
 */
export function scatterCozyFoliage(
  scene: Phaser.Scene,
  grid: readonly (readonly ScenicCell[])[],
  theme: ScenicTilemapTheme,
  keepClearZones: ReadonlyArray<readonly [number, number, number]>,
  seed: number,
  objects: Phaser.GameObjects.GameObject[],
  opts?: { treeChance?: number; minTreeDist?: number; sway?: boolean },
): void {
  const AD = SCENIC_ATLAS.aamatDeco;
  const CP = HAVENFALL_ATLAS_KEYS.cainosPlants;
  const W4 = WAVE4_ASSET_KEYS;
  const NN = SCENIC_EXT.ninjaNature;
  const FD = SCENIC_EXT.ninjaFloorDetail;
  const treeChance = opts?.treeChance ?? 0.28;
  const minDist = opts?.minTreeDist ?? 2;

  const isClear = (tx: number, ty: number): boolean => {
    const c = cellAt(grid, tx, ty);
    if (c !== 'grass' && c !== 'flower') return false;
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
    for (let dy = -minDist; dy <= minDist; dy += 1) {
      for (let dx = -minDist; dx <= minDist; dx += 1) {
        if (occupied.has(`${tx + dx},${ty + dy}`)) return false;
      }
    }
    return true;
  };

  // Pass 1: Lush multi-species trees with natural scale & tint jitter
  for (let y = 2; y < SCENIC_GRID_ROWS - 1; y += 1) {
    for (let x = 2; x < SCENIC_GRID_COLS - 2; x += 1) {
      const h = scenicHash(x, y, seed);
      if (h > treeChance || !canPlaceTree(x, y)) continue;
      occupied.add(`${x},${y}`);
      const jitterX = (scenicHash(x, y, seed + 2) - 0.5) * 14;
      const jitterY = (scenicHash(x, y, seed + 4) - 0.5) * 8;
      const px = x * SCENIC_TILE_PX + 16 + jitterX;
      const py = y * SCENIC_TILE_PX + 28 + jitterY;
      const scaleJitter = 0.88 + scenicHash(x, y, seed + 8) * 0.34;
      const tint = h < treeChance * 0.5 ? theme.treeTintA : theme.treeTintB;
      const depth = computeYDepth(py, SCENIC_WORLD_H, 0.3);

      objects.push(scene.add.ellipse(px, py - 4, 48 * scaleJitter, 14, 0x060c14, 0.3).setDepth(DEPTH.floor + 1.1));

      let placed: Phaser.GameObjects.Image | null = null;
      const pick = Math.floor(scenicHash(x, y, seed + 5) * 12);
      if (theme.treePool && theme.treePool.length > 0) {
        const ch = theme.treePool[pick % theme.treePool.length];
        placed = stampImg(scene, px, py, ch.key, ch.frame, depth, objects, {
          originX: 0.5,
          originY: 1,
          scale: ch.scale * scaleJitter,
          tint: ch.tint ?? tint,
        });
      } else if (theme.customTreeKeys && theme.customTreeKeys.length > 0) {
        const ck = theme.customTreeKeys[pick % theme.customTreeKeys.length];
        placed = stampImg(scene, px, py, ck, undefined, depth, objects, {
          originX: 0.5,
          originY: 1,
          scale: 1.24 * scaleJitter,
        });
      } else if (pick % 4 === 0 && scene.textures.exists(AD)) {
        placed = stampImg(scene, px, py, AD, 'oak_lush', depth, objects, { originX: 0.5, originY: 1, scale: 1.25 * scaleJitter, tint });
      } else if (pick % 4 === 1 && scene.textures.exists(AD)) {
        placed = stampImg(scene, px, py, AD, 'pine_lush', depth, objects, { originX: 0.5, originY: 1, scale: 1.28 * scaleJitter, tint });
      } else if (pick % 4 === 2 && scene.textures.exists(CP)) {
        placed = stampImg(scene, px, py, CP, x % 2 === 0 ? 'oak_large_1' : 'oak_large_2', depth, objects, { originX: 0.5, originY: 1, scale: 1.1 * scaleJitter, tint });
      } else if (scene.textures.exists(W4.w5TreePine1)) {
        placed = stampImg(scene, px, py, y % 2 === 0 ? W4.w5TreePine1 : W4.w5TreePine2, undefined, depth, objects, { originX: 0.5, originY: 1, scale: 1.15 * scaleJitter, tint });
      }
      if (placed && opts?.sway && pick % 3 === 0) {
        scene.tweens.add({
          targets: placed,
          angle: { from: -1.4, to: 1.4 },
          duration: 3200 + (pick * 310),
          yoyo: true,
          repeat: -1,
          ease: 'Sine.InOut',
        });
      }
    }
  }

  // Pass 2: Rich biome-authentic understory (no dark brown rock spam on snow!)
  for (let y = 1; y < SCENIC_GRID_ROWS - 1; y += 1) {
    for (let x = 1; x < SCENIC_GRID_COLS - 1; x += 1) {
      if (occupied.has(`${x},${y}`) || !isClear(x, y)) continue;
      const h = scenicHash(x, y, seed + 19);
      if (h > 0.25) continue;
      const px = x * SCENIC_TILE_PX + 16;
      const py = y * SCENIC_TILE_PX + 26;
      const depth = computeYDepth(py, SCENIC_WORLD_H, 0.12);

      if (theme.isSnow) {
        if (h < 0.06) stampImg(scene, px, py, NN, 'snow_mound', depth, objects, { originX: 0.5, originY: 1, scale: 1.55 });
        else if (h < 0.11) stampImg(scene, px, py, NN, 'boulder_snow', depth, objects, { originX: 0.5, originY: 1, scale: 1.05 });
        else if (h < 0.16) stampImg(scene, px, py, NN, 'ice_spikes', depth, objects, { originX: 0.5, originY: 1, scale: 1.5 });
        else if (h < 0.21) stampImg(scene, px, py, FD, 'tuft_snow_1', depth, objects, { originX: 0.5, originY: 1, scale: 1.45 });
        else stampImg(scene, px, py, NN, 'snow_pile', depth, objects, { originX: 0.5, originY: 1, scale: 1.35 });
        continue;
      }

      if (h < 0.05 && !theme.skipMossLogs) {
        stampImg(scene, px, py, AD, 'bush_lush', depth, objects, { originX: 0.5, originY: 1, scale: 1.25, tint: theme.bushTint });
      } else if (h < 0.09) {
        stampImg(scene, px, py, NN, h < 0.07 ? 'fern_a' : 'fern_b', depth, objects, { originX: 0.5, originY: 1, scale: 1.65, tint: theme.bushTint });
      } else if (h < 0.13 && theme.hasMushrooms) {
        const mf = h < 0.105 ? 'mush_trio' : h < 0.12 ? 'mush_pair' : 'mush_big';
        stampImg(scene, px, py, AD, mf, depth, objects, { originX: 0.5, originY: 1, scale: 1.45 });
      } else if (h < 0.165 && theme.isBiolum) {
        const cf = h < 0.148 ? 'crystal_cyan' : 'crystal_violet';
        stampImg(scene, px, py, NN, cf, depth, objects, { originX: 0.5, originY: 1, scale: 1.6 });
      } else if (h < 0.195) {
        stampImg(scene, px, py, FD, 'flower_patch_red', depth, objects, { originX: 0.5, originY: 1, scale: 1.45, tint: theme.isBiolum ? 0x99f6e4 : 0xffffff });
      } else if (h < 0.22 && !theme.skipMossLogs) {
        stampImg(scene, px, py, AD, 'log_mossy', depth, objects, { originX: 0.5, originY: 1, scale: 1.18 });
      } else if (scene.textures.exists(NN)) {
        stampImg(scene, px, py, NN, 'shrub_a', depth, objects, { originX: 0.5, originY: 1, scale: 1.5, tint: theme.bushTint });
      }
    }
  }
}
