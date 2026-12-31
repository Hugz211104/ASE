import { RegionRegistry, type RegionRegistryStore } from '../RegionRegistry';
import type {
  WorldEventDefinition,
  WorldEventInstance,
  WorldEventSnapshot,
  WorldEventState,
} from './WorldEventTypes';

export interface EventValidationResult {
  readonly ok: boolean;
  readonly errors: readonly string[];
}

const VALID_STATES = new Set<WorldEventState>(['SCHEDULED', 'ACTIVE', 'COMPLETED', 'EXPIRED', 'CANCELLED']);
const VALID_TYPES = new Set<string>(['monster_migration', 'resource_bloom', 'arcane_fog', 'elite_hunt']);

const ALLOWED_TRANSITIONS: Readonly<Record<WorldEventState, readonly WorldEventState[]>> = {
  SCHEDULED: ['ACTIVE', 'CANCELLED'],
  ACTIVE: ['COMPLETED', 'EXPIRED'],
  COMPLETED: [],
  EXPIRED: [],
  CANCELLED: [],
};

export function canTransitionEventState(from: WorldEventState, to: WorldEventState): boolean {
  return ALLOWED_TRANSITIONS[from].includes(to);
}

export function validateEventDefinitions(
  definitions: readonly WorldEventDefinition[],
  registry: RegionRegistryStore = RegionRegistry,
): EventValidationResult {
  const errors: string[] = [];
  const seen = new Set<string>();

  for (const d of definitions) {
    if (!d.id || seen.has(d.id)) errors.push(`Duplicate or empty event definition id "${d.id}".`);
    seen.add(d.id);
    if (!VALID_TYPES.has(d.type)) errors.push(`Invalid event type "${d.type}" on "${d.id}".`);
    const region = registry.get(d.regionId);
    if (!region) {
      errors.push(`Event "${d.id}" references unknown region "${d.regionId}".`);
    } else if (region.zone === 'BOSS_ARENA') {
      errors.push(`Event "${d.id}" must target an overworld region, not dungeon "${d.regionId}".`);
    }
    if (!Number.isInteger(d.schedule.durationMinutes) || d.schedule.durationMinutes <= 0) {
      errors.push(`Event "${d.id}" durationMinutes must be > 0.`);
    }
    if (!Number.isInteger(d.schedule.cooldownMinutes) || d.schedule.cooldownMinutes < 0) {
      errors.push(`Event "${d.id}" cooldownMinutes must be >= 0.`);
    }
    if (d.schedule.allowedPhases.length === 0) {
      errors.push(`Event "${d.id}" must specify at least one allowedPhase.`);
    }
  }
  return { ok: errors.length === 0, errors };
}

export function validateEventInstance(raw: unknown): EventValidationResult {
  const errors: string[] = [];
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { ok: false, errors: ['Event instance must be an object.'] };
  }
  const e = raw as Partial<WorldEventInstance>;
  if (typeof e.instanceId !== 'string' || !e.instanceId) errors.push('Missing instanceId.');
  if (typeof e.definitionId !== 'string' || !e.definitionId) errors.push('Missing definitionId.');
  if (typeof e.regionId !== 'string' || !e.regionId) errors.push('Missing regionId.');
  if (typeof e.type !== 'string' || !VALID_TYPES.has(e.type)) errors.push(`Invalid type "${String(e.type)}".`);
  if (typeof e.state !== 'string' || !VALID_STATES.has(e.state as WorldEventState)) {
    errors.push(`Invalid state "${String(e.state)}".`);
  }
  if (typeof e.scheduledStartMinute !== 'number' || !Number.isFinite(e.scheduledStartMinute) || e.scheduledStartMinute < 0) {
    errors.push('Invalid scheduledStartMinute.');
  }
  if (typeof e.endMinute !== 'number' || !Number.isFinite(e.endMinute) || (typeof e.scheduledStartMinute === 'number' && e.endMinute <= e.scheduledStartMinute)) {
    errors.push('Invalid endMinute.');
  }
  if (typeof e.seed !== 'number' || !Number.isFinite(e.seed) || e.seed <= 0) errors.push('Invalid seed.');
  if (typeof e.createdWorldDay !== 'number' || !Number.isInteger(e.createdWorldDay) || e.createdWorldDay < 1) {
    errors.push('Invalid createdWorldDay.');
  }
  if (typeof e.lastProcessedGameMinute !== 'number' || !Number.isFinite(e.lastProcessedGameMinute) || e.lastProcessedGameMinute < 0) {
    errors.push('Invalid lastProcessedGameMinute.');
  }
  if (!e.payload || typeof e.payload !== 'object' || Array.isArray(e.payload)) errors.push('Invalid payload.');
  return { ok: errors.length === 0, errors };
}

export function validateWorldEventSnapshot(raw: unknown): EventValidationResult {
  const errors: string[] = [];
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { ok: false, errors: ['WorldEventSnapshot must be a plain object.'] };
  }
  const s = raw as Partial<WorldEventSnapshot>;
  if (typeof s.lastProcessedGameMinute !== 'number' || !Number.isFinite(s.lastProcessedGameMinute) || s.lastProcessedGameMinute < 0) {
    errors.push('Invalid lastProcessedGameMinute.');
  }
  if (typeof s.schedulerCursorMinute !== 'number' || !Number.isFinite(s.schedulerCursorMinute) || s.schedulerCursorMinute < 0) {
    errors.push('Invalid schedulerCursorMinute.');
  }
  if (!Array.isArray(s.instances)) {
    errors.push('Missing instances array.');
  } else {
    const seen = new Set<string>();
    for (const inst of s.instances) {
      const r = validateEventInstance(inst);
      if (!r.ok) errors.push(...r.errors);
      const id = (inst as Partial<WorldEventInstance>).instanceId;
      if (id) {
        if (seen.has(id)) errors.push(`Duplicate event instanceId "${id}".`);
        seen.add(id);
      }
    }
  }
  if (!Array.isArray(s.completedEventIds)) errors.push('Missing completedEventIds array.');
  return { ok: errors.length === 0, errors };
}
