import Phaser from 'phaser';
import { AudioManager } from '../audio/AudioManager';
import type { CombatSystem } from '../combat/CombatSystem';
import type { VfxManager } from '../combat/VfxManager';
import { TEXTURE_KEYS, TILE_SIZE, type Boss2State } from '../config/constants';
import { ENEMY_BALANCE } from '../config/enemyBalance';
import { EventBus } from '../core/EventBus';
import { t } from '../core/I18n';
import { StateMachine } from '../core/StateMachine';
import { getBossThemeForFloor, type BossArenaThemeConfig } from '../world/BossArenaThemes';
import { EnemyBase } from './EnemyBase';
import type { Player } from './Player';

export class BossFloor2 extends EnemyBase {
  private readonly fsm: StateMachine<Boss2State, BossFloor2>;
  private readonly scaleFactor: number;
  private readonly phase2Aura: Phaser.GameObjects.Graphics;
  private readonly blastTimers: Phaser.Time.TimerEvent[] = [];
  private readonly theme: BossArenaThemeConfig;
  private readonly resolvedTextureKey: string;

  private phase2 = false;
  private timerMs = 950;
  private aimAngle = 0;
  private leapTargetX = 0;
  private leapTargetY = 0;
  private attackIdx = 0;
  private subCount = 0;
  private spiralOffset = 0;
  private pulseClock = 0;
  private activePlayer?: Player;
  private activeCombat?: CombatSystem;
  private activeVfx?: VfxManager;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    hpScale: number,
    onDeath: (enemy: EnemyBase) => void,
    atkScale = hpScale,
    theme: BossArenaThemeConfig = getBossThemeForFloor(2),
  ) {
    const cfg = ENEMY_BALANCE.bossFloor2;
    const texKey = scene.textures.exists(theme.bossTextureKey) ? theme.bossTextureKey : TEXTURE_KEYS.bossGleamEyes;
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
    this.fsm = new StateMachine<Boss2State, BossFloor2>(this);
    this.setupStates();
    this.fsm.transition('CHASE');
    this.emitBossStats(true);
  }

  private spd(): number { return this.phase2 ? ENEMY_BALANCE.bossFloor2.phase2SpeedMult : 1; }
  private dmg(base: number): number { return Math.round(base * this.scaleFactor); }

  private setupStates(): void {
    const cfg = ENEMY_BALANCE.bossFloor2;
    this.fsm
      .addState('CHASE', {
        onEnter: () => { this.timerMs = 950 / this.spd(); },
        onUpdate: (_c, dt) => {
          const p = this.activePlayer;
          if (!p || p.isDead) { this.body.setVelocity(0, 0); return; }
          const dx = p.hitboxCenterX - this.hitboxCenterX;
          const dy = p.hitboxCenterY - this.hitboxCenterY;
          const dist = Math.hypot(dx, dy) || 1;
          this.visual.setFlipX(dx < 0);
          const s = cfg.speed * this.spd();
          this.body.setVelocity((dx / dist) * s, (dy / dist) * s);
          if ((this.timerMs -= dt) <= 0) {
            this.body.setVelocity(0, 0);
            this.aimAngle = Math.atan2(dy, dx);
            this.pickNextAttack();
          }
        },
      })
      .addState('SWEEP_WIND', {
        onEnter: () => {
          this.timerMs = cfg.sweep.windupMs / this.spd();
          this.activeVfx?.spawnSectorTelegraph(this.hitboxCenterX, this.hitboxCenterY, this.aimAngle, cfg.sweep.range, cfg.sweep.arcDeg, this.timerMs);
          AudioManager.playBossTelegraph();
        },
        onUpdate: (_c, dt) => {
          if ((this.timerMs -= dt) <= 0) {
            this.doSweep(false);
            this.fsm.transition('SWEEP_2');
          }
        },
      })
      .addState('SWEEP_2', {
        onEnter: () => { this.timerMs = cfg.sweep.secondDelayMs / this.spd(); },
        onUpdate: (_c, dt) => {
          if ((this.timerMs -= dt) <= 0) {
            const p = this.activePlayer;
            if (p) this.aimAngle = Math.atan2(p.hitboxCenterY - this.hitboxCenterY, p.hitboxCenterX - this.hitboxCenterX);
            this.doSweep(true);
            this.timerMs = cfg.sweep.recoverMs / this.spd();
            this.fsm.transition('RECOVER');
          }
        },
      })
      .addState('BREATH_WIND', {
        onEnter: () => {
          this.timerMs = cfg.flameBreath.windupMs / this.spd();
          this.activeVfx?.spawnSectorTelegraph(this.hitboxCenterX, this.hitboxCenterY, this.aimAngle, cfg.flameBreath.range, cfg.flameBreath.spreadDeg, this.timerMs, 0x38bdf8);
          AudioManager.playBossTelegraph();
        },
        onUpdate: (_c, dt) => {
          if ((this.timerMs -= dt) <= 0) this.fsm.transition('BREATH_FIRE');
        },
      })
      .addState('BREATH_FIRE', {
        onEnter: () => { this.subCount = cfg.flameBreath.waves; this.timerMs = 0; },
        onUpdate: (_c, dt) => {
          if ((this.timerMs -= dt) <= 0) {
            this.fireBlueFlameWave();
            this.subCount -= 1;
            if (this.subCount <= 0) {
              this.timerMs = cfg.flameBreath.recoverMs / this.spd();
              this.fsm.transition('RECOVER');
            } else {
              this.timerMs = cfg.flameBreath.waveIntervalMs / this.spd();
            }
          }
        },
      })
      .addState('LEAP_WIND', {
        onEnter: () => {
          const p = this.activePlayer!;
          this.leapTargetX = p.hitboxCenterX;
          this.leapTargetY = p.hitboxCenterY;
          this.timerMs = cfg.leapCrush.windupMs / this.spd();
          // Gold Perilous Attack: cannot be deflected or blocked — player must dash
          this.activeVfx?.spawnGroundTelegraph(this.leapTargetX, this.leapTargetY, cfg.leapCrush.radius, this.timerMs, 0xfacc15);
          this.activeVfx?.spawnShockwave(this.hitboxCenterX, this.hitboxCenterY, 3.0, 0xfacc15, 280, 14);
          this.activeVfx?.spawnTextPopup(this.hitboxCenterX, this.y - 34, '⚠ CHIÊU VÀNG • NÉ!', '#facc15');
          AudioManager.playBossTelegraph();
        },
        onUpdate: (_c, dt) => {
          if ((this.timerMs -= dt) <= 0) this.fsm.transition('LEAP_AIR');
        },
      })
      .addState('LEAP_AIR', {
        onEnter: () => {
          this.timerMs = cfg.leapCrush.airMs / this.spd();
          const sec = Math.max(0.1, this.timerMs / 1000);
          this.body.setVelocity((this.leapTargetX - this.hitboxCenterX) / sec, (this.leapTargetY - this.hitboxCenterY) / sec);
          this.visual.setScale(1.22);
        },
        onExit: () => this.visual.setScale(1),
        onUpdate: (_c, dt) => {
          if ((this.timerMs -= dt) <= 0) {
            this.executeLeapCrush();
            this.timerMs = cfg.leapCrush.recoverMs / this.spd();
            this.fsm.transition('RECOVER');
          }
        },
      })
      .addState('ERUPTIONS', {
        onEnter: () => { this.subCount = cfg.eruptions.count; this.timerMs = 0; },
        onUpdate: (_c, dt) => {
          if ((this.timerMs -= dt) <= 0) {
            this.scheduleEruption();
            this.subCount -= 1;
            if (this.subCount <= 0) {
              this.timerMs = cfg.eruptions.recoverMs / this.spd();
              this.fsm.transition('RECOVER');
            } else {
              this.timerMs = cfg.eruptions.intervalMs / this.spd();
            }
          }
        },
      })
      .addState('BLINK_MIRAGE', {
        onEnter: () => {
          const p = this.activePlayer;
          this.body.setVelocity(0, 0);
          if (p) {
            this.activeVfx?.spawnAfterimage(this.x, this.y, this.resolvedTextureKey, this.visual.flipX, this.theme.accentColor);
            const flankAngle = this.aimAngle + (this.attackIdx % 2 === 0 ? Math.PI * 0.65 : -Math.PI * 0.65);
            const bounds = this.scene.physics.world.bounds;
            const pad = TILE_SIZE * 2.4;
            this.setPosition(
              Phaser.Math.Clamp(p.hitboxCenterX + Math.cos(flankAngle) * 118, pad, bounds.width - pad),
              Phaser.Math.Clamp(p.hitboxCenterY + Math.sin(flankAngle) * 118, pad, bounds.height - pad),
            );
            this.aimAngle = Math.atan2(p.hitboxCenterY - this.hitboxCenterY, p.hitboxCenterX - this.hitboxCenterX);
            this.visual.setFlipX(Math.cos(this.aimAngle) < 0);
            this.activeVfx?.spawnShockwave(this.hitboxCenterX, this.hitboxCenterY, 2.4, this.theme.accentColor, 240, 12);
          }
          this.timerMs = 340 / this.spd();
          AudioManager.playBossTelegraph();
        },
        onUpdate: (_c, dt) => {
          if ((this.timerMs -= dt) <= 0) {
            const p = this.activePlayer;
            if (p) this.aimAngle = Math.atan2(p.hitboxCenterY - this.hitboxCenterY, p.hitboxCenterX - this.hitboxCenterX);
            for (const offset of [-0.26, 0, 0.26]) {
              this.activeCombat?.spawnEnemyBullet(this.hitboxCenterX, this.hitboxCenterY, this.aimAngle + offset, 210, this.dmg(cfg.flameBreath.bulletDamage), TEXTURE_KEYS.blueFlame);
            }
            this.timerMs = 460 / this.spd();
            this.fsm.transition('RECOVER');
          }
        },
      })
      .addState('SPIRAL_BARRAGE', {
        onEnter: () => {
          this.body.setVelocity(0, 0);
          this.subCount = this.phase2 ? 4 : 3;
          this.spiralOffset = 0;
          this.timerMs = 260 / this.spd();
          this.activeVfx?.spawnShockwave(this.hitboxCenterX, this.hitboxCenterY, 2.8, this.theme.accentColor, 260, 14);
          AudioManager.playBossTelegraph();
        },
        onUpdate: (_c, dt) => {
          if ((this.timerMs -= dt) <= 0) {
            const bolts = 6;
            for (let i = 0; i < bolts; i += 1) {
              const ang = this.spiralOffset + (Math.PI * 2 * i) / bolts;
              this.activeCombat?.spawnEnemyBullet(this.hitboxCenterX, this.hitboxCenterY, ang, 175, this.dmg(cfg.flameBreath.bulletDamage), TEXTURE_KEYS.blueFlame);
            }
            this.spiralOffset += 0.38;
            this.subCount -= 1;
            if (this.subCount <= 0) {
              this.timerMs = cfg.flameBreath.recoverMs / this.spd();
              this.fsm.transition('RECOVER');
            } else {
              this.timerMs = 310 / this.spd();
            }
          }
        },
      })
      .addState('RECOVER', {
        onEnter: () => { this.body.setVelocity(0, 0); },
        onUpdate: (_c, dt) => { if ((this.timerMs -= dt) <= 0) this.fsm.transition('CHASE'); },
      });
  }

  private pickNextAttack(): void {
    const cycle = this.phase2 ? 6 : 5;
    const mod = this.attackIdx % cycle;
    this.attackIdx += 1;
    if (mod === 0) this.fsm.transition('SWEEP_WIND');
    else if (mod === 1) this.fsm.transition('BLINK_MIRAGE');
    else if (mod === 2) this.fsm.transition('BREATH_WIND');
    else if (mod === 3) this.fsm.transition('SPIRAL_BARRAGE');
    else if (mod === 4) this.fsm.transition('LEAP_WIND');
    else this.fsm.transition('ERUPTIONS');
  }

  private doSweep(flip: boolean): void {
    const p = this.activePlayer;
    const s = ENEMY_BALANCE.bossFloor2.sweep;
    this.activeVfx?.spawnSlashArc(this.hitboxCenterX, this.hitboxCenterY, this.aimAngle, s.range, s.arcDeg, flip, true, 0x38bdf8);
    this.activeVfx?.shakeCamera(120, 0.006);
    AudioManager.playSlash(flip ? 2 : 0);
    if (!p) return;
    const dx = p.hitboxCenterX - this.hitboxCenterX;
    const dy = p.hitboxCenterY - this.hitboxCenterY;
    if (Math.hypot(dx, dy) <= s.range + 10 && Math.abs(Phaser.Math.Angle.Wrap(Math.atan2(dy, dx) - this.aimAngle)) <= Phaser.Math.DegToRad(s.arcDeg / 2)) {
      p.takeDamage(this.dmg(s.damage), this.hitboxCenterX, this.hitboxCenterY, this);
    }
  }

  private fireBlueFlameWave(): void {
    const f = ENEMY_BALANCE.bossFloor2.flameBreath;
    const half = Phaser.Math.DegToRad(f.spreadDeg / 2);
    for (let i = 0; i < f.bulletsPerWave; i += 1) {
      const t = f.bulletsPerWave > 1 ? i / (f.bulletsPerWave - 1) : 0.5;
      const ang = this.aimAngle - half + t * half * 2;
      this.activeCombat?.spawnEnemyBullet(this.hitboxCenterX, this.hitboxCenterY, ang, f.bulletSpeed, this.dmg(f.bulletDamage), TEXTURE_KEYS.blueFlame);
    }
  }

  private executeLeapCrush(): void {
    const lc = ENEMY_BALANCE.bossFloor2.leapCrush;
    this.body.setVelocity(0, 0);
    this.activeVfx?.spawnShatter(this.hitboxCenterX, this.hitboxCenterY, 16);
    this.activeVfx?.shakeCamera(200, 0.01);
    const p = this.activePlayer;
    if (p && Math.hypot(p.hitboxCenterX - this.hitboxCenterX, p.hitboxCenterY - this.hitboxCenterY) <= lc.radius) {
      p.takeDamage(this.dmg(lc.damage), this.hitboxCenterX, this.hitboxCenterY, this, true);
    }
  }

  private scheduleEruption(): void {
    const p = this.activePlayer;
    if (!p) return;
    const e = ENEMY_BALANCE.bossFloor2.eruptions;
    const tx = p.hitboxCenterX;
    const ty = p.hitboxCenterY;
    this.activeVfx?.spawnGroundTelegraph(tx, ty, e.radius, e.warnMs);
    AudioManager.playBossTelegraph();
    const timer = this.scene.time.delayedCall(e.warnMs, () => {
      if (!this.isAlive || !this.activePlayer || this.activePlayer.isDead) return;
      this.activeVfx?.spawnShatter(tx, ty, 12);
      this.activeVfx?.shakeCamera(130, 0.007);
      if (Math.hypot(this.activePlayer.hitboxCenterX - tx, this.activePlayer.hitboxCenterY - ty) <= e.radius) {
        this.activePlayer.takeDamage(this.dmg(e.damage), tx, ty, this);
      }
    });
    this.blastTimers.push(timer);
  }

  takeDamage(amount: number, kbX: number, kbY: number, hitCadenceMs?: number): number {
    const applied = super.takeDamage(amount, kbX * 0.15, kbY * 0.15, hitCadenceMs);
    if (!this.phase2 && this.isAlive && this.hp / this.maxHp <= ENEMY_BALANCE.bossFloor2.phase2Threshold) {
      this.phase2 = true;
      this.restingTint = this.theme.phase2Tint;
      if (!this.isStaggered) this.animator.setBaseTint(this.restingTint);
      this.phase2Aura.setVisible(true);
      this.activeVfx?.shakeCamera(240, 0.011);
      const p = this.activePlayer;
      if (p && Math.hypot(p.hitboxCenterX - this.hitboxCenterX, p.hitboxCenterY - this.hitboxCenterY) <= ENEMY_BALANCE.bossFloor2.eruptions.roarRadius) {
        p.takeDamage(this.dmg(10), this.hitboxCenterX, this.hitboxCenterY, this);
      }
      this.activeVfx?.spawnShockwave(this.hitboxCenterX, this.hitboxCenterY, 4.2, this.theme.accentColor, 360, 16);
      EventBus.emit('ui:toast', { message: t('boss.enraged', { name: this.theme.bossNameVi }), color: '#60a5fa' });
    }
    this.emitBossStats(this.isAlive);
    return applied;
  }

  protected updateAI(deltaMs: number, player: Player, combat: CombatSystem, vfx: VfxManager): void {
    this.activePlayer = player;
    this.activeCombat = combat;
    this.activeVfx = vfx;
    if (player.isDead) { this.body.setVelocity(0, 0); return; }
    this.fsm.update(deltaMs);

    if (this.phase2) {
      this.pulseClock += deltaMs * 0.012;
      const color = Math.sin(this.pulseClock) > 0 ? 0x38bdf8 : 0xff2a54;
      this.phase2Aura.clear().setPosition(this.hitboxCenterX, this.hitboxCenterY);
      this.phase2Aura.lineStyle(2.5, color, 0.78).strokeCircle(0, 0, 30 + Math.sin(this.pulseClock) * 3);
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
    for (const t of this.blastTimers) t.remove(false);
    this.blastTimers.length = 0;
    this.phase2Aura.destroy();
    super.destroy(fromScene);
  }
}
