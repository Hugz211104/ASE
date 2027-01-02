import type { SaveSnapshot } from '../items/ItemTypes';
import { WORLD_SCHEMA_VERSION } from '../world/persistence/WorldSaveSchema';

export type CloudSyncStatus = 'idle' | 'syncing' | 'synced' | 'error';

export interface SaveRowPayload {
  user_id: string;
  slot_key: string;
  schema_version: number;
  hero_class: string;
  level: number;
  current_floor: number;
  best_floor: number;
  total_kills: number;
  snapshot: SaveSnapshot;
}

export interface ProfileRowPayload {
  user_id: string;
  preferred_class: string;
  preferred_lang: 'vi' | 'en';
  best_floor: number;
  best_kills: number;
}

export type CloudMergeDecision =
  | { action: 'use_cloud'; snapshot: SaveSnapshot }
  | { action: 'upload_local'; snapshot: SaveSnapshot }
  | { action: 'none' };

export const DEFAULT_SLOT_KEY = 'main';

export function buildSaveRowPayload(
  userId: string,
  snapshot: SaveSnapshot,
  slotKey = DEFAULT_SLOT_KEY,
): SaveRowPayload {
  const level = Math.max(1, Math.floor(Number(snapshot.level) || 1));
  const currentFloor = Math.max(1, Math.floor(Number(snapshot.currentFloor) || 1));
  const bestFloor = Math.max(currentFloor, Math.floor(Number(snapshot.stats?.bestFloor) || 1));
  const totalKills = Math.max(0, Math.floor(Number(snapshot.stats?.totalKills) || 0));
  return {
    user_id: userId,
    slot_key: slotKey,
    schema_version: Math.max(1, Math.floor(Number(snapshot.version) || WORLD_SCHEMA_VERSION)),
    hero_class: snapshot.heroClass ?? 'longsword',
    level,
    current_floor: currentFloor,
    best_floor: bestFloor,
    total_kills: totalKills,
    snapshot,
  };
}

export function buildProfileUpdatePayload(
  userId: string,
  snapshot: SaveSnapshot,
  lang: 'vi' | 'en',
): ProfileRowPayload {
  const row = buildSaveRowPayload(userId, snapshot);
  return {
    user_id: userId,
    preferred_class: row.hero_class,
    preferred_lang: lang,
    best_floor: row.best_floor,
    best_kills: row.total_kills,
  };
}

/**
 * Resolves initial sync when a user signs in:
 * - If cloud already has a valid save, cloud wins (multi-device continuity).
 * - Otherwise if local guest save exists, migrate it up to the user's cloud slot.
 */
export function resolveCloudMerge(
  localSnap: SaveSnapshot | null,
  cloudSnap: SaveSnapshot | null,
): CloudMergeDecision {
  if (cloudSnap) return { action: 'use_cloud', snapshot: cloudSnap };
  if (localSnap) return { action: 'upload_local', snapshot: localSnap };
  return { action: 'none' };
}
