import Phaser from 'phaser';
import type { CombatSystem } from '../combat/CombatSystem';
import type { VfxManager } from '../combat/VfxManager';
import { BALANCE } from '../config/balance';
import { DEPTH, TILE_SIZE } from '../config/constants';
import type { MonsterTag } from '../config/elementConfig';
import { capEnemyHitDamage, ENEMY_BALANCE } from '../config/enemyBalance';
import { WORLD_CONFIG } from '../config/worldConfig';
import { EntityAnimator } from './EntityAnimator';
import type { Player } from './Player';

let nextEnemyId = 1;

export type CampAiState = 'PATROL' | 'AGGRO' | 'LEASH_RETURN';

export interface CampHomeConfig {
  homeX: number;
  homeY: number;
  isElite?: boolean;
  onAggro?: (enemy: EnemyBase) => void;
}

export interface EnemyConfig {
  textureKey: string;
  maxHp: number;
  hitboxWidth: number;
  hitboxHeight: number;
  showMiniHpBar?: boolean;
  isBoss?: boolean;
  monsterTag?: MonsterTag;
  camp?: CampHomeConfig;
}

export abstract class EnemyBase extends Phaser.GameObjects.Container {
  declare body: Phaser.Physics.Arcade.Body;
  readonly enemyId: number;
  readonly visual: Phaser.GameObjects.Sprite;
  readonly isElite: boolean;
  readonly isBoss: boolean;
  readonly monsterTag: MonsterTag;

  protected hp: number;
  protected readonly maxHp: number;
  protected isAlive = true;
  protected knockbackVx = 0;
  protected knockbackVy = 0;
  protected staggerRemainingMs = 0;
  private armorBreakMs = 0;
  private burnSlowMs = 0;
  private burnTickMs = 0;
  private weakenMs = 0;
  protected restingTint?: number;
  protected readonly animator: EntityAnimator;

