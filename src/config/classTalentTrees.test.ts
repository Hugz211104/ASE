import { describe, expect, it } from 'vitest';
import { ALL_HERO_CLASS_IDS } from './heroClasses';
import { TALENT_NODES } from './arpgConfig';
import {
  CLASS_TALENT_PROFILES,
  computeClassTalentBonus,
  formatClassTalentBonusSummary,
} from './classTalentTrees';

describe('classTalentTrees (Class-Specific Skill Tree Buffs)', () => {
  it('defines unique branch labels and per-point stat buffs for all 12 classes', () => {
    for (const id of ALL_HERO_CLASS_IDS) {
      const profile = CLASS_TALENT_PROFILES[id];
      expect(profile).toBeDefined();
      expect(profile.branches.leftVi.length).toBeGreaterThan(2);
      expect(profile.branches.rightVi.length).toBeGreaterThan(2);
      expect(profile.branches.bottomVi.length).toBeGreaterThan(2);
    }
  });

  it('computes distinct class-specific stat buffs when talent points are spent', () => {
    const talents = { origin_core: 3, brutal_might: 2 };
    const bowBonus = computeClassTalentBonus('bow', talents);
    const staffBonus = computeClassTalentBonus('staff', talents);
    const warhammerBonus = computeClassTalentBonus('warhammer', talents);

    expect(bowBonus.spentPoints).toBe(5);
    expect(bowBonus.attackSpeedPct).toBeGreaterThan(0.1);
    expect(bowBonus.critChance).toBeGreaterThan(0.08);

    expect(staffBonus.cdr).toBeGreaterThan(0.1);
    expect(staffBonus.counterBonusPct).toBeGreaterThan(0.15);

    expect(warhammerBonus.maxHp).toBeGreaterThanOrEqual(70);
    expect(warhammerBonus.maxGuard).toBeGreaterThanOrEqual(40);
    expect(formatClassTalentBonusSummary(bowBonus)).toContain('TĐĐ +');
  });

  it('has >= 20 PoE2-style nodes with maxRank 3 for normal nodes and 1 for keystones', () => {
    expect(TALENT_NODES.length).toBeGreaterThanOrEqual(20);
    for (const node of TALENT_NODES) {
      if (node.isKeystone) expect(node.maxRank).toBe(1);
      else expect(node.maxRank).toBeGreaterThanOrEqual(3);
    }
  });
});
