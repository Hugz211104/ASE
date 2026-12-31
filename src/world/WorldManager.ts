import { RegionRegistry, type RegionRegistryStore } from './RegionRegistry';
import { REGION_IDS, type RegionDefinition, type RegionPersistentState } from './RegionTypes';
import { WorldStateStore, type WorldStateChangeEvent } from './WorldStateStore';
import type { WorldSaveData } from './persistence/WorldSaveSchema';

export type WorldLifecycleState = 'UNINITIALIZED' | 'INITIALIZING' | 'READY' | 'SAVING' | 'DISPOSED';

/**
 * Authoritative World coordinator independent of Phaser Scenes.
 * Owns WorldStateStore lifecycle and coordinates RegionRegistry lookups.
 * Scene shutdown MUST NOT destroy WorldManager's persistent state.
 */
export class WorldManagerController {
  private lifecycle: WorldLifecycleState = 'UNINITIALIZED';
  private activeRegionId: string = REGION_IDS.havenfall;
  readonly store: WorldStateStore;

  constructor(private readonly registry: RegionRegistryStore = RegionRegistry) {
    this.store = new WorldStateStore(registry);
  }

  get state(): WorldLifecycleState { return this.lifecycle; }
  get currentRegionId(): string { return this.activeRegionId; }
  get isReady(): boolean { return this.lifecycle === 'READY' || this.lifecycle === 'SAVING'; }

  getCurrentRegionDefinition(): RegionDefinition | undefined {
    return this.registry.get(this.activeRegionId);
  }

  /** Idempotent initialization: safe to call repeatedly across scene restarts. */
  initializeNewWorld(seed = Date.now()): WorldSaveData {
    this.lifecycle = 'INITIALIZING';
    const snap = this.store.createNewWorld(seed);
    this.activeRegionId = snap.playerLocation.regionId;
    this.lifecycle = 'READY';
    return snap;
  }

  /** Restores persistent world state from validated SaveSnapshot.worldState. */
  hydrateFromSave(worldData?: WorldSaveData | null): WorldSaveData {
    if (!worldData) {
      if (this.isReady && this.store.isInitialized) {
        return this.store.getWorldSnapshot();
      }
      return this.initializeNewWorld();
    }
    this.lifecycle = 'INITIALIZING';
    this.store.hydrateFromSave(worldData);
    const resolved = this.registry.resolveRegionId(worldData.playerLocation.regionId) ?? REGION_IDS.havenfall;
    this.activeRegionId = resolved;
    this.lifecycle = 'READY';
    return this.store.getWorldSnapshot();
  }

  /** Ensures world is ready without overwriting an already-hydrated world. */
  ensureInitialized(seed = Date.now()): void {
    if (this.isReady && this.store.isInitialized) return;
    this.initializeNewWorld(seed);
  }

  /** Enters a Region, marks it discovered, and returns its stable persistent state + deterministic seed. */
  enterRegion(regionIdOrAlias: string): { definition: RegionDefinition; state: RegionPersistentState } | null {
    this.ensureInitialized();
    const resolved = this.registry.resolveRegionId(regionIdOrAlias);
    if (!resolved) return null;
    const definition = this.registry.get(resolved);
    if (!definition) return null;

    this.activeRegionId = resolved;
    this.store.markRegionDiscovered(resolved);
    return {
      definition,
      state: this.store.getRegionState(resolved),
    };
  }

  enterZone(zone: string, floor: number): { definition: RegionDefinition; state: RegionPersistentState } | null {
    const regionId = this.registry.resolveZoneToRegionId(zone, floor);
    return regionId ? this.enterRegion(regionId) : null;
  }

  getRegionState(regionId: string): RegionPersistentState {
    this.ensureInitialized();
    return this.store.getRegionState(regionId);
  }

  recordDiscovery(regionId: string, poiId: string): boolean {
    this.ensureInitialized();
    return this.store.recordDiscovery(regionId, poiId);
  }

  recordOpenedContainer(regionId: string, containerId: string): boolean {
    this.ensureInitialized();
    return this.store.recordOpenedContainer(regionId, containerId);
  }

  isContainerOpened(regionId: string, containerId: string): boolean {
    if (!this.store.isInitialized) return false;
    const resolved = this.registry.resolveRegionId(regionId);
    if (!resolved) return false;
    return this.store.getRegionState(resolved).openedContainers.includes(containerId);
  }

  recordDepletedResource(regionId: string, resourceId: string): boolean {
    this.ensureInitialized();
    return this.store.recordDepletedResource(regionId, resourceId);
  }

  isResourceDepleted(regionId: string, resourceId: string): boolean {
    if (!this.store.isInitialized) return false;
    const resolved = this.registry.resolveRegionId(regionId);
    if (!resolved) return false;
    return this.store.getRegionState(resolved).depletedResourceNodes.includes(resourceId);
  }

  recordUniqueEnemyDefeat(regionId: string, enemyId: string): boolean {
    this.ensureInitialized();
    return this.store.recordUniqueEnemyDefeat(regionId, enemyId);
  }

  isUniqueEnemyDefeated(regionId: string, enemyId: string): boolean {
    if (!this.store.isInitialized) return false;
    const resolved = this.registry.resolveRegionId(regionId);
    if (!resolved) return false;
    return this.store.getRegionState(resolved).defeatedUniqueEnemies.includes(enemyId);
  }

  recordClearedEncounter(regionId: string, encounterId: string): boolean {
    this.ensureInitialized();
    return this.store.recordClearedEncounter(regionId, encounterId);
  }

  recordUnlockedPath(regionId: string, pathId: string): boolean {
    this.ensureInitialized();
    return this.store.recordUnlockedPath(regionId, pathId);
  }

  updatePlayerLocation(regionId: string, x: number, y: number): void {
    this.ensureInitialized();
    if (!this.registry.resolveRegionId(regionId)) return;
    this.store.setPlayerLocation(regionId, x, y);
  }

  exportWorldSave(): WorldSaveData | undefined {
    if (!this.store.isInitialized) return undefined;
    const prev = this.lifecycle;
    this.lifecycle = 'SAVING';
    try {
      const snap = this.store.getWorldSnapshot();
      this.store.clearDirty();
      return snap;
    } finally {
      this.lifecycle = prev === 'DISPOSED' ? 'DISPOSED' : 'READY';
    }
  }

  onChange(listener: (event: WorldStateChangeEvent) => void): () => void {
    return this.store.subscribe(listener);
  }

  dispose(): void {
    this.lifecycle = 'DISPOSED';
  }
}

export const WorldManager = new WorldManagerController();
