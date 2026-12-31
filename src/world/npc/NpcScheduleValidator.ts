import type { TileCoord } from '../../config/constants';
import { RegionRegistry, type RegionRegistryStore } from '../RegionRegistry';
import { MINUTES_PER_DAY } from '../WorldClock';
import type { NpcScheduleDefinition } from './NpcScheduleTypes';

export interface ScheduleValidationResult {
  readonly ok: boolean;
  readonly errors: readonly string[];
}

function isTileWalkable(coord: TileCoord, solidGrid?: readonly (readonly boolean[])[]): boolean {
  if (!solidGrid) return true;
  const row = solidGrid[coord.y];
  if (!row || coord.x < 0 || coord.x >= row.length) return false;
  return !row[coord.x];
}

export function validateNpcSchedules(
  definitions: readonly NpcScheduleDefinition[],
  registry: RegionRegistryStore = RegionRegistry,
  solidGridByRegion?: Readonly<Record<string, readonly (readonly boolean[])[]>>,
): ScheduleValidationResult {
  const errors: string[] = [];
  const seenNpcIds = new Set<string>();

  for (const def of definitions) {
    if (!def.npcId || seenNpcIds.has(def.npcId)) {
      errors.push(`Duplicate or empty npcId "${def.npcId}".`);
    }
    seenNpcIds.add(def.npcId);

    const regionDef = registry.get(def.regionId);
    if (!regionDef) {
      errors.push(`NPC "${def.npcId}" references unknown region "${def.regionId}".`);
      continue;
    }

    const solidGrid = solidGridByRegion?.[def.regionId];
    if (!isTileWalkable(def.homeLocation, solidGrid)) {
      errors.push(`NPC "${def.npcId}" home (${def.homeLocation.x},${def.homeLocation.y}) is blocked.`);
    }
    if (!isTileWalkable(def.workplaceLocation, solidGrid)) {
      errors.push(`NPC "${def.npcId}" workplace (${def.workplaceLocation.x},${def.workplaceLocation.y}) is blocked.`);
    }

    if (def.schedule.length === 0) {
      errors.push(`NPC "${def.npcId}" has an empty schedule.`);
      continue;
    }

    const seenEntryIds = new Set<string>();
    const covered = new Uint8Array(MINUTES_PER_DAY);

    for (const entry of def.schedule) {
      if (!entry.id || seenEntryIds.has(entry.id)) {
        errors.push(`Duplicate or empty schedule entry "${entry.id}" on NPC "${def.npcId}".`);
      }
      seenEntryIds.add(entry.id);

      if (!registry.get(entry.regionId)) {
        errors.push(`Entry "${entry.id}" references unknown region "${entry.regionId}".`);
      }
      if (
        entry.startMinute < 0 ||
        entry.startMinute >= MINUTES_PER_DAY ||
        entry.endMinute <= entry.startMinute ||
        entry.endMinute > MINUTES_PER_DAY
      ) {
        errors.push(`Entry "${entry.id}" has invalid time range [${entry.startMinute}, ${entry.endMinute}).`);
      } else {
        for (let m = entry.startMinute; m < entry.endMinute; m += 1) {
          if (covered[m] > 0) {
            errors.push(`Entry "${entry.id}" overlaps another schedule entry at minute ${m} on NPC "${def.npcId}".`);
            break;
          }
          covered[m] = 1;
        }
      }

      const entryGrid = solidGridByRegion?.[entry.regionId];
      if (!isTileWalkable(entry.destination, entryGrid)) {
        errors.push(`Entry "${entry.id}" destination (${entry.destination.x},${entry.destination.y}) is blocked.`);
      }
      if (entry.waypoints) {
        for (const wp of entry.waypoints) {
          if (!isTileWalkable(wp, entryGrid)) {
            errors.push(`Entry "${entry.id}" waypoint (${wp.x},${wp.y}) is blocked.`);
          }
        }
      }
    }
  }

  return { ok: errors.length === 0, errors };
}
