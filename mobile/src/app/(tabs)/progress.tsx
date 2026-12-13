import { useMemo, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { router } from 'expo-router';
import { Card, Chip, Empty, Header, IconTile, ListGroup, Num, Row, Screen, Section, Stat, Txt } from '@/components/ui';
import { Medal } from '@/components/brand';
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
import { radius, space, useTheme } from '@/lib/theme';
import { useApp } from '@/providers/AppState';
import { useSubscription } from '@/providers/Subscription';

export default function Progress() {
  const { colors } = useTheme();
  const { data, settings } = useApp();
  const { has, requireFeature } = useSubscription();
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
      <Header eyebrow={t('prog.thisWeek')} title={t('prog.title')} />

      {/* Scoreboard */}
      <View style={{ flexDirection: 'row', backgroundColor: colors.surface, borderRadius: radius.lg, paddingVertical: space.lg }}>
        <Stat value={week.sessions} label={t('prog.workouts')} />
        <View style={{ width: 1, backgroundColor: colors.surface2 }} />
        <Stat value={week.minutes} label={t('prog.minutes')} />
        <View style={{ width: 1, backgroundColor: colors.surface2 }} />
        <Stat value={week.pct !== null ? `${week.pct}%` : '—'} label={t('prog.success')} color={week.pct !== null ? colors.accent : undefined} />
      </View>

      <Row style={{ marginTop: space.sm }} gap={space.sm}>
        <Card style={{ flex: 1 }}>
          <Row style={{ justifyContent: 'space-between' }}>
            <Num size={40}>{streak}</Num>
            <IconTile name="flame" color={streak ? colors.accent : colors.textFaint} size={36} />
          </Row>
          <Txt v="caption" dim>
            {t('prog.streak')}
          </Txt>
        </Card>
        <Card style={{ flex: 1 }}>
          <Row style={{ justifyContent: 'space-between' }}>
            <Num size={40}>{longest}</Num>
            <IconTile name="trophy" color={colors.gold} size={36} />
          </Row>
          <Txt v="caption" dim>
            {t('prog.longest')}
          </Txt>
        </Card>
      </Row>

      {advanced ? <AdvancedStats /> : (
        <Card tone="inverse" style={{ marginTop: space.xxl }} onPress={() => requireFeature('advancedStats')}>
          <Row style={{ alignItems: 'flex-start' }}>
            <View style={{ flex: 1, gap: 4 }}>
              <Txt v="eyebrow" color={colors.accent}>
                PREMIUM
              </Txt>
              <Txt v="title" color={colors.onInverse}>
                {t('prog.advancedTitle')}
              </Txt>
              <Txt color={colors.onInverse} style={{ opacity: 0.7 }}>
                {t('prog.advancedBody')}
              </Txt>
            </View>
            <IconTile name="chart" color={colors.accent} solid />
          </Row>
        </Card>
      )}

      <Section title={t('prog.badges')} action={<Num size={20} color={colors.textDim}>{`${data.badges.length}/${BADGES.length}`}</Num>}>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', rowGap: space.lg }}>
          {BADGES.map((b) => {
            const got = data.badges.includes(b.id);
            return (
              <View key={b.id} style={{ width: '33.33%', alignItems: 'center', gap: 6, paddingHorizontal: 4 }} accessible accessibilityLabel={`${t(`badge.${b.id}` as TKey)}${got ? '' : ` (${t('prog.locked')})`}`}>
                <Medal icon={b.icon} earned={got} size={60} />
                <Txt v="caption" center numberOfLines={2} color={got ? colors.text : colors.textFaint}>
                  {t(`badge.${b.id}` as TKey)}
                </Txt>
              </View>
            );
          })}
        </View>
      </Section>

      <Section title={fullHistory ? t('prog.history') : t('prog.history7')}>
        {history.length === 0 ? (
          <Empty icon="calendar" text={t('prog.noHistory')} />
        ) : (
          <ListGroup>
            {history.slice(0, 50).map((s) => {
              const tot = sessionTotals(s);
              const d = new Date(s.startedAt);
              return (
                <Pressable key={s.id} accessibilityRole="button" onPress={() => router.push({ pathname: '/session/[id]', params: { id: s.id } })} style={({ pressed }) => ({ opacity: pressed ? 0.6 : 1 })}>
                  <Row style={{ paddingVertical: space.md }}>
                    <View style={{ width: 36, alignItems: 'center' }}>
                      <Num size={24}>{d.getDate()}</Num>
                      <Txt v="caption" dim style={{ fontSize: 11, lineHeight: 13 }}>
                        {t(`day.short.${d.getDay()}` as 'day.short.0')}
                      </Txt>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Txt bold numberOfLines={1}>
                        {L(s.planName)}
                      </Txt>
                      <Txt v="caption" dim>
                        {shortDate(s.startedAt, settings.locale)} · {mmss(s.durationSec)}
                      </Txt>
                    </View>
                    {tot.pct !== null ? (
                      <Num size={22} color={colors.accent}>{`${tot.pct}%`}</Num>
                    ) : (
                      <Icon name="chevron" size={16} color={colors.textFaint} />
                    )}
                  </Row>
                </Pressable>
              );
            })}
          </ListGroup>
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
                <Row gap={8} style={{ marginTop: space.md }}>
                  <Icon name="strength" size={18} color={colors.success} />
                  <Txt style={{ flex: 1 }}>{t('prog.strongest', { cat: t(`cat.${sw.strengths[0].category}` as TKey) })}</Txt>
                </Row>
              )}
              {sw.weaknesses[0] && (
                <Row gap={8} style={{ marginTop: 6 }}>
                  <Icon name="target" size={18} color={colors.accent} />
                  <Txt style={{ flex: 1 }}>{t('prog.weakest', { cat: t(`cat.${sw.weaknesses[0].category}` as TKey) })}</Txt>
                </Row>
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
