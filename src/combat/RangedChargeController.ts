import Phaser from 'phaser';
import { GENSHIN_VFX_KEYS } from '../assets/GenshinVfxManifest';
import { AudioManager } from '../audio/AudioManager';
import { DEPTH } from '../config/constants';
import { ELEMENT_META } from '../config/elementConfig';
import { WEAPON_ARCHETYPES } from '../config/weaponsConfig';
import { EventBus } from '../core/EventBus';
import type { CombatSystem } from './CombatSystem';
import type { PlayerActionHost } from './PlayerActions';
import {
  CHARGE_TIER_THRESHOLDS_MS,
  computeChargeTier,
  getChargedShotSpec,
  isChargeableWeapon,
  type ChargeTier,
} from './RangedChargeModel';
import type { VfxManager } from './VfxManager';

const TIER_COLORS: Readonly<Record<ChargeTier, number>> = {
  0: 0x94a3b8,
  1: 0x38bdf8,
  2: 0xfacc15,
  3: 0xf97316,
};

/**
 * Handles hold-to-charge mechanics for Bow and Staff (up to 3 charge tiers)
 * with live ground ring + tier pips visual feedback and release firing.
 */
export class RangedChargeController {
  private readonly gfx: Phaser.GameObjects.Graphics;
  private charging = false;
  private heldMs = 0;
  private currentTier: ChargeTier = 0;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly combat: CombatSystem,
    private readonly vfx: VfxManager,
  ) {
    this.gfx = scene.add.graphics().setDepth(DEPTH.vfx + 1).setVisible(false);
  }

  get isCharging(): boolean {
    return this.charging;
  }

  begin(host: PlayerActionHost): boolean {
    if (!isChargeableWeapon(host.getMainWeaponType())) return false;
    this.charging = true;
    this.heldMs = 0;
    this.currentTier = 0;
    this.gfx.setVisible(true);
    return true;
  }

  cancel(): void {
    this.charging = false;
    this.heldMs = 0;
    this.currentTier = 0;
    this.gfx.clear().setVisible(false);
  }

  tick(host: PlayerActionHost, deltaMs: number, stillHeld: boolean): boolean {
    if (!this.charging) return false;
    const wt = host.getMainWeaponType();
    if (!isChargeableWeapon(wt)) {
      this.cancel();
      return false;
    }

    if (!stillHeld) {
      this.release(host, wt);
      return true;
    }

    const spdBoost = Math.max(0.75, Math.min(1.6, host.getAttackSpeedMult()));
    this.heldMs += deltaMs * spdBoost;
    const nextTier = computeChargeTier(this.heldMs);
    if (nextTier > this.currentTier) {
      this.currentTier = nextTier;
      const col = TIER_COLORS[nextTier];
      this.vfx.spawnShockwave(host.body.center.x, host.body.center.y, 1.3 + nextTier * 0.45, col, 200, 10);
      const label = nextTier === 3 ? '★ TẦNG 3 MAX!' : `✦ TẦNG ${nextTier}`;
      this.vfx.spawnTextPopup(host.body.center.x, host.y - 28, label, nextTier === 3 ? '#fb923c' : nextTier === 2 ? '#fde047' : '#7dd3fc');
      AudioManager.playSlash(nextTier - 1);
    }

    this.drawChargeVisual(host);
    return false;
  }

  private drawChargeVisual(host: PlayerActionHost): void {
    const cx = host.body.center.x;
    const cy = host.body.center.y;
    const aim = host.getAimAngle();
    host.visual.setFlipX(Math.cos(aim) < 0);
    const ratio = Math.min(1, this.heldMs / CHARGE_TIER_THRESHOLDS_MS.tier3);
    const col = TIER_COLORS[this.currentTier];

    this.gfx.clear().setVisible(true);
    this.gfx.lineStyle(2, 0x0f172a, 0.7).strokeCircle(cx, cy + 4, 20);
    this.gfx.lineStyle(2.5, col, 0.92);
    this.gfx.beginPath();
    this.gfx.arc(cx, cy + 4, 20, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * ratio, false);
    this.gfx.strokePath();

    // 3 tier pips beneath the player so charge level is readable at a glance
    for (let i = 1; i <= 3; i += 1) {
      const px = cx + (i - 2) * 9;
      const py = cy + 28;
      this.gfx.fillStyle(this.currentTier >= i ? TIER_COLORS[i as ChargeTier] : 0x334155, 0.95);
      this.gfx.fillCircle(px, py, this.currentTier >= i ? 3.2 : 2.2);
    }
  }

  private release(host: PlayerActionHost, wt: 'bow' | 'staff'): void {
    const tier = this.currentTier;
    const spec = getChargedShotSpec(wt, tier);
    const arch = WEAPON_ARCHETYPES[wt];
    const elem = host.getMainElement();
    const color = elem !== 'physical' ? ELEMENT_META[elem].tint : (tier >= 2 ? TIER_COLORS[tier] : arch.colors.slash);
    const angle = host.getAimAngle();
    const cx = host.body.center.x;
    const cy = host.body.center.y - 4;
    const muzzleX = cx + Math.cos(angle) * 16;
    const muzzleY = cy + Math.sin(angle) * 16;
    const dmg = host.getAttackDamage() * arch.damageMult * spec.damageMult;
    const kb = 120 * arch.knockbackMult * (1 + tier * 0.25);

    const hitStyle = {
      impactColor: color,
      impactCss: elem !== 'physical' ? ELEMENT_META[elem].color : arch.colors.css,
      hitstopMs: tier >= 3 ? 65 : undefined,
      element: elem,
      damageCategory: arch.damageCategory,
    };

    for (const off of spec.spreadsRad) {
      this.combat.spawnPlayerProjectile({
        x: muzzleX,
        y: muzzleY,
        angleRad: angle + off,
        speed: spec.speed,
        damage: dmg,
        textureKey: wt === 'bow' ? 'player_arrow' : 'player_magic_bolt',
        tint: color,
        lifetimeMs: spec.lifetimeMs,
        knockback: kb,
        pierceCount: spec.pierceCount,
        aoeRadius: spec.aoeRadius > 0 ? spec.aoeRadius : undefined,
        piercesShield: true,
        breaksShield: spec.breaksShield,
        isMagicBolt: wt === 'staff',
        scale: spec.scale,
        style: hitStyle,
      });
    }
    if (tier >= 2) {
      this.vfx.spawnShockwave(muzzleX, muzzleY, 1.5 + tier * 0.55, color, 220, 10);
    }

    EventBus.emit('combat:weapon_strike', { hand: 'main', isFinisher: tier >= 2 });
    this.vfx.spawnWeaponSlash({
      weaponType: wt,
      evoStage: host.getMainEvoStage(),
      x: muzzleX,
      y: muzzleY,
      angleRad: angle,
      range: 28 + tier * 8,
      arcDeg: 75 + tier * 15,
      flip: false,
      isFinisher: tier >= 2,
      customColor: color,
    });
    if (tier >= 3) {
      if (this.scene.textures.exists(GENSHIN_VFX_KEYS.speedRadial) && this.scene.anims.exists(GENSHIN_VFX_KEYS.speedRadial)) {
        const sp = this.scene.add
          .sprite(cx, cy, GENSHIN_VFX_KEYS.speedRadial)
          .setScale(1.35)
          .setTint(color)
          .setAlpha(0.75)
          .setDepth(DEPTH.vfx + 4)
          .setBlendMode(Phaser.BlendModes.ADD);
        sp.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => sp.destroy());
        sp.play(GENSHIN_VFX_KEYS.speedRadial);
      }
      AudioManager.playHeavySlam();
      this.vfx.shakeCamera(110, 0.005);
    } else {
      AudioManager.playSlash(tier);
    }

    this.cancel();
  }

  destroy(): void {
    this.gfx.destroy();
  }
}
