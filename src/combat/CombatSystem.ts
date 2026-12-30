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
  private getPlayerFn?: () => Player | undefined;
  private comboCount = 0;
  private vampHitCounter = 0;
  private comboResetTimer?: Phaser.Time.TimerEvent;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly vfx: VfxManager,
  ) {
    this.enemyBullets = scene.physics.add.group({ allowGravity: false, maxSize: 80 });
    this.playerBullets = scene.physics.add.group({ allowGravity: false, maxSize: 32 });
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

  spawnReflectedBullet(x: number, y: number, angleRad: number): void {
    const bullet = this.playerBullets.create(x, y, TEXTURE_KEYS.reflectedBullet) as Phaser.Physics.Arcade.Image | null;
    if (!bullet) return;
    bullet.setDepth(DEPTH.projectile).setCircle(4, 1, 1);
    const speed = BALANCE.parry.reflectSpeed;
    (bullet.body as Phaser.Physics.Arcade.Body).setVelocity(Math.cos(angleRad) * speed, Math.sin(angleRad) * speed);
    const timer = this.scene.time.delayedCall(2200, () => this.destroyBullet(bullet));
    this.bulletMeta.set(bullet, { damage: BALANCE.parry.reflectDamage, timer });
  }

  drawLightningBolt(x1: number, y1: number, x2: number, y2: number, color = 0x38bdf8): void {
    const g = this.scene.add.graphics().setDepth(DEPTH.vfx + 3).setBlendMode(Phaser.BlendModes.ADD);
    const segs = 5;
    const pts: Array<[number, number]> = [[x1, y1]];
    for (let i = 1; i < segs; i += 1) {
      const t = i / segs;
      pts.push([
        Phaser.Math.Linear(x1, x2, t) + Phaser.Math.Between(-9, 9),
        Phaser.Math.Linear(y1, y2, t) + Phaser.Math.Between(-9, 9),
      ]);
    }
    pts.push([x2, y2]);
    g.lineStyle(5, color, 0.55);
    for (let i = 0; i < pts.length - 1; i += 1) g.lineBetween(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1]);
    g.lineStyle(2, 0xffffff, 1);
    for (let i = 0; i < pts.length - 1; i += 1) g.lineBetween(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1]);
    this.scene.tweens.add({ targets: g, alpha: 0, duration: 210, ease: 'Quad.Out', onComplete: () => g.destroy() });
  }

  triggerConduitBolt(px: number, py: number, dmg: number, enemies: readonly EnemyBase[]): void {
    let best: EnemyBase | undefined;
    let bestD = 185;
    for (const e of enemies) {
      if (!e.alive) continue;
      const d = Math.hypot(e.hitboxCenterX - px, e.hitboxCenterY - py);
      if (d < bestD) { bestD = d; best = e; }
    }
    if (!best) return;
    const ex = best.hitboxCenterX;
    const ey = best.hitboxCenterY;
    this.drawLightningBolt(ex, ey - 75, ex, ey, 0x38bdf8);
    this.vfx.playSprite({ key: 'vfx_crit_star', x: ex, y: ey, scale: 0.56, tint: 0x38bdf8, additive: true });
    AudioManager.playLightningZap();
    const res = best.takeHit(dmg, 0, 0, px, py, true, false);
    if (res.appliedDamage > 0) {
      this.vfx.spawnDamagePopup(ex, best.y, res.appliedDamage, '#38bdf8', '11.5px', false);
      this.bumpCombo(false, '#38bdf8');
    }
  }

  private triggerChainLightning(source: EnemyBase, baseDmg: number, enemies: readonly EnemyBase[]): void {
    const struck = new Set<number>([source.enemyId]);
    let curX = source.hitboxCenterX;
    let curY = source.hitboxCenterY;
    let bounced = false;
    for (let jump = 0; jump < 3; jump += 1) {
      let next: EnemyBase | undefined;
      let bestD = 145;
      for (const e of enemies) {
        if (!e.alive || struck.has(e.enemyId)) continue;
        const d = Math.hypot(e.hitboxCenterX - curX, e.hitboxCenterY - curY);
        if (d < bestD) { bestD = d; next = e; }
      }
      if (!next) break;
      struck.add(next.enemyId);
      const nx = next.hitboxCenterX;
      const ny = next.hitboxCenterY;
      this.drawLightningBolt(curX, curY, nx, ny, 0x38bdf8);
      const res = next.takeHit(baseDmg * 0.65, 0, 0, curX, curY, true, false);
      if (res.appliedDamage > 0) {
        this.vfx.spawnDamagePopup(nx, next.y, res.appliedDamage, '#38bdf8', '10.5px', false);
        this.bumpCombo(false, '#38bdf8');
      }
      curX = nx; curY = ny;
      bounced = true;
    }
    if (bounced) AudioManager.playLightningZap();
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
        const res = this.applyDamageToEnemy(enemy, originX, originY, dx, dy, damage, knockback, isSkill, piercesShield, breaksShield, style, enemies);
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
        const res = this.applyDamageToEnemy(enemy, cx, cy, dx, dy, damage, knockback, isSkill, piercesShield, breaksShield, style, enemies);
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
    this.getPlayerFn?.()?.setMomentumStreak(this.comboCount);
    if (this.comboResetTimer) this.comboResetTimer.remove(false);
    EventBus.emit('combat:combo', { count: this.comboCount, isCrit, color });
    this.comboResetTimer = this.scene.time.delayedCall(2900, () => {
      this.comboCount = 0;
      this.getPlayerFn?.()?.setMomentumStreak(0);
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
    allEnemies?: readonly EnemyBase[],
  ): { landed: boolean; crit: boolean } {
    const player = this.getPlayerFn?.();
    const dist = Math.hypot(dx, dy) || 1;
    const critChance = this.getCritChanceFn?.() ?? BALANCE.player.baseCritChance;
    const critMult = player ? player.getCritDamageMult() : BALANCE.player.critDamageMult;
    const isCrit = Math.random() < critChance;

    // Legendary Aspect: Executioner (+55% dmg below 38% HP)
    const isExecute = Boolean(player?.hasAspect('executioner') && enemy.hpRatio < 0.38);
    let rawAmount = isCrit ? baseDamage * critMult : baseDamage;
    if (isExecute) rawAmount *= 1.55;

    const ex = enemy.hitboxCenterX;
    const ey = enemy.y;
    const cy = enemy.hitboxCenterY;
    const wasAlive = enemy.alive;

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
      const isHeavy = Boolean(style?.isHeavy || isExecute);
      this.vfx.spawnHitImpact(ex, cy, Math.atan2(dy, dx), isCrit, isSkill, isHeavy, style?.impactColor);
      if (isCrit) this.vfx.shakeCamera(110, 0.0065);
      else if (isHeavy) this.vfx.shakeCamera(95, 0.0055);
      const color = isExecute ? '#fb923c' : isCrit ? '#ffd166' : enemy.isStaggered ? '#f4c542' : style?.impactCss ?? (isSkill ? '#4cc9f0' : '#ffffff');
      this.vfx.spawnDamagePopup(ex, ey, res.appliedDamage, color, isCrit || isExecute ? '14px' : isHeavy ? '12.5px' : '10.5px', isCrit || isExecute);
      this.bumpCombo(isCrit, color);

      // Lifesteal healing!
      if (player && !player.isDead && player.getLifesteal() > 0) {
        const healAmt = Math.max(1, Math.round(res.appliedDamage * player.getLifesteal()));
        player.healFlat(healAmt, true);
      }

      // Legendary Aspect: Vampiric Frenzy (every 4th hit triggers crimson heal wave!)
      if (player && !player.isDead && player.hasAspect('vampiric_frenzy')) {
        this.vampHitCounter += 1;
        if (this.vampHitCounter >= 4) {
          this.vampHitCounter = 0;
          const vHeal = Math.max(4, Math.round(player.currentMaxHp * 0.07));
          player.healFlat(vHeal, true);
          this.vfx.spawnShockwave(player.hitboxCenterX, player.hitboxCenterY, 2.0, 0xf43f5e, 240, 12);
          this.vfx.spawnTextPopup(player.hitboxCenterX, player.y - 22, `+${vHeal} HP`, '#f43f5e');
        }
      }

      // Legendary Aspect / Talent: Chain Lightning!
      if (player && allEnemies && player.getChainLightningChance() > 0 && Math.random() < player.getChainLightningChance()) {
        this.triggerChainLightning(enemy, player.getAttackDamage(), allEnemies);
      }

      // Legendary Aspect: Frost Shatter on Crit!
      if (isCrit && player?.hasAspect('frost_shatter') && allEnemies) {
        this.vfx.spawnShockwave(ex, cy, 2.8, 0x67e8f9, 260, 14);
        const frostDmg = Math.round(player.getAttackDamage() * 0.45);
        for (const other of allEnemies) {
          if (!other.alive || other.enemyId === enemy.enemyId) continue;
          if (Math.hypot(other.hitboxCenterX - ex, other.hitboxCenterY - cy) <= 72) {
            other.takeHit(frostDmg, 0, 0, ex, cy, true, false);
            other.applyStagger(350);
            this.vfx.spawnDamagePopup(other.hitboxCenterX, other.y, frostDmg, '#67e8f9', '10px', false);
          }
        }
      }

      // Legendary Aspect: Inferno Nova on Kill!
      if (wasAlive && !enemy.alive && player?.hasAspect('inferno_nova') && allEnemies) {
        this.vfx.playSprite({ key: 'vfx_boss_explosion', x: ex, y: cy, scale: 1.05, tint: 0xf97316, additive: true });
        this.vfx.shakeCamera(160, 0.008);
        AudioManager.playHeavySlam();
        const blastDmg = Math.round(player.getAttackDamage() * 1.3);
        for (const other of allEnemies) {
          if (!other.alive || other.enemyId === enemy.enemyId) continue;
          if (Math.hypot(other.hitboxCenterX - ex, other.hitboxCenterY - cy) <= 84) {
            other.takeHit(blastDmg, 0, 0, ex, cy, true, false);
            this.vfx.spawnDamagePopup(other.hitboxCenterX, other.y, blastDmg, '#fb923c', '12px', true);
          }
        }
      }

      // Katana Iaido delayed phantom after-slash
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
