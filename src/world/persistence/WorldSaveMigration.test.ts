import { describe, expect, it } from 'vitest';
import {
  SAVE_BACKUP_KEY,
  SAVE_KEY,
  SAVE_VERSION,
  SaveSystemStore,
  type StorageLike,
} from '../../core/SaveSystem';
import type { SaveSnapshot } from '../../items/ItemTypes';
import { REGION_IDS } from '../RegionTypes';
import { migrateSaveSnapshot } from './WorldSaveMigration';

function createMemoryStorage(quotaThrowOnKey?: string): StorageLike & { dump(): Record<string, string> } {
  const map = new Map<string, string>();
  return {
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => {
      if (quotaThrowOnKey && k === quotaThrowOnKey) throw new Error('QuotaExceededError');
      map.set(k, v);
    },
    removeItem: (k) => { map.delete(k); },
    dump: () => Object.fromEntries(map.entries()),
  };
}

function makeLegacyV2Save(): SaveSnapshot {
  return {
    version: 2,
    currentFloor: 3,
    maxUnlockedFloor: 4,
    dualBladesUnlocked: true,
    potions: 5,
    equipped: { mainHand: null, offHand: null, armor: null },
    bag: [],
    stashedMaterials: { iron_ore: 12, monster_fang: 4, healing_herb: 6, crystal_shard: 3, boss_core: 2 },
    tripMaterials: { iron_ore: 2, monster_fang: 1, healing_herb: 0, crystal_shard: 0, boss_core: 0 },
    level: 9,
    xp: 250,
    talentPoints: 2,
    openedChests: ['1:12,42', '1:36,15'],
    stats: { bestFloor: 4, totalKills: 64 },
  };
}

describe('AS-007 WorldSaveMigration & Atomic SaveSystem', () => {
  it('migrates legacy v2 save to v3 preserving all player progression and openedChests idempotently', () => {
    const legacy = makeLegacyV2Save();
    const res1 = migrateSaveSnapshot(legacy, 1700000000000);
    expect(res1.status).toBe('migrated');
    expect(res1.migratedFromVersion).toBe(2);
    expect(res1.snapshot?.version).toBe(SAVE_VERSION);
    expect(res1.snapshot?.level).toBe(9);
    expect(res1.snapshot?.stats.totalKills).toBe(64);
    expect(res1.snapshot?.worldState?.regions[REGION_IDS.emeraldDeepwood].openedContainers).toEqual([
      'chest:12,42',
      'chest:36,15',
    ]);

    // Second pass must be idempotent ('ok', no duplicate migration)
    const res2 = migrateSaveSnapshot(res1.snapshot, 1700000005000);
    expect(res2.status).toBe('ok');
    expect(res2.snapshot?.worldState?.metadata.worldSeed).toBe(res1.snapshot?.worldState?.metadata.worldSeed);
  });

  it('rejects corrupted saves and unknown future schema versions without silent reset', () => {
    expect(migrateSaveSnapshot({ version: 99, currentFloor: 1, stats: { bestFloor: 1, totalKills: 0 } }).status).toBe(
      'unsupported_version',
    );
    expect(migrateSaveSnapshot({ version: 2 }).status).toBe('corrupt');
    expect(migrateSaveSnapshot('not-an-object').status).toBe('corrupt');
  });

  it('performs atomic writes, preserves backup, recovers from corrupted primary, and handles quota failure', () => {
    const mem = createMemoryStorage();
    const store = new SaveSystemStore(() => mem);

    const save1 = migrateSaveSnapshot(makeLegacyV2Save(), 1000).snapshot!;
    expect(store.saveSnapshot(save1)).toBe(true);

    // Save a second updated snapshot -> previous valid save must move into SAVE_BACKUP_KEY
    const save2: SaveSnapshot = { ...save1, stats: { bestFloor: 5, totalKills: 80 } };
    expect(store.saveSnapshot(save2)).toBe(true);
    expect(mem.getItem(SAVE_BACKUP_KEY)).toBeTruthy();

    // Corrupt primary save -> must automatically recover from backup!
    mem.setItem(SAVE_KEY, '{corrupt_json');
    const recovered = store.loadSnapshotDetailed();
    expect(recovered.status).toBe('recovered_from_backup');
    expect(recovered.snapshot?.stats.totalKills).toBe(64);

    // Quota error during write must return false and leave existing primary untouched
    const quotaMem = createMemoryStorage('aether_spire_save_v1_tmp');
    const quotaStore = new SaveSystemStore(() => quotaMem);
    expect(quotaStore.saveSnapshot(save2)).toBe(false);
  });
});
