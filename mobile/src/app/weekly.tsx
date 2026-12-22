import { router } from 'expo-router';
import { View } from 'react-native';
import { Button, Figures, HeroFigure, ModalHeader, Num, Row, Screen, Txt } from '@/components/ui';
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
  // The hero is a count of workouts in the last 7 days, so the note compares the same thing.
  const diff = w.sessions - w.previous.sessions;
  const message =
    w.sessions === 0
      ? t('week.msgNone')
      : diff === 1
        ? t('week.msgUp1')
        : diff > 1
          ? t('week.msgUp', { n: diff })
          : diff < 0
            ? t('week.msgDown')
            : t('week.msgSame');

  return (
    <Screen footer={<Button title={t('week.cta')} onPress={() => router.replace('/')} />}>
      <ModalHeader onClose={() => (router.canGoBack() ? router.back() : router.replace('/'))} />
      <Txt v="h1">{t('week.title')}</Txt>

      {/* One hero figure: workouts in the last 7 days (not the calendar week of the Progress tab), and how it compares */}
      <View style={{ marginTop: space.xl }}>
        <HeroFigure value={w.sessions} label={t('week.sessions7')} note={message} />
      </View>

      <View style={{ marginTop: space.md }}>
        <Figures
          items={[
            { value: w.minutes, label: t('week.minutes') },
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
