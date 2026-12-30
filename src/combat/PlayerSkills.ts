import Phaser from 'phaser';
import { AudioManager } from '../audio/AudioManager';
import { BALANCE } from '../config/balance';
import { TEXTURE_KEYS } from '../config/constants';
import { WEAPON_ARCHETYPES } from '../config/weaponsConfig';
import { t } from '../core/I18n';
import type { CombatSystem } from './CombatSystem';
import type { PlayerActionHost } from './PlayerActions';
import type { VfxManager } from './VfxManager';

export class PlayerSkillController {
  private readonly hitIds = new Set<number>();
  private stateTimerMs = 0;
  private lockedAngle = 0;
  private phase: 'WINDUP' | 'ACTIVE' | 'FINISHER' | 'RECOVER' = 'WINDUP';
  private startX = 0;
  private startY = 0;
  private stepIdx = 0;
  private sqCenterX = 0;
  private sqCenterY = 0;
  private ultIsStarburst = false;

  constructor(
    private readonly combat: CombatSystem,
    private readonly vfx: VfxManager,
  ) {}

  private placeBlade(
    s: Phaser.GameObjects.Sprite,
    hx: number,
    hy: number,
    ang: number,
    reach: number,
    baseScale: number,
    sx = 1,
  ): void {
    s.setPosition(hx + Math.cos(ang) * reach, hy + Math.sin(ang) * reach)
      .setRotation(ang)
      .setFlipY(Math.cos(ang) < 0)
      .setScale(baseScale * sx, baseScale * (sx > 1.1 ? 1.1 : 1));
  }

  // Q — Gale Dash / Sonic Leap (pierces & breaks Shield Enemy guard)
  enterSonicLeap(host: PlayerActionHost): void {
    const cfg = BALANCE.swordSkill;
    const arch = WEAPON_ARCHETYPES[host.getMainWeaponType()];
    this.phase = 'WINDUP';
    this.stateTimerMs = cfg.windupMs;
    this.lockedAngle = host.getAimAngle();
    host.visual.setFlipX(Math.cos(this.lockedAngle) < 0);
    host.animator.setActionPose(Math.cos(this.lockedAngle) < 0 ? -12 : 12, 1.08);
    host.body.setVelocity(0, 0);
    this.hitIds.clear();
    host.visual.setTint(arch.colors.slash);
    host.sword.setTint(arch.colors.core);
    this.placeBlade(host.sword, host.visual.flipX ? -4 : 4, 2, this.lockedAngle, 7, host.getMainBaseScale(), 1.25);
    this.vfx.spawnSonicLeapAura(host.body.center.x, host.body.center.y, arch.colors.slash);
    AudioManager.playSonicLeapWindup();
  }