  private readonly hpBarBg?: Phaser.GameObjects.Rectangle;
  private readonly hpBarFill?: Phaser.GameObjects.Rectangle;
  private readonly eliteAura?: Phaser.GameObjects.Graphics;
  private readonly onDeath: (enemy: EnemyBase) => void;
  private readonly campHome?: CampHomeConfig;
  private campState: CampAiState = 'PATROL';
  private patrolTargetX = 0;
  private patrolTargetY = 0;
  private patrolWaitMs = 0;
  private auraClock = 0;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    config: EnemyConfig,
    onDeath: (enemy: EnemyBase) => void,
  ) {
    super(scene, x, y);
    this.enemyId = nextEnemyId++;
    this.campHome = config.camp;
    this.isElite = Boolean(config.camp?.isElite);
    this.isBoss = Boolean(config.isBoss);
    this.monsterTag = config.monsterTag ?? 'beast_melee';
    this.maxHp = this.isElite
      ? Math.round(config.maxHp * WORLD_CONFIG.field.eliteHpMult)
      : config.maxHp;
    this.hp = this.maxHp;
    this.onDeath = onDeath;

    const baseScale = this.isElite ? WORLD_CONFIG.field.eliteScale : 1;
    this.visual = scene.add.sprite(0, 0, config.textureKey).setScale(baseScale);
    this.animator = new EntityAnimator(this.visual, baseScale);
    if (this.isElite) {
      this.restingTint = 0xd8b4fe;
      this.animator.setBaseTint(this.restingTint);
      this.eliteAura = scene.add.graphics();
      this.add(this.eliteAura);
    }
    this.add(this.visual);

    if (config.showMiniHpBar !== false) {
      const barY = this.isElite ? -24 : -18;
      const barW = this.isElite ? 30 : 20;
      this.hpBarBg = scene.add.rectangle(0, barY, barW + 2, 4, 0x0b0d14, 0.9);
      this.hpBarFill = scene.add
        .rectangle(-barW / 2, barY, barW, 2, this.isElite ? 0xc084fc : 0xe63946, 1)
        .setOrigin(0, 0.5);
      this.add([this.hpBarBg, this.hpBarFill]);
    }

    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.setDepth(DEPTH.entity);
    this.body.setSize(config.hitboxWidth * baseScale, config.hitboxHeight * baseScale);
    this.body.setOffset((-config.hitboxWidth * baseScale) / 2, 0);
    this.body.setCollideWorldBounds(true);

    if (this.campHome) {
      this.pickNextPatrolTarget();
    } else {
      this.campState = 'AGGRO';
    }
  }

  get alive(): boolean { return this.isAlive; }
  get hpRatio(): number { return this.hp / Math.max(1, this.maxHp); }
  get isStaggered(): boolean { return this.staggerRemainingMs > 0; }
  get isLeashing(): boolean { return this.campState === 'LEASH_RETURN'; }
  get hitboxCenterX(): number { return this.body ? this.body.center.x : this.x; }
  get hitboxCenterY(): number { return this.body ? this.body.center.y : this.y; }
  protected get eliteAtkMult(): number { return this.isElite ? WORLD_CONFIG.field.eliteAtkMult : 1; }

  forceAggro(vfx?: VfxManager): void {
    if (!this.isAlive || this.campState !== 'PATROL') return;
    this.campState = 'AGGRO';
    vfx?.spawnTextPopup(this.hitboxCenterX, this.y - 24, '!', '#facc15');
    this.campHome?.onAggro?.(this);
  }

  applyStagger(durationMs: number): void {
    if (!this.isAlive || !this.active || !this.body || this.campState === 'LEASH_RETURN') return;
    this.staggerRemainingMs = Math.max(this.staggerRemainingMs, durationMs);
    this.body.setVelocity(0, 0);
    this.animator.setBaseTint(0xf4c542);
  }

  applyDebuff(kind: 'armor_break' | 'burn_slow' | 'stun_weaken', durationMs: number): void {
    if (!this.isAlive || !this.active || !this.body || this.campState === 'LEASH_RETURN') return;
    if (kind === 'armor_break') this.armorBreakMs = Math.max(this.armorBreakMs, durationMs);
    else if (kind === 'burn_slow') this.burnSlowMs = Math.max(this.burnSlowMs, durationMs);
    else { this.weakenMs = Math.max(this.weakenMs, durationMs); this.applyStagger(1000); }
  }

  get isWeakened(): boolean { return this.weakenMs > 0; }

  takeHit(
    amount: number,
    kbX: number,
    kbY: number,
    _fromX: number,
    _fromY: number,
    _piercesShield: boolean,
    _breaksShield = false,
    hitCadenceMs?: number,
  ): { appliedDamage: number; blocked: boolean } {
    if (this.campState === 'LEASH_RETURN') return { appliedDamage: 0, blocked: true };
    const applied = this.takeDamage(amount, kbX, kbY, hitCadenceMs);
    return { appliedDamage: applied, blocked: false };
  }

  takeDamage(amount: number, kbX: number, kbY: number, hitCadenceMs?: number): number {
    if (!this.isAlive || this.campState === 'LEASH_RETURN') return 0;
    if (this.campState === 'PATROL') this.forceAggro();

    const baseRaw = this.isStaggered ? amount * BALANCE.parry.staggerDamageMult : amount;
    const raw = this.armorBreakMs > 0 ? baseRaw * 1.25 : baseRaw;
    const tier = this.isBoss ? 'boss' : this.isElite ? 'elite' : 'normal';
    const finalDmg = capEnemyHitDamage(raw, this.maxHp, tier, hitCadenceMs !== undefined ? { hitCadenceMs } : undefined);
    this.hp = Math.max(0, this.hp - finalDmg);
    this.knockbackVx = kbX;
    this.knockbackVy = kbY;
    this.animator.triggerFlash(80);
    this.updateHpBar();

    if (this.hp <= 0) {
      this.isAlive = false;
      this.onDeath(this);
    }
    return finalDmg;
  }

  private updateHpBar(): void {
    if (!this.hpBarFill) return;
    const barW = this.isElite ? 30 : 20;
    this.hpBarFill.width = Math.max(0, barW * (this.hp / Math.max(1, this.maxHp)));
  }

  private pickNextPatrolTarget(): void {
    if (!this.campHome) return;
    const maxR = WORLD_CONFIG.field.patrolRadiusTiles * TILE_SIZE;
    const ang = Math.random() * Math.PI * 2;
    const r = 16 + Math.random() * (maxR - 16);
    this.patrolTargetX = this.campHome.homeX + Math.cos(ang) * r;
    this.patrolTargetY = this.campHome.homeY + Math.sin(ang) * r;
    this.patrolWaitMs = Phaser.Math.Between(900, 2200);
  }

  update(deltaMs: number, player: Player, combat: CombatSystem, vfx: VfxManager): void {
    if (!this.isAlive || !this.active || !this.body) return;
    this.animator.tickFlash(deltaMs);
    if (this.armorBreakMs > 0) this.armorBreakMs = Math.max(0, this.armorBreakMs - deltaMs);
    if (this.weakenMs > 0) this.weakenMs = Math.max(0, this.weakenMs - deltaMs);
    if (this.burnSlowMs > 0) {
      this.burnSlowMs = Math.max(0, this.burnSlowMs - deltaMs);
      if ((this.burnTickMs -= deltaMs) <= 0) {
        this.burnTickMs = 700;
        const burnDmg = Math.max(4, Math.round(this.maxHp * 0.03));
        const dealt = this.takeDamage(burnDmg, 0, 0);
        if (dealt > 0) vfx.spawnDamagePopup(this.hitboxCenterX, this.y - 12, dealt, '#fb923c', '9px', false);
        // Critical: burn DoT can kill & destroy this enemy (clearing this.body)!
        if (!this.isAlive || !this.active || !this.body) return;
      }
    }

    if (this.eliteAura) {
      this.auraClock += deltaMs * 0.007;
      this.eliteAura.clear();
      this.eliteAura.lineStyle(2, 0xc084fc, 0.55 + Math.sin(this.auraClock) * 0.25);
      this.eliteAura.strokeCircle(0, 2, 18 + Math.sin(this.auraClock) * 2);
    }

    if (this.campHome) {
      const distHome = Math.hypot(this.hitboxCenterX - this.campHome.homeX, this.hitboxCenterY - this.campHome.homeY);
      const distPlayer = Math.hypot(player.hitboxCenterX - this.hitboxCenterX, player.hitboxCenterY - this.hitboxCenterY);
      const aggroPx = WORLD_CONFIG.field.aggroRadiusTiles * TILE_SIZE;
      const leashPx = WORLD_CONFIG.field.leashRadiusTiles * TILE_SIZE;

      if (this.campState === 'LEASH_RETURN') {
        const dx = this.campHome.homeX - this.hitboxCenterX;
        const dy = this.campHome.homeY - this.hitboxCenterY;
        const d = Math.hypot(dx, dy);
        if (d < 14) {
          this.body.setVelocity(0, 0);
          this.hp = this.maxHp;
          this.updateHpBar();
          this.campState = 'PATROL';
          this.pickNextPatrolTarget();
        } else {
          const speed = 115 * WORLD_CONFIG.field.leashSpeedMult;
          this.body.setVelocity((dx / d) * speed, (dy / d) * speed);
          this.visual.setFlipX(dx < 0);
        }
        this.animator.updateLocomotion(deltaMs, true, this.body.velocity.x < 0 ? -4 : 4);
        return;
      }

      if (this.campState === 'AGGRO' && (distHome > leashPx || player.isDead)) {
        this.campState = 'LEASH_RETURN';
        this.staggerRemainingMs = 0;
        this.animator.setBaseTint(this.restingTint);
        vfx.spawnTextPopup(this.hitboxCenterX, this.y - 24, 'RESET', '#cbd5e1');
        return;
      }

      if (this.campState === 'PATROL') {
        if (!player.isDead && distPlayer <= aggroPx) {
          this.forceAggro(vfx);
        } else {
          const dx = this.patrolTargetX - this.hitboxCenterX;
          const dy = this.patrolTargetY - this.hitboxCenterY;
          const d = Math.hypot(dx, dy);
          if (d < 10) {
            this.body.setVelocity(0, 0);
            if ((this.patrolWaitMs -= deltaMs) <= 0) this.pickNextPatrolTarget();
          } else {
            const pSpd = 38;
            this.body.setVelocity((dx / d) * pSpd, (dy / d) * pSpd);
            this.visual.setFlipX(dx < 0);
          }
          this.animator.updateLocomotion(deltaMs, d >= 10, this.body.velocity.x < 0 ? -3 : 3);
          return;
        }
      }
    }

    if (this.staggerRemainingMs > 0) {
      this.staggerRemainingMs = Math.max(0, this.staggerRemainingMs - deltaMs);
      this.body.setVelocity(0, 0);
      if (this.staggerRemainingMs === 0) this.animator.setBaseTint(this.restingTint);
      return;
    }

    const kbMag = Math.hypot(this.knockbackVx, this.knockbackVy);
    if (kbMag > 14) {
      this.body.setVelocity(this.knockbackVx, this.knockbackVy);
      this.knockbackVx *= ENEMY_BALANCE.knockbackDecay;
      this.knockbackVy *= ENEMY_BALANCE.knockbackDecay;
      this.animator.updateLocomotion(deltaMs, false, 0);
      return;
    }

    this.knockbackVx = 0;
    this.knockbackVy = 0;
    this.updateAI(deltaMs, player, combat, vfx);
    if (this.burnSlowMs > 0 && this.isAlive && this.active && this.body) {
      this.body.setVelocity(this.body.velocity.x * 0.6, this.body.velocity.y * 0.6);
    }
    const moving = Math.hypot(this.body.velocity.x, this.body.velocity.y) > 10;
    this.animator.updateLocomotion(deltaMs, moving, moving ? (this.body.velocity.x < 0 ? -5 : 5) : 0);
  }

  protected abstract updateAI(deltaMs: number, player: Player, combat: CombatSystem, vfx: VfxManager): void;
}
