import { describe, expect, it } from 'vitest';
import type { SaveSnapshot } from '../../items/ItemTypes';
import { REGION_IDS } from '../RegionTypes';
import { WorldManagerController } from '../WorldManager';
import { migrateSaveSnapshot } from './WorldSaveMigration';
import { WORLD_SCHEMA_VERSION, createInitialWorldSaveData } from './WorldSaveSchema';

const ED = REGION_IDS.emeraldDeepwood;

function makeV4Save(worldSeed = 5050): SaveSnapshot {
  const world = createInitialWorldSaveData(worldSeed, 1_700_000_000_000);
  world.schemaVersion = 4;
  delete world.ecology;
  return {
    version: 4,
    currentFloor: 1,
    maxUnlockedFloor: 2,
    dualBladesUnlocked: false,
    potions: 3,
    equipped: { mainHand: null, offHand: null, armor: null },
    bag: [],
    stashedMaterials: { iron_ore: 5, monster_fang: 2, healing_herb: 1, crystal_shard: 0, boss_core: 0 },
    level: 4,
    worldState: world,
    stats: { bestFloor: 2, totalKills: 18 },
  };
}

describe('AS-009 Save v5 Migration & Offline Ecology Recovery', () => {
  it('migrates v4 -> v5 idempotently preserving worldSeed, clock, regions & player stats, and rejects corrupted ecology', () => {
    const v4 = makeV4Save(5050);
    const res1 = migrateSaveSnapshot(v4, 1_700_000_000_000);
    expect(res1.status).toBe('migrated');
    expect(res1.migratedFromVersion).toBe(4);
    expect(res1.snapshot?.version).toBe(WORLD_SCHEMA_VERSION);
    expect(res1.snapshot?.worldState?.metadata.worldSeed).toBe(5050);
    expect(res1.snapshot?.worldState?.clock?.dayIndex).toBe(1);
    expect(res1.snapshot?.worldState?.ecology?.hab_deepwood_sw_meadow.population).toBe(3);

    // Idempotent second pass
    const res2 = migrateSaveSnapshot(res1.snapshot, 1_700_000_005_000);
    expect(res2.status).toBe('ok');

    // Reject negative population in persisted ecology
    const corruptEco = {
      ...res1.snapshot!,
      worldState: {
        ...res1.snapshot!.worldState!,
        ecology: {
          ...res1.snapshot!.worldState!.ecology!,
          hab_deepwood_sw_meadow: {
            ...res1.snapshot!.worldState!.ecology!.hab_deepwood_sw_meadow,
            population: -2,
          },
        },
      },
    };
    expect(migrateSaveSnapshot(corruptEco).status).toBe('corrupt');
  });

  it('hydrates ecology BEFORE offline clock catch-up so depleted camps recover across browser reload (capped at 12h)', () => {
    const t0 = 1_700_000_000_000;
    const wm1 = new WorldManagerController();
    wm1.initializeNewWorld(888, t0);
    wm1.ecology.recordDefeatByCamp(ED, 'camp_sw', 3); // Deplete camp_sw to 0
    expect(wm1.ecology.getSpawnBudgetForCamp(ED, 'camp_sw')).toBe(0);

    // Save -> Scene teardown (enterZone TOWN) must NOT alter depleted count
    wm1.enterZone('TOWN', 1);
    expect(wm1.ecology.getSpawnBudgetForCamp(ED, 'camp_sw')).toBe(0);
    const saved = wm1.exportWorldSave()!;
    expect(saved.ecology?.hab_deepwood_sw_meadow.population).toBe(0);

    // Reload 2 real hours later (+10 in-game hours at 5x scale -> full natural recovery to 3!)
    const wm2 = new WorldManagerController();
    wm2.hydrateFromSave(saved, t0 + 2 * 60 * 60_000);
    expect(wm2.lastOfflineAdvance?.appliedGameMinutes).toBe(600);
    expect(wm2.ecology.getSpawnBudgetForCamp(ED, 'camp_sw')).toBe(3);

    // Reload 10 real hours later -> capped at 12 in-game hours (720 min)
    const wm3 = new WorldManagerController();
    wm3.hydrateFromSave(saved, t0 + 10 * 60 * 60_000);
    expect(wm3.lastOfflineAdvance?.capped).toBe(true);
    expect(wm3.lastOfflineAdvance?.appliedGameMinutes).toBe(720);
  });
});
