import { DEMO } from '@/lib/config';
import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { Button, Card, Gap, Pill, ProgressBar, Row, Screen, Section, Txt } from '@/components/ui';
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
import { space, useTheme } from '@/lib/theme';
import { useApp } from '@/providers/AppState';
import { useSubscription } from '@/providers/Subscription';

export default function Home() {
  const { colors } = useTheme();
  const { data, settings } = useApp();
  const { isPremium, requireFeature, nameOf } = useSubscription();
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
  const featured = useMemo(() => {
    const base = programPlan ?? FREE_PLANS[0];
    return adapt(base);
  }, [programPlan, adapt]);

  return (
    <Screen>
      <Txt dim>{greeting}</Txt>
      <Txt v="h1">{doneToday ? t('home.doneToday') : t('home.readyTitle')}</Txt>

      {/* Streak + week */}
      <Card style={{ marginTop: space.lg }}>
        <Row style={{ justifyContent: 'space-between' }}>
          <Row gap={space.sm}>
            <Icon name="flame" color={streak ? colors.accent : colors.textDim} size={30} />
            <View>
              <Txt v="title">{t('home.streak', { n: streak })}</Txt>
              <Txt v="caption" dim>
                {streak ? (doneToday ? t('home.streakSafe') : t('home.streakKeep')) : t('home.streakStart')}
              </Txt>
            </View>
          </Row>
        </Row>
        <Row style={{ justifyContent: 'space-between', marginTop: space.lg }}>
          {Array.from({ length: 7 }, (_, d) => (
            <View key={d} style={{ alignItems: 'center', gap: 6 }}>
              <View
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: 17,
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: weekDays.has(d) ? colors.accent : colors.surface2,
                  borderWidth: d === now.getDay() ? 2 : 0,
                  borderColor: colors.accent,
                }}
              >
                {weekDays.has(d) && <Icon name="check" size={18} color="#fff" strokeWidth={3} />}
              </View>
              <Txt v="caption" dim>
                {t(`day.short.${d}` as 'day.short.0')}
              </Txt>
            </View>
          ))}
        </Row>
      </Card>

      {/* Coach plans */}
      {assigned.map((a) => (
        <Card key={a.id} accent style={{ marginTop: space.lg }}>
          <Pill label={t('home.fromCoach')} icon="users" />
          <Txt v="title" style={{ marginTop: space.sm }}>
            {L(a.plan.name)}
          </Txt>
          {a.note ? <Txt dim>“{a.note}”</Txt> : null}
          <Txt v="caption" dim style={{ marginTop: 4 }}>
            {t('common.minutes', { n: planMinutes(a.plan.items) })} · {t('home.drills', { n: a.plan.items.length })}
          </Txt>
          <Gap h={space.md} />
          <Button title={t('home.start')} icon="play" onPress={() => start(a.plan)} />
        </Card>
      ))}

      {/* Featured workout */}
      <Section title={activeProgram ? L(activeProgram.name) : t('home.todayWorkout')}>
        <FeaturedCard plan={featured.plan} adjustments={featured.adjustments} onStart={() => start(featured.plan)} nameOf={nameOf} />
        {activeProgram && data.programs[activeProgram.id] && (
          <View style={{ marginTop: space.md, gap: 6 }}>
            <ProgressBar value={programCompletion(activeProgram, data.programs[activeProgram.id])} />
            <Txt v="caption" dim>
              {t('home.programProgress', { n: Math.round(programCompletion(activeProgram, data.programs[activeProgram.id]) * 100) })}
            </Txt>
          </View>
        )}
      </Section>

      {/* Free plans */}
      <Section title={t('home.quickPlans')}>
        <View style={{ gap: space.md }}>
          {FREE_PLANS.filter((p) => p.id !== featured.plan.id.replace(':adaptive', '')).map((p) => (
            <Card key={p.id} onPress={() => start(adapt(p).plan)}>
              <Row style={{ justifyContent: 'space-between' }}>
                <View style={{ flex: 1 }}>
                  <Txt bold>{L(p.name)}</Txt>
                  <Txt v="caption" dim>
                    {t('common.minutes', { n: planMinutes(p.items) })} · {t('home.drills', { n: p.items.length })}
                  </Txt>
                </View>
                <Icon name="play" color={colors.accent} />
              </Row>
            </Card>
          ))}
        </View>
      </Section>

      {/* Explore */}
      <Section title={t('home.explore')}>
        <View style={{ gap: space.md }}>
          <Card onPress={() => router.push('/programs')}>
            <Row>
              <Icon name="calendar" color={colors.accent} />
              <View style={{ flex: 1 }}>
                <Txt bold>{t('home.programsTitle')}</Txt>
                <Txt v="caption" dim>
                  {t('home.programsSub')}
                </Txt>
              </View>
              {!isPremium && <Icon name="lock" size={18} color={colors.textDim} />}
            </Row>
          </Card>
          <Card onPress={() => router.push('/coach')}>
            <Row>
              <Icon name="sparkles" color={colors.accent} />
              <View style={{ flex: 1 }}>
                <Txt bold>{t('home.aiTitle')}</Txt>
                <Txt v="caption" dim>
                  {t('home.aiSub')}
                </Txt>
              </View>
              {!isPremium && <Icon name="lock" size={18} color={colors.textDim} />}
            </Row>
          </Card>
          <Card onPress={() => router.push('/weekly')}>
            <Row>
              <Icon name="chart" color={colors.accent} />
              <View style={{ flex: 1 }}>
                <Txt bold>{t('home.weeklyTitle')}</Txt>
                <Txt v="caption" dim>
                  {t('home.weeklySub')}
                </Txt>
              </View>
            </Row>
          </Card>
        </View>
      </Section>

      {!isPremium && (
        <Card accent style={{ marginTop: space.xl }} onPress={() => requireFeature('adaptive')}>
          <Txt v="title">{t('home.upsellTitle')}</Txt>
          <Txt dim style={{ marginTop: 4 }}>
            {t('home.upsellBody')}
          </Txt>
          <Txt bold color={colors.accent} style={{ marginTop: space.sm }}>
            {t('home.upsellCta')}
          </Txt>
        </Card>
      )}
      {DEMO ? (
        <Txt v="caption" dim center style={{ marginTop: space.lg }}>
          {t('demo.banner')}
        </Txt>
      ) : settings.devPremium && __DEV__ ? (
        <Txt v="caption" dim center style={{ marginTop: space.lg }}>
          {t('dev.premiumOn')}
        </Txt>
      ) : null}
    </Screen>
  );
}

