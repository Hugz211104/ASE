import { RegionRegistry, type RegionRegistryStore } from './RegionRegistry';
import { REGION_IDS, type RegionDefinition, type RegionPersistentState } from './RegionTypes';
import { WorldClockController, type OfflineAdvanceResult } from './WorldClock';
import { WorldStateStore, type WorldStateChangeEvent } from './WorldStateStore';
import { HabitatSimulationManager } from './ecology/HabitatSimulationManager';
import { WorldEventManager } from './events/WorldEventManager';
import type { WorldEventContext } from './events/WorldEventTypes';
import { NpcScheduleManager } from './npc/NpcScheduleManager';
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
  private lastOfflineResult: OfflineAdvanceResult | null = null;
  readonly store: WorldStateStore;
  readonly clock: WorldClockController;
  readonly npcSchedules: NpcScheduleManager;
  readonly ecology: HabitatSimulationManager;
  readonly events: WorldEventManager;

  constructor(private readonly registry: RegionRegistryStore = RegionRegistry) {
    this.store = new WorldStateStore(registry);
    this.clock = new WorldClockController();
    this.npcSchedules = new NpcScheduleManager();
    this.ecology = new HabitatSimulationManager();
    this.events = new WorldEventManager();
    this.clock.onMinuteTick((view) => {
      this.npcSchedules.reconcileAllForClock(view.minuteOfDay, false);
      this.ecology.simulateToGameMinute(view.totalGameMinutes);
      if (this.store.isInitialized) {
        this.events.processUntil(view.totalGameMinutes, this.buildEventContext());
      }
    });
  }

  buildEventContext(): WorldEventContext {
    const snap = this.store.isInitialized ? this.store.getWorldSnapshot() : null;
    const worldSeed = snap?.metadata.worldSeed ?? 1337;
    return {
      worldSeed,
      ecology: this.ecology,
      isRegionDiscovered: (regionId) =>
        this.store.isInitialized && this.registry.has(regionId)
          ? this.store.getRegionState(regionId).discovered
          : false,
      getRegionBiome: (regionId) => this.registry.get(regionId)?.biome ?? 'emerald_forest',
    };
  }

  get state(): WorldLifecycleState { return this.lifecycle; }
  get currentRegionId(): string { return this.activeRegionId; }
  get isReady(): boolean { return this.lifecycle === 'READY' || this.lifecycle === 'SAVING'; }
  get lastOfflineAdvance(): OfflineAdvanceResult | null { return this.lastOfflineResult; }

  getCurrentRegionDefinition(): RegionDefinition | undefined {
    return this.registry.get(this.activeRegionId);
  }

  /** Idempotent initialization: safe to call repeatedly across scene restarts. */
  initializeNewWorld(seed = Date.now(), nowWallMs = Date.now()): WorldSaveData {
    this.lifecycle = 'INITIALIZING';
    const snap = this.store.createNewWorld(seed);
    this.clock.reset(nowWallMs);
    const startMin = this.clock.getCurrentTime().totalGameMinutes;
    this.ecology.initializeNewEcology(snap.metadata.worldSeed, startMin);
    this.events.initialize(startMin);
    this.lastOfflineResult = null;
    this.npcSchedules.reconcileAllForClock(this.clock.getMinuteOfDay(), true);
    this.activeRegionId = snap.playerLocation.regionId;
    this.lifecycle = 'READY';
    return snap;
  }

  /**
   * Restores persistent world state in strict AS-010 order:
   * Store -> Base Clock -> Ecology -> WorldEvents -> Bounded Offline Clock -> Events & Ecology Reconcile -> READY.
   */
  hydrateFromSave(worldData?: WorldSaveData | null, nowWallMs = Date.now()): WorldSaveData {
    if (!worldData) {
      if (this.isReady && this.store.isInitialized) {
        return this.store.getWorldSnapshot();
      }
      return this.initializeNewWorld(nowWallMs, nowWallMs);
    }
    this.lifecycle = 'INITIALIZING';
    this.store.hydrateFromSave(worldData);
    if (worldData.clock) {
      this.clock.restore(worldData.clock);
      const preOfflineMin = this.clock.getCurrentTime().totalGameMinutes;
      this.ecology.restore(worldData.ecology, worldData.metadata.worldSeed, preOfflineMin);
      this.events.restore(worldData.events, preOfflineMin);
      this.lastOfflineResult = this.clock.applyOfflineElapsed(nowWallMs);
      const postOfflineMin = this.clock.getCurrentTime().totalGameMinutes;
      this.ecology.simulateToGameMinute(postOfflineMin);
      this.events.processUntil(postOfflineMin, this.buildEventContext());
    } else {
      this.clock.reset(nowWallMs);
      const startMin = this.clock.getCurrentTime().totalGameMinutes;
      this.ecology.restore(worldData.ecology, worldData.metadata.worldSeed, startMin);
      this.events.restore(worldData.events, startMin);
      this.lastOfflineResult = null;
    }
    this.npcSchedules.reconcileAllForClock(this.clock.getMinuteOfDay(), true);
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
      snap.clock = this.clock.serialize();
      snap.ecology = this.ecology.serialize();
      snap.events = this.events.serialize();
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
