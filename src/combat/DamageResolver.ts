import Phaser from 'phaser';
import { AudioManager } from '../audio/AudioManager';
import { BALANCE } from '../config/balance';
import { DEPTH } from '../config/constants';
import { computeCounterMultiplier, ELEMENT_META, type DamageCategory, type ElementType } from '../config/elementConfig';
import { WEAPON_ARCHETYPES } from '../config/weaponsConfig';
import { I18n } from '../core/I18n';
import type { EnemyBase } from '../entities/EnemyBase';
import type { Player } from '../entities/Player';
import type { VfxManager } from './VfxManager';

export interface HitStyleOpts {
  isHeavy?: boolean;
  impactColor?: number;
  impactCss?: string;
  delayedPhantom?: boolean;
  hitstopMs?: number;
  element?: ElementType;
  damageCategory?: DamageCategory;
  hitCadenceMs?: number;
  skipCritAndCounter?: boolean;
}

export class DamageResolver {
  private vampHitCounter = 0;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly vfx: VfxManager,
    private readonly bumpCombo: (isCrit: boolean, color: string) => void,
    private readonly getCritChance: () => number,
    private readonly getPlayer: () => Player | undefined,
  ) {}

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
      const res = next.takeHit(baseDmg * 0.42, 0, 0, curX, curY, true, false);
      if (res.appliedDamage > 0) {
        this.vfx.spawnDamagePopup(nx, next.y, res.appliedDamage, '#38bdf8', '10.5px', false);
        this.bumpCombo(false, '#38bdf8');
      }
      curX = nx; curY = ny;
      bounced = true;
    }
    if (bounced) AudioManager.playLightningZap();
  }

  applyDamageToEnemy(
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
    const player = this.getPlayer();
    const dist = Math.hypot(dx, dy) || 1;
    const skipCritAndCounter = Boolean(style?.skipCritAndCounter);
    const critChance = this.getCritChance();
    const critMult = player ? player.getCritDamageMult() : BALANCE.player.critDamageMult;
    const isCrit = !skipCritAndCounter && Math.random() < critChance;

    const isExecute = !skipCritAndCounter && Boolean(player?.hasAspect('executioner') && enemy.hpRatio < 0.35);
    const atkElem: ElementType = style?.element ?? player?.getMainElement() ?? 'physical';
    const atkCat: DamageCategory =
      style?.damageCategory ?? WEAPON_ARCHETYPES[player?.getMainWeaponType() ?? 'longsword'].damageCategory;
    const counter = skipCritAndCounter
      ? { mult: 1.0, verdict: 'neutral' as const, matchedReasons: 0 }
      : computeCounterMultiplier(atkElem, atkCat, enemy.monsterTag, player?.getCounterBonusPct() ?? 0);

    let rawAmount = (isCrit ? baseDamage * critMult : baseDamage) * counter.mult;
    if (isExecute) rawAmount *= 1.28;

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
      style?.hitCadenceMs,
    );

    if (res.blocked || res.appliedDamage <= 0) return { landed: false, crit: false };

    const isHeavy = Boolean(style?.isHeavy || isExecute);
    this.vfx.spawnHitImpact(ex, cy, Math.atan2(dy, dx), isCrit, isSkill, isHeavy, style?.impactColor);
    if (isCrit) this.vfx.shakeCamera(110, 0.0065);
    else if (isHeavy) this.vfx.shakeCamera(95, 0.0055);
    const color = isExecute
      ? '#fb923c'
      : isCrit
        ? '#ffd166'
        : counter.verdict === 'super'
          ? (atkElem !== 'physical' ? ELEMENT_META[atkElem].color : '#fef08a')
          : counter.verdict === 'resist'
            ? '#94a3b8'
            : enemy.isStaggered
              ? '#f4c542'
              : style?.impactCss ?? (isSkill ? '#4cc9f0' : '#ffffff');
    this.vfx.spawnDamagePopup(
      ex, ey, res.appliedDamage, color,
      isCrit || isExecute || counter.verdict === 'super' ? '14px' : isHeavy ? '12.5px' : '10.5px',
      isCrit || isExecute,
    );
    if (counter.verdict === 'super') {
      const tag = I18n.getLang() === 'vi'
        ? (counter.matchedReasons >= 2 ? 'SIÊU KHẮC CHẾ!' : 'KHẮC CHẾ!')
        : (counter.matchedReasons >= 2 ? 'DOUBLE WEAK!' : 'EFFECTIVE!');
      this.vfx.spawnTextPopup(ex, ey - 24, tag, color);
    } else if (counter.verdict === 'resist') {
      this.vfx.spawnTextPopup(ex, ey - 22, I18n.getLang() === 'vi' ? 'KHÁNG' : 'RESIST', '#94a3b8');
    }
    this.bumpCombo(isCrit, color);

    if (player && !player.isDead && player.getLifesteal() > 0) {
      const healAmt = Math.max(1, Math.round(res.appliedDamage * player.getLifesteal()));
      player.healFlat(healAmt, true);
    }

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

    if (player && allEnemies && player.getChainLightningChance() > 0 && Math.random() < player.getChainLightningChance()) {
      this.triggerChainLightning(enemy, player.getAttackDamage(), allEnemies);
    }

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
}
