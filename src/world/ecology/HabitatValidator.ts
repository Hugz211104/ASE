import { RegionRegistry, type RegionRegistryStore } from '../RegionRegistry';
import type { HabitatDefinition, HabitatPopulationState } from './HabitatTypes';

export interface HabitatValidationResult {
  readonly ok: boolean;
  readonly errors: readonly string[];
}

const VALID_PHASES = new Set<string>(['dawn', 'day', 'sunset', 'night']);

export function validateHabitatDefinitions(
  definitions: readonly HabitatDefinition[],
  registry: RegionRegistryStore = RegionRegistry,
): HabitatValidationResult {
  const errors: string[] = [];
  const seenIds = new Set<string>();
  const seenRegionCamps = new Set<string>();

  for (const def of definitions) {
    if (!def.habitatId || seenIds.has(def.habitatId)) {
      errors.push(`Duplicate or empty habitatId "${def.habitatId}".`);
    }
    seenIds.add(def.habitatId);

    if (!registry.get(def.regionId)) {
      errors.push(`Habitat "${def.habitatId}" references unknown region "${def.regionId}".`);
    }

    const campKey = `${def.regionId}::${def.campId}`;
    if (!def.campId || seenRegionCamps.has(campKey)) {
      errors.push(`Duplicate or empty camp binding "${campKey}" on habitat "${def.habitatId}".`);
    }
    seenRegionCamps.add(campKey);

    if (!Number.isInteger(def.carryingCapacity) || def.carryingCapacity < 1) {
      errors.push(`Habitat "${def.habitatId}" carryingCapacity must be an integer >= 1.`);
    }
    if (
      !Number.isInteger(def.initialPopulation) ||
      def.initialPopulation < 0 ||
      def.initialPopulation > def.carryingCapacity
    ) {
      errors.push(`Habitat "${def.habitatId}" initialPopulation (${def.initialPopulation}) out of bounds [0, ${def.carryingCapacity}].`);
    }
    if (!Number.isInteger(def.recovery.intervalMinutes) || def.recovery.intervalMinutes < 1) {
      errors.push(`Habitat "${def.habitatId}" recovery.intervalMinutes must be an integer >= 1.`);
    }
    if (!Number.isFinite(def.recovery.baseRecoveryPerInterval) || def.recovery.baseRecoveryPerInterval < 0) {
      errors.push(`Habitat "${def.habitatId}" recovery.baseRecoveryPerInterval must be >= 0.`);
    }
    if (def.activePhases.length === 0 || def.activePhases.some((p) => !VALID_PHASES.has(p))) {
      errors.push(`Habitat "${def.habitatId}" has invalid activePhases.`);
    }
  }

  return { ok: errors.length === 0, errors };
}

export function validateHabitatPopulationState(raw: unknown, expectedId?: string): HabitatValidationResult {
  const errors: string[] = [];
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { ok: false, errors: ['HabitatPopulationState must be a plain object.'] };
  }
  const st = raw as Partial<HabitatPopulationState>;
  if (typeof st.habitatId !== 'string' || !st.habitatId) errors.push('Missing habitatId.');
  if (expectedId && st.habitatId !== expectedId) errors.push(`Habitat ID mismatch: ${st.habitatId} !== ${expectedId}.`);
  if (typeof st.regionId !== 'string' || !st.regionId) errors.push('Missing regionId.');
  if (typeof st.campId !== 'string' || !st.campId) errors.push('Missing campId.');
  if (typeof st.carryingCapacity !== 'number' || !Number.isInteger(st.carryingCapacity) || st.carryingCapacity < 1) {
    errors.push('Invalid carryingCapacity.');
  }
  if (
    typeof st.population !== 'number' ||
    !Number.isInteger(st.population) ||
    st.population < 0 ||
    (typeof st.carryingCapacity === 'number' && st.population > st.carryingCapacity)
  ) {
    errors.push(`Invalid population (${String(st.population)}) for carryingCapacity (${String(st.carryingCapacity)}).`);
  }
  if (typeof st.lastSimulatedGameMinute !== 'number' || !Number.isFinite(st.lastSimulatedGameMinute) || st.lastSimulatedGameMinute < 0) {
    errors.push('Invalid lastSimulatedGameMinute.');
  }
  if (typeof st.recoveryProgressBp !== 'number' || !Number.isFinite(st.recoveryProgressBp) || st.recoveryProgressBp < 0) {
    errors.push('Invalid recoveryProgressBp.');
  }
  if (typeof st.activePhase !== 'string' || !VALID_PHASES.has(st.activePhase)) {
    errors.push('Invalid activePhase.');
  }
  return { ok: errors.length === 0, errors };
}
