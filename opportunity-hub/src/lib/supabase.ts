import { createClient } from '@supabase/supabase-js';

export const SUPABASE_PROJECT_REF = 'uwoysjmrxmkdninciraz';
export const SUPABASE_DASHBOARD_URL =
  'https://supabase.com/dashboard/project/uwoysjmrxmkdninciraz';

const supabaseUrl =
  import.meta.env.VITE_SUPABASE_URL || `https://${SUPABASE_PROJECT_REF}.supabase.co`;
const supabasePublishableKey =
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
  'sb_publishable_ujXFeMH5EumfuJOVX__4Lg_OyzYHHP5';

export const supabase = createClient(supabaseUrl, supabasePublishableKey, {
  auth: {
    flowType: 'pkce',
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
});

export function isSchemaMissingError(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;
  const err = error as { code?: string; message?: string };
  const msg = (err.message || '').toLowerCase();
  return (
    err.code === '42P01' ||
    err.code === 'PGRST205' ||
    msg.includes('could not find the table') ||
    msg.includes('does not exist')
  );
}

export function formatSupabaseError(error: unknown, fallback = 'Something went wrong'): string {
  if (!error) return fallback;
  if (typeof error === 'string') return error;
  if (typeof error === 'object' && 'message' in error) {
    const message = String((error as { message: unknown }).message || '');
    if (message) return message;
  }
  return fallback;
}
