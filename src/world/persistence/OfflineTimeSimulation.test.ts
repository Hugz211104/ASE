import { describe, expect, it } from 'vitest';
import type { SaveSnapshot } from '../../items/ItemTypes';
import { REGION_IDS } from '../RegionTypes';
import { DEFAULT_MAX_OFFLINE_GAME_MINUTES, WorldClockController } from '../WorldClock';
import { WorldManagerController } from '../WorldManager';
import { migrateSaveSnapshot } from './WorldSaveMigration';
import { WORLD_SCHEMA_VERSION, createInitialWorldSaveData } from './WorldSaveSchema';

function makeV3Save(worldSeed = 4040): SaveSnapshot {
  const world = createInitialWorldSaveData(worldSeed, 1_700_000_000_000);
  world.schemaVersion = 3;
  delete world.clock;
  return {
    version: 3,
    currentFloor: 2,
    maxUnlockedFloor: 3,
    dualBladesUnlocked: true,
    potions: 4,
    equipped: { mainHand: null, offHand: null, armor: null },
    bag: [],
    stashedMaterials: { iron_ore: 9, monster_fang: 3, healing_herb: 2, crystal_shard: 1, boss_core: 1 },
    level: 6,
    worldState: world,
    stats: { bestFloor: 3, totalKills: 30 },
  };
}

describe('AS-008 OfflineTimeSimulation & Save v4 Migration', () => {
  it('caps offline advancement at 12 in-game hours and rejects negative/invalid timestamps safely', () => {
    const startWall = 1_700_000_000_000;
    const clock = new WorldClockController({ totalGameMinutes: 8 * 60 }, startWall);

    // 1 real hour offline at 5x scale = 300 game minutes (5 in-game hours) -> Day 1, 13:00
    const res1 = clock.applyOfflineElapsed(startWall + 60 * 60_000);
    expect(res1.appliedGameMinutes).toBe(300);
    expect(res1.capped).toBe(false);
    expect(clock.getCurrentTime().formattedTime).toBe('13:00');

    // 10 real hours offline = 3000 raw game minutes -> capped at 720 (12 in-game hours) -> Day 2, 01:00
    const res2 = clock.applyOfflineElapsed(startWall + 11 * 60 * 60_000);
    expect(res2.appliedGameMinutes).toBe(DEFAULT_MAX_OFFLINE_GAME_MINUTES);
    expect(res2.capped).toBe(true);
    expect(clock.getDayIndex()).toBe(2);
    expect(clock.getCurrentTime().formattedTime).toBe('01:00');

    // System clock moved backwards -> zero elapsed, never subtracts time
    const resBack = clock.applyOfflineElapsed(startWall - 10_000);
    expect(resBack.appliedGameMinutes).toBe(0);
    expect(resBack.invalidTimestamp).toBe(true);
    expect(clock.getDayIndex()).toBe(2);
    expect(clock.getCurrentTime().formattedTime).toBe('01:00');
  });

  it('reconciles Havenfall NPC positions logically after offline time on WorldManager hydrateFromSave', () => {
    const t0 = 1_700_000_000_000;
    const wm1 = new WorldManagerController();
    wm1.initializeNewWorld(777, t0); // Day 1 08:00 (Blacksmith at workshop 8,10)
    expect(wm1.npcSchedules.getState('npc_blacksmith')?.destination).toEqual({ x: 13, y: 20 });
    const exported = wm1.exportWorldSave()!;

    // Reload 3 real hours later (+15 in-game hours, capped at +12h -> 20:00 -> Blacksmith returning home 8,17!)
    const wm2 = new WorldManagerController();
    wm2.hydrateFromSave(exported, t0 + 3 * 60 * 60_000);
    expect(wm2.clock.getCurrentTime().formattedTime).toBe('20:00');
    expect(wm2.npcSchedules.getState('npc_blacksmith')?.destination).toEqual({ x: 13, y: 34 });
  });

  it('migrates v3 -> v4 cleanly while preserving worldSeed, regions & player stats, and rejects corrupted clock', () => {
    const v3 = makeV3Save(4040);
    const res = migrateSaveSnapshot(v3, 1_700_000_000_000);
    expect(res.status).toBe('migrated');
    expect(res.migratedFromVersion).toBe(3);
    expect(res.snapshot?.version).toBe(WORLD_SCHEMA_VERSION);
    expect(res.snapshot?.worldState?.metadata.worldSeed).toBe(4040);
    expect(res.snapshot?.worldState?.regions[REGION_IDS.havenfall]).toBeDefined();
    expect(res.snapshot?.worldState?.clock?.dayIndex).toBe(1);

    // Corrupted clock in v4 must be flagged corrupt
    const badClock = {
      ...res.snapshot!,
      worldState: {
        ...res.snapshot!.worldState!,
        clock: { dayIndex: -5, minuteOfDay: 9999, totalGameMinutes: -1, lastSimulatedWallMs: 0, timeScale: 0 },
      },
    };
    expect(migrateSaveSnapshot(badClock).status).toBe('corrupt');
  });
});
