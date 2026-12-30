import Phaser from 'phaser';
import { AudioManager } from '../audio/AudioManager';
import type { CombatSystem } from '../combat/CombatSystem';
import type { VfxManager } from '../combat/VfxManager';
import { ENEMY_BALANCE } from '../config/enemyBalance';
import { TEXTURE_KEYS, type BossState } from '../config/constants';
import { EventBus } from '../core/EventBus';
import { t } from '../core/I18n';
import { StateMachine } from '../core/StateMachine';
import { EnemyBase } from './EnemyBase';
import type { Player } from './Player';

export class BossFloor1 extends EnemyBase {
  private readonly fsm: StateMachine<BossState, BossFloor1>;
  private readonly scaleFactor: number;
  private readonly phase2Aura: Phaser.GameObjects.Graphics;

  private phase2 = false;
  private stateTimerMs = 0;
  private aimAngle = 0;
  private targetX = 0;
  private targetY = 0;
  private attackCounter = 0;
  private dashHitsRemaining = 0;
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
  ) {
    const cfg = ENEMY_BALANCE.bossFloor1;
    super(
      scene,
      x,
      y,
      {
        textureKey: TEXTURE_KEYS.bossFloor1,
        maxHp: Math.round(cfg.maxHp * hpScale),
        hitboxWidth: cfg.hitboxWidth,
        hitboxHeight: cfg.hitboxHeight,
        showMiniHpBar: false,
        isBoss: true,
        monsterTag: 'boss_iron_fang',
      },
      onDeath,
    );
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
          this.activeVfx?.spawnSectorTelegraph(this.hitboxCenterX, this.hitboxCenterY, this.aimAngle, cfg.cleave.range, cfg.cleave.arcDeg, this.stateTimerMs);
          AudioManager.playBossTelegraph();
        },
        onUpdate: (_c, dt) => { if ((this.stateTimerMs -= dt) <= 0) this.fsm.transition('CLEAVE_STRIKE'); },
      })
      .addState('CLEAVE_STRIKE', {
        onEnter: () => {
          this.activeVfx?.spawnSlashArc(this.hitboxCenterX, this.hitboxCenterY, this.aimAngle, cfg.cleave.range, cfg.cleave.arcDeg, false, true);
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
      .addState('LEAP_WINDUP', {
        onEnter: () => {
          const p = this.activePlayer!;
          this.targetX = p.hitboxCenterX;
          this.targetY = p.hitboxCenterY;
          this.body.setVelocity(0, 0);
          this.stateTimerMs = cfg.leapSlam.windupMs / this.spd();
          this.activeVfx?.spawnGroundTelegraph(this.targetX, this.targetY, cfg.leapSlam.slamRadius, this.stateTimerMs);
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
          this.activeVfx?.spawnAfterimage(this.x, this.y, TEXTURE_KEYS.bossFloor1, this.visual.flipX, 0xe63946);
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
    const cycle = this.phase2 ? this.attackCounter % 3 : this.attackCounter % 2;
    this.attackCounter += 1;
    if (cycle === 0) this.fsm.transition('CLEAVE_WINDUP');
    else if (cycle === 1) this.fsm.transition('LEAP_WINDUP');
    else {
      this.dashHitsRemaining = 2;
      this.fsm.transition('DOUBLE_DASH_WINDUP');
    }
  }

  private executeLeapImpact(): void {
    const cfg = ENEMY_BALANCE.bossFloor1.leapSlam;
    this.body.setVelocity(0, 0);
    this.activeVfx?.shakeCamera(180, 0.009);
    const p = this.activePlayer!;
    if (Math.hypot(p.hitboxCenterX - this.hitboxCenterX, p.hitboxCenterY - this.hitboxCenterY) <= cfg.slamRadius) {
      p.takeDamage(this.dmg(cfg.damage), this.hitboxCenterX, this.hitboxCenterY, this);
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

  takeDamage(amount: number, kbX: number, kbY: number): number {
    // Boss resists most knockback
    const applied = super.takeDamage(amount, kbX * 0.2, kbY * 0.2);
    if (!this.phase2 && this.isAlive && this.hp / this.maxHp <= ENEMY_BALANCE.bossFloor1.phase2Threshold) {
      this.phase2 = true;
      this.restingTint = 0xff6b81;
      if (!this.isStaggered) {
        this.animator.setBaseTint(0xff6b81);
      }
      this.phase2Aura.setVisible(true);
      this.activeVfx?.shakeCamera(200, 0.008);
      this.activeVfx?.spawnShockwave(this.hitboxCenterX, this.hitboxCenterY, 3.8, 0xff2a54, 340, 16);
      EventBus.emit('ui:toast', { message: t('boss.enraged', { name: ENEMY_BALANCE.bossFloor1.name }), color: '#ff4d6d' });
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
      this.phase2Aura.lineStyle(2.5, 0xff2a54, 0.65 + Math.sin(this.pulseClock) * 0.25);
      this.phase2Aura.strokeCircle(0, 0, 28 + Math.sin(this.pulseClock) * 3);
    }
  }

  private emitBossStats(visible: boolean): void {
    EventBus.emit('boss:stats', {
      visible,
      name: ENEMY_BALANCE.bossFloor1.name,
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
