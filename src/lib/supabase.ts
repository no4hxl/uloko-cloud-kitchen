/**
 * Supabase client singleton.
 * Reads `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` from Vite env vars,
 * validates that they are real values (not `.env.example` placeholders),
 * and exports `null` when unconfigured so the app can fail safely or use fallbacks.
 */
import { createClient } from '@supabase/supabase-js';

const rawUrl = import.meta.env.VITE_SUPABASE_URL || '';
// Clean any trailing /rest/v1 or slashes to ensure base URL format
const supabaseUrl = rawUrl.replace(/\/rest\/v1\/?$/, '').replace(/\/+$/, '');
const supabaseAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY || '').trim();

// True only when real credentials (not placeholders) are provided
export const isSupabaseConfigured = Boolean(
  supabaseUrl &&
  supabaseAnonKey &&
  !supabaseUrl.includes('your-project') &&
  !supabaseAnonKey.includes('your-anon')
);

/** Configured Supabase client instance, or `null` if env vars are missing/placeholder. */
export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null;
