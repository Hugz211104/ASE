import { REGION_IDS } from '../RegionTypes';
import type { HabitatDefinition } from './HabitatTypes';

const ED = REGION_IDS.emeraldDeepwood;

/**
 * Handcrafted Emerald Deepwood monster habitats mapped 1:1 to existing CampConfig IDs.
 * Carrying capacities match WORLD_CONFIG.field.camps member counts so existing enemy rosters
 * remain 100% compatible without altering combat balance.
 */
export const DEFAULT_HABITAT_DEFINITIONS: readonly HabitatDefinition[] = [
  {
    habitatId: 'hab_deepwood_sw_meadow',
    label: 'SW Meadow Pack',
    regionId: ED,
    biomeId: 'emerald_forest',
    campId: 'camp_sw',
    carryingCapacity: 3,
    initialPopulation: 3,
    recovery: {
      intervalMinutes: 60,
      baseRecoveryPerInterval: 1,
      activePhaseMultiplier: 1.0,
      dormantPhaseMultiplier: 0.5,
    },
    activePhases: ['dawn', 'day'],
    weatherSuitability: { clear_sun: 1.1, rain: 0.85, thunderstorm: 0.6, blizzard: 0.4, mystic_fog: 0.9 },
    biomeSuitability: { emerald_forest: 1.0, azure_coast: 0.85, ashen_ruins: 0.5 },
  },
  {
    habitatId: 'hab_deepwood_se_meadow',
    label: 'SE Meadow Skirmishers',
    regionId: ED,
    biomeId: 'emerald_forest',
    campId: 'camp_se',
    carryingCapacity: 4,
    initialPopulation: 4,
    recovery: {
      intervalMinutes: 60,
      baseRecoveryPerInterval: 1,
      activePhaseMultiplier: 1.0,
      dormantPhaseMultiplier: 0.5,
    },
    activePhases: ['day', 'sunset'],
    weatherSuitability: { clear_sun: 1.05, rain: 0.9, thunderstorm: 0.65, mystic_fog: 0.95 },
    biomeSuitability: { emerald_forest: 1.0, azure_coast: 0.9, shadow_cavern: 0.65 },
  },
  {
    habitatId: 'hab_deepwood_west_camp',
    label: 'Abandoned Camp Raiders',
    regionId: ED,
    biomeId: 'emerald_forest',
    campId: 'camp_wm',
    carryingCapacity: 4,
    initialPopulation: 4,
    recovery: {
      intervalMinutes: 60,
      baseRecoveryPerInterval: 1,
      activePhaseMultiplier: 1.1,
      dormantPhaseMultiplier: 0.5,
    },
    activePhases: ['sunset', 'night'],
    weatherSuitability: { clear_sun: 0.9, rain: 1.0, mystic_fog: 1.15, thunderstorm: 0.8 },
    biomeSuitability: { emerald_forest: 1.0, shadow_cavern: 1.05, ashen_ruins: 0.9 },
  },
  {
    habitatId: 'hab_deepwood_east_creek',
    label: 'Crystal Creek Stalkers',
    regionId: ED,
    biomeId: 'emerald_forest',
    campId: 'camp_em',
    carryingCapacity: 5,
    initialPopulation: 5,
    recovery: {
      intervalMinutes: 60,
      baseRecoveryPerInterval: 1,
      activePhaseMultiplier: 1.0,
      dormantPhaseMultiplier: 0.6,
    },
    activePhases: ['dawn', 'day', 'sunset'],
    weatherSuitability: { clear_sun: 1.0, rain: 1.15, mystic_fog: 1.1, thunderstorm: 0.75 },
    biomeSuitability: { emerald_forest: 1.0, azure_coast: 1.1, crystal_grotto: 0.95 },
  },
  {
    habitatId: 'hab_deepwood_elite_grove',
    label: 'Ancient Woods Elite Grove',
    regionId: ED,
    biomeId: 'emerald_forest',
    campId: 'camp_elite',
    carryingCapacity: 3,
    initialPopulation: 3,
    recovery: {
      intervalMinutes: 120,
      baseRecoveryPerInterval: 1,
      activePhaseMultiplier: 1.0,
      dormantPhaseMultiplier: 0.5,
    },
    activePhases: ['sunset', 'night'],
    weatherSuitability: { clear_sun: 0.85, mystic_fog: 1.2, thunderstorm: 1.0, rain: 1.0 },
    biomeSuitability: { emerald_forest: 1.0, shadow_cavern: 1.1, frost_sanctum: 0.8 },
  },
];
