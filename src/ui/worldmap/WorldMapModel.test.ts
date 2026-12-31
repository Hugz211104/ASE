import { describe, expect, it } from 'vitest';
import { REGION_IDS, type RegionPersistentState } from '../../world/RegionTypes';
import type { WorldEventInstance } from '../../world/events/WorldEventTypes';
import { buildWorldMapEdges, buildWorldMapNodes, buildWorldMapTeleports, clampMapTransform } from './WorldMapModel';

function makeState(regionId: string, discovered: boolean, pois: string[] = []): RegionPersistentState {
  return {
    regionId,
    regionSeed: 1,
    discovered,
    discoveredPOIs: pois,
    openedContainers: [],
    depletedResourceNodes: [],
    defeatedUniqueEnemies: [],
    clearedEncounters: [],
    unlockedPaths: [],
    worldFlags: {},
  };
}

describe('WorldMapModel', () => {
  it('builds data-driven nodes and edges directly from RegionRegistry', () => {
    const reader = {
      getRegion: (id: string) =>
        id === REGION_IDS.havenfall
          ? makeState(id, true, ['havenfall:central_plaza', 'havenfall:town_gate'])
          : id === REGION_IDS.emeraldDeepwood
            ? makeState(id, true, ['deepwood:forest_entrance'])
            : undefined,
    };
    const activeEvent: WorldEventInstance = {
      instanceId: 'e1',
      definitionId: 'evt_deepwood_bloom',
      regionId: REGION_IDS.emeraldDeepwood,
      type: 'resource_bloom',
      state: 'ACTIVE',
      scheduledStartMinute: 100,
      actualStartMinute: 100,
      endMinute: 280,
      seed: 42,
      createdWorldDay: 1,
      lastProcessedGameMinute: 120,
      payload: { collectedBloomNodeIds: [] },
    };

    const nodes = buildWorldMapNodes(REGION_IDS.havenfall, reader, [activeEvent]);
    const edges = buildWorldMapEdges(nodes);

    const hf = nodes.find((n) => n.id === REGION_IDS.havenfall)!;
    const ed = nodes.find((n) => n.id === REGION_IDS.emeraldDeepwood)!;
    const iron = nodes.find((n) => n.id === REGION_IDS.ironhaven)!;

    expect(hf.isCurrent).toBe(true);
    expect(hf.canTravel).toBe(false);
    expect(hf.discoveryPct).toBeGreaterThan(0);

    expect(ed.canTravel).toBe(true);
    expect(ed.activeEvents).toHaveLength(1);

    // Unconnected and undiscovered distant village must stay locked
    expect(iron.discovered).toBe(false);
    expect(iron.canTravel).toBe(false);

    expect(edges.length).toBeGreaterThanOrEqual(1);
    expect(edges.some((e) => e.fromId === REGION_IDS.havenfall && e.toId === REGION_IDS.emeraldDeepwood)).toBe(true);
    const teleports = buildWorldMapTeleports(nodes);
    expect(teleports.some((tp) => tp.id === 'tp_havenfall_east' && tp.unlocked)).toBe(true);
    expect(teleports.some((tp) => tp.id === 'tp_ironhaven' && !tp.unlocked)).toBe(true);
  });

  it('clamps zoom and pan transform values safely', () => {
    expect(clampMapTransform(5, 9999, -9999).zoom).toBe(2.4);
    expect(clampMapTransform(0.1, 0, 0).zoom).toBe(0.85);
    expect(clampMapTransform(Number.NaN, 10, -10).zoom).toBe(1);
  });
});
