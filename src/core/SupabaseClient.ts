import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const DEFAULT_SUPABASE_URL = 'https://sqsrooocxyhxflywcgtu.supabase.co';
const DEFAULT_SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_GFIAzObxtyTRf4UzPtrdjw_Lwo8OUxn';
const REMEMBER_KEY = 'aether_spire_remember_login';
const SAVED_EMAIL_KEY = 'aether_spire_saved_email';
const AUTH_STORAGE_KEY = 'aether_spire_supabase_auth';

let cachedClient: SupabaseClient | null = null;
let initialized = false;

function readEnv(key: 'VITE_SUPABASE_URL' | 'VITE_SUPABASE_PUBLISHABLE_KEY'): string {
  try {
    const env = import.meta.env as Record<string, string | undefined>;
    const val = env?.[key];
    return typeof val === 'string' && val.trim().length > 0 ? val.trim() : '';
  } catch {
    return '';
  }
}

export function getRememberLogin(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    return window.localStorage.getItem(REMEMBER_KEY) !== '0';
  } catch {
    return true;
  }
}

export function setRememberLogin(remember: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(REMEMBER_KEY, remember ? '1' : '0');
    if (!remember) {
      window.localStorage.removeItem(AUTH_STORAGE_KEY);
    }
  } catch {
    // Storage unavailable
  }
}

export function getSavedEmail(): string {
  if (typeof window === 'undefined') return '';
  try {
    return window.localStorage.getItem(SAVED_EMAIL_KEY) ?? '';
  } catch {
    return '';
  }
}

export function setSavedEmail(email: string): void {
  if (typeof window === 'undefined') return;
  try {
    const clean = email.trim();
    if (clean && getRememberLogin()) window.localStorage.setItem(SAVED_EMAIL_KEY, clean);
    else window.localStorage.removeItem(SAVED_EMAIL_KEY);
  } catch {
    // Storage unavailable
  }
}

function createRememberAwareStorage() {
  return {
    getItem(key: string): string | null {
      try {
        if (getRememberLogin()) {
          return window.localStorage.getItem(key) ?? window.sessionStorage.getItem(key);
        }
        return window.sessionStorage.getItem(key);
      } catch {
        return null;
      }
    },
    setItem(key: string, value: string): void {
      try {
        if (getRememberLogin()) {
          window.localStorage.setItem(key, value);
          window.sessionStorage.removeItem(key);
        } else {
          window.sessionStorage.setItem(key, value);
          window.localStorage.removeItem(key);
        }
      } catch {
        // Storage unavailable
      }
    },
    removeItem(key: string): void {
      try {
        window.localStorage.removeItem(key);
        window.sessionStorage.removeItem(key);
      } catch {
        // Storage unavailable
      }
    },
  };
}

export function getSupabaseConfig(): { url: string; key: string } {
  const url = readEnv('VITE_SUPABASE_URL') || DEFAULT_SUPABASE_URL;
  const key = readEnv('VITE_SUPABASE_PUBLISHABLE_KEY') || DEFAULT_SUPABASE_PUBLISHABLE_KEY;
  return { url, key };
}

export function getSupabaseClient(): SupabaseClient | null {
  if (typeof window === 'undefined') return null;
  if (initialized) return cachedClient;
  initialized = true;
  const { url, key } = getSupabaseConfig();
  if (!url || !key) return null;
  try {
    cachedClient = createClient(url, key, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
        storageKey: AUTH_STORAGE_KEY,
        storage: createRememberAwareStorage(),
      },
    });
  } catch {
    cachedClient = null;
  }
  return cachedClient;
}

export function isCloudAuthAvailable(): boolean {
  return getSupabaseClient() !== null;
}
