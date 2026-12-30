import Phaser from 'phaser';
import { AudioManager } from '../audio/AudioManager';
import { BALANCE } from '../config/balance';
import { TEXTURE_KEYS } from '../config/constants';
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

  private placeBlade(s: Phaser.GameObjects.Sprite, hx: number, hy: number, ang: number, reach: number, sx = 1): void {
    s.setPosition(hx + Math.cos(ang) * reach, hy + Math.sin(ang) * reach).setRotation(ang).setFlipY(Math.cos(ang) < 0).setScale(sx, 1);
  }

  // Q — Sonic Leap (pierces & breaks Shield Enemy guard)
  enterSonicLeap(host: PlayerActionHost): void {
    const cfg = BALANCE.swordSkill;
    this.phase = 'WINDUP';
    this.stateTimerMs = cfg.windupMs;
    this.lockedAngle = host.getAimAngle();
    host.visual.setFlipX(Math.cos(this.lockedAngle) < 0);
    host.animator.setActionPose(Math.cos(this.lockedAngle) < 0 ? -12 : 12, 1.06);
    host.body.setVelocity(0, 0);
    this.hitIds.clear();
    host.visual.setTint(BALANCE.colors.slashCyan);
    host.sword.setTint(BALANCE.colors.slashCore);
    this.placeBlade(host.sword, host.visual.flipX ? -4 : 4, 2, this.lockedAngle, 6, 1.25);
    this.vfx.spawnSonicLeapAura(host.body.center.x, host.body.center.y);
    AudioManager.playSonicLeapWindup();
  }

  updateSonicLeap(host: PlayerActionHost, dt: number): void {
    const cfg = BALANCE.swordSkill;
    this.stateTimerMs -= dt;
    if (this.phase === 'WINDUP') {
      if (this.stateTimerMs <= 0) {
        this.phase = 'ACTIVE';
        this.stateTimerMs = cfg.dashMs;
        this.startX = host.body.center.x;
        this.startY = host.body.center.y;
        host.body.setVelocity(Math.cos(this.lockedAngle) * cfg.dashSpeed, Math.sin(this.lockedAngle) * cfg.dashSpeed);
        this.vfx.shakeCamera(BALANCE.vfx.skillShakeMs, BALANCE.vfx.skillShakeIntensity);
        this.vfx.spawnDustPuff(this.startX, this.startY + 4, 6);
        this.vfx.spawnSlashArc(this.startX, this.startY - 4, this.lockedAngle, 52, 130, false, true);
        AudioManager.playSonicLeapDash();
      }
      return;
    }
    if (this.phase === 'ACTIVE') {
      this.placeBlade(host.sword, host.visual.flipX ? -4 : 4, 2, this.lockedAngle, 7, 1.25);
      this.vfx.spawnAfterimage(host.x, host.y, TEXTURE_KEYS.player, host.visual.flipX, BALANCE.colors.slashCore);
      this.combat.performCircleHit(
        host.body.center.x, host.body.center.y, cfg.hitboxRadius,
        host.getAttackDamage() * cfg.damageMult, cfg.knockback, true, this.hitIds, host.getEnemies(), true, true,
      );
      if (this.stateTimerMs <= 0) {
        this.vfx.spawnSonicLeapTrail(this.startX, this.startY, host.body.center.x, host.body.center.y);
        host.body.setVelocity(0, 0);
        this.phase = 'RECOVER';
        this.stateTimerMs = cfg.recoverMs;
      }
      return;
    }
    if (this.stateTimerMs <= 0) {
      host.sword.setScale(1, 1).clearTint();
      host.finishAction();
    }
  }

  // E — Horizontal Square
  enterHorizontalSquare(host: PlayerActionHost): void {
    const cfg = BALANCE.swordSkill2;
    this.phase = 'WINDUP';
    this.stateTimerMs = cfg.windupMs;
    this.stepIdx = 0;
    this.lockedAngle = host.getAimAngle();
    this.sqCenterX = host.body.center.x + Math.cos(this.lockedAngle) * cfg.reach;
    this.sqCenterY = host.body.center.y + Math.sin(this.lockedAngle) * cfg.reach;
    host.visual.setFlipX(Math.cos(this.lockedAngle) < 0);
    host.body.setVelocity(0, 0);
    host.visual.setTint(0x2ec4b6);
    this.vfx.spawnSonicLeapAura(host.body.center.x, host.body.center.y, 0x2ec4b6);
    AudioManager.playSonicLeapWindup();
  }

  updateHorizontalSquare(host: PlayerActionHost, dt: number): void {
    const cfg = BALANCE.swordSkill2;
    this.stateTimerMs -= dt;
    if (this.phase === 'WINDUP') {
      if (this.stateTimerMs <= 0) { this.phase = 'ACTIVE'; this.stateTimerMs = 0; }
      return;
    }
    if (this.phase === 'ACTIVE') {
      if (this.stateTimerMs <= 0) {
        this.hitIds.clear();
        this.vfx.spawnSquareEdge(this.sqCenterX, this.sqCenterY, this.lockedAngle, cfg.squareSize, this.stepIdx);
        this.vfx.shakeCamera(70, 0.004);
        AudioManager.playSlash(this.stepIdx % 3);
        this.combat.performCircleHit(
          this.sqCenterX, this.sqCenterY, cfg.hitRadius,
          host.getAttackDamage() * cfg.damagePerHitMult, cfg.knockback, true, this.hitIds, host.getEnemies(), false, false,
        );
        this.stepIdx += 1;
        if (this.stepIdx >= 4) { this.phase = 'RECOVER'; this.stateTimerMs = cfg.recoverMs; }
        else this.stateTimerMs = cfg.slashIntervalMs;
      }
      return;
    }
    if (this.stateTimerMs <= 0) host.finishAction();
  }

  // R — Ultimate: Crimson Pierce / Tempest Flurry (pierces & breaks Shield Enemy guard)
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
    } else {
      this.stateTimerMs = BALANCE.ultimate.vorpal.windupMs;
      host.visual.setTint(0xff4d6d);
      host.sword.setTint(0xffccd5);
      this.placeBlade(host.sword, host.visual.flipX ? -4 : 4, 2, this.lockedAngle, 8, 1.38);
      this.vfx.spawnSonicLeapAura(host.body.center.x, host.body.center.y, 0xe63946);
      this.vfx.spawnTextPopup(host.body.center.x, host.y - 24, t('combat.pierce'), '#ff4d6d');
    }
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
        this.vfx.shakeCamera(240, 0.011);
        AudioManager.playVorpalThrust();
      }
      return;
    }
    if (this.phase === 'ACTIVE') {
      this.placeBlade(host.sword, host.visual.flipX ? -4 : 4, 2, this.lockedAngle, 9, 1.4);
      this.vfx.spawnAfterimage(host.x, host.y, TEXTURE_KEYS.player, host.visual.flipX, 0xe63946);
      this.combat.performCircleHit(
        host.body.center.x, host.body.center.y, cfg.hitboxRadius,
        host.getAttackDamage() * cfg.damageMult, cfg.knockback, true, this.hitIds, host.getEnemies(), true, true,
      );
      if (this.stateTimerMs <= 0) {
        this.vfx.spawnCrimsonBeam(this.startX, this.startY, host.body.center.x, host.body.center.y);
        host.body.setVelocity(0, 0);
        this.phase = 'RECOVER';
        this.stateTimerMs = cfg.recoverMs;
      }
      return;
    }
    if (this.stateTimerMs <= 0) {
      host.sword.setScale(1, 1).clearTint();
      host.finishAction();
    }
  }

  private updateStarburst(host: PlayerActionHost, dt: number): void {
    const cfg = BALANCE.ultimate.starburst;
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
        const off = flip ? -0.4 : 0.4;
        this.placeBlade(host.sword, hx, 2, this.lockedAngle + off, 7, 1.25);
        this.placeBlade(host.offSword, -hx, 3, this.lockedAngle - off, 7, 1.25);
        this.vfx.spawnSlashArc(cx, cy, this.lockedAngle, cfg.range, cfg.arcDeg, flip, true, flip ? 0x2ec4b6 : 0x4cc9f0);
        this.vfx.shakeCamera(65, 0.005);
        AudioManager.playSlash(this.stepIdx % 3);
        this.hitIds.clear();
        this.combat.performSlashHit(
          cx, cy, this.lockedAngle, cfg.range, cfg.arcDeg,
          host.getAttackDamage() * cfg.hitDamageMult, cfg.knockback * 0.6, true, this.hitIds, host.getEnemies(), true, true,
        );
        this.stepIdx += 1;
        if (this.stepIdx >= cfg.hits) { this.phase = 'FINISHER'; this.stateTimerMs = cfg.finisherDelayMs; }
        else this.stateTimerMs = cfg.hitIntervalMs;
      }
      return;
    }
    if (this.phase === 'FINISHER') {
      if (this.stateTimerMs <= 0) {
        this.vfx.spawnCrossSlash(cx + Math.cos(this.lockedAngle) * 26, cy + Math.sin(this.lockedAngle) * 26, this.lockedAngle, cfg.finisherRange);
        this.vfx.shakeCamera(240, 0.012);
        AudioManager.playSonicLeapDash();
        this.hitIds.clear();
        this.combat.performSlashHit(
          cx, cy, this.lockedAngle, cfg.finisherRange, 175,
          host.getAttackDamage() * cfg.finisherDamageMult, cfg.knockback, true, this.hitIds, host.getEnemies(), true, true,
        );
        this.phase = 'RECOVER';
        this.stateTimerMs = cfg.recoverMs;
      }
      return;
    }
    if (this.stateTimerMs <= 0) {
      host.sword.setScale(1, 1).clearTint();
      host.offSword.setScale(1, 1).clearTint();
      host.finishAction();
    }
  }
}
