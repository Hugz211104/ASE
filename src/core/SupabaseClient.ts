import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const DEFAULT_SUPABASE_URL = 'https://sqsrooocxyhxflywcgtu.supabase.co';
const DEFAULT_SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_GFIAzObxtyTRf4UzPtrdjw_Lwo8OUxn';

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
        storageKey: 'aether_spire_supabase_auth',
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
