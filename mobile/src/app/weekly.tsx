import { router } from 'expo-router';
import { View } from 'react-native';
import { Button, Figures, ModalHeader, Num, Row, Screen, TableLine, Txt } from '@/components/ui';
import { currentStreak } from '@/domain/gamification';
import { weeklySummary } from '@/domain/stats';
import { L, t } from '@/lib/i18n';
import { space } from '@/lib/theme';
import { useApp } from '@/providers/AppState';
import { useSubscription } from '@/providers/Subscription';

/** Weekly progress summary (also opened from the Sunday-evening notification). */
export default function Weekly() {
  const { data } = useApp();
  const { nameOf } = useSubscription();
  const now = new Date();
  const w = weeklySummary(data.sessions, now);
  const streak = currentStreak(data.sessions, now);
  const diff = w.minutes - w.previous.minutes;
  const message =
    w.sessions === 0 ? t('week.msgNone') : diff > 0 ? t('week.msgUp', { n: diff }) : diff < 0 ? t('week.msgDown') : t('week.msgSame');

  return (
    <Screen footer={<Button title={t('week.cta')} onPress={() => router.replace('/')} />}>
      <ModalHeader onClose={() => (router.canGoBack() ? router.back() : router.replace('/'))} />
      <Txt v="h1">{t('week.title')}</Txt>
      <TableLine />

      {/* One hero figure: sessions this week, and how it compares */}
      <View style={{ marginTop: space.xl }} accessible accessibilityLabel={`${w.sessions} ${t('prog.workoutsThisWeek')}`}>
        <Num size={104} style={{ lineHeight: 104 }}>
          {w.sessions}
        </Num>
        <Txt v="bodyLg">{t('prog.workoutsThisWeek')}</Txt>
        <Txt dim style={{ marginTop: 2 }}>
          {message}
        </Txt>
      </View>

      <View style={{ marginTop: space.xl }}>
        <Figures
          items={[
            { value: w.minutes, label: t('prog.minutesThisWeek') },
            { value: w.pct !== null ? `${w.pct}%` : '-', label: t('prog.success') },
            { value: streak, label: t('prog.streak') },
          ]}
        />
        <Txt v="caption" dim style={{ marginTop: space.sm }}>
          {t('week.prev', { s: w.previous.sessions, m: w.previous.minutes })}
        </Txt>
      </View>

      {w.bestDrillId ? (
        <View style={{ marginTop: space.xl }}>
          <Txt v="caption" dim>
            {t('week.best')}
          </Txt>
          <Row style={{ justifyContent: 'space-between', marginTop: 2 }}>
            <Txt v="title" style={{ flex: 1 }} numberOfLines={2}>
              {L(nameOf(w.bestDrillId))}
            </Txt>
            <Num size={28}>{`${w.bestPct}%`}</Num>
          </Row>
        </View>
      ) : null}
    </Screen>
  );
}
