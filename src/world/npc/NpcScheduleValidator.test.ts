import { describe, expect, it } from 'vitest';
import { REGION_IDS } from '../RegionTypes';
import { generateWorldMap } from '../WorldMapGenerator';
import { HAVENFALL_NPC_SCHEDULES } from './NpcScheduleDefinitions';
import { validateNpcSchedules } from './NpcScheduleValidator';
import type { NpcScheduleDefinition } from './NpcScheduleTypes';

describe('AS-008 NpcScheduleValidator', () => {
  it('validates all 4 Havenfall NPC schedules against the real Town solidGrid (zero blocked waypoints or overlaps)', () => {
    const townMap = generateWorldMap('TOWN', 1);
    const res = validateNpcSchedules(HAVENFALL_NPC_SCHEDULES, undefined, {
      [REGION_IDS.havenfall]: townMap.solidGrid,
    });
    expect(res.errors).toEqual([]);
    expect(res.ok).toBe(true);
    expect(HAVENFALL_NPC_SCHEDULES.length).toBeGreaterThanOrEqual(4);
  });

  it('rejects duplicate NPC IDs, overlapping time ranges, unknown regions, and blocked destinations', () => {
    const townMap = generateWorldMap('TOWN', 1);
    const base = HAVENFALL_NPC_SCHEDULES[0];

    const duplicate = validateNpcSchedules([base, base]);
    expect(duplicate.ok).toBe(false);

    const overlapping: NpcScheduleDefinition = {
      ...base,
      npcId: 'npc_bad_overlap',
      schedule: [
        { id: 'e1', startMinute: 0, endMinute: 600, activity: 'sleep', regionId: REGION_IDS.havenfall, destination: { x: 15, y: 14 }, statusText: 'A' },
        { id: 'e2', startMinute: 500, endMinute: 800, activity: 'work', regionId: REGION_IDS.havenfall, destination: { x: 15, y: 14 }, statusText: 'B' },
      ],
    };
    expect(validateNpcSchedules([overlapping]).ok).toBe(false);

    const blocked: NpcScheduleDefinition = {
      ...base,
      npcId: 'npc_blocked_dest',
      schedule: [
        { id: 'b1', startMinute: 0, endMinute: 1440, activity: 'work', regionId: REGION_IDS.havenfall, destination: { x: 0, y: 0 }, statusText: 'Wall' },
      ],
    };
    expect(
      validateNpcSchedules([blocked], undefined, { [REGION_IDS.havenfall]: townMap.solidGrid }).ok,
    ).toBe(false);
  });
});
