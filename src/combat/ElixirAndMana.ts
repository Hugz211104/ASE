import { BALANCE } from '../config/balance';
import type { ActiveSkillId } from '../config/skillsConfig';
import type { Rarity } from '../items/ItemTypes';

export const SKILL_MANA_COST = {
  q: 20,
  e: 28,
  r: 42,
} as const;

// Deliberately slow regen (2 mana/s after 2.2s delay) so spamming skills drains you dry
// and rewards skillful Deflect timing (+12 mana per deflect).
export const MANA_REGEN_PER_SEC = 2;
export const MANA_REGEN_DELAY_MS = 2200;
export const MANA_PER_BASIC_ATTACK = 2;
export const MANA_PER_DEFLECT = 12;

export type SkillDebuffKind = 'armor_break' | 'burn_slow' | 'stun_weaken';

export interface SkillDebuffDef {
  readonly kind: SkillDebuffKind;
  readonly durationMs: number;
  readonly labelVi: string;
  readonly color: string;
}

const BURN_SLOW: SkillDebuffDef = {
  kind: 'burn_slow',
  durationMs: 4000,
  labelVi: 'THIÊU ĐỐT • CHẬM!',
  color: '#fb923c',
};
const ARMOR_BREAK: SkillDebuffDef = {
  kind: 'armor_break',
  durationMs: 4000,
  labelVi: 'PHÁ GIÁP +25%!',
  color: '#facc15',
};
const STUN_WEAKEN: SkillDebuffDef = {
  kind: 'stun_weaken',
  durationMs: 4500,
  labelVi: 'CHOÁNG • SUY YẾU!',
  color: '#c084fc',
};

/**
 * Per-skill debuff mapped directly from each skill's actual name, element, and VFX
 * (instead of assigning fixed debuffs to Q / E / R slots).
 */
export const SKILL_DEBUFF_BY_ID: Readonly<Record<ActiveSkillId, SkillDebuffDef | null>> = {
  // Fire / Solar / Crimson -> Burn + Slow
  fireball_volley: BURN_SLOW,
  molten_spear: BURN_SLOW,
  meteor_cataclysm: BURN_SLOW,
  crimson_tempest: BURN_SLOW,
  solar_laser_beam: BURN_SLOW,
  // Pierce / Wind / Void / Thunder / Arrow -> Armor Break
  gale_dash: ARMOR_BREAK,
  thunder_blink: ARMOR_BREAK,
  whirlwind_tempest: ARMOR_BREAK,
  quad_nova: ARMOR_BREAK,
  abyssal_void_slash: ARMOR_BREAK,
  arrow_barrage: ARMOR_BREAK,
  rain_of_arrows: ARMOR_BREAK,
  piercing_gale_shot: ARMOR_BREAK,
  // Freeze / Root / Tsunami / Judgement -> Stun + Weaken
  glacial_lotus: STUN_WEAKEN,
  earth_spikes: STUN_WEAKEN,
  tidal_cataclysm: STUN_WEAKEN,
  judgement_of_heaven: STUN_WEAKEN,
  // Pure Support Heal -> NO enemy debuff
  healing_sanctuary: null,
};

export const ELIXIR_BUFF_DURATION_MS = 15_000;
export const ATK_ELIXIR_MULT = 1.3;
export const DEF_ELIXIR_DMG_TAKEN_MULT = 0.65;
export const ELIXIR_MAX_COUNT = 5;

export const ATK_ELIXIR_COST = { healing_herb: 2, monster_fang: 2 } as const;
export const DEF_ELIXIR_COST = { healing_herb: 2, iron_ore: 2 } as const;

export function rollBossLootRarity(floor: number, roll: number): Rarity {
  if (floor >= 20) {
    const legChance = Math.min(0.45, 0.25 + (floor - 20) * 0.01);
    return roll < legChance ? 'legendary' : 'epic';
  }
  const legChance = Math.min(0.22, 0.1 + Math.max(0, floor - 1) * 0.02);
  if (roll < legChance) return 'legendary';
  if (roll < legChance + 0.4) return 'epic';
  return 'rare';
}

export function canSpendManaForSkill(
  currentGuard: number,
  slot: keyof typeof SKILL_MANA_COST,
): boolean {
  return currentGuard >= SKILL_MANA_COST[slot];
}

export function getElixirRemainingSec(timerMs: number): number {
  return timerMs > 0 ? Math.ceil(timerMs / 1000) : 0;
}

export function computeEffectiveAttackDamage(baseAtk: number, atkElixirActive: boolean): number {
  return Math.max(1, Math.round(baseAtk * (atkElixirActive ? ATK_ELIXIR_MULT : 1)));
}

/**
 * Scales reflected projectile damage with player ATK (including active buffs) and incoming bullet
 * damage so projectile parries stay rewarding across Floors 1–100 without overpowering Bosses.
 */
export function computeReflectedProjectileDamage(playerAtk: number, incomingBulletDamage: number): number {
  const safeAtk = Number.isFinite(playerAtk) ? Math.max(0, playerAtk) : 0;
  const safeIncoming = Number.isFinite(incomingBulletDamage) ? Math.max(0, incomingBulletDamage) : 0;
  const raw =
    BALANCE.parry.reflectBaseDamage +
    safeAtk * BALANCE.parry.reflectAtkScale +
    safeIncoming * BALANCE.parry.reflectIncomingScale;
  return Math.max(1, Math.round(raw));
}
