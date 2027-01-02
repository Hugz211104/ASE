import Phaser from 'phaser';
import { computeYDepth, DEPTH, TILE_SIZE } from '../config/constants';
import { WORLD_CONFIG } from '../config/worldConfig';
import { ensureSoftSunbeamTexture, SOFT_SUNBEAM_KEY } from './SoftLightTextures';

const TOWN_WORLD_H = WORLD_CONFIG.town.rows * TILE_SIZE;
const SWAY_TUFT_KEY = '__hf_sway_tuft';
const SUN_SPARKLE_KEY = '__hf_water_sparkle';
const GARDEN_POND_KEY = '__hf_garden_pond';

function ensureLifeTextures(scene: Phaser.Scene): void {
  if (!scene.textures.exists(SWAY_TUFT_KEY)) {
    const c = document.createElement('canvas');
    c.width = 16;
    c.height = 14;
    const ctx = c.getContext('2d');
    if (ctx) {
      ctx.imageSmoothingEnabled = false;
      ctx.fillStyle = '#24522a';
      ctx.fillRect(2, 10, 12, 3);
      ctx.fillStyle = '#3f8a41';
      ctx.fillRect(3, 5, 2, 7);
      ctx.fillRect(7, 3, 2, 9);
      ctx.fillRect(11, 6, 2, 6);
      ctx.fillStyle = '#73c664';
      ctx.fillRect(3, 4, 2, 2);
      ctx.fillRect(7, 2, 2, 3);
      ctx.fillRect(11, 5, 2, 2);
      scene.textures.addCanvas(SWAY_TUFT_KEY, c);
      scene.textures.get(SWAY_TUFT_KEY).setFilter(Phaser.Textures.FilterMode.NEAREST);
    }
  }

  if (!scene.textures.exists(SUN_SPARKLE_KEY)) {
    const c = document.createElement('canvas');
    c.width = 7;
    c.height = 7;
    const ctx = c.getContext('2d');
    if (ctx) {
      ctx.fillStyle = 'rgba(224, 242, 254, 0.9)';
      ctx.fillRect(3, 0, 1, 7);
      ctx.fillRect(0, 3, 7, 1);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(2, 2, 3, 3);
      scene.textures.addCanvas(SUN_SPARKLE_KEY, c);
      scene.textures.get(SUN_SPARKLE_KEY).setFilter(Phaser.Textures.FilterMode.NEAREST);
    }
  }
}

function spawnCozyChimneySmoke(
  scene: Phaser.Scene,
  x: number,
  y: number,
  out: Phaser.GameObjects.GameObject[],
): void {
  for (let i = 0; i < 3; i += 1) {
    const puff = scene.add
      .rectangle(Math.round(x), Math.round(y), 5, 5, 0xf1f5f9, 0.34)
      .setDepth(DEPTH.entity + 6);
    scene.tweens.add({
      targets: puff,
      y: y - 34,
      x: x + 12 + i * 3,
      scaleX: 2.0,
      scaleY: 2.0,
      alpha: 0,
      duration: 2800,
      delay: i * 920,
      repeat: -1,
      ease: 'Sine.Out',
    });
    out.push(puff);
  }
}

function spawnSwayingTufts(
  scene: Phaser.Scene,
  out: Phaser.GameObjects.GameObject[],
): void {
  const spots: ReadonlyArray<[number, number]> = [
    [5.6, 37.0], [11.4, 37.2], [18.8, 37.5], [23.6, 38.3],
    [34.2, 38.3], [38.2, 37.5], [44.2, 37.0], [51.2, 37.2],
    [16.2, 26.4], [19.4, 26.8], [36.6, 26.8], [39.8, 26.4],
    [19.6, 13.2], [36.4, 13.2], [4.2, 24.5], [51.8, 24.5],
  ];
  spots.forEach(([tx, ty], idx) => {
    const img = scene.add
      .image(Math.round(tx * TILE_SIZE), Math.round(ty * TILE_SIZE), SWAY_TUFT_KEY)
      .setOrigin(0.5, 1)
      .setDepth(computeYDepth(ty * TILE_SIZE, TOWN_WORLD_H, -0.35));
    scene.tweens.add({
      targets: img,
      angle: idx % 2 === 0 ? 7 : -7,
      duration: 1400 + (idx % 4) * 260,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.InOut',
    });
    out.push(img);
  });
}

