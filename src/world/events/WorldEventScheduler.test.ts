import { describe, expect, it } from 'vitest';
import { REGION_IDS } from '../RegionTypes';
import { HabitatSimulationManager } from '../ecology/HabitatSimulationManager';
import { DEFAULT_WORLD_EVENT_DEFINITIONS } from './WorldEventDefinitions';
import { WorldEventScheduler, deriveWorldEventSeed } from './WorldEventScheduler';
import type { WorldEventContext, WorldEventInstance } from './WorldEventTypes';
import { validateEventDefinitions } from './WorldEventValidator';

function makeCtx(seed = 2026): WorldEventContext {
  return {
    worldSeed: seed,
    ecology: new HabitatSimulationManager(),
    isRegionDiscovered: () => true,
    getRegionBiome: () => 'emerald_forest',
  };
}

describe('AS-010 WorldEventScheduler', () => {
  it('validates default definitions and derives deterministic FNV-1a event seeds', () => {
    expect(validateEventDefinitions(DEFAULT_WORLD_EVENT_DEFINITIONS).ok).toBe(true);
    const s1 = deriveWorldEventSeed(2026, REGION_IDS.emeraldDeepwood, 1, 1, 'evt_deepwood_bloom');
    const s2 = deriveWorldEventSeed(2026, REGION_IDS.emeraldDeepwood, 1, 1, 'evt_deepwood_bloom');
    const s3 = deriveWorldEventSeed(2026, REGION_IDS.emeraldDeepwood, 1, 2, 'evt_deepwood_bloom');
    expect(s1).toBe(s2);
    expect(s1).not.toBe(s3);
  });

  it('produces identical schedules for identical seeds and enforces maxActivePerRegion & cooldowns', () => {
    const schedA = new WorldEventScheduler(DEFAULT_WORLD_EVENT_DEFINITIONS, undefined, 2);
    const schedB = new WorldEventScheduler(DEFAULT_WORLD_EVENT_DEFINITIONS, undefined, 2);

    const stateA = { eventSequenceByRegion: {}, lastCompletedMinuteByDef: {}, instances: [] as WorldEventInstance[] };
    const stateB = { eventSequenceByRegion: {}, lastCompletedMinuteByDef: {}, instances: [] as WorldEventInstance[] };

    const outA = schedA.scheduleForWindow(600, stateA, makeCtx(777));
    const outB = schedB.scheduleForWindow(600, stateB, makeCtx(777));
    const deepwoodFirst = outA.filter((e) => e.regionId === REGION_IDS.emeraldDeepwood);
    expect(deepwoodFirst).toHaveLength(1);
    expect(outA).toEqual(outB);

    // Fill active cap (maxActivePerRegion = 2) on emerald_deepwood -> 3rd attempt must schedule 0 in that region
    stateA.instances.push(...outA);
    const second = schedA.scheduleForWindow(720, stateA, makeCtx(777));
    const deepwoodSecond = second.filter((e) => e.regionId === REGION_IDS.emeraldDeepwood);
    expect(deepwoodSecond).toHaveLength(1);
    stateA.instances.push(...second);
    const third = schedA.scheduleForWindow(840, stateA, makeCtx(777));
    expect(third.filter((e) => e.regionId === REGION_IDS.emeraldDeepwood)).toHaveLength(0);

    // Cooldown enforcement: if all definitions are on cooldown, nothing schedules
    const coolState = {
      eventSequenceByRegion: {},
      lastCompletedMinuteByDef: Object.fromEntries(DEFAULT_WORLD_EVENT_DEFINITIONS.map((d) => [d.id, 550])),
      instances: [] as WorldEventInstance[],
    };
    expect(schedA.scheduleForWindow(600, coolState, makeCtx(777))).toHaveLength(0);
  });
});
