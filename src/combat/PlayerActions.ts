import Phaser from 'phaser';
import { AudioManager } from '../audio/AudioManager';
import { BALANCE, type ComboStepConfig } from '../config/balance';
import { TEXTURE_KEYS } from '../config/constants';
import type { EnemyBase } from '../entities/EnemyBase';
import type { EntityAnimator } from '../entities/EntityAnimator';
import type { CombatSystem } from './CombatSystem';
import { PlayerSkillController } from './PlayerSkills';
import type { VfxManager } from './VfxManager';

export interface PlayerActionHost {
  x: number;
  y: number;
  body: Phaser.Physics.Arcade.Body;
  visual: Phaser.GameObjects.Sprite;
  sword: Phaser.GameObjects.Sprite;
  offSword: Phaser.GameObjects.Sprite;
  animator: EntityAnimator;
  getAimAngle(): number;
  getMoveAngle(): number;
  getAttackDamage(): number;
  getParryWindowMs(): number;
  getUpgradeGlowTier(): number;
  hasDualBlades(): boolean;
  getEnemies(): readonly EnemyBase[];
  finishAction(): void;
}

export class PlayerActionController {
  readonly skills: PlayerSkillController;

  private readonly hitIds = new Set<number>();
  private stateTimerMs = 0;
  private stateElapsedMs = 0;
  private comboStep = 0;
  private comboWindowMs = 0;
  private attackBuffered = false;
  private slashFired = false;
  private afterimageTimerMs = 0;
  private lockedAngle = 0;

  constructor(
    private readonly combat: CombatSystem,
    private readonly vfx: VfxManager,
  ) {
    this.skills = new PlayerSkillController(combat, vfx);
  }

  tickComboWindow(dt: number): void {
    this.comboWindowMs = Math.max(0, this.comboWindowMs - dt);
  }

  private getSteps(host: PlayerActionHost): readonly ComboStepConfig[] {
    return host.hasDualBlades()
      ? [...BALANCE.combo.steps, BALANCE.dualBlades.step4]
      : BALANCE.combo.steps;
  }

  prepareNextComboStep(host: PlayerActionHost): void {
    const len = this.getSteps(host).length;
    this.comboStep = this.comboWindowMs > 0 ? (this.comboStep + 1) % len : 0;
  }

  tryBufferAttack(): void {
    if (this.stateTimerMs <= BALANCE.combo.bufferMs + 90) this.attackBuffered = true;
  }

  private placeBlade(s: Phaser.GameObjects.Sprite, hx: number, hy: number, ang: number, reach: number, sx = 1): void {
    s.setPosition(hx + Math.cos(ang) * reach, hy + Math.sin(ang) * reach).setRotation(ang).setFlipY(Math.cos(ang) < 0).setScale(sx, 1);
  }

  private getSlashColor(host: PlayerActionHost, useOff: boolean): number | undefined {
    const tier = host.getUpgradeGlowTier();
    if (tier >= 2) return useOff ? 0x67e8f9 : 0xf4c542;
    if (tier >= 1) return useOff ? 0x5eead4 : 0x38bdf8;
    return useOff ? 0x2ec4b6 : undefined;
  }

  updateIdleSword(host: PlayerActionHost): void {
    const aim = host.getAimAngle();
    if (Math.hypot(host.body.velocity.x, host.body.velocity.y) < 5) {
      host.visual.setFlipX(Math.cos(aim) < 0);
    }
    const hx = host.visual.flipX ? -4 : 4;
    this.placeBlade(host.sword, hx, 2, aim, 4, 1);
    host.sword.clearTint();

    if (host.hasDualBlades()) {
      host.offSword.setVisible(true);
      this.placeBlade(host.offSword, -hx, 3, aim + (host.visual.flipX ? -0.5 : 0.5), 3, 1);
      host.offSword.clearTint();
    } else {
      host.offSword.setVisible(false);
    }
  }

  updateBlockSword(host: PlayerActionHost): void {
    const aim = host.getAimAngle();
    host.visual.setFlipX(Math.cos(aim) < 0);
    const hx = host.visual.flipX ? -4 : 4;
    const guardAng = aim + (host.visual.flipX ? 1.15 : -1.15);
    this.placeBlade(host.sword, hx, 1, guardAng, 6, 1.08);
    host.sword.setTint(0x7dd3fc);
    if (host.hasDualBlades()) {
      host.offSword.setVisible(true);
      this.placeBlade(host.offSword, -hx, 2, aim + (host.visual.flipX ? -0.85 : 0.85), 5, 1.05);
      host.offSword.setTint(0x7dd3fc);
    }
  }

  enterAttack(host: PlayerActionHost): void {
    const steps = this.getSteps(host);
    const step = steps[this.comboStep % steps.length];
    const spd = host.hasDualBlades() ? BALANCE.dualBlades.speedMult : 1;
    this.stateTimerMs = step.durationMs / spd;
    this.stateElapsedMs = 0;
    this.slashFired = false;
    this.attackBuffered = false;
    this.hitIds.clear();
    this.lockedAngle = host.getAimAngle();
    host.visual.setFlipX(Math.cos(this.lockedAngle) < 0);
    host.animator.setActionPose(Math.cos(this.lockedAngle) < 0 ? -9 : 9, 1.04);
    host.body.setVelocity(Math.cos(this.lockedAngle) * step.lungeSpeed, Math.sin(this.lockedAngle) * step.lungeSpeed);
    AudioManager.playSlash(this.comboStep % 3);
  }

