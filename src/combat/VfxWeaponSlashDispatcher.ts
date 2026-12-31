import type Phaser from 'phaser';
import { DEPTH } from '../config/constants';
import { WEAPON_ARCHETYPES, type WeaponEvoStage } from '../config/weaponsConfig';
import type { WeaponType } from '../items/ItemTypes';
import type { PlayVfxSpriteOpts } from './VfxSprites';
import type { VfxTrackFn } from './VfxTelegraphs';
import {
  spawnKatanaIaido,
  spawnSpearThrust,
  spawnTaperedSlash,
  spawnTwinCrossSlash,
  spawnWhirlwindCleave,
} from './VfxWeaponEffects';

export interface WeaponSlashVfxOpts {
  weaponType: WeaponType;
  evoStage: WeaponEvoStage;
  x: number;
  y: number;
  angleRad: number;
  range: number;
  arcDeg: number;
  flip: boolean;
  isFinisher: boolean;
  isSkill?: boolean;
  customColor?: number;
}

export interface WeaponSlashVfxHost {
  playSprite(opts: PlayVfxSpriteOpts): void;
  spawnShockwave(x: number, y: number, endScale: number, color: number, durationMs?: number, baseRadius?: number): void;
  spawnGroundCrack(x: number, y: number, radius: number, glowColor: number): void;
  spawnHeavyDebris(x: number, y: number, angleRad: number, count: number, color: number): void;
  shakeCamera(durationMs: number, intensity: number): void;
  punchZoom(peakZoom?: number, durationMs?: number): void;
  flashScreen(color: number, alpha?: number, durationMs?: number): void;
}

