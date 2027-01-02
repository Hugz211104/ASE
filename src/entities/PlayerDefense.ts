import { MANA_PER_DEFLECT, MANA_REGEN_DELAY_MS, MANA_REGEN_PER_SEC } from '../combat/ElixirAndMana';
import { AudioManager } from '../audio/AudioManager';
import type { VfxManager } from '../combat/VfxManager';
import { BALANCE } from '../config/balance';
import { t } from '../core/I18n';
import type { EnemyBase } from './EnemyBase';

export class PlayerDefense {
  maxGuard: number = BALANCE.block.maxGuard;
  guard: number = BALANCE.block.maxGuard;
  private regenDelayMs = 0;
  private lockMs = 0;

  get isBroken(): boolean {
    return this.lockMs > 0;
  }

  get guardRatio(): number {
    return Math.max(0, Math.min(1, this.guard / Math.max(1, this.maxGuard)));
  }

  setMaxGuard(val: number): void {
    const delta = val - this.maxGuard;
    this.maxGuard = Math.max(20, Math.round(val));
    if (delta > 0) this.guard = Math.min(this.maxGuard, this.guard + delta);
    else this.guard = Math.min(this.maxGuard, this.guard);
  }

  refillFull(): void {
    this.guard = this.maxGuard;
    this.lockMs = 0;
  }

  canBlock(): boolean {
    return this.lockMs <= 0 && this.guard > 0;
  }

  spendMana(cost: number): boolean {
    if (this.guard < cost) return false;
    this.guard = Math.max(0, this.guard - cost);
    this.regenDelayMs = Math.max(this.regenDelayMs, MANA_REGEN_DELAY_MS);
    return true;
  }

  restoreMana(amount: number): void {
    this.guard = Math.min(this.maxGuard, this.guard + amount);
  }

  tick(deltaMs: number, blockHeld: boolean, regenMult = 1): void {
    this.lockMs = Math.max(0, this.lockMs - deltaMs);
    this.regenDelayMs = Math.max(0, this.regenDelayMs - deltaMs);
    if (!blockHeld && this.regenDelayMs <= 0 && this.guard < this.maxGuard) {
      this.guard = Math.min(this.maxGuard, this.guard + (MANA_REGEN_PER_SEC * regenMult * deltaMs) / 1000);
    }
  }

  triggerParrySuccess(
    playerY: number,
    playerCenterX: number,
    hitX: number,
    hitY: number,
    vfx: VfxManager,
    attacker?: EnemyBase,
  ): void {
    AudioManager.playParrySuccess();
    this.restoreMana(MANA_PER_DEFLECT);
    vfx.triggerHitstop(BALANCE.parry.hitstopMs + 20);
    vfx.spawnParryBurst(hitX, hitY);
    vfx.spawnTextPopup(playerCenterX, playerY - 22, t('combat.parry'), '#f4c542');
    vfx.shakeCamera(115, 0.006);
    if (attacker && attacker.alive) {
      attacker.applyStagger(BALANCE.parry.staggerMs);
      vfx.spawnTextPopup(attacker.hitboxCenterX, attacker.y - 26, t('combat.stagger'), '#ffe066');
    }
  }

  applyBlockImpact(
    amount: number,
    guardCost: number,
    playerCenterX: number,
    playerCenterY: number,
    playerY: number,
    fromX: number,
    fromY: number,
    vfx: VfxManager,
  ): { reducedDamage: number; broke: boolean; kbX: number; kbY: number } {
    this.guard = Math.max(0, this.guard - guardCost);
    this.regenDelayMs = BALANCE.block.regenDelayMs;
    const reducedDamage = Math.max(1, Math.round(amount * (1 - BALANCE.block.damageReduction)));
    const angle = Math.atan2(fromY - playerCenterY, fromX - playerCenterX);
    vfx.spawnBlockFlash(playerCenterX, playerCenterY - 2, angle);
    vfx.spawnDeflectSparks(playerCenterX + Math.cos(angle) * 14, playerCenterY + Math.sin(angle) * 14, 7);
    vfx.spawnDamagePopup(playerCenterX, playerY, reducedDamage, '#7dd3fc');
    vfx.shakeCamera(75, 0.004);

    if (this.guard <= 0) {
      this.lockMs = BALANCE.block.breakLockMs;
      AudioManager.playGuardBreak();
      vfx.spawnTextPopup(playerCenterX, playerY - 26, t('combat.guard_break'), '#ff4d6d');
      vfx.flashScreen(0xef4444, 0.22, 180);
      vfx.shakeCamera(200, 0.01);
      const dx = playerCenterX - fromX;
      const dy = playerCenterY - fromY;
      const dist = Math.hypot(dx, dy) || 1;
      return { reducedDamage, broke: true, kbX: (dx / dist) * 135, kbY: (dy / dist) * 135 };
    }

    AudioManager.playBlockHit();
    return { reducedDamage, broke: false, kbX: 0, kbY: 0 };
  }
}
