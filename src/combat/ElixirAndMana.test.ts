import { describe, expect, it } from 'vitest';
import { ALL_ACTIVE_SKILLS } from '../config/skillsConfig';
import {
  MANA_PER_BASIC_ATTACK,
  MANA_PER_DEFLECT,
  MANA_REGEN_DELAY_MS,
  MANA_REGEN_PER_SEC,
  SKILL_DEBUFF_BY_ID,
  SKILL_MANA_COST,
  canSpendManaForSkill,
  getElixirRemainingSec,
  rollBossLootRarity,
} from './ElixirAndMana';

describe('ElixirAndMana, Per-Skill Debuffs & Floor 20+ Boss Loot', () => {
  it('guarantees Epic+ drops from Floor 20+ bosses and boosts Legendary chance', () => {
    expect(rollBossLootRarity(20, 0.99)).toBe('epic');
    expect(rollBossLootRarity(20, 0.2)).toBe('legendary');
    expect(rollBossLootRarity(40, 0.44)).toBe('legendary');
    expect(rollBossLootRarity(40, 0.95)).toBe('epic');
    expect(rollBossLootRarity(5, 0.95)).toBe('rare');
  });

  it('uses slow 2 mana/s regen with 2.2s delay and rewards deflect timing', () => {
    expect(MANA_REGEN_PER_SEC).toBe(2);
    expect(MANA_REGEN_DELAY_MS).toBe(2200);
    expect(MANA_PER_BASIC_ATTACK).toBe(2);
    expect(MANA_PER_DEFLECT).toBe(12);
    expect(canSpendManaForSkill(SKILL_MANA_COST.q - 1, 'q')).toBe(false);
    expect(canSpendManaForSkill(SKILL_MANA_COST.q, 'q')).toBe(true);
    expect(getElixirRemainingSec(2300)).toBe(3);
  });

  it('maps debuffs by each skill identity/VFX instead of fixed Q/E/R slots', () => {
    for (const sk of ALL_ACTIVE_SKILLS) {
      expect(sk.id in SKILL_DEBUFF_BY_ID).toBe(true);
    }
    expect(SKILL_DEBUFF_BY_ID.fireball_volley?.kind).toBe('burn_slow');
    expect(SKILL_DEBUFF_BY_ID.glacial_lotus?.kind).toBe('stun_weaken');
    expect(SKILL_DEBUFF_BY_ID.gale_dash?.kind).toBe('armor_break');
    expect(SKILL_DEBUFF_BY_ID.healing_sanctuary).toBeNull();
  });
});
