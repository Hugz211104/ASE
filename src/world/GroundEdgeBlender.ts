import Phaser from 'phaser';
import { DEPTH, TILE_SIZE, WorldTileKind } from '../config/constants';
import { computeEdgeMask, tileHash, type EdgeMask } from './GroundEdgeMath';
import type { WorldMapData } from './WorldMapGenerator';

function drawGrassOverhangEdge(
  ctx: CanvasRenderingContext2D,
  px: number,
  py: number,
  dir: 'n' | 's' | 'w' | 'e',
  row: number,
  col: number,
): void {
  const saltBase = dir === 'n' ? 11 : dir === 's' ? 23 : dir === 'w' ? 37 : 53;
  // Soft overhanging shadow cast onto dirt below the grass lip
  ctx.fillStyle = 'rgba(22, 38, 20, 0.36)';
  for (let i = 0; i < TILE_SIZE; i += 4) {
    const h = 2 + Math.floor(tileHash(col * 8 + i, row * 8, saltBase) * 4);
    if (dir === 'n') ctx.fillRect(px + i, py + h, 4, 2);
    else if (dir === 's') ctx.fillRect(px + i, py + TILE_SIZE - h - 2, 4, 2);
    else if (dir === 'w') ctx.fillRect(px + h, py + i, 2, 4);
    else ctx.fillRect(px + TILE_SIZE - h - 2, py + i, 2, 4);
  }

  // Scalloped emerald grass lip (3-tone pixel shading for lush Stardew feel)
  for (let i = 0; i < TILE_SIZE; i += 2) {
    const wave = Math.floor(tileHash(col * 16 + i, row * 16, saltBase + 7) * 5);
    const lip = 2 + wave;
    const isBlade = wave >= 3;
    if (dir === 'n') {
      ctx.fillStyle = '#2d5c32';
      ctx.fillRect(px + i, py, 2, lip + 1);
      ctx.fillStyle = '#478a46';
      ctx.fillRect(px + i, py, 2, Math.max(1, lip - 1));
      if (isBlade) {
        ctx.fillStyle = '#6db362';
        ctx.fillRect(px + i, py, 2, 2);
      }
    } else if (dir === 's') {
      ctx.fillStyle = '#244a29';
      ctx.fillRect(px + i, py + TILE_SIZE - lip - 1, 2, lip + 1);
      ctx.fillStyle = '#3f7d3e';
      ctx.fillRect(px + i, py + TILE_SIZE - lip + 1, 2, Math.max(1, lip - 1));
      if (isBlade) {
        ctx.fillStyle = '#5fa356';
        ctx.fillRect(px + i, py + TILE_SIZE - 2, 2, 2);
      }
    } else if (dir === 'w') {
      ctx.fillStyle = '#2d5c32';
      ctx.fillRect(px, py + i, lip + 1, 2);
      ctx.fillStyle = '#478a46';
      ctx.fillRect(px, py + i, Math.max(1, lip - 1), 2);
      if (isBlade) {
        ctx.fillStyle = '#6db362';
        ctx.fillRect(px, py + i, 2, 2);
      }
    } else {
      ctx.fillStyle = '#244a29';
      ctx.fillRect(px + TILE_SIZE - lip - 1, py + i, lip + 1, 2);
      ctx.fillStyle = '#3f7d3e';
      ctx.fillRect(px + TILE_SIZE - lip + 1, py + i, Math.max(1, lip - 1), 2);
      if (isBlade) {
        ctx.fillStyle = '#5fa356';
        ctx.fillRect(px + TILE_SIZE - 2, py + i, 2, 2);
      }
    }
  }
}

