import Phaser from 'phaser';
import { makeNearestTex } from './ScenicLandmarkTexturesA';

export const SCENIC_TEX_B = {
  windmillBody: '__sc_windmill_body',
  windmillSails: '__sc_windmill_sails',
  wheatPatch: '__sc_wheat_patch',
  hayBale: '__sc_hay_bale',
  farmHouse: '__sc_golden_farmhouse',
  shroomTeal: '__sc_giant_shroom_teal',
  shroomViolet: '__sc_giant_shroom_violet',
  glowTree: '__sc_luminara_glow_tree',
  whiteColonnade: '__sc_white_colonnade',
  skyDome: '__sc_sky_dome',
  cloudPuff: '__sc_cloud_puff',
} as const;

function blob(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  col: string,
): void {
  ctx.fillStyle = col;
  for (let y = -ry; y <= ry; y += 2) {
    for (let x = -rx; x <= rx; x += 2) {
      const wobble = Math.sin(x * 0.22 + y * 0.16) * 0.1;
      if ((x * x) / (rx * rx) + (y * y) / (ry * ry) + wobble <= 1) {
        ctx.fillRect(Math.round(cx + x), Math.round(cy + y), 2, 2);
      }
    }
  }
}

/**
 * Handcrafted pixel-art landmarks for Goldenwind Plains, Luminara Grove, and Aetherfall.
 */
