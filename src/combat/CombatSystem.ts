import Phaser from 'phaser';
import { AudioManager } from '../audio/AudioManager';
import { BALANCE } from '../config/balance';
import { DEPTH, TEXTURE_KEYS } from '../config/constants';
import { ENEMY_BALANCE } from '../config/enemyBalance';
import { EventBus } from '../core/EventBus';
import type { EnemyBase } from '../entities/EnemyBase';
import type { Player } from '../entities/Player';
import type { HarvestManager } from '../world/HarvestManager';
import { computeReflectedProjectileDamage } from './ElixirAndMana';
import { DamageResolver, type HitStyleOpts } from './DamageResolver';
import type { VfxManager } from './VfxManager';

export type { HitStyleOpts } from './DamageResolver';

interface BulletData {
  damage: number;
  timer: Phaser.Time.TimerEvent;
  style?: HitStyleOpts;
  aoeRadius?: number;
  pierceLeft?: number;
  hitIds?: Set<number>;
  piercesShield?: boolean;
  breaksShield?: boolean;
  knockback?: number;
  isMagicBolt?: boolean;
  isReflected?: boolean;
}

export interface PlayerProjectileOpts {
  x: number;
  y: number;
  angleRad: number;
  speed: number;
  damage: number;
  textureKey: string;
  tint: number;
  lifetimeMs?: number;
  knockback?: number;
  pierceCount?: number;
  aoeRadius?: number;
  piercesShield?: boolean;
  breaksShield?: boolean;
  isMagicBolt?: boolean;
  scale?: number;
  style?: HitStyleOpts;
}

