import Phaser from 'phaser';
import { computeYDepth, DEPTH, TILE_SIZE } from '../config/constants';
import { WORLD_CONFIG } from '../config/worldConfig';

const TOWN_WORLD_H = WORLD_CONFIG.town.rows * TILE_SIZE;
const SWAY_TUFT_KEY = '__hf_sway_tuft';
const SUN_SPARKLE_KEY = '__hf_water_sparkle';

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
    [2.6, 22.0], [6.4, 22.2], [7.8, 22.5], [10.6, 22.3],
    [19.2, 22.3], [22.2, 22.5], [24.2, 22.0], [27.2, 22.2],
    [8.2, 16.4], [9.4, 16.8], [20.6, 16.8], [21.8, 16.4],
    [8.6, 7.2], [21.4, 7.2], [2.2, 14.5], [27.8, 14.5],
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
    { x: 7.4, y: 20.6, dx: 54, dy: -22, color: 0xfef08a },
    { x: 22.8, y: 20.2, dx: -48, dy: -18, color: 0xe0f2fe },
    { x: 11.4, y: 12.2, dx: 36, dy: -28, color: 0xfbcfe8 },
    { x: 18.8, y: 12.6, dx: -38, dy: -24, color: 0xfde68a },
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
  const beamPositions: ReadonlyArray<[number, number, number]> = [
    [10.5 * TILE_SIZE, 9.5 * TILE_SIZE, 42],
    [16.2 * TILE_SIZE, 12.0 * TILE_SIZE, 52],
    [22.5 * TILE_SIZE, 14.5 * TILE_SIZE, 38],
  ];
  beamPositions.forEach(([x, y, width], idx) => {
    const beam = scene.add
      .rectangle(Math.round(x), Math.round(y), width, 165, 0xfff3c4, 0.07)
      .setAngle(28)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(DEPTH.vfx + 4);
    beam.setData('hfGlowDayAlpha', 0.08);
    beam.setData('hfGlowNightAlpha', 0);
    scene.tweens.add({
      targets: beam,
      x: x + 16,
      duration: 6200 + idx * 800,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.InOut',
    });
    out.push(beam);
  });
}

function spawnCozyGardenPond(
  scene: Phaser.Scene,
  out: Phaser.GameObjects.GameObject[],
): void {
  // Tucked cleanly into the open SE green meadow (south of teleport gate, clear of cottages & oak at 28,14)
  const cx = Math.round(25.2 * TILE_SIZE);
  const cy = Math.round(14.5 * TILE_SIZE);
  const pond = scene.add.graphics().setDepth(DEPTH.floor + 1.2);
  // Soft grassy depression shadow
  pond.fillStyle(0x1f3b22, 0.42).fillEllipse(cx, cy + 2, 92, 52);
  // Beveled cobblestone & moss rim around pond
  pond.fillStyle(0x5b6472, 1).fillEllipse(cx, cy, 86, 46);
  pond.fillStyle(0x2c5e7a, 1).fillEllipse(cx, cy + 1, 78, 38);
  pond.fillStyle(0x3a82a3, 1).fillEllipse(cx, cy + 3, 72, 32);
  pond.fillStyle(0x56a4c2, 0.65).fillEllipse(cx - 8, cy + 2, 40, 16);
  // Mossy rim stones
  const stones: ReadonlyArray<[number, number, number, number]> = [
    [-38, -6, 10, 7], [-28, -19, 12, 7], [26, -18, 11, 7], [37, -4, 9, 8],
    [-34, 14, 11, 6], [24, 17, 13, 7], [0, -22, 14, 6],
  ];
  for (const [ox, oy, w, h] of stones) {
    pond.fillStyle(0x475569, 1).fillRect(cx + ox - w / 2, cy + oy - h / 2, w, h);
    pond.fillStyle(0x94a3b8, 1).fillRect(cx + ox - w / 2 + 1, cy + oy - h / 2 + 1, w - 3, Math.max(2, h - 4));
  }
  // Floating emerald lily pads + tiny pink lotus blossom
  const pads: ReadonlyArray<[number, number, number]> = [
    [-16, -2, 8], [14, 4, 7], [2, -7, 6],
  ];
  for (const [px, py, r] of pads) {
    pond.fillStyle(0x1f5c30, 0.95).fillCircle(cx + px, cy + py, r);
    pond.fillStyle(0x4ea352, 0.95).fillCircle(cx + px - 1, cy + py - 1, r - 2);
    pond.fillStyle(0x2c5e7a, 1).fillRect(cx + px + 1, cy + py, r - 1, 2);
  }
  // Pink lotus flower on center-left lily pad
  pond.fillStyle(0xf9a8d4, 1).fillRect(cx - 19, cy - 5, 6, 4);
  pond.fillStyle(0xfce7f3, 1).fillRect(cx - 18, cy - 6, 4, 4);
  pond.fillStyle(0xfde047, 1).fillRect(cx - 17, cy - 4, 2, 2);
  out.push(pond);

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
  // Cozy chimney smoke from Inn (NW), SW cottage & SE cottage
  spawnCozyChimneySmoke(scene, 4.1 * TILE_SIZE, 5.4 * TILE_SIZE - 104, out);
  spawnCozyChimneySmoke(scene, 5.9 * TILE_SIZE, 21.3 * TILE_SIZE - 88, out);
  spawnCozyChimneySmoke(scene, 24.3 * TILE_SIZE, 21.3 * TILE_SIZE - 102, out);
  spawnCozyGardenPond(scene, out);
  spawnSwayingTufts(scene, out);
  spawnWaterSparkles(scene, out);
  spawnButterflies(scene, out);
  spawnDaytimeSunbeams(scene, out);
}
