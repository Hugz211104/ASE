import { describe, expect, it } from 'vitest';
import { emptyMaterialBag, type SaveSnapshot } from '../items/ItemTypes';
import {
  buildProfileUpdatePayload,
  buildSaveRowPayload,
  resolveCloudMerge,
} from './CloudSaveModel';

function makeSnapshot(overrides: Partial<SaveSnapshot> = {}): SaveSnapshot {
  return {
    version: 2,
    heroClass: 'katana',
    currentFloor: 3,
    maxUnlockedFloor: 5,
    dualBladesUnlocked: false,
    potions: 4,
    equipped: { mainHand: null, offHand: null, armor: null },
    bag: [],
    stashedMaterials: emptyMaterialBag(),
    level: 12,
    stats: {
      bestFloor: 5,
      totalKills: 87,
    },
    ...overrides,
  };
}

describe('CloudSaveService helpers', () => {
  it('builds a normalized ase_saves row payload from SaveSnapshot', () => {
    const snap = makeSnapshot();
    const row = buildSaveRowPayload('user-123', snap);
    expect(row.user_id).toBe('user-123');
    expect(row.slot_key).toBe('main');
    expect(row.schema_version).toBe(2);
    expect(row.hero_class).toBe('katana');
    expect(row.level).toBe(12);
    expect(row.current_floor).toBe(3);
    expect(row.best_floor).toBe(5);
    expect(row.total_kills).toBe(87);
    expect(row.snapshot).toBe(snap);
  });

  it('builds profile summary update payload', () => {
    const snap = makeSnapshot({ heroClass: 'bow', stats: { bestFloor: 9, totalKills: 210 } });
    const prof = buildProfileUpdatePayload('user-456', snap, 'en');
    expect(prof).toEqual({
      user_id: 'user-456',
      preferred_class: 'bow',
      preferred_lang: 'en',
      best_floor: 9,
      best_kills: 210,
    });
  });

  it('resolves cloud-vs-local merge deterministically', () => {
    const localSnap = makeSnapshot({ currentFloor: 2, stats: { bestFloor: 2, totalKills: 10 } });
    const cloudSnap = makeSnapshot({ currentFloor: 6, stats: { bestFloor: 8, totalKills: 99 } });

    expect(resolveCloudMerge(localSnap, cloudSnap)).toEqual({
      action: 'use_cloud',
      snapshot: cloudSnap,
    });
    expect(resolveCloudMerge(localSnap, null)).toEqual({
      action: 'upload_local',
      snapshot: localSnap,
    });
    expect(resolveCloudMerge(null, null)).toEqual({ action: 'none' });
  });
});
