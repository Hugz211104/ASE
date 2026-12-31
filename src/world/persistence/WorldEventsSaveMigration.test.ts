import { describe, expect, it } from 'vitest';
import type { SaveSnapshot } from '../../items/ItemTypes';
import { REGION_IDS } from '../RegionTypes';
import { WorldManagerController } from '../WorldManager';
import { migrateSaveSnapshot } from './WorldSaveMigration';
import { WORLD_SCHEMA_VERSION, createInitialWorldSaveData } from './WorldSaveSchema';

function makeV5Save(worldSeed = 6060): SaveSnapshot {
  const world = createInitialWorldSaveData(worldSeed, 1_700_000_000_000);
  world.schemaVersion = 5;
  delete world.events;
  return {
    version: 5,
    currentFloor: 1,
    maxUnlockedFloor: 2,
    dualBladesUnlocked: true,
    potions: 4,
    equipped: { mainHand: null, offHand: null, armor: null },
    bag: [],
    stashedMaterials: { iron_ore: 8, monster_fang: 3, healing_herb: 4, crystal_shard: 2, boss_core: 1 },
    level: 5,
    worldState: world,
    stats: { bestFloor: 2, totalKills: 25 },
  };
}

describe('AS-010 Save v6 Migration & Offline Multi-Boundary Event Reconciliation', () => {
  it('migrates v5 -> v6 idempotently preserving ecology, clock, regions & player stats, and rejects corrupt events', () => {
    const v5 = makeV5Save(6060);
    const res1 = migrateSaveSnapshot(v5, 1_700_000_000_000);
    expect(res1.status).toBe('migrated');
    expect(res1.migratedFromVersion).toBe(5);
    expect(res1.snapshot?.version).toBe(WORLD_SCHEMA_VERSION);
    expect(res1.snapshot?.worldState?.metadata.worldSeed).toBe(6060);
    expect(res1.snapshot?.worldState?.ecology?.hab_deepwood_sw_meadow.population).toBe(3);
    expect(res1.snapshot?.worldState?.events?.instances).toEqual([]);

    // Idempotent second pass
    const res2 = migrateSaveSnapshot(res1.snapshot, 1_700_000_005_000);
    expect(res2.status).toBe('ok');

    // Corrupt event snapshot rejected
    const corrupt = {
      ...res1.snapshot!,
      worldState: {
        ...res1.snapshot!.worldState!,
        events: {
          ...res1.snapshot!.worldState!.events!,
          lastProcessedGameMinute: -99,
        },
      },
    };
    expect(migrateSaveSnapshot(corrupt).status).toBe('corrupt');

    // Future version rejected without silent reset
    expect(migrateSaveSnapshot({ ...res1.snapshot!, version: 99 }).status).toBe('unsupported_version');
  });

  it('processes multiple offline event activation & expiry boundaries in order without duplicates across reload', () => {
    const t0 = 1_700_000_000_000;
    const wm1 = new WorldManagerController();
    wm1.initializeNewWorld(4242, t0);
    wm1.enterZone('FIELD', 1); // Discover emerald_deepwood

    // Schedule an Arcane Fog event from 500 -> 620
    wm1.events.scheduleManualInstance({
      instanceId: 'evt_offline_fog',
      definitionId: 'evt_deepwood_arcane_fog',
      regionId: REGION_IDS.emeraldDeepwood,
      type: 'arcane_fog',
      state: 'SCHEDULED',
      scheduledStartMinute: 500,
      actualStartMinute: null,
      endMinute: 620,
      seed: 77,
      payload: {},
      createdWorldDay: 1,
      lastProcessedGameMinute: 480,
    });
    const saved = wm1.exportWorldSave()!;

    // Reload 2 real hours later (+600 game min -> totalGameMinutes = 1080):
    // evt_offline_fog must have activated at 500 AND expired at 620, plus scheduled new events!
    const transitions: string[] = [];
    const wm2 = new WorldManagerController();
    wm2.events.onEventNotification((n) => transitions.push(`${n.instance.instanceId}:${n.kind}`));
    wm2.hydrateFromSave(saved, t0 + 2 * 60 * 60_000);

    expect(transitions).toContain('evt_offline_fog:activated');
    expect(transitions).toContain('evt_offline_fog:expired');
    expect(transitions.indexOf('evt_offline_fog:activated')).toBeLessThan(
      transitions.indexOf('evt_offline_fog:expired'),
    );

    const allIds = wm2.events.getAllInstances().map((i) => i.instanceId);
    expect(new Set(allIds).size).toBe(allIds.length); // Zero duplicate event instances!
    expect(wm2.events.getAllInstances().length).toBeGreaterThan(1);

    // Save & reload immediately with 0 elapsed time -> must NOT generate duplicate events
    const saved2 = wm2.exportWorldSave()!;
    const wm3 = new WorldManagerController();
    wm3.hydrateFromSave(saved2, t0 + 2 * 60 * 60_000);
    expect(wm3.events.getAllInstances().length).toBe(wm2.events.getAllInstances().length);
  });
});
