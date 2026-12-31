import Phaser from 'phaser';
import type { CombatSystem } from '../combat/CombatSystem';
import type { VfxManager } from '../combat/VfxManager';
import { ENEMY_BALANCE } from '../config/enemyBalance';
import { TEXTURE_KEYS } from '../config/constants';
import { EnemyBase, type CampHomeConfig } from './EnemyBase';
import type { Player } from './Player';

export class RangedEnemy extends EnemyBase {
  private fireCooldownMs: number;
  private telegraphRemainingMs = 0;
  private lockedAimAngle = 0;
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
    const cfg = ENEMY_BALANCE.ranged;
    const resolvedTex = textureKey && scene.textures.exists(textureKey) ? textureKey : TEXTURE_KEYS.enemyRanged;
    super(
      scene,
      x,
      y,
      {
        textureKey: resolvedTex,
        maxHp: Math.round(cfg.maxHp * hpScale),
        hitboxWidth: cfg.hitboxWidth,
        hitboxHeight: cfg.hitboxHeight,
        monsterTag: 'agile_ranged',
        camp,
      },
      onDeath,
    );
    this.scaledDamage = Math.round(cfg.damage * atkScale * this.eliteAtkMult);
    this.fireCooldownMs = Phaser.Math.Between(600, cfg.fireCooldownMs);
  }

  protected updateAI(
    deltaMs: number,
    player: Player,
    combat: CombatSystem,
    vfx: VfxManager,
  ): void {
    const cfg = ENEMY_BALANCE.ranged;
    const dx = player.hitboxCenterX - this.hitboxCenterX;
    const dy = player.hitboxCenterY - this.hitboxCenterY;
    const dist = Math.hypot(dx, dy) || 1;
    if (dx !== 0) this.visual.setFlipX(dx < 0);

    if (this.telegraphRemainingMs > 0) {
      this.body.setVelocity(0, 0);
      this.telegraphRemainingMs -= deltaMs;
      if (this.telegraphRemainingMs <= 0) {
        combat.spawnEnemyBullet(
          this.hitboxCenterX,
          this.hitboxCenterY - 4,
          this.lockedAimAngle,
          cfg.projectileSpeed,
          this.scaledDamage,
        );
        this.fireCooldownMs = cfg.fireCooldownMs;
      }
      return;
    }

    if (dist < cfg.preferredMinDist) {
      this.body.setVelocity((-dx / dist) * cfg.speed, (-dy / dist) * cfg.speed);
    } else if (dist > cfg.preferredMaxDist) {
      this.body.setVelocity((dx / dist) * cfg.speed, (dy / dist) * cfg.speed);
    } else {
      this.body.setVelocity((-dy / dist) * cfg.speed * 0.45, (dx / dist) * cfg.speed * 0.45);
    }

    this.fireCooldownMs -= deltaMs;
    if (this.fireCooldownMs <= 0 && !player.isDead) {
      this.lockedAimAngle = Math.atan2(dy, dx);
      this.telegraphRemainingMs = cfg.telegraphMs;
      this.body.setVelocity(0, 0);
      vfx.spawnGroundTelegraph(
        this.hitboxCenterX,
        this.hitboxCenterY,
        14,
        cfg.telegraphMs,
        0xc77dff,
      );
    }
  }
}
