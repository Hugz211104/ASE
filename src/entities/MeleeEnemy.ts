import Phaser from 'phaser';
import type { CombatSystem } from '../combat/CombatSystem';
import type { VfxManager } from '../combat/VfxManager';
import { ENEMY_BALANCE } from '../config/enemyBalance';
import { TEXTURE_KEYS } from '../config/constants';
import { EnemyBase, type CampHomeConfig } from './EnemyBase';
import type { Player } from './Player';

type MeleePhase = 'CHASE' | 'TELEGRAPH' | 'LUNGE' | 'COOLDOWN';

export class MeleeEnemy extends EnemyBase {
  private phase: MeleePhase = 'CHASE';
  private timerMs = 0;
  private lungeAngle = 0;
  private dealtHitThisLunge = false;
  private readonly scaledDamage: number;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    onDeath: (enemy: EnemyBase) => void,
    hpScale = 1,
    camp?: CampHomeConfig,
    atkScale = hpScale,
    textureKey?: string,
  ) {
    const cfg = ENEMY_BALANCE.melee;
    const resolvedTex = textureKey && scene.textures.exists(textureKey) ? textureKey : TEXTURE_KEYS.enemyMelee;
    super(
      scene,
      x,
      y,
      {
        textureKey: resolvedTex,
        maxHp: Math.round(cfg.maxHp * hpScale),
        hitboxWidth: cfg.hitboxWidth,
        hitboxHeight: cfg.hitboxHeight,
        camp,
      },
      onDeath,
    );
    this.scaledDamage = Math.round(cfg.damage * atkScale * this.eliteAtkMult);
  }

  protected updateAI(
    deltaMs: number,
    player: Player,
    _combat: CombatSystem,
    vfx: VfxManager,
  ): void {
    const cfg = ENEMY_BALANCE.melee;
    const dx = player.hitboxCenterX - this.hitboxCenterX;
    const dy = player.hitboxCenterY - this.hitboxCenterY;
    const dist = Math.hypot(dx, dy);

    if (this.phase === 'CHASE') {
      if (dx !== 0) this.visual.setFlipX(dx < 0);
      if (dist <= cfg.attackRange && !player.isDead) {
        this.phase = 'TELEGRAPH';
        this.timerMs = cfg.telegraphMs;
        this.lungeAngle = Math.atan2(dy, dx);
        this.body.setVelocity(0, 0);
        const tx = this.hitboxCenterX + Math.cos(this.lungeAngle) * 20;
        const ty = this.hitboxCenterY + Math.sin(this.lungeAngle) * 20;
        vfx.spawnGroundTelegraph(tx, ty, 18, cfg.telegraphMs);
        return;
      }
      if (dist > 4) {
        this.body.setVelocity((dx / dist) * cfg.speed, (dy / dist) * cfg.speed);
      } else {
        this.body.setVelocity(0, 0);
      }
      return;
    }

    this.timerMs -= deltaMs;

    if (this.phase === 'TELEGRAPH') {
      this.body.setVelocity(0, 0);
      if (this.timerMs <= 0) {
        this.phase = 'LUNGE';
        this.timerMs = cfg.lungeMs;
        this.dealtHitThisLunge = false;
        this.body.setVelocity(
          Math.cos(this.lungeAngle) * cfg.lungeSpeed,
          Math.sin(this.lungeAngle) * cfg.lungeSpeed,
        );
      }
      return;
    }

    if (this.phase === 'LUNGE') {
      if (!this.dealtHitThisLunge && dist <= cfg.hitRadius) {
        const hit = player.takeDamage(this.scaledDamage, this.hitboxCenterX, this.hitboxCenterY, this);
        if (hit) this.dealtHitThisLunge = true;
      }
      if (this.timerMs <= 0) {
        this.phase = 'COOLDOWN';
        this.timerMs = cfg.cooldownMs;
        this.body.setVelocity(0, 0);
      }
      return;
    }

    this.body.setVelocity(0, 0);
    if (this.timerMs <= 0) this.phase = 'CHASE';
  }
}
