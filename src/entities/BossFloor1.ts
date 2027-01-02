import Phaser from 'phaser';
import { AudioManager } from '../audio/AudioManager';
import type { CombatSystem } from '../combat/CombatSystem';
import type { VfxManager } from '../combat/VfxManager';
import { ENEMY_BALANCE } from '../config/enemyBalance';
import { TEXTURE_KEYS, TILE_SIZE, type BossState } from '../config/constants';
import { EventBus } from '../core/EventBus';
import { t } from '../core/I18n';
import { StateMachine } from '../core/StateMachine';
import { getBossThemeForFloor, type BossArenaThemeConfig } from '../world/BossArenaThemes';
import { EnemyBase } from './EnemyBase';
import type { Player } from './Player';

export class BossFloor1 extends EnemyBase {
  private readonly fsm: StateMachine<BossState, BossFloor1>;
  private readonly scaleFactor: number;
  private readonly phase2Aura: Phaser.GameObjects.Graphics;
  private readonly theme: BossArenaThemeConfig;
  private readonly resolvedTextureKey: string;

  private phase2 = false;
  private stateTimerMs = 0;
  private aimAngle = 0;
  private targetX = 0;
  private targetY = 0;
  private attackCounter = 0;
  private dashHitsRemaining = 0;
  private comboHitsRemaining = 0;
  private hitThisDash = false;
  private pulseClock = 0;
  private activeCombat?: CombatSystem;
  private activeVfx?: VfxManager;
  private activePlayer?: Player;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    hpScale: number,
    onDeath: (enemy: EnemyBase) => void,
    atkScale = hpScale,
    theme: BossArenaThemeConfig = getBossThemeForFloor(1),
  ) {
    const cfg = ENEMY_BALANCE.bossFloor1;
    const texKey = scene.textures.exists(theme.bossTextureKey) ? theme.bossTextureKey : TEXTURE_KEYS.bossFloor1;
    super(
      scene,
      x,
      y,
      {
        textureKey: texKey,
        maxHp: Math.round(cfg.maxHp * hpScale),
        hitboxWidth: cfg.hitboxWidth,
        hitboxHeight: cfg.hitboxHeight,
        showMiniHpBar: false,
        isBoss: true,
        monsterTag: theme.monsterTag,
      },
      onDeath,
    );
    this.theme = theme;
    this.resolvedTextureKey = texKey;
    this.scaleFactor = atkScale;
    this.phase2Aura = scene.add.graphics().setDepth(this.depth - 1).setVisible(false);
    this.fsm = new StateMachine<BossState, BossFloor1>(this);
    this.setupStates();
    this.fsm.transition('CHASE');
    this.emitBossStats(true);
  }

  private spd(): number {
    return this.phase2 ? ENEMY_BALANCE.bossFloor1.phase2SpeedMult : 1;
  }

  private dmg(base: number): number {
    return Math.round(base * this.scaleFactor);
  }

  private setupStates(): void {
    const cfg = ENEMY_BALANCE.bossFloor1;
    this.fsm
      .addState('CHASE', {
        onEnter: () => {
          this.stateTimerMs = 1100 / this.spd();
        },
        onUpdate: (_c, dt) => {
          const p = this.activePlayer;
          if (!p || p.isDead) {
            this.body.setVelocity(0, 0);
            return;
          }
          const dx = p.hitboxCenterX - this.hitboxCenterX;
          const dy = p.hitboxCenterY - this.hitboxCenterY;
          const dist = Math.hypot(dx, dy) || 1;
          this.visual.setFlipX(dx < 0);
          const moveSpeed = cfg.speed * this.spd();
          this.body.setVelocity((dx / dist) * moveSpeed, (dy / dist) * moveSpeed);
          this.stateTimerMs -= dt;
          if (this.stateTimerMs <= 0 || dist <= cfg.chaseDecisionRange * 0.72) {
            this.chooseNextAttack(dist);
          }
        },
      })
      .addState('CLEAVE_WINDUP', {
        onEnter: () => {
          const p = this.activePlayer!;
          this.aimAngle = Math.atan2(p.hitboxCenterY - this.hitboxCenterY, p.hitboxCenterX - this.hitboxCenterX);
          this.visual.setFlipX(Math.cos(this.aimAngle) < 0);
          this.body.setVelocity(0, 0);
          this.stateTimerMs = cfg.cleave.windupMs / this.spd();
          this.activeVfx?.spawnSectorTelegraph(this.hitboxCenterX, this.hitboxCenterY, this.aimAngle, cfg.cleave.range, cfg.cleave.arcDeg, this.stateTimerMs, this.theme.accentColor);
          AudioManager.playBossTelegraph();
        },
        onUpdate: (_c, dt) => { if ((this.stateTimerMs -= dt) <= 0) this.fsm.transition('CLEAVE_STRIKE'); },
      })
      .addState('CLEAVE_STRIKE', {
        onEnter: () => {
          this.activeVfx?.spawnSlashArc(this.hitboxCenterX, this.hitboxCenterY, this.aimAngle, cfg.cleave.range, cfg.cleave.arcDeg, false, true, this.theme.accentColor);
          this.activeVfx?.shakeCamera(110, 0.005);
          const p = this.activePlayer!;
          const dx = p.hitboxCenterX - this.hitboxCenterX;
          const dy = p.hitboxCenterY - this.hitboxCenterY;
          if (Math.hypot(dx, dy) <= cfg.cleave.range + 10 && Math.abs(Phaser.Math.Angle.Wrap(Math.atan2(dy, dx) - this.aimAngle)) <= Phaser.Math.DegToRad(cfg.cleave.arcDeg / 2)) {
            p.takeDamage(this.dmg(cfg.cleave.damage), this.hitboxCenterX, this.hitboxCenterY, this);
          }
          this.stateTimerMs = cfg.cleave.recoverMs / this.spd();
        },
        onUpdate: (_c, dt) => { if ((this.stateTimerMs -= dt) <= 0) this.fsm.transition('CHASE'); },
      })
      .addState('DELAYED_COMBO_WINDUP', {
        onEnter: () => {
          const p = this.activePlayer!;
          this.aimAngle = Math.atan2(p.hitboxCenterY - this.hitboxCenterY, p.hitboxCenterX - this.hitboxCenterX);
          this.visual.setFlipX(Math.cos(this.aimAngle) < 0);
          this.body.setVelocity(0, 0);
          this.comboHitsRemaining = this.phase2 ? 3 : 2;
          this.stateTimerMs = (cfg.cleave.windupMs * 1.38) / this.spd();
          this.activeVfx?.spawnSectorTelegraph(this.hitboxCenterX, this.hitboxCenterY, this.aimAngle, cfg.cleave.range + 14, cfg.cleave.arcDeg + 18, this.stateTimerMs, this.theme.accentColor);
          this.activeVfx?.spawnShockwave(this.hitboxCenterX, this.hitboxCenterY, 2.2, this.theme.accentColor, 260, 12);
          AudioManager.playBossTelegraph();
        },
        onUpdate: (_c, dt) => {
          const p = this.activePlayer;
          if (p && this.stateTimerMs > 180) {
            this.aimAngle = Math.atan2(p.hitboxCenterY - this.hitboxCenterY, p.hitboxCenterX - this.hitboxCenterX);
            this.visual.setFlipX(Math.cos(this.aimAngle) < 0);
          }
          if ((this.stateTimerMs -= dt) <= 0) this.fsm.transition('DELAYED_COMBO_STRIKE');
        },
      })
      .addState('DELAYED_COMBO_STRIKE', {
        onEnter: () => {
          const p = this.activePlayer!;
          this.aimAngle = Math.atan2(p.hitboxCenterY - this.hitboxCenterY, p.hitboxCenterX - this.hitboxCenterX);
          this.visual.setFlipX(Math.cos(this.aimAngle) < 0);
          const flip = this.comboHitsRemaining % 2 === 0;
          this.body.setVelocity(Math.cos(this.aimAngle) * 140, Math.sin(this.aimAngle) * 140);
          this.activeVfx?.spawnSlashArc(this.hitboxCenterX, this.hitboxCenterY, this.aimAngle, cfg.cleave.range + 14, cfg.cleave.arcDeg + 18, flip, true, this.theme.accentColor);
          this.activeVfx?.shakeCamera(115, 0.006);
          AudioManager.playSlash(flip ? 2 : 0);
          const dx = p.hitboxCenterX - this.hitboxCenterX;
          const dy = p.hitboxCenterY - this.hitboxCenterY;
          if (Math.hypot(dx, dy) <= cfg.cleave.range + 22 && Math.abs(Phaser.Math.Angle.Wrap(Math.atan2(dy, dx) - this.aimAngle)) <= Phaser.Math.DegToRad((cfg.cleave.arcDeg + 20) / 2)) {
            p.takeDamage(this.dmg(cfg.cleave.damage * 0.92), this.hitboxCenterX, this.hitboxCenterY, this);
          }
          this.comboHitsRemaining -= 1;
          this.stateTimerMs = this.comboHitsRemaining > 0 ? 250 / this.spd() : cfg.cleave.recoverMs / this.spd();
        },
        onUpdate: (_c, dt) => {
          this.body.setVelocity(this.body.velocity.x * 0.85, this.body.velocity.y * 0.85);
          if ((this.stateTimerMs -= dt) <= 0) {
            if (this.comboHitsRemaining > 0) this.fsm.transition('DELAYED_COMBO_STRIKE', true);
            else this.fsm.transition('CHASE');
          }
        },
      })
      .addState('FEINT_BLINK_WINDUP', {
        onEnter: () => {
          const p = this.activePlayer!;
          this.aimAngle = Math.atan2(p.hitboxCenterY - this.hitboxCenterY, p.hitboxCenterX - this.hitboxCenterX);
          this.visual.setFlipX(Math.cos(this.aimAngle) < 0);
          this.body.setVelocity(0, 0);
          this.stateTimerMs = 340 / this.spd();
          this.activeVfx?.spawnSectorTelegraph(this.hitboxCenterX, this.hitboxCenterY, this.aimAngle, cfg.cleave.range * 0.85, 70, this.stateTimerMs, 0xfacc15);
          AudioManager.playBossTelegraph();
        },
        onUpdate: (_c, dt) => {
          if ((this.stateTimerMs -= dt) <= 0) {
            const p = this.activePlayer;
            if (p) {
              this.activeVfx?.spawnAfterimage(this.x, this.y, this.resolvedTextureKey, this.visual.flipX, this.theme.accentColor);
              const bounds = this.scene.physics.world.bounds;
              const pad = TILE_SIZE * 2.2;
              const behindX = Phaser.Math.Clamp(p.hitboxCenterX - Math.cos(this.aimAngle) * 66, pad, bounds.width - pad);
              const behindY = Phaser.Math.Clamp(p.hitboxCenterY - Math.sin(this.aimAngle) * 66, pad, bounds.height - pad);
              this.setPosition(behindX, behindY);
              this.aimAngle = Math.atan2(p.hitboxCenterY - this.hitboxCenterY, p.hitboxCenterX - this.hitboxCenterX);
              this.visual.setFlipX(Math.cos(this.aimAngle) < 0);
              this.activeVfx?.spawnShockwave(this.hitboxCenterX, this.hitboxCenterY, 2.0, this.theme.accentColor, 200, 10);
            }
            this.fsm.transition('FEINT_BLINK_STRIKE');
          }
        },
      })
      .addState('FEINT_BLINK_STRIKE', {
        onEnter: () => {
          this.body.setVelocity(0, 0);
          this.stateTimerMs = 290 / this.spd();
          this.activeVfx?.spawnSectorTelegraph(this.hitboxCenterX, this.hitboxCenterY, this.aimAngle, cfg.cleave.range + 10, cfg.cleave.arcDeg, this.stateTimerMs, this.theme.accentColor);
        },
        onUpdate: (_c, dt) => {
          if ((this.stateTimerMs -= dt) <= 0) {
            this.activeVfx?.spawnSlashArc(this.hitboxCenterX, this.hitboxCenterY, this.aimAngle, cfg.cleave.range + 10, cfg.cleave.arcDeg, true, true, this.theme.accentColor);
            this.activeVfx?.shakeCamera(135, 0.007);
            AudioManager.playSlash(2);
            const p = this.activePlayer;
            if (p) {
              const dx = p.hitboxCenterX - this.hitboxCenterX;
              const dy = p.hitboxCenterY - this.hitboxCenterY;
              if (Math.hypot(dx, dy) <= cfg.cleave.range + 18 && Math.abs(Phaser.Math.Angle.Wrap(Math.atan2(dy, dx) - this.aimAngle)) <= Phaser.Math.DegToRad((cfg.cleave.arcDeg + 14) / 2)) {
                p.takeDamage(this.dmg(cfg.cleave.damage * 1.15), this.hitboxCenterX, this.hitboxCenterY, this);
              }
            }
            this.fsm.transition('RECOVER');
          }
        },
      })
      .addState('LEAP_WINDUP', {
        onEnter: () => {
          const p = this.activePlayer!;
          this.targetX = p.hitboxCenterX;
          this.targetY = p.hitboxCenterY;
          this.body.setVelocity(0, 0);
          this.stateTimerMs = cfg.leapSlam.windupMs / this.spd();
          // Gold Perilous Attack: cannot be deflected or blocked — player must dash
          this.activeVfx?.spawnGroundTelegraph(this.targetX, this.targetY, cfg.leapSlam.slamRadius, this.stateTimerMs, 0xfacc15);
          this.activeVfx?.spawnShockwave(this.hitboxCenterX, this.hitboxCenterY, 2.8, 0xfacc15, 280, 14);
          this.activeVfx?.spawnTextPopup(this.hitboxCenterX, this.y - 34, '⚠ CHIÊU VÀNG • NÉ!', '#facc15');
          AudioManager.playBossTelegraph();
        },
        onUpdate: (_c, dt) => { if ((this.stateTimerMs -= dt) <= 0) this.fsm.transition('LEAP_AIR'); },
      })
      .addState('LEAP_AIR', {
        onEnter: () => {
          this.stateTimerMs = cfg.leapSlam.airMs / this.spd();
          const sec = this.stateTimerMs / 1000;
          this.body.setVelocity((this.targetX - this.hitboxCenterX) / sec, (this.targetY - this.hitboxCenterY) / sec);
          this.visual.setScale(1.18);
        },
        onExit: () => this.visual.setScale(1),
        onUpdate: (_c, dt) => { if ((this.stateTimerMs -= dt) <= 0) { this.executeLeapImpact(); this.fsm.transition('RECOVER'); } },
      })
      .addState('DOUBLE_DASH_WINDUP', {
        onEnter: () => {
          const p = this.activePlayer!;
          this.aimAngle = Math.atan2(p.hitboxCenterY - this.hitboxCenterY, p.hitboxCenterX - this.hitboxCenterX);
          this.visual.setFlipX(Math.cos(this.aimAngle) < 0);
          this.body.setVelocity(0, 0);
          this.stateTimerMs = cfg.doubleDash.windupMs / this.spd();
          const dist = cfg.doubleDash.dashSpeed * (cfg.doubleDash.dashMs / 1000);
          this.activeVfx?.spawnLineTelegraph(
            this.hitboxCenterX,
            this.hitboxCenterY,
            this.hitboxCenterX + Math.cos(this.aimAngle) * dist,
            this.hitboxCenterY + Math.sin(this.aimAngle) * dist,
            26,
            this.stateTimerMs,
            this.theme.accentColor,
          );
          AudioManager.playBossTelegraph();
        },
        onUpdate: (_c, dt) => {
          this.stateTimerMs -= dt;
          if (this.stateTimerMs <= 0) this.fsm.transition('DOUBLE_DASH_STRIKE');
        },
      })
      .addState('DOUBLE_DASH_STRIKE', {
        onEnter: () => {
          this.hitThisDash = false;
          this.stateTimerMs = cfg.doubleDash.dashMs;
          this.body.setVelocity(
            Math.cos(this.aimAngle) * cfg.doubleDash.dashSpeed,
            Math.sin(this.aimAngle) * cfg.doubleDash.dashSpeed,
          );
        },
        onUpdate: (_c, dt) => {
          this.activeVfx?.spawnAfterimage(this.x, this.y, this.resolvedTextureKey, this.visual.flipX, this.theme.accentColor);
          const p = this.activePlayer!;
          const dist = Math.hypot(p.hitboxCenterX - this.hitboxCenterX, p.hitboxCenterY - this.hitboxCenterY);
          if (!this.hitThisDash && dist <= cfg.doubleDash.hitRadius) {
            if (p.takeDamage(this.dmg(cfg.doubleDash.damage), this.hitboxCenterX, this.hitboxCenterY, this)) {
              this.hitThisDash = true;
            }
          }
          this.stateTimerMs -= dt;
          if (this.stateTimerMs <= 0) {
            this.body.setVelocity(0, 0);
            this.dashHitsRemaining -= 1;
            if (this.dashHitsRemaining > 0) this.fsm.transition('DOUBLE_DASH_WINDUP', true);
            else this.fsm.transition('RECOVER');
          }
        },
      })
      .addState('RECOVER', {
        onEnter: () => {
          this.body.setVelocity(0, 0);
          this.stateTimerMs = cfg.leapSlam.recoverMs / this.spd();
        },
        onUpdate: (_c, dt) => {
          this.stateTimerMs -= dt;
          if (this.stateTimerMs <= 0) this.fsm.transition('CHASE');
        },
      });
  }

  private chooseNextAttack(_dist: number): void {
    const cycle = this.phase2 ? this.attackCounter % 5 : this.attackCounter % 4;
    this.attackCounter += 1;
    if (cycle === 0) this.fsm.transition('DELAYED_COMBO_WINDUP');
    else if (cycle === 1) this.fsm.transition('FEINT_BLINK_WINDUP');
    else if (cycle === 2) this.fsm.transition('LEAP_WINDUP');
    else if (cycle === 3) {
      this.dashHitsRemaining = this.phase2 ? 3 : 2;
      this.fsm.transition('DOUBLE_DASH_WINDUP');
    } else {
      this.fsm.transition('CLEAVE_WINDUP');
    }
  }

  private executeLeapImpact(): void {
    const cfg = ENEMY_BALANCE.bossFloor1.leapSlam;
    this.body.setVelocity(0, 0);
    this.activeVfx?.shakeCamera(180, 0.009);
    const p = this.activePlayer!;
    if (Math.hypot(p.hitboxCenterX - this.hitboxCenterX, p.hitboxCenterY - this.hitboxCenterY) <= cfg.slamRadius) {
      p.takeDamage(this.dmg(cfg.damage), this.hitboxCenterX, this.hitboxCenterY, this, true);
    }
    for (let i = 0; i < cfg.bulletCount; i += 1) {
      const ang = (Math.PI * 2 * i) / cfg.bulletCount;
      this.activeCombat?.spawnEnemyBullet(
        this.hitboxCenterX,
        this.hitboxCenterY,
        ang,
        cfg.bulletSpeed,
        this.dmg(cfg.bulletDamage),
      );
    }
  }

  takeDamage(amount: number, kbX: number, kbY: number, hitCadenceMs?: number): number {
    // Boss resists most knockback
    const applied = super.takeDamage(amount, kbX * 0.2, kbY * 0.2, hitCadenceMs);
    if (!this.phase2 && this.isAlive && this.hp / this.maxHp <= ENEMY_BALANCE.bossFloor1.phase2Threshold) {
      this.phase2 = true;
      this.restingTint = this.theme.phase2Tint;
      if (!this.isStaggered) {
        this.animator.setBaseTint(this.theme.phase2Tint);
      }
      this.phase2Aura.setVisible(true);
      this.activeVfx?.shakeCamera(200, 0.008);
      this.activeVfx?.spawnShockwave(this.hitboxCenterX, this.hitboxCenterY, 3.8, this.theme.accentColor, 340, 16);
      EventBus.emit('ui:toast', { message: t('boss.enraged', { name: this.theme.bossNameVi }), color: '#ff4d6d' });
    }
    this.emitBossStats(this.isAlive);
    return applied;
  }

  protected updateAI(deltaMs: number, player: Player, combat: CombatSystem, vfx: VfxManager): void {
    this.activePlayer = player;
    this.activeCombat = combat;
    this.activeVfx = vfx;
    if (player.isDead) {
      this.body.setVelocity(0, 0);
      return;
    }
    this.fsm.update(deltaMs);

    if (this.phase2) {
      this.pulseClock += deltaMs * 0.008;
      this.phase2Aura.clear();
      this.phase2Aura.setPosition(this.hitboxCenterX, this.hitboxCenterY);
      this.phase2Aura.lineStyle(2.5, this.theme.accentColor, 0.65 + Math.sin(this.pulseClock) * 0.25);
      this.phase2Aura.strokeCircle(0, 0, 28 + Math.sin(this.pulseClock) * 3);
    }
  }

  private emitBossStats(visible: boolean): void {
    EventBus.emit('boss:stats', {
      visible,
      name: this.theme.bossNameVi,
      hp: Math.max(0, this.hp),
      maxHp: this.maxHp,
      phase2: this.phase2,
      monsterTag: this.monsterTag,
    });
  }

  destroy(fromScene?: boolean): void {
    this.phase2Aura.destroy();
    super.destroy(fromScene);
  }
}
