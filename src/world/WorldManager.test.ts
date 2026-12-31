import { describe, expect, it } from 'vitest';
import { REGION_IDS } from './RegionTypes';
import { WorldManagerController } from './WorldManager';

describe('AS-007 WorldManager', () => {
  it('follows lifecycle transitions and prevents duplicate initialization from wiping state', () => {
    const wm = new WorldManagerController();
    expect(wm.state).toBe('UNINITIALIZED');

    const world = wm.initializeNewWorld(2026);
    expect(wm.state).toBe('READY');
    expect(wm.currentRegionId).toBe(REGION_IDS.havenfall);

    wm.recordOpenedContainer(REGION_IDS.emeraldDeepwood, 'chest:12,42');
    // ensureInitialized must be idempotent and retain existing state
    wm.ensureInitialized(9999);
    expect(wm.exportWorldSave()?.metadata.worldSeed).toBe(world.metadata.worldSeed);
    expect(wm.isContainerOpened(REGION_IDS.emeraldDeepwood, 'chest:12,42')).toBe(true);
  });

  it('enters Regions with stable deterministic seeds and preserves state across region switches', () => {
    const wm = new WorldManagerController();
    wm.initializeNewWorld(5555);

    const firstVisit = wm.enterZone('FIELD', 1);
    expect(firstVisit?.definition.id).toBe(REGION_IDS.emeraldDeepwood);
    expect(firstVisit?.state.discovered).toBe(true);
    const seed1 = firstVisit?.state.regionSeed;

    wm.recordDiscovery(REGION_IDS.emeraldDeepwood, 'deepwood:crystal_creek');
    wm.enterZone('TOWN', 1);
    expect(wm.currentRegionId).toBe(REGION_IDS.havenfall);

    const secondVisit = wm.enterZone('FIELD', 1);
    expect(secondVisit?.state.regionSeed).toBe(seed1);
    expect(secondVisit?.state.discoveredPOIs).toContain('deepwood:crystal_creek');
  });

  it('exports serializable snapshot cleanly without mutating lifecycle into invalid state', () => {
    const wm = new WorldManagerController();
    wm.initializeNewWorld(3030);
    const exported = wm.exportWorldSave();
    expect(exported).toBeDefined();
    expect(wm.state).toBe('READY');
    expect(wm.store.isDirty).toBe(false);
  });
});
