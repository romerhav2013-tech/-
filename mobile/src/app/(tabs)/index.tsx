import { DEMO } from '@/lib/config';
import { useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import { Button, Card, Gap, ListGroup, Num, ProgressBar, Row, Screen, Section, TableLine, Txt } from '@/components/ui';
import { Icon } from '@/components/Icon';
import type { CategoryId, Plan } from '@/domain/types';
import type { Adjustment } from '@/domain/adaptive';
import { FREE_PLANS } from '@/domain/drills/free';
import { currentStreak, trainedToday } from '@/domain/gamification';
import { getProgram, programCompletion } from '@/domain/programs';
import { startOfWeek } from '@/domain/stats';
import { L, t } from '@/lib/i18n';
import { longDate, planMinutes } from '@/lib/format';
import { useAdaptive, useAssignedPlans, useNextProgramPlan, useStartWorkout } from '@/lib/plans';
import { catColors, radius, space, useTheme } from '@/lib/theme';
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
    const base = programPlan ?? FREE_PLANS[0];
    return adapt(base);
  }, [programPlan, adapt]);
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
          <Row gap={2}>
            <Icon name="flame" size={22} color={streak ? colors.live : colors.textFaint} strokeWidth={2.2} />
            <Num size={36} color={streak ? colors.live : colors.textFaint}>
              {streak}
            </Num>
          </Row>
          <Txt v="caption" dim style={{ fontSize: 11, lineHeight: 14 }}>
            {t('home.streakDays')}
          </Txt>
        </View>
      </Row>
      <TableLine />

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
                  width: 16,
                  height: 16,
                  borderRadius: 8,
                  backgroundColor: done ? colors.live : today ? 'transparent' : colors.surface2,
                  borderWidth: today && !done ? 2 : 0,
                  borderColor: colors.accent,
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
            {quick.map((p) => {
              const c = catColors[mainCategory(p, categoryOf)];
              return (
                <Pressable
                  key={p.id}
                  accessibilityRole="button"
                  onPress={() => start(adapt(p).plan)}
                  style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: space.md, minHeight: 64, opacity: pressed ? 0.6 : 1 })}
                >
                  <View style={{ width: 46, height: 46, borderRadius: 12, backgroundColor: c.bg, alignItems: 'center', justifyContent: 'center' }}>
                    <Num size={20} color={c.fg} style={{ lineHeight: 22 }}>
                      {planMinutes(p.items)}
                    </Num>
                    <Txt color={c.fg} style={{ fontSize: 10, lineHeight: 12 }}>
                      {t('home.minUnit')}
                    </Txt>
                  </View>
                  <View style={{ flex: 1, gap: 2 }}>
                    <Txt v="bodyLg" style={{ fontSize: 16, lineHeight: 22 }} numberOfLines={1}>
                      {L(p.name)}
                    </Txt>
                    <Txt v="caption" dim numberOfLines={1}>
                      {t('home.drillsCount', { n: p.items.length })}
                    </Txt>
                  </View>
                  <Icon name="chevron" size={16} color={colors.textFaint} strokeWidth={2} />
                </Pressable>
              );
            })}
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
  const W = colors.white;
  const [open, setOpen] = useState(false);
  const changes = adjustments.filter((a) => a.kind !== 'keep');
  return (
    // The card is the table top: blue, with its white edge line and centre line.
    <View style={{ marginTop: space.xl, backgroundColor: colors.table, borderRadius: radius.lg, padding: 6, overflow: 'hidden' }}>
      <View style={{ borderWidth: 2, borderColor: 'rgba(255,255,255,0.85)', borderRadius: radius.lg - 4, padding: space.xl - 6, paddingTop: space.xl }}>
        <View pointerEvents="none" style={{ position: 'absolute', top: 0, bottom: 0, start: '50%', width: 1, backgroundColor: 'rgba(255,255,255,0.22)' }} />
        <Row style={{ alignItems: 'flex-start' }}>
          <View style={{ flex: 1 }}>
            <Txt v="caption" color="rgba(255,255,255,0.8)">
              {label}
            </Txt>
            <Txt v="title" color={W} style={{ fontSize: 26, lineHeight: 32, marginTop: 4 }}>
              {L(plan.name)}
            </Txt>
          </View>
          {/* the ball, waiting on the table */}
          <View style={{ width: 30, height: 30, borderRadius: 15, backgroundColor: colors.live, marginTop: 4 }} />
        </Row>
        <PlanMeta minutes={planMinutes(plan.items)} drills={plan.items.length} color={W} />
        <Row gap={6} style={{ flexWrap: 'wrap', marginTop: space.md }}>
          {cats.map((c) => (
            <Row key={c} gap={6} style={{ backgroundColor: 'rgba(255,255,255,0.14)', borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3 }}>
              <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: catColors[c].bg, borderWidth: 1, borderColor: 'rgba(255,255,255,0.7)' }} />
              <Txt color={W} style={{ fontSize: 12, lineHeight: 17 }}>
                {t(`cat.${c}` as 'cat.fh')}
              </Txt>
            </Row>
          ))}
        </Row>

        {programPct !== null && (
          <View style={{ marginTop: space.lg }}>
            <ProgressBar value={programPct} color={colors.ball} />
          </View>
        )}

        {open && (
          <View style={{ marginTop: space.lg, gap: 8 }}>
            {plan.items.map((it, i) => (
              <Row key={`${it.drillId}-${i}`} style={{ justifyContent: 'space-between' }}>
                <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: catColors[categoryOf(it.drillId)].bg }} />
                <Txt color={W} style={{ flex: 1 }} numberOfLines={1}>
                  {L(nameOf(it.drillId))}
                </Txt>
                <Txt v="caption" color="rgba(255,255,255,0.8)" style={{ writingDirection: 'ltr' }}>
                  {it.sec ? t('common.minShort', { n: Math.round(it.sec / 60) }) : t('common.reps', { n: it.reps })}
                </Txt>
              </Row>
            ))}
            {changes.map((a, i) => (
              <Txt key={`c${i}`} v="caption" color="rgba(255,255,255,0.8)">
                {t(`adapt.${a.kind}` as 'adapt.progress', { drill: L(nameOf(a.drillId)), to: a.newDrillId ? L(nameOf(a.newDrillId)) : '', pct: Math.round((a.pct ?? 0) * 100) })}
              </Txt>
            ))}
          </View>
        )}

        <Gap h={space.xl} />
        <Button title={t('home.start')} variant="white" icon="play" onPress={onStart} />
        <Pressable accessibilityRole="button" onPress={() => setOpen(!open)} hitSlop={8} style={({ pressed }) => ({ alignSelf: 'center', marginTop: space.md, minHeight: 32, justifyContent: 'center', opacity: pressed ? 0.6 : 1 })}>
          <Txt v="eyebrow" color={W}>
            {open ? t('common.hide') : changes.length ? t('home.whatsInsideAdapted', { n: changes.length }) : t('home.whatsInside')}
          </Txt>
        </Pressable>
      </View>
    </View>
  );
}

/** "32 דק׳ · 6 תרגילים" with the numbers set as scoreboard figures. */
function PlanMeta({ minutes, drills, color }: { minutes: number; drills: number; color?: string }) {
  const dim = color ? 'rgba(255,255,255,0.8)' : undefined;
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

/** The category most of a plan's drills belong to, for its colour. */
function mainCategory(p: Plan, categoryOf: (id: string) => CategoryId): CategoryId {
  const n = new Map<CategoryId, number>();
  for (const it of p.items) {
    const c = categoryOf(it.drillId);
    if (c !== 'fw' || p.items.length === 1) n.set(c, (n.get(c) ?? 0) + 1);
  }
  return [...n.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? 'fh';
}
