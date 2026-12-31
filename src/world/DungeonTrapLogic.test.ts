import { describe, expect, it } from 'vitest';
import { computeTrapDamage, stepTrapState, TRAP_TIMINGS } from './DungeonTrapLogic';

describe('DungeonTrapLogic', () => {
  it('cycles deterministically through idle -> telegraph -> active -> cooldown -> idle', () => {
    const t1 = stepTrapState('spike', 'idle', 50, 100);
    expect(t1.phase).toBe('telegraph');
    expect(t1.justActivated).toBe(false);
    expect(t1.timerMs).toBe(TRAP_TIMINGS.spike.telegraphMs);

    const t2 = stepTrapState('spike', t1.phase, 10, 50);
    expect(t2.phase).toBe('active');
    expect(t2.justActivated).toBe(true);
    expect(t2.timerMs).toBe(TRAP_TIMINGS.spike.activeMs);

    const t3 = stepTrapState('spike', t2.phase, 5, 50);
    expect(t3.phase).toBe('cooldown');

    const t4 = stepTrapState('spike', t3.phase, 5, 50);
    expect(t4.phase).toBe('idle');
  });

  it('scales trap damage moderately with floor level', () => {
    const d1 = computeTrapDamage('flame_jet', 1, 200);
    const d5 = computeTrapDamage('flame_jet', 5, 200);
    expect(d5).toBeGreaterThan(d1);
    expect(d1).toBe(36);
  });
});
