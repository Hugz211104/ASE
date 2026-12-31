import { describe, expect, it } from 'vitest';
import { REGION_IDS } from '../RegionTypes';
import { DEFAULT_HABITAT_DEFINITIONS } from './HabitatDefinitions';
import { HabitatSimulationManager } from './HabitatSimulationManager';
import type { HabitatDefinition } from './HabitatTypes';

const ED = REGION_IDS.emeraldDeepwood;

describe('AS-009 HabitatSimulationManager', () => {
  it('runs deterministic hourly simulation (same seed -> identical population & suitability) without duplicate steps', () => {
    const simA = new HabitatSimulationManager();
    const simB = new HabitatSimulationManager();
    simA.initializeNewEcology(12345, 480);
    simB.initializeNewEcology(12345, 480);

    simA.recordDefeatByCamp(ED, 'camp_sw', 3);
    simB.recordDefeatByCamp(ED, 'camp_sw', 3);
    expect(simA.getSpawnBudgetForCamp(ED, 'camp_sw')).toBe(0);

    // Advance 3 in-game hours (480 -> 660)
    const stepsA = simA.simulateToGameMinute(660);
    const stepsB = simB.simulateToGameMinute(660);
    expect(stepsA).toBeGreaterThan(0);
    expect(stepsA).toBe(stepsB);
    expect(simA.serialize()).toEqual(simB.serialize());

    // Calling again at the same game minute must execute 0 duplicate steps
    expect(simA.simulateToGameMinute(660)).toBe(0);
    expect(simA.getSpawnBudgetForCamp(ED, 'camp_sw')).toBeGreaterThan(0);
    expect(simA.getSpawnBudgetForCamp(ED, 'camp_sw')).toBeLessThanOrEqual(3);
  });

  it('respects carrying capacity ceiling, non-negative floor, day/night activity & weather suitability', () => {
    const simDay = new HabitatSimulationManager();
    const simNight = new HabitatSimulationManager();
    simDay.initializeNewEcology(9001, 480); // 08:00 (active for diurnal camp_sw)
    simNight.initializeNewEcology(9001, 1200); // 20:00 (dormant for diurnal camp_sw)

    simDay.setRegionEnvironment(ED, { biomeId: 'emerald_forest', weather: 'clear_sun', phase: 'day' });
    simNight.setRegionEnvironment(ED, { biomeId: 'emerald_forest', weather: 'blizzard', phase: 'night' });

    // Clamping floor at 0 even if over-killed
    simDay.recordDefeatByCamp(ED, 'camp_sw', 99);
    simNight.recordDefeatByCamp(ED, 'camp_sw', 99);
    expect(simDay.getSpawnBudgetForCamp(ED, 'camp_sw')).toBe(0);

    // After 2 hours: favorable daytime clear_sun recovers faster than dormant blizzard night
    simDay.simulateToGameMinute(600);
    simNight.simulateToGameMinute(1320);
    expect(simDay.getSpawnBudgetForCamp(ED, 'camp_sw')!).toBeGreaterThan(
      simNight.getSpawnBudgetForCamp(ED, 'camp_sw')!,
    );

    // Never exceeds carryingCapacity even after 24 hours
    simDay.simulateToGameMinute(480 + 1440);
    expect(simDay.getSpawnBudgetForCamp(ED, 'camp_sw')).toBe(3);
  });

  it('isolates habitats across different Regions', () => {
    const twoRegions: HabitatDefinition[] = [
      DEFAULT_HABITAT_DEFINITIONS[0],
      {
        ...DEFAULT_HABITAT_DEFINITIONS[0],
        habitatId: 'hab_havenfall_test',
        regionId: REGION_IDS.havenfall,
        campId: 'camp_sw',
      },
    ];
    const sim = new HabitatSimulationManager(twoRegions);
    sim.initializeNewEcology(42, 480);

    sim.recordDefeatByCamp(ED, 'camp_sw', 2);
    expect(sim.getSpawnBudgetForCamp(ED, 'camp_sw')).toBe(1);
    expect(sim.getSpawnBudgetForCamp(REGION_IDS.havenfall, 'camp_sw')).toBe(3);
  });
});
