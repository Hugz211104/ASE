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

  tick(deltaMs: number, blockHeld: boolean): void {
    this.lockMs = Math.max(0, this.lockMs - deltaMs);
    this.regenDelayMs = Math.max(0, this.regenDelayMs - deltaMs);
    if (!blockHeld && this.regenDelayMs <= 0 && this.guard < this.maxGuard) {
      this.guard = Math.min(this.maxGuard, this.guard + (BALANCE.block.regenPerSec * deltaMs) / 1000);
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
    vfx.triggerHitstop(BALANCE.parry.hitstopMs);
    vfx.spawnParryBurst(hitX, hitY);
    vfx.spawnTextPopup(playerCenterX, playerY - 22, t('combat.parry'), '#f4c542');
    vfx.shakeCamera(95, 0.005);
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
    vfx.spawnDamagePopup(playerCenterX, playerY, reducedDamage, '#7dd3fc');

    if (this.guard <= 0) {
      this.lockMs = BALANCE.block.breakLockMs;
      AudioManager.playGuardBreak();
      vfx.spawnTextPopup(playerCenterX, playerY - 26, t('combat.guard_break'), '#ff4d6d');
      vfx.shakeCamera(170, 0.009);
      const dx = playerCenterX - fromX;
      const dy = playerCenterY - fromY;
      const dist = Math.hypot(dx, dy) || 1;
      return { reducedDamage, broke: true, kbX: (dx / dist) * 120, kbY: (dy / dist) * 120 };
    }

    AudioManager.playBlockHit();
    return { reducedDamage, broke: false, kbX: 0, kbY: 0 };
  }
}