export function dispatchWeaponSlashVfx(
  scene: Phaser.Scene,
  track: VfxTrackFn,
  host: WeaponSlashVfxHost,
  opts: WeaponSlashVfxOpts,
): void {
  const arch = WEAPON_ARCHETYPES[opts.weaponType];
  const primary = opts.customColor ?? arch.colors.slash;
  const core = arch.colors.core;

  if (opts.weaponType === 'spear' || opts.weaponType === 'rapier') {
    spawnSpearThrust(scene, track, opts.x, opts.y, opts.angleRad, opts.range, primary, core, opts.evoStage, opts.isFinisher);
    if (opts.isFinisher) {
      const fx = opts.x + Math.cos(opts.angleRad) * (opts.range * 0.85);
      const fy = opts.y + Math.sin(opts.angleRad) * (opts.range * 0.85);
      host.playSprite({ key: opts.weaponType === 'rapier' ? 'vfx_crit_star' : 'vfx_pixel_explosion', x: fx, y: fy, scale: 0.9, tint: primary, additive: true });
      host.spawnShockwave(fx, fy, 2.5, primary, 230, 11);
    }
    return;
  }

  if (opts.weaponType === 'bow' || opts.weaponType === 'staff') {
    host.spawnShockwave(opts.x, opts.y, opts.isFinisher ? 1.8 : 1.25, primary, 170, 9);
    if (opts.weaponType === 'staff') {
      host.playSprite({ key: 'vfx_crit_star', x: opts.x, y: opts.y, scale: opts.isFinisher ? 0.8 : 0.52, tint: primary, additive: true });
    }
    return;
  }

  if (opts.weaponType === 'warhammer') {
    spawnTaperedSlash(scene, track, opts.x, opts.y, opts.angleRad, opts.range, opts.arcDeg, opts.flip, primary, core, opts.isFinisher ? 1.75 : 1.4, opts.evoStage, opts.isFinisher);
    const impactX = opts.x + Math.cos(opts.angleRad) * (opts.range * 0.62);
    const impactY = opts.y + Math.sin(opts.angleRad) * (opts.range * 0.62);
    if (opts.isFinisher) {
      host.playSprite({ key: 'vfx_golden_quake', x: impactX, y: impactY + 4, scale: 1.18 + opts.evoStage * 0.08, tint: primary, depth: DEPTH.vfx + 1 });
      host.spawnGroundCrack(impactX, impactY + 6, 44 + opts.evoStage * 4, primary);
      host.spawnHeavyDebris(impactX, impactY, opts.angleRad, 14, core);
      host.spawnShockwave(impactX, impactY, 3.6, primary, 300, 15);
      host.shakeCamera(230, 0.011);
      host.punchZoom(1.055, 220);
    } else {
      host.playSprite({ key: 'vfx_seismic_slam', x: impactX, y: impactY + 4, scale: 0.78, tint: primary, depth: DEPTH.vfx });
      host.spawnShockwave(impactX, impactY, 2.0, primary, 200, 10);
      host.shakeCamera(105, 0.0055);
    }
    return;
  }

  if (opts.weaponType === 'scythe') {
    spawnTaperedSlash(scene, track, opts.x, opts.y, opts.angleRad, opts.range * 1.06, Math.min(240, opts.arcDeg * 1.1), opts.flip, primary, core, opts.isFinisher ? 1.55 : 1.25, opts.evoStage, true);
    if (opts.isFinisher) {
      host.playSprite({ key: 'vfx_void_claw', x: opts.x + Math.cos(opts.angleRad) * (opts.range * 0.55), y: opts.y + Math.sin(opts.angleRad) * (opts.range * 0.55), scale: 1.05, tint: primary, additive: true });
      host.spawnShockwave(opts.x, opts.y, 3.0, primary, 260, 13);
    }
    return;
  }

  if (opts.weaponType === 'gauntlets') {
    const fx = opts.x + Math.cos(opts.angleRad) * (opts.range * 0.72);
    const fy = opts.y + Math.sin(opts.angleRad) * (opts.range * 0.72);
    host.spawnShockwave(fx, fy, opts.isFinisher ? 2.8 : 1.55, primary, opts.isFinisher ? 240 : 150, 10);
    host.playSprite({ key: opts.isFinisher ? 'vfx_seismic_slam' : 'vfx_crit_star', x: fx, y: fy, scale: opts.isFinisher ? 0.95 : 0.62, tint: primary, additive: true });
    if (opts.isFinisher) {
      host.spawnGroundCrack(fx, fy + 5, 32, primary);
      host.shakeCamera(150, 0.0075);
    }
    return;
  }

  const slashDist = opts.range * 0.42;
  host.playSprite({
    key: 'vfx_sword_slash',
    x: opts.x + Math.cos(opts.angleRad) * slashDist,
    y: opts.y + Math.sin(opts.angleRad) * slashDist,
    rotation: opts.angleRad,
    flipY: opts.flip,
    scale: (opts.range / 44) * (opts.isFinisher ? 1.25 : 1.05),
    tint: primary,
    additive: true,
    alpha: 0.92,
    depth: DEPTH.vfx + 2,
  });

  if (opts.weaponType === 'katana') {
    spawnKatanaIaido(scene, track, opts.x, opts.y, opts.angleRad, opts.range, opts.arcDeg, opts.flip, primary, core, opts.evoStage, opts.isFinisher);
    return;
  }

  if (opts.weaponType === 'battleaxe' && opts.isFinisher) {
    spawnWhirlwindCleave(scene, track, opts.x, opts.y, opts.range * 1.08, primary, core, opts.evoStage);
    host.playSprite({ key: 'vfx_seismic_slam', x: opts.x, y: opts.y + 4, scale: 1.12, tint: 0xfb923c, depth: DEPTH.vfx + 1 });
    host.shakeCamera(180, 0.0085);
    host.punchZoom(1.045, 200);
    host.flashScreen(primary, 0.16, 150);
    return;
  }

  if (opts.weaponType === 'twin_daggers') {
    spawnTaperedSlash(scene, track, opts.x, opts.y, opts.angleRad, opts.range, opts.arcDeg, opts.flip, primary, core, 0.78, opts.evoStage, opts.isFinisher);
    spawnTwinCrossSlash(scene, track, opts.x, opts.y, opts.angleRad, opts.range, primary, core, opts.evoStage, opts.isFinisher);
    if (opts.isFinisher) {
      host.playSprite({
        key: 'vfx_void_claw',
        x: opts.x + Math.cos(opts.angleRad) * (opts.range * 0.65),
        y: opts.y + Math.sin(opts.angleRad) * (opts.range * 0.65),
        scale: 0.72,
        tint: primary,
        additive: true,
      });
    }
    return;
  }

  if (opts.weaponType === 'greatsword') {
    spawnTaperedSlash(scene, track, opts.x, opts.y, opts.angleRad, opts.range, opts.arcDeg, opts.flip, primary, core, opts.isFinisher ? 1.65 : 1.35, opts.evoStage, opts.isFinisher);
    const impactX = opts.x + Math.cos(opts.angleRad) * (opts.range * 0.74);
    const impactY = opts.y + Math.sin(opts.angleRad) * (opts.range * 0.74);
    if (opts.isFinisher) {
      host.playSprite({ key: 'vfx_golden_quake', x: impactX, y: impactY + 4, scale: 1.05 + opts.evoStage * 0.08, depth: DEPTH.vfx + 1 });
      host.spawnGroundCrack(impactX, impactY + 6, 36 + opts.evoStage * 4, primary);
      host.spawnHeavyDebris(impactX, impactY, opts.angleRad, 12 + opts.evoStage * 3, core);
      host.spawnShockwave(impactX, impactY, 3.2, primary, 290, 14);
      host.shakeCamera(210, 0.01);
      host.punchZoom(1.05, 210);
      host.flashScreen(primary, 0.18, 150);
    } else {
      host.playSprite({ key: 'vfx_seismic_slam', x: impactX, y: impactY + 4, scale: 0.72, depth: DEPTH.vfx });
      host.spawnHeavyDebris(impactX, impactY, opts.angleRad, 5, primary);
      host.shakeCamera(85, 0.0045);
    }
    return;
  }

  const thick = opts.weaponType === 'battleaxe' ? 1.35 : opts.isFinisher ? 1.3 : 1.0;
  spawnTaperedSlash(scene, track, opts.x, opts.y, opts.angleRad, opts.range, opts.arcDeg, opts.flip, primary, core, thick, opts.evoStage, Boolean(opts.isSkill || opts.isFinisher));
  if (opts.isFinisher && opts.evoStage >= 2) {
    const fx = opts.x + Math.cos(opts.angleRad) * (opts.range * 0.7);
    const fy = opts.y + Math.sin(opts.angleRad) * (opts.range * 0.7);
    host.playSprite({
      key: opts.evoStage >= 3 ? 'vfx_golden_quake' : 'vfx_seismic_slam',
      x: fx,
      y: fy + 4,
      scale: opts.evoStage >= 3 ? 0.85 : 0.7,
      tint: opts.evoStage >= 3 ? undefined : primary,
      depth: DEPTH.vfx + 1,
    });
    host.spawnShockwave(fx, fy, 2.4, primary, 220, 11);
  }
}
