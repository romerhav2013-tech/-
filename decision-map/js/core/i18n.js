// Translation helpers. Pure – no DOM – so they can be tested in Node.

import { LANGUAGES, UI } from '../content/translations.js';
import { CLINICAL } from '../content/clinical.js';

export const DEFAULT_LANG = 'he';
export const FALLBACK_LANG = 'en';

export function isSupported(code) {
  return LANGUAGES.some((l) => l.code === code);
}

export function langInfo(code) {
  return LANGUAGES.find((l) => l.code === code) || LANGUAGES.find((l) => l.code === FALLBACK_LANG);
}

export function langDir(code) {
  return langInfo(code).dir;
}

export function interpolate(str, vars) {
  return String(str).replace(/\{(\w+)\}/gu, (m, k) => (vars && k in vars ? String(vars[k]) : m));
}

/** t(key, vars) for a language, falling back to English, then to the key itself. */
export function makeTranslator(code, dicts = UI) {
  const lang = isSupported(code) ? code : DEFAULT_LANG;
  const d = dicts[lang] || {};
  const fb = dicts[FALLBACK_LANG] || {};
  const t = (key, vars) => interpolate(d[key] ?? fb[key] ?? key, vars);
  t.lang = lang;
  t.dir = langDir(lang);
  t.locale = langInfo(lang).locale || lang;
  return t;
}

function deepMerge(base, over) {
  if (Array.isArray(base) || Array.isArray(over)) return Array.isArray(over) && over.length ? over : base;
  if (base && typeof base === 'object') {
    const out = { ...base };
    for (const k of Object.keys(over || {})) out[k] = deepMerge(base[k], over[k]);
    return out;
  }
  return over ?? base;
}

/** Clinical content for a language; missing parts fall back to English. */
export function clinical(code, all = CLINICAL) {
  return deepMerge(all[FALLBACK_LANG], all[code] || {});
}

const RTL_RE = /[֐-ࣿיִ-﷿ﹰ-﻿]/u;
const LTR_RE = /[A-Za-zÀ-ɏͰ-ϿЀ-ӿ]/u;

/** Direction of free text by its first strong character (Hebrew/Arabic → rtl, Latin/Cyrillic → ltr). */
export function detectTextDir(text) {
  for (const ch of String(text ?? '')) {
    if (RTL_RE.test(ch)) return 'rtl';
    if (LTR_RE.test(ch)) return 'ltr';
  }
  return null;
}

export function placeholders(str) {
  return [...new Set([...String(str).matchAll(/\{(\w+)\}/gu)].map((m) => m[1]))].sort();
}

/**
 * Compare the shape of a translation with the reference language.
 * Returns a list of problems ("path: reason"). Used by the tests.
 */
export function missingKeys(base, other, path = '') {
  const out = [];
  if (typeof base === 'string') {
    if (typeof other !== 'string' || other.trim() === '') out.push(`${path}: missing or empty`);
    else if (placeholders(base).join() !== placeholders(other).join()) out.push(`${path}: placeholders differ`);
    return out;
  }
  if (Array.isArray(base)) {
    if (!Array.isArray(other)) return [`${path}: should be a list`];
    if (other.length !== base.length) out.push(`${path}: has ${other.length} items, expected ${base.length}`);
    base.forEach((b, i) => out.push(...missingKeys(b, other[i], `${path}[${i}]`)));
    return out;
  }
  if (base && typeof base === 'object') {
    if (!other || typeof other !== 'object') return [`${path}: missing`];
    for (const k of Object.keys(base)) {
      if (k === 'id') {
        if (other.id !== base.id) out.push(`${path}.id: should be "${base.id}"`);
        continue;
      }
      out.push(...missingKeys(base[k], other[k], path ? `${path}.${k}` : k));
    }
    for (const k of Object.keys(other)) if (!(k in base)) out.push(`${path ? `${path}.` : ''}${k}: unknown key`);
    return out;
  }
  return out;
}

export function formatDate(ts, locale, opts = { day: 'numeric', month: 'long', year: 'numeric' }) {
  try {
    return new Intl.DateTimeFormat(locale, opts).format(new Date(ts));
  } catch {
    return new Date(ts).toISOString().slice(0, 10);
  }
}
