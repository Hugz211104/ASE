import type Phaser from 'phaser';

export const SOFT_SUNBEAM_KEY = '__env_soft_sunbeam';

/**
 * Generates a soft-feathered diagonal light-shaft canvas texture that fades smoothly
 * to zero alpha on ALL four sides (eliminates hard rectangular god-ray edges).
 */
export function ensureSoftSunbeamTexture(scene: Phaser.Scene): void {
  if (scene.textures.exists(SOFT_SUNBEAM_KEY)) return;
  const w = 128;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Draw overlapping radial ellipses vertically stretched to form an ultra-soft shaft
  const stops: ReadonlyArray<readonly [number, number, number, number]> = [
    [w * 0.5, h * 0.28, w * 0.44, 0.26],
    [w * 0.5, h * 0.48, w * 0.48, 0.34],
    [w * 0.5, h * 0.68, w * 0.42, 0.22],
  ];

  for (const [cx, cy, r, peakAlpha] of stops) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(1, 1.55);
    const grad = ctx.createRadialGradient(0, 0, 2, 0, 0, r);
    grad.addColorStop(0, `rgba(255, 248, 210, ${peakAlpha})`);
    grad.addColorStop(0.45, `rgba(255, 240, 180, ${peakAlpha * 0.48})`);
    grad.addColorStop(0.8, `rgba(255, 232, 155, ${peakAlpha * 0.12})`);
    grad.addColorStop(1, 'rgba(255, 232, 155, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Softly fade the very top and bottom edges to guarantee zero clipping seam
  ctx.globalCompositeOperation = 'destination-in';
  const vMask = ctx.createLinearGradient(0, 0, 0, h);
  vMask.addColorStop(0, 'rgba(255,255,255,0)');
  vMask.addColorStop(0.18, 'rgba(255,255,255,1)');
  vMask.addColorStop(0.82, 'rgba(255,255,255,1)');
  vMask.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = vMask;
  ctx.fillRect(0, 0, w, h);

  scene.textures.addCanvas(SOFT_SUNBEAM_KEY, canvas);
}
