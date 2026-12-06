import Constants from 'expo-constants';
import { Platform } from 'react-native';

/**
 * Public configuration. Values come from EXPO_PUBLIC_* env vars (see .env.example),
 * falling back to app.json → expo.extra. These are all *public* keys: the Supabase anon
 * key is protected by RLS and RevenueCat public SDK keys are meant for apps.
 * Secret keys live only in Supabase Edge Function secrets.
 */
const extra = (Constants.expoConfig?.extra ?? {}) as Record<string, string | undefined>;

export const config = {
  supabaseUrl: process.env.EXPO_PUBLIC_SUPABASE_URL || extra.supabaseUrl || '',
  supabaseAnonKey: process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || extra.supabaseAnonKey || '',
  revenueCatKey:
    Platform.select({
      ios: process.env.EXPO_PUBLIC_REVENUECAT_IOS_KEY || extra.revenueCatIosKey,
      android: process.env.EXPO_PUBLIC_REVENUECAT_ANDROID_KEY || extra.revenueCatAndroidKey,
    }) || '',
  supportEmail: process.env.EXPO_PUBLIC_SUPPORT_EMAIL || 'support@example.com',
};

export const hasSupabase = () => Boolean(config.supabaseUrl && config.supabaseAnonKey);
export const hasPurchases = () => Platform.OS !== 'web' && Boolean(config.revenueCatKey);

/**
 * Demo build (hosted web preview only): set EXPO_PUBLIC_DEMO=1 at build time to unlock
 * Premium + Coach without a store and bundle the premium drill catalog locally.
 * Never set it for store builds.
 */
export const DEMO = process.env.EXPO_PUBLIC_DEMO === '1';
