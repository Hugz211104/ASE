import Phaser from 'phaser';
import { AudioManager } from '../audio/AudioManager';
import { BALANCE, type ComboStepConfig } from '../config/balance';
import { TEXTURE_KEYS } from '../config/constants';
import { ELEMENT_META, type ElementType } from '../config/elementConfig';
import { WEAPON_ARCHETYPES, type WeaponEvoStage } from '../config/weaponsConfig';
import { EventBus } from '../core/EventBus';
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
  weaponArmGfx?: Phaser.GameObjects.Graphics;
  animator: EntityAnimator;
  getAimAngle(): number;
  getMoveAngle(): number;
  getAttackDamage(): number;
  getAttackSpeedMult(): number;
  getParryWindowMs(): number;
  getUpgradeGlowTier(): number;
  getMainWeaponType(): WeaponType;
  getMainElement(): ElementType;
  getCounterBonusPct(): number;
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
  ): { x: number; y: number } {
    const gx = hx + Math.cos(ang) * reach;
    const gy = hy + Math.sin(ang) * reach;
    s.setPosition(gx, gy)
      .setRotation(ang)
      .setFlipY(Math.cos(ang) < 0)
      .setScale(baseScale * scaleMultX, baseScale * scaleMultY);
    return { x: gx, y: gy };
  }

  private drawArmGrip(
    gfx: Phaser.GameObjects.Graphics | undefined,
    shoulderX: number,
    shoulderY: number,
    handX: number,
    handY: number,
    clearFirst: boolean,
  ): void {
    if (!gfx) return;
    if (clearFirst) gfx.clear();
    // Dark coat sleeve connecting shoulder directly to hilt so weapon never floats
    gfx.lineStyle(4, 0x1e2430, 1).lineBetween(shoulderX, shoulderY, handX, handY);
    gfx.lineStyle(2, 0x3b4454, 1).lineBetween(shoulderX, shoulderY - 0.5, handX, handY - 0.5);
    // Warm skin wrist + dark fingerless glove clutching the weapon hilt
    gfx.fillStyle(0xf2ccb0, 1).fillRect(Math.round(handX - 1.5), Math.round(handY - 1.5), 3, 3);
    gfx.fillStyle(0x272e3a, 1).fillRect(Math.round(handX - 2), Math.round(handY - 1), 4, 3);
  }

  private getSlashColor(host: PlayerActionHost, useOff: boolean): number {
    const arch = WEAPON_ARCHETYPES[host.getMainWeaponType()];
    const elem = host.getMainElement();
    const stage = host.getMainEvoStage();
    if (useOff) return stage >= 3 ? 0x67e8f9 : 0x2dd4bf;
    if (elem !== 'physical') return ELEMENT_META[elem].tint;
    if (stage >= 3 && host.getMainWeaponType() === 'longsword') return 0xfacc15;
    return arch.colors.slash;
  }

  updateIdleSword(host: PlayerActionHost): void {
    const moving = Math.hypot(host.body.velocity.x, host.body.velocity.y) > 5;
    const aim = host.getAimAngle();
    if (!moving) {
      host.visual.setFlipX(Math.cos(aim) < 0);
    }
    const face = host.visual.flipX ? -1 : 1;
    const t = performance.now() * 0.001;
    const bob = moving ? Math.sin(t * 10.5) * 1.4 : Math.sin(t * 3.0) * 0.7;
    const sway = moving ? Math.sin(t * 10.5) * 0.14 : Math.sin(t * 2.4) * 0.04;
    const wt = host.getMainWeaponType();

    // Distinct grounded idle & walk carry stances for every weapon class!
    let shoulderX = face * 3;
    let shoulderY = 3;
    let gripX = face * 5;
    let gripY = 6 + bob;
    let restAngle = (face > 0 ? 0.35 : Math.PI - 0.35) + sway * face;

    if (wt === 'greatsword' || wt === 'battleaxe' || wt === 'warhammer') {
      // Heroic over-the-shoulder heavy carry
      gripX = face * 4;
      gripY = 2 + bob * 0.8;
      restAngle = (face > 0 ? -1.12 : Math.PI + 1.12) + sway * 0.6 * face;
    } else if (wt === 'katana') {
      // Low iaido hip-sheath stance
      gripX = face * 4;
      gripY = 7 + bob * 0.6;
      restAngle = (face > 0 ? 0.14 : Math.PI - 0.14) + sway * 0.4 * face;
    } else if (wt === 'spear' || wt === 'scythe') {
      // Tall upright frontier guard-march carry
      gripX = face * 5;
      gripY = 5 + bob * 0.8;
      restAngle = (face > 0 ? -1.28 : Math.PI + 1.28) + sway * 0.4 * face;
    } else if (wt === 'staff') {
      // Upright mage walking staff
      gripX = face * 6;
      gripY = 5 + bob * 0.7;
      restAngle = (face > 0 ? -1.42 : Math.PI + 1.42) + sway * 0.35 * face;
    } else if (wt === 'bow') {
      // Scout bow poised gently forward at chest height
      gripX = face * 6;
      gripY = 4 + bob * 0.7;
      restAngle = (face > 0 ? 0.12 : Math.PI - 0.12) + sway * 0.3 * face;
    } else if (wt === 'twin_daggers') {
      // Agile dual assassin reverse-grip
      gripX = face * 5;
      gripY = 6 + bob;
      restAngle = (face > 0 ? 0.52 : Math.PI - 0.52) + sway * 1.1 * face;
    } else if (wt === 'gauntlets') {
      // Tight boxer guard tucked near chest
      gripX = face * 6;
      gripY = 3 + bob;
      restAngle = face > 0 ? 0 : Math.PI;
    }

    const mainHand = this.placeBlade(host.sword, gripX, gripY, restAngle, 0, host.getMainBaseScale(), 1, 1);
    host.sword.clearTint();
    this.drawArmGrip(host.weaponArmGfx, shoulderX, shoulderY, mainHand.x, mainHand.y, true);

    if (host.hasDualBlades()) {
      host.offSword.setVisible(true);
      const offGripX = -face * 5;
      const offGripY = 6 - bob * 0.7;
      const offAng = (face > 0 ? Math.PI - 0.55 : 0.55) - sway * face;
      const offHand = this.placeBlade(host.offSword, offGripX, offGripY, offAng, 0, host.getOffBaseScale(), 1, 1);
      host.offSword.clearTint();
      this.drawArmGrip(host.weaponArmGfx, -shoulderX, shoulderY + 1, offHand.x, offHand.y, false);
    } else {
      host.offSword.setVisible(false);
    }
  }

  updateBlockSword(host: PlayerActionHost): void {
    const aim = host.getAimAngle();
    host.visual.setFlipX(Math.cos(aim) < 0);
    const face = host.visual.flipX ? -1 : 1;
    const hx = face * 4;
    const guardAng = aim + (host.visual.flipX ? 1.15 : -1.15);
    const mainHand = this.placeBlade(host.sword, hx, 1, guardAng, 5, host.getMainBaseScale(), 1.06, 1.06);
    host.sword.setTint(0x7dd3fc);
    this.drawArmGrip(host.weaponArmGfx, face * 3, 2, mainHand.x, mainHand.y, true);
    if (host.hasDualBlades()) {
      host.offSword.setVisible(true);
      const offHand = this.placeBlade(host.offSword, -hx, 2, aim + (host.visual.flipX ? -0.85 : 0.85), 4, host.getOffBaseScale(), 1.05, 1.05);
      host.offSword.setTint(0x7dd3fc);
      this.drawArmGrip(host.weaponArmGfx, -face * 3, 3, offHand.x, offHand.y, false);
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

    if (arch.swingStyle === 'thrust' || arch.swingStyle === 'rapier_thrust') {
      // Spear / Rapier: pull back briefly then rocket straight forward!
      const thrustCurve = t < 0.22 ? -t * 22 : t < 0.6 ? Phaser.Math.Linear(-5, 17, (t - 0.22) / 0.38) : Phaser.Math.Linear(17, 5, (t - 0.6) / 0.4);
      reach = arch.holdReach + thrustCurve;
      swAngle = this.lockedAngle + (isFinisher ? Math.sin(t * Math.PI) * 0.14 : 0);
      swingScaleX = isFinisher ? 1.28 : 1.14;
    } else if (arch.swingStyle === 'ranged_bow') {
      // Bow: hold aimed straight at target, draw recoil cleanly
      reach = arch.holdReach + (t < 0.35 ? -3 * (t / 0.35) : Phaser.Math.Linear(-3, 4, (t - 0.35) / 0.65));
      swAngle = this.lockedAngle;
      swingScaleX = t < 0.35 ? 0.92 : 1.12;
    } else if (arch.swingStyle === 'ranged_staff') {
      // Staff: lift aloft then thrust forward releasing arcane energy
      const castArc = t < 0.3 ? Phaser.Math.Linear(0, -0.45, t / 0.3) : Phaser.Math.Linear(-0.45, 0.25, (t - 0.3) / 0.7);
      swAngle = this.lockedAngle + castArc * (host.visual.flipX ? -1 : 1);
      reach = arch.holdReach + (t > 0.35 ? 5 : 0);
      swingScaleX = isFinisher ? 1.2 : 1.08;
    } else if (arch.swingStyle === 'flurry') {
      // Gauntlets: rapid alternating piston punches!
      const punch = Math.sin(t * Math.PI) * 14;
      reach = arch.holdReach + punch;
      swAngle = this.lockedAngle + (step.flipArc ? 0.18 : -0.18) * (1 - t);
      swingScaleX = isFinisher ? 1.32 : 1.15;
    } else if (arch.swingStyle === 'whirlwind' && isFinisher) {
      // Battleaxe finisher: full 360° tornado spin!
      swAngle = this.lockedAngle - Math.PI + t * Math.PI * 2;
      reach = arch.holdReach + 4;
      swingScaleX = 1.28;
    } else {
      const easedT =
        arch.swingStyle === 'heavy_cleave' || arch.swingStyle === 'crush'
          ? Math.pow(t, 1.55)
          : arch.swingStyle === 'iaido' || arch.swingStyle === 'reap'
            ? Math.pow(t, 0.56)
            : t;
      const halfArc = Phaser.Math.DegToRad(Math.min(185, step.arcDeg * arch.arcMult) * 0.62);
      const dir = step.flipArc ? 1 : -1;
      swAngle = this.lockedAngle + Phaser.Math.Linear(-halfArc * dir, halfArc * dir, easedT);
    }

    const face = host.visual.flipX ? -1 : 1;
    const mainHand = this.placeBlade(host.sword, hx, 2, swAngle, reach, mainScale, swingScaleX, isFinisher ? 1.12 : 1);
    this.drawArmGrip(host.weaponArmGfx, face * 3, 2, mainHand.x, mainHand.y, true);

    if (host.hasDualBlades()) {
      const halfArc = Phaser.Math.DegToRad(step.arcDeg * 0.6);
      const dir = step.flipArc ? 1 : -1;
      const oppAngle = this.lockedAngle + Phaser.Math.Linear(halfArc * dir, -halfArc * dir, t);
      const offHand = this.placeBlade(host.offSword, -hx, 3, oppAngle, 5, host.getOffBaseScale(), isFinisher ? 1.2 : 1.04, 1);
      this.drawArmGrip(host.weaponArmGfx, -face * 3, 3, offHand.x, offHand.y, false);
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
    const atkElem = host.getMainElement();
    const hitStyle = {
      isHeavy: arch.heavyImpact || isFinisher,
      impactColor: slashColor,
      impactCss: atkElem !== 'physical' ? ELEMENT_META[atkElem].color : arch.colors.css,
      delayedPhantom: wt === 'katana' && isFinisher,
      hitstopMs: arch.heavyImpact && isFinisher ? 72 : undefined,
      element: atkElem,
      damageCategory: arch.damageCategory,
    };

    if (!this.slashFired && this.stateElapsedMs >= activeStart) {
      this.slashFired = true;
      const strikeHand = host.hasDualBlades() && isFinisher && wt !== 'bow' && wt !== 'staff'
        ? 'both'
        : useOff
          ? 'off'
          : 'main';
      EventBus.emit('combat:weapon_strike', { hand: strikeHand, isFinisher });
      const dmg = host.getAttackDamage() * step.damageMult * arch.damageMult;
      const kb = step.knockback * arch.knockbackMult;

      if (wt === 'bow') {
        const muzzleX = cx + Math.cos(this.lockedAngle) * 14;
        const muzzleY = cy + Math.sin(this.lockedAngle) * 14;
        const spreads = isFinisher ? [-0.18, 0, 0.18] : [0];
        for (const off of spreads) {
          this.combat.spawnPlayerProjectile({
            x: muzzleX,
            y: muzzleY,
            angleRad: this.lockedAngle + off,
            speed: isFinisher ? 470 : 420,
            damage: isFinisher ? dmg * 0.72 : dmg,
            textureKey: 'player_arrow',
            tint: slashColor,
            lifetimeMs: 850,
            knockback: kb,
            pierceCount: isFinisher ? 2 : 1,
            piercesShield: true,
            style: hitStyle,
          });
        }
        this.vfx.spawnWeaponSlash({ weaponType: wt, evoStage, x: muzzleX, y: muzzleY, angleRad: this.lockedAngle, range: 26, arcDeg: 70, flip: step.flipArc, isFinisher, customColor: slashColor });
      } else if (wt === 'staff') {
        const muzzleX = cx + Math.cos(this.lockedAngle) * 16;
        const muzzleY = cy + Math.sin(this.lockedAngle) * 16;
        const spreads = isFinisher ? [-0.22, 0, 0.22] : [0];
        for (const off of spreads) {
          this.combat.spawnPlayerProjectile({
            x: muzzleX,
            y: muzzleY,
            angleRad: this.lockedAngle + off,
            speed: isFinisher ? 360 : 330,
            damage: isFinisher ? dmg * 0.75 : dmg,
            textureKey: 'player_magic_bolt',
            tint: slashColor,
            lifetimeMs: 920,
            knockback: kb,
            aoeRadius: isFinisher ? 52 : 36,
            piercesShield: true,
            breaksShield: isFinisher,
            isMagicBolt: true,
            style: hitStyle,
          });
        }
        this.vfx.spawnWeaponSlash({ weaponType: wt, evoStage, x: muzzleX, y: muzzleY, angleRad: this.lockedAngle, range: 30, arcDeg: 90, flip: step.flipArc, isFinisher, customColor: slashColor });
      } else {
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
      }

      if ((wt === 'greatsword' || wt === 'battleaxe' || wt === 'warhammer' || wt === 'gauntlets') && isFinisher) {
        AudioManager.playHeavySlam();
      }
      if (host.hasDualBlades() && isFinisher && wt !== 'bow' && wt !== 'staff') {
        this.vfx.spawnSlashArc(cx, cy, this.lockedAngle, effRange * 0.96, effArc, !step.flipArc, true, this.getSlashColor(host, true), host.getUpgradeGlowTier());
      }
    }

    if (wt !== 'bow' && wt !== 'staff' && this.stateElapsedMs >= activeStart && this.stateElapsedMs <= activeEnd) {
      const dmg = host.getAttackDamage() * step.damageMult * arch.damageMult;
      const kb = step.knockback * arch.knockbackMult;
      const breaksShield = isFinisher && arch.finisherBreaksShield;
      const piercesShield = arch.piercesShield || breaksShield;

      if ((wt === 'battleaxe' || wt === 'warhammer') && isFinisher) {
        const rad = wt === 'warhammer' ? effRange * 1.12 : effRange * 1.04;
        const hitX = wt === 'warhammer' ? cx + Math.cos(this.lockedAngle) * (effRange * 0.55) : cx;
        const hitY = wt === 'warhammer' ? cy + Math.sin(this.lockedAngle) * (effRange * 0.55) : cy;
        this.combat.performCircleHit(hitX, hitY, rad, dmg, kb, true, this.hitIds, host.getEnemies(), true, true, hitStyle);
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
    const mainHand = this.placeBlade(host.sword, hx, 2, host.visual.flipX ? Math.PI * 0.72 : -Math.PI * 0.28, 3, host.getMainBaseScale(), 1.1, 1.1);
    this.drawArmGrip(host.weaponArmGfx, host.visual.flipX ? -3 : 3, 2, mainHand.x, mainHand.y, true);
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