function drawStoneCurbEdge(
  ctx: CanvasRenderingContext2D,
  px: number,
  py: number,
  mask: EdgeMask,
): void {
  // Subtle contact shadow onto neighboring grass/dirt so plaza feels raised & grounded
  ctx.fillStyle = 'rgba(15, 23, 18, 0.34)';
  if (mask.s) ctx.fillRect(px, py + TILE_SIZE, TILE_SIZE, 3);
  if (mask.e) ctx.fillRect(px + TILE_SIZE, py, 3, TILE_SIZE);
  if (mask.n) ctx.fillRect(px, py - 2, TILE_SIZE, 2);
  if (mask.w) ctx.fillRect(px - 2, py, 2, TILE_SIZE);

  // Beveled cobblestone curb blocks along each exposed plaza edge
  const drawStrip = (x: number, y: number, w: number, h: number, light: string, dark: string): void => {
    ctx.fillStyle = dark;
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = light;
    ctx.fillRect(x + (w > h ? 0 : 1), y + (h > w ? 0 : 1), w - (w > h ? 0 : 2), Math.max(1, h - 2));
  };

  if (mask.n) {
    for (let i = 0; i < TILE_SIZE; i += 8) {
      drawStrip(px + i, py, 7, 4, '#a8b2be', '#475569');
    }
  }
  if (mask.s) {
    for (let i = 0; i < TILE_SIZE; i += 8) {
      drawStrip(px + i, py + TILE_SIZE - 4, 7, 4, '#8b95a4', '#334155');
    }
  }
  if (mask.w) {
    for (let i = 0; i < TILE_SIZE; i += 8) {
      drawStrip(px, py + i, 4, 7, '#a1abb8', '#475569');
    }
  }
  if (mask.e) {
    for (let i = 0; i < TILE_SIZE; i += 8) {
      drawStrip(px + TILE_SIZE - 4, py + i, 4, 7, '#848e9e', '#334155');
    }
  }

  // Moss tufts creeping naturally into stone-grass corners
  ctx.fillStyle = '#478a46';
  if (mask.n && mask.w) ctx.fillRect(px, py, 5, 5);
  if (mask.n && mask.e) ctx.fillRect(px + TILE_SIZE - 5, py, 5, 5);
  if (mask.s && mask.w) ctx.fillRect(px, py + TILE_SIZE - 5, 5, 5);
  if (mask.s && mask.e) ctx.fillRect(px + TILE_SIZE - 5, py + TILE_SIZE - 5, 5, 5);
}

function drawMicroClutter(
  ctx: CanvasRenderingContext2D,
  kind: WorldTileKind,
  px: number,
  py: number,
  row: number,
  col: number,
): void {
  const r = tileHash(col, row, 101);
  if (kind === WorldTileKind.Grass) {
    if (r < 0.24) {
      // Soft clover cluster (3-pixel rounded leaves)
      const cx = px + 6 + Math.floor(tileHash(col, row, 109) * 18);
      const cy = py + 6 + Math.floor(tileHash(col, row, 113) * 18);
      ctx.fillStyle = '#2d5c32';
      ctx.fillRect(cx, cy + 2, 6, 3);
      ctx.fillStyle = '#4f9a4b';
      ctx.fillRect(cx, cy, 3, 3);
      ctx.fillRect(cx + 3, cy + 1, 3, 3);
      ctx.fillStyle = '#73be66';
      ctx.fillRect(cx + 1, cy, 2, 1);
    } else if (r < 0.42) {
      // Lush little 3-blade grass tuft
      const gx = px + 5 + Math.floor(tileHash(col, row, 127) * 20);
      const gy = py + 10 + Math.floor(tileHash(col, row, 131) * 16);
      ctx.fillStyle = '#244d2a';
      ctx.fillRect(gx - 1, gy + 2, 7, 2);
      ctx.fillStyle = '#4b9249';
      ctx.fillRect(gx, gy - 1, 2, 4);
      ctx.fillRect(gx + 3, gy - 2, 2, 5);
      ctx.fillStyle = '#78c968';
      ctx.fillRect(gx + 1, gy - 2, 2, 2);
    } else if (r > 0.84) {
      // Tiny cozy wildflowers (cream daisy, buttercup yellow, or soft pink)
      const palettes = [
        ['#fef9c3', '#f59e0b'],
        ['#ffffff', '#fde047'],
        ['#fce7f3', '#f472b6'],
      ];
      const [petal, core] = palettes[Math.floor(tileHash(col, row, 139) * palettes.length)];
      const fx = px + 6 + Math.floor(tileHash(col, row, 149) * 18);
      const fy = py + 6 + Math.floor(tileHash(col, row, 151) * 18);
      ctx.fillStyle = '#2d5c32';
      ctx.fillRect(fx + 1, fy + 3, 2, 2);
      ctx.fillStyle = petal;
      ctx.fillRect(fx, fy + 1, 4, 2);
      ctx.fillRect(fx + 1, fy, 2, 4);
      ctx.fillStyle = core;
      ctx.fillRect(fx + 1, fy + 1, 2, 2);
    }
  } else if (kind === WorldTileKind.Dirt) {
    if (r < 0.28) {
      // Warm flat stepping stones breaking up bare dirt expanses
      const sx = px + 5 + Math.floor(tileHash(col, row, 157) * 14);
      const sy = py + 6 + Math.floor(tileHash(col, row, 163) * 14);
      ctx.fillStyle = 'rgba(28, 22, 16, 0.28)';
      ctx.fillRect(sx + 1, sy + 2, 9, 5);
      ctx.fillStyle = '#8b8378';
      ctx.fillRect(sx, sy, 9, 5);
      ctx.fillStyle = '#b4aca0';
      ctx.fillRect(sx + 1, sy, 7, 3);
    } else if (r > 0.72) {
      // Tiny scattered pebbles
      const px1 = px + 4 + Math.floor(tileHash(col, row, 173) * 22);
      const py1 = py + 4 + Math.floor(tileHash(col, row, 179) * 22);
      ctx.fillStyle = '#6b5e50';
      ctx.fillRect(px1, py1, 3, 2);
      ctx.fillStyle = '#a89a88';
      ctx.fillRect(px1, py1, 2, 1);
    }
  }
}

