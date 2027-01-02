import type { SaveSnapshot } from '../items/ItemTypes';
import { migrateSaveSnapshot } from '../world/persistence/WorldSaveMigration';
import {
  buildProfileUpdatePayload,
  buildSaveRowPayload,
  DEFAULT_SLOT_KEY,
  resolveCloudMerge,
  type CloudMergeDecision,
  type CloudSyncStatus,
} from './CloudSaveModel';
import { I18n } from './I18n';
import { SaveSystem } from './SaveSystem';
import { getSupabaseClient } from './SupabaseClient';

export {
  buildProfileUpdatePayload,
  buildSaveRowPayload,
  DEFAULT_SLOT_KEY,
  resolveCloudMerge,
  type CloudMergeDecision,
  type CloudSyncStatus,
  type ProfileRowPayload,
  type SaveRowPayload,
} from './CloudSaveModel';

const SYNC_DEBOUNCE_MS = 1200;

class CloudSaveController {
  private activeUserId: string | null = null;
  private status: CloudSyncStatus = 'idle';
  private lastError: string | null = null;
  private debounceTimer: ReturnType<typeof setTimeout> | null = null;
  private pendingSnapshot: SaveSnapshot | null = null;
  private readonly listeners = new Set<() => void>();

  getStatus(): CloudSyncStatus { return this.status; }
  getLastError(): string | null { return this.lastError; }

  onStatusChange(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => { this.listeners.delete(listener); };
  }

  private setStatus(status: CloudSyncStatus, error: string | null = null): void {
    this.status = status;
    this.lastError = error;
    for (const fn of this.listeners) fn();
  }

  setActiveUser(userId: string | null): void {
    this.activeUserId = userId;
    if (!userId) {
      this.cancelPending();
      this.setStatus('idle', null);
    }
  }

  private cancelPending(): void {
    if (this.debounceTimer !== null) {
      clearTimeout(this.debounceTimer);
      this.debounceTimer = null;
    }
    this.pendingSnapshot = null;
  }

  async fetchCloudSave(userId: string, slotKey = DEFAULT_SLOT_KEY): Promise<SaveSnapshot | null> {
    const sb = getSupabaseClient();
    if (!sb) return null;
    const { data, error } = await sb
      .from('ase_saves')
      .select('snapshot, revision, updated_at')
      .eq('user_id', userId)
      .eq('slot_key', slotKey)
      .maybeSingle();
    if (error || !data || !data.snapshot) return null;
    const migrated = migrateSaveSnapshot(data.snapshot);
    return migrated.snapshot;
  }

  async upsertCloudSave(
    userId: string,
    snapshot: SaveSnapshot,
    slotKey = DEFAULT_SLOT_KEY,
  ): Promise<boolean> {
    const sb = getSupabaseClient();
    if (!sb) return false;
    this.setStatus('syncing', null);
    const saveRow = buildSaveRowPayload(userId, snapshot, slotKey);
    const { error: saveErr } = await sb
      .from('ase_saves')
      .upsert(saveRow, { onConflict: 'user_id,slot_key' });
    if (saveErr) {
      this.setStatus('error', saveErr.message);
      return false;
    }
    const lang: 'vi' | 'en' = I18n.getLang() === 'en' ? 'en' : 'vi';
    const profileRow = buildProfileUpdatePayload(userId, snapshot, lang);
    const { error: profErr } = await sb
      .from('ase_profiles')
      .upsert(profileRow, { onConflict: 'user_id', ignoreDuplicates: false });
    if (profErr) {
      this.setStatus('error', profErr.message);
      return false;
    }
    this.setStatus('synced', null);
    return true;
  }

  async clearActiveUserSave(slotKey = DEFAULT_SLOT_KEY): Promise<boolean> {
    this.cancelPending();
    if (!this.activeUserId) return false;
    const sb = getSupabaseClient();
    if (!sb) return false;
    this.setStatus('syncing', null);
    const { error } = await sb
      .from('ase_saves')
      .delete()
      .eq('user_id', this.activeUserId)
      .eq('slot_key', slotKey);
    if (error) {
      this.setStatus('error', error.message);
      return false;
    }
    this.setStatus('synced', null);
    return true;
  }

  async syncForUser(userId: string): Promise<CloudMergeDecision> {
    this.setActiveUser(userId);
    this.setStatus('syncing', null);
    const cloudSnap = await this.fetchCloudSave(userId);
    const localSnap = SaveSystem.loadSnapshot();
    const decision = resolveCloudMerge(localSnap, cloudSnap);
    if (decision.action === 'use_cloud') {
      SaveSystem.saveSnapshotLocalOnly(decision.snapshot);
      this.setStatus('synced', null);
    } else if (decision.action === 'upload_local') {
      await this.upsertCloudSave(userId, decision.snapshot);
    } else {
      this.setStatus('synced', null);
    }
    return decision;
  }

  async manualSyncNow(): Promise<boolean> {
    if (!this.activeUserId) return false;
    if (this.pendingSnapshot) {
      const snap = this.pendingSnapshot;
      this.cancelPending();
      return this.upsertCloudSave(this.activeUserId, snap);
    }
    const localSnap = SaveSystem.loadSnapshot();
    const cloudSnap = await this.fetchCloudSave(this.activeUserId);
    if (localSnap && !cloudSnap) {
      return this.upsertCloudSave(this.activeUserId, localSnap);
    }
    if (cloudSnap) {
      SaveSystem.saveSnapshotLocalOnly(cloudSnap);
      this.setStatus('synced', null);
      return true;
    }
    this.setStatus('synced', null);
    return true;
  }

  async flushPending(): Promise<void> {
    if (!this.activeUserId || !this.pendingSnapshot) return;
    const uid = this.activeUserId;
    const snap = this.pendingSnapshot;
    this.cancelPending();
    await this.upsertCloudSave(uid, snap);
  }

  scheduleCloudPush(snapshot: SaveSnapshot): void {
    if (!this.activeUserId) return;
    this.pendingSnapshot = snapshot;
    if (this.debounceTimer !== null) clearTimeout(this.debounceTimer);
    this.debounceTimer = setTimeout(() => {
      const uid = this.activeUserId;
      const snap = this.pendingSnapshot;
      this.debounceTimer = null;
      this.pendingSnapshot = null;
      if (uid && snap) {
        void this.upsertCloudSave(uid, snap);
      }
    }, SYNC_DEBOUNCE_MS);
  }
}

export const CloudSaveService = new CloudSaveController();
