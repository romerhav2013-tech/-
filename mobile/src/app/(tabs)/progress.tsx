import { useMemo, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { router } from 'expo-router';
import { Card, Chip, Empty, Pill, Row, Screen, Section, Stat, Txt } from '@/components/ui';
import { Icon } from '@/components/Icon';
import { BarChart, CategoryBars, LineChart } from '@/components/charts';
import { BADGES, currentStreak, longestStreak } from '@/domain/gamification';
import {
  monthComparison,
  sessionTotals,
  strengthsAndWeaknesses,
  successSeries,
  trackedDrillIds,
  visibleHistory,
  weekStats,
  weeklyMinutes,
} from '@/domain/stats';
import { L, t, type TKey } from '@/lib/i18n';
import { shortDate, mmss } from '@/lib/format';
import { space, useTheme } from '@/lib/theme';
import { useApp } from '@/providers/AppState';
import { useSubscription } from '@/providers/Subscription';

export default function Progress() {
  const { colors } = useTheme();
  const { data, settings } = useApp();
  const { has, requireFeature, nameOf } = useSubscription();
  const now = new Date();
  const advanced = has('advancedStats');
  const fullHistory = has('fullHistory');

  const week = weekStats(data.sessions, now);
  const streak = currentStreak(data.sessions, now);
  const longest = longestStreak(data.sessions);
  const history = visibleHistory(data.sessions, fullHistory, now);
  const hiddenCount = data.sessions.length - history.length;

  return (
    <Screen>
      <Txt v="h1">{t('prog.title')}</Txt>

      <Card style={{ marginTop: space.lg }}>
        <Txt v="caption" dim bold>
          {t('prog.thisWeek')}
        </Txt>
        <Row style={{ marginTop: space.md }}>
          <Stat value={week.sessions} label={t('prog.workouts')} />
          <Stat value={week.minutes} label={t('prog.minutes')} />
          <Stat value={week.pct !== null ? `${week.pct}%` : '—'} label={t('prog.success')} color={colors.accent} />
        </Row>
      </Card>

      <Row style={{ marginTop: space.md }}>
        <Card style={{ flex: 1 }}>
          <Row gap={8}>
            <Icon name="flame" color={colors.accent} />
            <Txt v="title">{streak}</Txt>
          </Row>
          <Txt v="caption" dim>
            {t('prog.streak')}
          </Txt>
        </Card>
        <Card style={{ flex: 1 }}>
          <Row gap={8}>
            <Icon name="trophy" color={colors.gold} />
            <Txt v="title">{longest}</Txt>
          </Row>
          <Txt v="caption" dim>
            {t('prog.longest')}
          </Txt>
        </Card>
      </Row>

      {advanced ? <AdvancedStats /> : (
        <Card accent style={{ marginTop: space.xl }} onPress={() => requireFeature('advancedStats')}>
          <Row>
            <Icon name="chart" color={colors.accent} size={28} />
            <View style={{ flex: 1 }}>
              <Txt v="title">{t('prog.advancedTitle')}</Txt>
              <Txt dim>{t('prog.advancedBody')}</Txt>
            </View>
            <Icon name="lock" color={colors.textDim} />
          </Row>
        </Card>
      )}

      <Section title={t('prog.badges')} action={<Txt dim>{`${data.badges.length}/${BADGES.length}`}</Txt>}>
        <Row style={{ flexWrap: 'wrap' }} gap={space.sm}>
          {BADGES.map((b) => {
            const got = data.badges.includes(b.id);
            return (
              <View key={b.id} style={{ width: '31%', alignItems: 'center', padding: space.sm, borderRadius: 14, backgroundColor: colors.surface, opacity: got ? 1 : 0.4 }} accessibilityLabel={`${t(`badge.${b.id}` as TKey)}${got ? '' : ` (${t('prog.locked')})`}`}>
                <Txt v="h1">{got ? b.icon : '🔒'}</Txt>
                <Txt v="caption" center numberOfLines={2}>
                  {t(`badge.${b.id}` as TKey)}
                </Txt>
              </View>
            );
          })}
        </Row>
      </Section>

      <Section title={fullHistory ? t('prog.history') : t('prog.history7')}>
        {history.length === 0 ? (
          <Empty icon="calendar" text={t('prog.noHistory')} />
        ) : (
          <View style={{ gap: space.sm }}>
            {history.slice(0, 50).map((s) => {
              const tot = sessionTotals(s);
              return (
                <Card key={s.id} onPress={() => router.push({ pathname: '/session/[id]', params: { id: s.id } })}>
                  <Row style={{ justifyContent: 'space-between' }}>
                    <View style={{ flex: 1 }}>
                      <Txt bold numberOfLines={1}>
                        {L(s.planName)}
                      </Txt>
                      <Txt v="caption" dim>
                        {shortDate(s.startedAt, settings.locale)} · {mmss(s.durationSec)}
                      </Txt>
                    </View>
                    {tot.pct !== null && <Pill label={`${tot.pct}%`} />}
                  </Row>
                </Card>
              );
            })}
          </View>
        )}
        {!fullHistory && hiddenCount > 0 && (
          <Card style={{ marginTop: space.md }} onPress={() => requireFeature('fullHistory')}>
            <Row>
              <Icon name="lock" color={colors.textDim} />
              <Txt style={{ flex: 1 }}>{t('prog.olderHidden', { n: hiddenCount })}</Txt>
            </Row>
          </Card>
        )}
      </Section>
    </Screen>
  );
}

function AdvancedStats() {
  const { colors } = useTheme();
  const { data, settings } = useApp();
  const { nameOf } = useSubscription();
  const now = new Date();
  const [drill, setDrill] = useState<string | null>(null);
  const tracked = useMemo(() => trackedDrillIds(data.sessions), [data.sessions]);
  const selected = drill ?? tracked[0] ?? null;
  const series = selected ? successSeries(data.sessions, selected).slice(-15) : [];
  const sw = strengthsAndWeaknesses(data.sessions, now);
  const month = monthComparison(data.sessions, now);
  const weeks = weeklyMinutes(data.sessions, now, 8);
  const delta = (n: number | null, suffix = '') => (n === null ? '—' : `${n > 0 ? '+' : ''}${n}${suffix}`);

  return (
    <>
      <Section title={t('prog.successOverTime')}>
        <Card>
          {tracked.length === 0 ? (
            <Empty icon="chart" text={t('prog.noTracked')} />
          ) : (
            <>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingBottom: space.md }}>
                {tracked.slice(0, 12).map((id) => (
                  <Chip key={id} label={L(nameOf(id))} active={selected === id} onPress={() => setDrill(id)} />
                ))}
              </ScrollView>
              {series.length > 1 ? (
                <LineChart data={series.map((p) => ({ label: shortDate(p.date, settings.locale), value: p.pct }))} />
              ) : (
                <Txt dim center>
                  {t('prog.needMore')}
                </Txt>
              )}
            </>
          )}
        </Card>
      </Section>

      <Section title={t('prog.strengths')}>
        <Card>
          {sw.ranked.length === 0 ? (
            <Txt dim>{t('prog.needMore')}</Txt>
          ) : (
            <>
              <CategoryBars rows={sw.ranked.map((c) => ({ label: t(`cat.${c.category}` as TKey), pct: c.pct, attempts: c.attempts }))} />
              {sw.strengths[0] && (
                <Txt style={{ marginTop: space.md }}>
                  💪 {t('prog.strongest', { cat: t(`cat.${sw.strengths[0].category}` as TKey) })}
                </Txt>
              )}
              {sw.weaknesses[0] && (
                <Txt style={{ marginTop: 4 }}>
                  🎯 {t('prog.weakest', { cat: t(`cat.${sw.weaknesses[0].category}` as TKey) })}
                </Txt>
              )}
            </>
          )}
        </Card>
      </Section>

      <Section title={t('prog.vsLastMonth')}>
        <Card>
          <Row>
            <Stat value={delta(month.delta.sessions)} label={t('prog.workouts')} color={month.delta.sessions >= 0 ? colors.success : colors.danger} />
            <Stat value={delta(month.delta.minutes)} label={t('prog.minutes')} color={month.delta.minutes >= 0 ? colors.success : colors.danger} />
            <Stat value={delta(month.delta.pct, '%')} label={t('prog.success')} color={(month.delta.pct ?? 0) >= 0 ? colors.success : colors.danger} />
          </Row>
          <Txt v="caption" dim center style={{ marginTop: space.sm }}>
            {t('prog.monthDetail', { a: month.current.sessions, b: month.previous.sessions })}
          </Txt>
        </Card>
      </Section>

      <Section title={t('prog.weeklyMinutes')}>
        <Card>
          <BarChart data={weeks.map((w) => ({ label: shortDate(w.start, settings.locale), value: w.minutes }))} suffix={` ${t('prog.min')}`} />
        </Card>
      </Section>
    </>
  );
}
