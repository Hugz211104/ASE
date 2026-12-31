import type { TileCoord } from '../../config/constants';
import type { BiomeId, WeatherType } from '../../config/environmentConfig';
import type { DayPhase } from '../WorldClock';
import type { HabitatSimulationManager } from '../ecology/HabitatSimulationManager';

export type WorldEventType =
  | 'monster_migration'
  | 'resource_bloom'
  | 'arcane_fog'
  | 'elite_hunt';

export type WorldEventState =
  | 'SCHEDULED'
  | 'ACTIVE'
  | 'COMPLETED'
  | 'EXPIRED'
  | 'CANCELLED';

export interface WorldEventSchedule {
  readonly allowedPhases: readonly DayPhase[];
  readonly durationMinutes: number;
  readonly cooldownMinutes: number;
  readonly minWeight: number;
}

export interface WorldEventEffect {
  readonly kind: WorldEventType;
  /** For arcane_fog: temporary weather override */
  readonly weatherOverride?: WeatherType;
  /** For resource_bloom: deterministic bonus harvest nodes */
  readonly bloomNodes?: ReadonlyArray<{
    readonly nodeId: string;
    readonly kind: 'ore' | 'herb';
    readonly tx: number;
    readonly ty: number;
  }>;
  /** For monster_migration: compatible camp pairs within the same region */
  readonly migrationPairs?: ReadonlyArray<readonly [string, string]>;
  /** For elite_hunt: target campId reusing existing elite camp definition */
  readonly eliteCampId?: string;
}

export interface WorldEventDefinition {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly type: WorldEventType;
  readonly regionId: string;
  readonly allowedBiomes: readonly BiomeId[];
  readonly requiresDiscoveredRegion: boolean;
  readonly schedule: WorldEventSchedule;
  readonly effect: WorldEventEffect;
}

export interface WorldEventPayload {
  /** Migration result recorded atomically on activation */
  migration?: {
    sourceCampId: string;
    targetCampId: string;
    movedCount: number;
    applied: boolean;
  };
  /** Collected bloom node IDs (stable IDs, prevents duplicate collection) */
  collectedBloomNodeIds?: string[];
  /** Arcane Fog weather override state */
  arcaneFogWeather?: WeatherType;
  /** Elite Hunt target camp & completion flag */
  eliteHunt?: {
    campId: string;
    defeated: boolean;
  };
}

export interface WorldEventInstance {
  readonly instanceId: string;
  readonly definitionId: string;
  readonly regionId: string;
  readonly type: WorldEventType;
  state: WorldEventState;
  readonly scheduledStartMinute: number;
  actualStartMinute: number | null;
  readonly endMinute: number;
  readonly seed: number;
  payload: WorldEventPayload;
  readonly createdWorldDay: number;
  lastProcessedGameMinute: number;
}

export interface WorldEventSnapshot {
  lastProcessedGameMinute: number;
  schedulerCursorMinute: number;
  eventSequenceByRegion: Record<string, number>;
  lastCompletedMinuteByDef: Record<string, number>;
  instances: WorldEventInstance[];
  completedEventIds: string[];
}

export interface WorldEventContext {
  readonly worldSeed: number;
  readonly ecology: HabitatSimulationManager;
  readonly isRegionDiscovered: (regionId: string) => boolean;
  readonly getRegionBiome: (regionId: string) => BiomeId;
}

export interface WorldEventNotification {
  readonly kind: 'activated' | 'completed' | 'expired' | 'cancelled';
  readonly instance: WorldEventInstance;
  readonly definition: WorldEventDefinition;
}

export interface ActiveBloomNode {
  readonly eventInstanceId: string;
  readonly nodeId: string;
  readonly kind: 'ore' | 'herb';
  readonly coord: TileCoord;
}
