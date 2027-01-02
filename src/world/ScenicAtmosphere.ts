import Phaser from 'phaser';
import { SCENIC_ANIMS, SCENIC_ART, SCENIC_EXT } from '../assets/ScenicTilesetManifest';
import { DEPTH } from '../config/constants';
import { PerformanceManager } from '../performance/PerformanceManager';
import { LAMP_GLOW_KEY, ensureLampGlowTexture } from './HavenfallRenderer';
import { SCENIC_GRID_COLS, SCENIC_GRID_ROWS, scenicHash } from './ScenicTilemapLayout';
import { ensureSoftSunbeamTexture, SOFT_SUNBEAM_KEY } from './SoftLightTextures';

export const SCENIC_WORLD_W = SCENIC_GRID_COLS * 32;
export const SCENIC_WORLD_H = SCENIC_GRID_ROWS * 32;

/**
 * Adds a radial glow halo wired to BOTH ScenicRegionsPreviewScene (`scDayAlpha`/`scNightAlpha`)
 * AND live playable GameScene (`hfGlowDayAlpha`/`hfGlowNightAlpha` read by updateHavenfallLighting).
 */
export function addUnifiedGlow(
  scene: Phaser.Scene,
  x: number,
  y: number,
  size: number,
  tint: number,
  dayAlpha: number,
  nightAlpha: number,
  objects: Phaser.GameObjects.GameObject[],
  glows: Phaser.GameObjects.GameObject[],
): Phaser.GameObjects.Image {
  ensureLampGlowTexture(scene);
  const g = scene.add
    .image(Math.round(x), Math.round(y), LAMP_GLOW_KEY)
    .setDisplaySize(size, size)
    .setTint(tint)
    .setAlpha(dayAlpha)
    .setBlendMode(Phaser.BlendModes.ADD)
    .setDepth(DEPTH.vfx + 6);
  g.setData('scDayAlpha', dayAlpha);
  g.setData('scNightAlpha', nightAlpha);
  g.setData('hfGlowDayAlpha', dayAlpha);
  g.setData('hfGlowNightAlpha', nightAlpha);
  objects.push(g);
  glows.push(g);
  return g;
}

/** Places soft additive sunbeams that gently breathe during day and fade out at night. */
export function addMoodSunbeams(
  scene: Phaser.Scene,
  spots: ReadonlyArray<readonly [number, number]>,
  tint: number,
  objects: Phaser.GameObjects.GameObject[],
  glows: Phaser.GameObjects.GameObject[],
  dayAlpha = 0.16,
): void {
  if (!PerformanceManager.getProfile().enableSunRays) return;
  ensureSoftSunbeamTexture(scene);
  spots.forEach(([x, y], i) => {
    const ray = scene.add
      .image(x, y, SOFT_SUNBEAM_KEY)
      .setDisplaySize(190, 440)
      .setTint(tint)
      .setAngle(22)
      .setAlpha(dayAlpha)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(DEPTH.vfx + 2);
    ray.setData('scDayAlpha', dayAlpha);
    ray.setData('scNightAlpha', 0);
    ray.setData('hfGlowDayAlpha', dayAlpha);
    ray.setData('hfGlowNightAlpha', 0);
    scene.tweens.add({
      targets: ray,
      alpha: { from: dayAlpha * 0.55, to: dayAlpha * 1.15 },
      duration: 3400 + i * 450,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.InOut',
    });
    objects.push(ray);
    glows.push(ray);
  });
}