  updateAttack(host: PlayerActionHost, dt: number): boolean {
    const steps = this.getSteps(host);
    const step = steps[this.comboStep % steps.length];
    const spd = host.hasDualBlades() ? BALANCE.dualBlades.speedMult : 1;
    const totalDur = step.durationMs / spd;
    const activeStart = step.activeStartMs / spd;
    const activeEnd = step.activeEndMs / spd;
    this.stateElapsedMs += dt;
    this.stateTimerMs -= dt;
    host.body.setVelocity(host.body.velocity.x * 0.85, host.body.velocity.y * 0.85);

    const t = Math.min(1, this.stateElapsedMs / Math.max(1, totalDur));
    const halfArc = Phaser.Math.DegToRad(step.arcDeg * 0.6);
    const dir = step.flipArc ? 1 : -1;
    const swAngle = this.lockedAngle + Phaser.Math.Linear(-halfArc * dir, halfArc * dir, t);
    const hx = host.visual.flipX ? -4 : 4;
    const isFinisher = this.comboStep === steps.length - 1;
    const useOff = host.hasDualBlades() && this.comboStep % 2 === 1;

    this.placeBlade(host.sword, hx, 2, swAngle, 5, isFinisher ? 1.22 : 1);
    if (host.hasDualBlades()) {
      const oppAngle = this.lockedAngle + Phaser.Math.Linear(halfArc * dir, -halfArc * dir, t);
      this.placeBlade(host.offSword, -hx, 3, oppAngle, 5, isFinisher ? 1.2 : 1);
    }

    const cx = host.body.center.x;
    const cy = host.body.center.y - 4;
    if (!this.slashFired && this.stateElapsedMs >= activeStart) {
      this.slashFired = true;
      this.vfx.spawnSlashArc(cx, cy, this.lockedAngle, step.range, step.arcDeg, step.flipArc, isFinisher || host.getUpgradeGlowTier() >= 2, this.getSlashColor(host, useOff), host.getUpgradeGlowTier());
      if (host.hasDualBlades() && isFinisher) {
        this.vfx.spawnSlashArc(cx, cy, this.lockedAngle, step.range, step.arcDeg, !step.flipArc, true, this.getSlashColor(host, true), host.getUpgradeGlowTier());
      }
    }

    if (this.stateElapsedMs >= activeStart && this.stateElapsedMs <= activeEnd) {
      const dmg = host.getAttackDamage() * step.damageMult;
      this.combat.performSlashHit(cx, cy, this.lockedAngle, step.range, step.arcDeg, dmg, step.knockback, false, this.hitIds, host.getEnemies(), false, false);
    }

    if (this.stateTimerMs <= 0) {
      this.comboWindowMs = BALANCE.combo.windowMs;
      host.sword.setScale(1, 1);
      host.offSword.setScale(1, 1);
      if (this.attackBuffered) {
        this.comboStep = (this.comboStep + 1) % steps.length;
        return true;
      }
      host.finishAction();
    }
    return false;
  }

  enterDash(host: PlayerActionHost): void {
    const cfg = BALANCE.dash;
    this.stateTimerMs = cfg.durationMs;
    this.afterimageTimerMs = 0;
    this.lockedAngle = host.getMoveAngle();
    host.animator.setActionPose(Math.cos(this.lockedAngle) < 0 ? -15 : 15, 0.96);
    host.body.setVelocity(Math.cos(this.lockedAngle) * cfg.speed, Math.sin(this.lockedAngle) * cfg.speed);
    host.visual.setAlpha(0.75);
    this.vfx.spawnDustPuff(host.body.center.x, host.body.center.y + 4, 5);
    AudioManager.playDash();
  }

  updateDash(host: PlayerActionHost, dt: number): void {
    this.stateTimerMs -= dt;
    this.afterimageTimerMs -= dt;
    if (this.afterimageTimerMs <= 0) {
      this.afterimageTimerMs = BALANCE.dash.afterimageIntervalMs;
      this.vfx.spawnAfterimage(host.x, host.y, TEXTURE_KEYS.player, host.visual.flipX);
    }
    if (this.stateTimerMs <= 0) host.finishAction();
  }

  enterParry(host: PlayerActionHost): void {
    const win = host.getParryWindowMs();
    this.stateTimerMs = win;
    host.body.setVelocity(0, 0);
    const hx = host.visual.flipX ? -4 : 4;
    this.placeBlade(host.sword, hx, 2, host.visual.flipX ? Math.PI * 0.72 : -Math.PI * 0.28, 3, 1.08);
    host.sword.setTint(0xf4c542);
    this.vfx.spawnParryRing(host.body.center.x, host.body.center.y - 2, win);
    AudioManager.playUiClick();
  }

  updateParry(host: PlayerActionHost, dt: number): void {
    if ((this.stateTimerMs -= dt) <= 0) {
      host.sword.clearTint().setScale(1, 1);
      host.finishAction();
    }
  }
}
