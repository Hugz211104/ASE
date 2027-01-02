import { describe, expect, it } from 'vitest';
import {
  MANA_PER_BASIC_ATTACK,
  MANA_PER_DEFLECT,
  MANA_REGEN_DELAY_MS,
  MANA_REGEN_PER_SEC,
  SKILL_DEBUFF_BY_SLOT,
  SKILL_MANA_COST,
  canSpendManaForSkill,
  getElixirRemainingSec,
  rollBossLootRarity,
} from './ElixirAndMana';

describe('ElixirAndMana & Floor 20+ Boss Loot', () => {
  it('guarantees Epic+ drops from Floor 20+ bosses and boosts Legendary chance', () => {
    expect(rollBossLootRarity(20, 0.99)).toBe('epic');
    expect(rollBossLootRarity(20, 0.2)).toBe('legendary');
    expect(rollBossLootRarity(40, 0.44)).toBe('legendary');
    expect(rollBossLootRarity(40, 0.95)).toBe('epic');

    // Lower floors keep legacy rare drops
    expect(rollBossLootRarity(5, 0.95)).toBe('rare');
  });

  it('enforces skill mana/guard costs cleanly', () => {
    expect(canSpendManaForSkill(SKILL_MANA_COST.q - 1, 'q')).toBe(false);
    expect(canSpendManaForSkill(SKILL_MANA_COST.q, 'q')).toBe(true);
    expect(canSpendManaForSkill(SKILL_MANA_COST.e - 1, 'e')).toBe(false);
    expect(canSpendManaForSkill(SKILL_MANA_COST.r, 'r')).toBe(true);
    expect(getElixirRemainingSec(0)).toBe(0);
    expect(getElixirRemainingSec(2300)).toBe(3);
    expect(MANA_REGEN_PER_SEC).toBe(10);
    expect(MANA_REGEN_DELAY_MS).toBeGreaterThanOrEqual(1000);
    expect(MANA_PER_DEFLECT).toBeGreaterThan(MANA_PER_BASIC_ATTACK * 3);
    expect(SKILL_DEBUFF_BY_SLOT.q.kind).toBe('armor_break');
    expect(SKILL_DEBUFF_BY_SLOT.e.kind).toBe('burn_slow');
    expect(SKILL_DEBUFF_BY_SLOT.r.kind).toBe('stun_weaken');
  });
});
