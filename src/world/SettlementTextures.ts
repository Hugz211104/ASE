import Phaser from 'phaser';

export const SETTLEMENT_TEX_KEYS = {
  palisade: '__tb_palisade_tile',
  farmBed: '__tb_farm_bed',
  royalWall: '__ih_royal_wall_tile',
  royalCarpet: '__ih_royal_carpet_tile',
} as const;

function makeNearestCanvas(
  scene: Phaser.Scene,
  key: string,
  w: number,
  h: number,
  draw: (ctx: CanvasRenderingContext2D) => void,
): string {
  if (scene.textures.exists(key)) return key;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  if (!ctx) return key;
  ctx.imageSmoothingEnabled = false;
  draw(ctx);
  const tex = scene.textures.addCanvas(key, c);
  tex?.setFilter(Phaser.Textures.FilterMode.NEAREST);
  return key;
}

/** Ensures crisp pixel-art wall & ground detail textures for Timberbrook and Ironhaven. */
export function ensureSettlementTextures(scene: Phaser.Scene): void {
  // Timberbrook sharpened log palisade wall tile (32x32)
  makeNearestCanvas(scene, SETTLEMENT_TEX_KEYS.palisade, 32, 32, (ctx) => {
    ctx.fillStyle = 'rgba(11, 7, 20, 0.34)';
    ctx.fillRect(0, 27, 32, 5);
    // 5 irregular sharpened oak logs
    const logs: ReadonlyArray<readonly [number, number, number]> = [
      [0, 3, 6], [6, 1, 7], [13, 4, 6], [19, 2, 7], [26, 3, 6],
    ];
    for (const [lx, topY, lw] of logs) {
      // Pointed stake tip
      ctx.fillStyle = '#3b1c0a';
      ctx.fillRect(lx, topY + 2, lw, 28 - topY);
      ctx.fillRect(lx + 1, topY, lw - 2, 3);
      // Bark midtone & sunlit left bevel
      ctx.fillStyle = '#6f3b16';
      ctx.fillRect(lx + 1, topY + 2, lw - 2, 26 - topY);
      ctx.fillStyle = '#9a5b28';
      ctx.fillRect(lx + 1, topY + 3, 2, 23 - topY);
      // Tip cut highlight
      ctx.fillStyle = '#c8925a';
      ctx.fillRect(lx + 2, topY + 1, Math.max(2, lw - 4), 2);
      // Bark shadow groove
      ctx.fillStyle = '#47220c';
      ctx.fillRect(lx + lw - 2, topY + 4, 1, 22 - topY);
    }
    // Horizontal crossbeam + rope lashings
    ctx.fillStyle = '#3b1c0a';
    ctx.fillRect(0, 12, 32, 6);
    ctx.fillStyle = '#854d20';
    ctx.fillRect(0, 13, 32, 3);
    ctx.fillStyle = '#a66b38';
    ctx.fillRect(0, 13, 32, 1);
    ctx.fillStyle = '#d6b482';
    for (const rx of [3, 15, 28]) {
      ctx.fillRect(rx, 11, 2, 7);
    }
  });

  // Timberbrook plowed farm bed with timber frame & leafy crops (96x64)
  makeNearestCanvas(scene, SETTLEMENT_TEX_KEYS.farmBed, 96, 64, (ctx) => {
    ctx.fillStyle = 'rgba(11, 7, 20, 0.25)';
    ctx.fillRect(2, 60, 92, 4);
    // Split-rail timber border
    ctx.fillStyle = '#451f0a';
    ctx.fillRect(0, 0, 96, 62);
    ctx.fillStyle = '#7c451e';
    ctx.fillRect(2, 2, 92, 58);
    // Warm tilled loam interior
    ctx.fillStyle = '#4a2c16';
    ctx.fillRect(5, 5, 86, 52);
    // Tilled furrows & pixel sprouts
    for (let fy = 9; fy <= 49; fy += 10) {
      ctx.fillStyle = '#381e0d';
      ctx.fillRect(8, fy, 80, 6);
      ctx.fillStyle = '#5c381c';
      ctx.fillRect(8, fy, 80, 2);
      for (let fx = 12; fx <= 78; fx += 12) {
        const isWheat = fy === 29 || fy === 39;
        ctx.fillStyle = isWheat ? '#ca8a04' : '#166534';
        ctx.fillRect(fx, fy - 1, 5, 4);
        ctx.fillStyle = isWheat ? '#fde047' : '#4ade80';
        ctx.fillRect(fx + 1, fy - 2, 3, 3);
      }
    }
  });

  // Ironhaven Royal Stone Ashlar Battlement Wall Tile (32x32)
  makeNearestCanvas(scene, SETTLEMENT_TEX_KEYS.royalWall, 32, 32, (ctx) => {
    // Deep recessed mortar base
    ctx.fillStyle = '#141b29';
    ctx.fillRect(0, 0, 32, 32);
    // Top merlon parapet blocks
    ctx.fillStyle = '#475569';
    ctx.fillRect(0, 0, 14, 11);
    ctx.fillRect(18, 0, 14, 11);
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(1, 1, 12, 3);
    ctx.fillRect(19, 1, 12, 3);
    // Royal steel trim band below parapet
    ctx.fillStyle = '#1e3a8a';
    ctx.fillRect(0, 11, 32, 3);
    ctx.fillStyle = '#3b82f6';
    ctx.fillRect(0, 11, 32, 1);
    // Coursed ashlar masonry stones (two staggered courses)
    const drawBlock = (bx: number, by: number, bw: number, bh: number, shade: string): void => {
      ctx.fillStyle = shade;
      ctx.fillRect(bx, by, bw, bh);
      ctx.fillStyle = 'rgba(226, 232, 240, 0.22)';
      ctx.fillRect(bx, by, bw, 2);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.35)';
      ctx.fillRect(bx, by + bh - 2, bw, 2);
    };
    drawBlock(1, 15, 14, 7, '#475569');
    drawBlock(17, 15, 14, 7, '#3f4c60');
    drawBlock(1, 24, 9, 7, '#384457');
    drawBlock(12, 24, 11, 7, '#475569');
    drawBlock(25, 24, 6, 7, '#384457');
  });

  // Ironhaven Royal Boulevard Woven Blue-and-Gold Carpet Runner (32x32)
  makeNearestCanvas(scene, SETTLEMENT_TEX_KEYS.royalCarpet, 32, 32, (ctx) => {
    ctx.fillStyle = '#1e3a8a';
    ctx.fillRect(0, 0, 32, 32);
    ctx.fillStyle = '#d97706';
    ctx.fillRect(0, 0, 3, 32);
    ctx.fillRect(29, 0, 3, 32);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(4, 0, 1, 32);
    ctx.fillRect(27, 0, 1, 32);
    // Subtle diamond weave motif
    ctx.fillStyle = 'rgba(250, 204, 21, 0.16)';
    ctx.fillRect(15, 6, 2, 20);
    ctx.fillRect(10, 15, 12, 2);
  });
}
