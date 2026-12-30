import Phaser from 'phaser';
import { DEPTH } from '../config/constants';

export type VfxSpriteKey =
  | 'vfx_sword_slash'
  | 'vfx_seismic_slam'
  | 'vfx_golden_quake'
  | 'vfx_parry_cross'
  | 'vfx_crit_star'
  | 'vfx_void_claw'
  | 'vfx_heal_lotus'
  | 'vfx_electric_shield'
  | 'vfx_boss_explosion'
  | 'vfx_pixel_explosion'
  | 'vfx_tornado'
  | 'vfx_wind_gust'
  | 'vfx_water_splash'
  | 'vfx_water_geyser'
  | 'vfx_sky_lightning'
  | 'vfx_frost_vortex'
  | 'vfx_lava_pillar'
  | 'vfx_mist_wisp'
  | 'vfx_pixel_fire'
  | 'vfx_constellation'
  | 'vfx_sun_pillar'
  | 'vfx_magic_fireball'
  | 'vfx_magic_molten_spear'
  | 'vfx_magic_explosion'
  | 'vfx_magic_earth_spike'
  | 'vfx_magic_rocks'
  | 'vfx_magic_portal'
  | 'vfx_magic_roots'
  | 'vfx_magic_aura_ring'
  | 'vfx_magic_laser'
  | 'vfx_magic_starfall'
  | 'vfx_magic_starfall_hit'
  | 'vfx_magic_petrify'
  | 'vfx_magic_heal'
  | 'vfx_magic_blink';

export interface VfxSheetSpec {
  readonly key: VfxSpriteKey;
  readonly path: string;
  readonly frameWidth: number;
  readonly frameHeight: number;
  readonly frames: number;
  readonly fps: number;
  readonly loop?: boolean;
}

export const VFX_SPRITE_SHEETS: readonly VfxSheetSpec[] = [
  // Combat VFX (10 sheets)
  { key: 'vfx_sword_slash', path: 'assets/vfx/vfx_sword_slash.png', frameWidth: 64, frameHeight: 48, frames: 8, fps: 32 },
  { key: 'vfx_seismic_slam', path: 'assets/vfx/vfx_seismic_slam.png', frameWidth: 96, frameHeight: 96, frames: 12, fps: 26 },
  { key: 'vfx_golden_quake', path: 'assets/vfx/vfx_golden_quake.png', frameWidth: 96, frameHeight: 96, frames: 13, fps: 26 },
  { key: 'vfx_parry_cross', path: 'assets/vfx/vfx_parry_cross.png', frameWidth: 96, frameHeight: 96, frames: 7, fps: 24 },
  { key: 'vfx_crit_star', path: 'assets/vfx/vfx_crit_star.png', frameWidth: 96, frameHeight: 96, frames: 9, fps: 28 },
  { key: 'vfx_void_claw', path: 'assets/vfx/vfx_void_claw.png', frameWidth: 96, frameHeight: 96, frames: 14, fps: 30 },
  { key: 'vfx_heal_lotus', path: 'assets/vfx/vfx_heal_lotus.png', frameWidth: 96, frameHeight: 96, frames: 14, fps: 22 },
  { key: 'vfx_electric_shield', path: 'assets/vfx/vfx_electric_shield.png', frameWidth: 96, frameHeight: 96, frames: 14, fps: 28 },
  { key: 'vfx_boss_explosion', path: 'assets/vfx/vfx_boss_explosion.png', frameWidth: 96, frameHeight: 96, frames: 14, fps: 24 },
  { key: 'vfx_pixel_explosion', path: 'assets/vfx/vfx_pixel_explosion.png', frameWidth: 64, frameHeight: 64, frames: 7, fps: 22 },
  // Environmental & Weather VFX (11 sheets)
  { key: 'vfx_tornado', path: 'assets/vfx/vfx_tornado.png', frameWidth: 64, frameHeight: 64, frames: 9, fps: 14, loop: true },
  { key: 'vfx_wind_gust', path: 'assets/vfx/vfx_wind_gust.png', frameWidth: 64, frameHeight: 64, frames: 9, fps: 18 },
  { key: 'vfx_water_splash', path: 'assets/vfx/vfx_water_splash.png', frameWidth: 64, frameHeight: 64, frames: 10, fps: 18 },
  { key: 'vfx_water_geyser', path: 'assets/vfx/vfx_water_geyser.png', frameWidth: 64, frameHeight: 64, frames: 13, fps: 18 },
  { key: 'vfx_sky_lightning', path: 'assets/vfx/vfx_sky_lightning.png', frameWidth: 96, frameHeight: 96, frames: 12, fps: 24 },
  { key: 'vfx_frost_vortex', path: 'assets/vfx/vfx_frost_vortex.png', frameWidth: 96, frameHeight: 96, frames: 14, fps: 18 },
  { key: 'vfx_lava_pillar', path: 'assets/vfx/vfx_lava_pillar.png', frameWidth: 96, frameHeight: 96, frames: 14, fps: 20 },
  { key: 'vfx_mist_wisp', path: 'assets/vfx/vfx_mist_wisp.png', frameWidth: 96, frameHeight: 96, frames: 14, fps: 14 },
  { key: 'vfx_pixel_fire', path: 'assets/vfx/vfx_pixel_fire.png', frameWidth: 64, frameHeight: 64, frames: 12, fps: 16, loop: true },
  { key: 'vfx_constellation', path: 'assets/vfx/vfx_constellation.png', frameWidth: 96, frameHeight: 96, frames: 14, fps: 16 },
  { key: 'vfx_sun_pillar', path: 'assets/vfx/vfx_sun_pillar.png', frameWidth: 96, frameHeight: 96, frames: 14, fps: 15 },
  // Pixel Magic Spell Effects (Foozle CC0 + Free Game Assets — 14 sheets)
  { key: 'vfx_magic_fireball', path: 'assets/vfx/vfx_magic_fireball.png', frameWidth: 64, frameHeight: 64, frames: 10, fps: 20 },
  { key: 'vfx_magic_molten_spear', path: 'assets/vfx/vfx_magic_molten_spear.png', frameWidth: 64, frameHeight: 64, frames: 12, fps: 24 },
  { key: 'vfx_magic_explosion', path: 'assets/vfx/vfx_magic_explosion.png', frameWidth: 64, frameHeight: 64, frames: 7, fps: 20 },
  { key: 'vfx_magic_earth_spike', path: 'assets/vfx/vfx_magic_earth_spike.png', frameWidth: 64, frameHeight: 64, frames: 9, fps: 20 },
  { key: 'vfx_magic_rocks', path: 'assets/vfx/vfx_magic_rocks.png', frameWidth: 64, frameHeight: 64, frames: 10, fps: 20 },
  { key: 'vfx_magic_portal', path: 'assets/vfx/vfx_magic_portal.png', frameWidth: 64, frameHeight: 64, frames: 10, fps: 16 },
  { key: 'vfx_magic_roots', path: 'assets/vfx/vfx_magic_roots.png', frameWidth: 72, frameHeight: 72, frames: 8, fps: 18 },
  { key: 'vfx_magic_aura_ring', path: 'assets/vfx/vfx_magic_aura_ring.png', frameWidth: 72, frameHeight: 72, frames: 8, fps: 20 },
  { key: 'vfx_magic_laser', path: 'assets/vfx/vfx_magic_laser.png', frameWidth: 72, frameHeight: 72, frames: 8, fps: 22 },
  { key: 'vfx_magic_starfall', path: 'assets/vfx/vfx_magic_starfall.png', frameWidth: 72, frameHeight: 72, frames: 4, fps: 16 },
  { key: 'vfx_magic_starfall_hit', path: 'assets/vfx/vfx_magic_starfall_hit.png', frameWidth: 72, frameHeight: 72, frames: 4, fps: 18 },
  { key: 'vfx_magic_petrify', path: 'assets/vfx/vfx_magic_petrify.png', frameWidth: 72, frameHeight: 72, frames: 8, fps: 18 },
  { key: 'vfx_magic_heal', path: 'assets/vfx/vfx_magic_heal.png', frameWidth: 72, frameHeight: 72, frames: 8, fps: 16 },
  { key: 'vfx_magic_blink', path: 'assets/vfx/vfx_magic_blink.png', frameWidth: 72, frameHeight: 72, frames: 6, fps: 22 },
];

