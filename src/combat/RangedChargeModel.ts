export type ChargeTier = 0 | 1 | 2 | 3;

export const CHARGE_TIER_THRESHOLDS_MS = {
  tier1: 350,
  tier2: 850,
  tier3: 1450,
} as const;

export interface ChargedShotSpec {
  readonly tier: ChargeTier;
  readonly damageMult: number;
  readonly projectileCount: number;
  readonly spreadsRad: readonly number[];
  readonly speed: number;
  readonly lifetimeMs: number;
  readonly pierceCount: number;
  readonly aoeRadius: number;
  readonly breaksShield: boolean;
  readonly scale: number;
}

export function isChargeableWeapon(weaponType: string): weaponType is 'bow' | 'staff' {
  return weaponType === 'bow' || weaponType === 'staff';
}

export function computeChargeTier(heldMs: number): ChargeTier {
  if (heldMs >= CHARGE_TIER_THRESHOLDS_MS.tier3) return 3;
  if (heldMs >= CHARGE_TIER_THRESHOLDS_MS.tier2) return 2;
  if (heldMs >= CHARGE_TIER_THRESHOLDS_MS.tier1) return 1;
  return 0;
}

export function getChargedShotSpec(weapon: 'bow' | 'staff', tier: ChargeTier): ChargedShotSpec {
  if (weapon === 'bow') {
    if (tier === 0) {
      return { tier, damageMult: 1.05, projectileCount: 1, spreadsRad: [0], speed: 465, lifetimeMs: 920, pierceCount: 0, aoeRadius: 0, breaksShield: false, scale: 1.08 };
    }
    if (tier === 1) {
      // Tier 1 Bow: empowered damage + pierce
      return { tier, damageMult: 1.72, projectileCount: 1, spreadsRad: [0], speed: 525, lifetimeMs: 1020, pierceCount: 1, aoeRadius: 0, breaksShield: false, scale: 1.24 };
    }
    if (tier === 2) {
      // Tier 2 Bow: 3-arrow piercing fan volley
      return { tier, damageMult: 1.38, projectileCount: 3, spreadsRad: [-0.15, 0, 0.15], speed: 560, lifetimeMs: 1120, pierceCount: 2, aoeRadius: 0, breaksShield: false, scale: 1.32 };
    }
    // Tier 3 Bow: keeps Tier 2's 3-arrow volley + adds heavy piercing & explosive blasts on every arrow
    return { tier, damageMult: 1.92, projectileCount: 3, spreadsRad: [-0.14, 0, 0.14], speed: 650, lifetimeMs: 1450, pierceCount: 6, aoeRadius: 92, breaksShield: true, scale: 1.5 };
  }

  // Staff: all 3 tiers progressively scale damage, flight range/lifetime, and explosion radius
  if (tier === 0) {
    return { tier, damageMult: 1.0, projectileCount: 1, spreadsRad: [0], speed: 330, lifetimeMs: 900, pierceCount: 0, aoeRadius: 36, breaksShield: false, scale: 1.0 };
  }
  if (tier === 1) {
    return { tier, damageMult: 1.42, projectileCount: 1, spreadsRad: [0], speed: 375, lifetimeMs: 1180, pierceCount: 0, aoeRadius: 58, breaksShield: false, scale: 1.22 };
  }
  if (tier === 2) {
    return { tier, damageMult: 1.95, projectileCount: 1, spreadsRad: [0], speed: 420, lifetimeMs: 1460, pierceCount: 0, aoeRadius: 84, breaksShield: true, scale: 1.45 };
  }
  return { tier, damageMult: 2.65, projectileCount: 1, spreadsRad: [0], speed: 465, lifetimeMs: 1780, pierceCount: 0, aoeRadius: 118, breaksShield: true, scale: 1.75 };
}
