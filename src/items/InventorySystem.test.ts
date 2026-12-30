import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../core/EventBus', () => ({
  EventBus: {
    emit: vi.fn(),
    on: vi.fn(),
    off: vi.fn(),
  },
}));

import { getUpgradeCost } from '../config/itemsConfig';
import { ALL_WEAPON_TYPES, getWeaponEvoStage, inferWeaponType } from '../config/weaponsConfig';
import { InventorySystem } from './InventorySystem';
import { createSpecialItem } from './ItemGenerator';
import type { GearItem, SaveSnapshot } from './ItemTypes';
import { computePlayerStats } from './StatCalculator';

describe('InventorySystem & Economy Logic', () => {
  beforeEach(() => {
    InventorySystem.initNewGame();
  });

  it('consumeMaterials drains stashed first, then trip, and fails atomically', () => {
    InventorySystem.stashedMaterials.iron_ore = 5;
    InventorySystem.tripMaterials.iron_ore = 4;

    expect(InventorySystem.consumeMaterials({ iron_ore: 10 })).toBe(false);
    expect(InventorySystem.stashedMaterials.iron_ore).toBe(5);
    expect(InventorySystem.tripMaterials.iron_ore).toBe(4);

    expect(InventorySystem.consumeMaterials({ iron_ore: 7 })).toBe(true);
    expect(InventorySystem.stashedMaterials.iron_ore).toBe(0);
    expect(InventorySystem.tripMaterials.iron_ore).toBe(2);
  });

  it('salvageFromBag returns rarity materials plus 50% of upgrade ore spent', () => {
    const rareSword: GearItem = {
      id: 'test_rare_1',
      name: 'Azure Saber',
      slot: 'mainHand',
      rarity: 'rare',
      floor: 2,
      upgradeLevel: 4,
      oreSpent: 30,
      stats: { atk: 20 },
    };
    InventorySystem.addGearToBag(rareSword);
    const res = InventorySystem.salvageFromBag('test_rare_1');

    // Rare base: 4 ore + 1 crystal; + floor(30 * 0.5) = 15 ore => 19 ore total
    expect(res).toEqual({ ore: 19, crystal: 1 });
    expect(InventorySystem.stashedMaterials.iron_ore).toBe(19);
    expect(InventorySystem.stashedMaterials.crystal_shard).toBe(1);
    expect(InventorySystem.bag).toHaveLength(0);
  });

  it('getUpgradeCost matches all three upgrade tiers (+1..4, +5..7, +8..10)', () => {
    expect(getUpgradeCost(0)).toEqual({ iron_ore: 3, monster_fang: 2 });
    expect(getUpgradeCost(3)).toEqual({ iron_ore: 12, monster_fang: 8 });
    expect(getUpgradeCost(4)).toEqual({ iron_ore: 20, monster_fang: 10, crystal_shard: 2 });
    expect(getUpgradeCost(6)).toEqual({ iron_ore: 28, monster_fang: 14, crystal_shard: 6 });
    expect(getUpgradeCost(7)).toEqual({ iron_ore: 40, monster_fang: 24, crystal_shard: 4, boss_core: 1 });
    expect(getUpgradeCost(9)).toEqual({ iron_ore: 50, monster_fang: 30, crystal_shard: 4, boss_core: 1 });
  });

  it('computePlayerStats applies upgrade mult, 60% offHand Dual Blades ratio, and glow tiers', () => {
    const main = createSpecialItem('obsidian_fang', 2);
    main.upgradeLevel = 5; // mult = 1.6 -> atk round(38 * 1.6) = 61
    const off = createSpecialItem('azure_edge', 2);
    off.upgradeLevel = 0; // atk 34 * 0.6 = round(20.4) = 20
    const armor = createSpecialItem('shadowscale_coat', 2);

    const stats = computePlayerStats({ mainHand: main, offHand: off, armor });
    expect(stats.dualBladesActive).toBe(true);
    expect(stats.atk).toBe(18 + 61 + 20);
    expect(stats.maxHp).toBe(100 + 60);
    expect(stats.maxGuard).toBe(100 + 35);
    expect(stats.parryWindowMs).toBe(220 + 40);
    expect(stats.upgradeGlowTier).toBe(1);

    main.upgradeLevel = 8;
    expect(computePlayerStats({ mainHand: main, offHand: off, armor }).upgradeGlowTier).toBe(2);
  });

  it('loadSnapshot sanitizes corrupt items and migrates legacy specialIds safely', () => {
    const corruptSnap = {
      version: 1,
      currentFloor: 2,
      maxUnlockedFloor: 3,
      dualBladesUnlocked: true,
      potions: 99,
      equipped: {
        mainHand: { id: 'bad_no_stats', name: 'Broken', slot: 'mainHand', rarity: 'epic' },
        offHand: { id: 'leg1', name: 'Dark Repulser', slot: 'offHand', rarity: 'epic', floor: 2, upgradeLevel: 2, oreSpent: 9, stats: { atk: 34 }, specialId: 'dark_repulser' },
        armor: null,
      },
      bag: [
        { id: 'bad_slot', name: 'X', slot: 'boots', rarity: 'common', stats: { atk: 5 } },
        { id: 'good_1', name: 'Steel Edge', slot: 'mainHand', rarity: 'common', floor: 1, upgradeLevel: 0, oreSpent: 0, stats: { atk: 12 } },
      ],
      stashedMaterials: { iron_ore: -5, monster_fang: 7, healing_herb: 0, crystal_shard: 0, boss_core: 0 },
      stats: { bestFloor: 3, totalKills: 42 },
    } as unknown as SaveSnapshot;

    const hadCorrupt = InventorySystem.loadSnapshot(corruptSnap);
    expect(hadCorrupt).toBe(true);
    expect(InventorySystem.equipped.mainHand?.name).toBe('Iron Longsword');
    expect(InventorySystem.equipped.offHand?.specialId).toBe('azure_edge');
    expect(InventorySystem.equipped.offHand?.name).toBe('Azure Edge');
    expect(InventorySystem.bag).toHaveLength(1);
    expect(InventorySystem.potions).toBe(5);
    expect(InventorySystem.stashedMaterials.iron_ore).toBe(0);
    expect(InventorySystem.stashedMaterials.monster_fang).toBe(7);
  });

  it('tracks opened chests and elite boss core claims per floor and resets on boss clear', () => {
    expect(InventorySystem.isChestOpened(1, 6, 56)).toBe(false);
    InventorySystem.markChestOpened(1, 6, 56);
    expect(InventorySystem.isChestOpened(1, 6, 56)).toBe(true);

    expect(InventorySystem.claimEliteCore(1)).toBe(true);
    expect(InventorySystem.claimEliteCore(1)).toBe(false);

    InventorySystem.clearFloorChests(1);
    expect(InventorySystem.isChestOpened(1, 6, 56)).toBe(false);
    expect(InventorySystem.claimEliteCore(1)).toBe(true);
  });

  it('supports forging all 6 weapon archetypes, innate stat bonuses, and 4 evolution stages', () => {
    expect(getWeaponEvoStage(0)).toBe(0);
    expect(getWeaponEvoStage(2)).toBe(0);
    expect(getWeaponEvoStage(3)).toBe(1);
    expect(getWeaponEvoStage(5)).toBe(1);
    expect(getWeaponEvoStage(6)).toBe(2);
    expect(getWeaponEvoStage(8)).toBe(2);
    expect(getWeaponEvoStage(9)).toBe(3);
    expect(getWeaponEvoStage(10)).toBe(3);

    expect(inferWeaponType('Molten Greatsword')).toBe('greatsword');
    expect(inferWeaponType('Sakura Edge')).toBe('katana');
    expect(inferWeaponType('Crimson Labrys')).toBe('battleaxe');
    expect(inferWeaponType('Gale Halberd')).toBe('spear');
    expect(inferWeaponType('Venom Kukri')).toBe('twin_daggers');

    InventorySystem.stashedMaterials.iron_ore = 30;
    for (const wt of ALL_WEAPON_TYPES) {
      const res = InventorySystem.forgeBasicWeapon(wt);
      expect(res.ok).toBe(true);
      expect(res.item?.weaponType).toBe(wt);
    }
    expect(InventorySystem.bag).toHaveLength(ALL_WEAPON_TYPES.length);

    const daggers = InventorySystem.bag.find((i) => i.weaponType === 'twin_daggers')!;
    daggers.upgradeLevel = 9;
    const stats = computePlayerStats({ mainHand: daggers, offHand: null, armor: null });
    expect(stats.mainWeaponType).toBe('twin_daggers');
    expect(stats.mainEvoStage).toBe(3);
    expect(stats.critChance).toBeGreaterThanOrEqual(0.25);
    expect(stats.cdr).toBeGreaterThanOrEqual(0.14);
  });
});
