import { describe, expect, it } from 'vitest';
import {
  DEFAULT_REGIONS,
  RegionRegistry,
  RegionRegistryStore,
  deriveRegionSeed,
} from './RegionRegistry';
import { REGION_IDS, type RegionDefinition } from './RegionTypes';

describe('AS-007 RegionRegistry', () => {
  it('registers Havenfall and Emerald Deepwood with stable IDs and valid connections', () => {
    expect(RegionRegistry.has(REGION_IDS.havenfall)).toBe(true);
    expect(RegionRegistry.has(REGION_IDS.emeraldDeepwood)).toBe(true);
    expect(RegionRegistry.get(REGION_IDS.havenfall)?.cols).toBe(56);
    expect(RegionRegistry.get(REGION_IDS.emeraldDeepwood)?.cols).toBe(64);
  });

  it('derives deterministic non-zero seeds from worldSeed + stableRegionId', () => {
    const a1 = deriveRegionSeed(424242, REGION_IDS.emeraldDeepwood);
    const a2 = deriveRegionSeed(424242, REGION_IDS.emeraldDeepwood);
    const b = deriveRegionSeed(424242, REGION_IDS.havenfall);
    const c = deriveRegionSeed(999999, REGION_IDS.emeraldDeepwood);

    expect(a1).toBe(a2);
    expect(a1).toBeGreaterThan(0);
    expect(a1).not.toBe(b);
    expect(a1).not.toBe(c);
  });

  it('maps legacy region aliases and zone/floor pairs safely', () => {
    expect(RegionRegistry.resolveRegionId('TOWN')).toBe(REGION_IDS.havenfall);
    expect(RegionRegistry.resolveRegionId('FIELD_1')).toBe(REGION_IDS.emeraldDeepwood);
    expect(RegionRegistry.resolveRegionId('emerald_forest')).toBe(REGION_IDS.emeraldDeepwood);
    expect(RegionRegistry.resolveZoneToRegionId('TOWN', 1)).toBe(REGION_IDS.havenfall);
    expect(RegionRegistry.resolveZoneToRegionId('FIELD', 1)).toBe(REGION_IDS.emeraldDeepwood);
    expect(RegionRegistry.resolveRegionId('nonexistent_region')).toBeNull();
  });

  it('rejects duplicate IDs, unknown neighbor connections, and out-of-bounds entry points', () => {
    const store = new RegionRegistryStore(DEFAULT_REGIONS);
    expect(() => store.register(DEFAULT_REGIONS[0])).toThrow(/Duplicate Region ID/i);

    const badNeighbor: RegionDefinition = {
      ...DEFAULT_REGIONS[0],
      id: 'azure_coast',
      neighborRegionIds: ['ghost_region'],
    };
    expect(() => new RegionRegistryStore([...DEFAULT_REGIONS, badNeighbor])).toThrow(/unknown neighbor/i);

    const badEntry: RegionDefinition = {
      ...DEFAULT_REGIONS[0],
      id: 'broken_entry_region',
      neighborRegionIds: [],
      entryPoints: [{ id: 'bad', tx: 999, ty: 0 }],
    };
    expect(() => store.register(badEntry)).toThrow(/Invalid entry point/i);
  });
});
