import type { SaveSnapshot } from '../items/ItemTypes';
import { WorldManager } from '../world/WorldManager';
import { migrateSaveSnapshot } from '../world/persistence/WorldSaveMigration';
import { WORLD_SCHEMA_VERSION } from '../world/persistence/WorldSaveSchema';
import { validateSaveSnapshot } from '../world/persistence/WorldSaveValidator';

export const SAVE_KEY = 'aether_spire_save_v1';
export const SAVE_TMP_KEY = 'aether_spire_save_v1_tmp';
export const SAVE_BACKUP_KEY = 'aether_spire_save_v1_backup';
const LEGACY_SAVE_KEY = 'sao_openworld_save_v1';
export const SAVE_VERSION = WORLD_SCHEMA_VERSION;

export interface SaveRecord {
  bestFloor: number;
  bestKills: number;
}

export interface SaveLoadResult {
  readonly status: 'ok' | 'migrated' | 'recovered_from_backup' | 'not_found' | 'corrupt' | 'unsupported_version';
  readonly snapshot: SaveSnapshot | null;
  readonly migratedFromVersion?: number;
  readonly error?: string;
}

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

function defaultStorage(): StorageLike | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export class SaveSystemStore {
  private cloudHook?: (snapshot: SaveSnapshot) => void;

  constructor(private readonly getStorage: () => StorageLike | null = defaultStorage) {}

  setCloudSyncHook(hook?: (snapshot: SaveSnapshot) => void): void {
    this.cloudHook = hook;
  }

  hasSave(): boolean {
    try {
      const st = this.getStorage();
      if (!st) return false;
      return Boolean(st.getItem(SAVE_KEY) || st.getItem(SAVE_BACKUP_KEY) || st.getItem(LEGACY_SAVE_KEY));
    } catch {
      return false;
    }
  }

  private parseAndMigrate(raw: string): SaveLoadResult {
    try {
      const parsed: unknown = JSON.parse(raw);
      const res = migrateSaveSnapshot(parsed);
      return {
        status: res.status,
        snapshot: res.snapshot,
        migratedFromVersion: res.migratedFromVersion,
        error: res.error,
      };
    } catch (err) {
      return {
        status: 'corrupt',
        snapshot: null,
        error: err instanceof Error ? err.message : 'JSON parse failed.',
      };
    }
  }

  loadSnapshotDetailed(): SaveLoadResult {
    const st = this.getStorage();
    if (!st) return { status: 'not_found', snapshot: null };

    const primaryRaw = st.getItem(SAVE_KEY) ?? st.getItem(LEGACY_SAVE_KEY);
    if (!primaryRaw) {
      const backupRaw = st.getItem(SAVE_BACKUP_KEY);
      if (!backupRaw) return { status: 'not_found', snapshot: null };
      const backupRes = this.parseAndMigrate(backupRaw);
      if (backupRes.snapshot) {
        return { ...backupRes, status: 'recovered_from_backup' };
      }
      return backupRes;
    }

    const primaryRes = this.parseAndMigrate(primaryRaw);
    if (primaryRes.snapshot) return primaryRes;

    // Never silently overwrite an unknown future version
    if (primaryRes.status === 'unsupported_version') {
      return primaryRes;
    }

    // Attempt automatic recovery from last known good backup
    const backupRaw = st.getItem(SAVE_BACKUP_KEY);
    if (backupRaw) {
      const backupRes = this.parseAndMigrate(backupRaw);
      if (backupRes.snapshot) {
        return { ...backupRes, status: 'recovered_from_backup' };
      }
    }

    return primaryRes;
  }

  loadSnapshot(): SaveSnapshot | null {
    return this.loadSnapshotDetailed().snapshot;
  }

  /**
   * Atomic write procedure:
   * 1. Attach WorldManager snapshot & version
   * 2. Validate payload
   * 3. Write to _tmp key -> read back & re-validate
   * 4. Preserve previous valid active save in _backup
   * 5. Promote serialized payload to active key & remove _tmp
   */
  saveSnapshot(snapshot: SaveSnapshot): boolean {
    return this.writeSnapshot(snapshot, true);
  }

  saveSnapshotLocalOnly(snapshot: SaveSnapshot): boolean {
    return this.writeSnapshot(snapshot, false);
  }

  private writeSnapshot(snapshot: SaveSnapshot, notifyCloud: boolean): boolean {
    const st = this.getStorage();
    if (!st) return false;
    try {
      const worldState = snapshot.worldState ?? WorldManager.exportWorldSave();
      const payload: SaveSnapshot = {
        ...snapshot,
        version: SAVE_VERSION,
        ...(worldState ? { worldState } : {}),
      };
      const preCheck = validateSaveSnapshot(payload);
      if (!preCheck.ok) return false;

      const serialized = JSON.stringify(payload);
      st.setItem(SAVE_TMP_KEY, serialized);

      const verifyRaw = st.getItem(SAVE_TMP_KEY);
      if (!verifyRaw) return false;
      const verifyParsed: unknown = JSON.parse(verifyRaw);
      if (!validateSaveSnapshot(verifyParsed).ok) return false;

      // Preserve previous valid save as backup before overwriting active key
      const prevRaw = st.getItem(SAVE_KEY);
      if (prevRaw && prevRaw !== serialized) {
        try {
          const prevCheck = this.parseAndMigrate(prevRaw);
          if (prevCheck.snapshot) {
            st.setItem(SAVE_BACKUP_KEY, prevRaw);
          }
        } catch {
          // Do not block primary save if backup write hits quota
        }
      }

      st.setItem(SAVE_KEY, serialized);
      st.removeItem(SAVE_TMP_KEY);
      if (notifyCloud && this.cloudHook) {
        this.cloudHook(payload);
      }
      return true;
    } catch {
      try {
        st.removeItem(SAVE_TMP_KEY);
      } catch {
        // Ignore cleanup failure
      }
      return false;
    }
  }

  clearSave(): void {
    try {
      const st = this.getStorage();
      if (!st) return;
      st.removeItem(SAVE_KEY);
      st.removeItem(SAVE_TMP_KEY);
      st.removeItem(SAVE_BACKUP_KEY);
      st.removeItem(LEGACY_SAVE_KEY);
    } catch {
      // Ignore
    }
  }

  load(): SaveRecord {
    const snap = this.loadSnapshot();
    if (!snap) return { bestFloor: 1, bestKills: 0 };
    return {
      bestFloor: Math.max(1, Number(snap.stats?.bestFloor) || 1),
      bestKills: Math.max(0, Number(snap.stats?.totalKills) || 0),
    };
  }
}

export const SaveSystem = new SaveSystemStore();
