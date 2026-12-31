import type { SaveSnapshot } from '../../items/ItemTypes';
import type { RegionPersistentState } from '../RegionTypes';
import { validateHabitatPopulationState } from '../ecology/HabitatValidator';
import { validateWorldEventSnapshot } from '../events/WorldEventValidator';
import { WORLD_SCHEMA_VERSION, type WorldSaveData } from './WorldSaveSchema';

export interface ValidationResult {
  readonly ok: boolean;
  readonly errors: readonly string[];
}

function isPlainObject(v: unknown): v is Record<string, unknown> {
  return Boolean(v) && typeof v === 'object' && !Array.isArray(v);
}

function isStringArray(v: unknown): v is string[] {
  return Array.isArray(v) && v.every((item) => typeof item === 'string');
}

function isBoolRecord(v: unknown): v is Record<string, boolean> {
  if (!isPlainObject(v)) return false;
  return Object.values(v).every((val) => typeof val === 'boolean');
}

export function validateRegionPersistentState(raw: unknown, expectedId?: string): ValidationResult {
  const errors: string[] = [];
  if (!isPlainObject(raw)) {
    return { ok: false, errors: ['Region state must be a plain object.'] };
  }
  const r = raw as Partial<RegionPersistentState>;
  if (typeof r.regionId !== 'string' || !r.regionId) errors.push('Missing regionId.');
  if (expectedId && r.regionId !== expectedId) errors.push(`Region ID mismatch: ${r.regionId} !== ${expectedId}.`);
  if (typeof r.regionSeed !== 'number' || !Number.isFinite(r.regionSeed) || r.regionSeed <= 0) {
    errors.push(`Invalid regionSeed for ${r.regionId ?? 'unknown'}.`);
  }
  if (typeof r.discovered !== 'boolean') errors.push('Invalid discovered flag.');
  if (!isStringArray(r.discoveredPOIs)) errors.push('Invalid discoveredPOIs.');
  if (!isStringArray(r.openedContainers)) errors.push('Invalid openedContainers.');
  if (!isStringArray(r.depletedResourceNodes)) errors.push('Invalid depletedResourceNodes.');
  if (!isStringArray(r.defeatedUniqueEnemies)) errors.push('Invalid defeatedUniqueEnemies.');
  if (!isStringArray(r.clearedEncounters)) errors.push('Invalid clearedEncounters.');
  if (!isStringArray(r.unlockedPaths)) errors.push('Invalid unlockedPaths.');
  if (!isBoolRecord(r.worldFlags)) errors.push('Invalid worldFlags.');
  return { ok: errors.length === 0, errors };
}

export function validateWorldSaveData(raw: unknown): ValidationResult {
  const errors: string[] = [];
  if (!isPlainObject(raw)) {
    return { ok: false, errors: ['WorldSaveData must be a plain object.'] };
  }
  const w = raw as Partial<WorldSaveData>;
  if (typeof w.schemaVersion !== 'number' || w.schemaVersion < 1 || w.schemaVersion > WORLD_SCHEMA_VERSION) {
    errors.push(`Unsupported WorldSaveData schemaVersion: ${String(w.schemaVersion)}.`);
  }
  if (!isPlainObject(w.metadata)) {
    errors.push('Missing metadata.');
  } else {
    if (typeof w.metadata.saveId !== 'string' || !w.metadata.saveId) errors.push('Invalid metadata.saveId.');
    if (typeof w.metadata.worldSeed !== 'number' || !Number.isFinite(w.metadata.worldSeed)) {
      errors.push('Invalid metadata.worldSeed.');
    }
  }
  if (!isPlainObject(w.world)) {
    errors.push('Missing world section.');
  } else {
    if (!isStringArray(w.world.discoveredRegionIds)) errors.push('Invalid discoveredRegionIds.');
    if (!isStringArray(w.world.unlockedRegionConnections)) errors.push('Invalid unlockedRegionConnections.');
    if (!isBoolRecord(w.world.worldFlags)) errors.push('Invalid world.worldFlags.');
  }
  if (!isPlainObject(w.playerLocation) || typeof w.playerLocation.regionId !== 'string') {
    errors.push('Invalid playerLocation.');
  }
  if (!isPlainObject(w.regions)) {
    errors.push('Missing regions map.');
  } else {
    for (const [key, val] of Object.entries(w.regions)) {
      const res = validateRegionPersistentState(val, key);
      if (!res.ok) errors.push(...res.errors.map((e) => `regions.${key}: ${e}`));
    }
  }
  if (w.clock !== undefined) {
    if (!isPlainObject(w.clock)) {
      errors.push('Invalid clock object.');
    } else {
      const c = w.clock as Record<string, unknown>;
      if (typeof c.dayIndex !== 'number' || !Number.isFinite(c.dayIndex) || c.dayIndex < 1) {
        errors.push('Invalid clock.dayIndex.');
      }
      if (typeof c.minuteOfDay !== 'number' || !Number.isFinite(c.minuteOfDay) || c.minuteOfDay < 0 || c.minuteOfDay >= 1440) {
        errors.push('Invalid clock.minuteOfDay.');
      }
      if (typeof c.totalGameMinutes !== 'number' || !Number.isFinite(c.totalGameMinutes) || c.totalGameMinutes < 0) {
        errors.push('Invalid clock.totalGameMinutes.');
      }
      if (typeof c.timeScale !== 'number' || !Number.isFinite(c.timeScale) || c.timeScale <= 0) {
        errors.push('Invalid clock.timeScale.');
      }
    }
  }
  if (w.ecology !== undefined) {
    if (!isPlainObject(w.ecology)) {
      errors.push('Invalid ecology object.');
    } else {
      for (const [habId, habState] of Object.entries(w.ecology)) {
        const res = validateHabitatPopulationState(habState, habId);
        if (!res.ok) errors.push(...res.errors.map((e) => `ecology.${habId}: ${e}`));
      }
    }
  }
  if (w.events !== undefined) {
    const evRes = validateWorldEventSnapshot(w.events);
    if (!evRes.ok) errors.push(...evRes.errors.map((e) => `events: ${e}`));
  }
  return { ok: errors.length === 0, errors };
}

export function validateSaveSnapshot(raw: unknown): ValidationResult {
  const errors: string[] = [];
  if (!isPlainObject(raw)) {
    return { ok: false, errors: ['SaveSnapshot must be an object.'] };
  }
  const s = raw as Partial<SaveSnapshot>;
  if (typeof s.version !== 'number' || s.version < 1 || s.version > WORLD_SCHEMA_VERSION) {
    errors.push(`Unsupported SaveSnapshot version: ${String(s.version)}.`);
  }
  if (typeof s.currentFloor !== 'number' || !Number.isFinite(s.currentFloor)) {
    errors.push('Missing or invalid currentFloor.');
  }
  if (!isPlainObject(s.stats)) {
    errors.push('Missing stats object.');
  }
  if (s.worldState !== undefined) {
    const wRes = validateWorldSaveData(s.worldState);
    if (!wRes.ok) errors.push(...wRes.errors);
  }
  return { ok: errors.length === 0, errors };
}
