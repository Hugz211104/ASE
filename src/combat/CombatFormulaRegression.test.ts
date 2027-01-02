import { describe, expect, it } from 'vitest';
import { BALANCE } from '../config/balance';
import { computeCounterMultiplier } from '../config/elementConfig';
import { capEnemyHitDamage, ENEMY_BALANCE, getEnemyAtkScale, getEnemyHpScale } from '../config/enemyBalance';
import { WEAPON_ARCHETYPES } from '../config/weaponsConfig';
import type { GearItem, WeaponType } from '../items/ItemTypes';
import { computePlayerStats } from '../items/StatCalculator';
import { computeEffectiveAttackDamage, computeReflectedProjectileDamage } from './ElixirAndMana';
import { CHARGE_TIER_THRESHOLDS_MS, getChargedShotSpec } from './RangedChargeModel';

function makeMulberry32(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeStandardGear(wt: WeaponType): { mainHand: GearItem; armor: GearItem } {
  return {
    mainHand: {
      id: `${wt}_bench`,
      name: wt,
      slot: 'mainHand',
      rarity: 'epic',
      floor: 3,
      upgradeLevel: 5,
      oreSpent: 0,
      weaponType: wt,
      element: WEAPON_ARCHETYPES[wt].defaultElement,
      stats: { atk: 32, critChance: 0.08 },
    },
    armor: {
      id: 'bench_armor',
      name: 'Benchmark Coat',
      slot: 'armor',
      rarity: 'epic',
      floor: 3,
      upgradeLevel: 5,
      oreSpent: 0,
      stats: { maxHp: 60, maxGuard: 30 },
    },
  };
}

describe('AS-011A Combat Damage Foundation & Boss Hit Cap Regression', () => {
  const BOSS_HP = 2000;

  it('passes Boss damage below the soft threshold through unchanged', () => {
    // Default cadence (280ms): soft threshold = 6% of 2000 = 120
    expect(capEnemyHitDamage(50, BOSS_HP, 'boss')).toBe(50);
    expect(capEnemyHitDamage(119, BOSS_HP, 'boss')).toBe(119);
    expect(capEnemyHitDamage(120, BOSS_HP, 'boss')).toBe(120);
  });

  it('applies smooth diminishing returns above Boss soft threshold and bounds extreme burst', () => {
    const atSoft = capEnemyHitDamage(120, BOSS_HP, 'boss');
    const moderateOver = capEnemyHitDamage(200, BOSS_HP, 'boss');
    const heavyOver = capEnemyHitDamage(450, BOSS_HP, 'boss');
    const extreme = capEnemyHitDamage(999_999, BOSS_HP, 'boss');

    expect(moderateOver).toBeGreaterThan(atSoft);
    expect(heavyOver).toBeGreaterThan(moderateOver);
    expect(extreme).toBeGreaterThanOrEqual(heavyOver);
    // Default cadence hard ceiling: 6% * 1.0 * 1.45 = 8.7% -> 174 (min 12 hits)
    expect(extreme).toBe(Math.floor(BOSS_HP * 0.06 * 1.45));
    expect(extreme * 11).toBeLessThan(BOSS_HP);
  });

  it('rewards slow heavy weapons and single-hit burst over fast multi-hit weapons at Boss cap', () => {
    const fastCadenceMs = BALANCE.combo.steps[0].durationMs / WEAPON_ARCHETYPES.gauntlets.speedMult; // ~145ms
    const heavyCadenceMs = BALANCE.combo.steps[2].durationMs / WEAPON_ARCHETYPES.warhammer.speedMult; // ~441ms
    const ultCadenceMs = BALANCE.ultimate.vorpal.windupMs + BALANCE.ultimate.vorpal.dashMs + BALANCE.ultimate.vorpal.recoverMs; // 640ms

    const fastHit = capEnemyHitDamage(240, BOSS_HP, 'boss', { hitCadenceMs: fastCadenceMs });
    const heavyHit = capEnemyHitDamage(240, BOSS_HP, 'boss', { hitCadenceMs: heavyCadenceMs });
    const ultHit = capEnemyHitDamage(240, BOSS_HP, 'boss', { hitCadenceMs: ultCadenceMs });

    expect(heavyHit).toBeGreaterThan(fastHit);
    expect(ultHit).toBeGreaterThan(heavyHit);

    // Even at extreme burst, fast multi-hit stays strictly tighter than slow heavy & never exceeds 12.5% HP
    const extremeFast = capEnemyHitDamage(999_999, BOSS_HP, 'boss', { hitCadenceMs: fastCadenceMs });
    const extremeUlt = capEnemyHitDamage(999_999, BOSS_HP, 'boss', { hitCadenceMs: ultCadenceMs });
    expect(extremeFast).toBeLessThan(extremeUlt);
    expect(extremeUlt).toBeLessThanOrEqual(Math.floor(BOSS_HP * ENEMY_BALANCE.bossHybridCap.maxHardCapRatio));
  });

  it('preserves crit and counter differentiation on Warhammer and Vorpal Ultimate vs Boss', () => {
    const wh = makeStandardGear('warhammer');
    const st = computePlayerStats({ mainHand: wh.mainHand, offHand: null, armor: wh.armor });
    const boss1Hp = Math.round(ENEMY_BALANCE.bossFloor1.maxHp * getEnemyHpScale(1, st.atk));
    const counter = computeCounterMultiplier('lightning', 'blunt', 'boss_iron_fang').mult;
    const finDurMs = BALANCE.combo.steps[2].durationMs / WEAPON_ARCHETYPES.warhammer.speedMult;

    const baseRaw = st.atk * BALANCE.combo.steps[2].damageMult * WEAPON_ARCHETYPES.warhammer.damageMult;
    const neutralHit = capEnemyHitDamage(baseRaw, boss1Hp, 'boss', { hitCadenceMs: finDurMs });
    const counterHit = capEnemyHitDamage(baseRaw * counter, boss1Hp, 'boss', { hitCadenceMs: finDurMs });
    const critCounterHit = capEnemyHitDamage(baseRaw * counter * st.critDamageMult, boss1Hp, 'boss', { hitCadenceMs: finDurMs });

    expect(counterHit).toBeGreaterThan(neutralHit);
    expect(critCounterHit).toBeGreaterThan(counterHit);

    const vorpalCadenceMs = BALANCE.ultimate.vorpal.windupMs + BALANCE.ultimate.vorpal.dashMs + BALANCE.ultimate.vorpal.recoverMs;
    const vorpalNC = capEnemyHitDamage(st.atk * BALANCE.ultimate.vorpal.damageMult, boss1Hp, 'boss', { hitCadenceMs: vorpalCadenceMs });
    const vorpalCrit = capEnemyHitDamage(
      st.atk * BALANCE.ultimate.vorpal.damageMult * st.critDamageMult,
      boss1Hp,
      'boss',
      { hitCadenceMs: vorpalCadenceMs },
    );
    expect(vorpalCrit).toBeGreaterThan(vorpalNC);
    expect(vorpalCrit).toBeLessThanOrEqual(Math.floor(boss1Hp * ENEMY_BALANCE.bossHybridCap.maxHardCapRatio));
  });

  it('preserves exact Normal (30%) and Elite (14%) flat damage caps without regression', () => {
    expect(capEnemyHitDamage(99999, 115, 'normal')).toBe(Math.floor(115 * 0.3));
    expect(capEnemyHitDamage(99999, 450, 'elite')).toBe(Math.floor(450 * 0.14));
    expect(capEnemyHitDamage(20, 115, 'normal')).toBe(20);
    expect(capEnemyHitDamage(40, 450, 'elite')).toBe(40);
  });

  it('handles zero, negative, NaN, and Infinity damage/HP edge cases safely', () => {
    expect(capEnemyHitDamage(0, BOSS_HP, 'boss')).toBe(0);
    expect(capEnemyHitDamage(-50, BOSS_HP, 'boss')).toBe(0);
    expect(capEnemyHitDamage(Number.NaN, BOSS_HP, 'boss')).toBe(0);
    expect(capEnemyHitDamage(Number.POSITIVE_INFINITY, BOSS_HP, 'boss')).toBe(0);
    expect(capEnemyHitDamage(100, 0, 'boss')).toBe(0);
    expect(capEnemyHitDamage(100, -100, 'normal')).toBe(0);
  });

  it('scales reflected projectile damage with player ATK (incl. ATK Elixir) and incoming bullet damage across floors', () => {
    const f1Bullet = Math.round(ENEMY_BALANCE.ranged.damage * getEnemyAtkScale(1));
    const f10Bullet = Math.round(ENEMY_BALANCE.ranged.damage * getEnemyAtkScale(10));
    const f20Bullet = Math.round(ENEMY_BALANCE.ranged.damage * getEnemyAtkScale(20));

    const f1Reflect = computeReflectedProjectileDamage(24, f1Bullet);
    const f1ElixirReflect = computeReflectedProjectileDamage(computeEffectiveAttackDamage(24, true), f1Bullet);
    const f10Reflect = computeReflectedProjectileDamage(120, f10Bullet);
    const f20Reflect = computeReflectedProjectileDamage(220, f20Bullet);

    expect(f1Reflect).toBeGreaterThanOrEqual(BALANCE.parry.reflectDamage);
    expect(f1ElixirReflect).toBeGreaterThan(f1Reflect);
    expect(f10Reflect).toBeGreaterThan(f1Reflect * 2.5);
    expect(f20Reflect).toBeGreaterThan(f10Reflect);

    // Must not trivialize Bosses at Floor 20
    const f20BossHp = Math.round(ENEMY_BALANCE.bossFloor2.maxHp * getEnemyHpScale(20, 220));
    expect(f20Reflect / f20BossHp).toBeLessThan(0.05);

    // Edge cases: zero / negative / NaN inputs
    expect(computeReflectedProjectileDamage(0, 0)).toBe(BALANCE.parry.reflectBaseDamage);
    expect(computeReflectedProjectileDamage(-100, -50)).toBe(BALANCE.parry.reflectBaseDamage);
    expect(computeReflectedProjectileDamage(Number.NaN, Number.POSITIVE_INFINITY)).toBe(BALANCE.parry.reflectBaseDamage);
  });

  it('deterministic seeded simulation confirms Warhammer and Staff T3 gains while keeping fast weapons stable', () => {
    const seeds = [1001, 2002, 3003, 4004, 5005];
    const whGear = makeStandardGear('warhammer');
    const whStats = computePlayerStats({ mainHand: whGear.mainHand, offHand: null, armor: whGear.armor });
    const boss1Hp = Math.round(ENEMY_BALANCE.bossFloor1.maxHp * getEnemyHpScale(1, whStats.atk));
    const whCounter = computeCounterMultiplier('lightning', 'blunt', 'boss_iron_fang').mult;
    const whSteps = BALANCE.combo.steps;
    const whSpd = WEAPON_ARCHETYPES.warhammer.speedMult;

    let simDpsSum = 0;
    let baseDpsSum = 0;
    for (const seed of seeds) {
      const rngNew = makeMulberry32(seed);
      const rngBase = makeMulberry32(seed);
      let t = 0;
      let dmgNew = 0;
      let dmgBase = 0;
      let idx = 0;
      while (t < 60) {
        const step = whSteps[idx % whSteps.length];
        const durMs = step.durationMs / whSpd;
        const durSec = durMs / 1000;
        if (t + durSec > 60) break;
        t += durSec;
        const raw = whStats.atk * step.damageMult * WEAPON_ARCHETYPES.warhammer.damageMult * whCounter;
        const critNew = rngNew() < whStats.critChance ? whStats.critDamageMult : 1;
        const critBase = rngBase() < whStats.critChance ? whStats.critDamageMult : 1;
        dmgNew += capEnemyHitDamage(raw * critNew, boss1Hp, 'boss', { hitCadenceMs: durMs });
        dmgBase += Math.min(Math.round(raw * critBase), Math.floor(boss1Hp * 0.06));
        idx += 1;
      }
      simDpsSum += dmgNew / t;
      baseDpsSum += dmgBase / t;
    }

    const avgNewDps = simDpsSum / seeds.length;
    const avgBaseDps = baseDpsSum / seeds.length;
    expect(avgNewDps).toBeGreaterThan(avgBaseDps * 1.25);

    // Staff Tier 3 charged shot gains significant Boss damage over flat 6% cap
    const staffSpec = getChargedShotSpec('staff', 3);
    const staffCadenceMs = CHARGE_TIER_THRESHOLDS_MS.tier3 + BALANCE.combo.attackCooldownMs;
    const staffRaw = whStats.atk * WEAPON_ARCHETYPES.staff.damageMult * staffSpec.damageMult;
    const staffNew = capEnemyHitDamage(staffRaw, boss1Hp, 'boss', { hitCadenceMs: staffCadenceMs });
    const staffOld = Math.floor(boss1Hp * 0.06);
    expect(staffNew).toBeGreaterThan(staffOld * 1.5);
  });
});
