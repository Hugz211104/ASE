import Phaser from 'phaser';

export const SCENIC_TEX_A = {
  sakuraTreeA: '__sc_sakura_tree_a',
  sakuraTreeB: '__sc_sakura_tree_b',
  toriiGate: '__sc_torii_gate',
  pagodaTea: '__sc_pagoda_teahouse',
  moonBridge: '__sc_moon_bridge',
  moonBridgeV: '__sc_moon_bridge_v',
  mossBridgeV: '__sc_moss_bridge_v',
  paperLantern: '__sc_paper_lantern',
  snowPineA: '__sc_snow_pine_a',
  snowPineB: '__sc_snow_pine_b',
  logCabin: '__sc_log_cabin',
  iceCairn: '__sc_ice_cairn',
} as const;

export function makeNearestTex(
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

function paintCluster(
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
      const wobble = Math.sin(x * 0.25 + y * 0.19) * 0.12;
      if ((x * x) / (rx * rx) + (y * y) / (ry * ry) + wobble <= 1) {
        ctx.fillRect(Math.round(cx + x), Math.round(cy + y), 2, 2);
      }
    }
  }
}

/**
 * Handcrafted pixel-art landmark & vegetation textures for Sakura Valley and Frostveil Highlands.
 */
export function ensureScenicTexturesA(scene: Phaser.Scene): void {
  // Lush layered multi-shade Sakura Blossom Tree A (72x80)
  makeNearestTex(scene, SCENIC_TEX_A.sakuraTreeA, 72, 80, (ctx) => {
    paintCluster(ctx, 36, 72, 20, 6, 'rgba(15, 10, 24, 0.28)');
    // Sweeping dark bark trunk & forked roots
    ctx.fillStyle = '#3b241d';
    ctx.fillRect(32, 46, 9, 27);
    ctx.fillRect(28, 66, 6, 6);
    ctx.fillRect(38, 65, 6, 7);
    ctx.fillStyle = '#5c3a2e';
    ctx.fillRect(34, 46, 4, 24);
    ctx.fillRect(24, 40, 12, 4);
    ctx.fillRect(38, 42, 12, 4);
    // Deep magenta-plum under-canopy -> mid rose -> bright blossom crown -> sunlit cream-pink tips
    paintCluster(ctx, 36, 36, 28, 16, '#9d174d');
    paintCluster(ctx, 22, 34, 15, 11, '#be185d');
    paintCluster(ctx, 50, 34, 15, 11, '#be185d');
    paintCluster(ctx, 36, 28, 25, 15, '#ec4899');
    paintCluster(ctx, 22, 27, 14, 10, '#f472b6');
    paintCluster(ctx, 48, 26, 15, 10, '#f472b6');
    paintCluster(ctx, 34, 21, 18, 11, '#f9a8d4');
    paintCluster(ctx, 28, 17, 11, 7, '#fbcfe8');
    paintCluster(ctx, 43, 19, 8, 5, '#fce7f3');
    // Fallen petals at trunk base
    ctx.fillStyle = '#f9a8d4';
    for (const [px, py] of [[18, 72], [26, 75], [46, 74], [52, 71]]) {
      ctx.fillRect(px, py, 3, 2);
    }
  });

  // Sakura Blossom Tree B — airy asymmetric willow-like cherry tree (72x80)
  makeNearestTex(scene, SCENIC_TEX_A.sakuraTreeB, 72, 80, (ctx) => {
    paintCluster(ctx, 36, 72, 18, 5, 'rgba(15, 10, 24, 0.25)');
    ctx.fillStyle = '#3b241d';
    ctx.fillRect(35, 44, 7, 29);
    ctx.fillRect(30, 42, 6, 4);
    ctx.fillStyle = '#5c3a2e';
    ctx.fillRect(36, 44, 3, 26);
    paintCluster(ctx, 34, 34, 26, 14, '#be185d');
    paintCluster(ctx, 18, 38, 10, 11, '#db2777');
    paintCluster(ctx, 50, 36, 11, 10, '#db2777');
    paintCluster(ctx, 36, 26, 22, 13, '#f472b6');
    paintCluster(ctx, 24, 28, 12, 9, '#f9a8d4');
    paintCluster(ctx, 44, 24, 12, 8, '#f9a8d4');
    paintCluster(ctx, 30, 18, 12, 6, '#fce7f3');
    // Trailing blossom curtains
    ctx.fillStyle = '#f9a8d4';
    ctx.fillRect(14, 46, 2, 8);
    ctx.fillRect(54, 44, 2, 9);
    ctx.fillRect(20, 48, 2, 6);
  });

  // Vermilion Torii Gate (96x88)
  makeNearestTex(scene, SCENIC_TEX_A.toriiGate, 96, 88, (ctx) => {
    paintCluster(ctx, 22, 80, 10, 4, 'rgba(12, 8, 20, 0.35)');
    paintCluster(ctx, 74, 80, 10, 4, 'rgba(12, 8, 20, 0.35)');
    // Stone pillar bases
    ctx.fillStyle = '#334155';
    ctx.fillRect(16, 70, 12, 12);
    ctx.fillRect(68, 70, 12, 12);
    // Vermilion columns
    ctx.fillStyle = '#7f1d1d';
    ctx.fillRect(18, 22, 8, 50);
    ctx.fillRect(70, 22, 8, 50);
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(19, 22, 5, 48);
    ctx.fillRect(71, 22, 5, 48);
    // Lower tie beam (nuki)
    ctx.fillStyle = '#991b1b';
    ctx.fillRect(10, 30, 76, 7);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(10, 30, 76, 3);
    // Center tablet
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(42, 18, 12, 16);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(46, 22, 4, 8);
    // Upper curved lintel (kasagi) with dark slate roof cap
    ctx.fillStyle = '#1e1b29';
    ctx.fillRect(4, 10, 88, 6);
    ctx.fillRect(0, 6, 10, 6);
    ctx.fillRect(86, 6, 10, 6);
    ctx.fillStyle = '#b91c1c';
    ctx.fillRect(6, 16, 84, 7);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(8, 16, 80, 3);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(6, 15, 84, 2);
  });

  // Two-Tier Traditional Pagoda Tea House (128x124)
  makeNearestTex(scene, SCENIC_TEX_A.pagodaTea, 128, 124, (ctx) => {
    paintCluster(ctx, 64, 114, 52, 10, 'rgba(12, 8, 20, 0.34)');
    // Raised stone foundation terrace
    ctx.fillStyle = '#475569';
    ctx.fillRect(14, 98, 100, 18);
    ctx.fillStyle = '#64748b';
    ctx.fillRect(16, 98, 96, 8);
    // Ground floor warm cedar wall + glowing paper shoji screens
    ctx.fillStyle = '#451a03';
    ctx.fillRect(22, 62, 84, 38);
    ctx.fillStyle = '#78350f';
    ctx.fillRect(24, 64, 80, 34);
    for (const wx of [32, 54, 76]) {
      ctx.fillStyle = '#fef3c7';
      ctx.fillRect(wx, 72, 18, 20);
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(wx + 2, 74, 14, 16);
      ctx.fillStyle = '#451a03';
      ctx.fillRect(wx + 8, 72, 2, 20);
      ctx.fillRect(wx, 81, 18, 2);
    }
    // Lower sweeping curved roof
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(8, 52, 112, 12);
    ctx.fillStyle = '#334155';
    ctx.fillRect(14, 48, 100, 6);
    ctx.fillStyle = '#b91c1c';
    ctx.fillRect(10, 62, 108, 3);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(10, 51, 6, 4);
    ctx.fillRect(112, 51, 6, 4);
    // Upper tier room + balcony railing
    ctx.fillStyle = '#7f1d1d';
    ctx.fillRect(36, 28, 56, 22);
    ctx.fillStyle = '#fef3c7';
    ctx.fillRect(46, 32, 14, 14);
    ctx.fillRect(68, 32, 14, 14);
    ctx.fillStyle = '#991b1b';
    ctx.fillRect(30, 44, 68, 4);
    // Upper pagoda roof + golden spire finial
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(22, 20, 84, 10);
    ctx.fillStyle = '#334155';
    ctx.fillRect(32, 14, 64, 8);
    ctx.fillStyle = '#475569';
    ctx.fillRect(44, 10, 40, 5);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(62, 2, 4, 10);
    ctx.fillRect(60, 6, 8, 3);
  });

  // Arched Vermilion Moon Bridge (128x52)
  makeNearestTex(scene, SCENIC_TEX_A.moonBridge, 128, 52, (ctx) => {
    ctx.fillStyle = 'rgba(12, 20, 38, 0.35)';
    ctx.fillRect(10, 40, 108, 10);
    // Curved arch plank deck
    for (let x = 8; x < 120; x += 4) {
      const t = (x - 64) / 56;
      const archY = Math.round(12 + t * t * 14);
      ctx.fillStyle = '#5c2414';
      ctx.fillRect(x, archY, 4, 26);
      ctx.fillStyle = x % 8 === 0 ? '#92400e' : '#b45309';
      ctx.fillRect(x, archY + 2, 3, 20);
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(x, archY - 6, 4, 5);
      ctx.fillRect(x, archY + 20, 4, 5);
    }
    // Vermilion & brass end posts
    for (const px of [6, 114]) {
      ctx.fillStyle = '#991b1b';
      ctx.fillRect(px, 16, 8, 30);
      ctx.fillStyle = '#facc15';
      ctx.fillRect(px + 1, 14, 6, 4);
    }
  });

  // Top-down vertical arched vermilion Moon Bridge (North–South crossing, 96x156)
  makeNearestTex(scene, SCENIC_TEX_A.moonBridgeV, 96, 156, (ctx) => {
    ctx.fillStyle = 'rgba(12, 20, 38, 0.32)';
    ctx.fillRect(10, 6, 82, 146);
    for (let y = 8; y < 148; y += 6) {
      const plankShade = y % 12 === 0 ? '#92400e' : '#b45309';
      ctx.fillStyle = '#5c2414';
      ctx.fillRect(14, y, 68, 6);
      ctx.fillStyle = plankShade;
      ctx.fillRect(18, y + 1, 60, 4);
      ctx.fillStyle = '#d97706';
      ctx.fillRect(24, y + 1, 48, 1);
    }
    // Side vermilion railings with brass caps
    for (const rx of [10, 78]) {
      ctx.fillStyle = '#7f1d1d';
      ctx.fillRect(rx, 6, 8, 144);
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(rx + 1, 6, 6, 144);
      for (const py of [6, 42, 76, 110, 142]) {
        ctx.fillStyle = '#991b1b';
        ctx.fillRect(rx - 1, py, 10, 8);
        ctx.fillStyle = '#facc15';
        ctx.fillRect(rx + 1, py + 1, 6, 4);
      }
    }
  });

  // Top-down vertical mossy stone & timber bridge (Luminara south channel, 76x118)
  makeNearestTex(scene, SCENIC_TEX_A.mossBridgeV, 76, 118, (ctx) => {
    ctx.fillStyle = 'rgba(4, 18, 28, 0.36)';
    ctx.fillRect(8, 4, 64, 110);
    for (let y = 6; y < 112; y += 8) {
      ctx.fillStyle = '#334155';
      ctx.fillRect(12, y, 52, 7);
      ctx.fillStyle = y % 16 === 0 ? '#64748b' : '#475569';
      ctx.fillRect(14, y + 1, 48, 5);
      if (y % 24 === 0) {
        ctx.fillStyle = '#5eead4';
        ctx.fillRect(14, y + 1, 10, 2);
      }
    }
    for (const rx of [8, 60]) {
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(rx, 4, 8, 110);
      ctx.fillStyle = '#475569';
      ctx.fillRect(rx + 1, 4, 6, 110);
      for (const py of [6, 56, 104]) {
        ctx.fillStyle = '#334155';
        ctx.fillRect(rx - 1, py, 10, 8);
        ctx.fillStyle = '#2dd4bf';
        ctx.fillRect(rx + 2, py + 2, 4, 4);
      }
    }
  });

  // Warm Hanging Paper Lantern Post (20x34)
  makeNearestTex(scene, SCENIC_TEX_A.paperLantern, 20, 34, (ctx) => {
    ctx.fillStyle = '#334155';
    ctx.fillRect(8, 18, 4, 14);
    ctx.fillRect(5, 30, 10, 3);
    ctx.fillStyle = '#7f1d1d';
    ctx.fillRect(5, 6, 10, 2);
    ctx.fillRect(5, 18, 10, 2);
    ctx.fillStyle = '#fb923c';
    ctx.fillRect(4, 8, 12, 10);
    ctx.fillStyle = '#fef3c7';
    ctx.fillRect(6, 10, 8, 6);
  });

  // Frostveil Snow-Laden Pine A (56x76)
  makeNearestTex(scene, SCENIC_TEX_A.snowPineA, 56, 76, (ctx) => {
    paintCluster(ctx, 28, 68, 16, 5, 'rgba(12, 22, 42, 0.3)');
    ctx.fillStyle = '#3b2820';
    ctx.fillRect(25, 54, 6, 16);
    const tiers: ReadonlyArray<readonly [number, number, number]> = [
      [48, 22, 14],
      [34, 18, 13],
      [20, 13, 12],
      [10, 7, 10],
    ];
    for (const [y, hw, h] of tiers) {
      ctx.fillStyle = '#143340';
      ctx.fillRect(28 - hw, y, hw * 2, h);
      ctx.fillStyle = '#1e4d5e';
      ctx.fillRect(28 - hw + 2, y, hw * 2 - 4, h - 2);
      // Heavy sunlit snow caps on pine boughs
      ctx.fillStyle = '#e0f2fe';
      ctx.fillRect(28 - hw + 2, y - 2, hw * 2 - 4, 5);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(28 - hw + 4, y - 3, Math.max(4, hw * 2 - 12), 3);
    }
  });

  // Frostveil Slender Frost Spruce B (56x76)
  makeNearestTex(scene, SCENIC_TEX_A.snowPineB, 56, 76, (ctx) => {
    paintCluster(ctx, 28, 68, 12, 4, 'rgba(12, 22, 42, 0.28)');
    ctx.fillStyle = '#33241d';
    ctx.fillRect(26, 52, 4, 18);
    for (let i = 0; i < 5; i += 1) {
      const y = 10 + i * 10;
      const hw = 5 + i * 4;
      ctx.fillStyle = '#1a3c4d';
      ctx.fillRect(28 - hw, y, hw * 2, 11);
      ctx.fillStyle = '#bae6fd';
      ctx.fillRect(28 - hw + 1, y - 1, hw * 2 - 2, 4);
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(28 - hw + 3, y - 2, Math.max(2, hw * 2 - 8), 2);
    }
  });

  // Warm Timber Log Cabin with Glowing Amber Windows (124x96)
  makeNearestTex(scene, SCENIC_TEX_A.logCabin, 124, 96, (ctx) => {
    paintCluster(ctx, 62, 86, 54, 10, 'rgba(10, 18, 38, 0.34)');
    // Stone chimney
    ctx.fillStyle = '#475569';
    ctx.fillRect(88, 6, 16, 34);
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(90, 6, 12, 6);
    ctx.fillStyle = '#f1f5f9';
    ctx.fillRect(86, 4, 20, 4);
    // Warm cedar log wall courses
    ctx.fillStyle = '#3f2210';
    ctx.fillRect(16, 44, 92, 44);
    for (let y = 46; y < 86; y += 6) {
      ctx.fillStyle = y % 12 === 0 ? '#784420' : '#663819';
      ctx.fillRect(18, y, 88, 5);
    }
    // Arched oak front door + glowing porch lantern
    ctx.fillStyle = '#2d1609';
    ctx.fillRect(52, 60, 20, 28);
    ctx.fillStyle = '#5c3114';
    ctx.fillRect(54, 62, 16, 24);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(66, 74, 3, 3);
    // Glowing amber hearth windows
    for (const wx of [26, 80]) {
      ctx.fillStyle = '#3f2210';
      ctx.fillRect(wx, 56, 18, 16);
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(wx + 2, 58, 14, 12);
      ctx.fillStyle = '#fef3c7';
      ctx.fillRect(wx + 4, 60, 10, 8);
      ctx.fillStyle = '#3f2210';
      ctx.fillRect(wx + 8, 58, 2, 12);
      ctx.fillRect(wx + 2, 63, 14, 2);
    }
    // Heavy snow-blanketed timber gable roof
    ctx.fillStyle = '#334155';
    ctx.fillRect(6, 30, 112, 18);
    ctx.fillStyle = '#bae6fd';
    ctx.fillRect(10, 22, 104, 18);
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(16, 14, 92, 14);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(28, 10, 68, 8);
    // Hanging icicles along roof eaves
    ctx.fillStyle = '#bae6fd';
    for (let x = 14; x < 110; x += 12) {
      ctx.fillRect(x, 42, 2, 5 + (x % 3));
    }
  });

  // Frostveil Runic Ice Cairn (44x52)
  makeNearestTex(scene, SCENIC_TEX_A.iceCairn, 44, 52, (ctx) => {
    paintCluster(ctx, 22, 46, 14, 5, 'rgba(10, 18, 38, 0.3)');
    ctx.fillStyle = '#334155';
    ctx.fillRect(10, 34, 24, 12);
    ctx.fillStyle = '#0ea5e9';
    ctx.fillRect(14, 12, 16, 26);
    ctx.fillStyle = '#7dd3fc';
    ctx.fillRect(16, 8, 12, 24);
    ctx.fillStyle = '#e0f2fe';
    ctx.fillRect(18, 6, 4, 20);
  });
}
