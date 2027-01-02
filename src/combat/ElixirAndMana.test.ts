import { describe, expect, it } from 'vitest';
import {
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
  });
});
