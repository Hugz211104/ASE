import { REGION_IDS, type RegionPersistentState } from '../RegionTypes';
import { deriveRegionSeed } from '../RegionRegistry';
import { DEFAULT_START_MINUTE, createInitialClockState, resolveDayPhase, type WorldClockState } from '../WorldClock';
import { DEFAULT_HABITAT_DEFINITIONS } from '../ecology/HabitatDefinitions';
import type { EcologySnapshot } from '../ecology/HabitatTypes';
import { createInitialWorldEventSnapshot } from '../events/WorldEventManager';
import type { WorldEventSnapshot } from '../events/WorldEventTypes';

export const WORLD_SCHEMA_VERSION = 6;

export interface WorldSaveMetadata {
  saveId: string;
  worldSeed: number;
  createdAt: number;
  updatedAt: number;
  lastPlayedAt: number;
}

export interface WorldProgressionState {
  maxUnlockedFloor: number;
  totalDiscoveries: number;
  totalUniqueDefeats: number;
}

export interface WorldSaveData {
  schemaVersion: number;
  metadata: WorldSaveMetadata;
  world: {
    discoveredRegionIds: string[];
    unlockedRegionConnections: string[];
    worldFlags: Record<string, boolean>;
  };
  playerLocation: {
    regionId: string;
    x: number;
    y: number;
  };
  regions: Record<string, RegionPersistentState>;
  progression: WorldProgressionState;
  clock?: WorldClockState;
  ecology?: EcologySnapshot;
  events?: WorldEventSnapshot;
}

export function createInitialEcologySnapshot(currentTotalGameMinutes = DEFAULT_START_MINUTE): EcologySnapshot {
  const safeMinute = Math.max(0, Math.floor(currentTotalGameMinutes));
  const phase = resolveDayPhase(safeMinute);
  const out: EcologySnapshot = {};
  for (const def of DEFAULT_HABITAT_DEFINITIONS) {
    out[def.habitatId] = {
      habitatId: def.habitatId,
      regionId: def.regionId,
      campId: def.campId,
      population: def.initialPopulation,
      carryingCapacity: def.carryingCapacity,
      recoveryProgressBp: 0,
      lastSimulatedGameMinute: safeMinute,
      activePhase: phase,
      suitabilityScore: 1,
    };
  }
  return out;
}

export function createEmptyRegionState(
  regionId: string,
  worldSeed: number,
  discovered = false,
): RegionPersistentState {
  return {
    regionId,
    regionSeed: deriveRegionSeed(worldSeed, regionId),
    discovered,
    discoveredPOIs: [],
    openedContainers: [],
    depletedResourceNodes: [],
    defeatedUniqueEnemies: [],
    clearedEncounters: [],
    unlockedPaths: [],
    worldFlags: {},
  };
}

export function createInitialWorldSaveData(worldSeed: number, now = Date.now()): WorldSaveData {
  const safeSeed = (Math.trunc(worldSeed) >>> 0) || 1337;
  return {
    schemaVersion: WORLD_SCHEMA_VERSION,
    metadata: {
      saveId: `world_${safeSeed}_${now}`,
      worldSeed: safeSeed,
      createdAt: now,
      updatedAt: now,
      lastPlayedAt: now,
    },
    world: {
      discoveredRegionIds: [REGION_IDS.havenfall],
      unlockedRegionConnections: ['havenfall:emerald_deepwood'],
      worldFlags: {},
    },
    playerLocation: {
      regionId: REGION_IDS.havenfall,
      x: 496,
      y: 464,
    },
    regions: {
      [REGION_IDS.havenfall]: createEmptyRegionState(REGION_IDS.havenfall, safeSeed, true),
      [REGION_IDS.emeraldDeepwood]: createEmptyRegionState(REGION_IDS.emeraldDeepwood, safeSeed, false),
    },
    progression: {
      maxUnlockedFloor: 1,
      totalDiscoveries: 1,
      totalUniqueDefeats: 0,
    },
    clock: createInitialClockState(now),
    ecology: createInitialEcologySnapshot(DEFAULT_START_MINUTE),
    events: createInitialWorldEventSnapshot(DEFAULT_START_MINUTE),
  };
}
