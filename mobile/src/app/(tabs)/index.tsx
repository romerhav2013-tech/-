import { DEMO } from '@/lib/config';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Button, Card, Gap, ListGroup, ListItem, Num, ProgressBar, Row, Screen, Section, Txt } from '@/components/ui';
import type { CategoryId, Plan } from '@/domain/types';
import type { Adjustment } from '@/domain/adaptive';
import { FREE_PLANS } from '@/domain/drills/free';
import { currentStreak, trainedToday } from '@/domain/gamification';
import { getProgram, programCompletion } from '@/domain/programs';
import { startOfWeek } from '@/domain/stats';
import { L, t } from '@/lib/i18n';
import { longDate, planMinutes } from '@/lib/format';
import { useAdaptive, useAssignedPlans, useNextProgramPlan, useStartWorkout } from '@/lib/plans';
import { fonts, space, useTheme } from '@/lib/theme';
import { useApp } from '@/providers/AppState';
import { useSubscription } from '@/providers/Subscription';
import { ProCard } from '@/components/ProCard';

/**
 * Home: one thing to do (today's workout), the week at a glance, and a short list of
 * alternatives. Everything else lives in its own tab.
 */
export default function Home() {
  const { colors } = useTheme();
  const { data, settings } = useApp();
  const { nameOf, isPremium, categoryOf } = useSubscription();
  const start = useStartWorkout();
  const adapt = useAdaptive();
  const programPlan = useNextProgramPlan();
  const { plans: assigned } = useAssignedPlans();
  const now = new Date();

  const streak = currentStreak(data.sessions, now);
  const doneToday = trainedToday(data.sessions, now);
  const weekStart = startOfWeek(now);
  const weekDays = new Set(
    data.sessions.filter((s) => new Date(s.startedAt) >= weekStart).map((s) => new Date(s.startedAt).getDay()),
  );

  const activeProgram = data.activeProgramId ? getProgram(data.activeProgramId) : undefined;
  const progress = activeProgram ? data.programs[activeProgram.id] : undefined;
  const featured = useMemo(() => {
    // Without a program, the free plan closest to the session length chosen at sign-up.
    const want = settings.profile?.minutes ?? 20;
    const base = programPlan ?? [...FREE_PLANS].sort((x, y) => Math.abs(planMinutes(x.items) - want) - Math.abs(planMinutes(y.items) - want))[0];
    return adapt(base);
  }, [programPlan, adapt, settings.profile?.minutes]);
  const quick = FREE_PLANS.filter((p) => p.id !== featured.plan.id.replace(':adaptive', ''));

  return (
    <Screen>
      {/* Context line, the poster title, and the streak as a scoreboard figure */}
      <Row style={{ justifyContent: 'space-between', alignItems: 'flex-end', marginTop: space.sm }}>
        <View style={{ flex: 1 }}>
          <Txt v="eyebrow">{longDate(now, settings.locale)}</Txt>
          <Txt v="h1" numberOfLines={2}>
            {doneToday ? t('home.doneToday') : t('home.readyTitle')}
          </Txt>
        </View>
        <View style={{ alignItems: 'center', minWidth: 56 }} accessible accessibilityLabel={t('home.streak', { n: streak })}>
          <Num size={38} color={streak ? colors.text : colors.textFaint}>
            {streak}
          </Num>
          <Txt v="caption" dim style={{ fontSize: 11, lineHeight: 14 }}>
            {t('home.streakDays')}
          </Txt>
        </View>
      </Row>

      {/* The week: a filled mark for each day trained, a ring for today */}
      <Row style={{ justifyContent: 'space-between', marginTop: space.xl }}>
        {Array.from({ length: 7 }, (_, d) => {
          const done = weekDays.has(d);
          const today = d === now.getDay();
          return (
            <View key={d} style={{ alignItems: 'center', gap: 6, flex: 1 }}>
              <Txt v="caption" color={today ? colors.text : colors.textFaint} bold={today}>
                {t(`day.short.${d}` as 'day.short.0')}
              </Txt>
              <View
                style={{
                  width: 10,
                  height: 10,
                  borderRadius: 5,
                  backgroundColor: done ? colors.text : today ? colors.ball : 'transparent',
                  borderWidth: done || today ? 0 : 1,
                  borderColor: colors.textFaint,
                }}
              />
            </View>
          );
        })}
      </Row>

      {assigned.map((a) => (
        <Card key={a.id} style={{ marginTop: space.xl }}>
          <Txt v="caption" dim>
            {t('home.fromCoach')}
          </Txt>
          <Txt v="title" style={{ marginTop: 2, fontSize: 22, lineHeight: 28 }}>
            {L(a.plan.name)}
          </Txt>
          {a.note ? (
            <Txt dim style={{ marginTop: 4 }}>
              “{a.note}”
            </Txt>
          ) : null}
          <PlanMeta minutes={planMinutes(a.plan.items)} drills={a.plan.items.length} />
          <Gap h={space.lg} />
          <Button title={t('home.start')} onPress={() => start(a.plan)} />
        </Card>
      ))}

      <FeaturedCard
        label={activeProgram ? L(activeProgram.name) : t('home.todayWorkout')}
        plan={featured.plan}
        adjustments={featured.adjustments}
        onStart={() => start(featured.plan)}
        nameOf={nameOf}
        categoryOf={categoryOf}
        programPct={activeProgram && progress ? programCompletion(activeProgram, progress) : null}
      />

      {quick.length > 0 && (
        <Section title={t('home.quickPlans')}>
          <ListGroup>
            {quick.map((p) => (
              <ListItem key={p.id} title={L(p.name)} subtitle={t('home.drillsCount', { n: p.items.length })} onPress={() => start(adapt(p).plan)} right={<Minutes n={planMinutes(p.items)} />} />
            ))}
          </ListGroup>
        </Section>
      )}

      {/* Premium stays findable from the first screen; subscribers only see it in the demo build */}
      {(!isPremium || DEMO) && (
        <View style={{ marginTop: space.xxl }}>
          <ProCard />
        </View>
      )}

      {DEMO ? (
        <Txt v="caption" faint center style={{ marginTop: space.xxl }}>
          {t('demo.banner')}
        </Txt>
      ) : settings.devPremium && __DEV__ ? (
        <Txt v="caption" faint center style={{ marginTop: space.xxl }}>
          {t('dev.premiumOn')}
        </Txt>
      ) : null}
    </Screen>
  );
}

