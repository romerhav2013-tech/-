import { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, Pressable, ScrollView, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Button, Card, Chip, Eyebrow, Figures, Gap, Input, ModalHeader, Pill, Row, Screen, Section, Txt } from '@/components/ui';
import { Icon } from '@/components/Icon';
import { CategoryBars } from '@/components/charts';
import type { CategoryId, Plan, PlanItem, Session } from '@/domain/types';
import { CATEGORY_IDS } from '@/domain/types';
import { monthComparison, sessionTotals, strengthsAndWeaknesses } from '@/domain/stats';
import { L, t, type TKey } from '@/lib/i18n';
import { mmss, planMinutes, shortDate } from '@/lib/format';
import { supabase } from '@/lib/supabase';
import { space, useTheme } from '@/lib/theme';
import { useApp } from '@/providers/AppState';
import { useAuth } from '@/providers/Auth';
import { useSubscription } from '@/providers/Subscription';
import { MAX_ASSIGNED_ITEMS } from '@/domain/assigned';

/** One athlete: stats, recent workouts, assigned plans and a simple plan composer. */
export default function AthleteDetail() {
  const { athleteId, name } = useLocalSearchParams<{ athleteId: string; name?: string }>();
  const { colors } = useTheme();
  const { settings } = useApp();
  const { user } = useAuth();
  const { catalog, nameOf } = useSubscription();
  const [sessions, setSessions] = useState<Session[]>([]);
  const [assigned, setAssigned] = useState<{ id: string; plan: Plan; created_at: string; completed_at: string | null }[]>([]);
  const [composer, setComposer] = useState(false);
  const [sendError, setSendError] = useState(false);

  const load = useCallback(async () => {
    if (!supabase) return;
    const since = new Date(Date.now() - 62 * 86_400_000).toISOString();
    const [{ data: s }, { data: a }] = await Promise.all([
      supabase.from('sessions').select('*').eq('user_id', athleteId).gte('started_at', since).order('started_at', { ascending: false }),
      supabase.from('assigned_plans').select('id, plan, created_at, completed_at').eq('athlete_id', athleteId).order('created_at', { ascending: false }).limit(10),
    ]);
    setSessions(
      (s ?? []).map((r) => ({
        id: r.id,
        startedAt: r.started_at,
        durationSec: r.duration_sec,
        planId: r.plan_id,
        planName: r.plan_name,
        source: r.source,
        results: r.results ?? [],
        feeling: r.feeling ?? 0,
        notes: r.notes ?? undefined,
      })),
    );
    setAssigned((a ?? []) as typeof assigned);
  }, [athleteId]);
  useEffect(() => {
    load();
  }, [load]);

  const now = new Date();
  const month = monthComparison(sessions, now);
  const sw = strengthsAndWeaknesses(sessions, now, 30, 10);

  async function remove() {
    Alert.alert(t('coach.remove'), t('coach.removeBody'), [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('coach.remove'),
        style: 'destructive',
        onPress: async () => {
          await supabase?.from('coach_links').delete().eq('coach_id', user!.id).eq('athlete_id', athleteId);
          router.back();
        },
      },
    ]);
  }

  return (
    <Screen>
      <ModalHeader onClose={() => router.back()} />
      <Eyebrow>{t('coach.thisMonth')}</Eyebrow>
      <Txt v="h1" numberOfLines={2}>
        {name ?? ''}
      </Txt>
      <View style={{ marginTop: space.xl }}>
        <Figures
          items={[
            { value: month.current.sessions, label: t('prog.workouts') },
            { value: month.current.minutes, label: t('prog.minutes') },
            { value: month.current.pct !== null ? `${month.current.pct}%` : '–', label: t('prog.success') },
          ]}
        />
      </View>

      {sw.ranked.length > 0 && (
        <Section title={t('prog.strengths')}>
          <Card>
            <CategoryBars rows={sw.ranked.map((c) => ({ label: t(`cat.${c.category}` as TKey), pct: c.pct, attempts: c.attempts }))} />
          </Card>
        </Section>
      )}

      <Section title={t('coach.plans')} action={<Button title={t('coach.sendPlan')} icon="plus" size="md" variant="secondary" onPress={() => setComposer(true)} />}>
        {composer && (
          <PlanComposer
            onCancel={() => setComposer(false)}
            onSend={async (plan, note) => {
              setSendError(false);
              const { error } = await supabase!.from('assigned_plans').insert({ coach_id: user!.id, athlete_id: athleteId, plan, note: note || null });
              if (error) return setSendError(true);
              setComposer(false);
              load();
            }}
            catalog={catalog}
            error={sendError ? t('coach.sendError') : undefined}
          />
        )}
        {assigned.length === 0 && !composer ? (
          <Txt dim>{t('coach.noPlans')}</Txt>
        ) : (
          assigned.map((a) => (
            <Card key={a.id} style={{ marginTop: space.sm }}>
              <Row style={{ justifyContent: 'space-between' }}>
                <Txt bold style={{ flex: 1 }}>
                  {L(a.plan.name)}
                </Txt>
                <Pill label={a.completed_at ? t('coach.done') : t('coach.pending')} color={a.completed_at ? colors.success : colors.textDim} />
              </Row>
              <Txt v="caption" dim>
                {shortDate(a.created_at, settings.locale)} · {t('common.minutes', { n: planMinutes(a.plan.items) })}
              </Txt>
            </Card>
          ))
        )}
      </Section>

      <Section title={t('coach.recent')}>
        {sessions.length === 0 ? (
          <Txt dim>{t('coach.noActivity')}</Txt>
        ) : (
          sessions.slice(0, 15).map((s) => {
            const tot = sessionTotals(s);
            return (
              <Card key={s.id} style={{ marginBottom: space.sm }}>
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
                {s.notes?.improve ? (
                  <Row gap={6} style={{ marginTop: 4, alignItems: 'flex-start' }}>
                    <Icon name="target" size={14} color={colors.textDim} />
                    <Txt v="caption" dim style={{ flex: 1 }}>
                      {s.notes.improve}
                    </Txt>
                  </Row>
                ) : null}
                <Txt v="caption" dim style={{ marginTop: 4 }} numberOfLines={2}>
                  {s.results.map((r) => L(nameOf(r.drillId))).join(' · ')}
                </Txt>
              </Card>
            );
          })
        )}
      </Section>

      <Gap h={space.xl} />
      <Button title={t('coach.remove')} variant="ghost" icon="trash" onPress={remove} />
    </Screen>
  );
}

