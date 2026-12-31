import { deriveRegionSeed } from '../RegionRegistry';
import { DEFAULT_START_MINUTE, resolveDayPhase } from '../WorldClock';
import { DEFAULT_HABITAT_DEFINITIONS } from './HabitatDefinitions';
import type {
  EcologySnapshot,
  HabitatDefinition,
  HabitatEnvironmentState,
  HabitatPopulationState,
} from './HabitatTypes';
import { validateHabitatDefinitions, validateHabitatPopulationState } from './HabitatValidator';

/**
 * Deterministic variation in [0.90, 1.10] derived from (worldSeed, habitatId, stepIndex).
 * Pure integer hash — identical inputs always yield identical results.
 */
function seededSuitabilityJitter(worldSeed: number, habitatId: string, stepIndex: number): number {
  const hash = deriveRegionSeed(worldSeed ^ (stepIndex * 2654435761), habitatId);
  const bucket = (hash % 21) - 10; // -10 .. +10
  return 1 + bucket * 0.01;
}

/**
 * Phaser-independent deterministic Monster Ecology & Habitat Simulation engine.
 * Steps strictly in integer game-minute intervals using lastSimulatedGameMinute to prevent
 * duplicate simulation steps, enforcing [0, carryingCapacity] and Region isolation.
 */
export class HabitatSimulationManager {
  private readonly defs = new Map<string, HabitatDefinition>();
  private readonly states = new Map<string, HabitatPopulationState>();
  private readonly envByRegion = new Map<string, HabitatEnvironmentState>();
  private worldSeed = 1337;

  constructor(definitions: readonly HabitatDefinition[] = DEFAULT_HABITAT_DEFINITIONS) {
    const check = validateHabitatDefinitions(definitions);
    if (!check.ok) {
      throw new Error(`Invalid habitat definitions: ${check.errors.join(' ')}`);
    }
    for (const def of definitions) {
      this.defs.set(def.habitatId, def);
    }
    this.initializeNewEcology(this.worldSeed, DEFAULT_START_MINUTE);
  }

  getDefinition(habitatId: string): HabitatDefinition | undefined {
    return this.defs.get(habitatId);
  }

  getHabitatByCamp(regionId: string, campId: string): HabitatPopulationState | undefined {
    for (const st of this.states.values()) {
      if (st.regionId === regionId && st.campId === campId) {
        return { ...st };
      }
    }
    return undefined;
  }

  getRegionHabitats(regionId: string): HabitatPopulationState[] {
    const out: HabitatPopulationState[] = [];
    for (const st of this.states.values()) {
      if (st.regionId === regionId) out.push({ ...st });
    }
    return out;
  }

  getState(habitatId: string): HabitatPopulationState | undefined {
    const st = this.states.get(habitatId);
    return st ? { ...st } : undefined;
  }

  setRegionEnvironment(regionId: string, env: HabitatEnvironmentState): void {
    this.envByRegion.set(regionId, { ...env });
  }

  initializeNewEcology(worldSeed: number, currentTotalGameMinutes = DEFAULT_START_MINUTE): EcologySnapshot {
    this.worldSeed = (Math.trunc(worldSeed) >>> 0) || 1337;
    const safeMinute = Math.max(0, Math.floor(currentTotalGameMinutes));
    const phase = resolveDayPhase(safeMinute);
    this.states.clear();

    for (const def of this.defs.values()) {
      this.states.set(def.habitatId, {
        habitatId: def.habitatId,
        regionId: def.regionId,
        campId: def.campId,
        population: def.initialPopulation,
        carryingCapacity: def.carryingCapacity,
        recoveryProgressBp: 0,
        lastSimulatedGameMinute: safeMinute,
        activePhase: phase,
        suitabilityScore: 1,
      });
    }
    return this.serialize();
  }

  restore(snapshot: EcologySnapshot | undefined, worldSeed: number, currentTotalGameMinutes: number): void {
    this.initializeNewEcology(worldSeed, currentTotalGameMinutes);
    if (!snapshot) return;

    for (const [id, raw] of Object.entries(snapshot)) {
      const def = this.defs.get(id);
      if (!def) continue;
      const check = validateHabitatPopulationState(raw, id);
      if (!check.ok) {
        throw new Error(`Invalid persisted habitat state for "${id}": ${check.errors.join(' ')}`);
      }
      this.states.set(id, {
        ...raw,
        carryingCapacity: def.carryingCapacity,
        population: Math.max(0, Math.min(def.carryingCapacity, raw.population)),
      });
    }
  }

