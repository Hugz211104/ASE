import { describe, expect, it } from 'vitest';
import { REGION_IDS } from '../RegionTypes';
import { DEFAULT_HABITAT_DEFINITIONS } from './HabitatDefinitions';
import type { HabitatDefinition } from './HabitatTypes';
import { validateHabitatDefinitions, validateHabitatPopulationState } from './HabitatValidator';

describe('AS-009 HabitatValidator', () => {
  it('validates all 5 default Emerald Deepwood habitat definitions cleanly', () => {
    const res = validateHabitatDefinitions(DEFAULT_HABITAT_DEFINITIONS);
    expect(res.errors).toEqual([]);
    expect(res.ok).toBe(true);
    expect(DEFAULT_HABITAT_DEFINITIONS).toHaveLength(5);
  });

  it('rejects duplicate habitat IDs, unknown regions, and out-of-bounds initial populations', () => {
    const base = DEFAULT_HABITAT_DEFINITIONS[0];

    expect(validateHabitatDefinitions([base, base]).ok).toBe(false);

    const unknownRegion: HabitatDefinition = { ...base, habitatId: 'hab_bad_region', regionId: 'unknown_region' };
    expect(validateHabitatDefinitions([unknownRegion]).ok).toBe(false);

    const negativeInit: HabitatDefinition = { ...base, habitatId: 'hab_neg', initialPopulation: -1 };
    expect(validateHabitatDefinitions([negativeInit]).ok).toBe(false);

    const overCap: HabitatDefinition = { ...base, habitatId: 'hab_over', carryingCapacity: 2, initialPopulation: 5 };
    expect(validateHabitatDefinitions([overCap]).ok).toBe(false);
  });

  it('rejects negative or over-capacity persisted HabitatPopulationState', () => {
    expect(
      validateHabitatPopulationState({
        habitatId: 'hab_1',
        regionId: REGION_IDS.emeraldDeepwood,
        campId: 'camp_sw',
        population: -1,
        carryingCapacity: 3,
        recoveryProgressBp: 0,
        lastSimulatedGameMinute: 480,
        activePhase: 'day',
        suitabilityScore: 1,
      }).ok,
    ).toBe(false);

    expect(
      validateHabitatPopulationState({
        habitatId: 'hab_1',
        regionId: REGION_IDS.emeraldDeepwood,
        campId: 'camp_sw',
        population: 6,
        carryingCapacity: 3,
        recoveryProgressBp: 0,
        lastSimulatedGameMinute: 480,
        activePhase: 'day',
        suitabilityScore: 1,
      }).ok,
    ).toBe(false);
  });
});
