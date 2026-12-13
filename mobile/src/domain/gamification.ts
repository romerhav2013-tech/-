import type { IconName } from '@/components/Icon';
import type { Session } from './types';

/** Streaks and achievement badges. Pure functions over the session list. */

const pad = (n: number) => String(n).padStart(2, '0');
export const dayKey = (d: Date | string) => {
  const x = new Date(d);
  return `${x.getFullYear()}-${pad(x.getMonth() + 1)}-${pad(x.getDate())}`;
};

/** Consecutive training days ending today (or yesterday, so the streak is still alive today). */
export function currentStreak(sessions: Session[], now: Date): number {
  const days = new Set(sessions.map((s) => dayKey(s.startedAt)));
  const d = new Date(now);
  d.setHours(0, 0, 0, 0);
  if (!days.has(dayKey(d))) d.setDate(d.getDate() - 1);
  let n = 0;
  while (days.has(dayKey(d))) {
    n++;
    d.setDate(d.getDate() - 1);
  }
  return n;
}

export function longestStreak(sessions: Session[]): number {
  const days = [...new Set(sessions.map((s) => dayKey(s.startedAt)))].sort();
  let best = 0;
  let run = 0;
  let prev: Date | null = null;
  for (const k of days) {
    const [y, m, d] = k.split('-').map(Number);
    const cur = new Date(y, m - 1, d);
    if (prev) {
      const next = new Date(prev);
      next.setDate(next.getDate() + 1);
      run = dayKey(next) === k ? run + 1 : 1;
    } else run = 1;
    best = Math.max(best, run);
    prev = cur;
  }
  return best;
}

export const trainedToday = (sessions: Session[], now: Date) =>
  sessions.some((s) => dayKey(s.startedAt) === dayKey(now));

export interface BadgeContext {
  aiAnalyses: number;
  programsCompleted: number;
}

export interface BadgeDef {
  id: string;
  icon: IconName;
  /** i18n key for title/description: badges.<id>.title / .desc */
  check: (sessions: Session[], ctx: BadgeContext) => boolean;
}

const totalSuccess = (sessions: Session[]) =>
  sessions.reduce((t, s) => t + s.results.reduce((a, r) => a + r.success, 0), 0);

export const BADGES: BadgeDef[] = [
  { id: 'first_workout', icon: 'paddle', check: (s) => s.length >= 1 },
  { id: 'streak_3', icon: 'flame', check: (s) => longestStreak(s) >= 3 },
  { id: 'streak_7', icon: 'bolt', check: (s) => longestStreak(s) >= 7 },
  { id: 'streak_30', icon: 'trophy', check: (s) => longestStreak(s) >= 30 },
  { id: 'workouts_10', icon: 'strength', check: (s) => s.length >= 10 },
  { id: 'workouts_50', icon: 'medal', check: (s) => s.length >= 50 },
  { id: 'workouts_100', icon: 'medal', check: (s) => s.length >= 100 },
  { id: 'hits_1000', icon: 'target', check: (s) => totalSuccess(s) >= 1000 },
  {
    id: 'serve_master', icon: 'spiral',
    // 80%+ on serve drills in one session with at least 20 serves.
    check: (s) => s.some((se) => {
      let ok = 0, miss = 0;
      for (const r of se.results) if (r.category === 'sv') { ok += r.success; miss += r.miss; }
      return ok + miss >= 20 && ok / (ok + miss) >= 0.8;
    }),
  },
  { id: 'early_bird', icon: 'sunrise', check: (s) => s.some((se) => new Date(se.startedAt).getHours() < 8) },
  { id: 'ai_first', icon: 'cpu', check: (_s, c) => c.aiAnalyses >= 1 },
  { id: 'program_done', icon: 'cap', check: (_s, c) => c.programsCompleted >= 1 },
];

/** Badges earned now that were not earned before. */
export function newBadges(sessions: Session[], alreadyEarned: string[], ctx: BadgeContext): BadgeDef[] {
  return BADGES.filter((b) => !alreadyEarned.includes(b.id) && b.check(sessions, ctx));
}
