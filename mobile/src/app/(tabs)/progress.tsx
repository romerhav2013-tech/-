import { useMemo, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { router } from 'expo-router';
import { Card, Chip, Empty, Figures, Header, ListGroup, ListItem, Num, Row, Screen, Section, Txt } from '@/components/ui';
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
import { hues, radius, space, useTheme } from '@/lib/theme';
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
  const lastWeek = weekStats(data.sessions, new Date(now.getTime() - 7 * 86400000));
  const vsLast = week.sessions - lastWeek.sessions;

  return (
    <Screen>
      <Header title={t('prog.title')} />

      {/* One hero figure: sessions this week, against last week */}
      <View
        accessible
        accessibilityLabel={`${week.sessions} ${t('prog.workoutsThisWeek')}`}
        style={{ backgroundColor: colors.live, borderRadius: radius.lg, padding: space.xl, overflow: 'hidden' }}
      >
        <Num size={104} color={colors.white} style={{ lineHeight: 104 }}>
          {week.sessions}
        </Num>
        <Txt v="bodyLg" color={colors.white}>{t('prog.workoutsThisWeek')}</Txt>
        <Txt color="rgba(255,255,255,0.85)" style={{ marginTop: 2 }}>
          {vsLast === 0 ? t('prog.sameAsLastWeek') : t(vsLast > 0 ? 'prog.moreThanLastWeek' : 'prog.fewerThanLastWeek', { n: Math.abs(vsLast) })}
        </Txt>
      </View>

      {/* Supporting figures, quiet */}
      <View style={{ marginTop: space.xl }}>
        <Figures
          items={[
            { value: week.minutes, label: t('prog.minutesThisWeek'), color: hues[1] },
            { value: week.pct !== null ? `${week.pct}%` : '–', label: t('prog.success'), color: hues[2] },
            { value: streak, label: t('prog.streak'), color: hues[0] },
            { value: longest, label: t('prog.longest'), color: hues[3] },
          ]}
        />
      </View>

      {advanced ? <AdvancedStats /> : (
        <View style={{ marginTop: space.xl }}>
          <ListGroup>
            <ListItem title={t('prog.advancedTitle')} subtitle={t('prog.advancedBody')} onPress={() => requireFeature('advancedStats')} right={<Icon name="lock" size={16} color={colors.textFaint} strokeWidth={1.8} />} />
          </ListGroup>
        </View>
      )}

      <Section title={t('prog.badges')} action={<Num size={20} color={colors.textDim}>{`${data.badges.length}/${BADGES.length}`}</Num>}>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', rowGap: space.lg }}>
          {BADGES.map((b, bi) => {
            const got = data.badges.includes(b.id);
            return (
              <View key={b.id} style={{ width: '33.33%', alignItems: 'center', gap: 6, paddingHorizontal: 4 }} accessible accessibilityLabel={`${t(`badge.${b.id}` as TKey)}${got ? '' : ` (${t('prog.locked')})`}`}>
                <Medal icon={b.icon} earned={got} size={60} color={hues[bi % hues.length]} />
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
                  <Row style={{ paddingVertical: space.md, minHeight: 60 }} gap={space.lg}>
                    <View style={{ width: 36, alignItems: 'center' }}>
                      <Num size={24} color={colors.accent}>{d.getDate()}</Num>
                      <Txt v="caption" dim style={{ fontSize: 11, lineHeight: 13 }}>
                        {t(`day.short.${d.getDay()}` as 'day.short.0')}
                      </Txt>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Txt v="bodyLg" numberOfLines={1} style={{ fontSize: 16, lineHeight: 22 }}>
                        {L(s.planName)}
                      </Txt>
                      <Txt v="caption" dim>
                        {shortDate(s.startedAt, settings.locale)} · {mmss(s.durationSec)}
                      </Txt>
                    </View>
                    {tot.pct !== null ? (
                      <Num size={22} color={tot.pct >= 80 ? colors.success : tot.pct >= 60 ? colors.accent : colors.live}>{`${tot.pct}%`}</Num>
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
          <View style={{ marginTop: space.md }}>
            <ListGroup>
              <ListItem title={t('prog.olderHidden', { n: hiddenCount })} subtitle={t('prog.olderHiddenSub')} onPress={() => requireFeature('fullHistory')} right={<Icon name="lock" size={16} color={colors.textFaint} strokeWidth={1.8} />} />
            </ListGroup>
          </View>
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
  const delta = (n: number | null, suffix = '') => (n === null ? '-' : `${n > 0 ? '+' : ''}${n}${suffix}`);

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
                  <Icon name="strength" size={18} color={colors.textDim} strokeWidth={1.8} />
                  <Txt style={{ flex: 1 }}>{t('prog.strongest', { cat: t(`cat.${sw.strengths[0].category}` as TKey) })}</Txt>
                </Row>
              )}
              {sw.weaknesses[0] && (
                <Row gap={8} style={{ marginTop: 6 }}>
                  <Icon name="target" size={18} color={colors.textDim} strokeWidth={1.8} />
                  <Txt style={{ flex: 1 }}>{t('prog.weakest', { cat: t(`cat.${sw.weaknesses[0].category}` as TKey) })}</Txt>
                </Row>
              )}
            </>
          )}
        </Card>
      </Section>

      <Section title={t('prog.vsLastMonth')}>
        <ListGroup>
          <DeltaRow label={t('prog.workouts')} value={delta(month.delta.sessions)} />
          <DeltaRow label={t('prog.minutes')} value={delta(month.delta.minutes)} />
          <DeltaRow label={t('prog.success')} value={delta(month.delta.pct, '%')} />
        </ListGroup>
        <Txt v="caption" dim style={{ marginTop: space.sm }}>
          {t('prog.monthDetail', { a: month.current.sessions, b: month.previous.sessions })}
        </Txt>
      </Section>

      <Section title={t('prog.weeklyMinutes')}>
        <Card>
          <BarChart data={weeks.map((w) => ({ label: shortDate(w.start, settings.locale), value: w.minutes }))} suffix={` ${t('prog.min')}`} />
        </Card>
      </Section>
    </>
  );
}

/** "+3" next to its label; the sign stays on the left of the number in both directions. */
function DeltaRow({ label, value }: { label: string; value: string }) {
  return (
    <Row style={{ justifyContent: 'space-between', minHeight: 52 }}>
      <Txt>{label}</Txt>
      <Num size={24}>{value}</Num>
    </Row>
  );
}
