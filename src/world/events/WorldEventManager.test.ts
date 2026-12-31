import { describe, expect, it } from 'vitest';
import { REGION_IDS } from '../RegionTypes';
import { HabitatSimulationManager } from '../ecology/HabitatSimulationManager';
import { WorldEventManager } from './WorldEventManager';
import type { WorldEventContext, WorldEventInstance } from './WorldEventTypes';
import { canTransitionEventState } from './WorldEventValidator';

const ED = REGION_IDS.emeraldDeepwood;

function makeCtx(ecology: HabitatSimulationManager): WorldEventContext {
  return {
    worldSeed: 1010,
    ecology,
    isRegionDiscovered: () => true,
    getRegionBiome: () => 'emerald_forest',
  };
}

describe('AS-010 WorldEventManager & 4 Event Types', () => {
  it('enforces valid lifecycle transitions (SCHEDULED -> ACTIVE -> COMPLETED/EXPIRED, CANCELLED)', () => {
    expect(canTransitionEventState('SCHEDULED', 'ACTIVE')).toBe(true);
    expect(canTransitionEventState('SCHEDULED', 'CANCELLED')).toBe(true);
    expect(canTransitionEventState('SCHEDULED', 'COMPLETED')).toBe(false);
    expect(canTransitionEventState('ACTIVE', 'COMPLETED')).toBe(true);
    expect(canTransitionEventState('ACTIVE', 'EXPIRED')).toBe(true);
    expect(canTransitionEventState('EXPIRED', 'ACTIVE')).toBe(false);

    const mgr = new WorldEventManager();
    mgr.initialize(480);
    const manual: WorldEventInstance = {
      instanceId: 'evt_cancel_test',
      definitionId: 'evt_deepwood_arcane_fog',
      regionId: ED,
      type: 'arcane_fog',
      state: 'SCHEDULED',
      scheduledStartMinute: 540,
      actualStartMinute: null,
      endMinute: 660,
      seed: 123,
      payload: {},
      createdWorldDay: 1,
      lastProcessedGameMinute: 480,
    };
    mgr.scheduleManualInstance(manual);
    expect(mgr.cancelEvent('evt_cancel_test', 500)).toBe(true);
    expect(mgr.cancelEvent('evt_cancel_test', 500)).toBe(false);
  });

  it('executes Monster Migration atomically conserving population & respecting destination capacity', () => {
    const ecology = new HabitatSimulationManager();
    ecology.initializeNewEcology(1010, 480);
    // Reduce camp_se from 4 -> 2 so it has room for migration from camp_sw (3)
    ecology.recordDefeatByCamp(ED, 'camp_se', 2);
    const totalBefore =
      ecology.getSpawnBudgetForCamp(ED, 'camp_sw')! +
      ecology.getSpawnBudgetForCamp(ED, 'camp_se')! +
      ecology.getSpawnBudgetForCamp(ED, 'camp_em')!;

    const mgr = new WorldEventManager();
    mgr.initialize(480);
    mgr.scheduleManualInstance({
      instanceId: 'evt_mig_1',
      definitionId: 'evt_deepwood_migration',
      regionId: ED,
      type: 'monster_migration',
      state: 'SCHEDULED',
      scheduledStartMinute: 500,
      actualStartMinute: null,
      endMinute: 620,
      seed: 3, // seed % 3 === 0 -> pair ['camp_sw', 'camp_se']
      payload: {},
      createdWorldDay: 1,
      lastProcessedGameMinute: 480,
    });

    mgr.processUntil(500, makeCtx(ecology));
    const swAfter = ecology.getSpawnBudgetForCamp(ED, 'camp_sw')!;
    const seAfter = ecology.getSpawnBudgetForCamp(ED, 'camp_se')!;
    const emAfter = ecology.getSpawnBudgetForCamp(ED, 'camp_em')!;
    expect(swAfter + seAfter + emAfter).toBe(totalBefore); // Strict conservation!
    expect(swAfter).toBe(1);
    expect(seAfter).toBe(4);
  });

  it('handles Arcane Fog override & restoration, Resource Bloom collection, and Elite Hunt completion', () => {
    const ecology = new HabitatSimulationManager();
    ecology.initializeNewEcology(1010, 480);
    const mgr = new WorldEventManager();
    mgr.initialize(480);

    // 1. Arcane Fog
    mgr.scheduleManualInstance({
      instanceId: 'evt_fog_1',
      definitionId: 'evt_deepwood_arcane_fog',
      regionId: ED,
      type: 'arcane_fog',
      state: 'SCHEDULED',
      scheduledStartMinute: 500,
      actualStartMinute: null,
      endMinute: 620,
      seed: 11,
      payload: {},
      createdWorldDay: 1,
      lastProcessedGameMinute: 480,
    });
    mgr.processUntil(500, makeCtx(ecology));
    expect(mgr.getActiveWeatherOverride(ED)).toBe('mystic_fog');
    mgr.processUntil(620, makeCtx(ecology));
    expect(mgr.getActiveWeatherOverride(ED)).toBeUndefined(); // Clean restoration on expiry!

    // 2. Resource Bloom (stable IDs, no duplicate collection, auto-completes when all 3 gathered)
    mgr.scheduleManualInstance({
      instanceId: 'evt_bloom_1',
      definitionId: 'evt_deepwood_bloom',
      regionId: ED,
      type: 'resource_bloom',
      state: 'SCHEDULED',
      scheduledStartMinute: 630,
      actualStartMinute: null,
      endMinute: 810,
      seed: 22,
      payload: {},
      createdWorldDay: 1,
      lastProcessedGameMinute: 620,
    });
    mgr.processUntil(630, makeCtx(ecology));
    const nodes = mgr.getActiveBloomNodes(ED);
    expect(nodes).toHaveLength(3);
    expect(mgr.recordBloomNodeCollected(ED, nodes[0].nodeId, 635)).toBe(true);
    expect(mgr.recordBloomNodeCollected(ED, nodes[0].nodeId, 635)).toBe(false); // Duplicate blocked
    expect(mgr.recordBloomNodeCollected(ED, nodes[1].nodeId, 640)).toBe(true);
    expect(mgr.recordBloomNodeCollected(ED, nodes[2].nodeId, 645)).toBe(true);
    expect(mgr.getActiveBloomNodes(ED)).toHaveLength(0);

    // 3. Elite Hunt completion
    mgr.scheduleManualInstance({
      instanceId: 'evt_elite_1',
      definitionId: 'evt_deepwood_elite_hunt',
      regionId: ED,
      type: 'elite_hunt',
      state: 'SCHEDULED',
      scheduledStartMinute: 650,
      actualStartMinute: null,
      endMinute: 830,
      seed: 33,
      payload: {},
      createdWorldDay: 1,
      lastProcessedGameMinute: 645,
    });
    mgr.processUntil(650, makeCtx(ecology));
    expect(mgr.recordEliteHuntKill(ED, 'camp_elite', 660)).toBe(true);
    expect(mgr.getActiveEvents(ED).some((e) => e.instanceId === 'evt_elite_1')).toBe(false);
  });
});