  updateSonicLeap(host: PlayerActionHost, dt: number): void {
    const cfg = BALANCE.swordSkill;
    const arch = WEAPON_ARCHETYPES[host.getMainWeaponType()];
    this.stateTimerMs -= dt;
    if (this.phase === 'WINDUP') {
      if (this.stateTimerMs <= 0) {
        this.phase = 'ACTIVE';
        this.stateTimerMs = cfg.dashMs;
        this.startX = host.body.center.x;
        this.startY = host.body.center.y;
        host.body.setVelocity(Math.cos(this.lockedAngle) * cfg.dashSpeed, Math.sin(this.lockedAngle) * cfg.dashSpeed);
        this.vfx.shakeCamera(BALANCE.vfx.skillShakeMs + 50, BALANCE.vfx.skillShakeIntensity * 1.35);
        this.vfx.spawnDustPuff(this.startX, this.startY + 4, 7);
        this.vfx.spawnWeaponSlash({
          weaponType: host.getMainWeaponType(),
          evoStage: host.getMainEvoStage(),
          x: this.startX,
          y: this.startY - 4,
          angleRad: this.lockedAngle,
          range: 56 * arch.rangeMult,
          arcDeg: 140,
          flip: false,
          isFinisher: false,
          isSkill: true,
        });
        AudioManager.playSonicLeapDash();
      }
      return;
    }
    if (this.phase === 'ACTIVE') {
      this.placeBlade(host.sword, host.visual.flipX ? -4 : 4, 2, this.lockedAngle, 8, host.getMainBaseScale(), 1.28);
      this.vfx.spawnAfterimage(host.x, host.y, TEXTURE_KEYS.player, host.visual.flipX, arch.colors.slash);
      this.vfx.spawnWeaponGhost(
        host.x + host.sword.x,
        host.y + host.sword.y,
        host.sword.texture.key,
        host.getMainOriginX(),
        host.sword.rotation,
        host.sword.flipY,
        host.sword.scaleX,
        host.sword.scaleY,
        arch.colors.core,
      );
      this.combat.performCircleHit(
        host.body.center.x, host.body.center.y, cfg.hitboxRadius + 4,
        host.getAttackDamage() * cfg.damageMult, cfg.knockback, true, this.hitIds, host.getEnemies(), true, true,
        { isHeavy: true, impactColor: arch.colors.slash, impactCss: arch.colors.css, hitstopMs: 62 },
      );
      if (this.stateTimerMs <= 0) {
        this.vfx.spawnSonicLeapTrail(this.startX, this.startY, host.body.center.x, host.body.center.y, arch.colors.slash);
        AudioManager.playHeavySlam();
        host.body.setVelocity(0, 0);
        this.phase = 'RECOVER';
        this.stateTimerMs = cfg.recoverMs;
      }
      return;
    }
    if (this.stateTimerMs <= 0) {
      const s = host.getMainBaseScale();
      host.sword.setScale(s, s).clearTint();
      host.finishAction();
    }
  }

  // E — Quad Nova / Horizontal Square
  enterHorizontalSquare(host: PlayerActionHost): void {
    const cfg = BALANCE.swordSkill2;
    const arch = WEAPON_ARCHETYPES[host.getMainWeaponType()];
    this.phase = 'WINDUP';
    this.stateTimerMs = cfg.windupMs;
    this.stepIdx = 0;
    this.lockedAngle = host.getAimAngle();
    this.sqCenterX = host.body.center.x + Math.cos(this.lockedAngle) * cfg.reach;
    this.sqCenterY = host.body.center.y + Math.sin(this.lockedAngle) * cfg.reach;
    host.visual.setFlipX(Math.cos(this.lockedAngle) < 0);
    host.body.setVelocity(0, 0);
    host.visual.setTint(arch.colors.slash);
    this.vfx.spawnSonicLeapAura(host.body.center.x, host.body.center.y, arch.colors.slash);
    AudioManager.playSonicLeapWindup();
  }

  updateHorizontalSquare(host: PlayerActionHost, dt: number): void {
    const cfg = BALANCE.swordSkill2;
    const arch = WEAPON_ARCHETYPES[host.getMainWeaponType()];
    this.stateTimerMs -= dt;
    if (this.phase === 'WINDUP') {
      if (this.stateTimerMs <= 0) { this.phase = 'ACTIVE'; this.stateTimerMs = 0; }
      return;
    }
    if (this.phase === 'ACTIVE') {
      if (this.stateTimerMs <= 0) {
        this.hitIds.clear();
        const isLast = this.stepIdx === 3;
        this.vfx.spawnSquareEdge(this.sqCenterX, this.sqCenterY, this.lockedAngle, cfg.squareSize, this.stepIdx, arch.colors.slash);
        this.vfx.shakeCamera(isLast ? 170 : 75, isLast ? 0.0085 : 0.0045);
        AudioManager.playWeaponSlash(host.getMainWeaponType(), this.stepIdx, isLast);
        if (isLast) AudioManager.playHeavySlam();
        this.combat.performCircleHit(
          this.sqCenterX, this.sqCenterY, cfg.hitRadius + (isLast ? 8 : 0),
          host.getAttackDamage() * cfg.damagePerHitMult * (isLast ? 1.35 : 1), cfg.knockback, true, this.hitIds, host.getEnemies(), isLast, isLast,
          { isHeavy: isLast, impactColor: arch.colors.slash, impactCss: arch.colors.css, delayedPhantom: host.getMainWeaponType() === 'katana' && isLast },
        );
        this.stepIdx += 1;
        if (this.stepIdx >= 4) { this.phase = 'RECOVER'; this.stateTimerMs = cfg.recoverMs; }
        else this.stateTimerMs = cfg.slashIntervalMs;
      }
      return;
    }
    if (this.stateTimerMs <= 0) host.finishAction();
  }

