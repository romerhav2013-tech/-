import { DEMO } from '@/lib/config';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { AppBar, Button, Card, Gap, LinkAction, Num, ProBadge, ProgressBar, Row, Screen, Section, Txt } from '@/components/ui';
import { DrillThumb } from '@/components/DrillThumb';
import { ProgramTile } from '@/components/ProgramTile';
import { Icon } from '@/components/Icon';
import type { CategoryId, Plan } from '@/domain/types';
import type { Adjustment } from '@/domain/adaptive';
import { FREE_PLANS } from '@/domain/drills/free';
import { SOLO_PLANS } from '@/domain/solo';
import { currentStreak, trainedToday } from '@/domain/gamification';
import { PROGRAMS, getProgram, programCompletion } from '@/domain/programs';
import { startOfWeek } from '@/domain/stats';
import { L, t } from '@/lib/i18n';
import { longDate, planMinutes } from '@/lib/format';
import { useAdaptive, useAssignedPlans, useNextProgramPlan, useStartWorkout } from '@/lib/plans';
import { fonts, radius, space, useTheme } from '@/lib/theme';
import { useApp } from '@/providers/AppState';
import { useSubscription } from '@/providers/Subscription';
import { ProCard } from '@/components/ProCard';
import { ScoreTable } from '@/components/ScoreTable';

/**
 * Home: one thing to do (today's workout), the week at a glance, and a short list of
 * alternatives. Everything else lives in its own tab.
 */
