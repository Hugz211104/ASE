import Phaser from 'phaser';
import { TILE_SIZE } from '../config/constants';
import { DEEPWOOD_CREEK_BOUNDS } from '../config/emeraldDeepwoodLayout';

/**
 * Generates a crisp NEAREST-filtered pixel-art basin canvas for Crystal Creek
 * (organic curving banks, shallow-to-deep water layers, foam plunge pool, lily pads).
 */
export function ensureCreekBasinTexture(scene: Phaser.Scene): string {
  const key = '__dw_crystal_creek_basin';
  if (scene.textures.exists(key)) return key;
  const ck = DEEPWOOD_CREEK_BOUNDS;
  const w = (ck.x2 - ck.x1 + 3) * TILE_SIZE;
  const h = (ck.y2 - ck.y1 + 2) * TILE_SIZE;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  if (!ctx) return key;
  ctx.imageSmoothingEnabled = false;

  const cx = w / 2;
  const waterHalfBase = ((ck.x2 - ck.x1 + 1) * TILE_SIZE) / 2 - 6;

  for (let y = 0; y < h; y += 2) {
    const t = y / h;
    const poolBulge = Math.max(0, 1 - Math.abs(t - 0.12) / 0.16) * 14;
    const meander = Math.sin(t * Math.PI * 3.1) * 5;
    const halfW = waterHalfBase + poolBulge + Math.cos(t * Math.PI * 5.2) * 3;
    const endFade = t < 0.04 ? t / 0.04 : t > 0.94 ? (1 - t) / 0.06 : 1;
    if (endFade <= 0.15) continue;
    const effLeft = Math.round(cx + meander - halfW * endFade);
    const effRight = Math.round(cx + meander + halfW * endFade);

    // Grass bank shadow -> mossy shore -> shallow turquoise -> cerulean -> deep core
    ctx.fillStyle = '#234a28';
    ctx.fillRect(effLeft - 6, y, effRight - effLeft + 12, 2);
    ctx.fillStyle = '#4e4234';
    ctx.fillRect(effLeft - 2, y, effRight - effLeft + 4, 2);
    ctx.fillStyle = '#2d7d96';
    ctx.fillRect(effLeft, y, effRight - effLeft, 2);
    ctx.fillStyle = '#36a0bf';
    ctx.fillRect(effLeft + 6, y, Math.max(2, effRight - effLeft - 12), 2);
    ctx.fillStyle = '#1f648a';
    ctx.fillRect(effLeft + 14, y, Math.max(2, effRight - effLeft - 28), 2);
    ctx.fillStyle = '#164a6b';
    ctx.fillRect(effLeft + 24, y, Math.max(2, effRight - effLeft - 48), 2);

    if (y % 14 === 0) {
      ctx.fillStyle = 'rgba(186, 230, 253, 0.5)';
      const rx = effLeft + 12 + ((y * 7) % Math.max(12, Math.floor((effRight - effLeft) * 0.5)));
      ctx.fillRect(rx, y, 14, 2);
    }
    if (y % 22 === 6) {
      ctx.fillStyle = 'rgba(224, 242, 254, 0.35)';
      const rx = effLeft + 20 + ((y * 11) % Math.max(12, Math.floor((effRight - effLeft) * 0.45)));
      ctx.fillRect(rx, y, 10, 2);
    }
    if (y % 10 === 0 && effRight > effLeft + 16) {
      ctx.fillStyle = 'rgba(224, 242, 254, 0.55)';
      ctx.fillRect(effLeft + 2, y, 4, 2);
      ctx.fillRect(effRight - 6, y, 4, 2);
    }
  }

  // White foaming waterfall plunge pool fully covering the dark bottom corners of waterfall_tall
  const poolY = 66;
  ctx.fillStyle = 'rgba(224, 242, 254, 0.9)';
  ctx.fillRect(cx - 38, poolY - 14, 76, 28);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(cx - 34, poolY - 10, 68, 16);
  ctx.fillStyle = 'rgba(125, 211, 252, 0.72)';
  ctx.fillRect(cx - 44, poolY + 12, 88, 10);

  // Lily pads & tiny pink lotus blossom
  for (const [ox, oy, r] of [[-26, h - 120, 6], [22, h - 180, 5], [-18, 170, 6], [28, 220, 5]]) {
    ctx.fillStyle = '#1b542b';
    ctx.fillRect(cx + ox - r, oy - r + 2, r * 2, r * 2 - 2);
    ctx.fillStyle = '#479e4c';
    ctx.fillRect(cx + ox - r + 2, oy - r, r * 2 - 4, r * 2 - 4);
    ctx.fillStyle = '#2d7d96';
    ctx.fillRect(cx + ox + 1, oy, r, 2);
  }
  ctx.fillStyle = '#f472b6';
  ctx.fillRect(cx - 29, h - 123, 6, 4);
  ctx.fillStyle = '#fce7f3';
  ctx.fillRect(cx - 28, h - 124, 4, 3);

  const tex = scene.textures.addCanvas(key, c);
  tex?.setFilter(Phaser.Textures.FilterMode.NEAREST);
  return key;
}