  // R — Ultimate: Crimson Pierce / Tempest Flurry
  enterUltimate(host: PlayerActionHost): void {
    this.ultIsStarburst = host.hasDualBlades();
    this.phase = 'WINDUP';
    this.stepIdx = 0;
    this.hitIds.clear();
    this.lockedAngle = host.getAimAngle();
    host.visual.setFlipX(Math.cos(this.lockedAngle) < 0);
    host.body.setVelocity(0, 0);

    if (this.ultIsStarburst) {
      this.stateTimerMs = BALANCE.ultimate.starburst.windupMs;
      host.visual.setTint(0x90e0ef);
      this.vfx.spawnSonicLeapAura(host.body.center.x, host.body.center.y, 0xe0fbfc);
      this.vfx.spawnTextPopup(host.body.center.x, host.y - 24, t('combat.flurry'), '#4cc9f0');
      this.vfx.flashScreen(0x38bdf8, 0.16, 180);
    } else {
      this.stateTimerMs = BALANCE.ultimate.vorpal.windupMs;
      host.visual.setTint(0xff4d6d);
      host.sword.setTint(0xffccd5);
      this.placeBlade(host.sword, host.visual.flipX ? -4 : 4, 2, this.lockedAngle, 8, host.getMainBaseScale(), 1.42);
      this.vfx.spawnSonicLeapAura(host.body.center.x, host.body.center.y, 0xe63946);
      this.vfx.spawnTextPopup(host.body.center.x, host.y - 24, t('combat.pierce'), '#ff4d6d');
      this.vfx.flashScreen(0xe63946, 0.18, 200);
    }
    this.vfx.punchZoom(1.05, 220);
    AudioManager.playUltimateCharge(this.ultIsStarburst);
  }

  updateUltimate(host: PlayerActionHost, dt: number): void {
    if (this.ultIsStarburst) this.updateStarburst(host, dt);
    else this.updateVorpal(host, dt);
  }

  private updateVorpal(host: PlayerActionHost, dt: number): void {
    const cfg = BALANCE.ultimate.vorpal;
    this.stateTimerMs -= dt;
    if (this.phase === 'WINDUP') {
      if (this.stateTimerMs <= 0) {
        this.phase = 'ACTIVE';
        this.stateTimerMs = cfg.dashMs;
        this.startX = host.body.center.x;
        this.startY = host.body.center.y;
        host.body.setVelocity(Math.cos(this.lockedAngle) * cfg.dashSpeed, Math.sin(this.lockedAngle) * cfg.dashSpeed);
        this.vfx.shakeCamera(300, 0.013);
        AudioManager.playVorpalThrust();
      }
      return;
    }
    if (this.phase === 'ACTIVE') {
      this.placeBlade(host.sword, host.visual.flipX ? -4 : 4, 2, this.lockedAngle, 10, host.getMainBaseScale(), 1.46);
      this.vfx.spawnAfterimage(host.x, host.y, TEXTURE_KEYS.player, host.visual.flipX, 0xe63946);
      this.vfx.spawnWeaponGhost(
        host.x + host.sword.x,
        host.y + host.sword.y,
        host.sword.texture.key,
        host.getMainOriginX(),
        host.sword.rotation,
        host.sword.flipY,
        host.sword.scaleX,
        host.sword.scaleY,
        0xff4d6d,
      );
      this.combat.performCircleHit(
        host.body.center.x, host.body.center.y, cfg.hitboxRadius + 6,
        host.getAttackDamage() * cfg.damageMult, cfg.knockback, true, this.hitIds, host.getEnemies(), true, true,
        { isHeavy: true, impactColor: 0xff4d6d, impactCss: '#ff4d6d', hitstopMs: 85 },
      );
      if (this.stateTimerMs <= 0) {
        this.vfx.spawnCrimsonBeam(this.startX, this.startY, host.body.center.x, host.body.center.y);
        AudioManager.playHeavySlam();
        host.body.setVelocity(0, 0);
        this.phase = 'RECOVER';
        this.stateTimerMs = cfg.recoverMs;
      }
      return;
    }
    if (this.stateTimerMs <= 0) {
      const s = host.getMainBaseScale();
      host.sword.setScale(s, s).clearTint();
      host.finishAction();
    }
  }

