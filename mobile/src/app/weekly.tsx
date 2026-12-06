import { router } from 'expo-router';
import { View } from 'react-native';
import { Button, Card, Gap, ModalHeader, Row, Screen, Stat, Txt } from '@/components/ui';
import { currentStreak } from '@/domain/gamification';
import { weeklySummary } from '@/domain/stats';
import { L, t } from '@/lib/i18n';
import { space, useTheme } from '@/lib/theme';
import { useApp } from '@/providers/AppState';
import { useSubscription } from '@/providers/Subscription';

/** Weekly progress summary (also opened from the Sunday-evening notification). */
export default function Weekly() {
  const { colors } = useTheme();
  const { data } = useApp();
  const { nameOf } = useSubscription();
  const now = new Date();
  const w = weeklySummary(data.sessions, now);
  const streak = currentStreak(data.sessions, now);
  const diff = w.minutes - w.previous.minutes;
  const message =
    w.sessions === 0 ? t('week.msgNone') : diff > 0 ? t('week.msgUp', { n: diff }) : diff < 0 ? t('week.msgDown') : t('week.msgSame');

  return (
    <Screen>
      <ModalHeader title={t('week.title')} onClose={() => (router.canGoBack() ? router.back() : router.replace('/'))} />
      <View style={{ alignItems: 'center', gap: 8, marginVertical: space.lg }}>
        <Txt v="hero">{w.sessions >= 3 ? '🔥' : w.sessions ? '💪' : '🏓'}</Txt>
        <Txt v="title" center>
          {message}
        </Txt>
      </View>
      <Card>
        <Row>
          <Stat value={w.sessions} label={t('prog.workouts')} />
          <Stat value={w.minutes} label={t('prog.minutes')} />
          <Stat value={w.pct !== null ? `${w.pct}%` : '—'} label={t('prog.success')} color={colors.accent} />
        </Row>
        <Txt v="caption" dim center style={{ marginTop: space.md }}>
          {t('week.prev', { s: w.previous.sessions, m: w.previous.minutes })}
        </Txt>
      </Card>
      <Gap />
      <Row>
        <Card style={{ flex: 1 }}>
          <Txt v="caption" dim>
            {t('prog.streak')}
          </Txt>
          <Txt v="title">🔥 {streak}</Txt>
        </Card>
        <Card style={{ flex: 1 }}>
          <Txt v="caption" dim>
            {t('week.best')}
          </Txt>
          <Txt bold numberOfLines={2}>
            {w.bestDrillId ? `${L(nameOf(w.bestDrillId))} · ${w.bestPct}%` : '—'}
          </Txt>
        </Card>
      </Row>
      <Gap h={space.xl} />
      <Button title={t('week.cta')} icon="play" onPress={() => router.replace('/')} />
    </Screen>
  );
}
