import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../core/EventBus', () => ({
  EventBus: {
    emit: vi.fn(),
    on: vi.fn(),
    off: vi.fn(),
  },
}));

import { ATK_ELIXIR_MULT, computeEffectiveAttackDamage } from './ElixirAndMana';
import { ITEMS_CONFIG } from '../config/itemsConfig';
import { buildClassTalentTree } from '../config/poeTalentTree';
import { InventorySystem } from '../items/InventorySystem';
import { createStarterItems } from '../items/ItemGenerator';
import type { GearItem, TalentRanks } from '../items/ItemTypes';
import { computePlayerStats } from '../items/StatCalculator';

describe('Gameplay Audit Critical Bug Fixes', () => {
  beforeEach(() => {
    InventorySystem.initNewGame('longsword');
  });

  it('BUG-01: computeEffectiveAttackDamage applies ATK Elixir multiplier (+30%)', () => {
    expect(computeEffectiveAttackDamage(40, false)).toBe(40);
    expect(computeEffectiveAttackDamage(40, true)).toBe(Math.round(40 * ATK_ELIXIR_MULT));
    expect(computeEffectiveAttackDamage(0, true)).toBe(1);
  });

  it('BUG-02: StatCalculator applies PoE2 atkPct, counterBonusPct, magicFindPct, xpBonusPct and Outer Ring stats', () => {
    const starter = createStarterItems('longsword');
    const base = computePlayerStats({ mainHand: starter.mainHand, offHand: null, armor: starter.armor }, {});

    // Outer Ring nodes: savage_cleave (+7 ATK & +5% Crit DMG), flame_conduit (+4% Crit & +6% Counter DMG)
    const outer = computePlayerStats(
      { mainHand: starter.mainHand, offHand: null, armor: starter.armor },
      { savage_cleave: 2, flame_conduit: 2 },
    );
    expect(outer.critDamageMult).toBeGreaterThanOrEqual(Number((base.critDamageMult + 0.1).toFixed(2)));
    expect(outer.counterBonusPct).toBeGreaterThanOrEqual(0.12);

    // PoE2 nodes: locate concrete atkPct, counterBonusPct, magicFindPct, xpBonusPct nodes for longsword
    const tree = buildClassTalentTree('longsword');
    const atkPctNode = tree.find((n) => (n.perRank.atkPct ?? 0) > 0 && !n.isOrigin)!;
    const counterNode = tree.find((n) => (n.perRank.counterBonusPct ?? 0) > 0)!;
    const mfNode = tree.find((n) => (n.perRank.magicFindPct ?? 0) > 0)!;
    const xpNode = tree.find((n) => (n.perRank.xpBonusPct ?? 0) > 0)!;

    const poeTalents = {
      [atkPctNode.id]: 1,
      [counterNode.id]: 1,
      [mfNode.id]: 1,
      [xpNode.id]: 1,
    } as unknown as TalentRanks;

    const withPoe = computePlayerStats({ mainHand: starter.mainHand, offHand: null, armor: starter.armor }, poeTalents);
    expect(withPoe.atk).toBeGreaterThan(base.atk);
    expect(withPoe.counterBonusPct).toBeGreaterThan(base.counterBonusPct);
    expect(withPoe.magicFindPct).toBeGreaterThan(base.magicFindPct);
    expect(withPoe.xpBonusPct).toBeGreaterThan(base.xpBonusPct);
  });

  it('BUG-05: switchHeroClass refuses to destroy equipped weapons when bag is full, but allows swap if matching weapon is in bag', () => {
    const originalMain = InventorySystem.equipped.mainHand!;
    // Fill bag to exact maxBagSize with non-katana items
    for (let i = 0; i < ITEMS_CONFIG.maxBagSize; i += 1) {
      InventorySystem.bag.push({
        id: `filler_${i}`,
        name: `Iron Cap ${i}`,
        slot: 'helm',
        rarity: 'common',
        floor: 1,
        upgradeLevel: 0,
        oreSpent: 0,
        stats: { maxHp: 10 },
      });
    }

    const blocked = InventorySystem.switchHeroClass('katana');
    expect(blocked.ok).toBe(false);
    expect(InventorySystem.heroClass).toBe('longsword');
    expect(InventorySystem.equipped.mainHand?.id).toBe(originalMain.id);
    expect(InventorySystem.bag).toHaveLength(ITEMS_CONFIG.maxBagSize);

    // Replace one bag slot with a katana -> net bag delta is 0 (1 out, 1 in), so switch succeeds safely!
    const bagKatana: GearItem = {
      id: 'bag_katana',
      name: 'Ronin Katana',
      slot: 'mainHand',
      rarity: 'rare',
      floor: 1,
      upgradeLevel: 0,
      oreSpent: 0,
      weaponType: 'katana',
      stats: { atk: 18 },
    };
    InventorySystem.bag[0] = bagKatana;

    const allowed = InventorySystem.switchHeroClass('katana');
    expect(allowed.ok).toBe(true);
    expect(InventorySystem.heroClass).toBe('katana');
    expect(InventorySystem.equipped.mainHand?.id).toBe('bag_katana');
    expect(InventorySystem.bag.some((i) => i.id === originalMain.id)).toBe(true);
    expect(InventorySystem.bag).toHaveLength(ITEMS_CONFIG.maxBagSize);
  });

  it('BUG-06: initNewGame resets atkPotions and defPotions to 0', () => {
    InventorySystem.atkPotions = 3;
    InventorySystem.defPotions = 4;
    InventorySystem.initNewGame('bow');
    expect(InventorySystem.atkPotions).toBe(0);
    expect(InventorySystem.defPotions).toBe(0);
  });
});
