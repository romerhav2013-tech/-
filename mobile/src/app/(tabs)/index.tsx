import { DEMO } from '@/lib/config';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { router } from 'expo-router';
import { Button, Card, Eyebrow, Gap, IconTile, ListGroup, ListItem, Num, Pill, ProgressBar, Row, Screen, Section, Txt } from '@/components/ui';
import { TableArt } from '@/components/brand';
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
  const progress = activeProgram ? data.programs[activeProgram.id] : undefined;
  const featured = useMemo(() => {
    const base = programPlan ?? FREE_PLANS[0];
    return adapt(base);
  }, [programPlan, adapt]);
  const quick = FREE_PLANS.filter((p) => p.id !== featured.plan.id.replace(':adaptive', ''));

  return (
    <Screen>
      {/* Greeting + streak counter */}
      <Row style={{ justifyContent: 'space-between', alignItems: 'flex-end' }}>
        <View style={{ flex: 1, gap: 2 }}>
          <Eyebrow>{greeting}</Eyebrow>
          <Txt v="h1">{doneToday ? t('home.doneToday') : t('home.readyTitle')}</Txt>
        </View>
        <View
          accessible
          accessibilityLabel={t('home.streak', { n: streak })}
          style={{ flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 12, height: 40, borderRadius: radius.pill, backgroundColor: colors.surface }}
        >
          <Icon name="flame" size={20} color={streak ? colors.accent : colors.textFaint} strokeWidth={2.2} />
          <Num size={24} color={streak ? colors.text : colors.textFaint}>
            {streak}
          </Num>
        </View>
      </Row>

      {/* Coach plans come first: someone is waiting on them */}
      {assigned.map((a) => (
        <Card key={a.id} accent style={{ marginTop: space.lg }}>
          <Pill label={t('home.fromCoach')} icon="users" color={colors.accent} />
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

      {/* Today */}
      <FeaturedCard
        eyebrow={activeProgram ? L(activeProgram.name) : t('home.todayWorkout')}
        plan={featured.plan}
        adjustments={featured.adjustments}
        onStart={() => start(featured.plan)}
        nameOf={nameOf}
        programPct={activeProgram && progress ? programCompletion(activeProgram, progress) : null}
      />

      {/* This week */}
      <Section
        title={t('home.thisWeek')}
        action={
          <Txt v="caption" dim>
            {streak ? (doneToday ? t('home.streakSafe') : t('home.streakKeep')) : t('home.streakStart')}
          </Txt>
        }
      >
        <Row style={{ justifyContent: 'space-between' }}>
          {Array.from({ length: 7 }, (_, d) => {
            const done = weekDays.has(d);
            const today = d === now.getDay();
            return (
              <View key={d} style={{ alignItems: 'center', gap: 6, flex: 1 }}>
                <View
                  style={{
                    width: 38,
                    height: 46,
                    borderRadius: radius.sm,
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: done ? colors.accent : colors.surface,
                    borderWidth: today && !done ? 1.5 : 0,
                    borderColor: colors.text,
                  }}
                >
                  {done ? <Icon name="check" size={18} color={colors.onAccent} strokeWidth={3} /> : null}
                </View>
                <Txt v="caption" bold={today} color={today ? colors.text : colors.textDim}>
                  {t(`day.short.${d}` as 'day.short.0')}
                </Txt>
              </View>
            );
          })}
        </Row>
      </Section>

      {/* Quick sessions: a horizontal shelf */}
      <Section title={t('home.quickPlans')}>
        <ScrollView horizontal={quick.length > 2} scrollEnabled={quick.length > 2} showsHorizontalScrollIndicator={false} contentContainerStyle={quick.length > 2 ? { gap: space.md, paddingEnd: space.lg } : { flexDirection: 'row', gap: space.md, flexGrow: 1 }} style={quick.length > 2 ? { marginHorizontal: -space.lg, paddingStart: space.lg } : undefined}>
          {quick.map((p) => (
            <Pressable
              key={p.id}
              accessibilityRole="button"
              accessibilityLabel={`${L(p.name)}, ${t('common.minutes', { n: planMinutes(p.items) })}`}
              onPress={() => start(adapt(p).plan)}
              style={({ pressed }) => ({
                width: quick.length > 2 ? 156 : undefined,
                flex: quick.length > 2 ? undefined : 1,
                padding: space.lg,
                borderRadius: radius.lg,
                backgroundColor: colors.surface,
                gap: space.sm,
                transform: [{ scale: pressed ? 0.97 : 1 }],
              })}
            >
              <Row gap={4} style={{ alignItems: 'baseline' }}>
                <Num size={40}>{planMinutes(p.items)}</Num>
                <Txt v="caption" dim bold>
                  {t('home.minUnit')}
                </Txt>
              </Row>
              <Txt bold numberOfLines={2} style={{ minHeight: 48 }}>
                {L(p.name)}
              </Txt>
              <Row style={{ justifyContent: 'space-between' }}>
                <Txt v="caption" dim>
                  {t('home.drills', { n: p.items.length })}
                </Txt>
                <View style={{ width: 30, height: 30, borderRadius: 15, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center' }}>
                  <Icon name="play" size={14} color={colors.onAccent} />
                </View>
              </Row>
            </Pressable>
          ))}
        </ScrollView>
      </Section>

      {/* Tools */}
      <Section title={t('home.explore')}>
        <ListGroup>
          <ListItem
            icon="calendar"
            iconColor={colors.court}
            title={t('home.programsTitle')}
            subtitle={t('home.programsSub')}
            onPress={() => router.push('/programs')}
            right={!isPremium ? <ProTag /> : undefined}
          />
          <ListItem
            icon="sparkles"
            iconColor={colors.accent}
            title={t('home.aiTitle')}
            subtitle={t('home.aiSub')}
            onPress={() => router.push('/coach')}
            right={!isPremium ? <ProTag /> : undefined}
          />
          <ListItem icon="chart" iconColor={colors.success} title={t('home.weeklyTitle')} subtitle={t('home.weeklySub')} onPress={() => router.push('/weekly')} />
        </ListGroup>
      </Section>

      {!isPremium && (
        <Card tone="inverse" style={{ marginTop: space.xxl }} onPress={() => requireFeature('adaptive')}>
          <Row style={{ alignItems: 'flex-start' }}>
            <View style={{ flex: 1, gap: 4 }}>
              <Txt v="eyebrow" color={colors.accent}>
                PREMIUM
              </Txt>
              <Txt v="title" color={colors.onInverse}>
                {t('home.upsellTitle')}
              </Txt>
              <Txt color={colors.onInverse} style={{ opacity: 0.7 }}>
                {t('home.upsellBody')}
              </Txt>
            </View>
            <IconTile name="sparkles" color={colors.accent} solid />
          </Row>
          <Txt bold color={colors.accent} style={{ marginTop: space.md }}>
            {t('home.upsellCta')}
          </Txt>
        </Card>
      )}
      {DEMO ? (
        <Txt v="caption" faint center style={{ marginTop: space.lg }}>
          {t('demo.banner')}
        </Txt>
      ) : settings.devPremium && __DEV__ ? (
        <Txt v="caption" faint center style={{ marginTop: space.lg }}>
          {t('dev.premiumOn')}
        </Txt>
      ) : null}
    </Screen>
  );
}

function ProTag() {
  const { colors } = useTheme();
  return (
    <View style={{ paddingHorizontal: 7, paddingVertical: 2, borderRadius: radius.xs, backgroundColor: colors.surface2 }}>
      <Txt v="eyebrow" color={colors.textDim} style={{ fontSize: 10, lineHeight: 14 }}>
        PRO
      </Txt>
    </View>
  );
}

function FeaturedCard({
  eyebrow,
  plan,
  adjustments,
  onStart,
  nameOf,
  programPct,
}: {
  eyebrow: string;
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
    <View style={{ marginTop: space.xl, backgroundColor: colors.surface, borderRadius: radius.lg, overflow: 'hidden' }}>
      <View style={{ paddingTop: space.sm }}>
        <TableArt height={128} />
      </View>
      <View style={{ padding: space.lg, paddingTop: space.sm }}>
        <Eyebrow color={colors.accent}>{eyebrow}</Eyebrow>
        <Txt v="h1" style={{ fontSize: 28, lineHeight: 34, marginTop: 2 }}>
          {L(plan.name)}
        </Txt>
        <Row gap={space.lg} style={{ marginTop: space.sm }}>
          <Row gap={4} style={{ alignItems: 'baseline' }}>
            <Num size={26}>{planMinutes(plan.items)}</Num>
            <Txt v="caption" dim bold>
              {t('home.minUnit')}
            </Txt>
          </Row>
          <Row gap={4} style={{ alignItems: 'baseline' }}>
            <Num size={26}>{plan.items.length}</Num>
            <Txt v="caption" dim bold>
              {t('home.drillsUnit')}
            </Txt>
          </Row>
        </Row>

        <View style={{ marginTop: space.md }}>
          {plan.items.map((it, i) => (
            <Row key={`${it.drillId}-${i}`} gap={space.md} style={{ paddingVertical: 7 }}>
              <Txt style={{ fontFamily: fonts.num, fontSize: 15, width: 22, color: colors.textFaint }}>{String(i + 1).padStart(2, '0')}</Txt>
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
          <View style={{ marginTop: space.sm }}>
            <Pressable accessibilityRole="button" onPress={() => setOpen(!open)} hitSlop={8}>
              <Row gap={6}>
                <Icon name="sparkles" size={16} color={colors.accent} />
                <Txt v="caption" bold color={colors.accent}>
                  {t('home.adapted', { n: changes.length })} · {open ? t('common.hide') : t('home.whyChanged')}
                </Txt>
              </Row>
            </Pressable>
            {open
              ? changes.map((a, i) => (
                  <Txt key={i} v="caption" dim style={{ marginTop: 6 }}>
                    • {t(`adapt.${a.kind}` as 'adapt.progress', { drill: L(nameOf(a.drillId)), to: a.newDrillId ? L(nameOf(a.newDrillId)) : '', pct: Math.round((a.pct ?? 0) * 100) })}
                  </Txt>
                ))
              : null}
          </View>
        )}

        {programPct !== null && (
          <View style={{ marginTop: space.md, gap: 6 }}>
            <ProgressBar value={programPct} />
            <Txt v="caption" dim>
              {t('home.programProgress', { n: Math.round(programPct * 100) })}
            </Txt>
          </View>
        )}
        <Gap h={space.lg} />
        <Button title={t('home.start')} icon="play" onPress={onStart} />
      </View>
    </View>
  );
}