/** Spawns a crisp animated 8-frame Heosphorus waterfall with mist lip & animated plunge foam. */
export function spawnAnimatedWaterfall(
  scene: Phaser.Scene,
  x: number,
  topY: number,
  height: number,
  width: number,
  glow: boolean,
  objects: Phaser.GameObjects.GameObject[],
  opts?: { tint?: number; addCloudMist?: boolean; depth?: number },
): void {
  const texKey = glow ? SCENIC_EXT.wfGlow : SCENIC_EXT.wfBlue;
  const animKey = glow ? SCENIC_ANIMS.wfGlow : SCENIC_ANIMS.wfBlue;
  const depth = opts?.depth ?? DEPTH.floor + 1.85;
  const segH = Math.max(44, Math.min(64, width));
  if (scene.textures.exists(texKey) && scene.anims.exists(animKey)) {
    const count = Math.max(1, Math.ceil(height / segH));
    for (let i = 0; i < count; i += 1) {
      const sy = topY + i * segH;
      const pieceH = Math.min(segH + 4, topY + height - sy + 4);
      const sp = scene.add
        .sprite(Math.round(x), Math.round(sy), texKey)
        .setOrigin(0.5, 0)
        .setDisplaySize(width, pieceH)
        .setAlpha(0.92)
        .setDepth(depth);
      if (opts?.tint) sp.setTint(opts.tint);
      sp.play({ key: animKey, startFrame: i % 8 });
      objects.push(sp);
    }
  }
  // Soft foaming lip at top of cascade
  if (scene.textures.exists(SCENIC_ART.cloud)) {
    const lip = scene.add
      .image(Math.round(x), Math.round(topY + 4), SCENIC_ART.cloud)
      .setDisplaySize(width * 1.18, 18)
      .setAlpha(0.74)
      .setDepth(depth + 0.35);
    if (glow) lip.setTint(0xa7f7ed);
    objects.push(lip);

    if (opts?.addCloudMist) {
      const animatePuffs = PerformanceManager.getTier() !== 'low';
      for (const [ox, sc, al] of [[-18, 0.95, 0.92], [18, 0.95, 0.92], [0, 1.38, 0.98]] as const) {
        const puff = scene.add
          .image(Math.round(x + ox), Math.round(topY + height + 6), SCENIC_ART.cloud)
          .setScale(sc)
          .setAlpha(al)
          .setDepth(DEPTH.vfx + 1.9);
        if (animatePuffs) {
          scene.tweens.add({
            targets: puff,
            scaleX: sc * 1.07,
            duration: 2400 + Math.abs(ox) * 30,
            yoyo: true,
            repeat: -1,
            ease: 'Sine.InOut',
          });
        }
        objects.push(puff);
      }
    }
  }
  // Animated plunge splash at bottom
  if (scene.textures.exists('vfx_water_splash') && scene.anims.exists('vfx_water_splash')) {
    const splash = scene.add
      .sprite(Math.round(x), Math.round(topY + height - 2), 'vfx_water_splash')
      .setDisplaySize(width * 1.55, 34)
      .setAlpha(0.82)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(DEPTH.vfx + 1.2);
    if (glow) splash.setTint(0x99f6e4);
    splash.play({ key: 'vfx_water_splash', repeat: -1 });
    objects.push(splash);
  }
  // Ripples radiating at basin base
  if (scene.textures.exists(SCENIC_EXT.waterRipple) && scene.anims.exists(SCENIC_ANIMS.waterRipple)) {
    const rip = scene.add
      .sprite(Math.round(x), Math.round(topY + height + 6), SCENIC_EXT.waterRipple)
      .setDisplaySize(width * 1.2, 22)
      .setAlpha(0.75)
      .setDepth(DEPTH.floor + 1.4);
    rip.play(SCENIC_ANIMS.waterRipple);
    objects.push(rip);
  }
}

/** Spawns lightweight drifting pixel-art particle sprites (petals, snow, leaves, spores). */
export function spawnDriftingSprites(
  scene: Phaser.Scene,
  texKey: string,
  count: number,
  seed: number,
  opts: { scale?: number; tint?: number; alpha?: number; vx: number; vy: number; duration: number; additive?: boolean },
  objects: Phaser.GameObjects.GameObject[],
): void {
  if (!scene.textures.exists(texKey)) return;
  const scaledCount = Math.max(1, Math.round(count * PerformanceManager.getProfile().scenicDecoMult));
  for (let i = 0; i < scaledCount; i += 1) {
    const sx = Math.floor(scenicHash(i, 3, seed) * SCENIC_WORLD_W);
    const sy = Math.floor(scenicHash(i, 11, seed) * SCENIC_WORLD_H);
    const sp = scene.add
      .image(sx, sy, texKey)
      .setScale(opts.scale ?? 1.4)
      .setAlpha(opts.alpha ?? 0.8)
      .setDepth(DEPTH.vfx + 2.4);
    if (opts.tint) sp.setTint(opts.tint);
    if (opts.additive) sp.setBlendMode(Phaser.BlendModes.ADD);
    const dur = opts.duration + Math.floor(scenicHash(i, 7, seed) * 2800);
    scene.tweens.add({
      targets: sp,
      x: sx + opts.vx,
      y: sy + opts.vy,
      duration: dur,
      repeat: -1,
      delay: Math.floor(scenicHash(i, 19, seed) * 2000),
      ease: 'Linear',
    });
    objects.push(sp);
  }
}

/** Spawns animated glowing floating firefly motes that brighten automatically at dusk/night. */
export function spawnGlowingFireflies(
  scene: Phaser.Scene,
  count: number,
  seed: number,
  palette: readonly number[],
  objects: Phaser.GameObjects.GameObject[],
  glows: Phaser.GameObjects.GameObject[],
): void {
  ensureLampGlowTexture(scene);
  const scaledCount = Math.max(2, Math.round(count * PerformanceManager.getProfile().scenicDecoMult));
  for (let i = 0; i < scaledCount; i += 1) {
    const x = 90 + Math.floor(scenicHash(i, 5, seed) * (SCENIC_WORLD_W - 180));
    const y = 90 + Math.floor(scenicHash(i, 13, seed) * (SCENIC_WORLD_H - 180));
    const tint = palette[i % palette.length];
    const sz = 16 + (i % 3) * 8;
    const g = addUnifiedGlow(scene, x, y, sz, tint, 0.34, 0.88, objects, glows);
    scene.tweens.add({
      targets: g,
      x: x + (i % 2 === 0 ? 32 : -32),
      y: y - 18 + (i % 3) * 14,
      duration: 2800 + (i % 5) * 650,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.InOut',
    });
  }
}

