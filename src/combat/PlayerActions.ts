import Phaser from 'phaser';
import { AudioManager } from '../audio/AudioManager';
import { BALANCE, type ComboStepConfig } from '../config/balance';
import { TEXTURE_KEYS } from '../config/constants';
import { WEAPON_ARCHETYPES, type WeaponEvoStage } from '../config/weaponsConfig';
import type { EnemyBase } from '../entities/EnemyBase';
import type { EntityAnimator } from '../entities/EntityAnimator';
import type { WeaponType } from '../items/ItemTypes';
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
  getAttackSpeedMult(): number;
  getParryWindowMs(): number;
  getUpgradeGlowTier(): number;
  getMainWeaponType(): WeaponType;
  getMainEvoStage(): WeaponEvoStage;
  getOffEvoStage(): WeaponEvoStage;
  getMainBaseScale(): number;
  getOffBaseScale(): number;
  getMainOriginX(): number;
  getOffOriginX(): number;
  hasDualBlades(): boolean;
  hasAspect(id: string): boolean;
  spawnAttackKick(angleRad: number, color: number): void;
  getEnemies(): readonly EnemyBase[];
  getCursorWorldPos(): { x: number; y: number };
  healFlat(amount: number, quiet?: boolean): number;
  refillGuardFull(): void;
  getMaxHp(): number;
  finishAction(): void;
}

const DAGGER_EXTRA_STEP: ComboStepConfig = {
  durationMs: 165,
  activeStartMs: 28,
  activeEndMs: 115,
  damageMult: 1.25,
  range: 42,
  arcDeg: 135,
  knockback: 110,
  lungeSpeed: 90,
  flipArc: true,
};

export class PlayerActionController {
  readonly skills: PlayerSkillController;

