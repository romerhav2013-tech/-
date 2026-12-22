import { useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Button, Card, Eyebrow, Figures, Input, Notice, Num, Row, Screen, Section, Txt } from '@/components/ui';
import { Face, Medal, Ring } from '@/components/brand';
import { Icon } from '@/components/Icon';
import { BADGES } from '@/domain/gamification';
import { sessionTotals } from '@/domain/stats';
import { shouldShowPostWorkoutPaywall } from '@/domain/paywall';
import { adaptPlan } from '@/domain/adaptive';
import { getProgram, expandSession, nextSession } from '@/domain/programs';
import { planDone } from '@/domain/workoutEngine';
import { L, t } from '@/lib/i18n';
import { mmss } from '@/lib/format';
import { markAssignedDone } from '@/lib/plans';
import { radius, space, useTheme } from '@/lib/theme';
import { useApp } from '@/providers/AppState';
import { useSubscription } from '@/providers/Subscription';

export default function Summary() {
  const { id, badges, programDone } = useLocalSearchParams<{ id: string; badges?: string; programDone?: string }>();
  const { colors } = useTheme();
  const { data, updateSession, completedWorkouts, markPaywallShown } = useApp();
  const { nameOf, isPremium, has, catalog } = useSubscription();
  const session = data.sessions.find((s) => s.id === id);
  const [feeling, setFeeling] = useState(session?.feeling ?? 0);
  const [good, setGood] = useState(session?.notes?.good ?? '');
  const [improve, setImprove] = useState(session?.notes?.improve ?? '');
  const [saving, setSaving] = useState(false);

  const earned = (badges ?? '').split(',').filter(Boolean).map((b) => BADGES.find((x) => x.id === b)).filter(Boolean);

  // Preview of how the next session will adapt (premium).
  const preview = useMemo(() => {
    if (!session || !has('adaptive')) return [];
    let base = null;
    if (session.programId) {
      const prog = getProgram(session.programId);
      const progress = data.programs[session.programId];
      const next = prog && progress ? nextSession(prog, progress) : null;
      if (prog && next) base = expandSession(prog, next.week, next.day);
    }
    if (!base) {
      base = { id: session.planId, name: session.planName, source: session.source, items: session.results.map((r) => ({ drillId: r.drillId, sec: r.plannedSec, reps: 0, restSec: 30 })) };
    }
    return adaptPlan(base, data.sessions, catalog).adjustments.filter((a) => a.kind !== 'keep');
  }, [session, has, data.programs, data.sessions, catalog]);

  if (!session) {
    return (
      <Screen>
        <Button title={t('common.close')} onPress={() => router.replace('/')} />
      </Screen>
    );
  }
  const totals = sessionTotals(session);

  // A program day or a coach plan is ticked only when most of it was done.
  const counted = planDone(session);
  const inPlan = Boolean(session.programId) || session.source === 'coach';

  async function done() {
    if (saving) return;
    setSaving(true);
    updateSession(session!.id, { feeling, notes: good || improve ? { good, improve } : undefined });
    // Wait (briefly) so Home does not show the coach plan again.
    if (counted) await markAssignedDone(session!.planId);
    if (shouldShowPostWorkoutPaywall({ completedWorkouts, alreadyShown: data.paywallShown, isPremium })) {
      markPaywallShown();
      router.replace({ pathname: '/paywall', params: { trigger: 'workout' } });
    } else {
      router.replace('/');
    }
  }

  return (
    <Screen edges={['top', 'bottom']} footer={<Button title={t('sum.save')} onPress={done} loading={saving} />}>
      <View style={{ alignItems: 'center', gap: space.md, marginTop: space.lg }}>
        <Ring value={totals.pct !== null ? totals.pct / 100 : 1} size={176} stroke={10} color={colors.live}>
          {totals.pct !== null ? (
            <>
              <Num size={60}>{`${totals.pct}%`}</Num>
              <Txt v="caption" dim>
                {t('sum.success')}
              </Txt>
            </>
          ) : (
            <Icon name="check" size={64} color={colors.live} strokeWidth={2.4} />
          )}
        </Ring>
        <View style={{ alignItems: 'center', gap: 2 }}>
          <Eyebrow>{L(session.planName)}</Eyebrow>
          <Txt v="h1" center>
            {/* "Complete" only when most of the plan was done; the session is saved either way. */}
            {counted ? t('sum.title') : t('sum.titleSaved')}
          </Txt>
        </View>
      </View>

      <View style={{ marginTop: space.xl }}>
        <Figures
          items={[
            { value: mmss(session.durationSec), label: t('sum.time') },
            { value: session.results.filter((r) => r.completed).length, label: t('sum.drills') },
            { value: totals.success + totals.miss || '-', label: t('sum.attempts') },
          ]}
        />
      </View>

      {inPlan && !counted ? (
        <View style={{ marginTop: space.lg }}>
          <Notice body={t('sum.notCounted')} />
        </View>
      ) : null}

      {programDone ? (
        <Card style={{ marginTop: space.lg }}>
          <Row>
            <Medal icon="cap" earned size={48} />
            <Txt v="title" style={{ flex: 1 }}>
              {t('sum.programDone')}
            </Txt>
          </Row>
        </Card>
      ) : null}

      {earned.length > 0 && (
        <Section title={t('sum.newBadges')}>
          <Row style={{ flexWrap: 'wrap' }}>
            {earned.map((b) => (
              <Card key={b!.id} style={{ alignItems: 'center', width: 140, gap: space.sm }}>
                <Medal icon={b!.icon} earned size={64} />
                <Txt bold center>
                  {t(`badge.${b!.id}` as 'badge.first_workout')}
                </Txt>
              </Card>
            ))}
          </Row>
        </Section>
      )}

      <Section title={t('sum.results')}>
        <Card>
          {session.results.map((r, i) => {
            const n = r.success + r.miss;
            return (
              <Row key={`${r.drillId}-${i}`} style={{ paddingVertical: 8 }}>
                <Icon name={r.completed ? 'check' : 'minus'} size={18} color={r.completed ? colors.success : colors.textDim} />
                <Txt style={{ flex: 1 }} numberOfLines={1}>
                  {L(nameOf(r.drillId))}
                </Txt>
                <Txt dim>{n ? `${r.success}/${n} · ${Math.round((r.success / n) * 100)}%` : mmss(r.actualSec)}</Txt>
              </Row>
            );
          })}
        </Card>
      </Section>

      {preview.length > 0 && (
        <Section title={t('sum.nextTime')}>
          <Card>
            <Txt v="caption" dim>
              {t('sum.adaptive')}
            </Txt>
            {preview.map((a, i) => (
              <Txt key={i} style={{ marginTop: 6 }}>
                {t(`adapt.${a.kind}` as 'adapt.progress', { drill: L(nameOf(a.drillId)), to: a.newDrillId ? L(nameOf(a.newDrillId)) : '', pct: Math.round((a.pct ?? 0) * 100) })}
              </Txt>
            ))}
          </Card>
        </Section>
      )}

      <Section title={t('sum.feeling')}>
        <Row style={{ justifyContent: 'space-between' }}>
          {[1, 2, 3, 4, 5].map((lv, i) => (
            <Pressable
              key={lv}
              accessibilityRole="button"
              accessibilityLabel={t(`sum.feel${i + 1}` as 'sum.feel1')}
              accessibilityState={{ selected: feeling === i + 1 }}
              onPress={() => setFeeling(i + 1)}
              style={{ flex: 1, marginHorizontal: 3, height: 72, borderRadius: radius.sm, alignItems: 'center', justifyContent: 'center', gap: 4, backgroundColor: feeling === lv ? colors.inverse : colors.surface }}
            >
              <Face level={lv} size={26} color={feeling === lv ? colors.onInverse : colors.textDim} />
              <Txt v="caption" color={feeling === lv ? colors.onInverse : colors.textDim} style={{ fontSize: 11, lineHeight: 14 }} numberOfLines={1}>
                {t(`sum.feel${lv}` as 'sum.feel1')}
              </Txt>
            </Pressable>
          ))}
        </Row>
      </Section>

      <Section title={t('sum.notes')}>
        <View style={{ gap: space.md }}>
          <Input label={t('sum.good')} value={good} onChangeText={setGood} multiline maxLength={500} style={{ minHeight: 70, paddingTop: 12 }} />
          <Input label={t('sum.improve')} value={improve} onChangeText={setImprove} multiline maxLength={500} style={{ minHeight: 70, paddingTop: 12 }} />
        </View>
      </Section>

    </Screen>
  );
}
