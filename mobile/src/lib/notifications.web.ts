import type { Session } from '@/domain/types';
import type { ReminderPrefs } from '@/domain/reminders';

/**
 * The web build has no local notifications. This file replaces notifications.ts there, so
 * expo-notifications is not loaded at all (it only logs "not supported on web" warnings).
 * Same exports, same types.
 */
export async function ensurePermission(_ask: boolean): Promise<boolean> {
  return false;
}

export function rescheduleAll(_sessions: Session[], _prefs: ReminderPrefs, _streak: number): Promise<void> {
  return Promise.resolve();
}

export function onNotificationTap(_open: (url: string) => void): () => void {
  return () => {};
}
