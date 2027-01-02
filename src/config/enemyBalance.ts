export const ENEMY_BALANCE = {
  knockbackDecay: 0.86,
  floorScalePerFloor: 0.35,
  projectileLifetimeMs: 2600,
  /** Hard per-hit damage ceiling (% of target maxHp) — prevents 1-2 hit mobs or 1-shot bosses at any floor! */
  damageCapRatio: {
    normal: 0.3,
    elite: 0.14,
    boss: 0.06,
  },
  bossHybridCap: {
    baselineCadenceMs: 280,
    minCadenceMs: 100,
    maxCadenceMs: 2000,
    minCadenceFactor: 0.85,
    maxCadenceFactor: 1.65,
    cadenceExponent: 0.55,
    kneeMult: 1.1,
    hardCapMult: 1.45,
    maxHardCapRatio: 0.125,
  },
  melee: {
    maxHp: 115,
    speed: 80,
    patrolSpeed: 42,
    damage: 15,
    attackRange: 44,
    telegraphMs: 400,
    lungeSpeed: 230,
    lungeMs: 180,
    cooldownMs: 950,
    hitboxWidth: 20,
    hitboxHeight: 16,
    hitRadius: 24,
  },
  ranged: {
    maxHp: 92,
    speed: 62,
    patrolSpeed: 36,
    damage: 13,
    preferredMinDist: 105,
    preferredMaxDist: 175,
    fireCooldownMs: 1650,
    telegraphMs: 320,
    projectileSpeed: 155,
    hitboxWidth: 18,
    hitboxHeight: 16,
  },
  shield: {
    maxHp: 165,
    speed: 62,
    patrolSpeed: 34,
    damage: 17,
    attackRange: 46,
    telegraphMs: 420,
    lungeSpeed: 210,
    lungeMs: 170,
    cooldownMs: 1050,
    hitboxWidth: 22,
    hitboxHeight: 16,
    hitRadius: 24,
    frontalArcDeg: 60,
    frontalDamageMult: 0.2,
    turnSpeedRad: 2.4,
    shieldBreakMs: 2500,
    parryStaggerMs: 1500,
  },
  bossFloor1: {
    name: 'GORGATH THE IRON FANG',
    maxHp: 980,
    speed: 76,
    hitboxWidth: 32,
    hitboxHeight: 24,
    phase2Threshold: 0.45,
    phase2SpeedMult: 1.25,
    shatterShards: 36,
    chaseDecisionRange: 115,
    cleave: {
      range: 86,
      arcDeg: 135,
      windupMs: 600,
      damage: 24,
      recoverMs: 550,
    },
    leapSlam: {
      windupMs: 650,
      airMs: 360,
      slamRadius: 68,
      damage: 28,
      bulletCount: 8,
      bulletSpeed: 120,
      bulletDamage: 15,
      recoverMs: 700,
    },
    doubleDash: {
      windupMs: 420,
      dashSpeed: 340,
      dashMs: 190,
      gapMs: 180,
      hitRadius: 34,
      damage: 22,
      recoverMs: 650,
    },
  },
  bossFloor2: {
    name: 'AZURATH THE ABYSSAL',
    maxHp: 1280,
    speed: 74,
    hitboxWidth: 34,
    hitboxHeight: 24,
    phase2Threshold: 0.45,
    phase2SpeedMult: 1.25,
    shatterShards: 36,
    sweep: {
      range: 88,
      arcDeg: 160,
      windupMs: 550,
      secondDelayMs: 350,
      damage: 26,
      recoverMs: 550,
    },
    flameBreath: {
      windupMs: 700,
      range: 180,
      spreadDeg: 60,
      waves: 3,
      waveIntervalMs: 220,
      bulletsPerWave: 5,
      bulletSpeed: 135,
      bulletDamage: 16,
      recoverMs: 650,
    },
    leapCrush: {
      windupMs: 650,
      airMs: 340,
      radius: 56,
      damage: 30,
      recoverMs: 650,
    },
    eruptions: {
      roarRadius: 115,
      roarKnockback: 260,
      count: 3,
      intervalMs: 450,
      warnMs: 600,
      radius: 46,
      damage: 26,
      recoverMs: 650,
    },
  },
} as const;

/**
 * Smooth ARPG HP scaling aligned with gear progression from Floor 1 through Floor 100
 * (prevents the old 2,235x exponential wall at Floor 24 while still blocking Floor 1 twinking).
 */
export function getEnemyHpScale(floor: number, playerAtk = 0): number {
  const f = Math.max(1, floor);
  const floorMult = 1 + (f - 1) * 0.68 + Math.pow(f - 1, 1.32) * 0.14;
  const expectedAtk = 22 * (1 + (f - 1) * 0.24);
  const overgearMult = playerAtk > expectedAtk * 1.35 ? Math.max(1, (playerAtk / expectedAtk) * 0.72) : 1;
  return Number((floorMult * overgearMult).toFixed(3));
}

export function getEnemyAtkScale(floor: number): number {
  const f = Math.max(1, floor);
  return Number((1 + (f - 1) * 0.22).toFixed(3));
}

export interface DamageCapContext {
  /** Time window (ms) invested in this hit (swing duration, charge+cd, or skill cast). Defaults to 280ms. */
  readonly hitCadenceMs?: number;
}

/**
 * Enforces anti-1-shot / anti-2-shot caps per hit.
 * - Normal (30%) and Elite (14%) use strict flat ceilings to preserve existing field balance.
 * - Boss uses Hybrid Cap (Approach C): cadence-aware soft threshold + smooth hyperbolic diminishing
 *   returns up to a cadence-bounded hard ceiling (max 12.5% HP), preventing slow heavy weapons and
 *   burst skills from losing crits/counters while blocking fast multi-hit burst inflation.
 */
export function capEnemyHitDamage(
  rawDamage: number,
  maxHp: number,
  tier: 'normal' | 'elite' | 'boss',
  ctx?: DamageCapContext,
): number {
  if (!Number.isFinite(rawDamage) || rawDamage <= 0 || !Number.isFinite(maxHp) || maxHp <= 0) {
    return 0;
  }
  if (tier !== 'boss') {
    const cap = Math.max(1, Math.floor(maxHp * ENEMY_BALANCE.damageCapRatio[tier]));
    return Math.max(1, Math.min(Math.round(rawDamage), cap));
  }

  const cfg = ENEMY_BALANCE.bossHybridCap;
  const baseRatio = ENEMY_BALANCE.damageCapRatio.boss;
  const cadenceMs = Math.max(cfg.minCadenceMs, Math.min(cfg.maxCadenceMs, ctx?.hitCadenceMs ?? cfg.baselineCadenceMs));
  const cadenceFactor = Math.max(
    cfg.minCadenceFactor,
    Math.min(cfg.maxCadenceFactor, Math.pow(cadenceMs / cfg.baselineCadenceMs, cfg.cadenceExponent)),
  );
  const softThresh = Math.max(1, maxHp * baseRatio * cadenceFactor);
  const hardCapRatio = Math.min(cfg.maxHardCapRatio, Math.max(baseRatio, baseRatio * cadenceFactor * cfg.hardCapMult));
  const hardCap = Math.max(1, Math.floor(maxHp * hardCapRatio));

  if (rawDamage <= softThresh) {
    return Math.max(1, Math.min(hardCap, Math.round(rawDamage)));
  }
  const excess = rawDamage - softThresh;
  const knee = softThresh * cfg.kneeMult;
  const compressed = softThresh + (hardCap - softThresh) * (excess / (excess + knee));
  return Math.max(1, Math.min(hardCap, Math.round(compressed)));
}
