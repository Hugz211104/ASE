import type { SaveSnapshot } from '../../items/ItemTypes';
import { RegionRegistry } from '../RegionRegistry';
import { REGION_IDS } from '../RegionTypes';
import { createInitialClockState } from '../WorldClock';
import { createInitialWorldEventSnapshot } from '../events/WorldEventManager';
import {
  WORLD_SCHEMA_VERSION,
  createInitialEcologySnapshot,
  createInitialWorldSaveData,
  type WorldSaveData,
} from './WorldSaveSchema';
import { validateSaveSnapshot, validateWorldSaveData } from './WorldSaveValidator';

export interface MigrationResult {
  readonly status: 'ok' | 'migrated' | 'corrupt' | 'unsupported_version';
  readonly snapshot: SaveSnapshot | null;
  readonly migratedFromVersion?: number;
  readonly error?: string;
}

function dedupe(list: readonly string[]): string[] {
  return Array.from(new Set(list));
}

function deriveLegacyWorldSeed(snap: Partial<SaveSnapshot>): number {
  const basis =
    (Number(snap.stats?.totalKills) || 0) * 31 +
    (Number(snap.maxUnlockedFloor) || 1) * 997 +
    (Number(snap.level) || 1) * 131 +
    6001;
  return (basis >>> 0) || 6001;
}

/**
 * Pure, idempotent migration from legacy SaveSnapshot v1 / v2 -> v3 (Persistent World).
 * Preserves 100% of existing player progression, gear, materials, skills, talents & openedChests.
 */
export function migrateSaveSnapshot(raw: unknown, now = Date.now()): MigrationResult {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { status: 'corrupt', snapshot: null, error: 'Save payload is not an object.' };
  }

  const parsed = raw as Partial<SaveSnapshot>;
  if (typeof parsed.version !== 'number' || !Number.isFinite(parsed.version) || parsed.version < 1) {
    return { status: 'corrupt', snapshot: null, error: 'Missing or invalid save version.' };
  }
  if (parsed.version > WORLD_SCHEMA_VERSION) {
    return {
      status: 'unsupported_version',
      snapshot: null,
      error: `Save version ${parsed.version} is newer than supported v${WORLD_SCHEMA_VERSION}.`,
    };
  }

  // Already current version (v6) with valid worldState, clock, ecology & events -> idempotent pass-through
  if (
    parsed.version === WORLD_SCHEMA_VERSION &&
    parsed.worldState &&
    parsed.worldState.clock &&
    parsed.worldState.ecology &&
    parsed.worldState.events
  ) {
    const check = validateSaveSnapshot(parsed);
    if (!check.ok) {
      return { status: 'corrupt', snapshot: null, error: check.errors.join(' ') };
    }
    return { status: 'ok', snapshot: parsed as SaveSnapshot };
  }

  // Migrate v3 / v4 / v5 -> v6 cleanly while preserving 100% of existing worldState, regions, worldSeed, clock & ecology
  if ((parsed.version === 3 || parsed.version === 4 || parsed.version === 5) && parsed.worldState) {
    const prevCheck = validateSaveSnapshot(parsed);
    if (!prevCheck.ok) {
      return { status: 'corrupt', snapshot: null, error: prevCheck.errors.join(' ') };
    }
    const clock = parsed.worldState.clock ?? createInitialClockState(now);
    const upgradedWorld: WorldSaveData = {
      ...parsed.worldState,
      schemaVersion: WORLD_SCHEMA_VERSION,
      clock,
      ecology: parsed.worldState.ecology ?? createInitialEcologySnapshot(clock.totalGameMinutes),
      events: parsed.worldState.events ?? createInitialWorldEventSnapshot(clock.totalGameMinutes),
    };
    return {
      status: 'migrated',
      migratedFromVersion: parsed.version,
      snapshot: {
        ...(parsed as SaveSnapshot),
        version: WORLD_SCHEMA_VERSION,
        worldState: upgradedWorld,
      },
    };
  }

  // Validate required legacy fields before migrating
  if (typeof parsed.currentFloor !== 'number' || !parsed.stats || typeof parsed.stats !== 'object') {
    return { status: 'corrupt', snapshot: null, error: 'Legacy save is missing core progression fields.' };
  }

  const fromVersion = parsed.version;
  const worldSeed = deriveLegacyWorldSeed(parsed);
  const world: WorldSaveData = createInitialWorldSaveData(worldSeed, now);
  world.progression.maxUnlockedFloor = Math.max(1, Number(parsed.maxUnlockedFloor) || 1);

  // Preserve legacy openedChests ("floor:tx,ty") into persistent Region containers
  const legacyChests = Array.isArray(parsed.openedChests) ? parsed.openedChests : [];
  const deepwoodContainers: string[] = [];
  for (const entry of legacyChests) {
    if (typeof entry !== 'string') continue;
    const [floorStr, coords] = entry.split(':');
    if (floorStr === '1' && coords) {
      deepwoodContainers.push(`chest:${coords}`);
    }
  }
  if (deepwoodContainers.length > 0) {
    world.regions[REGION_IDS.emeraldDeepwood].openedContainers = dedupe(deepwoodContainers);
    world.regions[REGION_IDS.emeraldDeepwood].discovered = true;
    world.world.discoveredRegionIds = dedupe([...world.world.discoveredRegionIds, REGION_IDS.emeraldDeepwood]);
  }

  // Normalize any legacy region alias if a partial worldState already existed
  if (parsed.worldState && typeof parsed.worldState === 'object') {
    const partial = parsed.worldState as Partial<WorldSaveData>;
    const resolvedLoc = partial.playerLocation?.regionId
      ? RegionRegistry.resolveRegionId(partial.playerLocation.regionId)
      : null;
    if (resolvedLoc) {
      world.playerLocation.regionId = resolvedLoc;
    }
  }

  const worldCheck = validateWorldSaveData(world);
  if (!worldCheck.ok) {
    return { status: 'corrupt', snapshot: null, error: worldCheck.errors.join(' ') };
  }

  const migrated: SaveSnapshot = {
    ...(parsed as SaveSnapshot),
    version: WORLD_SCHEMA_VERSION,
    worldState: world,
  };

  return {
    status: 'migrated',
    snapshot: migrated,
    migratedFromVersion: fromVersion,
  };
}