/** Spawns fluttering animated cloth banners (blue/yellow/red). */
export function spawnAnimatedBanners(
  scene: Phaser.Scene,
  color: 'blue' | 'yellow' | 'red',
  spots: ReadonlyArray<readonly [number, number]>,
  scale: number,
  objects: Phaser.GameObjects.GameObject[],
): void {
  const texKey = color === 'blue' ? SCENIC_EXT.flagBlue : color === 'yellow' ? SCENIC_EXT.flagYellow : SCENIC_EXT.flagRed;
  const animKey = color === 'blue' ? SCENIC_ANIMS.flagBlue : color === 'yellow' ? SCENIC_ANIMS.flagYellow : SCENIC_ANIMS.flagRed;
  if (!scene.textures.exists(texKey) || !scene.anims.exists(animKey)) return;
  for (const [bx, by] of spots) {
    const flag = scene.add
      .sprite(Math.round(bx), Math.round(by), texKey)
      .setOrigin(0.5, 1)
      .setScale(scale)
      .setDepth(DEPTH.floor + 2.5 + by / SCENIC_WORLD_H);
    flag.play({ key: animKey, startFrame: Math.floor(bx + by) % 4 });
    objects.push(flag);
  }
}

/** Spawns subtle swaying pixel wildflowers cleanly across open grass spots. */
export function spawnSwayingWildflowers(
  scene: Phaser.Scene,
  spots: ReadonlyArray<readonly [number, number]>,
  tint: number,
  scale: number,
  objects: Phaser.GameObjects.GameObject[],
): void {
  if (!scene.textures.exists(SCENIC_EXT.plantSway) || !scene.anims.exists(SCENIC_ANIMS.plantSway)) return;
  const softScale = Math.min(scale, 1.18);
  spots.forEach(([px, py], i) => {
    const fl = scene.add
      .sprite(Math.round(px), Math.round(py), SCENIC_EXT.plantSway)
      .setOrigin(0.5, 1)
      .setScale(softScale)
      .setAlpha(0.82)
      .setTint(tint)
      .setDepth(DEPTH.floor + 1.4 + py / SCENIC_WORLD_H);
    fl.play({ key: SCENIC_ANIMS.plantSway, startFrame: i % 4 });
    objects.push(fl);
  });
}

/** Places Aetherfall layered pixel-art sky (day, mood-reactive sunset/night, and drifting cloud layers). */
export function spawnAetherSkyLayers(
  scene: Phaser.Scene,
  objects: Phaser.GameObjects.GameObject[],
  glows: Phaser.GameObjects.GameObject[],
): void {
  if (scene.textures.exists(SCENIC_EXT.skyDay)) {
    objects.push(
      scene.add
        .image(0, 0, SCENIC_EXT.skyDay)
        .setOrigin(0, 0)
        .setDisplaySize(SCENIC_WORLD_W, SCENIC_WORLD_H)
        .setDepth(DEPTH.floor - 3),
    );
  }
  if (scene.textures.exists(SCENIC_EXT.skySunset)) {
    const sunSky = scene.add
      .image(0, 0, SCENIC_EXT.skySunset)
      .setOrigin(0, 0)
      .setDisplaySize(SCENIC_WORLD_W, SCENIC_WORLD_H)
      .setAlpha(0)
      .setDepth(DEPTH.floor - 2.6);
    sunSky.setData('scSunsetAlpha', 0.92);
    sunSky.setData('scDayAlpha', 0);
    sunSky.setData('scNightAlpha', 0);
    objects.push(sunSky);
    glows.push(sunSky);
  }
  if (scene.textures.exists(SCENIC_EXT.skyNight)) {
    const nightSky = scene.add
      .image(0, 0, SCENIC_EXT.skyNight)
      .setOrigin(0, 0)
      .setDisplaySize(SCENIC_WORLD_W, SCENIC_WORLD_H)
      .setAlpha(0)
      .setDepth(DEPTH.floor - 2.4);
    nightSky.setData('scDayAlpha', 0);
    nightSky.setData('scNightAlpha', 0.96);
    nightSky.setData('hfGlowDayAlpha', 0);
    nightSky.setData('hfGlowNightAlpha', 0.92);
    objects.push(nightSky);
    glows.push(nightSky);
  }
  // Drifting translucent parallax cloud layers cleanly masked within [0..SCENIC_WORLD_W, 0..SCENIC_WORLD_H]
  for (const [key, alpha, speed, depth] of [
    [SCENIC_EXT.skyCloudsMid, 0.38, 26000, DEPTH.floor - 2.1],
    [SCENIC_EXT.skyCloudsNear, 0.28, 19000, DEPTH.floor - 1.7],
  ] as const) {
    if (!scene.textures.exists(key)) continue;
    const ly = scene.add
      .tileSprite(0, 0, SCENIC_WORLD_W, SCENIC_WORLD_H, key)
      .setOrigin(0, 0)
      .setTileScale(SCENIC_WORLD_W / 576, SCENIC_WORLD_H / 324)
      .setAlpha(alpha)
      .setDepth(depth);
    scene.tweens.add({
      targets: ly,
      tilePositionX: 576,
      duration: speed,
      repeat: -1,
      ease: 'Linear',
    });
    objects.push(ly);
  }
}
