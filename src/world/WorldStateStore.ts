import { RegionRegistry, type RegionRegistryStore } from './RegionRegistry';
import type { RegionPersistentState, RegionStatePatch } from './RegionTypes';
import {
  createEmptyRegionState,
  createInitialWorldSaveData,
  type WorldSaveData,
} from './persistence/WorldSaveSchema';
import { validateWorldSaveData } from './persistence/WorldSaveValidator';

export interface WorldStateChangeEvent {
  readonly kind:
    | 'world_created'
    | 'world_hydrated'
    | 'region_discovered'
    | 'poi_discovered'
    | 'container_opened'
    | 'resource_depleted'
    | 'unique_enemy_defeated'
    | 'encounter_cleared'
    | 'path_unlocked'
    | 'connection_unlocked'
    | 'flag_changed'
    | 'player_moved'
    | 'region_updated';
  readonly regionId?: string;
  readonly entityId?: string;
}

type ChangeListener = (event: WorldStateChangeEvent) => void;

function cloneDeep<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

function appendUnique(arr: string[], id: string): boolean {
  if (!id || arr.includes(id)) return false;
  arr.push(id);
  return true;
}

/**
 * Authoritative in-memory store for persistent World State (Phaser-free).
 * Guarantees deep-cloned snapshots, stable ID deduplication, and Region validation.
 */
export class WorldStateStore {
  private state: WorldSaveData | null = null;
  private dirty = false;
  private readonly listeners = new Set<ChangeListener>();

  constructor(private readonly registry: RegionRegistryStore = RegionRegistry) {}

  get isInitialized(): boolean { return this.state !== null; }
  get isDirty(): boolean { return this.dirty; }
  clearDirty(): void { this.dirty = false; }

  subscribe(listener: ChangeListener): () => void {
    this.listeners.add(listener);
    return () => { this.listeners.delete(listener); };
  }

  private emit(event: WorldStateChangeEvent): void {
    for (const listener of this.listeners) {
      listener(event);
    }
  }

  private requireState(): WorldSaveData {
    if (!this.state) throw new Error('WorldStateStore is not initialized.');
    return this.state;
  }

  private requireValidRegionId(regionId: string): string {
    const resolved = this.registry.resolveRegionId(regionId);
    if (!resolved) {
      throw new Error(`Unknown Region ID "${regionId}".`);
    }
    return resolved;
  }

  private ensureRegionEntry(regionId: string): RegionPersistentState {
    const state = this.requireState();
    const resolved = this.requireValidRegionId(regionId);
    if (!state.regions[resolved]) {
      state.regions[resolved] = createEmptyRegionState(resolved, state.metadata.worldSeed, false);
    }
    return state.regions[resolved];
  }

  private touch(): void {
    if (!this.state) return;
    const now = Date.now();
    this.state.metadata.updatedAt = now;
    this.state.metadata.lastPlayedAt = now;
    this.dirty = true;
  }

  createNewWorld(seed = Date.now()): WorldSaveData {
    this.state = createInitialWorldSaveData(seed);
    this.dirty = true;
    this.emit({ kind: 'world_created' });
    return this.getWorldSnapshot();
  }

  hydrateFromSave(data: WorldSaveData): void {
    const res = validateWorldSaveData(data);
    if (!res.ok) {
      throw new Error(`Cannot hydrate invalid WorldSaveData: ${res.errors.join(' ')}`);
    }
    this.state = cloneDeep(data);
    this.dirty = false;
    this.emit({ kind: 'world_hydrated' });
  }

  getWorldSnapshot(): WorldSaveData {
    return cloneDeep(this.requireState());
  }

  getRegionState(regionId: string): RegionPersistentState {
    return cloneDeep(this.ensureRegionEntry(regionId));
  }