export class CombatSystem {
  readonly enemyBullets: Phaser.Physics.Arcade.Group;
  readonly playerBullets: Phaser.Physics.Arcade.Group;
  private readonly bulletMeta = new Map<Phaser.Physics.Arcade.Image, BulletData>();
  private readonly damageResolver: DamageResolver;
  private getHarvestFn?: () => HarvestManager | undefined;
  private getCritChanceFn?: () => number;
  private getPlayerFn?: () => Player | undefined;
  private comboCount = 0;
  private comboResetTimer?: Phaser.Time.TimerEvent;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly vfx: VfxManager,
  ) {
    this.enemyBullets = scene.physics.add.group({ allowGravity: false, maxSize: 80 });
    this.playerBullets = scene.physics.add.group({ allowGravity: false, maxSize: 56 });
    this.damageResolver = new DamageResolver(
      scene,
      vfx,
      (isCrit, color) => this.bumpCombo(isCrit, color),
      () => this.getCritChanceFn?.() ?? BALANCE.player.baseCritChance,
      () => this.getPlayerFn?.(),
    );
  }

  setHarvestProvider(fn: () => HarvestManager | undefined): void { this.getHarvestFn = fn; }
  setCritChanceProvider(fn: () => number): void { this.getCritChanceFn = fn; }
  setPlayerProvider(fn: () => Player | undefined): void { this.getPlayerFn = fn; }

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

  spawnReflectedBullet(x: number, y: number, angleRad: number, damage: number = BALANCE.parry.reflectDamage): void {
    const bullet = this.playerBullets.create(x, y, TEXTURE_KEYS.reflectedBullet) as Phaser.Physics.Arcade.Image | null;
    if (!bullet) return;
    bullet.setDepth(DEPTH.projectile).setCircle(4, 1, 1);
    const speed = BALANCE.parry.reflectSpeed;
    (bullet.body as Phaser.Physics.Arcade.Body).setVelocity(Math.cos(angleRad) * speed, Math.sin(angleRad) * speed);
    const timer = this.scene.time.delayedCall(2200, () => this.destroyBullet(bullet));
    this.bulletMeta.set(bullet, {
      damage: Math.max(1, Math.round(damage)),
      timer,
      piercesShield: true,
      isReflected: true,
      style: { isHeavy: true, impactColor: 0xfacc15, impactCss: '#facc15', skipCritAndCounter: true },
    });
  }

  spawnPlayerProjectile(opts: PlayerProjectileOpts): void {
    const tex = this.scene.textures.exists(opts.textureKey) ? opts.textureKey : TEXTURE_KEYS.reflectedBullet;
    const bullet = this.playerBullets.create(opts.x, opts.y, tex) as Phaser.Physics.Arcade.Image | null;
    if (!bullet) return;
    bullet
      .setDepth(DEPTH.projectile + 1)
      .setRotation(opts.angleRad)
      .setTint(opts.tint)
      .setBlendMode(opts.isMagicBolt ? Phaser.BlendModes.ADD : Phaser.BlendModes.NORMAL);
    if (opts.isMagicBolt) {
      bullet.setCircle(5, 1, 1).setScale(opts.scale ?? 1.15);
    } else {
      bullet.setSize(16, 10).setScale(opts.scale ?? 1.0);
    }
    (bullet.body as Phaser.Physics.Arcade.Body).setVelocity(
      Math.cos(opts.angleRad) * opts.speed,
      Math.sin(opts.angleRad) * opts.speed,
    );
    const timer = this.scene.time.delayedCall(opts.lifetimeMs ?? 920, () => this.destroyBullet(bullet));
    this.bulletMeta.set(bullet, {
      damage: opts.damage,
      timer,
      style: opts.style,
      aoeRadius: opts.aoeRadius,
      pierceLeft: opts.pierceCount ?? 0,
      hitIds: new Set<number>(),
      piercesShield: opts.piercesShield ?? true,
      breaksShield: opts.breaksShield ?? false,
      knockback: opts.knockback ?? 100,
      isMagicBolt: opts.isMagicBolt,
    });
  }

  drawLightningBolt(x1: number, y1: number, x2: number, y2: number, color = 0x38bdf8): void {
    this.damageResolver.drawLightningBolt(x1, y1, x2, y2, color);
  }

  triggerConduitBolt(px: number, py: number, dmg: number, enemies: readonly EnemyBase[]): void {
    this.damageResolver.triggerConduitBolt(px, py, dmg, enemies);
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
        const res = this.damageResolver.applyDamageToEnemy(
          enemy, originX, originY, dx, dy, damage, knockback, isSkill, piercesShield, breaksShield, style, enemies,
        );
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
        const res = this.damageResolver.applyDamageToEnemy(
          enemy, cx, cy, dx, dy, damage, knockback, isSkill, piercesShield, breaksShield, style, enemies,
        );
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
    if (!bullet.active) return;
    const meta = this.bulletMeta.get(bullet);
    if (meta?.aoeRadius) {
      const col = meta.style?.impactColor ?? 0xc084fc;
      this.vfx.playSprite({ key: 'vfx_crit_star', x: bullet.x, y: bullet.y, scale: 0.72, tint: col, additive: true });
      this.vfx.spawnShockwave(bullet.x, bullet.y, Math.max(1.8, meta.aoeRadius / 26), col, 200, 10);
      this.getHarvestFn?.()?.hitInCircle(bullet.x, bullet.y, meta.aoeRadius * 0.7);
    } else if (meta?.hitIds) {
      this.vfx.spawnDeflectSparks(bullet.x, bullet.y, 4);
      this.getHarvestFn?.()?.hitInCircle(bullet.x, bullet.y, 20);
    }
    this.destroyBullet(bullet);
  }

  handlePlayerBulletOverlap(player: Player, bulletObj: Phaser.GameObjects.GameObject): void {
    const bullet = bulletObj as Phaser.Physics.Arcade.Image;
    if (!bullet.active) return;

    const incomingDamage = this.bulletMeta.get(bullet)?.damage ?? ENEMY_BALANCE.ranged.damage;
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
      const reflectDmg = computeReflectedProjectileDamage(player.getAttackDamage(), incomingDamage);
      this.spawnReflectedBullet(bullet.x, bullet.y, reflectAngle, reflectDmg);
      this.destroyBullet(bullet);
      return;
    }

    const damage = incomingDamage;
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
    const meta = this.bulletMeta.get(bullet);
    if (meta?.hitIds?.has(enemy.enemyId)) return;
    meta?.hitIds?.add(enemy.enemyId);

    const dmg = meta?.damage ?? BALANCE.parry.reflectDamage;
    const allEnemies = this.getPlayerFn?.()?.getEnemies();
    const style = meta?.style ?? { isHeavy: true, impactColor: 0xfacc15, impactCss: '#facc15' };

    if (meta?.aoeRadius && allEnemies) {
      const col = style.impactColor ?? 0xc084fc;
      const blastKey = meta.aoeRadius >= 70 && this.scene.textures.exists('vfx_boss_explosion') ? 'vfx_boss_explosion' : 'vfx_crit_star';
      this.vfx.playSprite({ key: blastKey, x: bullet.x, y: bullet.y, scale: Math.min(1.5, Math.max(0.85, meta.aoeRadius / 62)), tint: col, additive: true });
      this.vfx.spawnShockwave(bullet.x, bullet.y, meta.aoeRadius / 19, col, 240, 12);
      const aoeIds = new Set<number>();
      this.performCircleHit(
        bullet.x, bullet.y, meta.aoeRadius,
        dmg, meta.knockback ?? 105, false, aoeIds, allEnemies,
        meta.piercesShield ?? true, meta.breaksShield ?? false, style,
      );
      if ((meta.pierceLeft ?? 0) > 0) {
        meta.pierceLeft = (meta.pierceLeft ?? 0) - 1;
        return;
      }
      this.destroyBullet(bullet);
      return;
    }

    this.vfx.spawnDeflectSparks(bullet.x, bullet.y, 5);
    const res = this.damageResolver.applyDamageToEnemy(
      enemy, bullet.x, bullet.y,
      enemy.hitboxCenterX - bullet.x, enemy.hitboxCenterY - bullet.y,
      dmg, meta?.knockback ?? 120, !meta?.hitIds, meta?.piercesShield ?? true, meta?.breaksShield ?? false,
      style, allEnemies,
    );
    if (res.landed) {
      this.vfx.triggerHitstop(res.crit ? 45 : 22);
      AudioManager.playHitImpact(Boolean(style.isHeavy), res.crit);
    }

    if (meta && (meta.pierceLeft ?? 0) > 0) {
      meta.pierceLeft = (meta.pierceLeft ?? 0) - 1;
      return;
    }
    this.destroyBullet(bullet);
  }

  private bumpCombo(isCrit: boolean, color: string): void {
    this.comboCount += 1;
    this.getPlayerFn?.()?.setMomentumStreak(this.comboCount);
    if (this.comboResetTimer) this.comboResetTimer.remove(false);
    EventBus.emit('combat:combo', { count: this.comboCount, isCrit, color });
    this.comboResetTimer = this.scene.time.delayedCall(2900, () => {
      this.comboCount = 0;
      this.getPlayerFn?.()?.setMomentumStreak(0);
      EventBus.emit('combat:combo', { count: 0, isCrit: false, color: '#38bdf8' });
    });
  }

  private destroyBullet(bullet: Phaser.Physics.Arcade.Image): void {
    const meta = this.bulletMeta.get(bullet);
    if (meta) { meta.timer.remove(false); this.bulletMeta.delete(bullet); }
    if (bullet.active) bullet.destroy();
  }

  clearBullets(): void {
    for (const meta of this.bulletMeta.values()) meta.timer.remove(false);
    this.bulletMeta.clear();
    if (this.enemyBullets?.children) this.enemyBullets.clear(true, true);
    if (this.playerBullets?.children) this.playerBullets.clear(true, true);
  }

  destroy(): void {
    if (this.comboResetTimer) this.comboResetTimer.remove(false);
    this.clearBullets();
  }
}
