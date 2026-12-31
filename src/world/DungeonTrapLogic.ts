export type TrapKind = 'spike' | 'poison_vent' | 'flame_jet';
export type TrapPhase = 'idle' | 'telegraph' | 'active' | 'cooldown';

export interface TrapTiming {
  readonly idleMs: number;
  readonly telegraphMs: number;
  readonly activeMs: number;
  readonly cooldownMs: number;
  readonly damageRatio: number;
  readonly radiusPx: number;
}

export const TRAP_TIMINGS: Readonly<Record<TrapKind, TrapTiming>> = {
  spike: {
    idleMs: 1800,
    telegraphMs: 650,
    activeMs: 420,
    cooldownMs: 1100,
    damageRatio: 0.14,
    radiusPx: 18,
  },
  poison_vent: {
    idleMs: 2200,
    telegraphMs: 750,
    activeMs: 680,
    cooldownMs: 1400,
    damageRatio: 0.11,
    radiusPx: 24,
  },
  flame_jet: {
    idleMs: 2500,
    telegraphMs: 800,
    activeMs: 520,
    cooldownMs: 1600,
    damageRatio: 0.18,
    radiusPx: 22,
  },
};

export interface TrapStepResult {
  readonly phase: TrapPhase;
  readonly timerMs: number;
  readonly justActivated: boolean;
}

/** Pure state machine transition for floor traps (zero Phaser dependency for easy testing). */
export function stepTrapState(
  kind: TrapKind,
  phase: TrapPhase,
  timerMs: number,
  deltaMs: number,
): TrapStepResult {
  const timing = TRAP_TIMINGS[kind];
  let nextPhase: TrapPhase = phase;
  let remaining = timerMs - Math.max(0, deltaMs);
  let justActivated = false;

  if (remaining <= 0) {
    if (phase === 'idle') {
      nextPhase = 'telegraph';
      remaining = timing.telegraphMs;
    } else if (phase === 'telegraph') {
      nextPhase = 'active';
      remaining = timing.activeMs;
      justActivated = true;
    } else if (phase === 'active') {
      nextPhase = 'cooldown';
      remaining = timing.cooldownMs;
    } else {
      nextPhase = 'idle';
      remaining = timing.idleMs;
    }
  }

  return { phase: nextPhase, timerMs: remaining, justActivated };
}

export function computeTrapDamage(kind: TrapKind, floor: number, playerMaxHp: number): number {
  const base = Math.max(8, Math.round(playerMaxHp * TRAP_TIMINGS[kind].damageRatio));
  const scale = 1 + (Math.max(1, floor) - 1) * 0.08;
  return Math.max(6, Math.round(base * scale));
}
