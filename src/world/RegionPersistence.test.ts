import { describe, expect, it } from 'vitest';
import { SaveSystemStore, type StorageLike } from '../core/SaveSystem';
import { createStarterItems } from '../items/ItemGenerator';
import { emptyMaterialBag, type SaveSnapshot } from '../items/ItemTypes';
import { REGION_IDS } from './RegionTypes';
import { WorldManagerController } from './WorldManager';
import { generateWorldMap } from './WorldMapGenerator';

function createMemStorage(): StorageLike {
  const m = new Map<string, string>();
  return {
    getItem: (k) => m.get(k) ?? null,
    setItem: (k, v) => { m.set(k, v); },
    removeItem: (k) => { m.delete(k); },
  };
}

describe('AS-007 Full Region Persistence Journey (Save -> Reload -> Re-enter)', () => {
  it('persists discovery, opened chest, depleted ore, unique enemy defeat, unlocked path & deterministic seed across browser reload', () => {
    const storage = createMemStorage();
    const saveSys = new SaveSystemStore(() => storage);
    const starter = createStarterItems();

    // Session 1: Create world, enter Havenfall -> Emerald Deepwood, perform persistent actions
    const wm1 = new WorldManagerController();
    wm1.initializeNewWorld(9001);
    wm1.enterZone('TOWN', 1);
    const visit1 = wm1.enterZone('FIELD', 1)!;
    const map1 = generateWorldMap('FIELD', 1, 'emerald_forest', visit1.state.regionSeed);

    wm1.recordDiscovery(REGION_IDS.emeraldDeepwood, 'deepwood:ancient_ruins');
    wm1.recordOpenedContainer(REGION_IDS.emeraldDeepwood, 'chest:12,42');
    wm1.recordDepletedResource(REGION_IDS.emeraldDeepwood, 'ore:22,50');
    wm1.recordUniqueEnemyDefeat(REGION_IDS.emeraldDeepwood, 'elite:f1:shield');
    wm1.recordClearedEncounter(REGION_IDS.emeraldDeepwood, 'elite_camp:f1');
    wm1.recordUnlockedPath(REGION_IDS.emeraldDeepwood, 'floor_2');

    const snapshot: SaveSnapshot = {
      version: 3,
      currentFloor: 1,
      maxUnlockedFloor: 2,
      dualBladesUnlocked: false,
      potions: 3,
      equipped: { mainHand: starter.mainHand, offHand: null, armor: starter.armor },
      bag: [],
      stashedMaterials: emptyMaterialBag(),
      worldState: wm1.exportWorldSave(),
      stats: { bestFloor: 2, totalKills: 15 },
    };
    expect(saveSys.saveSnapshot(snapshot)).toBe(true);

    // Return to Havenfall and re-enter Emerald Deepwood in-memory
    wm1.enterZone('TOWN', 1);
    const revisitInMemory = wm1.enterZone('FIELD', 1)!;
    expect(revisitInMemory.state.regionSeed).toBe(visit1.state.regionSeed);
    expect(revisitInMemory.state.openedContainers).toContain('chest:12,42');

    // Session 2: Simulated full browser reload (brand new WorldManager instance)
    const loaded = saveSys.loadSnapshotDetailed();
    expect(loaded.status).toBe('ok');
    expect(loaded.snapshot?.worldState).toBeDefined();

    const wm2 = new WorldManagerController();
    wm2.hydrateFromSave(loaded.snapshot?.worldState);
    const afterReload = wm2.enterZone('FIELD', 1)!;
    const map2 = generateWorldMap('FIELD', 1, 'emerald_forest', afterReload.state.regionSeed);

    expect(afterReload.state.regionSeed).toBe(visit1.state.regionSeed);
    expect(map2.mapId).toBe(map1.mapId);
    expect(afterReload.state.discoveredPOIs).toContain('deepwood:ancient_ruins');
    expect(afterReload.state.openedContainers).toContain('chest:12,42');
    expect(afterReload.state.depletedResourceNodes).toContain('ore:22,50');
    expect(afterReload.state.defeatedUniqueEnemies).toContain('elite:f1:shield');
    expect(afterReload.state.clearedEncounters).toContain('elite_camp:f1');
    expect(afterReload.state.unlockedPaths).toContain('floor_2');
  });
});