/**
 * Bakes organic Stardew-style grass overhangs, beveled cobblestone curbs, corner moss,
 * clover patches, stepping stones & wildflowers into a single pixel-crisp canvas texture.
 */
export function renderGroundEdgeBlend(
  scene: Phaser.Scene,
  map: WorldMapData,
  out: Phaser.GameObjects.GameObject[],
): void {
  const worldW = map.cols * TILE_SIZE;
  const worldH = map.rows * TILE_SIZE;
  const key = `__ground_blend_${map.mapId}_${map.cols}x${map.rows}`;

  if (scene.textures.exists(key)) {
    scene.textures.remove(key);
  }

  const canvas = document.createElement('canvas');
  canvas.width = worldW;
  canvas.height = worldH;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.imageSmoothingEnabled = false;

  const isGrass = (k: WorldTileKind): boolean => k === WorldTileKind.Grass || k === WorldTileKind.Tree;
  const isNonStone = (k: WorldTileKind): boolean => k !== WorldTileKind.Stone && k !== WorldTileKind.Pillar;

  for (let row = 0; row < map.rows; row += 1) {
    const py = row * TILE_SIZE;
    for (let col = 0; col < map.cols; col += 1) {
      const px = col * TILE_SIZE;
      const kind = map.tiles[row][col];

      if (kind === WorldTileKind.Dirt) {
        const gMask = computeEdgeMask(map, row, col, isGrass);
        if (gMask.n) drawGrassOverhangEdge(ctx, px, py, 'n', row, col);
        if (gMask.s) drawGrassOverhangEdge(ctx, px, py, 's', row, col);
        if (gMask.w) drawGrassOverhangEdge(ctx, px, py, 'w', row, col);
        if (gMask.e) drawGrassOverhangEdge(ctx, px, py, 'e', row, col);
        drawMicroClutter(ctx, kind, px, py, row, col);
      } else if (kind === WorldTileKind.Stone) {
        const sMask = computeEdgeMask(map, row, col, isNonStone);
        if (sMask.n || sMask.s || sMask.w || sMask.e) {
          drawStoneCurbEdge(ctx, px, py, sMask);
        }
      } else if (kind === WorldTileKind.Grass) {
        drawMicroClutter(ctx, kind, px, py, row, col);
      }
    }
  }

  const tex = scene.textures.addCanvas(key, canvas);
  tex?.setFilter(Phaser.Textures.FilterMode.NEAREST);
  const img = scene.add
    .image(0, 0, key)
    .setOrigin(0, 0)
    .setDepth(DEPTH.floor + 0.65);
  img.once(Phaser.GameObjects.Events.DESTROY, () => {
    if (scene.textures.exists(key)) {
      scene.textures.remove(key);
    }
  });
  out.push(img);
}