  private readonly hitIds = new Set<number>();
  private stateTimerMs = 0;
  private stateElapsedMs = 0;
  private comboStep = 0;
  private comboWindowMs = 0;
  private attackBuffered = false;
  private slashFired = false;
  private ghostTimerMs = 0;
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
    const arch = WEAPON_ARCHETYPES[host.getMainWeaponType()];
    const steps: ComboStepConfig[] = [...BALANCE.combo.steps];
    if (arch.extraComboSteps > 0) steps.push(DAGGER_EXTRA_STEP);
    if (host.hasDualBlades()) steps.push(BALANCE.dualBlades.step4);
    return steps;
  }

  prepareNextComboStep(host: PlayerActionHost): void {
    const len = this.getSteps(host).length;
    this.comboStep = this.comboWindowMs > 0 ? (this.comboStep + 1) % len : 0;
  }

  tryBufferAttack(): void {
    if (this.stateTimerMs <= BALANCE.combo.bufferMs + 100) this.attackBuffered = true;
  }

  private placeBlade(
    s: Phaser.GameObjects.Sprite,
    hx: number,
    hy: number,
    ang: number,
    reach: number,
    baseScale: number,
    scaleMultX = 1,
    scaleMultY = 1,
  ): void {
    s.setPosition(hx + Math.cos(ang) * reach, hy + Math.sin(ang) * reach)
      .setRotation(ang)
      .setFlipY(Math.cos(ang) < 0)
      .setScale(baseScale * scaleMultX, baseScale * scaleMultY);
  }

  private getSlashColor(host: PlayerActionHost, useOff: boolean): number {
    const arch = WEAPON_ARCHETYPES[host.getMainWeaponType()];
    const stage = host.getMainEvoStage();
    if (useOff) return stage >= 3 ? 0x67e8f9 : 0x2dd4bf;
    if (stage >= 3 && host.getMainWeaponType() === 'longsword') return 0xfacc15;
    return arch.colors.slash;
  }

  updateIdleSword(host: PlayerActionHost): void {
    const aim = host.getAimAngle();
    if (Math.hypot(host.body.velocity.x, host.body.velocity.y) < 5) {
      host.visual.setFlipX(Math.cos(aim) < 0);
    }
    const arch = WEAPON_ARCHETYPES[host.getMainWeaponType()];
    const hx = host.visual.flipX ? -4 : 4;
    this.placeBlade(host.sword, hx, 2, aim, arch.holdReach, host.getMainBaseScale(), 1, 1);
    host.sword.clearTint();

    if (host.hasDualBlades()) {
      host.offSword.setVisible(true);
      this.placeBlade(host.offSword, -hx, 3, aim + (host.visual.flipX ? -0.52 : 0.52), 3, host.getOffBaseScale(), 1, 1);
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
    this.placeBlade(host.sword, hx, 1, guardAng, 6, host.getMainBaseScale(), 1.06, 1.06);
    host.sword.setTint(0x7dd3fc);
    if (host.hasDualBlades()) {
      host.offSword.setVisible(true);
      this.placeBlade(host.offSword, -hx, 2, aim + (host.visual.flipX ? -0.85 : 0.85), 5, host.getOffBaseScale(), 1.05, 1.05);
      host.offSword.setTint(0x7dd3fc);
    }
  }

  enterAttack(host: PlayerActionHost): void {
    const wt = host.getMainWeaponType();
    const arch = WEAPON_ARCHETYPES[wt];
    const steps = this.getSteps(host);
    const step = steps[this.comboStep % steps.length];
    const isFinisher = this.comboStep === steps.length - 1;
    const spd = arch.speedMult * host.getAttackSpeedMult() * (host.hasDualBlades() ? BALANCE.dualBlades.speedMult : 1);

    this.stateTimerMs = step.durationMs / spd;
    this.stateElapsedMs = 0;
    this.ghostTimerMs = 0;
    this.slashFired = false;
    this.attackBuffered = false;
    this.hitIds.clear();
    this.lockedAngle = host.getAimAngle();
    host.visual.setFlipX(Math.cos(this.lockedAngle) < 0);
    host.animator.setStretchPose(
      Math.cos(this.lockedAngle) < 0 ? -13 : 13,
      arch.heavyImpact || isFinisher ? 1.16 : 1.09,
      arch.heavyImpact || isFinisher ? 0.9 : 0.95,
    );
    host.spawnAttackKick(this.lockedAngle, arch.colors.slash);
    const lunge = step.lungeSpeed * arch.lungeMult;
    host.body.setVelocity(Math.cos(this.lockedAngle) * lunge, Math.sin(this.lockedAngle) * lunge);
    AudioManager.playWeaponSlash(wt, this.comboStep, isFinisher);
  }

  updateAttack(host: PlayerActionHost, dt: number): boolean {
    const wt = host.getMainWeaponType();
    const arch = WEAPON_ARCHETYPES[wt];
    const evoStage = host.getMainEvoStage();
    const steps = this.getSteps(host);
    const step = steps[this.comboStep % steps.length];
    const spd = arch.speedMult * host.getAttackSpeedMult() * (host.hasDualBlades() ? BALANCE.dualBlades.speedMult : 1);
    const totalDur = step.durationMs / spd;
    const activeStart = step.activeStartMs / spd;
    const activeEnd = step.activeEndMs / spd;
    this.stateElapsedMs += dt;
    this.stateTimerMs -= dt;
    this.ghostTimerMs -= dt;
    host.body.setVelocity(host.body.velocity.x * 0.84, host.body.velocity.y * 0.84);

    const t = Math.min(1, this.stateElapsedMs / Math.max(1, totalDur));
    const isFinisher = this.comboStep === steps.length - 1;
    const useOff = host.hasDualBlades() && this.comboStep % 2 === 1;
    const hx = host.visual.flipX ? -4 : 4;
    const mainScale = host.getMainBaseScale();

    // Weapon-specific swing kinematics!
    let swAngle = this.lockedAngle;
    let reach = arch.holdReach + 1;
    let swingScaleX = isFinisher ? 1.24 : 1.06;

    if (arch.swingStyle === 'thrust') {
      // Spear: pull back briefly then rocket straight forward!
      const thrustCurve = t < 0.22 ? -t * 22 : t < 0.6 ? Phaser.Math.Linear(-5, 17, (t - 0.22) / 0.38) : Phaser.Math.Linear(17, 5, (t - 0.6) / 0.4);
      reach = arch.holdReach + thrustCurve;
      swAngle = this.lockedAngle + (isFinisher ? Math.sin(t * Math.PI) * 0.14 : 0);
      swingScaleX = isFinisher ? 1.28 : 1.14;
    } else if (arch.swingStyle === 'whirlwind' && isFinisher) {
      // Battleaxe finisher: full 360° tornado spin!
      swAngle = this.lockedAngle - Math.PI + t * Math.PI * 2;
      reach = arch.holdReach + 4;
      swingScaleX = 1.28;
    } else {
      const easedT =
        arch.swingStyle === 'heavy_cleave'
          ? Math.pow(t, 1.55)
          : arch.swingStyle === 'iaido'
            ? Math.pow(t, 0.52)
            : t;
      const halfArc = Phaser.Math.DegToRad(Math.min(170, step.arcDeg * arch.arcMult) * 0.62);
      const dir = step.flipArc ? 1 : -1;
      swAngle = this.lockedAngle + Phaser.Math.Linear(-halfArc * dir, halfArc * dir, easedT);
    }

    this.placeBlade(host.sword, hx, 2, swAngle, reach, mainScale, swingScaleX, isFinisher ? 1.12 : 1);

    if (host.hasDualBlades()) {
      const halfArc = Phaser.Math.DegToRad(step.arcDeg * 0.6);
      const dir = step.flipArc ? 1 : -1;
      const oppAngle = this.lockedAngle + Phaser.Math.Linear(halfArc * dir, -halfArc * dir, t);
      this.placeBlade(host.offSword, -hx, 3, oppAngle, 5, host.getOffBaseScale(), isFinisher ? 1.2 : 1.04, 1);
    }

    // Glowing blade afterimage trail on Stage 2+ or finishers!
    if ((evoStage >= 2 || isFinisher) && this.ghostTimerMs <= 0 && t > 0.12 && t < 0.85) {
      this.ghostTimerMs = evoStage >= 3 ? 28 : 42;
      this.vfx.spawnWeaponGhost(
        host.x + host.sword.x,
        host.y + host.sword.y,
        host.sword.texture.key,
        host.getMainOriginX(),
        host.sword.rotation,
        host.sword.flipY,
        host.sword.scaleX,
        host.sword.scaleY,
        this.getSlashColor(host, useOff),
      );
    }

    const cx = host.body.center.x;
    const cy = host.body.center.y - 4;
    const effRange = step.range * arch.rangeMult * (1 + evoStage * 0.045);
    const effArc = Math.min(360, step.arcDeg * arch.arcMult);
    const slashColor = this.getSlashColor(host, useOff);

    if (!this.slashFired && this.stateElapsedMs >= activeStart) {
      this.slashFired = true;
      this.vfx.spawnWeaponSlash({
        weaponType: wt,
        evoStage,
        x: cx,
        y: cy,
        angleRad: this.lockedAngle,
        range: effRange,
        arcDeg: effArc,
        flip: step.flipArc,
        isFinisher,
        customColor: slashColor,
      });

      if ((wt === 'greatsword' || wt === 'battleaxe') && isFinisher) {
        AudioManager.playHeavySlam();
      }
      if (host.hasDualBlades() && isFinisher) {
        this.vfx.spawnSlashArc(cx, cy, this.lockedAngle, effRange * 0.96, effArc, !step.flipArc, true, this.getSlashColor(host, true), host.getUpgradeGlowTier());
      }
    }

    if (this.stateElapsedMs >= activeStart && this.stateElapsedMs <= activeEnd) {
      const dmg = host.getAttackDamage() * step.damageMult * arch.damageMult;
      const kb = step.knockback * arch.knockbackMult;
      const breaksShield = isFinisher && arch.finisherBreaksShield;
      const piercesShield = arch.piercesShield || breaksShield;
      const hitStyle = {
        isHeavy: arch.heavyImpact || isFinisher,
        impactColor: slashColor,
        impactCss: arch.colors.css,
        delayedPhantom: wt === 'katana' && isFinisher,
        hitstopMs: arch.heavyImpact && isFinisher ? 72 : undefined,
      };

      if (wt === 'battleaxe' && isFinisher) {
        this.combat.performCircleHit(cx, cy, effRange * 1.04, dmg, kb, true, this.hitIds, host.getEnemies(), true, true, hitStyle);
      } else {
        this.combat.performSlashHit(cx, cy, this.lockedAngle, effRange, effArc, dmg, kb, isFinisher && evoStage >= 2, this.hitIds, host.getEnemies(), piercesShield, breaksShield, hitStyle);
      }
    }

    if (this.stateTimerMs <= 0) {
      this.comboWindowMs = BALANCE.combo.windowMs;
      host.sword.setScale(mainScale, mainScale);
      host.offSword.setScale(host.getOffBaseScale(), host.getOffBaseScale());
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
    const arch = WEAPON_ARCHETYPES[host.getMainWeaponType()];
    this.stateTimerMs = cfg.durationMs;
    this.afterimageTimerMs = 0;
    this.lockedAngle = host.getMoveAngle();
    host.animator.setStretchPose(Math.cos(this.lockedAngle) < 0 ? -18 : 18, 1.24, 0.84);
    host.body.setVelocity(Math.cos(this.lockedAngle) * cfg.speed, Math.sin(this.lockedAngle) * cfg.speed);
    host.visual.setAlpha(0.75);
    this.vfx.spawnDustPuff(host.body.center.x, host.body.center.y + 4, 6);
    this.vfx.spawnShockwave(host.body.center.x, host.body.center.y, 1.6, arch.colors.slash, 170, 9);
    // Legendary Aspect: Tempest Blink — Dashing zaps nearby enemies!
    if (host.hasAspect('tempest_dash')) {
      const zapHits = new Set<number>();
      this.vfx.playSprite({ key: 'vfx_electric_shield', x: host.body.center.x, y: host.body.center.y, scale: 0.9, tint: 0xa78bfa, additive: true });
      this.combat.performCircleHit(
        host.body.center.x, host.body.center.y, 64,
        host.getAttackDamage() * 1.15, 160, true, zapHits, host.getEnemies(), true, false,
        { isHeavy: false, impactColor: 0xa78bfa, impactCss: '#a78bfa' },
      );
    }
    AudioManager.playDash();
  }

  updateDash(host: PlayerActionHost, dt: number): void {
    this.stateTimerMs -= dt;
    this.afterimageTimerMs -= dt;
    if (this.afterimageTimerMs <= 0) {
      this.afterimageTimerMs = BALANCE.dash.afterimageIntervalMs;
      const col = WEAPON_ARCHETYPES[host.getMainWeaponType()].colors.slash;
      this.vfx.spawnAfterimage(host.x, host.y, TEXTURE_KEYS.player, host.visual.flipX, col);
    }
    if (this.stateTimerMs <= 0) host.finishAction();
  }

  enterParry(host: PlayerActionHost): void {
    const win = host.getParryWindowMs();
    this.stateTimerMs = win;
    host.body.setVelocity(0, 0);
    const hx = host.visual.flipX ? -4 : 4;
    this.placeBlade(host.sword, hx, 2, host.visual.flipX ? Math.PI * 0.72 : -Math.PI * 0.28, 3, host.getMainBaseScale(), 1.1, 1.1);
    host.sword.setTint(0xf4c542);
    this.vfx.spawnParryRing(host.body.center.x, host.body.center.y - 2, win);
    AudioManager.playUiClick();
  }

  updateParry(host: PlayerActionHost, dt: number): void {
    if ((this.stateTimerMs -= dt) <= 0) {
      const s = host.getMainBaseScale();
      host.sword.clearTint().setScale(s, s);
      host.finishAction();
    }
  }
}