/**
 * Generates a single unified weathered timber-and-stone bridge canvas (no double-railing seam).
 */
export function ensureUnifiedBridgeTexture(scene: Phaser.Scene): string {
  const key = '__dw_unified_bridge';
  if (scene.textures.exists(key)) return key;
  const ck = DEEPWOOD_CREEK_BOUNDS;
  const w = (ck.x2 - ck.x1 + 3.2) * TILE_SIZE;
  const h = (ck.bridgeY2 - ck.bridgeY1 + 1.2) * TILE_SIZE;
  const c = document.createElement('canvas');
  c.width = Math.round(w);
  c.height = Math.round(h);
  const ctx = c.getContext('2d');
  if (!ctx) return key;
  ctx.imageSmoothingEnabled = false;

  ctx.fillStyle = 'rgba(11, 22, 36, 0.45)';
  ctx.fillRect(10, h - 14, c.width - 20, 14);

  // Stone bank abutments flush into the east/west dirt approaches
  ctx.fillStyle = '#475569';
  ctx.fillRect(0, 6, 20, c.height - 16);
  ctx.fillRect(c.width - 20, 6, 20, c.height - 16);
  ctx.fillStyle = '#94a3b8';
  ctx.fillRect(2, 8, 14, c.height - 20);
  ctx.fillRect(c.width - 16, 8, 14, c.height - 20);

  // Unified weathered timber plank deck
  ctx.fillStyle = '#3f2210';
  ctx.fillRect(14, 12, c.width - 28, c.height - 26);
  for (let x = 18; x < c.width - 18; x += 12) {
    ctx.fillStyle = (x / 12) % 2 === 0 ? '#784824' : '#85532c';
    ctx.fillRect(x, 14, 10, c.height - 30);
    ctx.fillStyle = '#a06a3b';
    ctx.fillRect(x, 14, 10, 4);
    ctx.fillStyle = '#4d2b14';
    ctx.fillRect(x + 2, 18, 2, 2);
    ctx.fillRect(x + 2, c.height - 22, 2, 2);
  }

  // Continuous upper & lower oak bridge railings + stone end posts
  ctx.fillStyle = '#3f2210';
  ctx.fillRect(12, 4, c.width - 24, 10);
  ctx.fillRect(12, c.height - 18, c.width - 24, 10);
  ctx.fillStyle = '#6b3e1e';
  ctx.fillRect(14, 6, c.width - 28, 6);
  ctx.fillRect(14, c.height - 16, c.width - 28, 6);
  ctx.fillStyle = '#946238';
  ctx.fillRect(14, 6, c.width - 28, 2);
  ctx.fillRect(14, c.height - 16, c.width - 28, 2);

  for (const px of [8, Math.floor(c.width * 0.5) - 4, c.width - 16]) {
    ctx.fillStyle = '#334155';
    ctx.fillRect(px, 0, 10, 16);
    ctx.fillRect(px, c.height - 22, 10, 16);
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(px + 2, 2, 6, 10);
    ctx.fillRect(px + 2, c.height - 20, 6, 10);
  }

  const tex = scene.textures.addCanvas(key, c);
  tex?.setFilter(Phaser.Textures.FilterMode.NEAREST);
  return key;
}