function spawnWaterSparkles(
  scene: Phaser.Scene,
  out: Phaser.GameObjects.GameObject[],
): void {
  const f = WORLD_CONFIG.town.fountain;
  const fx = (f.tx + 0.5) * TILE_SIZE;
  const fy = (f.ty + 0.52) * TILE_SIZE;
  const offsets: ReadonlyArray<[number, number]> = [
    [-11, -2], [9, 3], [0, -7], [-5, 6],
  ];
  offsets.forEach(([ox, oy], idx) => {
    const sp = scene.add
      .image(Math.round(fx + ox), Math.round(fy + oy), SUN_SPARKLE_KEY)
      .setAlpha(0.15)
      .setScale(0.6)
      .setDepth(computeYDepth((f.ty + 1.0) * TILE_SIZE, TOWN_WORLD_H, 0.25));
    scene.tweens.add({
      targets: sp,
      alpha: 0.95,
      scaleX: 1.15,
      scaleY: 1.15,
      duration: 650,
      hold: 220,
      yoyo: true,
      delay: idx * 340,
      repeatDelay: 900,
      repeat: -1,
      ease: 'Sine.InOut',
    });
    out.push(sp);
  });
}

function spawnButterflies(
  scene: Phaser.Scene,
  out: Phaser.GameObjects.GameObject[],
): void {
  const configs: ReadonlyArray<{ x: number; y: number; dx: number; dy: number; color: number }> = [
    { x: 14.4, y: 35.6, dx: 54, dy: -22, color: 0xfef08a },
    { x: 46.8, y: 27.2, dx: -48, dy: -18, color: 0xe0f2fe },
    { x: 23.4, y: 21.2, dx: 36, dy: -28, color: 0xfbcfe8 },
    { x: 33.8, y: 21.6, dx: -38, dy: -24, color: 0xfde68a },
  ];

  configs.forEach((cfg, idx) => {
    const bx = Math.round(cfg.x * TILE_SIZE);
    const by = Math.round(cfg.y * TILE_SIZE);
    const leftWing = scene.add.rectangle(-2, 0, 3, 2, cfg.color);
    const rightWing = scene.add.rectangle(2, 0, 3, 2, cfg.color);
    const body = scene.add.rectangle(0, 0, 1, 3, 0x3f2e1d);
    const flyer = scene.add.container(bx, by, [leftWing, rightWing, body]).setDepth(DEPTH.entity + 4);
    flyer.setData('hfGlowDayAlpha', 0.92);
    flyer.setData('hfGlowNightAlpha', 0.08);

    // Wing flap
    scene.tweens.add({
      targets: [leftWing, rightWing],
      scaleX: 0.25,
      duration: 140 + idx * 15,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.InOut',
    });

    // Gentle wandering drift
    scene.tweens.add({
      targets: flyer,
      x: bx + cfg.dx,
      y: by + cfg.dy,
      duration: 3600 + idx * 420,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.InOut',
    });
    out.push(flyer);
  });
}

