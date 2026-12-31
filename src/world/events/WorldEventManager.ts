import { DEFAULT_START_MINUTE } from '../WorldClock';
import { DEFAULT_WORLD_EVENT_DEFINITIONS } from './WorldEventDefinitions';
import {
  DEFAULT_MAX_ACTIVE_PER_REGION,
  SCHEDULER_WINDOW_MINUTES,
  WorldEventScheduler,
} from './WorldEventScheduler';
import type {
  ActiveBloomNode,
  WorldEventContext,
  WorldEventDefinition,
  WorldEventInstance,
  WorldEventNotification,
  WorldEventSnapshot,
} from './WorldEventTypes';
import {
  canTransitionEventState,
  validateEventDefinitions,
  validateWorldEventSnapshot,
} from './WorldEventValidator';
import type { WeatherType } from '../../config/environmentConfig';

const MAX_WINDOWS_PER_CATCHUP = 24; // Bounded loop safety

export function createInitialWorldEventSnapshot(startMinute = DEFAULT_START_MINUTE): WorldEventSnapshot {
  const safeMin = Math.max(0, Math.floor(startMinute));
  return {
    lastProcessedGameMinute: safeMin,
    schedulerCursorMinute: safeMin,
    eventSequenceByRegion: {},
    lastCompletedMinuteByDef: {},
    instances: [],
    completedEventIds: [],
  };
}

/**
 * Phaser-independent Dynamic World Events coordinator.
 * Processes all intermediate scheduled/active/expired boundaries in strict chronological order
 * via processUntil(totalGameMinutes), preventing skipped transitions or duplicate effects.
 */
export class WorldEventManager {
  private readonly defs = new Map<string, WorldEventDefinition>();
  private readonly scheduler: WorldEventScheduler;
  private readonly listeners = new Set<(n: WorldEventNotification) => void>();

  private lastProcessedGameMinute = DEFAULT_START_MINUTE;
  private schedulerCursorMinute = DEFAULT_START_MINUTE;
  private eventSequenceByRegion: Record<string, number> = {};
  private lastCompletedMinuteByDef: Record<string, number> = {};
  private instances: WorldEventInstance[] = [];
  private completedEventIds: string[] = [];

  constructor(
    definitions: readonly WorldEventDefinition[] = DEFAULT_WORLD_EVENT_DEFINITIONS,
    maxActivePerRegion = DEFAULT_MAX_ACTIVE_PER_REGION,
  ) {
    const check = validateEventDefinitions(definitions);
    if (!check.ok) {
      throw new Error(`Invalid WorldEvent definitions: ${check.errors.join(' ')}`);
    }
    for (const d of definitions) this.defs.set(d.id, d);
    this.scheduler = new WorldEventScheduler(definitions, undefined, maxActivePerRegion);
  }

  onEventNotification(cb: (n: WorldEventNotification) => void): () => void {
    this.listeners.add(cb);
    return () => { this.listeners.delete(cb); };
  }

  private notify(kind: WorldEventNotification['kind'], instance: WorldEventInstance): void {
    const def = this.defs.get(instance.definitionId);
    if (!def) return;
    const clone: WorldEventInstance = JSON.parse(JSON.stringify(instance)) as WorldEventInstance;
    for (const cb of this.listeners) cb({ kind, instance: clone, definition: def });
  }

  getDefinition(id: string): WorldEventDefinition | undefined {
    return this.defs.get(id);
  }

  getActiveEvents(regionId?: string): WorldEventInstance[] {
    return this.instances
      .filter((i) => i.state === 'ACTIVE' && (!regionId || i.regionId === regionId))
      .map((i) => JSON.parse(JSON.stringify(i)) as WorldEventInstance);
  }

  getAllInstances(): WorldEventInstance[] {
    return this.instances.map((i) => JSON.parse(JSON.stringify(i)) as WorldEventInstance);
  }

  getActiveWeatherOverride(regionId: string): WeatherType | undefined {
    for (const inst of this.instances) {
      if (inst.state === 'ACTIVE' && inst.regionId === regionId && inst.type === 'arcane_fog') {
        return inst.payload.arcaneFogWeather ?? this.defs.get(inst.definitionId)?.effect.weatherOverride;
      }
    }
    return undefined;
  }

  getActiveBloomNodes(regionId: string): ActiveBloomNode[] {
    const out: ActiveBloomNode[] = [];
    for (const inst of this.instances) {
      if (inst.state !== 'ACTIVE' || inst.regionId !== regionId || inst.type !== 'resource_bloom') continue;
      const def = this.defs.get(inst.definitionId);
      const collected = new Set(inst.payload.collectedBloomNodeIds ?? []);
      for (const n of def?.effect.bloomNodes ?? []) {
        const stableId = `${inst.instanceId}:${n.nodeId}`;
        if (collected.has(stableId)) continue;
        out.push({
          eventInstanceId: inst.instanceId,
          nodeId: stableId,
          kind: n.kind,
          coord: { x: n.tx, y: n.ty },
        });
      }
    }
    return out;
  }

