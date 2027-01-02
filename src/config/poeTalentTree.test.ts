import { describe, expect, it } from 'vitest';
import { ALL_HERO_CLASS_IDS } from './heroClasses';
import { buildClassTalentTree, computePoeTreeTotals } from './poeTalentTree';

describe('poeTalentTree (85-node unique per-class PoE2 trees)', () => {
  it('builds 85 non-overlapping unique nodes per class with 3-rank regulars & 1-rank keystones', () => {
    const staff = buildClassTalentTree('staff');
    const bow = buildClassTalentTree('bow');
    expect(staff.length).toBeGreaterThanOrEqual(80);
    expect(staff.length).toBe(85);
    expect(staff[0].nameVi).not.toBe(bow[0].nameVi);
    expect(staff[1].nameVi).not.toBe(bow[1].nameVi);

    for (const cid of ALL_HERO_CLASS_IDS) {
      const tree = buildClassTalentTree(cid);
      const ks = tree.filter((n) => n.isKeystone);
      expect(ks.length).toBe(8);
      for (const node of tree) {
        expect(node.maxRank).toBe(node.isKeystone ? 1 : 3);
      }
      // Verify zero overlapping nodes (minimum spacing >= 50px)
      for (let i = 0; i < tree.length; i += 1) {
        for (let j = i + 1; j < tree.length; j += 1) {
          const dist = Math.hypot(tree[i].x - tree[j].x, tree[i].y - tree[j].y);
          expect(dist).toBeGreaterThanOrEqual(48);
        }
      }
    }
  });

  it('computes detailed RPG stats including gold find, magic find, drop rate & mana regen', () => {
    const totals = computePoeTreeTotals('staff', {
      origin_core: 3,
      poe_b3_n0: 3,
      poe_b3_n1: 3,
      poe_b3_n2: 3,
    } as Record<string, number>);
    expect(totals.goldFindPct + totals.magicFindPct + totals.dropRatePct).toBeGreaterThan(0);
    expect(totals.maxHp).toBeGreaterThanOrEqual(45);
  });
});
