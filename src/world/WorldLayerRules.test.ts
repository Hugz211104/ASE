import { describe, expect, it } from 'vitest';
import { MAX_DUNGEON_FLOOR } from '../config/constants';
import { RegionRegistry } from './RegionRegistry';
import {
  areClimatesCompatible,
  clampDungeonFloor,
  getOverworldFieldPortals,
  getSettlementStyle,
  getTownRoadPortals,
  isDungeonZone,
  isOverworldZone,
  resolveWorldLayer,
} from './WorldLayerRules';

describe('WorldLayerRules (3-Settlement Overworld vs 100-floor Dungeon)', () => {
  it('enforces 3 distinct settlement architectural styles (walled town, wood village, grand city)', () => {
    expect(getSettlementStyle(1)).toBe('walled_town');
    expect(getSettlementStyle(4)).toBe('wood_village');
    expect(getSettlementStyle(8)).toBe('grand_city');
  });

  it('connects Village 1 <-> 3 maps <-> Village 2 <-> 4 maps <-> Grand City continuously', () => {
    expect(getTownRoadPortals(1).north?.floor).toBe(1);
    expect(getOverworldFieldPortals(1).north.floor).toBe(2);
    expect(getOverworldFieldPortals(2).north.floor).toBe(3);
    // 3rd map leads into Village 2 (Timberbrook)
    expect(getOverworldFieldPortals(3).north.zone).toBe('TOWN');
    expect(getOverworldFieldPortals(3).north.floor).toBe(4);
    // Village 2 has both South & North roads
    expect(getTownRoadPortals(4).south?.floor).toBe(3);
    expect(getTownRoadPortals(4).north?.floor).toBe(4);
    // 4 maps between Village 2 & Grand City (F4 -> F5 -> F6 -> F7 -> Ironhaven F8)
    expect(getOverworldFieldPortals(4).north.floor).toBe(5);
    expect(getOverworldFieldPortals(5).north.floor).toBe(6);
    expect(getOverworldFieldPortals(6).north.floor).toBe(7);
    expect(getOverworldFieldPortals(7).north.zone).toBe('TOWN');
    expect(getOverworldFieldPortals(7).north.floor).toBe(8);
  });

  it('enforces gradual climate transitions with zero extreme whiplash across every neighbor pair', () => {
    for (const region of RegionRegistry.getAll()) {
      for (const nId of region.neighborRegionIds) {
        const neighbor = RegionRegistry.get(nId)!;
        expect(areClimatesCompatible(region.biome, neighbor.biome)).toBe(true);
      }
    }
    expect(areClimatesCompatible('emerald_forest', 'frost_sanctum')).toBe(false);
  });

  it('routes boss arenas, explicit dungeon travel, and floors 8..100 strictly to dungeon', () => {
    expect(resolveWorldLayer('BOSS_ARENA', 1)).toBe('dungeon');
    expect(resolveWorldLayer('FIELD', 1, 'dungeon')).toBe('dungeon');
    expect(resolveWorldLayer('FIELD', 8)).toBe('dungeon');
    expect(isDungeonZone('FIELD', 50)).toBe(true);
    expect(isOverworldZone('FIELD', 50)).toBe(false);
    expect(clampDungeonFloor(150)).toBe(MAX_DUNGEON_FLOOR);
  });
});