  recordBloomNodeCollected(regionId: string, stableNodeId: string, currentMinute: number): boolean {
    for (const inst of this.instances) {
      if (inst.state !== 'ACTIVE' || inst.regionId !== regionId || inst.type !== 'resource_bloom') continue;
      if (!stableNodeId.startsWith(`${inst.instanceId}:`)) continue;
      const list = inst.payload.collectedBloomNodeIds ?? [];
      if (list.includes(stableNodeId)) return false;
      list.push(stableNodeId);
      inst.payload.collectedBloomNodeIds = list;
      inst.lastProcessedGameMinute = currentMinute;

      const totalNodes = this.defs.get(inst.definitionId)?.effect.bloomNodes?.length ?? 0;
      if (totalNodes > 0 && list.length >= totalNodes) {
        this.completeEvent(inst.instanceId, currentMinute);
      }
      return true;
    }
    return false;
  }

  recordEliteHuntKill(regionId: string, campId: string, currentMinute: number): boolean {
    let completedAny = false;
    for (const inst of this.instances) {
      if (inst.state !== 'ACTIVE' || inst.regionId !== regionId || inst.type !== 'elite_hunt') continue;
      const targetCamp = inst.payload.eliteHunt?.campId ?? this.defs.get(inst.definitionId)?.effect.eliteCampId;
      if (targetCamp !== campId) continue;
      inst.payload.eliteHunt = { campId, defeated: true };
      if (this.completeEvent(inst.instanceId, currentMinute)) completedAny = true;
    }
    return completedAny;
  }

  initialize(startMinute = DEFAULT_START_MINUTE): void {
    const init = createInitialWorldEventSnapshot(startMinute);
    this.lastProcessedGameMinute = init.lastProcessedGameMinute;
    this.schedulerCursorMinute = init.schedulerCursorMinute;
    this.eventSequenceByRegion = {};
    this.lastCompletedMinuteByDef = {};
    this.instances = [];
    this.completedEventIds = [];
  }

  restore(snapshot: WorldEventSnapshot | undefined, fallbackMinute = DEFAULT_START_MINUTE): void {
    if (!snapshot) {
      this.initialize(fallbackMinute);
      return;
    }
    const check = validateWorldEventSnapshot(snapshot);
    if (!check.ok) {
      throw new Error(`Invalid WorldEventSnapshot: ${check.errors.join(' ')}`);
    }
    const cloned = JSON.parse(JSON.stringify(snapshot)) as WorldEventSnapshot;
    this.lastProcessedGameMinute = cloned.lastProcessedGameMinute;
    this.schedulerCursorMinute = cloned.schedulerCursorMinute;
    this.eventSequenceByRegion = { ...cloned.eventSequenceByRegion };
    this.lastCompletedMinuteByDef = { ...cloned.lastCompletedMinuteByDef };
    this.instances = cloned.instances;
    this.completedEventIds = [...cloned.completedEventIds];
  }

  scheduleManualInstance(instance: WorldEventInstance): void {
    if (this.instances.some((i) => i.instanceId === instance.instanceId)) return;
    this.instances.push(JSON.parse(JSON.stringify(instance)) as WorldEventInstance);
  }

  cancelEvent(instanceId: string, currentMinute: number): boolean {
    const inst = this.instances.find((i) => i.instanceId === instanceId);
    if (!inst || !canTransitionEventState(inst.state, 'CANCELLED')) return false;
    inst.state = 'CANCELLED';
    inst.lastProcessedGameMinute = currentMinute;
    this.notify('cancelled', inst);
    return true;
  }

  completeEvent(instanceId: string, currentMinute: number): boolean {
    const inst = this.instances.find((i) => i.instanceId === instanceId);
    if (!inst || !canTransitionEventState(inst.state, 'COMPLETED')) return false;
    inst.state = 'COMPLETED';
    inst.lastProcessedGameMinute = currentMinute;
    this.lastCompletedMinuteByDef[inst.definitionId] = currentMinute;
    if (!this.completedEventIds.includes(inst.instanceId)) {
      this.completedEventIds.push(inst.instanceId);
    }
    this.notify('completed', inst);
    return true;
  }

