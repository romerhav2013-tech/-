// App settings (language, theme, pen-only). Stored in localStorage on this device only.
// No patient data is stored here. index.html reads the same key to set the theme before paint.

import { isSupported, DEFAULT_LANG } from '../core/i18n.js';

export const SETTINGS_KEY = 'decision-map.settings';

const DEFAULTS = { uiLang: DEFAULT_LANG, familyLang: DEFAULT_LANG, theme: 'auto', penOnly: false, penAsked: false };

export function loadSettings() {
  let raw = {};
  try { raw = JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}') || {}; } catch { raw = {}; }
  const s = { ...DEFAULTS, ...raw };
  if (!isSupported(s.uiLang)) s.uiLang = DEFAULT_LANG;
  if (!isSupported(s.familyLang)) s.familyLang = s.uiLang;
  if (!['auto', 'light', 'dark'].includes(s.theme)) s.theme = 'auto';
  s.penOnly = !!s.penOnly;
  s.penAsked = !!s.penAsked;
  return s;
}

export function saveSettings(s) {
  try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(s)); } catch { /* private mode */ }
}

export function clearSettings() {
  try { localStorage.removeItem(SETTINGS_KEY); } catch { /* ignore */ }
}