function spawnDaytimeSunbeams(
  scene: Phaser.Scene,
  out: Phaser.GameObjects.GameObject[],
): void {
  ensureSoftSunbeamTexture(scene);
  const beamPositions: ReadonlyArray<[number, number, number, number]> = [
    [13.5 * TILE_SIZE, 10.5 * TILE_SIZE, 118, 260],
    [28.2 * TILE_SIZE, 20.0 * TILE_SIZE, 136, 280],
    [43.5 * TILE_SIZE, 18.5 * TILE_SIZE, 110, 250],
  ];
  beamPositions.forEach(([x, y, w, h], idx) => {
    const beam = scene.add
      .image(Math.round(x), Math.round(y), SOFT_SUNBEAM_KEY)
      .setDisplaySize(w, h)
      .setAngle(26)
      .setAlpha(0.22)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(DEPTH.vfx + 4);
    beam.setData('hfGlowDayAlpha', 0.24);
    beam.setData('hfGlowNightAlpha', 0);
    scene.tweens.add({
      targets: beam,
      x: x + 14,
      duration: 6400 + idx * 800,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.InOut',
    });
    out.push(beam);
  });
}

function ensureGardenPondTexture(scene: Phaser.Scene): void {
  if (scene.textures.exists(GARDEN_POND_KEY)) return;
  const w = 112;
  const h = 68;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  if (!ctx) return;
  ctx.imageSmoothingEnabled = false;
  const cx = Math.floor(w / 2);
  const cy = Math.floor(h / 2) + 2;

  const paintBlob = (rx: number, ry: number, color: string, ox = 0, oy = 0): void => {
    ctx.fillStyle = color;
    for (let y = -ry; y <= ry; y += 2) {
      for (let x = -rx; x <= rx; x += 2) {
        const wave = Math.sin(x * 0.14 + y * 0.11) * 0.08 + Math.cos(x * 0.21 - y * 0.17) * 0.06;
        const d = (x * x) / (rx * rx) + (y * y) / (ry * ry) + wave;
        if (d <= 1) ctx.fillRect(cx + ox + x, cy + oy + y, 2, 2);
      }
    }
  };

  // Soft grass bank shadow -> mossy rim -> shallow teal -> mid cerulean -> deep core
  paintBlob(48, 26, 'rgba(22, 46, 26, 0.45)', 0, 2);
  paintBlob(45, 24, '#345e36', 0, 0);
  paintBlob(42, 21, '#2a5a6e', 0, 1);
  paintBlob(38, 18, '#3b8fb0', 0, 2);
  paintBlob(30, 13, '#256c8f', -2, 3);
  paintBlob(20, 8, '#1b4f6e', -3, 4);

  // Crisp pixel shoreline pebbles & mossy rim boulders
  const stones: ReadonlyArray<[number, number, number, number]> = [
    [-40, -6, 10, 6], [-28, -20, 12, 6], [24, -19, 12, 6], [38, -5, 10, 6],
    [-34, 15, 12, 6], [22, 18, 14, 6], [0, -23, 14, 6],
  ];
  for (const [ox, oy, sw, sh] of stones) {
    ctx.fillStyle = '#334155';
    ctx.fillRect(cx + ox - sw / 2, cy + oy - sh / 2, sw, sh);
    ctx.fillStyle = '#64748b';
    ctx.fillRect(cx + ox - sw / 2, cy + oy - sh / 2, sw - 2, sh - 2);
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(cx + ox - sw / 2 + 2, cy + oy - sh / 2, Math.max(2, sw - 6), 2);
  }

  // Subtle horizontal pixel shimmer ripples
  ctx.fillStyle = 'rgba(186, 230, 253, 0.55)';
  ctx.fillRect(cx - 18, cy - 6, 12, 2);
  ctx.fillRect(cx + 6, cy + 4, 14, 2);
  ctx.fillRect(cx - 6, cy + 9, 10, 2);

  // Floating emerald lily pads + pink lotus
  const drawPad = (px: number, py: number, r: number): void => {
    ctx.fillStyle = '#1b542b';
    ctx.fillRect(cx + px - r, cy + py - r + 2, r * 2, r * 2 - 2);
    ctx.fillStyle = '#479e4c';
    ctx.fillRect(cx + px - r + 2, cy + py - r, r * 2 - 4, r * 2 - 4);
    ctx.fillStyle = '#2a5a6e';
    ctx.fillRect(cx + px + 1, cy + py, r, 2);
  };
  drawPad(-16, -2, 6);
  drawPad(14, 4, 6);
  drawPad(2, -9, 5);
  // Lotus blossom
  ctx.fillStyle = '#f472b6';
  ctx.fillRect(cx - 19, cy - 6, 6, 4);
  ctx.fillStyle = '#fce7f3';
  ctx.fillRect(cx - 18, cy - 7, 4, 3);
  ctx.fillStyle = '#fde047';
  ctx.fillRect(cx - 17, cy - 5, 2, 2);

  // Tiny cattail reeds tucked on NW & NE banks
  const drawReed = (rx: number, ry: number): void => {
    ctx.fillStyle = '#24522a';
    ctx.fillRect(rx, ry - 12, 2, 14);
    ctx.fillStyle = '#78350f';
    ctx.fillRect(rx, ry - 11, 2, 5);
    ctx.fillStyle = '#4f9a4b';
    ctx.fillRect(rx - 2, ry - 8, 2, 8);
  };
  drawReed(cx - 38, cy - 12);
  drawReed(cx - 34, cy - 16);
  drawReed(cx + 34, cy - 12);

  const tex = scene.textures.addCanvas(GARDEN_POND_KEY, c);
  tex?.setFilter(Phaser.Textures.FilterMode.NEAREST);
}