  /**
   * Advances all scheduled event creation, activations, effects, and expiries in strict
   * chronological order up to targetMinute. Safe for both 1-minute live ticks and 12h offline jumps.
   */
  processUntil(targetMinute: number, context: WorldEventContext): void {
    const target = Math.max(this.lastProcessedGameMinute, Math.floor(targetMinute));

    // 1. Bounded deterministic scheduler window stepping
    let windowsProcessed = 0;
    while (
      this.schedulerCursorMinute + SCHEDULER_WINDOW_MINUTES <= target &&
      windowsProcessed < MAX_WINDOWS_PER_CATCHUP
    ) {
      this.schedulerCursorMinute += SCHEDULER_WINDOW_MINUTES;
      windowsProcessed += 1;

      // Process any due transitions up to this window boundary first so slots/cooldowns are exact
      this.processDueTransitions(this.schedulerCursorMinute, context);

      const newlyScheduled = this.scheduler.scheduleForWindow(
        this.schedulerCursorMinute,
        {
          eventSequenceByRegion: this.eventSequenceByRegion,
          lastCompletedMinuteByDef: this.lastCompletedMinuteByDef,
          instances: this.instances,
        },
        context,
      );
      for (const inst of newlyScheduled) {
        this.instances.push(inst);
      }
    }

    // 2. Process all remaining due activations & expiries up to exact target minute
    this.processDueTransitions(target, context);
    this.lastProcessedGameMinute = target;
  }

  private processDueTransitions(upToMinute: number, context: WorldEventContext): void {
    // Collect and process chronological boundaries so offline jumps never skip activation before expiry
    for (let guard = 0; guard < 64; guard += 1) {
      let nextBoundary = Infinity;
      for (const inst of this.instances) {
        if (inst.state === 'SCHEDULED' && inst.scheduledStartMinute <= upToMinute) {
          nextBoundary = Math.min(nextBoundary, inst.scheduledStartMinute);
        } else if (inst.state === 'ACTIVE' && inst.endMinute <= upToMinute) {
          nextBoundary = Math.min(nextBoundary, inst.endMinute);
        }
      }
      if (!Number.isFinite(nextBoundary)) break;

      for (const inst of this.instances) {
        if (inst.state === 'SCHEDULED' && inst.scheduledStartMinute === nextBoundary) {
          this.activateInstance(inst, nextBoundary, context);
        } else if (inst.state === 'ACTIVE' && inst.endMinute === nextBoundary) {
          this.expireInstance(inst, nextBoundary);
        }
      }
    }
  }

  private activateInstance(inst: WorldEventInstance, atMinute: number, context: WorldEventContext): void {
    if (!canTransitionEventState(inst.state, 'ACTIVE')) return;
    const def = this.defs.get(inst.definitionId);
    if (!def) return;

    inst.state = 'ACTIVE';
    inst.actualStartMinute = atMinute;
    inst.lastProcessedGameMinute = atMinute;

    if (inst.type === 'monster_migration' && !inst.payload.migration?.applied) {
      this.applyAtomicMigration(inst, def, context);
    } else if (inst.type === 'arcane_fog') {
      inst.payload.arcaneFogWeather = def.effect.weatherOverride ?? 'mystic_fog';
    } else if (inst.type === 'resource_bloom') {
      inst.payload.collectedBloomNodeIds = inst.payload.collectedBloomNodeIds ?? [];
    } else if (inst.type === 'elite_hunt') {
      inst.payload.eliteHunt = { campId: def.effect.eliteCampId ?? 'camp_elite', defeated: false };
    }

    this.notify('activated', inst);
  }

  private applyAtomicMigration(
    inst: WorldEventInstance,
    def: WorldEventDefinition,
    context: WorldEventContext,
  ): void {
    const pairs = def.effect.migrationPairs ?? [];
    if (pairs.length === 0) return;
    const pair = pairs[inst.seed % pairs.length];
    const [sourceCampId, targetCampId] = pair;

    const src = context.ecology.getHabitatByCamp(inst.regionId, sourceCampId);
    const dst = context.ecology.getHabitatByCamp(inst.regionId, targetCampId);
    if (!src || !dst) return;

    const available = Math.max(0, src.population - 1); // Keep at least 1 in source if possible
    const room = Math.max(0, dst.carryingCapacity - dst.population);
    const moveCount = Math.min(available, room, 2);

    if (moveCount > 0) {
      context.ecology.recordDefeatByCamp(inst.regionId, sourceCampId, moveCount);
      context.ecology.adjustPopulationByCamp(inst.regionId, targetCampId, moveCount);
    }

    inst.payload.migration = {
      sourceCampId,
      targetCampId,
      movedCount: moveCount,
      applied: true,
    };
  }

  private expireInstance(inst: WorldEventInstance, atMinute: number): void {
    if (!canTransitionEventState(inst.state, 'EXPIRED')) return;
    inst.state = 'EXPIRED';
    inst.lastProcessedGameMinute = atMinute;
    this.lastCompletedMinuteByDef[inst.definitionId] = atMinute;
    this.notify('expired', inst);
  }

  serialize(): WorldEventSnapshot {
    return JSON.parse(
      JSON.stringify({
        lastProcessedGameMinute: this.lastProcessedGameMinute,
        schedulerCursorMinute: this.schedulerCursorMinute,
        eventSequenceByRegion: this.eventSequenceByRegion,
        lastCompletedMinuteByDef: this.lastCompletedMinuteByDef,
        instances: this.instances,
        completedEventIds: this.completedEventIds,
      }),
    ) as WorldEventSnapshot;
  }
}
