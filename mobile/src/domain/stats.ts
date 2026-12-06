import type { CategoryId, Session } from './types';

/** Pure statistics helpers used by the progress screens and the weekly summary. */

const DAY = 86_400_000;

export const pct = (success: number, miss: number): number | null => {
  const t = success + miss;
  return t ? Math.round((success / t) * 100) : null;
};

export function sessionTotals(s: Session) {
  let success = 0;
  let miss = 0;
  for (const r of s.results) {
    success += r.success;
    miss += r.miss;
  }
  return { success, miss, pct: pct(success, miss) };
}

export const sortByDate = (sessions: Session[]) =>
  [...sessions].sort((a, b) => Date.parse(a.startedAt) - Date.parse(b.startedAt));

/** Free users see only the last 7 days of history. Data is kept so it reappears on upgrade. */
export const FREE_HISTORY_DAYS = 7;

export function visibleHistory(sessions: Session[], isPremium: boolean, now: Date): Session[] {
  const sorted = sortByDate(sessions).reverse();
  if (isPremium) return sorted;
  const since = now.getTime() - FREE_HISTORY_DAYS * DAY;
  return sorted.filter((s) => Date.parse(s.startedAt) >= since);
}

/** One point per session in which the drill had attempts. */
export function successSeries(sessions: Session[], drillId: string) {
  const out: { date: string; pct: number; success: number; miss: number }[] = [];
  for (const s of sortByDate(sessions)) {
    let success = 0;
    let miss = 0;
    for (const r of s.results) if (r.drillId === drillId) { success += r.success; miss += r.miss; }
    const p = pct(success, miss);
    if (p !== null) out.push({ date: s.startedAt, pct: p, success, miss });
  }
  return out;
}

/** Drills that have at least one tracked attempt, most recently trained first. */
export function trackedDrillIds(sessions: Session[]): string[] {
  const last = new Map<string, number>();
  for (const s of sessions) for (const r of s.results) if (r.success + r.miss > 0) {
    last.set(r.drillId, Math.max(last.get(r.drillId) ?? 0, Date.parse(s.startedAt)));
  }
  return [...last.entries()].sort((a, b) => b[1] - a[1]).map(([id]) => id);
}

export interface CategoryStat {
  category: CategoryId;
  pct: number;
  attempts: number;
}

/**
 * Strengths and weaknesses: success rate per category over the last `days` days.
 * A category needs at least `minAttempts` attempts to be ranked.
 */
export function strengthsAndWeaknesses(sessions: Session[], now: Date, days = 30, minAttempts = 20) {
  const since = now.getTime() - days * DAY;
  const agg = new Map<CategoryId, { s: number; m: number }>();
  for (const se of sessions) {
    if (Date.parse(se.startedAt) < since) continue;
    for (const r of se.results) {
      const a = agg.get(r.category) ?? { s: 0, m: 0 };
      a.s += r.success;
      a.m += r.miss;
      agg.set(r.category, a);
    }
  }
  const ranked: CategoryStat[] = [...agg.entries()]
    .map(([category, a]) => ({ category, attempts: a.s + a.m, pct: pct(a.s, a.m) ?? 0 }))
    .filter((c) => c.attempts >= minAttempts)
    .sort((a, b) => b.pct - a.pct || b.attempts - a.attempts);
  const n = Math.min(2, Math.floor(ranked.length / 2));
  return {
    ranked,
    strengths: ranked.slice(0, n),
    weaknesses: n ? ranked.slice(-n).reverse() : [],
  };
}

export interface PeriodStats {
  sessions: number;
  minutes: number;
  pct: number | null;
}

function periodStats(sessions: Session[], from: number, to: number): PeriodStats {
  let count = 0;
  let sec = 0;
  let s = 0;
  let m = 0;
  for (const se of sessions) {
    const t = Date.parse(se.startedAt);
    if (t < from || t >= to) continue;
    count++;
    sec += se.durationSec;
    const tot = sessionTotals(se);
    s += tot.success;
    m += tot.miss;
  }
  return { sessions: count, minutes: Math.round(sec / 60), pct: pct(s, m) };
}

/** Calendar month to date vs the whole previous calendar month. */
export function monthComparison(sessions: Session[], now: Date) {
  const startThis = new Date(now.getFullYear(), now.getMonth(), 1).getTime();
  const startPrev = new Date(now.getFullYear(), now.getMonth() - 1, 1).getTime();
  const current = periodStats(sessions, startThis, now.getTime() + 1);
  const previous = periodStats(sessions, startPrev, startThis);
  return {
    current,
    previous,
    delta: {
      sessions: current.sessions - previous.sessions,
      minutes: current.minutes - previous.minutes,
      pct: current.pct !== null && previous.pct !== null ? current.pct - previous.pct : null,
    },
  };
}

/** Start of the week (Sunday, local time), used for "this week" numbers. */
export function startOfWeek(d: Date): Date {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  x.setDate(x.getDate() - x.getDay());
  return x;
}

export function weekStats(sessions: Session[], now: Date): PeriodStats & { days: Set<number> } {
  const from = startOfWeek(now).getTime();
  const st = periodStats(sessions, from, from + 7 * DAY);
  const days = new Set(
    sessions.filter((s) => Date.parse(s.startedAt) >= from).map((s) => new Date(s.startedAt).getDay()),
  );
  return { ...st, days };
}

/** Minutes trained per week for the last `weeks` weeks (oldest first). */
export function weeklyMinutes(sessions: Session[], now: Date, weeks = 8) {
  const thisWeek = startOfWeek(now).getTime();
  const out: { start: Date; minutes: number; sessions: number }[] = [];
  for (let i = weeks - 1; i >= 0; i--) {
    const start = thisWeek - i * 7 * DAY;
    const st = periodStats(sessions, start, start + 7 * DAY);
    out.push({ start: new Date(start), minutes: st.minutes, sessions: st.sessions });
  }
  return out;
}

/** Payload for the weekly summary screen and notification (the previous 7 days). */
export function weeklySummary(sessions: Session[], now: Date) {
  const to = now.getTime();
  const from = to - 7 * DAY;
  const st = periodStats(sessions, from, to + 1);
  const prev = periodStats(sessions, from - 7 * DAY, from);
  // Best drill this week = highest success rate with at least 10 attempts.
  const per = new Map<string, { s: number; m: number }>();
  for (const se of sessions) {
    const t = Date.parse(se.startedAt);
    if (t < from || t > to) continue;
    for (const r of se.results) {
      const a = per.get(r.drillId) ?? { s: 0, m: 0 };
      a.s += r.success;
      a.m += r.miss;
      per.set(r.drillId, a);
    }
  }
  let bestDrillId: string | null = null;
  let best = -1;
  for (const [id, a] of per) {
    const p = pct(a.s, a.m);
    if (p !== null && a.s + a.m >= 10 && p > best) { best = p; bestDrillId = id; }
  }
  return { ...st, previous: prev, bestDrillId, bestPct: best >= 0 ? best : null };
}