function FeaturedCard({
  label,
  plan,
  adjustments,
  onStart,
  nameOf,
  categoryOf,
  programPct,
}: {
  label: string;
  plan: Plan;
  adjustments: Adjustment[];
  onStart: () => void;
  nameOf: (id: string) => { he: string; en: string };
  categoryOf: (id: string) => CategoryId;
  programPct: number | null;
}) {
  const { colors } = useTheme();
  const cats = [...new Set(plan.items.map((it) => categoryOf(it.drillId)))].slice(0, 4);
  const [open, setOpen] = useState(false);
  const changes = adjustments.filter((a) => a.kind !== 'keep');
  return (
    // An editorial block on the page: kicker, headline, the facts, one ink button.
    <View style={{ marginTop: space.xxl, paddingTop: space.lg, borderTopWidth: 1, borderTopColor: colors.text }}>
      <Txt v="caption" color={colors.accent} style={{ fontFamily: fonts.semibold }}>
        {label}
      </Txt>
      <Txt style={{ fontFamily: fonts.display, fontSize: 34, lineHeight: 40, color: colors.text, marginTop: space.xs }}>{L(plan.name)}</Txt>
      <PlanMeta minutes={planMinutes(plan.items)} drills={plan.items.length} />
      <Txt dim style={{ marginTop: space.sm }}>
        {cats.map((c) => t(`cat.${c}` as 'cat.fh')).join(' · ')}
      </Txt>

      {programPct !== null && (
        <View style={{ marginTop: space.lg }}>
          <ProgressBar value={programPct} color={colors.text} />
        </View>
      )}

      {open && (
        <View style={{ marginTop: space.lg, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border }}>
          {plan.items.map((it, i) => (
            <Row key={`${it.drillId}-${i}`} style={{ justifyContent: 'space-between', paddingVertical: 10, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border }}>
              <Txt style={{ flex: 1 }} numberOfLines={1}>
                {L(nameOf(it.drillId))}
              </Txt>
              <Txt v="caption" dim style={{ writingDirection: 'ltr' }}>
                {it.sec ? t('common.minShort', { n: Math.round(it.sec / 60) }) : t('common.reps', { n: it.reps })}
              </Txt>
            </Row>
          ))}
          {changes.map((a, i) => (
            <Txt key={`c${i}`} v="caption" dim style={{ marginTop: space.sm }}>
              {t(`adapt.${a.kind}` as 'adapt.progress', { drill: L(nameOf(a.drillId)), to: a.newDrillId ? L(nameOf(a.newDrillId)) : '', pct: Math.round((a.pct ?? 0) * 100) })}
            </Txt>
          ))}
        </View>
      )}

      <Gap h={space.xl} />
      <Button title={t('home.start')} onPress={onStart} />
      <Pressable accessibilityRole="button" onPress={() => setOpen(!open)} hitSlop={8} style={({ pressed }) => ({ alignSelf: 'center', marginTop: space.sm, minHeight: 40, justifyContent: 'center', opacity: pressed ? 0.6 : 1 })}>
        <Txt v="caption" dim style={{ textDecorationLine: 'underline' }}>
          {open ? t('common.hide') : changes.length ? t('home.whatsInsideAdapted', { n: changes.length }) : t('home.whatsInside')}
        </Txt>
      </Pressable>
    </View>
  );
}

/** "32 דק׳ · 6 תרגילים" with the numbers set as scoreboard figures. */
function PlanMeta({ minutes, drills, color }: { minutes: number; drills: number; color?: string }) {
  const dim = color;
  return (
    <Row gap={6} style={{ marginTop: 6 }}>
      <Num size={20} color={color} style={{ lineHeight: 24 }}>
        {minutes}
      </Num>
      <Txt dim={!color} color={dim}>{t('home.minUnit')}</Txt>
      <Txt faint={!color} color={dim}>·</Txt>
      <Num size={20} color={color} style={{ lineHeight: 24 }}>
        {drills}
      </Num>
      <Txt dim={!color} color={dim}>{t('home.drillsUnit')}</Txt>
    </Row>
  );
}

function Minutes({ n }: { n: number }) {
  return (
    <Row gap={4}>
      <Num size={20} style={{ lineHeight: 24 }}>
        {n}
      </Num>
      <Txt v="caption" dim>
        {t('home.minUnit')}
      </Txt>
    </Row>
  );
}
