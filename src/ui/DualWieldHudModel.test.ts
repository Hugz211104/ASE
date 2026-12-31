import { describe, expect, it } from 'vitest';
import type { GearItem } from '../items/ItemTypes';
import { buildWeaponSlotView, isTwoHandedWeaponType } from './DualWieldHudModel';

function makeWeapon(overrides: Partial<GearItem>): GearItem {
  return {
    id: 'w1',
    name: 'Iron Longsword',
    slot: 'mainHand',
    rarity: 'rare',
    floor: 2,
    upgradeLevel: 4,
    oreSpent: 4,
    weaponType: 'longsword',
    element: 'fire',
    stats: { atk: 24, critChance: 0.08 },
    ...overrides,
  };
}

describe('DualWieldHudModel', () => {
  it('builds complete equipped views with tooltip lines for main-hand and off-hand', () => {
    const main = makeWeapon({ name: 'Azure Blade', weaponType: 'longsword', element: 'ice', rarity: 'epic' });
    const off = makeWeapon({ id: 'w2', slot: 'offHand', name: 'Nightfang', weaponType: 'katana', element: 'shadow', rarity: 'legendary' });

    const mv = buildWeaponSlotView('mainHand', main, main, true, 'vi');
    const ov = buildWeaponSlotView('offHand', off, main, true, 'vi');

    expect(mv.state).toBe('equipped');
    expect(mv.handTag).toBe('TAY CHÍNH');
    expect(mv.name).toBe('Azure Blade');
    expect(mv.tooltipLines.some((l) => l.includes('ATK +24'))).toBe(true);

    expect(ov.state).toBe('equipped');
    expect(ov.handTag).toBe('TAY PHỤ');
    expect(ov.name).toBe('Nightfang');
    expect(ov.rarityLabel).toBe('Huyền Thoại');
  });

  it('handles locked off-hand, empty off-hand, and two-handed main-hand states', () => {
    const oneHand = makeWeapon({ weaponType: 'longsword' });
    const twoHand = makeWeapon({ weaponType: 'greatsword' });

    expect(isTwoHandedWeaponType('greatsword')).toBe(true);
    expect(isTwoHandedWeaponType('longsword')).toBe(false);

    expect(buildWeaponSlotView('offHand', null, oneHand, false, 'en').state).toBe('locked_dual');
    expect(buildWeaponSlotView('offHand', null, oneHand, true, 'en').state).toBe('empty');
    expect(buildWeaponSlotView('offHand', null, twoHand, true, 'en').state).toBe('two_handed_blocked');
  });
});