export function ensureScenicTexturesB(scene: Phaser.Scene): void {
  // Goldenwind Wooden Windmill Tower (84x104)
  makeNearestTex(scene, SCENIC_TEX_B.windmillBody, 84, 104, (ctx) => {
    blob(ctx, 42, 95, 30, 8, 'rgba(30, 20, 8, 0.3)');
    // Tapered stone base
    ctx.fillStyle = '#57534e';
    ctx.fillRect(18, 66, 48, 30);
    ctx.fillStyle = '#78716c';
    ctx.fillRect(20, 68, 44, 24);
    // Warm timber upper tower
    ctx.fillStyle = '#451a03';
    ctx.fillRect(24, 22, 36, 46);
    ctx.fillStyle = '#92400e';
    ctx.fillRect(26, 24, 32, 42);
    ctx.fillStyle = '#b45309';
    ctx.fillRect(28, 26, 12, 38);
    // Conical red-clay cap
    ctx.fillStyle = '#7f1d1d';
    ctx.fillRect(20, 14, 44, 12);
    ctx.fillStyle = '#b91c1c';
    ctx.fillRect(26, 8, 32, 8);
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(34, 4, 16, 6);
    // Door & warm attic window
    ctx.fillStyle = '#3b1e0c';
    ctx.fillRect(34, 72, 16, 24);
    ctx.fillStyle = '#fef3c7';
    ctx.fillRect(36, 44, 12, 10);
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(38, 46, 8, 6);
  });

  // Rotating Windmill Cloth Sails (112x112, centered on hub 56,56)
  makeNearestTex(scene, SCENIC_TEX_B.windmillSails, 112, 112, (ctx) => {
    const drawArm = (dx: number, dy: number, horiz: boolean): void => {
      if (horiz) {
        ctx.fillStyle = '#3b1e0c';
        ctx.fillRect(56 + (dx < 0 ? -50 : 4), 54, 46, 4);
        ctx.fillStyle = '#fef3c7';
        ctx.fillRect(56 + (dx < 0 ? -46 : 8), 58, 38, 12);
        ctx.fillStyle = '#fde68a';
        ctx.fillRect(56 + (dx < 0 ? -44 : 10), 60, 34, 4);
      } else {
        ctx.fillStyle = '#3b1e0c';
        ctx.fillRect(54, 56 + (dy < 0 ? -50 : 4), 4, 46);
        ctx.fillStyle = '#fef3c7';
        ctx.fillRect(58, 56 + (dy < 0 ? -46 : 8), 12, 38);
        ctx.fillStyle = '#fde68a';
        ctx.fillRect(60, 56 + (dy < 0 ? -44 : 10), 4, 34);
      }
    };
    drawArm(-1, 0, true);
    drawArm(1, 0, true);
    drawArm(0, -1, false);
    drawArm(0, 1, false);
    ctx.fillStyle = '#451a03';
    ctx.fillRect(51, 51, 10, 10);
    ctx.fillStyle = '#d97706';
    ctx.fillRect(53, 53, 6, 6);
  });

  // Golden Wheat Field Terrace Patch (96x56)
  makeNearestTex(scene, SCENIC_TEX_B.wheatPatch, 96, 56, (ctx) => {
    ctx.fillStyle = '#713f12';
    ctx.fillRect(0, 4, 96, 50);
    for (let y = 6; y < 50; y += 8) {
      ctx.fillStyle = '#a16207';
      ctx.fillRect(2, y, 92, 6);
      for (let x = 4; x < 92; x += 6) {
        ctx.fillStyle = '#eab308';
        ctx.fillRect(x, y - 3, 4, 7);
        ctx.fillStyle = '#fef08a';
        ctx.fillRect(x + 1, y - 4, 2, 3);
      }
    }
  });

  makeNearestTex(scene, SCENIC_TEX_B.hayBale, 32, 24, (ctx) => {
    blob(ctx, 16, 20, 13, 4, 'rgba(30, 20, 8, 0.28)');
    ctx.fillStyle = '#a16207';
    ctx.fillRect(4, 6, 24, 14);
    ctx.fillStyle = '#eab308';
    ctx.fillRect(6, 4, 20, 12);
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(8, 5, 16, 3);
    ctx.fillStyle = '#713f12';
    ctx.fillRect(10, 6, 2, 14);
    ctx.fillRect(20, 6, 2, 14);
  });

  // Rustic Countryside Stone Farmhouse (108x88)
  makeNearestTex(scene, SCENIC_TEX_B.farmHouse, 108, 88, (ctx) => {
    blob(ctx, 54, 78, 48, 9, 'rgba(30, 20, 8, 0.3)');
    ctx.fillStyle = '#78716c';
    ctx.fillRect(14, 42, 80, 38);
    ctx.fillStyle = '#a8a29e';
    ctx.fillRect(16, 44, 76, 34);
    ctx.fillStyle = '#5c3114';
    ctx.fillRect(46, 54, 16, 26);
    ctx.fillStyle = '#fef3c7';
    ctx.fillRect(24, 54, 14, 12);
    ctx.fillRect(70, 54, 14, 12);
    ctx.fillStyle = '#b45309';
    ctx.fillRect(8, 28, 92, 18);
    ctx.fillStyle = '#d97706';
    ctx.fillRect(14, 18, 80, 14);
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(24, 12, 60, 8);
  });

  // Luminara Giant Bioluminescent Mushroom (Teal & Violet, 76x78)
  const buildShroom = (key: string, deep: string, mid: string, bright: string, spot: string): void => {
    makeNearestTex(scene, key, 76, 78, (ctx) => {
      blob(ctx, 38, 70, 20, 6, 'rgba(4, 12, 24, 0.34)');
      // Glowing stem
      ctx.fillStyle = '#334155';
      ctx.fillRect(32, 34, 12, 36);
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(34, 34, 8, 34);
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(35, 36, 3, 28);
      // Curved glowing mushroom cap
      blob(ctx, 38, 30, 30, 16, deep);
      blob(ctx, 38, 25, 28, 14, mid);
      blob(ctx, 36, 20, 20, 9, bright);
      ctx.fillStyle = spot;
      for (const [sx, sy, sw] of [[24, 22, 6], [42, 18, 7], [52, 26, 5], [18, 29, 4], [34, 29, 6]]) {
        ctx.fillRect(sx, sy, sw, 4);
      }
      // Small twin baby mushroom
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(18, 56, 4, 14);
      blob(ctx, 20, 54, 9, 5, mid);
      ctx.fillStyle = spot;
      ctx.fillRect(18, 52, 4, 2);
    });
  };
  buildShroom(SCENIC_TEX_B.shroomTeal, '#0f766e', '#14b8a6', '#5eead4', '#ccfbf1');
  buildShroom(SCENIC_TEX_B.shroomViolet, '#5b21b6', '#8b5cf6', '#c4b5fd', '#ede9fe');

  // Luminara Spirit-Lit Tree with hanging glowing vines (76x84)
  makeNearestTex(scene, SCENIC_TEX_B.glowTree, 76, 84, (ctx) => {
    blob(ctx, 38, 76, 22, 6, 'rgba(4, 12, 24, 0.34)');
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(34, 44, 9, 32);
    ctx.fillStyle = '#334155';
    ctx.fillRect(36, 44, 4, 28);
    blob(ctx, 38, 34, 30, 17, '#115e59');
    blob(ctx, 36, 26, 26, 15, '#0f766e');
    blob(ctx, 34, 20, 18, 10, '#2dd4bf');
    ctx.fillStyle = '#99f6e4';
    for (const [vx, vh] of [[16, 20], [26, 26], [50, 22], [60, 16]]) {
      ctx.fillRect(vx, 36, 2, vh);
      ctx.fillRect(vx - 1, 36 + vh, 4, 4);
    }
  });

  // Aetherfall White Marble Colonnade (136x88)
  makeNearestTex(scene, SCENIC_TEX_B.whiteColonnade, 136, 88, (ctx) => {
    blob(ctx, 68, 80, 62, 8, 'rgba(30, 41, 59, 0.25)');
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(6, 68, 124, 12);
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(8, 66, 120, 6);
    for (const cx of [16, 42, 68, 94, 120]) {
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(cx - 5, 22, 10, 46);
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(cx - 3, 22, 4, 44);
      ctx.fillStyle = '#eab308';
      ctx.fillRect(cx - 7, 20, 14, 4);
      ctx.fillRect(cx - 7, 64, 14, 4);
    }
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(4, 12, 128, 10);
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(6, 8, 124, 8);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(6, 16, 124, 2);
  });

  // Aetherfall Golden-Domed White Sky Shrine (128x116)
  makeNearestTex(scene, SCENIC_TEX_B.skyDome, 128, 116, (ctx) => {
    blob(ctx, 64, 106, 56, 10, 'rgba(30, 41, 59, 0.28)');
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(14, 86, 100, 20);
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(16, 50, 96, 42);
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(20, 52, 88, 36);
    // Tall arched sapphire sanctuary door
    ctx.fillStyle = '#0284c7';
    ctx.fillRect(50, 60, 28, 34);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(54, 64, 20, 26);
    // Golden dome crown
    blob(ctx, 64, 44, 44, 22, '#ca8a04');
    blob(ctx, 62, 38, 38, 18, '#eab308');
    blob(ctx, 56, 30, 26, 12, '#fef08a');
    ctx.fillStyle = '#facc15';
    ctx.fillRect(62, 6, 4, 18);
    ctx.fillRect(58, 12, 12, 4);
  });

  // Soft Drifting Pixel Cloud Puff (160x64)
  makeNearestTex(scene, SCENIC_TEX_B.cloudPuff, 160, 64, (ctx) => {
    blob(ctx, 80, 38, 68, 18, 'rgba(186, 214, 240, 0.55)');
    blob(ctx, 56, 32, 38, 16, 'rgba(241, 245, 249, 0.85)');
    blob(ctx, 98, 30, 42, 18, 'rgba(248, 250, 252, 0.88)');
    blob(ctx, 76, 24, 34, 14, 'rgba(255, 255, 255, 0.92)');
  });
}