function FeaturedCard({
  plan,
  adjustments,
  onStart,
  nameOf,
}: {
  plan: Plan;
  adjustments: Adjustment[];
  onStart: () => void;
  nameOf: (id: string) => { he: string; en: string };
}) {
  const { colors } = useTheme();
  const [open, setOpen] = useState(false);
  const changes = adjustments.filter((a) => a.kind !== 'keep');
  return (
    <Card>
      <Txt v="title">{L(plan.name)}</Txt>
      <Txt v="caption" dim style={{ marginTop: 2 }}>
        {t('common.minutes', { n: planMinutes(plan.items) })} · {t('home.drills', { n: plan.items.length })}
      </Txt>
      <View style={{ marginTop: space.md, gap: 6 }}>
        {plan.items.map((it, i) => (
          <Row key={`${it.drillId}-${i}`} gap={space.sm}>
            <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: colors.accent }} />
            <Txt style={{ flex: 1 }} numberOfLines={1}>
              {L(nameOf(it.drillId))}
            </Txt>
            <Txt v="caption" dim>
              {it.sec ? t('common.minShort', { n: Math.round(it.sec / 60) }) : t('common.reps', { n: it.reps })}
            </Txt>
          </Row>
        ))}
      </View>
      {changes.length > 0 && (
        <View style={{ marginTop: space.md }}>
          <Pill label={t('home.adapted', { n: changes.length })} icon="sparkles" />
          {open
            ? changes.map((a, i) => (
                <Txt key={i} v="caption" dim style={{ marginTop: 4 }}>
                  • {t(`adapt.${a.kind}` as 'adapt.progress', { drill: L(nameOf(a.drillId)), to: a.newDrillId ? L(nameOf(a.newDrillId)) : '', pct: Math.round((a.pct ?? 0) * 100) })}
                </Txt>
              ))
            : null}
          <Button title={open ? t('common.hide') : t('home.whyChanged')} variant="ghost" size="md" onPress={() => setOpen(!open)} />
        </View>
      )}
      <Gap h={space.md} />
      <Button title={t('home.start')} icon="play" onPress={onStart} />
    </Card>
  );
}
