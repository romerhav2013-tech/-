// Cases and their day-by-day versions. Pure functions; storage lives in store.js.
//
// Case = { schema, id, alias, createdAt, updatedAt, familyLang, versions: [Version] }
// Version = { id, day, createdAt, updatedAt, drawing, checklist: {id: bool}, calc: {value, source} }
//
// Privacy: a case has only a free nickname ("alias") – never a name or an ID number.

import { createDrawing, newId, normalizeDrawing } from './model.js';

export const SCHEMA = 1;
export const MAX_ALIAS = 40;
const DAY_MS = 86400000;

export function cleanAlias(s) {
  return String(s ?? '').replace(/\s+/gu, ' ').trim().slice(0, MAX_ALIAS);
}

/** Heuristic warning only: 5+ digits in a row often means an ID, phone or record number. */
export function looksIdentifying(s) {
  return /\d[\d\s-]{3,}\d/u.test(String(s ?? '')) && String(s).replace(/\D/gu, '').length >= 5;
}

export function newVersion({ day = 1, drawing, now = Date.now() } = {}) {
  return {
    id: newId(),
    day: Math.max(1, Math.round(Number(day) || 1)),
    createdAt: now,
    updatedAt: now,
    drawing: drawing || createDrawing(),
    checklist: {},
    calc: { value: '', source: '' },
  };
}

export function createCase({ alias = '', familyLang = 'he', dir = 'rtl', titles, now = Date.now() } = {}) {
  const c = { schema: SCHEMA, id: newId(), alias: cleanAlias(alias), createdAt: now, updatedAt: now, familyLang, versions: [] };
  return addVersion(c, { day: 1, drawing: createDrawing({ dir, titles }), now }).case;
}

export function sortedVersions(c) {
  return [...c.versions].sort((a, b) => a.day - b.day || a.createdAt - b.createdAt);
}

export function latestVersion(c) {
  const list = sortedVersions(c);
  return list[list.length - 1] || null;
}

function startOfDay(ts) {
  const d = new Date(ts);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

/** Days since the case was opened (+1). If that day number is taken, the next free number. */
export function suggestDay(c, now = Date.now()) {
  const since = Math.round((startOfDay(now) - startOfDay(c.createdAt)) / DAY_MS) + 1;
  const taken = new Set(c.versions.map((v) => v.day));
  if (since >= 1 && !taken.has(since)) return since;
  return Math.max(0, ...c.versions.map((v) => v.day)) + 1;
}

/**
 * Add a version. With copyFrom, the drawing is copied from that version (the checklist starts fresh,
 * because each conversation is its own conversation).
 */
export function addVersion(c, { day, copyFrom = null, drawing = null, now = Date.now(), dir } = {}) {
  let d = drawing;
  if (!d && copyFrom) {
    const src = c.versions.find((v) => v.id === copyFrom);
    if (src) d = structuredClone(src.drawing);
  }
  if (!d) d = createDrawing({ dir: dir || (latestVersion(c)?.drawing.dir ?? 'rtl') });
  const v = newVersion({ day: day ?? suggestDay(c, now), drawing: d, now });
  return { case: { ...c, versions: [...c.versions, v], updatedAt: now }, version: v };
}

export function updateVersion(c, versionId, patch, now = Date.now()) {
  let found = false;
  const versions = c.versions.map((v) => {
    if (v.id !== versionId) return v;
    found = true;
    return { ...v, ...patch, id: v.id, updatedAt: now };
  });
  return found ? { ...c, versions, updatedAt: now } : c;
}

/** A case always keeps at least one version. */
export function deleteVersion(c, versionId, now = Date.now()) {
  if (c.versions.length <= 1 || !c.versions.some((v) => v.id === versionId)) return c;
  return { ...c, versions: c.versions.filter((v) => v.id !== versionId), updatedAt: now };
}

export function renameCase(c, alias, now = Date.now()) {
  return { ...c, alias: cleanAlias(alias), updatedAt: now };
}

export function setFamilyLang(c, lang, now = Date.now()) {
  return { ...c, familyLang: lang, updatedAt: now };
}

export function adjacentVersions(c, versionId) {
  const list = sortedVersions(c);
  const index = list.findIndex((v) => v.id === versionId);
  return { index, total: list.length, prev: index > 0 ? list[index - 1] : null, next: index >= 0 && index < list.length - 1 ? list[index + 1] : null };
}

export function sortCases(list) {
  return [...list].sort((a, b) => b.updatedAt - a.updatedAt);
}

const num = (v, fallback) => (Number.isFinite(v) ? v : fallback);

/** Sanitize data loaded from storage. Returns null when it is not a case at all. */
export function normalizeCase(raw) {
  if (!raw || typeof raw !== 'object' || typeof raw.id !== 'string' || !raw.id) return null;
  const now = Date.now();
  const versions = (Array.isArray(raw.versions) ? raw.versions : [])
    .filter((v) => v && typeof v === 'object')
    .map((v) => ({
      id: typeof v.id === 'string' && v.id ? v.id : newId(),
      day: Math.max(1, Math.round(num(v.day, 1))),
      createdAt: num(v.createdAt, now),
      updatedAt: num(v.updatedAt, num(v.createdAt, now)),
      drawing: normalizeDrawing(v.drawing),
      checklist: v.checklist && typeof v.checklist === 'object'
        ? Object.fromEntries(Object.entries(v.checklist).filter(([, val]) => typeof val === 'boolean'))
        : {},
      calc: {
        value: typeof v.calc?.value === 'string' ? v.calc.value.slice(0, 40) : '',
        source: typeof v.calc?.source === 'string' ? v.calc.source.slice(0, 120) : '',
      },
    }));
  if (versions.length === 0) versions.push(newVersion({ now }));
  return {
    schema: SCHEMA,
    id: raw.id,
    alias: typeof raw.alias === 'string' ? cleanAlias(raw.alias) : '',
    createdAt: num(raw.createdAt, now),
    updatedAt: num(raw.updatedAt, num(raw.createdAt, now)),
    familyLang: typeof raw.familyLang === 'string' ? raw.familyLang : 'he',
    versions,
  };
}
