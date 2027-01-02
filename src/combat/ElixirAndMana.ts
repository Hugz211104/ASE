import type { Rarity } from '../items/ItemTypes';

export const SKILL_MANA_COST = {
  q: 22,
  e: 30,
  r: 45,
} as const;

export const MANA_REGEN_PER_SEC = 10;
export const MANA_REGEN_DELAY_MS = 1200;
export const MANA_PER_BASIC_ATTACK = 3;
export const MANA_PER_DEFLECT = 16;

export type SkillDebuffKind = 'armor_break' | 'burn_slow' | 'stun_weaken';

export const SKILL_DEBUFF_BY_SLOT: Record<keyof typeof SKILL_MANA_COST, {
  readonly kind: SkillDebuffKind;
  readonly durationMs: number;
  readonly labelVi: string;
  readonly color: string;
}> = {
  q: { kind: 'armor_break', durationMs: 4000, labelVi: 'PHÁ GIÁP +25%!', color: '#facc15' },
  e: { kind: 'burn_slow', durationMs: 4000, labelVi: 'CHẬM & ĐỐT!', color: '#fb923c' },
  r: { kind: 'stun_weaken', durationMs: 5000, labelVi: 'CHOÁNG & SUY YẾU!', color: '#c084fc' },
};

export const ELIXIR_BUFF_DURATION_MS = 15_000;
export const ATK_ELIXIR_MULT = 1.3;
export const DEF_ELIXIR_DMG_TAKEN_MULT = 0.65;
export const ELIXIR_MAX_COUNT = 5;

export const ATK_ELIXIR_COST = { healing_herb: 2, monster_fang: 2 } as const;
export const DEF_ELIXIR_COST = { healing_herb: 2, iron_ore: 2 } as const;

/**
 * Floor 20+ bosses ALWAYS drop at least Epic ('epic') gear, with Legendary
 * scaling sharply from 25% at F20 up to 45% at high floors.
 */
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
