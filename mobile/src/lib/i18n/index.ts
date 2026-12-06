import { DevSettings, I18nManager, Platform } from 'react-native';
import { getLocales } from 'expo-localization';
import * as Updates from 'expo-updates';
import type { Bilingual, Locale } from '@/domain/types';
import { he, type TKey } from './he';
import { en } from './en';

/**
 * Tiny i18n layer: flat dictionaries (he is the source of truth, en must have every key —
 * enforced by the type of en.ts). `{{name}}` placeholders are replaced from `vars`.
 */
const dicts: Record<Locale, Record<TKey, string>> = { he, en };
let current: Locale = 'he';

export type { TKey };

export function setI18nLocale(l: Locale) {
  current = l;
}
export const getI18nLocale = () => current;

export function t(key: TKey, vars?: Record<string, string | number>): string {
  let s = dicts[current][key] ?? he[key] ?? key;
  if (vars) for (const [k, v] of Object.entries(vars)) s = s.split(`{{${k}}}`).join(String(v));
  return s;
}

/** Pick the current language from a bilingual value. */
export const L = (b: Bilingual | undefined | null) => (b ? b[current] || b.he : '');

export function deviceLocale(): Locale {
  const code = getLocales()[0]?.languageCode;
  return code === 'he' || code === 'iw' ? 'he' : 'en';
}

export const speechLanguage = (l: Locale) => (l === 'he' ? 'he-IL' : 'en-US');
export const intlLocale = (l: Locale) => (l === 'he' ? 'he-IL' : 'en-US');

let webRTL = false;

/** Whether the layout currently runs right-to-left (works on native and web). */
export function isRTL(): boolean {
  return Platform.OS === 'web' ? webRTL : I18nManager.isRTL;
}

/**
 * Make the layout direction match the language. Returns true when a reload is needed
 * (React Native only applies RTL changes after restarting the JS bundle).
 */
export function applyDirection(l: Locale): boolean {
  const rtl = l === 'he';
  if (Platform.OS === 'web') {
    // react-native-web ignores I18nManager; layout follows the document's dir attribute.
    webRTL = rtl;
    if (typeof document !== 'undefined') {
      document.documentElement.dir = rtl ? 'rtl' : 'ltr';
      document.documentElement.lang = l;
    }
    return false;
  }
  if (I18nManager.isRTL === rtl) return false;
  I18nManager.allowRTL(rtl);
  I18nManager.forceRTL(rtl);
  return true;
}

export async function reloadApp() {
  try {
    await Updates.reloadAsync();
  } catch {
    DevSettings.reload(); // development builds / Expo Go
  }
}
