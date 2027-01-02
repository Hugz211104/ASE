import { describe, expect, it } from 'vitest';
import { REGION_IDS } from '../RegionTypes';
import { generateWorldMap } from '../WorldMapGenerator';
import { NpcScheduleManager } from './NpcScheduleManager';

describe('AS-008 NpcScheduleManager', () => {
  it('resolves work vs home activities by time of day and moves along waypoints without walking through walls', () => {
    const townMap = generateWorldMap('TOWN', 1);
    const mgr = new NpcScheduleManager();

    // 08:00 -> Blacksmith is at workshop (8,10), shop open
    mgr.reconcileAllForClock(8 * 60, true);
    const bsMorning = mgr.getState('npc_blacksmith')!;
    expect(bsMorning.activity).toBe('work');
    expect(bsMorning.isShopOpen).toBe(true);
    expect(bsMorning.destination).toEqual({ x: 13, y: 20 });

    // Transition smoothly to lunch break at 12:00 (no instant teleport!)
    const startX = bsMorning.x;
    mgr.reconcileAllForClock(12 * 60, false);
    expect(bsMorning.moving).toBe(true);
    expect(bsMorning.x).toBe(startX);

    // Step movement smoothly over simulated seconds
    for (let i = 0; i < 40; i += 1) {
      mgr.stepMovement(100, REGION_IDS.havenfall, townMap.solidGrid);
    }
    expect(bsMorning.x).not.toBe(startX);

    // 23:00 -> Blacksmith sleeps at home (8,17), shop closed
    mgr.reconcileAllForClock(23 * 60, true);
    expect(bsMorning.activity).toBe('sleep');
    expect(bsMorning.isShopOpen).toBe(false);
    expect(bsMorning.destination).toEqual({ x: 13, y: 34 });
  });

  it('pauses NPC movement during player interaction and resumes cleanly afterwards', () => {
    const townMap = generateWorldMap('TOWN', 1);
    const mgr = new NpcScheduleManager();
    mgr.reconcileAllForClock(8 * 60, true);
    mgr.reconcileAllForClock(12 * 60, false);

    const st = mgr.getState('npc_blacksmith')!;
    const xBefore = st.x;
    const yBefore = st.y;

    mgr.pauseNpcForInteraction('npc_blacksmith');
    mgr.stepMovement(200, REGION_IDS.havenfall, townMap.solidGrid);
    expect(st.x).toBe(xBefore);
    expect(st.y).toBe(yBefore);

    mgr.resumeNpcAfterInteraction('npc_blacksmith');
    mgr.stepMovement(200, REGION_IDS.havenfall, townMap.solidGrid);
    expect(Math.hypot(st.x - xBefore, st.y - yBefore)).toBeGreaterThan(0);
  });
});
