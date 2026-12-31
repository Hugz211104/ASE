import type { PlayerState } from '../config/constants';

/**
 * Deflect / Parry is the highest-priority combat command:
 * it immediately animation-cancels any active attack, dash, block, or sword skill (Q/E/R)
 * so the player can always deflect incoming strikes on reaction.
 */
export function canForceDeflect(
  state: PlayerState | null | undefined,
  isDead: boolean,
  parryCooldownMs: number,
): boolean {
  if (isDead || state === 'DEAD' || state === 'GUARD_BREAK') return false;
  return parryCooldownMs <= 0;
}
