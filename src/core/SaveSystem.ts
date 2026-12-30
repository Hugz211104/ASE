import type { SaveSnapshot } from '../items/ItemTypes';

const SAVE_KEY = 'aether_spire_save_v1';
const LEGACY_SAVE_KEY = 'sao_openworld_save_v1';
export const SAVE_VERSION = 2;
const MIN_SUPPORTED_SAVE_VERSION = 1;

export interface SaveRecord {
  bestFloor: number;
  bestKills: number;
}

class SaveSystemStore {
  hasSave(): boolean {
    try {
      return Boolean(window.localStorage.getItem(SAVE_KEY) || window.localStorage.getItem(LEGACY_SAVE_KEY));
    } catch {
      return false;
    }
  }

  loadSnapshot(): SaveSnapshot | null {
    try {
      const raw = window.localStorage.getItem(SAVE_KEY) ?? window.localStorage.getItem(LEGACY_SAVE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as Partial<SaveSnapshot>;
      if (
        !parsed ||
        typeof parsed !== 'object' ||
        typeof parsed.version !== 'number' ||
        parsed.version < MIN_SUPPORTED_SAVE_VERSION ||
        parsed.version > SAVE_VERSION
      ) {
        return null;
      }
      return parsed as SaveSnapshot;
    } catch {
      return null;
    }
  }

  saveSnapshot(snapshot: SaveSnapshot): void {
    try {
      const payload: SaveSnapshot = { ...snapshot, version: SAVE_VERSION };
      window.localStorage.setItem(SAVE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota / privacy mode errors
    }
  }

  clearSave(): void {
    try {
      window.localStorage.removeItem(SAVE_KEY);
      window.localStorage.removeItem(LEGACY_SAVE_KEY);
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
