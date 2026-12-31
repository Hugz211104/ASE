import { RegionRegistry, type RegionRegistryStore } from '../RegionRegistry';
import { MINUTES_PER_DAY, resolveDayPhase } from '../WorldClock';
import type {
  WorldEventContext,
  WorldEventDefinition,
  WorldEventInstance,
} from './WorldEventTypes';

export const SCHEDULER_WINDOW_MINUTES = 120; // Deterministic 2-hour evaluation window
export const DEFAULT_MAX_ACTIVE_PER_REGION = 2;

/**
 * Deterministic 32-bit FNV-1a seed derivation from:
 * worldSeed + regionId + worldDay + eventSequence + eventDefinitionId
 */
export function deriveWorldEventSeed(
  worldSeed: number,
  regionId: string,
  worldDay: number,
  eventSequence: number,
  eventDefinitionId: string,
): number {
  const input = `${Math.trunc(worldSeed) >>> 0}::${regionId}::${worldDay}::${eventSequence}::${eventDefinitionId}`;
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash === 0 ? 1 : hash;
}

export interface ScheduleWindowState {
  readonly eventSequenceByRegion: Record<string, number>;
  readonly lastCompletedMinuteByDef: Record<string, number>;
  readonly instances: readonly WorldEventInstance[];
}

/**
 * Pure, deterministic WorldEventScheduler (zero Math.random(), zero Phaser imports).
 * Evaluates isolated per-Region candidates against cooldowns, phases, biomes & active caps.
 */
export class WorldEventScheduler {
  constructor(
    private readonly definitions: readonly WorldEventDefinition[],
    private readonly registry: RegionRegistryStore = RegionRegistry,
    private readonly maxActivePerRegion = DEFAULT_MAX_ACTIVE_PER_REGION,
  ) {}

  scheduleForWindow(
    windowMinute: number,
    state: ScheduleWindowState,
    context: WorldEventContext,
  ): WorldEventInstance[] {
    const safeMinute = Math.max(0, Math.floor(windowMinute));
    const worldDay = Math.floor(safeMinute / MINUTES_PER_DAY) + 1;
    const phase = resolveDayPhase(safeMinute);
    const created: WorldEventInstance[] = [];

    // Group definitions by valid Region for strict Region isolation
    const regionIds = Array.from(new Set(this.definitions.map((d) => d.regionId))).sort();

    for (const regionId of regionIds) {
      if (!this.registry.has(regionId)) continue;

      const activeOrScheduledCount = state.instances.filter(
        (i) => i.regionId === regionId && (i.state === 'ACTIVE' || i.state === 'SCHEDULED'),
      ).length;
      if (activeOrScheduledCount >= this.maxActivePerRegion) continue;

      const biome = context.getRegionBiome(regionId);
      const discovered = context.isRegionDiscovered(regionId);

      const eligible = this.definitions.filter((def) => {
        if (def.regionId !== regionId) return false;
        if (def.requiresDiscoveredRegion && !discovered) return false;
        if (!def.schedule.allowedPhases.includes(phase)) return false;
        if (!def.allowedBiomes.includes(biome)) return false;

        // Avoid duplicate active/scheduled instance of same definition
        const alreadyLive = state.instances.some(
          (i) => i.definitionId === def.id && (i.state === 'ACTIVE' || i.state === 'SCHEDULED'),
        );
        if (alreadyLive) return false;

        // Cooldown enforcement
        const lastDone = state.lastCompletedMinuteByDef[def.id];
        if (lastDone !== undefined && safeMinute - lastDone < def.schedule.cooldownMinutes) {
          return false;
        }
        return true;
      });

      if (eligible.length === 0) continue;

      const nextSeq = (state.eventSequenceByRegion[regionId] ?? 0) + 1;
      const pickHash = deriveWorldEventSeed(context.worldSeed, regionId, worldDay, nextSeq, 'window_pick');
      const chosen = eligible[pickHash % eligible.length];
      const seed = deriveWorldEventSeed(context.worldSeed, regionId, worldDay, nextSeq, chosen.id);
      const instanceId = `evt_${regionId}_d${worldDay}_s${nextSeq}_${chosen.id}`;

      if (state.instances.some((i) => i.instanceId === instanceId)) continue;

      state.eventSequenceByRegion[regionId] = nextSeq;
      created.push({
        instanceId,
        definitionId: chosen.id,
        regionId,
        type: chosen.type,
        state: 'SCHEDULED',
        scheduledStartMinute: safeMinute,
        actualStartMinute: null,
        endMinute: safeMinute + chosen.schedule.durationMinutes,
        seed,
        payload: {},
        createdWorldDay: worldDay,
        lastProcessedGameMinute: safeMinute,
      });
    }

    return created;
  }
}