  private updateStarburst(host: PlayerActionHost, dt: number): void {
    const cfg = BALANCE.ultimate.starburst;
    const arch = WEAPON_ARCHETYPES[host.getMainWeaponType()];
    this.stateTimerMs -= dt;
    if (this.phase === 'WINDUP') {
      if (this.stateTimerMs <= 0) { this.phase = 'ACTIVE'; this.stateTimerMs = 0; }
      return;
    }
    const cx = host.body.center.x;
    const cy = host.body.center.y - 4;
    if (this.phase === 'ACTIVE') {
      if (this.stateTimerMs <= 0) {
        this.lockedAngle = host.getAimAngle();
        host.visual.setFlipX(Math.cos(this.lockedAngle) < 0);
        const flip = this.stepIdx % 2 === 1;
        const hx = host.visual.flipX ? -4 : 4;
        const off = flip ? -0.45 : 0.45;
        this.placeBlade(host.sword, hx, 2, this.lockedAngle + off, 8, host.getMainBaseScale(), 1.28);
        this.placeBlade(host.offSword, -hx, 3, this.lockedAngle - off, 8, host.getOffBaseScale(), 1.28);
        const col = flip ? 0x2ec4b6 : arch.colors.slash;
        this.vfx.spawnSlashArc(cx, cy, this.lockedAngle, cfg.range + 6, cfg.arcDeg, flip, true, col, Math.max(1, host.getUpgradeGlowTier()));
        this.vfx.shakeCamera(75, 0.006);
        AudioManager.playWeaponSlash(host.getMainWeaponType(), this.stepIdx, false);
        this.hitIds.clear();
        this.combat.performSlashHit(
          cx, cy, this.lockedAngle, cfg.range + 6, cfg.arcDeg,
          host.getAttackDamage() * cfg.hitDamageMult, cfg.knockback * 0.6, true, this.hitIds, host.getEnemies(), true, true,
          { isHeavy: false, impactColor: col, impactCss: flip ? '#2dd4bf' : arch.colors.css, hitstopMs: 36 },
        );
        this.stepIdx += 1;
        if (this.stepIdx >= cfg.hits) { this.phase = 'FINISHER'; this.stateTimerMs = cfg.finisherDelayMs; }
        else this.stateTimerMs = cfg.hitIntervalMs;
      }
      return;
    }
    if (this.phase === 'FINISHER') {
      if (this.stateTimerMs <= 0) {
        this.vfx.spawnCrossSlash(cx + Math.cos(this.lockedAngle) * 28, cy + Math.sin(this.lockedAngle) * 28, this.lockedAngle, cfg.finisherRange + 8, 0x2ec4b6, arch.colors.slash);
        this.vfx.shakeCamera(300, 0.014);
        AudioManager.playSonicLeapDash();
        AudioManager.playHeavySlam();
        this.hitIds.clear();
        this.combat.performSlashHit(
          cx, cy, this.lockedAngle, cfg.finisherRange + 8, 185,
          host.getAttackDamage() * cfg.finisherDamageMult, cfg.knockback, true, this.hitIds, host.getEnemies(), true, true,
          { isHeavy: true, impactColor: 0xfacc15, impactCss: '#facc15', hitstopMs: 95, delayedPhantom: host.getMainWeaponType() === 'katana' },
        );
        this.phase = 'RECOVER';
        this.stateTimerMs = cfg.recoverMs;
      }
      return;
    }
    if (this.stateTimerMs <= 0) {
      const ms = host.getMainBaseScale();
      const os = host.getOffBaseScale();
      host.sword.setScale(ms, ms).clearTint();
      host.offSword.setScale(os, os).clearTint();
      host.finishAction();
    }
  }
}
