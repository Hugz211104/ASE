import { TILE_SIZE, type TileCoord } from '../../config/constants';
import { MINUTES_PER_DAY } from '../WorldClock';
import { HAVENFALL_NPC_SCHEDULES } from './NpcScheduleDefinitions';
import type { NpcRuntimeState, NpcScheduleDefinition, NpcScheduleEntry } from './NpcScheduleTypes';

function tileToPx(t: TileCoord): { x: number; y: number } {
  return { x: (t.x + 0.5) * TILE_SIZE, y: (t.y + 0.5) * TILE_SIZE };
}

/**
 * Phaser-independent Havenfall NPC schedule simulator & waypoint walker.
 * Handles schedule reconciliation on Region load/offline catch-up, smooth waypoint stepping,
 * and clean pause/resume during player interactions.
 */
export class NpcScheduleManager {
  private readonly defs = new Map<string, NpcScheduleDefinition>();
  private readonly states = new Map<string, NpcRuntimeState>();

  constructor(definitions: readonly NpcScheduleDefinition[] = HAVENFALL_NPC_SCHEDULES) {
    for (const def of definitions) {
      if (this.defs.has(def.npcId)) {
        throw new Error(`Duplicate NPC schedule definition "${def.npcId}".`);
      }
      this.defs.set(def.npcId, def);
      const homePx = tileToPx(def.homeLocation);
      const first = def.schedule[0];
      this.states.set(def.npcId, {
        npcId: def.npcId,
        regionId: def.regionId,
        x: homePx.x,
        y: homePx.y,
        currentEntryId: first.id,
        activity: first.activity,
        destination: { ...first.destination },
        waypointQueue: [],
        moving: false,
        pausedByInteraction: false,
        isShopOpen: Boolean(first.isShopOpen),
        statusText: first.statusText,
      });
    }
  }

  getDefinition(npcId: string): NpcScheduleDefinition | undefined {
    return this.defs.get(npcId);
  }

  getAllDefinitions(): readonly NpcScheduleDefinition[] {
    return Array.from(this.defs.values());
  }

  getState(npcId: string): NpcRuntimeState | undefined {
    return this.states.get(npcId);
  }

  resolveActiveEntry(npcId: string, minuteOfDay: number): NpcScheduleEntry | null {
    const def = this.defs.get(npcId);
    if (!def) return null;
    const m = ((Math.trunc(minuteOfDay) % MINUTES_PER_DAY) + MINUTES_PER_DAY) % MINUTES_PER_DAY;
    for (const entry of def.schedule) {
      if (m >= entry.startMinute && m < entry.endMinute) return entry;
    }
    return def.schedule[0] ?? null;
  }

  /**
   * Reconciles all NPCs to the given minuteOfDay.
   * When snapPositions=true (e.g., on Region load or after offline time), places each NPC
   * logically at its active schedule destination without visual teleporting mid-gameplay.
   */
  reconcileAllForClock(minuteOfDay: number, snapPositions = false): void {
    for (const def of this.defs.values()) {
      const entry = this.resolveActiveEntry(def.npcId, minuteOfDay);
      const st = this.states.get(def.npcId);
      if (!entry || !st) continue;

      const entryChanged = st.currentEntryId !== entry.id;
      if (snapPositions) {
        const destPx = tileToPx(entry.destination);
        st.x = destPx.x;
        st.y = destPx.y;
        st.waypointQueue = [];
        st.moving = false;
      } else if (entryChanged) {
        const queue: TileCoord[] = [];
        if (entry.waypoints) {
          for (const wp of entry.waypoints) queue.push({ x: wp.x, y: wp.y });
        }
        const last = queue[queue.length - 1];
        if (!last || last.x !== entry.destination.x || last.y !== entry.destination.y) {
          queue.push({ x: entry.destination.x, y: entry.destination.y });
        }
        st.waypointQueue = queue;
        st.moving = queue.length > 0;
      }

      st.currentEntryId = entry.id;
      st.activity = entry.activity;
      st.destination = { ...entry.destination };
      st.isShopOpen = Boolean(entry.isShopOpen);
      st.statusText = entry.statusText;
    }
  }

  pauseNpcForInteraction(npcId: string): void {
    const st = this.states.get(npcId);
    if (st) st.pausedByInteraction = true;
  }

  resumeNpcAfterInteraction(npcId: string): void {
    const st = this.states.get(npcId);
    if (st) st.pausedByInteraction = false;
  }

  /** Steps smooth waypoint movement for all active NPCs in the given Region. */
  stepMovement(deltaMs: number, activeRegionId: string, solidGrid?: readonly (readonly boolean[])[]): void {
    if (!Number.isFinite(deltaMs) || deltaMs <= 0) return;
    const dt = Math.min(0.25, deltaMs / 1000);

    for (const def of this.defs.values()) {
      if (def.regionId !== activeRegionId) continue;
      const st = this.states.get(def.npcId);
      if (!st || st.pausedByInteraction || st.waypointQueue.length === 0) {
        if (st && st.waypointQueue.length === 0) st.moving = false;
        continue;
      }

      const targetTile = st.waypointQueue[0];
      const targetPx = tileToPx(targetTile);
      const dx = targetPx.x - st.x;
      const dy = targetPx.y - st.y;
      const dist = Math.hypot(dx, dy);
      const step = def.moveSpeedPxPerSec * dt;

      if (dist <= step) {
        st.x = targetPx.x;
        st.y = targetPx.y;
        st.waypointQueue.shift();
        st.moving = st.waypointQueue.length > 0;
      } else {
        const nextX = st.x + (dx / dist) * step;
        const nextY = st.y + (dy / dist) * step;
        const ntx = Math.floor(nextX / TILE_SIZE);
        const nty = Math.floor(nextY / TILE_SIZE);
        if (solidGrid?.[nty]?.[ntx]) {
          // Collision safety: skip blocked intermediate step rather than walking through solid walls
          st.moving = false;
          continue;
        }
        st.x = nextX;
        st.y = nextY;
        st.moving = true;
      }
    }
  }
}
