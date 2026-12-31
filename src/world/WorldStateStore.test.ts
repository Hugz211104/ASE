import { describe, expect, it } from 'vitest';
import { REGION_IDS } from './RegionTypes';
import { WorldStateStore, type WorldStateChangeEvent } from './WorldStateStore';

describe('AS-007 WorldStateStore', () => {
  it('creates a new world with deterministic region seeds and isolated snapshots', () => {
    const store = new WorldStateStore();
    const snap = store.createNewWorld(7777);

    expect(snap.metadata.worldSeed).toBe(7777);
    expect(snap.regions[REGION_IDS.havenfall].discovered).toBe(true);
    expect(snap.regions[REGION_IDS.emeraldDeepwood].discovered).toBe(false);

    // Mutating returned snapshot must NOT mutate internal store
    snap.regions[REGION_IDS.emeraldDeepwood].openedContainers.push('mutated_outside');
    expect(store.getRegionState(REGION_IDS.emeraldDeepwood).openedContainers).toEqual([]);
  });

  it('persists discoveries, containers, resources, unique enemies, encounters & prevents duplicates', () => {
    const store = new WorldStateStore();
    const events: WorldStateChangeEvent[] = [];
    store.subscribe((e) => events.push(e));
    store.createNewWorld(12345);

    expect(store.recordDiscovery(REGION_IDS.emeraldDeepwood, 'deepwood:ancient_ruins')).toBe(true);
    expect(store.recordDiscovery(REGION_IDS.emeraldDeepwood, 'deepwood:ancient_ruins')).toBe(false);

    expect(store.recordOpenedContainer(REGION_IDS.emeraldDeepwood, 'chest:12,42')).toBe(true);
    expect(store.recordOpenedContainer(REGION_IDS.emeraldDeepwood, 'chest:12,42')).toBe(false);

    expect(store.recordDepletedResource(REGION_IDS.emeraldDeepwood, 'ore:22,50')).toBe(true);
    expect(store.recordUniqueEnemyDefeat(REGION_IDS.emeraldDeepwood, 'elite:f1:shield')).toBe(true);
    expect(store.recordUniqueEnemyDefeat(REGION_IDS.emeraldDeepwood, 'elite:f1:shield')).toBe(false);
    expect(store.recordClearedEncounter(REGION_IDS.emeraldDeepwood, 'camp_elite')).toBe(true);
    expect(store.recordUnlockedPath(REGION_IDS.emeraldDeepwood, 'floor_2')).toBe(true);
    expect(store.unlockRegionConnection('emerald_deepwood:azure_coast')).toBe(true);

    const reg = store.getRegionState(REGION_IDS.emeraldDeepwood);
    expect(reg.discoveredPOIs).toEqual(['deepwood:ancient_ruins']);
    expect(reg.openedContainers).toEqual(['chest:12,42']);
    expect(reg.depletedResourceNodes).toEqual(['ore:22,50']);
    expect(reg.defeatedUniqueEnemies).toEqual(['elite:f1:shield']);
    expect(reg.clearedEncounters).toEqual(['camp_elite']);
    expect(reg.unlockedPaths).toEqual(['floor_2']);

    // Duplicate mutations must not emit duplicate events
    expect(events.filter((e) => e.kind === 'container_opened')).toHaveLength(1);
    expect(events.filter((e) => e.kind === 'unique_enemy_defeated')).toHaveLength(1);
  });

  it('rejects unknown Region IDs and round-trips cleanly via hydrateFromSave', () => {
    const storeA = new WorldStateStore();
    storeA.createNewWorld(8888);
    expect(() => storeA.recordDiscovery('invalid_region', 'poi')).toThrow(/Unknown Region ID/i);

    storeA.recordOpenedContainer(REGION_IDS.emeraldDeepwood, 'chest:36,15');
    storeA.setWorldFlag('bridge_repaired', true);
    const saved = storeA.getWorldSnapshot();

    const storeB = new WorldStateStore();
    storeB.hydrateFromSave(saved);
    expect(storeB.getRegionState(REGION_IDS.emeraldDeepwood).openedContainers).toEqual(['chest:36,15']);
    expect(storeB.getWorldSnapshot().world.worldFlags.bridge_repaired).toBe(true);
  });
});