export function preloadVfxSprites(scene: Phaser.Scene): void {
  for (const s of VFX_SPRITE_SHEETS) {
    scene.load.spritesheet(s.key, s.path, {
      frameWidth: s.frameWidth,
      frameHeight: s.frameHeight,
    });
  }
}

export function registerVfxAnimations(scene: Phaser.Scene): void {
  for (const s of VFX_SPRITE_SHEETS) {
    if (!scene.textures.exists(s.key)) continue;
    if (scene.anims.exists(s.key)) continue;
    scene.anims.create({
      key: s.key,
      frames: scene.anims.generateFrameNumbers(s.key, { start: 0, end: s.frames - 1 }),
      frameRate: s.fps,
      repeat: s.loop ? -1 : 0,
    });
  }
}

export interface PlayVfxSpriteOpts {
  key: VfxSpriteKey;
  x: number;
  y: number;
  scale?: number;
  scaleX?: number;
  scaleY?: number;
  rotation?: number;
  flipY?: boolean;
  tint?: number;
  alpha?: number;
  depth?: number;
  additive?: boolean;
  frameRate?: number;
  loop?: boolean;
}

export function playVfxSprite(
  scene: Phaser.Scene,
  activeSet: Set<Phaser.GameObjects.GameObject>,
  opts: PlayVfxSpriteOpts,
): Phaser.GameObjects.Sprite | null {
  if (!scene.textures.exists(opts.key) || !scene.anims.exists(opts.key)) return null;
  const sp = scene.add
    .sprite(opts.x, opts.y, opts.key, 0)
    .setDepth(opts.depth ?? DEPTH.vfx + 2)
    .setRotation(opts.rotation ?? 0)
    .setFlipY(Boolean(opts.flipY))
    .setAlpha(opts.alpha ?? 1);

  if (opts.scaleX !== undefined || opts.scaleY !== undefined) {
    sp.setScale(opts.scaleX ?? opts.scale ?? 1, opts.scaleY ?? opts.scale ?? 1);
  } else if (opts.scale !== undefined) {
    sp.setScale(opts.scale);
  }
  if (opts.tint !== undefined) sp.setTint(opts.tint);
  if (opts.additive) sp.setBlendMode(Phaser.BlendModes.ADD);

  activeSet.add(sp);
  if (!opts.loop) {
    sp.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => {
      activeSet.delete(sp);
      if (sp.active) sp.destroy();
    });
  }
  sp.play({
    key: opts.key,
    ...(opts.frameRate ? { frameRate: opts.frameRate } : {}),
    ...(opts.loop !== undefined ? { repeat: opts.loop ? -1 : 0 } : {}),
  });
  return sp;
}
