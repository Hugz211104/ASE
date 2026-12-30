import Phaser from 'phaser';
import { BALANCE } from '../config/balance';
import { DEPTH } from '../config/constants';
import { WEAPON_ARCHETYPES, type WeaponEvoStage } from '../config/weaponsConfig';
import type { WeaponType } from '../items/ItemTypes';
import { UI_FONT } from '../ui/UiHelpers';
import {
  spawnCrimsonLanceRings,
  spawnDustPuff,
  spawnShockwave,
} from './VfxEffects';
import { playVfxSprite, type PlayVfxSpriteOpts } from './VfxSprites';
import {
  spawnBladeAuraMote,
  spawnGroundCrack,
  spawnHeavyDebris,
  spawnHeavyImpactBurst,
  spawnKatanaIaido,
  spawnParryMandala,
  spawnPhantomAfterSlash,
  spawnScreenFlash,
  spawnSpearThrust,
  spawnSupernovaDetonation,
  spawnTaperedSlash,
  spawnTwinCrossSlash,
  spawnWeaponGhost,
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

export class VfxManager {
  private hitstopRemainingMs = 0;
  private readonly activeObjects = new Set<Phaser.GameObjects.GameObject>();
  private zoomTween?: Phaser.Tweens.Tween;
  private baseZoom = 1;

  constructor(private readonly scene: Phaser.Scene) {}

  setBaseZoom(zoom: number): void {
    this.baseZoom = Math.max(1, zoom);
    if (!this.zoomTween || !this.zoomTween.isPlaying()) {
      this.scene.cameras?.main?.setZoom(this.baseZoom);
    }
  }

  triggerHitstop(durationMs: number = BALANCE.vfx.hitstopMs): void {
    this.hitstopRemainingMs = Math.max(this.hitstopRemainingMs, durationMs);
  }

  consumeHitstop(deltaMs: number): boolean {
    if (this.hitstopRemainingMs <= 0) return false;
    this.hitstopRemainingMs = Math.max(0, this.hitstopRemainingMs - deltaMs);
    return true;
  }

  shakeCamera(durationMs: number, intensity: number): void {
    this.scene.cameras.main.shake(durationMs, intensity);
  }

  playSprite(opts: PlayVfxSpriteOpts): void {
    playVfxSprite(this.scene, this.activeObjects, opts);
  }

  punchZoom(peakZoom = 1.055, durationMs = 210): void {
    const cam = this.scene.cameras.main;
    if (this.zoomTween) this.zoomTween.stop();
    cam.setZoom(this.baseZoom * peakZoom);
    this.zoomTween = this.scene.tweens.add({
      targets: cam,
      zoom: this.baseZoom,
      duration: durationMs,
      ease: 'Cubic.Out',
    });
  }

  flashScreen(color: number, alpha = 0.2, durationMs = 150): void {
    spawnScreenFlash(this.scene, (o, p) => this.trackAndTween(o, p), color, alpha, durationMs);
  }

  spawnGroundCrack(x: number, y: number, radius: number, glowColor: number): void {
    spawnGroundCrack(this.scene, (o, p) => this.trackAndTween(o, p), x, y, radius, glowColor);
  }

  spawnHeavyDebris(x: number, y: number, angleRad: number, count: number, color: number): void {
    spawnHeavyDebris(this.scene, (o, p) => this.trackAndTween(o, p), x, y, angleRad, count, color);
  }

  spawnHitImpact(
    x: number,
    y: number,
    angleRad: number,
    isCrit: boolean,
    isSkill: boolean,
    isHeavy = false,
    customColor?: number,
  ): void {
    spawnHeavyImpactBurst(
      this.scene,
      (o, p) => this.trackAndTween(o, p),
      x,
      y,
      angleRad,
      isCrit,
      isSkill,
      isHeavy,
      customColor,
    );
    if (isCrit) {
      this.playSprite({ key: 'vfx_crit_star', x, y, scale: 0.72, additive: true, depth: DEPTH.vfx + 3 });
      this.flashScreen(0xfacc15, 0.14, 120);
      this.punchZoom(1.035, 150);
    } else if (isHeavy) {
      this.playSprite({ key: 'vfx_crit_star', x, y, scale: 0.48, tint: customColor ?? 0x38bdf8, additive: true, depth: DEPTH.vfx + 2 });
      this.punchZoom(1.028, 130);
    }
  }

  spawnPhantomAfterSlash(x: number, y: number, color = 0xe879f9): void {
    spawnPhantomAfterSlash(this.scene, (o, p) => this.trackAndTween(o, p), x, y, color);
    this.playSprite({ key: 'vfx_void_claw', x, y, scale: 0.68, tint: color, additive: true, depth: DEPTH.vfx + 3 });
    this.spawnShockwave(x, y, 2.0, color, 200, 9);
  }

  spawnBladeAuraMote(x: number, y: number, color: number, isMythic: boolean): void {
    spawnBladeAuraMote(this.scene, (o, p) => this.trackAndTween(o, p), x, y, color, isMythic);
  }

  spawnWeaponGhost(
    x: number,
    y: number,
    textureKey: string,
    originX: number,
    rotation: number,
    flipY: boolean,
    scaleX: number,
    scaleY: number,
    tint: number,
  ): void {
    spawnWeaponGhost(
      this.scene,
      (o, p) => this.trackAndTween(o, p),
      x,
      y,
      textureKey,
      originX,
      rotation,
      flipY,
      scaleX,
      scaleY,
      tint,
    );
  }

  spawnWeaponSlash(opts: WeaponSlashVfxOpts): void {
    const arch = WEAPON_ARCHETYPES[opts.weaponType];
    const primary = opts.customColor ?? arch.colors.slash;
    const core = arch.colors.core;
    const track = (o: Phaser.GameObjects.GameObject, p: Record<string, number | string>) => this.trackAndTween(o, p);

    if (opts.weaponType === 'spear' || opts.weaponType === 'rapier') {
      spawnSpearThrust(this.scene, track, opts.x, opts.y, opts.angleRad, opts.range, primary, core, opts.evoStage, opts.isFinisher);
      if (opts.isFinisher) {
        const fx = opts.x + Math.cos(opts.angleRad) * (opts.range * 0.85);
        const fy = opts.y + Math.sin(opts.angleRad) * (opts.range * 0.85);
        this.playSprite({ key: opts.weaponType === 'rapier' ? 'vfx_crit_star' : 'vfx_pixel_explosion', x: fx, y: fy, scale: 0.9, tint: primary, additive: true });
        this.spawnShockwave(fx, fy, 2.5, primary, 230, 11);
      }
      return;
    }

    if (opts.weaponType === 'bow' || opts.weaponType === 'staff') {
      this.spawnShockwave(opts.x, opts.y, opts.isFinisher ? 1.8 : 1.25, primary, 170, 9);
      if (opts.weaponType === 'staff') {
        this.playSprite({ key: 'vfx_crit_star', x: opts.x, y: opts.y, scale: opts.isFinisher ? 0.8 : 0.52, tint: primary, additive: true });
      }
      return;
    }

    if (opts.weaponType === 'warhammer') {
      spawnTaperedSlash(this.scene, track, opts.x, opts.y, opts.angleRad, opts.range, opts.arcDeg, opts.flip, primary, core, opts.isFinisher ? 1.75 : 1.4, opts.evoStage, opts.isFinisher);
      const impactX = opts.x + Math.cos(opts.angleRad) * (opts.range * 0.62);
      const impactY = opts.y + Math.sin(opts.angleRad) * (opts.range * 0.62);
      if (opts.isFinisher) {
        this.playSprite({ key: 'vfx_golden_quake', x: impactX, y: impactY + 4, scale: 1.18 + opts.evoStage * 0.08, tint: primary, depth: DEPTH.vfx + 1 });
        this.spawnGroundCrack(impactX, impactY + 6, 44 + opts.evoStage * 4, primary);
        this.spawnHeavyDebris(impactX, impactY, opts.angleRad, 14, core);
        this.spawnShockwave(impactX, impactY, 3.6, primary, 300, 15);
        this.shakeCamera(230, 0.011);
        this.punchZoom(1.055, 220);
      } else {
        this.playSprite({ key: 'vfx_seismic_slam', x: impactX, y: impactY + 4, scale: 0.78, tint: primary, depth: DEPTH.vfx });
        this.spawnShockwave(impactX, impactY, 2.0, primary, 200, 10);
        this.shakeCamera(105, 0.0055);
      }
      return;
    }

    if (opts.weaponType === 'scythe') {
      spawnTaperedSlash(this.scene, track, opts.x, opts.y, opts.angleRad, opts.range * 1.06, Math.min(240, opts.arcDeg * 1.1), opts.flip, primary, core, opts.isFinisher ? 1.55 : 1.25, opts.evoStage, true);
      if (opts.isFinisher) {
        this.playSprite({ key: 'vfx_void_claw', x: opts.x + Math.cos(opts.angleRad) * (opts.range * 0.55), y: opts.y + Math.sin(opts.angleRad) * (opts.range * 0.55), scale: 1.05, tint: primary, additive: true });
        this.spawnShockwave(opts.x, opts.y, 3.0, primary, 260, 13);
      }
      return;
    }

    if (opts.weaponType === 'gauntlets') {
      const fx = opts.x + Math.cos(opts.angleRad) * (opts.range * 0.72);
      const fy = opts.y + Math.sin(opts.angleRad) * (opts.range * 0.72);
      this.spawnShockwave(fx, fy, opts.isFinisher ? 2.8 : 1.55, primary, opts.isFinisher ? 240 : 150, 10);
      this.playSprite({ key: opts.isFinisher ? 'vfx_seismic_slam' : 'vfx_crit_star', x: fx, y: fy, scale: opts.isFinisher ? 0.95 : 0.62, tint: primary, additive: true });
      if (opts.isFinisher) {
        this.spawnGroundCrack(fx, fy + 5, 32, primary);
        this.shakeCamera(150, 0.0075);
      }
      return;
    }

    // Crisp 16-bit pixel sword slash sprite layered over our additive tapered trail!
    const slashDist = opts.range * 0.42;
    this.playSprite({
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
      spawnKatanaIaido(this.scene, track, opts.x, opts.y, opts.angleRad, opts.range, opts.arcDeg, opts.flip, primary, core, opts.evoStage, opts.isFinisher);
      return;
    }

    if (opts.weaponType === 'battleaxe' && opts.isFinisher) {
      spawnWhirlwindCleave(this.scene, track, opts.x, opts.y, opts.range * 1.08, primary, core, opts.evoStage);
      this.playSprite({ key: 'vfx_seismic_slam', x: opts.x, y: opts.y + 4, scale: 1.12, tint: 0xfb923c, depth: DEPTH.vfx + 1 });
      this.shakeCamera(180, 0.0085);
      this.punchZoom(1.045, 200);
      this.flashScreen(primary, 0.16, 150);
      return;
    }

    if (opts.weaponType === 'twin_daggers') {
      spawnTaperedSlash(this.scene, track, opts.x, opts.y, opts.angleRad, opts.range, opts.arcDeg, opts.flip, primary, core, 0.78, opts.evoStage, opts.isFinisher);
      spawnTwinCrossSlash(this.scene, track, opts.x, opts.y, opts.angleRad, opts.range, primary, core, opts.evoStage, opts.isFinisher);
      if (opts.isFinisher) {
        this.playSprite({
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
      spawnTaperedSlash(this.scene, track, opts.x, opts.y, opts.angleRad, opts.range, opts.arcDeg, opts.flip, primary, core, opts.isFinisher ? 1.65 : 1.35, opts.evoStage, opts.isFinisher);
      const impactX = opts.x + Math.cos(opts.angleRad) * (opts.range * 0.74);
      const impactY = opts.y + Math.sin(opts.angleRad) * (opts.range * 0.74);
      if (opts.isFinisher) {
        this.playSprite({ key: 'vfx_golden_quake', x: impactX, y: impactY + 4, scale: 1.05 + opts.evoStage * 0.08, depth: DEPTH.vfx + 1 });
        this.spawnGroundCrack(impactX, impactY + 6, 36 + opts.evoStage * 4, primary);
        this.spawnHeavyDebris(impactX, impactY, opts.angleRad, 12 + opts.evoStage * 3, core);
        this.spawnShockwave(impactX, impactY, 3.2, primary, 290, 14);
        this.shakeCamera(210, 0.01);
        this.punchZoom(1.05, 210);
        this.flashScreen(primary, 0.18, 150);
      } else {
        this.playSprite({ key: 'vfx_seismic_slam', x: impactX, y: impactY + 4, scale: 0.72, depth: DEPTH.vfx });
        this.spawnHeavyDebris(impactX, impactY, opts.angleRad, 5, primary);
        this.shakeCamera(85, 0.0045);
      }
      return;
    }

    // Longsword & Battleaxe non-finisher
    const thick = opts.weaponType === 'battleaxe' ? 1.35 : opts.isFinisher ? 1.3 : 1.0;
    spawnTaperedSlash(this.scene, track, opts.x, opts.y, opts.angleRad, opts.range, opts.arcDeg, opts.flip, primary, core, thick, opts.evoStage, Boolean(opts.isSkill || opts.isFinisher));
    if (opts.isFinisher && opts.evoStage >= 2) {
      const fx = opts.x + Math.cos(opts.angleRad) * (opts.range * 0.7);
      const fy = opts.y + Math.sin(opts.angleRad) * (opts.range * 0.7);
      this.playSprite({
        key: opts.evoStage >= 3 ? 'vfx_golden_quake' : 'vfx_seismic_slam',
        x: fx,
        y: fy + 4,
        scale: opts.evoStage >= 3 ? 0.85 : 0.7,
        tint: opts.evoStage >= 3 ? undefined : primary,
        depth: DEPTH.vfx + 1,
      });
      this.spawnShockwave(fx, fy, 2.4, primary, 220, 11);
    }
  }

  spawnSlashArc(
    x: number,
    y: number,
    angleRad: number,
    range: number,
    arcDeg: number,
    flip: boolean,
    isSkill = false,
    customColor?: number,
    glowTier = 0,
  ): void {
    const evo: WeaponEvoStage = glowTier >= 2 ? 3 : glowTier >= 1 ? 2 : 0;
    spawnTaperedSlash(
      this.scene,
      (o, p) => this.trackAndTween(o, p),
      x,
      y,
      angleRad,
      range,
      arcDeg,
      flip,
      customColor ?? (isSkill ? 0x00b4d8 : BALANCE.colors.slashCyan),
      BALANCE.colors.slashCore,
      isSkill ? 1.25 : 1.0,
      evo,
      isSkill,
    );
  }

  spawnDustPuff(x: number, y: number, count = 4): void {
    spawnDustPuff(this.scene, (o, p) => this.trackAndTween(o, p), x, y, count);
  }

  spawnShockwave(x: number, y: number, endScale: number, color: number, durationMs = 260, baseRadius = 14): void {
    spawnShockwave(this.scene, (o, p) => this.trackAndTween(o, p), x, y, endScale, color, durationMs, baseRadius);
  }

  spawnAfterimage(x: number, y: number, textureKey: string, flipX: boolean, tint: number = BALANCE.colors.slashCyan): void {
    const ghost = this.scene.add
      .image(x, y, textureKey)
      .setDepth(DEPTH.entity - 1)
      .setFlipX(flipX)
      .setTintFill(tint)
      .setAlpha(0.62)
      .setBlendMode(Phaser.BlendModes.ADD);
    this.trackAndTween(ghost, { alpha: 0, duration: 210, ease: 'Quad.Out' });
  }

  spawnSonicLeapAura(x: number, y: number, color: number = BALANCE.colors.slashCyan): void {
    this.playSprite({ key: 'vfx_electric_shield', x, y, scale: 0.65, tint: color, additive: true, depth: DEPTH.vfx + 1 });
    const g = this.scene.add.graphics().setDepth(DEPTH.vfx + 1).setPosition(x, y).setBlendMode(Phaser.BlendModes.ADD);
    g.lineStyle(4, color, 0.95).strokeCircle(0, 0, 14);
    g.lineStyle(2, BALANCE.colors.slashCore, 0.95).strokeCircle(0, 0, 24);
    // Converging charge rays
    for (let i = 0; i < 6; i += 1) {
      const a = (Math.PI * i) / 3;
      g.lineStyle(2, color, 0.85).lineBetween(Math.cos(a) * 28, Math.sin(a) * 28, Math.cos(a) * 10, Math.sin(a) * 10);
    }
    this.trackAndTween(g, { scaleX: 0.45, scaleY: 0.45, rotation: 1.2, alpha: 0, duration: BALANCE.swordSkill.windupMs + 60, ease: 'Cubic.In' });
  }

  spawnSonicLeapTrail(x1: number, y1: number, x2: number, y2: number, color: number = BALANCE.colors.slashCyan): void {
    const g = this.scene.add.graphics().setDepth(DEPTH.vfx + 1).setBlendMode(Phaser.BlendModes.ADD);
    g.lineStyle(24, color, 0.35).lineBetween(x1, y1, x2, y2);
    g.lineStyle(12, color, 0.82).lineBetween(x1, y1, x2, y2);
    g.lineStyle(4.5, 0xffffff, 1).lineBetween(x1, y1, x2, y2);
    this.trackAndTween(g, { alpha: 0, duration: 320, ease: 'Cubic.Out' });
    this.playSprite({ key: 'vfx_seismic_slam', x: x2, y: y2 + 4, scale: 0.95, tint: color, depth: DEPTH.vfx + 1 });
    this.spawnGroundCrack(x2, y2 + 6, 30, color);
    this.spawnShockwave(x2, y2, 3.0, color, 280, 14);
    this.spawnHeavyDebris(x2, y2, Math.atan2(y2 - y1, x2 - x1), 8, color);
    this.punchZoom(1.045, 200);
  }

  spawnParryRing(x: number, y: number, durationMs: number): void {
    const g = this.scene.add.graphics().setDepth(DEPTH.vfx + 1).setPosition(x, y).setBlendMode(Phaser.BlendModes.ADD);
    g.lineStyle(3, 0xf4c542, 0.95).strokeCircle(0, 0, 18);
    g.lineStyle(1.5, 0xfff3b0, 0.92).strokeCircle(0, 0, 23);
    this.trackAndTween(g, { scaleX: 1.22, scaleY: 1.22, alpha: 0.15, duration: durationMs, ease: 'Quad.Out' });
  }

  spawnParryBurst(x: number, y: number): void {
    this.playSprite({ key: 'vfx_parry_cross', x, y, scale: 0.95, additive: true, depth: DEPTH.vfx + 3 });
    spawnParryMandala(this.scene, (o, p) => this.trackAndTween(o, p), x, y);
    this.spawnShockwave(x, y, 3.8, 0xf4c542, 320, 15);
    this.spawnShockwave(x, y, 2.5, 0xffffff, 210, 11);
    this.spawnDeflectSparks(x, y, 16);
    this.punchZoom(1.065, 250);
  }

  spawnBlockFlash(x: number, y: number, angleRad: number): void {
    this.playSprite({ key: 'vfx_electric_shield', x, y, scale: 0.56, additive: true, depth: DEPTH.vfx + 2 });
    const g = this.scene.add.graphics().setDepth(DEPTH.vfx + 1).setPosition(x, y).setRotation(angleRad).setBlendMode(Phaser.BlendModes.ADD);
    g.lineStyle(7, 0x38bdf8, 0.55).beginPath().arc(0, 0, 19, -1.1, 1.1, false).strokePath();
    g.lineStyle(3.5, 0xe0fbfc, 1).beginPath().arc(0, 0, 20, -0.92, 0.92, false).strokePath();
    this.trackAndTween(g, { scaleX: 1.32, scaleY: 1.32, alpha: 0, duration: 170, ease: 'Quad.Out' });
  }

  spawnCrimsonBeam(x1: number, y1: number, x2: number, y2: number, color = 0xe63946): void {
    const g = this.scene.add.graphics().setDepth(DEPTH.vfx + 2).setBlendMode(Phaser.BlendModes.ADD);
    g.lineStyle(34, color, 0.36).lineBetween(x1, y1, x2, y2);
    g.lineStyle(18, 0xff4d6d, 0.85).lineBetween(x1, y1, x2, y2);
    g.lineStyle(6, 0xffffff, 1).lineBetween(x1, y1, x2, y2);
    this.trackAndTween(g, { alpha: 0, duration: 460, ease: 'Cubic.Out' });
    this.playSprite({ key: 'vfx_boss_explosion', x: x2, y: y2, scale: 1.15, tint: 0xff6b81, additive: true, depth: DEPTH.vfx + 3 });
    this.playSprite({ key: 'vfx_golden_quake', x: x2, y: y2 + 6, scale: 1.05, tint: 0xff4d6d, depth: DEPTH.vfx + 1 });
    spawnCrimsonLanceRings(this.scene, (o, p) => this.trackAndTween(o, p), x1, y1, x2, y2);
    spawnSupernovaDetonation(this.scene, (o, p) => this.trackAndTween(o, p), x2, y2, color, 1.25);
    this.spawnGroundCrack(x2, y2 + 6, 44, color);
    this.spawnHeavyDebris(x2, y2, Math.atan2(y2 - y1, x2 - x1), 16, 0xffccd5);
    this.punchZoom(1.08, 300);
  }

  spawnCrossSlash(x: number, y: number, angleRad: number, size: number, colorA = 0x2ec4b6, colorB = 0x4cc9f0): void {
    const g = this.scene.add.graphics().setDepth(DEPTH.vfx + 2).setPosition(x, y).setRotation(angleRad).setBlendMode(Phaser.BlendModes.ADD);
    const r = size * 0.82;
    g.lineStyle(22, colorA, 0.45).lineBetween(-r, -r, r, r);
    g.lineStyle(22, colorB, 0.45).lineBetween(-r, r, r, -r);
    g.lineStyle(11, colorA, 0.9).lineBetween(-r, -r, r, r);
    g.lineStyle(11, colorB, 0.9).lineBetween(-r, r, r, -r);
    g.lineStyle(4.5, 0xffffff, 1).lineBetween(-r * 1.12, -r * 1.12, r * 1.12, r * 1.12).lineBetween(-r * 1.12, r * 1.12, r * 1.12, -r * 1.12);
    this.trackAndTween(g, { scaleX: 1.5, scaleY: 1.5, alpha: 0, duration: 400, ease: 'Cubic.Out' });
    this.playSprite({ key: 'vfx_void_claw', x, y, scale: 1.25, tint: colorB, additive: true, depth: DEPTH.vfx + 3 });
    this.playSprite({ key: 'vfx_boss_explosion', x, y, scale: 1.0, tint: colorA, additive: true, depth: DEPTH.vfx + 2 });
    spawnSupernovaDetonation(this.scene, (o, p) => this.trackAndTween(o, p), x, y, colorB, 1.3);
    this.spawnGroundCrack(x, y + 6, 42, colorB);
    this.spawnShockwave(x, y, 4.2, colorA, 380, 16);
    this.punchZoom(1.085, 320);
  }

  spawnSquareEdge(cx: number, cy: number, angleRad: number, size: number, edgeIndex: number, color = 0x2ec4b6): void {
    const h = size / 2;
    const localPts: ReadonlyArray<[number, number]> = [[-h, -h], [h, -h], [h, h], [-h, h]];
    const [ax, ay] = localPts[edgeIndex % 4];
    const [bx, by] = localPts[(edgeIndex + 1) % 4];
    const cos = Math.cos(angleRad);
    const sin = Math.sin(angleRad);
    const x1 = cx + ax * cos - ay * sin;
    const y1 = cy + ax * sin + ay * cos;
    const x2 = cx + bx * cos - by * sin;
    const y2 = cy + bx * sin + by * cos;

    const g = this.scene.add.graphics().setDepth(DEPTH.vfx + 1).setBlendMode(Phaser.BlendModes.ADD);
    g.lineStyle(16, color, 0.48).lineBetween(x1, y1, x2, y2);
    g.lineStyle(7, color, 0.9).lineBetween(x1, y1, x2, y2);
    g.lineStyle(3.5, 0xffffff, 1).lineBetween(x1, y1, x2, y2);
    g.fillStyle(0xffffff, 1).fillCircle(x2, y2, 5);
    this.trackAndTween(g, { alpha: 0, duration: 340, ease: 'Cubic.Out' });
    this.spawnDeflectSparks(x2, y2, 5);

    if (edgeIndex === 3) {
      this.playSprite({ key: 'vfx_crit_star', x: cx, y: cy, scale: 1.05, tint: color, additive: true, depth: DEPTH.vfx + 3 });
      spawnSupernovaDetonation(this.scene, (o, p) => this.trackAndTween(o, p), cx, cy, color, 0.92);
      this.spawnGroundCrack(cx, cy + 4, 30, color);
      this.punchZoom(1.045, 200);
    }
  }

  spawnDeflectSparks(x: number, y: number, count = 8): void {
    for (let i = 0; i < count; i += 1) {
      const angle = (Math.PI * 2 * i) / count + Phaser.Math.FloatBetween(-0.25, 0.25);
      const speed = Phaser.Math.FloatBetween(26, 60);
      const spark = this.scene.add
        .rectangle(x, y, 6, 2, i % 2 === 0 ? 0xfacc15 : 0xffffff)
        .setDepth(DEPTH.vfx + 2)
        .setRotation(angle)
        .setBlendMode(Phaser.BlendModes.ADD);
      this.trackAndTween(spark, { x: x + Math.cos(angle) * speed, y: y + Math.sin(angle) * speed, alpha: 0, scaleX: 0.15, duration: 220, ease: 'Cubic.Out' });
    }
  }

  spawnShatter(x: number, y: number, customCount?: number): void {
    const palette = BALANCE.colors.shatterShards;
    const count = customCount ?? Phaser.Math.Between(BALANCE.vfx.shatterMinShards, BALANCE.vfx.shatterMaxShards);
    const big = count >= 24;
    if (big) {
      this.playSprite({ key: 'vfx_boss_explosion', x, y, scale: 1.6, additive: true, depth: DEPTH.vfx + 3 });
      this.playSprite({ key: 'vfx_golden_quake', x, y: y + 8, scale: 1.35, depth: DEPTH.vfx + 1 });
      this.scene.time.delayedCall(120, () => {
        if (!this.scene?.sys?.isActive()) return;
        this.playSprite({ key: 'vfx_boss_explosion', x: x - 20, y: y - 10, scale: 1.1, additive: true });
        this.playSprite({ key: 'vfx_boss_explosion', x: x + 22, y: y + 8, scale: 1.1, additive: true });
      });
      spawnSupernovaDetonation(this.scene, (o, p) => this.trackAndTween(o, p), x, y, 0x38bdf8, 1.5);
      this.spawnShockwave(x, y, 5.4, 0xfacc15, 620, 16);
      this.spawnGroundCrack(x, y + 8, 52, 0x38bdf8);
      this.punchZoom(1.09, 420);
      this.shakeCamera(380, 0.014);
    } else {
      this.playSprite({ key: 'vfx_pixel_explosion', x, y, scale: 0.95, depth: DEPTH.vfx + 2 });
      this.spawnShockwave(x, y, 2.3, 0x4cc9f0, 260, 12);
      this.shakeCamera(95, 0.0045);
    }
    for (let i = 0; i < count; i += 1) {
      const size = big ? Phaser.Math.Between(5, 10) : Phaser.Math.Between(3, 7);
      const shard = this.scene.add
        .polygon(x, y, [0, -size, size * 0.85, size * 0.25, -size * 0.65, size * 0.8], palette[i % palette.length])
        .setDepth(DEPTH.vfx + 1)
        .setBlendMode(i % 2 === 0 ? Phaser.BlendModes.ADD : Phaser.BlendModes.NORMAL);
      const angle = Phaser.Math.FloatBetween(0, Math.PI * 2);
      const dist = big ? Phaser.Math.FloatBetween(44, 150) : Phaser.Math.FloatBetween(26, 74);
      shard.setRotation(Phaser.Math.FloatBetween(0, Math.PI * 2));
      this.trackAndTween(shard, {
        x: x + Math.cos(angle) * dist,
        y: y + Math.sin(angle) * dist,
        rotation: shard.rotation + Phaser.Math.FloatBetween(-7, 7),
        scaleX: 0.12,
        scaleY: 0.12,
        alpha: 0,
        duration: big ? Phaser.Math.Between(520, 920) : Phaser.Math.Between(340, 560),
        ease: 'Cubic.Out',
      });
    }
  }

  spawnDamagePopup(x: number, y: number, amount: number, color = '#ffffff', fontSize = '11px', isCrit = false): void {
    const label = this.scene.add
      .text(x + Phaser.Math.Between(-8, 8), y - 16, isCrit ? `★${Math.round(amount)}!` : `${Math.round(amount)}`, {
        fontFamily: UI_FONT,
        fontSize,
        fontStyle: 'bold',
        color,
        stroke: '#060a14',
        strokeThickness: isCrit ? 4 : 3,
        padding: { top: 2, bottom: 2 },
      })
      .setResolution(2)
      .setOrigin(0.5)
      .setScale(isCrit ? 1.55 : 1.15)
      .setDepth(DEPTH.popup);
    this.trackAndTween(label, { y: y - (isCrit ? 46 : 34), scaleX: 1, scaleY: 1, alpha: 0, duration: isCrit ? 680 : 520, ease: 'Cubic.Out' });
  }

  spawnHealParticles(x: number, y: number): void {
    this.playSprite({ key: 'vfx_heal_lotus', x, y: y + 4, scale: 0.72, depth: DEPTH.entity - 1 });
    for (let i = 0; i < 10; i += 1) {
      const px = x + Phaser.Math.Between(-14, 14);
      const py = y + Phaser.Math.Between(-6, 8);
      const dot = this.scene.add.rectangle(px, py, 3, 3, i % 2 === 0 ? 0x52b788 : 0xb7e4c7).setDepth(DEPTH.vfx + 1).setBlendMode(Phaser.BlendModes.ADD);
      this.trackAndTween(dot, { y: py - Phaser.Math.Between(20, 34), alpha: 0, duration: 540, ease: 'Quad.Out' });
    }
  }

  spawnTextPopup(x: number, y: number, text: string, color = '#f4c542'): void {
    const label = this.scene.add
      .text(x, y, text, {
        fontFamily: UI_FONT,
        fontSize: '10.5px',
        fontStyle: 'bold',
        color,
        stroke: '#060a14',
        strokeThickness: 3,
        padding: { top: 2, bottom: 2 },
      })
      .setResolution(2)
      .setOrigin(0.5)
      .setScale(1.2)
      .setDepth(DEPTH.popup);
    this.trackAndTween(label, { y: y - 24, scaleX: 1, scaleY: 1, alpha: 0, duration: 600, ease: 'Cubic.Out' });
  }

  spawnGroundTelegraph(x: number, y: number, radius: number, durationMs: number, color: number = BALANCE.colors.telegraphRed): Phaser.GameObjects.Graphics {
    const outer = this.scene.add.graphics().setDepth(DEPTH.telegraph).setPosition(x, y);
    outer.fillStyle(color, 0.14).fillCircle(0, 0, radius);
    outer.lineStyle(2, color, 0.94).strokeCircle(0, 0, radius);
    this.trackAndTween(outer, { alpha: 0.96, duration: durationMs, ease: 'Linear' });

    // Expanding translucent inner red timing ring: hits outer edge at exact skill execution!
    const inner = this.scene.add.graphics().setDepth(DEPTH.telegraph + 0.2).setPosition(x, y).setScale(0.04);
    inner.fillStyle(color, 0.34).fillCircle(0, 0, radius);
    inner.lineStyle(1.8, 0xff8fa3, 0.96).strokeCircle(0, 0, radius);
    this.trackAndTween(inner, { scaleX: 1, scaleY: 1, alpha: 0.92, duration: durationMs, ease: 'Linear' });
    return outer;
  }

  spawnSectorTelegraph(x: number, y: number, angleRad: number, radius: number, arcDeg: number, durationMs: number, color: number = BALANCE.colors.telegraphRed): void {
    const half = Phaser.Math.DegToRad(arcDeg / 2);
    const outer = this.scene.add.graphics().setDepth(DEPTH.telegraph).setPosition(x, y);
    outer.fillStyle(color, 0.14).slice(0, 0, radius, angleRad - half, angleRad + half, false).fillPath();
    outer.lineStyle(2, color, 0.94).slice(0, 0, radius, angleRad - half, angleRad + half, false).strokePath();
    this.trackAndTween(outer, { alpha: 0.96, duration: durationMs, ease: 'Linear' });

    // Expanding inner red timing wedge sweeping 0 -> 100% radius over exact durationMs!
    const inner = this.scene.add.graphics().setDepth(DEPTH.telegraph + 0.2).setPosition(x, y).setScale(0.04);
    inner.fillStyle(color, 0.35).slice(0, 0, radius, angleRad - half, angleRad + half, false).fillPath();
    inner.lineStyle(1.8, 0xff8fa3, 0.96).beginPath().arc(0, 0, radius, angleRad - half, angleRad + half, false).strokePath();
    this.trackAndTween(inner, { scaleX: 1, scaleY: 1, alpha: 0.94, duration: durationMs, ease: 'Linear' });
  }

  spawnLineTelegraph(x1: number, y1: number, x2: number, y2: number, width: number, durationMs: number, color: number = BALANCE.colors.telegraphRed): void {
    const len = Math.max(8, Math.hypot(x2 - x1, y2 - y1));
    const ang = Math.atan2(y2 - y1, x2 - x1);
    const halfW = width / 2;

    const outer = this.scene.add.graphics().setDepth(DEPTH.telegraph).setPosition(x1, y1).setRotation(ang);
    outer.fillStyle(color, 0.14).fillRect(0, -halfW, len, width);
    outer.lineStyle(2, color, 0.94).strokeRect(0, -halfW, len, width);
    this.trackAndTween(outer, { alpha: 0.96, duration: durationMs, ease: 'Linear' });

    // Expanding inner translucent red timing bar filling width 0 -> 100% until touching outer edges!
    const inner = this.scene.add.graphics().setDepth(DEPTH.telegraph + 0.2).setPosition(x1, y1).setRotation(ang).setScale(1, 0.04);
    inner.fillStyle(color, 0.36).fillRect(0, -halfW, len, width);
    inner.lineStyle(1.6, 0xff8fa3, 0.96).lineBetween(0, -halfW, len, -halfW).lineBetween(0, halfW, len, halfW);
    this.trackAndTween(inner, { scaleY: 1, alpha: 0.94, duration: durationMs, ease: 'Linear' });
  }

  private trackAndTween(obj: Phaser.GameObjects.GameObject, props: Record<string, number | string>): void {
    this.activeObjects.add(obj);
    this.scene.tweens.add({
      targets: obj,
      ...props,
      onComplete: () => {
        this.activeObjects.delete(obj);
        if (obj.active) obj.destroy();
      },
    });
  }

  destroy(): void {
    this.hitstopRemainingMs = 0;
    if (this.zoomTween) this.zoomTween.stop();
    this.scene.cameras?.main?.setZoom(this.baseZoom);
    for (const obj of this.activeObjects) {
      this.scene.tweens.killTweensOf(obj);
      if (obj.active) obj.destroy();
    }
    this.activeObjects.clear();
  }
}