  updateRegionState(regionId: string, patch: RegionStatePatch): boolean {
    const reg = this.ensureRegionEntry(regionId);
    let changed = false;
    if (patch.discovered !== undefined && patch.discovered !== reg.discovered) {
      reg.discovered = patch.discovered;
      changed = true;
    }
    const mergeList = (target: string[], incoming?: string[]): void => {
      if (!incoming) return;
      for (const id of incoming) {
        if (appendUnique(target, id)) changed = true;
      }
    };
    mergeList(reg.discoveredPOIs, patch.discoveredPOIs);
    mergeList(reg.openedContainers, patch.openedContainers);
    mergeList(reg.depletedResourceNodes, patch.depletedResourceNodes);
    mergeList(reg.defeatedUniqueEnemies, patch.defeatedUniqueEnemies);
    mergeList(reg.clearedEncounters, patch.clearedEncounters);
    mergeList(reg.unlockedPaths, patch.unlockedPaths);
    if (patch.worldFlags) {
      for (const [k, v] of Object.entries(patch.worldFlags)) {
        if (reg.worldFlags[k] !== v) {
          reg.worldFlags[k] = v;
          changed = true;
        }
      }
    }
    if (changed) {
      this.touch();
      this.emit({ kind: 'region_updated', regionId: reg.regionId });
    }
    return changed;
  }

  markRegionDiscovered(regionId: string): boolean {
    const state = this.requireState();
    const reg = this.ensureRegionEntry(regionId);
    const addedGlobal = appendUnique(state.world.discoveredRegionIds, reg.regionId);
    const changed = !reg.discovered || addedGlobal;
    if (!changed) return false;
    reg.discovered = true;
    state.progression.totalDiscoveries = state.world.discoveredRegionIds.length;
    this.touch();
    this.emit({ kind: 'region_discovered', regionId: reg.regionId });
    return true;
  }

  recordDiscovery(regionId: string, poiId: string): boolean {
    const reg = this.ensureRegionEntry(regionId);
    if (!appendUnique(reg.discoveredPOIs, poiId)) return false;
    this.touch();
    this.emit({ kind: 'poi_discovered', regionId: reg.regionId, entityId: poiId });
    return true;
  }

  recordOpenedContainer(regionId: string, containerId: string): boolean {
    const reg = this.ensureRegionEntry(regionId);
    if (!appendUnique(reg.openedContainers, containerId)) return false;
    this.touch();
    this.emit({ kind: 'container_opened', regionId: reg.regionId, entityId: containerId });
    return true;
  }

  recordDepletedResource(regionId: string, resourceId: string): boolean {
    const reg = this.ensureRegionEntry(regionId);
    if (!appendUnique(reg.depletedResourceNodes, resourceId)) return false;
    this.touch();
    this.emit({ kind: 'resource_depleted', regionId: reg.regionId, entityId: resourceId });
    return true;
  }

  recordUniqueEnemyDefeat(regionId: string, enemyId: string): boolean {
    const state = this.requireState();
    const reg = this.ensureRegionEntry(regionId);
    if (!appendUnique(reg.defeatedUniqueEnemies, enemyId)) return false;
    state.progression.totalUniqueDefeats += 1;
    this.touch();
    this.emit({ kind: 'unique_enemy_defeated', regionId: reg.regionId, entityId: enemyId });
    return true;
  }

  recordClearedEncounter(regionId: string, encounterId: string): boolean {
    const reg = this.ensureRegionEntry(regionId);
    if (!appendUnique(reg.clearedEncounters, encounterId)) return false;
    this.touch();
    this.emit({ kind: 'encounter_cleared', regionId: reg.regionId, entityId: encounterId });
    return true;
  }

  recordUnlockedPath(regionId: string, pathId: string): boolean {
    const reg = this.ensureRegionEntry(regionId);
    if (!appendUnique(reg.unlockedPaths, pathId)) return false;
    this.touch();
    this.emit({ kind: 'path_unlocked', regionId: reg.regionId, entityId: pathId });
    return true;
  }

  unlockRegionConnection(connectionId: string): boolean {
    const state = this.requireState();
    if (!appendUnique(state.world.unlockedRegionConnections, connectionId)) return false;
    this.touch();
    this.emit({ kind: 'connection_unlocked', entityId: connectionId });
    return true;
  }

  setWorldFlag(flagKey: string, value: boolean): boolean {
    const state = this.requireState();
    if (state.world.worldFlags[flagKey] === value) return false;
    state.world.worldFlags[flagKey] = value;
    this.touch();
    this.emit({ kind: 'flag_changed', entityId: flagKey });
    return true;
  }

  setPlayerLocation(regionId: string, x: number, y: number): void {
    const state = this.requireState();
    const resolved = this.requireValidRegionId(regionId);
    state.playerLocation = { regionId: resolved, x: Math.round(x), y: Math.round(y) };
    this.touch();
    this.emit({ kind: 'player_moved', regionId: resolved });
  }
}
