import type { Session } from './types';
import { dayKey } from './gamification';

/**
 * "Smart" reminders: instead of a fixed alarm, remind the athlete at the hour they
 * usually train, only on days they have not trained yet. The platform layer
 * (src/lib/notifications.ts) turns this plan into local notifications and
 * re-plans after every workout and every app start. Everything can be switched off.
 */

export interface ReminderPrefs {
  enabled: boolean;
  weeklySummary: boolean;
  /** null = learn from history. */
  hour: number | null;
}

export const DEFAULT_REMINDER_PREFS: ReminderPrefs = { enabled: true, weeklySummary: true, hour: null };
export const DEFAULT_HOUR = 18;
/** Never remind before 08:00 or after 21:00. */
export const QUIET = { from: 21, to: 8 };

/** Median start hour of the last 20 sessions, one hour earlier so it lands before training. */
export function preferredHour(sessions: Session[]): number {
  const hours = sessions
    .slice(-20)
    .map((s) => new Date(s.startedAt).getHours())
    .sort((a, b) => a - b);
  if (hours.length < 3) return DEFAULT_HOUR;
  const median = hours[Math.floor(hours.length / 2)];
  return clampHour(median - 1);
}

export const clampHour = (h: number) => Math.min(QUIET.from, Math.max(QUIET.to, h));

export interface PlannedReminder {
  date: Date;
  kind: 'train' | 'streak';
}

/**
 * Plan one reminder per day for the next `days` days at the preferred hour.
 * - Today is skipped if the athlete already trained or the hour has passed.
 * - The first planned day uses the "keep your streak" message when a streak is alive.
 */
export function planReminders(
  sessions: Session[],
  prefs: ReminderPrefs,
  now: Date,
  streak: number,
  days = 7,
): PlannedReminder[] {
  if (!prefs.enabled) return [];
  const hour = prefs.hour === null ? preferredHour(sessions) : clampHour(prefs.hour);
  const trained = new Set(sessions.map((s) => dayKey(s.startedAt)));
  const out: PlannedReminder[] = [];
  for (let i = 0; i < days; i++) {
    const d = new Date(now);
    d.setDate(d.getDate() + i);
    d.setHours(hour, 0, 0, 0);
    if (d.getTime() <= now.getTime()) continue;
    if (i === 0 && trained.has(dayKey(d))) continue;
    out.push({ date: d, kind: out.length === 0 && streak > 0 ? 'streak' : 'train' });
  }
  return out;
}

/** Weekly summary notification: Sunday 19:00 (weekday 1 = Sunday in expo-notifications). */
export const WEEKLY_SUMMARY_TRIGGER = { weekday: 1, hour: 19, minute: 0 } as const;