function PlanComposer({
  onSend,
  onCancel,
  catalog,
  error,
}: {
  error?: string;
  onSend: (plan: Plan, note: string) => void;
  onCancel: () => void;
  catalog: Map<string, import('@/domain/types').Drill>;
}) {
  const { colors } = useTheme();
  const [title, setTitle] = useState('');
  const [note, setNote] = useState('');
  const [cat, setCat] = useState<CategoryId>('fh');
  const [items, setItems] = useState<PlanItem[]>([]);
  const drills = useMemo(() => [...catalog.values()].filter((d) => d.category === cat), [catalog, cat]);

  const add = (id: string) => {
    const d = catalog.get(id)!;
    if (items.length >= MAX_ASSIGNED_ITEMS) return; // the database accepts up to 30
    setItems([...items, { drillId: id, sec: d.reps ? 0 : d.durationSec, reps: d.reps ?? 0, restSec: 30 }]);
  };
  const change = (i: number, deltaMin: number) =>
    setItems(items.map((it, k) => (k === i && it.sec ? { ...it, sec: Math.min(900, Math.max(60, it.sec + deltaMin * 60)) } : it)));

  return (
    <Card style={{ gap: space.md, borderWidth: 1, borderColor: colors.border }}>
      <Input label={t('coach.planName')} value={title} onChangeText={setTitle} maxLength={60} />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
        {CATEGORY_IDS.map((c) => (
          <Chip key={c} label={t(`cat.${c}` as TKey)} active={cat === c} onPress={() => setCat(c)} />
        ))}
      </ScrollView>
      <Row style={{ flexWrap: 'wrap' }} gap={6}>
        {drills.map((d) => (
          <Chip key={d.id} label={L(d.name)} icon="plus" onPress={() => add(d.id)} />
        ))}
      </Row>
      {items.map((it, i) => (
        <Row key={`${it.drillId}-${i}`}>
          <Txt style={{ flex: 1 }} numberOfLines={1}>
            {i + 1}. {L(catalog.get(it.drillId)?.name)}
          </Txt>
          {it.sec ? (
            <>
              <Button title="−" variant="secondary" size="md" onPress={() => change(i, -1)} />
              <Txt bold>{t('common.minShort', { n: it.sec / 60 })}</Txt>
              <Button title="+" variant="secondary" size="md" onPress={() => change(i, 1)} />
            </>
          ) : (
            <Txt dim>{t('common.reps', { n: it.reps })}</Txt>
          )}
          <Pressable accessibilityRole="button" accessibilityLabel={t('common.delete')} hitSlop={10} onPress={() => setItems(items.filter((_, k) => k !== i))} style={{ width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surface2 }}>
            <Icon name="close" size={16} color={colors.textDim} strokeWidth={2.4} />
          </Pressable>
        </Row>
      ))}
      <Input label={t('coach.note')} value={note} onChangeText={setNote} maxLength={500} multiline />
      <Row>
        <Button title={t('common.cancel')} variant="secondary" style={{ flex: 1 }} onPress={onCancel} />
        <Button
          title={t('coach.send')}
          icon="check"
          style={{ flex: 1 }}
          disabled={!items.length || !title.trim()}
          onPress={() => {
            const last = items.length - 1;
            onSend(
              {
                id: 'coach',
                name: { he: title.trim(), en: title.trim() },
                source: 'coach',
                items: items.map((it, k) => (k === last ? { ...it, restSec: 0 } : it)),
              },
              note.trim(),
            );
          }}
        />
      </Row>
      {error ? <Txt color={colors.danger}>{error}</Txt> : null}
      <Txt v="caption" dim>
        {t('coach.composerNote')}
      </Txt>
    </Card>
  );
}
