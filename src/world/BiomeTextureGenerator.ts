import type Phaser from 'phaser';
import { TILE_SIZE } from '../config/constants';

/**
 * Generates crisp 16-bit 32x32 procedural pixel-art tiles & obstacles for all 5 new biomes:
 * Azure Coast, Shadow Cavern, Quartz Crystal Grotto, Ashen Volcanic Ruins, and Frostpeak Sanctum.
 */
export function generateBiomeTextures(scene: Phaser.Scene): void {
  const mk = (key: string, draw: (ctx: CanvasRenderingContext2D) => void): void => {
    if (scene.textures.exists(key)) return;
    const c = document.createElement('canvas');
    c.width = TILE_SIZE;
    c.height = TILE_SIZE;
    const ctx = c.getContext('2d')!;
    ctx.imageSmoothingEnabled = false;
    draw(ctx);
    scene.textures.addCanvas(key, c);
  };

  const px = (ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, col: string): void => {
    ctx.fillStyle = col;
    ctx.fillRect(x, y, w, h);
  };

  // ==================== 1. AZURE COAST (BỜ BIỂN) ====================
  mk('env_sand_tile', (ctx) => {
    px(ctx, 0, 0, 32, 32, '#d8b774');
    // Subtle sunlit sand ripples
    px(ctx, 2, 5, 10, 2, '#e6c989');
    px(ctx, 18, 12, 11, 2, '#e6c989');
    px(ctx, 6, 23, 12, 2, '#e6c989');
    px(ctx, 10, 8, 6, 1, '#be9b59');
    px(ctx, 22, 19, 7, 1, '#be9b59');
    px(ctx, 4, 28, 8, 1, '#be9b59');
    // Sand grains
    for (const [x, y] of [[5, 14], [15, 4], [27, 8], [12, 19], [25, 27], [3, 25]]) {
      px(ctx, x, y, 2, 1, '#b5904e');
    }
  });

  mk('env_sand_shell', (ctx) => {
    px(ctx, 0, 0, 32, 32, '#d8b774');
    px(ctx, 3, 6, 9, 2, '#e6c989');
    px(ctx, 16, 20, 10, 2, '#e6c989');
    // Pink/white sea shells & starfish
    px(ctx, 9, 13, 5, 4, '#f8fafc');
    px(ctx, 10, 14, 3, 2, '#fda4af');
    px(ctx, 22, 8, 4, 3, '#fde68a');
    px(ctx, 23, 9, 2, 1, '#f97316');
    px(ctx, 18, 25, 4, 3, '#e0f2fe');
  });

  mk('env_boardwalk', (ctx) => {
    px(ctx, 0, 0, 32, 32, '#b69058');
    // Wooden beach planks with nails
    for (let y = 1; y < 32; y += 8) {
      px(ctx, 0, y, 32, 6, '#9c6e44');
      px(ctx, 0, y, 32, 1, '#b8875a');
      px(ctx, 0, y + 5, 32, 1, '#6f4a2b');
      px(ctx, 3, y + 2, 2, 2, '#334155');
      px(ctx, 27, y + 2, 2, 2, '#334155');
    }
  });

  mk('env_ocean_water', (ctx) => {
    px(ctx, 0, 0, 32, 32, '#0284c7');
    px(ctx, 0, 0, 32, 10, '#0369a1');
    // Sparkling turquoise waves & white seafoam
    px(ctx, 3, 6, 10, 2, '#38bdf8');
    px(ctx, 18, 12, 11, 2, '#38bdf8');
    px(ctx, 6, 20, 12, 2, '#7dd3fc');
    px(ctx, 20, 26, 9, 2, '#38bdf8');
    px(ctx, 5, 19, 6, 1, '#e0f2fe');
    px(ctx, 21, 11, 5, 1, '#e0f2fe');
    px(ctx, 11, 27, 7, 1, '#bae6fd');
  });

  mk('env_palm_tree', (ctx) => {
    // Contact shadow
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.beginPath(); ctx.ellipse(16, 28, 10, 4, 0, 0, Math.PI * 2); ctx.fill();
    // Curved segmented palm trunk
    px(ctx, 14, 22, 4, 7, '#7c4a26');
    px(ctx, 13, 16, 4, 7, '#8f5830');
    px(ctx, 14, 11, 4, 6, '#7c4a26');
    px(ctx, 15, 13, 2, 1, '#5c3419'); px(ctx, 14, 18, 2, 1, '#5c3419'); px(ctx, 15, 24, 2, 1, '#5c3419');
    // Coconuts
    px(ctx, 13, 11, 3, 3, '#5c3419'); px(ctx, 17, 11, 3, 3, '#5c3419');
    // Lush palm fronds arching outward
    px(ctx, 4, 8, 12, 4, '#15803d'); px(ctx, 16, 7, 13, 4, '#15803d');
    px(ctx, 6, 4, 10, 4, '#22c55e'); px(ctx, 16, 4, 11, 4, '#22c55e');
    px(ctx, 2, 11, 6, 3, '#166534'); px(ctx, 25, 10, 6, 3, '#166534');
    px(ctx, 9, 2, 14, 3, '#4ade80');
    px(ctx, 11, 5, 10, 2, '#86efac');
  });

  mk('env_sea_rock', (ctx) => {
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath(); ctx.ellipse(16, 27, 12, 4, 0, 0, Math.PI * 2); ctx.fill();
    px(ctx, 6, 13, 20, 14, '#475569');
    px(ctx, 9, 9, 14, 6, '#64748b');
    px(ctx, 11, 10, 8, 4, '#94a3b8');
    px(ctx, 7, 23, 18, 3, '#334155');
    // Barnacles / coral accents
    px(ctx, 8, 21, 3, 2, '#38bdf8');
    px(ctx, 20, 19, 3, 2, '#fb7185');
  });

  // ==================== 2. SHADOW CAVERN (HANG TỐI) ====================
  mk('env_cave_floor', (ctx) => {
    px(ctx, 0, 0, 32, 32, '#232836');
    px(ctx, 1, 1, 14, 14, '#2a3040');
    px(ctx, 17, 16, 13, 14, '#2a3040');
    px(ctx, 5, 20, 9, 8, '#1e222e');
    // Cracks & stone pebbles
    px(ctx, 8, 6, 6, 1, '#151822'); px(ctx, 13, 6, 1, 5, '#151822');
    px(ctx, 21, 22, 5, 1, '#151822');
    px(ctx, 22, 8, 3, 2, '#3c455c'); px(ctx, 6, 26, 3, 2, '#3c455c');
  });

  mk('env_cave_moss', (ctx) => {
    px(ctx, 0, 0, 32, 32, '#232836');
    px(ctx, 3, 4, 12, 10, '#2a3040');
    // Glowing subterranean cave fungi / damp moss
    px(ctx, 10, 12, 6, 5, '#1e3a3a');
    px(ctx, 12, 11, 2, 2, '#2dd4bf');
    px(ctx, 22, 22, 5, 4, '#1e3a3a');
    px(ctx, 24, 21, 2, 2, '#5eead4');
  });

  mk('env_cave_path', (ctx) => {
    px(ctx, 0, 0, 32, 32, '#303748');
    px(ctx, 2, 2, 12, 12, '#3e475c');
    px(ctx, 16, 3, 13, 11, '#3b4357');
    px(ctx, 3, 17, 13, 12, '#3b4357');
    px(ctx, 18, 17, 11, 12, '#434d64');
    px(ctx, 4, 4, 6, 2, '#525f7a');
    px(ctx, 19, 19, 6, 2, '#525f7a');
  });

  mk('env_cave_wall', (ctx) => {
    px(ctx, 0, 0, 32, 32, '#0f121a');
    px(ctx, 2, 2, 28, 26, '#1a1f2c');
    px(ctx, 4, 4, 24, 8, '#2d3548');
    px(ctx, 6, 4, 10, 3, '#475569');
    px(ctx, 0, 26, 32, 6, '#090b12');
  });

  mk('env_stalagmite', (ctx) => {
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    ctx.beginPath(); ctx.ellipse(16, 28, 11, 4, 0, 0, Math.PI * 2); ctx.fill();
    px(ctx, 7, 17, 18, 11, '#262d3d');
    px(ctx, 10, 10, 12, 14, '#384259');
    px(ctx, 13, 4, 6, 12, '#4b5875');
    px(ctx, 15, 2, 2, 5, '#64748b');
    px(ctx, 8, 13, 4, 10, '#333c50');
    px(ctx, 21, 14, 4, 9, '#1f2533');
  });

  // ==================== 3. CRYSTAL GROTTO (HANG THẠCH ANH) ====================
  mk('env_crystal_floor', (ctx) => {
    px(ctx, 0, 0, 32, 32, '#1c1733');
    px(ctx, 2, 2, 13, 13, '#251e45');
    px(ctx, 17, 16, 13, 13, '#241d42');
    // Subtle amethyst shimmer flecks
    px(ctx, 8, 9, 2, 2, '#6d28d9');
    px(ctx, 24, 7, 2, 2, '#38bdf8');
    px(ctx, 12, 25, 3, 1, '#a855f7');
  });

  mk('env_crystal_vein', (ctx) => {
    px(ctx, 0, 0, 32, 32, '#1c1733');
    // Glowing quartz veins embedded in rock floor
    px(ctx, 4, 14, 10, 2, '#0ea5e9');
    px(ctx, 12, 12, 8, 2, '#38bdf8');
    px(ctx, 18, 14, 8, 2, '#c084fc');
    px(ctx, 14, 12, 3, 1, '#e0f2fe');
    px(ctx, 8, 24, 5, 2, '#e879f9');
    px(ctx, 10, 24, 2, 1, '#ffffff');
  });

  mk('env_crystal_path', (ctx) => {
    px(ctx, 0, 0, 32, 32, '#2d2254');
    px(ctx, 2, 2, 12, 12, '#3b2c6e');
    px(ctx, 16, 2, 14, 13, '#362866');
    px(ctx, 2, 16, 14, 14, '#362866');
    px(ctx, 18, 17, 12, 13, '#44327d');
    px(ctx, 4, 4, 4, 1, '#7dd3fc');
    px(ctx, 20, 19, 4, 1, '#f0abfc');
  });

  mk('env_crystal_wall', (ctx) => {
    px(ctx, 0, 0, 32, 32, '#120d24');
    px(ctx, 2, 2, 28, 26, '#211742');
    px(ctx, 5, 6, 8, 16, '#0284c7');
    px(ctx, 7, 4, 4, 14, '#67e8f9');
    px(ctx, 18, 8, 9, 14, '#9333ea');
    px(ctx, 20, 5, 4, 12, '#f0abfc');
  });

  mk('env_quartz_spire', (ctx) => {
    ctx.fillStyle = 'rgba(56,189,248,0.22)';
    ctx.beginPath(); ctx.ellipse(16, 26, 13, 5, 0, 0, Math.PI * 2); ctx.fill();
    // Main tall luminous cyan-violet crystal spire
    px(ctx, 11, 10, 10, 17, '#0284c7');
    px(ctx, 13, 4, 6, 22, '#38bdf8');
    px(ctx, 15, 2, 2, 18, '#e0f2fe');
    // Flanking magenta quartz shards
    px(ctx, 5, 16, 6, 10, '#9333ea');
    px(ctx, 7, 13, 3, 10, '#e879f9');
    px(ctx, 21, 15, 6, 11, '#7c3aed');
    px(ctx, 23, 12, 3, 10, '#f0abfc');
    px(ctx, 14, 5, 2, 3, '#ffffff');
  });

  mk('env_quartz_cluster', (ctx) => {
    ctx.fillStyle = 'rgba(192,132,252,0.24)';
    ctx.beginPath(); ctx.ellipse(16, 26, 12, 5, 0, 0, Math.PI * 2); ctx.fill();
    px(ctx, 7, 18, 18, 9, '#312e81');
    px(ctx, 9, 11, 6, 13, '#c084fc');
    px(ctx, 11, 8, 3, 11, '#fdf4ff');
    px(ctx, 16, 9, 7, 15, '#22d3ee');
    px(ctx, 18, 6, 3, 13, '#ecfeff');
  });

  // ==================== 4. ASHEN VOLCANIC RUINS (PHẾ TÍCH TRO TÀN) ====================
  mk('env_ash_floor', (ctx) => {
    px(ctx, 0, 0, 32, 32, '#292123');
    px(ctx, 2, 2, 13, 12, '#33292b');
    px(ctx, 17, 16, 13, 13, '#33292b');
    px(ctx, 6, 20, 7, 4, '#211a1c');
    px(ctx, 22, 7, 4, 2, '#47393c');
  });

  mk('env_lava_crack', (ctx) => {
    px(ctx, 0, 0, 32, 32, '#292123');
    // Glowing molten lava fissure
    px(ctx, 4, 15, 11, 3, '#9a3412');
    px(ctx, 13, 13, 10, 3, '#9a3412');
    px(ctx, 5, 16, 9, 1, '#f97316');
    px(ctx, 14, 14, 8, 1, '#facc15');
    px(ctx, 16, 14, 3, 1, '#fef9c3');
    px(ctx, 20, 24, 5, 2, '#ea580c');
  });

  mk('env_ash_path', (ctx) => {
    px(ctx, 0, 0, 32, 32, '#3c3032');
    px(ctx, 2, 2, 12, 12, '#4c3e40');
    px(ctx, 16, 3, 13, 11, '#46393b');
    px(ctx, 3, 17, 13, 12, '#46393b');
    px(ctx, 18, 17, 11, 12, '#544548');
    px(ctx, 5, 4, 5, 1, '#6b5a5d');
  });

  mk('env_obsidian_wall', (ctx) => {
    px(ctx, 0, 0, 32, 32, '#140f12');
    px(ctx, 2, 2, 28, 26, '#23191d');
    px(ctx, 4, 4, 24, 7, '#3a2b30');
    px(ctx, 8, 16, 16, 2, '#ea580c');
    px(ctx, 12, 16, 8, 1, '#fde047');
  });

  mk('env_charred_spire', (ctx) => {
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    ctx.beginPath(); ctx.ellipse(16, 28, 11, 4, 0, 0, Math.PI * 2); ctx.fill();
    px(ctx, 10, 10, 12, 18, '#1f191c');
    px(ctx, 12, 5, 8, 18, '#362a2e');
    px(ctx, 15, 7, 2, 14, '#f97316');
    px(ctx, 15, 9, 2, 6, '#fde047');
    px(ctx, 7, 18, 4, 9, '#292024');
    px(ctx, 21, 17, 4, 10, '#292024');
  });

  mk('env_lava_obelisk', (ctx) => {
    ctx.fillStyle = 'rgba(249,115,22,0.22)';
    ctx.beginPath(); ctx.ellipse(16, 27, 12, 5, 0, 0, Math.PI * 2); ctx.fill();
    px(ctx, 9, 7, 14, 20, '#2b2024');
    px(ctx, 11, 5, 10, 20, '#443338');
    px(ctx, 14, 10, 4, 10, '#ea580c');
    px(ctx, 15, 11, 2, 8, '#fde047');
  });

  // ==================== 5. FROSTPEAK SANCTUM (TUYẾT LĨNH) ====================
  mk('env_snow_floor', (ctx) => {
    px(ctx, 0, 0, 32, 32, '#cbd5e1');
    px(ctx, 2, 4, 12, 4, '#e2e8f0');
    px(ctx, 16, 16, 13, 5, '#e2e8f0');
    px(ctx, 4, 24, 10, 3, '#94a3b8');
    px(ctx, 20, 6, 8, 2, '#94a3b8');
    px(ctx, 10, 12, 2, 2, '#ffffff');
    px(ctx, 25, 22, 2, 2, '#ffffff');
  });

  mk('env_ice_patch', (ctx) => {
    px(ctx, 0, 0, 32, 32, '#cbd5e1');
    px(ctx, 5, 7, 22, 18, '#7dd3fc');
    px(ctx, 8, 10, 16, 12, '#bae6fd');
    px(ctx, 10, 11, 6, 2, '#ffffff');
    px(ctx, 18, 18, 4, 2, '#ffffff');
  });

  mk('env_snow_path', (ctx) => {
    px(ctx, 0, 0, 32, 32, '#64748b');
    px(ctx, 2, 2, 12, 12, '#7d91ab');
    px(ctx, 16, 2, 14, 12, '#7387a1');
    px(ctx, 2, 16, 14, 14, '#7387a1');
    px(ctx, 18, 16, 12, 14, '#879cb5');
    // Snow dusted edges
    px(ctx, 2, 2, 6, 2, '#e2e8f0');
    px(ctx, 22, 16, 7, 2, '#e2e8f0');
  });

  mk('env_snow_pine', (ctx) => {
    ctx.fillStyle = 'rgba(15,23,42,0.32)';
    ctx.beginPath(); ctx.ellipse(16, 28, 10, 4, 0, 0, Math.PI * 2); ctx.fill();
    px(ctx, 14, 22, 4, 7, '#5c3a21');
    // Layered evergreen pine with crisp snow caps
    px(ctx, 5, 18, 22, 6, '#14532d'); px(ctx, 6, 17, 20, 2, '#e2e8f0');
    px(ctx, 8, 12, 16, 6, '#166534'); px(ctx, 9, 11, 14, 2, '#f8fafc');
    px(ctx, 11, 6, 10, 6, '#15803d'); px(ctx, 12, 5, 8, 2, '#ffffff');
    px(ctx, 14, 2, 4, 4, '#ffffff');
  });

  mk('env_ice_pillar', (ctx) => {
    ctx.fillStyle = 'rgba(56,189,248,0.22)';
    ctx.beginPath(); ctx.ellipse(16, 27, 11, 4, 0, 0, Math.PI * 2); ctx.fill();
    px(ctx, 9, 8, 14, 19, '#0284c7');
    px(ctx, 11, 4, 10, 21, '#38bdf8');
    px(ctx, 13, 3, 5, 19, '#bae6fd');
    px(ctx, 14, 4, 2, 12, '#ffffff');
  });
}
