import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import type { Session } from '@/domain/types';
import { planReminders, WEEKLY_SUMMARY_TRIGGER, type ReminderPrefs } from '@/domain/reminders';
import { t } from './i18n';

/**
 * Local notifications only (no push server needed):
 *   - smart training reminders for the next 7 days (see domain/reminders.ts),
 *   - a weekly progress summary every Sunday evening.
 * Everything is re-planned after each workout, on app start and when settings change.
 */
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

export async function ensurePermission(ask: boolean): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  if (!ask || !current.canAskAgain) return false;
  const res = await Notifications.requestPermissionsAsync();
  return res.granted;
}

export async function rescheduleAll(sessions: Session[], prefs: ReminderPrefs, streak: number) {
  if (Platform.OS === 'web') return;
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

    for (const r of planReminders(sessions, prefs, new Date(), streak)) {
      await Notifications.scheduleNotificationAsync({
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

export { Notifications };
