import Phaser from 'phaser';
import { AudioManager } from '../audio/AudioManager';
import type { CombatSystem } from '../combat/CombatSystem';
import type { VfxManager } from '../combat/VfxManager';
import { ENEMY_BALANCE } from '../config/enemyBalance';
import { TEXTURE_KEYS } from '../config/constants';
import { t } from '../core/I18n';
import { EnemyBase, type CampHomeConfig } from './EnemyBase';
import type { Player } from './Player';

type ShieldPhase = 'CHASE' | 'TELEGRAPH' | 'LUNGE' | 'COOLDOWN';

export class ShieldEnemy extends EnemyBase {
  private phase: ShieldPhase = 'CHASE';
  private timerMs = 0;
  private facingAngle = 0;
  private shieldBrokenMs = 0;
  private dealtHitThisLunge = false;
  private readonly scaledDamage: number;
  private vfxRef?: VfxManager;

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
    const cfg = ENEMY_BALANCE.shield;
    const resolvedTex = textureKey && scene.textures.exists(textureKey) ? textureKey : TEXTURE_KEYS.enemyShield;
    super(
      scene,
      x,
      y,
      {
        textureKey: resolvedTex,
        maxHp: Math.round(cfg.maxHp * hpScale),
        hitboxWidth: cfg.hitboxWidth,
        hitboxHeight: cfg.hitboxHeight,
        monsterTag: 'armored_shield',
        camp,
      },
      onDeath,
    );
    this.scaledDamage = Math.round(cfg.damage * atkScale * this.eliteAtkMult);
  }

  override applyStagger(durationMs: number): void {
    super.applyStagger(Math.max(durationMs, ENEMY_BALANCE.shield.parryStaggerMs));
  }

  override takeHit(
    amount: number,
    kbX: number,
    kbY: number,
    fromX: number,
    fromY: number,
    piercesShield: boolean,
    breaksShield = false,
    hitCadenceMs?: number,
  ): { appliedDamage: number; blocked: boolean } {
    if (this.isLeashing) return { appliedDamage: 0, blocked: true };

    if (breaksShield && !this.isStaggered) {
      this.shieldBrokenMs = ENEMY_BALANCE.shield.shieldBreakMs;
      this.animator.setBaseTint(0x94a3b8);
      this.vfxRef?.spawnTextPopup(this.hitboxCenterX, this.y - 26, t('combat.shield_break'), '#38bdf8');
      this.vfxRef?.spawnDeflectSparks(this.hitboxCenterX, this.hitboxCenterY);
    }

    const shieldUp = !this.isStaggered && this.shieldBrokenMs <= 0 && !piercesShield;
    if (shieldUp) {
      const incoming = Math.atan2(fromY - this.hitboxCenterY, fromX - this.hitboxCenterX);
      const diff = Math.abs(Phaser.Math.Angle.Wrap(incoming - this.facingAngle));
      if (diff <= Phaser.Math.DegToRad(ENEMY_BALANCE.shield.frontalArcDeg)) {
        const reduced = Math.max(1, Math.round(amount * ENEMY_BALANCE.shield.frontalDamageMult));
        AudioManager.playShieldClang();
        this.vfxRef?.spawnDeflectSparks(
          this.hitboxCenterX + Math.cos(this.facingAngle) * 10,
          this.hitboxCenterY + Math.sin(this.facingAngle) * 10,
        );
        this.vfxRef?.spawnTextPopup(this.hitboxCenterX, this.y - 22, t('combat.blocked'), '#94a3b8');
        this.takeDamage(reduced, 0, 0, hitCadenceMs);
        return { appliedDamage: reduced, blocked: true };
      }
    }

    return super.takeHit(amount, kbX, kbY, fromX, fromY, piercesShield, breaksShield, hitCadenceMs);
  }

  protected updateAI(
    deltaMs: number,
    player: Player,
    _combat: CombatSystem,
    vfx: VfxManager,
  ): void {
    this.vfxRef = vfx;
    const cfg = ENEMY_BALANCE.shield;

    if (this.shieldBrokenMs > 0) {
      this.shieldBrokenMs = Math.max(0, this.shieldBrokenMs - deltaMs);
      if (this.shieldBrokenMs === 0 && !this.isStaggered) {
        this.animator.setBaseTint(this.restingTint);
      }
    }

    const dx = player.hitboxCenterX - this.hitboxCenterX;
    const dy = player.hitboxCenterY - this.hitboxCenterY;
    const dist = Math.hypot(dx, dy) || 1;
    const targetAngle = Math.atan2(dy, dx);

    if (this.phase === 'CHASE') {
      const maxTurn = (cfg.turnSpeedRad * deltaMs) / 1000;
      this.facingAngle = Phaser.Math.Angle.RotateTo(this.facingAngle, targetAngle, maxTurn);
      if (Math.cos(this.facingAngle) !== 0) {
        this.visual.setFlipX(Math.cos(this.facingAngle) < 0);
      }
      if (dist <= cfg.attackRange && !player.isDead) {
        this.phase = 'TELEGRAPH';
        this.timerMs = cfg.telegraphMs;
        this.body.setVelocity(0, 0);
        vfx.spawnGroundTelegraph(
          this.hitboxCenterX + Math.cos(this.facingAngle) * 20,
          this.hitboxCenterY + Math.sin(this.facingAngle) * 20,
          19,
          cfg.telegraphMs,
        );
        return;
      }
      this.body.setVelocity((dx / dist) * cfg.speed, (dy / dist) * cfg.speed);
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
          Math.cos(this.facingAngle) * cfg.lungeSpeed,
          Math.sin(this.facingAngle) * cfg.lungeSpeed,
        );
      }
      return;
    }

    if (this.phase === 'LUNGE') {
      if (!this.dealtHitThisLunge && dist <= cfg.hitRadius) {
        if (player.takeDamage(this.scaledDamage, this.hitboxCenterX, this.hitboxCenterY, this)) {
          this.dealtHitThisLunge = true;
        }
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