export default function Home() {
  const { colors } = useTheme();
  const { data, settings } = useApp();
  const { nameOf, isPremium, categoryOf, has } = useSubscription();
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
      <AppBar action={{ icon: 'settings', label: t('home.settings'), onPress: () => router.push('/settings') }} />

      {/* The date, the title, and the streak as a small pill */}
      <Row style={{ justifyContent: 'space-between', alignItems: 'flex-end', marginTop: space.xs }}>
        <View style={{ flex: 1 }}>
          <Txt v="eyebrow">{longDate(now, settings.locale)}</Txt>
          <Txt v="h1" numberOfLines={2}>
            {doneToday ? t('home.doneToday') : t('home.readyTitle')}
          </Txt>
        </View>
        <View
          accessible
          accessibilityLabel={t('home.streak', { n: streak })}
          style={{ flexDirection: 'row', alignItems: 'center', gap: 5, minHeight: 36, paddingHorizontal: 12, borderRadius: radius.pill, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, marginBottom: 2 }}
        >
          <Icon name="flame" size={17} color={streak ? colors.live : colors.textFaint} strokeWidth={2} />
          <Num size={17} color={streak ? colors.text : colors.textFaint} style={{ fontFamily: fonts.numHeavy, lineHeight: 22 }}>
            {streak}
          </Num>
          <Txt v="caption" dim style={{ fontFamily: fonts.semibold }}>
            {streak === 1 ? t('home.streakDay') : t('home.streakDays')}
          </Txt>
        </View>
      </Row>

      {/* The week, in a card: a blue disc with a check for each day trained, a blue ring for today */}
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: space.lg, paddingVertical: space.md, paddingHorizontal: space.sm, borderRadius: radius.lg, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border }}>
        {Array.from({ length: 7 }, (_, d) => {
          const done = weekDays.has(d);
          const today = d === now.getDay();
          return (
            <View key={d} style={{ alignItems: 'center', gap: 6, flex: 1 }}>
              <Txt v="caption" color={today ? colors.accent : colors.textDim} style={{ fontFamily: today ? fonts.bold : fonts.medium }}>
                {t(`day.short.${d}` as 'day.short.0')}
              </Txt>
              <View
                style={{
                  width: 30,
                  height: 30,
                  borderRadius: 15,
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: done ? colors.cta : colors.surface2,
                  borderWidth: today && !done ? 2 : 0,
                  borderColor: colors.accent,
                }}
              >
                {done ? <Icon name="check" size={16} color={colors.onCta} strokeWidth={2.6} /> : null}
              </View>
            </View>
          );
        })}
      </View>

      {assigned.map((a) => (
        <Card key={a.id} style={{ marginTop: space.lg }}>
          <Txt v="caption" color={colors.accent} style={{ fontFamily: fonts.bold }}>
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
        label={activeProgram && featured.plan.source === 'program' ? L(activeProgram.name) : t('home.todayWorkout')}
        plan={featured.plan}
        adjustments={featured.adjustments}
        onStart={() => start(featured.plan)}
        nameOf={nameOf}
        categoryOf={categoryOf}
        programPct={activeProgram && progress ? programCompletion(activeProgram, progress) : null}
      />

      {quick.length > 0 && (
        <Section title={t('home.quickPlans')}>
          <View style={{ gap: space.md }}>
            {quick.map((p) => (
              <Pressable
                key={p.id}
                accessibilityRole="button"
                accessibilityLabel={`${L(p.name)}, ${t('common.minShort', { n: planMinutes(p.items) })}, ${t('home.drillsCount', { n: p.items.length })}`}
                onPress={() => start(adapt(p).plan)}
                style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.sm + 2, borderRadius: radius.lg, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, opacity: pressed ? 0.75 : 1 })}
              >
                <DrillThumb id={mainDrill(p, categoryOf)} width={96} height={62} />
                <View style={{ flex: 1, gap: 2 }}>
                  <Txt numberOfLines={2} style={{ fontFamily: fonts.bold, fontSize: 16, lineHeight: 21 }}>
                    {L(p.name)}
                  </Txt>
                  <Txt v="caption" dim>
                    {t('home.drillsCount', { n: p.items.length })}
                  </Txt>
                </View>
                <Minutes n={planMinutes(p.items)} />
                <Icon name="chevron" size={16} color={colors.textFaint} strokeWidth={2} />
              </Pressable>
            ))}
          </View>
        </Section>
      )}

      {/* Programs: a rail of picture cards, the one in progress first */}
      <Section title={t('home.programsTitle')} action={<LinkAction label={t('home.programsAll')} onPress={() => router.push('/programs')} />}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={{ marginHorizontal: -space.lg }}
          contentContainerStyle={{ gap: space.md, paddingHorizontal: space.lg }}
        >
          {[...PROGRAMS].sort((a, b) => Number(b.id === data.activeProgramId) - Number(a.id === data.activeProgramId)).map((p) => (
            <ProgramTile
              key={p.id}
              program={p}
              width={188}
              progress={data.programs[p.id]}
              active={data.activeProgramId === p.id}
              locked={!has('programs')}
              onPress={() => router.push({ pathname: '/programs/[id]', params: { id: p.id } })}
            />
          ))}
        </ScrollView>
      </Section>

      {/* Solo workouts: training without a partner */}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${t('solo.homeTitle')}. ${t('solo.homeSub', { n: SOLO_PLANS.length + 1 })}`}
        onPress={() => router.push('/solo')}
        style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.sm + 2, marginTop: space.xl, borderRadius: radius.lg, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, opacity: pressed ? 0.75 : 1 })}
      >
        <DrillThumb id="sv_pendulum" width={96} height={62} />
        <View style={{ flex: 1, gap: 2 }}>
          <Row gap={space.sm}>
            <Txt numberOfLines={1} style={{ fontFamily: fonts.bold, fontSize: 16, lineHeight: 21, flexShrink: 1 }}>
              {t('solo.homeTitle')}
            </Txt>
            {!has('soloPlans') && <ProBadge />}
          </Row>
          <Txt v="caption" dim numberOfLines={2}>
            {t('solo.homeSub', { n: SOLO_PLANS.length + 1 })}
          </Txt>
        </View>
        <Icon name="chevron" size={16} color={colors.textFaint} strokeWidth={2} />
      </Pressable>

      {/* The umpire: a match with score, serves and calls */}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${t('match.homeTitle')}. ${t('match.homeSub')}`}
        onPress={() => router.push('/match')}
        style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.sm + 2, marginTop: space.md, borderRadius: radius.lg, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, opacity: pressed ? 0.75 : 1 })}
      >
        <ScoreTable compact style={{ width: 96, height: 62 }}>
          {[11, 9].map((n) => (
            <View key={n} style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
              <Num size={22} color={colors.white} style={{ fontFamily: fonts.numHeavy, lineHeight: 26 }}>
                {n}
              </Num>
            </View>
          ))}
        </ScoreTable>
        <View style={{ flex: 1, gap: 2 }}>
          <Txt numberOfLines={1} style={{ fontFamily: fonts.bold, fontSize: 16, lineHeight: 21 }}>
            {t('match.homeTitle')}
          </Txt>
          <Txt v="caption" dim numberOfLines={2}>
            {t('match.homeSub')}
          </Txt>
        </View>
        <Icon name="chevron" size={16} color={colors.textFaint} strokeWidth={2} />
      </Pressable>

      {/* Premium stays findable from the first screen; subscribers only see it in the demo build */}
      {(!isPremium || DEMO) && (
        <View style={{ marginTop: space.xl }}>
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
    // The session card: the main drill's picture on top, then the facts and one blue button.
    <View style={{ marginTop: space.lg, borderRadius: radius.lg, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, overflow: 'hidden' }}>
      <DrillThumb id={mainDrill(plan, categoryOf)} aspect={16 / 9} radius={0} />
      <View style={{ padding: space.lg }}>
        <Txt v="caption" color={colors.accent} style={{ fontFamily: fonts.bold }}>
          {label}
        </Txt>
        <Txt style={{ fontFamily: fonts.heavy, fontSize: 24, lineHeight: 30, color: colors.text, marginTop: 2 }}>
          {plan.source === 'program' && plan.week && plan.day ? t('progs.nextSub', { w: plan.week, d: plan.day }) : L(plan.name)}
        </Txt>
        <PlanMeta minutes={planMinutes(plan.items)} drills={plan.items.length} />
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: space.md }}>
          {cats.map((c) => (
            <View key={c} style={{ paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.pill, backgroundColor: colors.surface2 }}>
              <Txt v="caption" style={{ fontFamily: fonts.semibold }}>
                {t(`cat.${c}` as 'cat.fh')}
              </Txt>
            </View>
          ))}
        </View>

        {programPct !== null && (
          <View style={{ marginTop: space.lg, gap: 6 }}>
            <ProgressBar value={programPct} />
            <Txt v="caption" dim>
              {t('home.programProgress', { n: Math.round(programPct * 100) })}
            </Txt>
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

        <Gap h={space.lg} />
        <Button title={t('home.start')} icon="play" onPress={onStart} />
        <Pressable accessibilityRole="button" onPress={() => setOpen(!open)} hitSlop={8} style={({ pressed }) => ({ alignSelf: 'center', marginTop: space.xs, minHeight: 40, justifyContent: 'center', opacity: pressed ? 0.6 : 1 })}>
          <Txt v="caption" color={colors.accent} style={{ fontFamily: fonts.bold, fontSize: 14 }}>
            {open ? t('common.hide') : changes.length ? t('home.whatsInsideAdapted', { n: changes.length }) : t('home.whatsInside')}
          </Txt>
        </Pressable>
      </View>
    </View>
  );
}

