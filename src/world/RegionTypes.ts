import type { ZoneId } from '../config/constants';
import type { BiomeId } from '../config/environmentConfig';

export const REGION_IDS = {
  havenfall: 'havenfall',
  emeraldDeepwood: 'emerald_deepwood',
} as const;

export type KnownRegionId = (typeof REGION_IDS)[keyof typeof REGION_IDS];

export interface RegionEntryPoint {
  readonly id: string;
  readonly tx: number;
  readonly ty: number;
  readonly targetRegionId?: string;
}

export interface RegionPoiDefinition {
  readonly id: string;
  readonly name: string;
  readonly tx: number;
  readonly ty: number;
  readonly discoveryRadiusTiles: number;
}

export interface RegionDefinition {
  readonly id: string;
  readonly name: string;
  readonly zone: ZoneId;
  readonly floor: number;
  readonly biome: BiomeId;
  readonly cols: number;
  readonly rows: number;
  readonly recommendedLevel: number;
  readonly defaultSeedSalt: string;
  readonly neighborRegionIds: readonly string[];
  readonly entryPoints: readonly RegionEntryPoint[];
  readonly pois: readonly RegionPoiDefinition[];
  readonly mapGenerator: 'handcrafted_town' | 'hybrid_emerald_deepwood' | 'procedural_field';
}

export interface RegionPersistentState {
  regionId: string;
  regionSeed: number;
  discovered: boolean;
  discoveredPOIs: string[];
  openedContainers: string[];
  depletedResourceNodes: string[];
  defeatedUniqueEnemies: string[];
  clearedEncounters: string[];
  unlockedPaths: string[];
  worldFlags: Record<string, boolean>;
}

export type RegionStatePatch = Partial<
  Pick<
    RegionPersistentState,
    | 'discovered'
    | 'discoveredPOIs'
    | 'openedContainers'
    | 'depletedResourceNodes'
    | 'defeatedUniqueEnemies'
    | 'clearedEncounters'
    | 'unlockedPaths'
    | 'worldFlags'
  >
>;