function spawnCozyGardenPond(
  scene: Phaser.Scene,
  out: Phaser.GameObjects.GameObject[],
): void {
  ensureGardenPondTexture(scene);
  const cx = Math.round(48.8 * TILE_SIZE);
  const cy = Math.round(26.5 * TILE_SIZE);
  const pondImg = scene.add.image(cx, cy, GARDEN_POND_KEY).setDepth(DEPTH.floor + 1.2);
  out.push(pondImg);

  // Shimmering water sparkles dancing on the pond surface
  const pondGlints: ReadonlyArray<[number, number]> = [
    [-4, 6], [19, -5], [-24, 5],
  ];
  pondGlints.forEach(([ox, oy], idx) => {
    const sp = scene.add
      .image(cx + ox, cy + oy, SUN_SPARKLE_KEY)
      .setAlpha(0.15)
      .setScale(0.55)
      .setDepth(DEPTH.floor + 1.5);
    scene.tweens.add({
      targets: sp,
      alpha: 0.9,
      scaleX: 1.0,
      scaleY: 1.0,
      duration: 720,
      hold: 200,
      yoyo: true,
      delay: idx * 420,
      repeatDelay: 1000,
      repeat: -1,
      ease: 'Sine.InOut',
    });
    out.push(sp);
  });
}

/**
 * Adds Stardew Valley-style living town details to Havenfall:
 * chimney smoke on cottages & inn, cozy lily pond, swaying grass tufts,
 * fountain sparkles, fluttering butterflies, and soft drifting daytime sunbeams.
 */
export function renderHavenfallLifePass(
  scene: Phaser.Scene,
  out: Phaser.GameObjects.GameObject[],
): void {
  ensureLifeTextures(scene);
  // Cozy chimney smoke from Adventurer Inn (SW), West Cottage & East Artisan Manor
  spawnCozyChimneySmoke(scene, 7.6 * TILE_SIZE, 33.4 * TILE_SIZE - 104, out);
  spawnCozyChimneySmoke(scene, 17.0 * TILE_SIZE, 36.2 * TILE_SIZE - 88, out);
  spawnCozyChimneySmoke(scene, 40.8 * TILE_SIZE, 35.3 * TILE_SIZE - 102, out);
  spawnCozyGardenPond(scene, out);
  spawnSwayingTufts(scene, out);
  spawnWaterSparkles(scene, out);
  spawnButterflies(scene, out);
  spawnDaytimeSunbeams(scene, out);
}