/** The drill a plan is built around (its first non-footwork drill), for the plan's picture. */
function mainDrill(plan: Plan, categoryOf: (id: string) => CategoryId): string {
  return (plan.items.find((it) => categoryOf(it.drillId) !== 'fw') ?? plan.items[0])?.drillId ?? '';
}

/** "32 דק׳ · 6 תרגילים": the plan's length and size, with a clock. */
function PlanMeta({ minutes, drills }: { minutes: number; drills: number }) {
  const { colors } = useTheme();
  return (
    <Row gap={6} style={{ marginTop: 6 }}>
      <Icon name="clock" size={16} color={colors.textDim} strokeWidth={2} />
      <Num size={17} style={{ lineHeight: 22 }}>
        {minutes}
      </Num>
      <Txt dim>{t('home.minUnit')}</Txt>
      <Txt faint>·</Txt>
      <Num size={17} style={{ lineHeight: 22 }}>
        {drills}
      </Num>
      <Txt dim>{t('home.drillsUnit')}</Txt>
    </Row>
  );
}

function Minutes({ n }: { n: number }) {
  return (
    <Row gap={4}>
      <Num size={18} style={{ lineHeight: 22, fontFamily: fonts.numHeavy }}>
        {n}
      </Num>
      <Txt v="caption" dim>
        {t('home.minUnit')}
      </Txt>
    </Row>
  );
}
