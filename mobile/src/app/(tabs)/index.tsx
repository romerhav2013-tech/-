import { DEMO } from '@/lib/config';
import { useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import { Button, Card, Gap, ListGroup, ListItem, ProgressBar, Row, Screen, Section, Txt } from '@/components/ui';
import { Icon } from '@/components/Icon';
import type { Plan } from '@/domain/types';
import type { Adjustment } from '@/domain/adaptive';
import { FREE_PLANS } from '@/domain/drills/free';
import { currentStreak, trainedToday } from '@/domain/gamification';
import { getProgram, programCompletion } from '@/domain/programs';
import { startOfWeek } from '@/domain/stats';
import { L, t } from '@/lib/i18n';
import { planMinutes } from '@/lib/format';
import { useAdaptive, useAssignedPlans, useNextProgramPlan, useStartWorkout } from '@/lib/plans';
import { fonts, radius, space, useTheme } from '@/lib/theme';
import { useApp } from '@/providers/AppState';
import { useSubscription } from '@/providers/Subscription';

/**
 * Home: one thing to do (today's workout), the week at a glance, and a short list of
 * alternatives. Everything else lives in its own tab.
 */
export default function Home() {
  const { colors } = useTheme();
  const { data, settings } = useApp();
  const { nameOf } = useSubscription();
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

  const hour = now.getHours();
  const greeting = hour < 12 ? t('home.morning') : hour < 18 ? t('home.afternoon') : t('home.evening');

  const activeProgram = data.activeProgramId ? getProgram(data.activeProgramId) : undefined;
  const progress = activeProgram ? data.programs[activeProgram.id] : undefined;
  const featured = useMemo(() => {
    const base = programPlan ?? FREE_PLANS[0];
    return adapt(base);
  }, [programPlan, adapt]);
  const quick = FREE_PLANS.filter((p) => p.id !== featured.plan.id.replace(':adaptive', ''));

  return (
    <Screen>
      <Row style={{ justifyContent: 'space-between', marginTop: space.sm }}>
        <Txt v="h1" style={{ flex: 1 }}>
          {doneToday ? t('home.doneToday') : greeting}
        </Txt>
        <Row gap={4} style={{ opacity: streak ? 1 : 0.5 }}>
          <Icon name="flame" size={20} color={streak ? colors.accent : colors.textDim} strokeWidth={2.2} />
          <Txt style={{ fontFamily: fonts.numHeavy, fontSize: 22 }}>{streak}</Txt>
        </Row>
      </Row>

      {/* The week: seven days, a filled dot for each day you trained */}
      <Row style={{ justifyContent: 'space-between', marginTop: space.lg }}>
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
                  width: 8,
                  height: 8,
                  borderRadius: 4,
                  backgroundColor: done ? colors.accent : today ? colors.text : colors.surface3,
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
          <Txt v="title" style={{ marginTop: 2 }}>
            {L(a.plan.name)}
          </Txt>
          {a.note ? (
            <Txt dim style={{ marginTop: 4 }}>
              “{a.note}”
            </Txt>
          ) : null}
          <Txt v="caption" dim style={{ marginTop: 4 }}>
            {t('common.minutes', { n: planMinutes(a.plan.items) })} · {t('home.drills', { n: a.plan.items.length })}
          </Txt>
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
        programPct={activeProgram && progress ? programCompletion(activeProgram, progress) : null}
      />

      {quick.length > 0 && (
        <Section title={t('home.quickPlans')}>
          <ListGroup>
            {quick.map((p) => (
              <ListItem
                key={p.id}
                title={L(p.name)}
                onPress={() => start(adapt(p).plan)}
                right={
                  <Txt v="caption" dim>
                    {t('common.minutes', { n: planMinutes(p.items) })}
                  </Txt>
                }
              />
            ))}
          </ListGroup>
        </Section>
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
  programPct,
}: {
  label: string;
  plan: Plan;
  adjustments: Adjustment[];
  onStart: () => void;
  nameOf: (id: string) => { he: string; en: string };
  programPct: number | null;
}) {
  const { colors } = useTheme();
  const [open, setOpen] = useState(false);
  const changes = adjustments.filter((a) => a.kind !== 'keep');
  return (
    <View style={{ marginTop: space.xl, backgroundColor: colors.surface, borderRadius: radius.lg, padding: space.xl }}>
      <Txt v="caption" dim>
        {label}
      </Txt>
      <Txt v="h1" style={{ fontSize: 30, lineHeight: 36, marginTop: 4 }}>
        {L(plan.name)}
      </Txt>
      <Txt dim style={{ marginTop: 6 }}>
        {t('common.minutes', { n: planMinutes(plan.items) })} · {t('home.drills', { n: plan.items.length })}
      </Txt>

      {programPct !== null && (
        <View style={{ marginTop: space.lg }}>
          <ProgressBar value={programPct} height={4} />
        </View>
      )}

      {open && (
        <View style={{ marginTop: space.lg, gap: 8 }}>
          {plan.items.map((it, i) => (
            <Row key={`${it.drillId}-${i}`} style={{ justifyContent: 'space-between' }}>
              <Txt style={{ flex: 1 }} numberOfLines={1}>
                {L(nameOf(it.drillId))}
              </Txt>
              <Txt v="caption" dim>
                {it.sec ? t('common.minShort', { n: Math.round(it.sec / 60) }) : t('common.reps', { n: it.reps })}
              </Txt>
            </Row>
          ))}
          {changes.map((a, i) => (
            <Txt key={`c${i}`} v="caption" dim>
              {t(`adapt.${a.kind}` as 'adapt.progress', { drill: L(nameOf(a.drillId)), to: a.newDrillId ? L(nameOf(a.newDrillId)) : '', pct: Math.round((a.pct ?? 0) * 100) })}
            </Txt>
          ))}
        </View>
      )}

      <Gap h={space.xl} />
      <Button title={t('home.start')} onPress={onStart} />
      <Pressable accessibilityRole="button" onPress={() => setOpen(!open)} hitSlop={8} style={{ alignSelf: 'center', marginTop: space.md }}>
        <Txt v="caption" dim bold>
          {open ? t('common.hide') : changes.length ? t('home.whatsInsideAdapted', { n: changes.length }) : t('home.whatsInside')}
        </Txt>
      </Pressable>
    </View>
  );
}
