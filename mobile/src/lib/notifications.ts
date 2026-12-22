import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import type { Session } from '@/domain/types';
import { planReminders, WEEKLY_SUMMARY_TRIGGER, type ReminderPrefs } from '@/domain/reminders';
import { t } from './i18n';
import { latestOnly } from './latestOnly';

/**
 * Local notifications only (no push server needed):
 *   - smart training reminders for the next 7 days (see domain/reminders.ts),
 *   - a weekly progress summary every Sunday evening.
 * Everything is re-planned after each workout, on app start and when settings change.
 * Not available on the web build, where every call is a no-op.
 */
if (Platform.OS !== 'web') {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: false,
      shouldSetBadge: false,
    }),
  });
}

export async function ensurePermission(ask: boolean): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  if (!ask || !current.canAskAgain) return false;
  const res = await Notifications.requestPermissionsAsync();
  return res.granted;
}

async function reschedule(sessions: Session[], prefs: ReminderPrefs, streak: number) {
  try {
    await Notifications.cancelAllScheduledNotificationsAsync();
    if (!prefs.enabled && !prefs.weeklySummary) return;
    if (!(await ensurePermission(false))) return;

    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('reminders', {
        name: t('notif.channel'),
        importance: Notifications.AndroidImportance.DEFAULT,
      });
    }

    // Fixed ids: scheduling the same id again replaces it instead of adding a copy.
    for (const [i, r] of planReminders(sessions, prefs, new Date(), streak).entries()) {
      await Notifications.scheduleNotificationAsync({
        identifier: `reminder-${i}`,
        content: {
          title: r.kind === 'streak' ? t('notif.streakTitle', { n: streak }) : t('notif.trainTitle'),
          body: r.kind === 'streak' ? t('notif.streakBody') : t('notif.trainBody'),
          data: { url: '/' },
        },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: r.date, channelId: 'reminders' },
      });
    }

    if (prefs.weeklySummary) {
      await Notifications.scheduleNotificationAsync({
        identifier: 'weekly-summary',
        content: { title: t('notif.weeklyTitle'), body: t('notif.weeklyBody'), data: { url: '/weekly' } },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.WEEKLY,
          ...WEEKLY_SUMMARY_TRIGGER,
          channelId: 'reminders',
        },
      });
    }
  } catch (e) {
    console.warn('rescheduling notifications failed', e);
  }
}

const rescheduleLatest = latestOnly(reschedule);

/** Re-plan all reminders. Calls made while one is running collapse into one more run. */
export function rescheduleAll(sessions: Session[], prefs: ReminderPrefs, streak: number): Promise<void> {
  if (Platform.OS === 'web') return Promise.resolve();
  return rescheduleLatest(sessions, prefs, streak);
}

/** Open the screen a tapped notification points to. No-op on the web. */
export function onNotificationTap(open: (url: string) => void): () => void {
  if (Platform.OS === 'web') return () => {};
  const sub = Notifications.addNotificationResponseReceivedListener((r) => {
    const url = r.notification.request.content.data?.url;
    if (typeof url === 'string') open(url);
  });
  return () => sub.remove();
}