  /** Reduces actual in-world habitat population by count (clamped >= 0). Never called on scene teardown. */
  recordDefeatByCamp(regionId: string, campId: string, count = 1): HabitatPopulationState | null {
    const delta = Math.max(0, Math.floor(count));
    if (delta <= 0) return null;
    return this.adjustPopulationByCamp(regionId, campId, -delta);
  }

  /** Atomically adjusts a camp's habitat population, clamped strictly to [0, carryingCapacity]. */
  adjustPopulationByCamp(regionId: string, campId: string, delta: number): HabitatPopulationState | null {
    const whole = Math.trunc(delta);
    if (!Number.isFinite(whole) || whole === 0) return null;
    for (const st of this.states.values()) {
      if (st.regionId === regionId && st.campId === campId) {
        st.population = Math.max(0, Math.min(st.carryingCapacity, st.population + whole));
        return { ...st };
      }
    }
    return null;
  }

  /**
   * Computes current spawnable budget for a camp, accounting for persisted population
   * and whether the habitat is in its active vs dormant day phase.
   */
  getSpawnBudgetForCamp(regionId: string, campId: string): number | undefined {
    for (const st of this.states.values()) {
      if (st.regionId === regionId && st.campId === campId) {
        return Math.max(0, Math.min(st.carryingCapacity, st.population));
      }
    }
    return undefined;
  }

  /**
   * Advances simulation deterministically up to currentTotalGameMinutes in fixed hourly intervals.
   * Uses lastSimulatedGameMinute to guarantee zero duplicate simulation steps.
   */
  simulateToGameMinute(currentTotalGameMinutes: number): number {
    const targetMinute = Math.max(0, Math.floor(currentTotalGameMinutes));
    let totalStepsExecuted = 0;

    for (const [id, st] of this.states.entries()) {
      const def = this.defs.get(id);
      if (!def) continue;

      const interval = def.recovery.intervalMinutes;
      const elapsed = targetMinute - st.lastSimulatedGameMinute;
      if (elapsed < interval) {
        // Update live phase metadata even between hourly ticks
        st.activePhase = resolveDayPhase(targetMinute);
        continue;
      }

      const steps = Math.floor(elapsed / interval);
      const env = this.envByRegion.get(st.regionId);

      for (let i = 1; i <= steps; i += 1) {
        const stepMinute = st.lastSimulatedGameMinute + i * interval;
        const phase = resolveDayPhase(stepMinute);
        st.activePhase = phase;

        const isActive = def.activePhases.includes(phase);
        const phaseMult = isActive ? def.recovery.activePhaseMultiplier : def.recovery.dormantPhaseMultiplier;
        const biomeMult = env ? (def.biomeSuitability[env.biomeId] ?? 1.0) : 1.0;
        const weatherMult = env ? (def.weatherSuitability[env.weather] ?? 1.0) : 1.0;
        const jitter = seededSuitabilityJitter(this.worldSeed, id, Math.floor(stepMinute / interval));

        const suitability = Math.max(0.25, Math.min(1.5, phaseMult * biomeMult * weatherMult * jitter));
        st.suitabilityScore = Math.round(suitability * 100) / 100;

        if (st.population < st.carryingCapacity) {
          const gainBp = Math.round(def.recovery.baseRecoveryPerInterval * suitability * 1000);
          st.recoveryProgressBp += gainBp;
          const wholeGain = Math.floor(st.recoveryProgressBp / 1000);
          if (wholeGain > 0) {
            st.recoveryProgressBp -= wholeGain * 1000;
            st.population = Math.min(st.carryingCapacity, st.population + wholeGain);
          }
          if (st.population >= st.carryingCapacity) {
            st.recoveryProgressBp = 0;
          }
        } else {
          st.recoveryProgressBp = 0;
        }
        totalStepsExecuted += 1;
      }

      st.lastSimulatedGameMinute += steps * interval;
    }

    return totalStepsExecuted;
  }

  serialize(): EcologySnapshot {
    const out: EcologySnapshot = {};
    for (const [id, st] of this.states.entries()) {
      out[id] = { ...st };
    }
    return out;
  }
}
