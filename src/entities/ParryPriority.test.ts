import { describe, expect, it } from 'vitest';
import { BALANCE } from '../config/balance';
import type { PlayerState } from '../config/constants';
import { canForceDeflect } from './ParryPriority';

describe('ParryPriority (Highest-Priority Deflect)', () => {
  const cancellableStates: PlayerState[] = [
    'IDLE',
    'MOVE',
    'BLOCK',
    'ATTACK',
    'DASH',
    'SWORD_SKILL',
    'SKILL2',
    'ULTIMATE',
    'HURT',
  ];

  it('uses a responsive 0.2s (200ms) deflect cooldown', () => {
    expect(BALANCE.parry.cooldownMs).toBe(200);
  });

  it('cancels every active attack, dash, block, hurt, or skill (Q/E/R) immediately when off cooldown', () => {
    for (const state of cancellableStates) {
      expect(canForceDeflect(state, false, 0)).toBe(true);
    }
  });

  it('blocks deflect when dead, guard-broken, or still on cooldown', () => {
    expect(canForceDeflect('DEAD', true, 0)).toBe(false);
    expect(canForceDeflect('IDLE', true, 0)).toBe(false);
    expect(canForceDeflect('GUARD_BREAK', false, 0)).toBe(false);
    expect(canForceDeflect('SWORD_SKILL', false, 120)).toBe(false);
  });
});
