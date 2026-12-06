import 'react-native-url-polyfill/auto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { AppState, Platform } from 'react-native';
import { config, hasSupabase } from './config';

/**
 * Supabase client. The session is persisted in AsyncStorage (the access token is
 * short-lived and the refresh token is rotated on every use).
 * When the app is not configured (no URL/key), `supabase` is null and the app runs in
 * local-only mode, which is enough for all free features.
 */
export const supabase: SupabaseClient | null = hasSupabase()
  ? createClient(config.supabaseUrl, config.supabaseAnonKey, {
      auth: {
        storage: AsyncStorage,
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: Platform.OS === 'web',
      },
    })
  : null;

// Refresh tokens only while the app is in the foreground.
if (supabase && Platform.OS !== 'web') {
  AppState.addEventListener('change', (state) => {
    if (state === 'active') supabase.auth.startAutoRefresh();
    else supabase.auth.stopAutoRefresh();
  });
}

/** Call an Edge Function with the user's token; throws an Error whose message is the error code. */
export async function callFunction<T>(name: string, body: unknown): Promise<T> {
  if (!supabase) throw new Error('not_configured');
  const { data, error } = await supabase.functions.invoke(name, { body: body as Record<string, unknown> });
  if (error) {
    let code = 'network';
    try {
      const ctx = (error as { context?: Response }).context;
      if (ctx && typeof ctx.json === 'function') code = (await ctx.json()).error ?? code;
    } catch {
      /* keep generic code */
    }
    throw new Error(code);
  }
  return data as T;
}
