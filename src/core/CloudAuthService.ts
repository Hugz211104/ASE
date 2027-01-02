import type { User } from '@supabase/supabase-js';
import { CloudSaveService } from './CloudSaveService';
import { SaveSystem } from './SaveSystem';
import { getSupabaseClient } from './SupabaseClient';

export interface CloudUser {
  readonly id: string;
  readonly email: string;
  readonly displayName: string;
  readonly preferredClass?: string;
  readonly preferredLang?: 'vi' | 'en';
}

export interface AuthResult {
  readonly ok: boolean;
  readonly user?: CloudUser;
  readonly needsEmailConfirmation?: boolean;
  readonly error?: string;
}

function fallbackName(user: User): string {
  const meta = user.user_metadata as Record<string, unknown> | undefined;
  const fromMeta = typeof meta?.display_name === 'string' ? meta.display_name.trim() : '';
  if (fromMeta) return fromMeta.slice(0, 40);
  const email = user.email ?? '';
  const prefix = email.split('@')[0]?.trim();
  return (prefix || 'Adventurer').slice(0, 40);
}

class CloudAuthController {
  private user: CloudUser | null = null;
  private initPromise: Promise<void> | null = null;
  private authSubBound = false;
  private readonly listeners = new Set<() => void>();

  getUser(): CloudUser | null { return this.user; }
  isAuthenticated(): boolean { return this.user !== null; }

  onChange(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => { this.listeners.delete(listener); };
  }

  private emit(): void {
    for (const fn of this.listeners) fn();
  }

  init(): Promise<void> {
    if (this.initPromise) return this.initPromise;
    SaveSystem.setCloudSyncHook((snap) => CloudSaveService.scheduleCloudPush(snap));
    this.initPromise = this.bootstrapSession();
    return this.initPromise;
  }

  private async bootstrapSession(): Promise<void> {
    const sb = getSupabaseClient();
    if (!sb) return;
    if (!this.authSubBound) {
      this.authSubBound = true;
      sb.auth.onAuthStateChange((event, session) => {
        if (event === 'SIGNED_OUT' || !session?.user) {
          this.user = null;
          CloudSaveService.setActiveUser(null);
          this.emit();
          return;
        }
        if (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED' || event === 'USER_UPDATED') {
          this.user = {
            id: session.user.id,
            email: session.user.email ?? '',
            displayName: fallbackName(session.user),
          };
          CloudSaveService.setActiveUser(session.user.id);
          this.emit();
        }
      });
    }
    const { data, error } = await sb.auth.getSession();
    if (error || !data.session?.user) {
      this.user = null;
      CloudSaveService.setActiveUser(null);
      this.emit();
      return;
    }
    const resolved = await this.loadProfileUser(data.session.user);
    this.user = resolved;
    await CloudSaveService.syncForUser(resolved.id);
    this.emit();
  }

  private async loadProfileUser(supaUser: User): Promise<CloudUser> {
    const sb = getSupabaseClient();
    const fallback = fallbackName(supaUser);
    if (!sb) {
      return { id: supaUser.id, email: supaUser.email ?? '', displayName: fallback };
    }
    const { data } = await sb
      .from('ase_profiles')
      .select('display_name, preferred_class, preferred_lang')
      .eq('user_id', supaUser.id)
      .maybeSingle();
    const name = typeof data?.display_name === 'string' && data.display_name.trim()
      ? data.display_name.trim()
      : fallback;
    const preferredClass = typeof data?.preferred_class === 'string' ? data.preferred_class : undefined;
    const preferredLang = data?.preferred_lang === 'en' ? 'en' : data?.preferred_lang === 'vi' ? 'vi' : undefined;
    return {
      id: supaUser.id,
      email: supaUser.email ?? '',
      displayName: name,
      preferredClass,
      preferredLang,
    };
  }

  async signIn(email: string, password: string): Promise<AuthResult> {
    const sb = getSupabaseClient();
    if (!sb) return { ok: false, error: 'Supabase unavailable.' };
    const { data, error } = await sb.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    if (error || !data.user) {
      return { ok: false, error: error?.message ?? 'Sign in failed.' };
    }
    const resolved = await this.loadProfileUser(data.user);
    this.user = resolved;
    await CloudSaveService.syncForUser(resolved.id);
    this.emit();
    return { ok: true, user: resolved };
  }

  async signUp(email: string, password: string, displayName: string): Promise<AuthResult> {
    const sb = getSupabaseClient();
    if (!sb) return { ok: false, error: 'Supabase unavailable.' };
    const cleanName = displayName.trim().slice(0, 40) || email.split('@')[0] || 'Adventurer';
    const { data, error } = await sb.auth.signUp({
      email: email.trim(),
      password,
      options: { data: { display_name: cleanName } },
    });
    if (error || !data.user) {
      return { ok: false, error: error?.message ?? 'Sign up failed.' };
    }
    if (!data.session) {
      return { ok: true, needsEmailConfirmation: true };
    }
    const resolved: CloudUser = {
      id: data.user.id,
      email: data.user.email ?? email.trim(),
      displayName: cleanName,
    };
    this.user = resolved;
    await CloudSaveService.syncForUser(resolved.id);
    this.emit();
    return { ok: true, user: resolved };
  }

  async signOut(): Promise<void> {
    const sb = getSupabaseClient();
    if (sb) {
      await sb.auth.signOut();
    }
    this.user = null;
    CloudSaveService.setActiveUser(null);
    this.emit();
  }
}

export const CloudAuthService = new CloudAuthController();
