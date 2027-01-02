import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../core/EventBus', () => ({
  EventBus: { emit: vi.fn(), on: vi.fn(), off: vi.fn() },
}));

import { getFusionKey, upgradeEquippedItem } from './InventoryCrafting';
import { InventorySystem } from './InventorySystem';
import type { GearItem } from './ItemTypes';
import { getEffectiveGearStats } from './StatCalculator';

describe('Blacksmith Progression (Gems, Pity Upgrade, 3→1 Star Fusion)', () => {
  beforeEach(() => {
    InventorySystem.initNewGame('longsword');
    InventorySystem.stashedMaterials.iron_ore = 50;
    InventorySystem.stashedMaterials.monster_fang = 50;
    InventorySystem.stashedMaterials.crystal_shard = 50;
    InventorySystem.stashedMaterials.boss_core = 10;
  });

  it('unlocks sockets and crafts runes directly at the Blacksmith', () => {
    const main = InventorySystem.equipped.mainHand!;
    main.hasSocket = false;
    expect(InventorySystem.unlockSocket('mainHand').ok).toBe(true);
    expect(main.hasSocket).toBe(true);

    expect(InventorySystem.craftRune('ruby').ok).toBe(true);
    expect(InventorySystem.runes.ruby).toBeGreaterThanOrEqual(1);
    expect(InventorySystem.socketRuneIntoItem(main, 'ruby').ok).toBe(true);
    expect(main.socketRune).toBe('ruby');
  });

  it('never downgrades on failed upgrade and accumulates pity bonus up to guaranteed success', () => {
    const main = InventorySystem.equipped.mainHand!;
    main.upgradeLevel = 3;
    main.upgradePity = 0;

    // Force failure at +3 (80% base chance, rng=0.95)
    const fail = upgradeEquippedItem(InventorySystem, 'mainHand', () => 0.95);
    expect(fail.ok).toBe(false);
    expect(fail.failed).toBe(true);
    expect(main.upgradeLevel).toBe(3);
    expect(main.upgradePity).toBeCloseTo(0.2, 2);

    // Next attempt now has 100% effective chance (0.8 + 0.2) -> succeeds even with rng=0.99!
    const pass = upgradeEquippedItem(InventorySystem, 'mainHand', () => 0.99);
    expect(pass.ok).toBe(true);
    expect(main.upgradeLevel).toBe(4);
    expect(main.upgradePity).toBe(0);
  });

  it('fuses 3 matching items into +1 star, boosts base & passive stats, and refunds fodder runes', () => {
    const base = InventorySystem.equipped.mainHand!;
    base.name = 'Aether Blade';
    base.rarity = 'rare';
    base.weaponType = 'longsword';
    base.stats = { atk: 20, critChance: 0.1 };
    base.stars = 0;

    const copy1: GearItem = {
      id: 'dup_1',
      name: 'Aether Blade',
      slot: 'mainHand',
      rarity: 'rare',
      floor: 1,
      upgradeLevel: 0,
      oreSpent: 5,
      weaponType: 'longsword',
      hasSocket: true,
      socketRune: 'emerald',
      stats: { atk: 20, critChance: 0.1 },
    };
    const copy2: GearItem = {
      id: 'dup_2',
      name: 'Aether Blade',
      slot: 'mainHand',
      rarity: 'rare',
      floor: 1,
      upgradeLevel: 0,
      oreSpent: 5,
      weaponType: 'longsword',
      stats: { atk: 20, critChance: 0.1 },
    };

    const beforeStats = getEffectiveGearStats(base);
    InventorySystem.addGearToBag(copy1);
    InventorySystem.addGearToBag(copy2);

    const groups = InventorySystem.getFusionGroups();
    expect(groups).toHaveLength(1);
    expect(groups[0].canFuse).toBe(true);
    expect(groups[0].totalCount).toBe(3);

    const res = InventorySystem.fuseThreeForStar(getFusionKey(base));
    expect(res.ok).toBe(true);
    expect(res.newStars).toBe(1);
    expect(res.runesReturned).toBe(1);
    expect(InventorySystem.runes.emerald).toBe(1);
    expect(InventorySystem.bag).toHaveLength(0);

    const afterStats = getEffectiveGearStats(base);
    expect(afterStats.atk!).toBeGreaterThan(beforeStats.atk!);
    expect(afterStats.critChance!).toBeGreaterThan(beforeStats.critChance!);
  });
});
