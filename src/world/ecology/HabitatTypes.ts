import type { BiomeId, WeatherType } from '../../config/environmentConfig';
import type { DayPhase } from '../WorldClock';

export type HabitatActivityPhase = DayPhase;

export interface HabitatEnvironmentState {
  readonly biomeId: BiomeId;
  readonly weather: WeatherType;
  readonly phase: DayPhase;
}

export interface HabitatRecoveryConfig {
  /** Fixed simulation interval in integer game minutes (default: 60 = 1 in-game hour) */
  readonly intervalMinutes: number;
  /** Base population recovered per interval under ideal conditions */
  readonly baseRecoveryPerInterval: number;
  /** Multiplier applied when current phase is in activePhases */
  readonly activePhaseMultiplier: number;
  /** Multiplier applied when current phase is outside activePhases */
  readonly dormantPhaseMultiplier: number;
}

export interface HabitatDefinition {
  readonly habitatId: string;
  readonly label: string;
  readonly regionId: string;
  readonly biomeId: BiomeId;
  readonly campId: string;
  readonly carryingCapacity: number;
  readonly initialPopulation: number;
  readonly recovery: HabitatRecoveryConfig;
  readonly activePhases: readonly HabitatActivityPhase[];
  /** Weather suitability multipliers (default 1.0 if omitted) */
  readonly weatherSuitability: Partial<Record<WeatherType, number>>;
  /** Biome suitability multipliers (default 1.0 for native biome) */
  readonly biomeSuitability: Partial<Record<BiomeId, number>>;
}

export interface HabitatPopulationState {
  habitatId: string;
  regionId: string;
  campId: string;
  population: number;
  carryingCapacity: number;
  /** Accumulated fractional recovery progress in basis points (0..999) for deterministic integer stepping */
  recoveryProgressBp: number;
  lastSimulatedGameMinute: number;
  activePhase: HabitatActivityPhase;
  suitabilityScore: number;
}

export type EcologySnapshot = Record<string, HabitatPopulationState>;
