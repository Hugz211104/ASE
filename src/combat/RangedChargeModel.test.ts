import { describe, expect, it } from 'vitest';
import {
  CHARGE_TIER_THRESHOLDS_MS,
  computeChargeTier,
  getChargedShotSpec,
  isChargeableWeapon,
} from './RangedChargeModel';

describe('RangedChargeModel (Bow & Staff 3-Tier Charge)', () => {
  it('identifies only bow and staff as chargeable weapons', () => {
    expect(isChargeableWeapon('bow')).toBe(true);
    expect(isChargeableWeapon('staff')).toBe(true);
    expect(isChargeableWeapon('longsword')).toBe(false);
    expect(isChargeableWeapon('greatsword')).toBe(false);
  });

  it('computes charge tiers 0..3 from hold duration', () => {
    expect(computeChargeTier(0)).toBe(0);
    expect(computeChargeTier(CHARGE_TIER_THRESHOLDS_MS.tier1)).toBe(1);
    expect(computeChargeTier(CHARGE_TIER_THRESHOLDS_MS.tier2)).toBe(2);
    expect(computeChargeTier(CHARGE_TIER_THRESHOLDS_MS.tier3)).toBe(3);
  });

  it('matches bow tier rules: T1 +dmg, T2 3 arrows, T3 3 arrows + pierce + explode', () => {
    const t0 = getChargedShotSpec('bow', 0);
    const t1 = getChargedShotSpec('bow', 1);
    const t2 = getChargedShotSpec('bow', 2);
    const t3 = getChargedShotSpec('bow', 3);

    expect(t1.damageMult).toBeGreaterThan(t0.damageMult);
    expect(t2.projectileCount).toBe(3);
    expect(t2.spreadsRad.length).toBe(3);
    expect(t3.projectileCount).toBe(3);
    expect(t3.spreadsRad.length).toBe(3);
    expect(t3.damageMult).toBeGreaterThan(t2.damageMult);
    expect(t3.pierceCount).toBeGreaterThanOrEqual(4);
    expect(t3.aoeRadius).toBeGreaterThan(50);
  });

  it('matches staff tier rules: all 3 tiers scale damage, range, and explosion radius', () => {
    const t0 = getChargedShotSpec('staff', 0);
    const t1 = getChargedShotSpec('staff', 1);
    const t2 = getChargedShotSpec('staff', 2);
    const t3 = getChargedShotSpec('staff', 3);

    expect(t1.damageMult).toBeGreaterThan(t0.damageMult);
    expect(t2.damageMult).toBeGreaterThan(t1.damageMult);
    expect(t3.damageMult).toBeGreaterThan(t2.damageMult);

    expect(t1.lifetimeMs).toBeGreaterThan(t0.lifetimeMs);
    expect(t2.lifetimeMs).toBeGreaterThan(t1.lifetimeMs);
    expect(t3.lifetimeMs).toBeGreaterThan(t2.lifetimeMs);

    expect(t1.aoeRadius).toBeGreaterThan(t0.aoeRadius);
    expect(t2.aoeRadius).toBeGreaterThan(t1.aoeRadius);
    expect(t3.aoeRadius).toBeGreaterThan(t2.aoeRadius);
  });
});
