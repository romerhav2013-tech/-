import type { Bilingual, Plan, PlanItem } from './types';

/**
 * Plans a coach sends arrive as raw JSON from the database. The coach screen builds them
 * correctly, but an old app version or a hand-written row must not crash the athlete's
 * Home screen, so every plan is checked and cleaned before it is shown.
 */
export const MAX_ASSIGNED_ITEMS = 30;
const MAX_SEC = 60 * 60;
const MAX_REST = 10 * 60;
const MAX_REPS = 1000;

const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const clamp = (v: number, max: number) => Math.min(max, Math.max(0, Math.round(v)));

function parseName(raw: unknown): Bilingual | null {
  if (typeof raw === 'string' && raw.trim()) return { he: raw.trim().slice(0, 80), en: raw.trim().slice(0, 80) };
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  const he = typeof r.he === 'string' ? r.he.trim() : '';
  const en = typeof r.en === 'string' ? r.en.trim() : '';
  if (!he && !en) return null;
  return { he: (he || en).slice(0, 80), en: (en || he).slice(0, 80) };
}

function parseItem(raw: unknown): PlanItem | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  if (typeof r.drillId !== 'string' || !/^[a-z0-9_]{1,40}$/.test(r.drillId)) return null;
  const sec = isNum(r.sec) ? clamp(r.sec, MAX_SEC) : 0;
  const reps = isNum(r.reps) ? clamp(r.reps, MAX_REPS) : 0;
  // An item with neither time nor reps would never end.
  if (!sec && !reps) return null;
  return { drillId: r.drillId, sec, reps, restSec: isNum(r.restSec) ? clamp(r.restSec, MAX_REST) : 30 };
}

/** A clean plan, or null when nothing usable is left. */
export function parseAssignedPlan(raw: unknown): Pick<Plan, 'name' | 'items'> | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  const name = parseName(r.name);
  if (!name || !Array.isArray(r.items)) return null;
  const items = r.items
    .slice(0, MAX_ASSIGNED_ITEMS)
    .map(parseItem)
    .filter((i): i is PlanItem => i !== null);
  return items.length ? { name, items } : null;
}
