import { DEEPWOOD_AREAS } from '../config/emeraldDeepwoodLayout';
import { HAVENFALL_DISTRICTS } from '../config/havenfallLayout';
import { WORLD_CONFIG } from '../config/worldConfig';
import { REGION_IDS, type RegionDefinition } from './RegionTypes';

/**
 * Deterministic 32-bit FNV-1a hash deriving a stable non-zero Region seed
 * from (worldSeed, stableRegionId). Identical inputs always yield identical output.
 */
export function deriveRegionSeed(worldSeed: number, regionId: string): number {
  const input = `${Math.trunc(worldSeed) >>> 0}::${regionId}`;
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash === 0 ? 1 : hash;
}

const LEGACY_REGION_ALIASES: Readonly<Record<string, string>> = {
  TOWN: REGION_IDS.havenfall,
  town: REGION_IDS.havenfall,
  havenfall_town: REGION_IDS.havenfall,
  FIELD_1: REGION_IDS.emeraldDeepwood,
  field_1: REGION_IDS.emeraldDeepwood,
  emerald_forest: REGION_IDS.emeraldDeepwood,
};

export const DEFAULT_REGIONS: readonly RegionDefinition[] = [
  {
    id: REGION_IDS.havenfall,
    name: 'Havenfall',
    zone: 'TOWN',
    floor: 1,
    biome: 'emerald_forest',
    cols: WORLD_CONFIG.town.cols,
    rows: WORLD_CONFIG.town.rows,
    recommendedLevel: 1,
    defaultSeedSalt: 'havenfall_v1',
    neighborRegionIds: [REGION_IDS.emeraldDeepwood],
    entryPoints: [
      { id: 'center', tx: WORLD_CONFIG.town.spawnCenter.tx, ty: WORLD_CONFIG.town.spawnCenter.ty },
      {
        id: 'north_gate',
        tx: WORLD_CONFIG.town.spawnFromNorth.tx,
        ty: WORLD_CONFIG.town.spawnFromNorth.ty,
        targetRegionId: REGION_IDS.emeraldDeepwood,
      },
    ],
    pois: HAVENFALL_DISTRICTS.map((d) => ({
      id: `havenfall:${d.id}`,
      name: d.name,
      tx: d.tx,
      ty: d.ty,
      discoveryRadiusTiles: 4,
    })),
    mapGenerator: 'handcrafted_town',
  },
  {
    id: REGION_IDS.emeraldDeepwood,
    name: 'Emerald Deepwood',
    zone: 'FIELD',
    floor: 1,
    biome: 'emerald_forest',
    cols: WORLD_CONFIG.field.cols,
    rows: WORLD_CONFIG.field.rows,
    recommendedLevel: 1,
    defaultSeedSalt: 'emerald_deepwood_v1',
    neighborRegionIds: [REGION_IDS.havenfall],
    entryPoints: [
      {
        id: 'south_gate',
        tx: WORLD_CONFIG.field.southGate.tx,
        ty: WORLD_CONFIG.field.southGate.ty,
        targetRegionId: REGION_IDS.havenfall,
      },
      {
        id: 'north_boss_gate',
        tx: WORLD_CONFIG.field.northBossGate.tx,
        ty: WORLD_CONFIG.field.northBossGate.ty,
      },
    ],
    pois: DEEPWOOD_AREAS.map((a) => ({
      id: `deepwood:${a.id}`,
      name: a.name,
      tx: a.center.x,
      ty: a.center.y,
      discoveryRadiusTiles: a.radiusTiles,
    })),
    mapGenerator: 'hybrid_emerald_deepwood',
  },
];

export class RegionRegistryStore {
  private readonly definitions = new Map<string, RegionDefinition>();
  private readonly aliases = new Map<string, string>(Object.entries(LEGACY_REGION_ALIASES));

  constructor(initialRegions: readonly RegionDefinition[] = DEFAULT_REGIONS) {
    for (const def of initialRegions) {
      this.register(def, false);
    }
    this.validateConnections();
  }

  register(def: RegionDefinition, validateNeighborsNow = true): void {
    if (!def.id || !/^[a-z0-9_]+$/.test(def.id)) {
      throw new Error(`Invalid Region ID "${def.id}": must be lowercase snake_case.`);
    }
    if (this.definitions.has(def.id)) {
      throw new Error(`Duplicate Region ID "${def.id}".`);
    }
    if (def.cols <= 0 || def.rows <= 0) {
      throw new Error(`Invalid Region dimensions for "${def.id}": ${def.cols}x${def.rows}.`);
    }
    if (def.entryPoints.length === 0) {
      throw new Error(`Region "${def.id}" must define at least one entry point.`);
    }
    for (const ep of def.entryPoints) {
      if (!ep.id || ep.tx < 0 || ep.ty < 0 || ep.tx >= def.cols || ep.ty >= def.rows) {
        throw new Error(
          `Invalid entry point "${ep.id}" (${ep.tx},${ep.ty}) in Region "${def.id}" (${def.cols}x${def.rows}).`,
        );
      }
    }
    this.definitions.set(def.id, def);
    if (validateNeighborsNow) {
      this.validateConnections();
    }
  }

  validateConnections(): void {
    for (const def of this.definitions.values()) {
      for (const neighborId of def.neighborRegionIds) {
        if (!this.definitions.has(neighborId)) {
          throw new Error(`Region "${def.id}" references unknown neighbor "${neighborId}".`);
        }
      }
      for (const ep of def.entryPoints) {
        if (ep.targetRegionId && !this.definitions.has(ep.targetRegionId)) {
          throw new Error(
            `Entry point "${ep.id}" in Region "${def.id}" references unknown target "${ep.targetRegionId}".`,
          );
        }
      }
    }
  }

  resolveRegionId(idOrAlias: string): string | null {
    if (this.definitions.has(idOrAlias)) return idOrAlias;
    const mapped = this.aliases.get(idOrAlias);
    return mapped && this.definitions.has(mapped) ? mapped : null;
  }

  resolveZoneToRegionId(zone: string, floor: number): string | null {
    if (zone === 'TOWN') return REGION_IDS.havenfall;
    if (zone === 'FIELD' && floor === 1) return REGION_IDS.emeraldDeepwood;
    return this.resolveRegionId(`${zone}_${floor}`);
  }

  has(id: string): boolean {
    return this.definitions.has(id);
  }

  get(id: string): RegionDefinition | undefined {
    const resolved = this.resolveRegionId(id);
    return resolved ? this.definitions.get(resolved) : undefined;
  }

  getAll(): readonly RegionDefinition[] {
    return Array.from(this.definitions.values());
  }
}

export const RegionRegistry = new RegionRegistryStore();
