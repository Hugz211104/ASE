import Phaser from 'phaser';
import { AudioManager } from '../audio/AudioManager';
import { BALANCE } from '../config/balance';
import { DEPTH, TEXTURE_KEYS } from '../config/constants';
import { ENEMY_BALANCE } from '../config/enemyBalance';
import { EventBus } from '../core/EventBus';
import type { EnemyBase } from '../entities/EnemyBase';
import type { Player } from '../entities/Player';
import type { HarvestManager } from '../world/HarvestManager';
import type { VfxManager } from './VfxManager';

interface BulletData {
  damage: number;
  timer: Phaser.Time.TimerEvent;
}

export interface HitStyleOpts {
  isHeavy?: boolean;
  impactColor?: number;
  impactCss?: string;
  delayedPhantom?: boolean;
  hitstopMs?: number;
}

export class CombatSystem {
  readonly enemyBullets: Phaser.Physics.Arcade.Group;
  readonly playerBullets: Phaser.Physics.Arcade.Group;
  private readonly bulletMeta = new Map<Phaser.Physics.Arcade.Image, BulletData>();
  private getHarvestFn?: () => HarvestManager | undefined;
  private getCritChanceFn?: () => number;
  private comboCount = 0;
  private comboResetTimer?: Phaser.Time.TimerEvent;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly vfx: VfxManager,
  ) {
    this.enemyBullets = scene.physics.add.group({ allowGravity: false, maxSize: 80 });
    this.playerBullets = scene.physics.add.group({ allowGravity: false, maxSize: 32 });
  }

  setHarvestProvider(fn: () => HarvestManager | undefined): void {
    this.getHarvestFn = fn;
  }

  setCritChanceProvider(fn: () => number): void {
    this.getCritChanceFn = fn;
  }

  spawnEnemyBullet(
    x: number,
    y: number,
    angleRad: number,
    speed: number,
    damage: number,
    textureKey: string = TEXTURE_KEYS.enemyBullet,
  ): void {
    const bullet = this.enemyBullets.create(x, y, textureKey) as Phaser.Physics.Arcade.Image | null;
    if (!bullet) return;
    bullet.setDepth(DEPTH.projectile).setCircle(4, 1, 1);
    (bullet.body as Phaser.Physics.Arcade.Body).setVelocity(Math.cos(angleRad) * speed, Math.sin(angleRad) * speed);
    const timer = this.scene.time.delayedCall(ENEMY_BALANCE.projectileLifetimeMs, () => this.destroyBullet(bullet));
    this.bulletMeta.set(bullet, { damage, timer });
  }

  spawnReflectedBullet(x: number, y: number, angleRad: number): void {
    const bullet = this.playerBullets.create(x, y, TEXTURE_KEYS.reflectedBullet) as Phaser.Physics.Arcade.Image | null;
    if (!bullet) return;
    bullet.setDepth(DEPTH.projectile).setCircle(4, 1, 1);
    const speed = BALANCE.parry.reflectSpeed;
    (bullet.body as Phaser.Physics.Arcade.Body).setVelocity(Math.cos(angleRad) * speed, Math.sin(angleRad) * speed);
    const timer = this.scene.time.delayedCall(2200, () => this.destroyBullet(bullet));
    this.bulletMeta.set(bullet, { damage: BALANCE.parry.reflectDamage, timer });
  }

  performSlashHit(
    originX: number,
    originY: number,
    angleRad: number,
    range: number,
    arcDeg: number,
    damage: number,
    knockback: number,
    isSkill: boolean,
    hitIds: Set<number>,
    enemies: readonly EnemyBase[],
    piercesShield = false,
    breaksShield = false,
    style?: HitStyleOpts,
  ): void {
    const halfArcRad = Phaser.Math.DegToRad(arcDeg / 2);
    let landedHit = false;
    let landedCrit = false;

    for (const enemy of enemies) {
      if (!enemy.alive || hitIds.has(enemy.enemyId)) continue;
      const dx = enemy.hitboxCenterX - originX;
      const dy = enemy.hitboxCenterY - originY;
      const dist = Math.hypot(dx, dy);
      if (dist > range + 10) continue;

      const angleDiff = Math.abs(Phaser.Math.Angle.Wrap(Math.atan2(dy, dx) - angleRad));
      if (arcDeg >= 340 || angleDiff <= halfArcRad || dist <= 22) {
        hitIds.add(enemy.enemyId);
        const res = this.applyDamageToEnemy(enemy, originX, originY, dx, dy, damage, knockback, isSkill, piercesShield, breaksShield, style);
        if (res.landed) landedHit = true;
        if (res.crit) landedCrit = true;
      }
    }
    if (landedHit) {
      const hs = style?.hitstopMs ?? (landedCrit ? 68 : style?.isHeavy ? 56 : isSkill ? 48 : BALANCE.vfx.hitstopMs);
      this.vfx.triggerHitstop(hs);
      AudioManager.playHitImpact(Boolean(style?.isHeavy || isSkill), landedCrit);
    }

    this.getHarvestFn?.()?.hitInArc(originX, originY, angleRad, range, arcDeg);

    for (const child of [...this.enemyBullets.getChildren()]) {
      const bullet = child as Phaser.Physics.Arcade.Image;
      if (!bullet.active) continue;
      const dx = bullet.x - originX;
      const dy = bullet.y - originY;
      const dist = Math.hypot(dx, dy);
      if (dist > range + 6) continue;
      const angleDiff = Math.abs(Phaser.Math.Angle.Wrap(Math.atan2(dy, dx) - angleRad));
      if (arcDeg >= 340 || angleDiff <= halfArcRad || dist <= 18) {
        this.vfx.spawnDeflectSparks(bullet.x, bullet.y);
        AudioManager.playDeflect();
        this.destroyBullet(bullet);
      }
    }
  }

  performCircleHit(
    cx: number,
    cy: number,
    radius: number,
    damage: number,
    knockback: number,
    isSkill: boolean,
    hitIds: Set<number>,
    enemies: readonly EnemyBase[],
    piercesShield = true,
    breaksShield = false,
    style?: HitStyleOpts,
  ): void {
    let landedHit = false;
    let landedCrit = false;
    for (const enemy of enemies) {
      if (!enemy.alive || hitIds.has(enemy.enemyId)) continue;
      const dx = enemy.hitboxCenterX - cx;
      const dy = enemy.hitboxCenterY - cy;
      if (Math.hypot(dx, dy) <= radius + 12) {
        hitIds.add(enemy.enemyId);
        const res = this.applyDamageToEnemy(enemy, cx, cy, dx, dy, damage, knockback, isSkill, piercesShield, breaksShield, style);
        if (res.landed) landedHit = true;
        if (res.crit) landedCrit = true;
      }
    }
    if (landedHit) {
      const hs = style?.hitstopMs ?? (landedCrit ? 68 : style?.isHeavy ? 58 : isSkill ? 50 : BALANCE.vfx.hitstopMs);
      this.vfx.triggerHitstop(hs);
      AudioManager.playHitImpact(Boolean(style?.isHeavy || isSkill), landedCrit);
    }

    this.getHarvestFn?.()?.hitInCircle(cx, cy, radius);

    for (const child of [...this.enemyBullets.getChildren()]) {
      const bullet = child as Phaser.Physics.Arcade.Image;
      if (!bullet.active) continue;
      if (Math.hypot(bullet.x - cx, bullet.y - cy) <= radius + 6) {
        this.vfx.spawnDeflectSparks(bullet.x, bullet.y);
        AudioManager.playDeflect();
        this.destroyBullet(bullet);
      }
    }
  }

  handleBulletWallHit(bulletObj: Phaser.GameObjects.GameObject): void {
    const bullet = bulletObj as Phaser.Physics.Arcade.Image;
    if (bullet.active) this.destroyBullet(bullet);
  }

  handlePlayerBulletOverlap(player: Player, bulletObj: Phaser.GameObjects.GameObject): void {
    const bullet = bulletObj as Phaser.Physics.Arcade.Image;
    if (!bullet.active) return;

    if (player.tryParryProjectile(bullet.x, bullet.y)) {
      const body = bullet.body as Phaser.Physics.Arcade.Body;
      let reflectAngle = Math.atan2(-body.velocity.y, -body.velocity.x);
      let nearestDist = Infinity;
      for (const e of player.getEnemies()) {
        if (!e.alive) continue;
        const d = Math.hypot(e.hitboxCenterX - bullet.x, e.hitboxCenterY - bullet.y);
        if (d < nearestDist) {
          nearestDist = d;
          reflectAngle = Math.atan2(e.hitboxCenterY - bullet.y, e.hitboxCenterX - bullet.x);
        }
      }
      this.spawnReflectedBullet(bullet.x, bullet.y, reflectAngle);
      this.destroyBullet(bullet);
      return;
    }

    const damage = this.bulletMeta.get(bullet)?.damage ?? ENEMY_BALANCE.ranged.damage;
    if (player.tryBlockProjectile(bullet.x, bullet.y, damage)) {
      this.vfx.spawnDeflectSparks(bullet.x, bullet.y);
      this.destroyBullet(bullet);
      return;
    }
    if (player.takeDamage(damage, bullet.x, bullet.y)) {
      this.destroyBullet(bullet);
    }
  }

  handleReflectedBulletEnemyHit(
    bulletObj: Phaser.GameObjects.GameObject,
    enemyObj: Phaser.GameObjects.GameObject,
  ): void {
    const bullet = bulletObj as Phaser.Physics.Arcade.Image;
    const enemy = enemyObj as EnemyBase;
    if (!bullet.active || !enemy.alive) return;
    const dmg = this.bulletMeta.get(bullet)?.damage ?? BALANCE.parry.reflectDamage;
    this.vfx.spawnDeflectSparks(bullet.x, bullet.y);
    this.applyDamageToEnemy(
      enemy, bullet.x, bullet.y,
      enemy.hitboxCenterX - bullet.x, enemy.hitboxCenterY - bullet.y,
      dmg, 140, true, true, false, { isHeavy: true, impactColor: 0xfacc15, impactCss: '#facc15' },
    );
    this.vfx.triggerHitstop(60);
    AudioManager.playHitImpact(true, true);
    this.destroyBullet(bullet);
  }

  private bumpCombo(isCrit: boolean, color: string): void {
    this.comboCount += 1;
    if (this.comboResetTimer) this.comboResetTimer.remove(false);
    EventBus.emit('combat:combo', { count: this.comboCount, isCrit, color });
    this.comboResetTimer = this.scene.time.delayedCall(2800, () => {
      this.comboCount = 0;
      EventBus.emit('combat:combo', { count: 0, isCrit: false, color: '#38bdf8' });
    });
  }

  private applyDamageToEnemy(
    enemy: EnemyBase,
    fromX: number,
    fromY: number,
    dx: number,
    dy: number,
    baseDamage: number,
    knockback: number,
    isSkill: boolean,
    piercesShield: boolean,
    breaksShield: boolean,
    style?: HitStyleOpts,
  ): { landed: boolean; crit: boolean } {
    const dist = Math.hypot(dx, dy) || 1;
    const critChance = this.getCritChanceFn?.() ?? BALANCE.player.baseCritChance;
    const isCrit = Math.random() < critChance;
    const rawAmount = isCrit ? baseDamage * BALANCE.player.critDamageMult : baseDamage;
    const ex = enemy.hitboxCenterX;
    const ey = enemy.y;
    const cy = enemy.hitboxCenterY;
    const res = enemy.takeHit(
      rawAmount,
      (dx / dist) * knockback,
      (dy / dist) * knockback,
      fromX,
      fromY,
      piercesShield,
      breaksShield,
    );
    if (!res.blocked && res.appliedDamage > 0) {
      const isHeavy = Boolean(style?.isHeavy);
      this.vfx.spawnHitImpact(ex, cy, Math.atan2(dy, dx), isCrit, isSkill, isHeavy, style?.impactColor);
      if (isCrit) this.vfx.shakeCamera(110, 0.0065);
      else if (isHeavy) this.vfx.shakeCamera(95, 0.0055);
      const color = isCrit ? '#ffd166' : enemy.isStaggered ? '#f4c542' : style?.impactCss ?? (isSkill ? '#4cc9f0' : '#ffffff');
      this.vfx.spawnDamagePopup(ex, ey, res.appliedDamage, color, isCrit ? '14px' : isHeavy ? '12.5px' : '10.5px', isCrit);
      this.bumpCombo(isCrit, color);

      // Katana Iaido signature: delayed phantom after-slash cuts across the struck target!
      if (style?.delayedPhantom && enemy.alive) {
        const bonusDmg = Math.max(4, Math.round(baseDamage * 0.3));
        this.scene.time.delayedCall(135, () => {
          if (!enemy.alive || !enemy.active) return;
          const px = enemy.hitboxCenterX;
          const py = enemy.hitboxCenterY;
          this.vfx.spawnPhantomAfterSlash(px, py, style.impactColor ?? 0xe879f9);
          const follow = enemy.takeHit(bonusDmg, 0, 0, px, py, true, false);
          if (follow.appliedDamage > 0) {
            AudioManager.playWeaponSlash('katana', 2, false);
            this.vfx.spawnDamagePopup(px, enemy.y - 4, follow.appliedDamage, '#f0abfc', '11px', false);
            this.bumpCombo(false, '#f0abfc');
          }
        });
      }
      return { landed: true, crit: isCrit };
    }
    return { landed: false, crit: false };
  }

  private destroyBullet(bullet: Phaser.Physics.Arcade.Image): void {
    const meta = this.bulletMeta.get(bullet);
    if (meta) { meta.timer.remove(false); this.bulletMeta.delete(bullet); }
    if (bullet.active) bullet.destroy();
  }

  clearBullets(): void {
    for (const meta of this.bulletMeta.values()) meta.timer.remove(false);
    this.bulletMeta.clear();
    this.enemyBullets.clear(true, true);
    this.playerBullets.clear(true, true);
  }

  destroy(): void {
    if (this.comboResetTimer) this.comboResetTimer.remove(false);
    this.clearBullets();
  }
}
