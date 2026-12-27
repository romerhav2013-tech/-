import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { Button, Header, LevelTag, ModalHeader, Num, ProBadge, Row, Screen, Section, Txt } from '@/components/ui';
import { DrillThumb } from '@/components/DrillThumb';
import { Icon } from '@/components/Icon';
import { FREE_PLANS } from '@/domain/drills/free';
import { SOLO_GROUPS, SOLO_PLANS, type SoloGroup } from '@/domain/solo';
import type { CategoryId, Plan } from '@/domain/types';
import { L, t, type TKey } from '@/lib/i18n';
import { planMinutes } from '@/lib/format';
import { useAdaptive, useOpenDrill, useStartWorkout } from '@/lib/plans';
import { fonts, radius, space, useTheme } from '@/lib/theme';
import { useSubscription } from '@/providers/Subscription';

const FREE_SOLO = FREE_PLANS.find((p) => p.id === 'free_solo');

/**
 * Solo workouts, grouped by what is at hand. A card opens to show its drills and one Start
 * button. Without Premium the Pro cards open to the same list and a button to the paywall.
 */
export default function Solo() {
  const { has } = useSubscription();
  const unlocked = has('soloPlans');
  const [open, setOpen] = useState<string | null>(null);
  const toggle = (id: string) => setOpen((cur) => (cur === id ? null : id));

  return (
    <Screen>
      <ModalHeader onClose={() => router.back()} />
      <Header title={t('solo.title')} />
      <Txt dim>{t('solo.sub')}</Txt>
      {SOLO_GROUPS.map((g) => (
        <Section key={g} title={t(`solo.group.${g}` as TKey)}>
          <Txt v="caption" dim style={{ marginTop: -space.xs, marginBottom: space.md }}>
            {t(`solo.group.${g}Sub` as TKey)}
          </Txt>
          <View style={{ gap: space.md }}>
            {g === 'table' && FREE_SOLO ? (
              <SoloCard plan={FREE_SOLO} level={1} free open={open === FREE_SOLO.id} onToggle={() => toggle(FREE_SOLO.id)} locked={false} />
            ) : null}
            {plansOf(g).map((p) => (
              <SoloCard key={p.id} plan={p} level={p.level} about={L(p.about)} open={open === p.id} onToggle={() => toggle(p.id)} locked={!unlocked} />
            ))}
          </View>
        </Section>
      ))}
    </Screen>
  );
}

function plansOf(g: SoloGroup) {
  return SOLO_PLANS.filter((p) => p.group === g);
}

function SoloCard({ plan, level, about, free, open, onToggle, locked }: { plan: Plan; level: number; about?: string; free?: boolean; open: boolean; onToggle: () => void; locked: boolean }) {
  const { colors } = useTheme();
  const { nameOf, categoryOf } = useSubscription();
  const start = useStartWorkout();
  const adapt = useAdaptive();
  const openDrill = useOpenDrill();
  const minutes = planMinutes(plan.items);
  return (
    <View style={{ borderRadius: radius.lg, backgroundColor: colors.surface, borderWidth: 1, borderColor: open ? colors.accent : colors.border, overflow: 'hidden' }}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        accessibilityLabel={`${L(plan.name)}, ${t('common.minShort', { n: minutes })}, ${t('home.drillsCount', { n: plan.items.length })}${locked ? ', PRO' : ''}`}
        onPress={onToggle}
        style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.sm + 2, opacity: pressed ? 0.75 : 1 })}
      >
        <DrillThumb id={mainDrill(plan, categoryOf)} width={96} height={62} />
        <View style={{ flex: 1, gap: 3 }}>
          <Txt numberOfLines={2} style={{ fontFamily: fonts.bold, fontSize: 16, lineHeight: 21 }}>
            {L(plan.name)}
          </Txt>
          <Row gap={space.sm}>
            <LevelTag level={level} />
            <Txt v="caption" faint>
              ·
            </Txt>
            <Txt v="caption" dim>
              {t('home.drillsCount', { n: plan.items.length })}
            </Txt>
          </Row>
          {free ? (
            <Txt v="caption" color={colors.success} style={{ fontFamily: fonts.bold }}>
              {t('solo.free')}
            </Txt>
          ) : locked ? (
            <ProBadge />
          ) : null}
        </View>
        <Row gap={4}>
          <Num size={18} style={{ lineHeight: 22, fontFamily: fonts.numHeavy }}>
            {minutes}
          </Num>
          <Txt v="caption" dim>
            {t('home.minUnit')}
          </Txt>
        </Row>
      </Pressable>

      {open && (
        <View style={{ paddingHorizontal: space.lg, paddingBottom: space.lg }}>
          {about ? <Txt dim>{about}</Txt> : null}
          <Txt v="caption" dim style={{ fontFamily: fonts.semibold, marginTop: space.md }}>
            {t('solo.drills')}
          </Txt>
          <View style={{ marginTop: space.xs, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border }}>
            {plan.items.map((it, i) => (
              <Pressable
                key={`${it.drillId}-${i}`}
                accessibilityRole="button"
                onPress={() => openDrill(it.drillId)}
                style={({ pressed }) => ({ opacity: pressed ? 0.6 : 1 })}
              >
                <Row style={{ minHeight: 44, justifyContent: 'space-between', paddingVertical: 10, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border }}>
                  <Txt style={{ flex: 1 }} numberOfLines={1}>
                    {L(nameOf(it.drillId))}
                  </Txt>
                  <Txt v="caption" dim style={{ writingDirection: 'ltr' }}>
                    {it.reps ? t('common.reps', { n: it.reps }) : t('common.minShort', { n: Math.round(it.sec / 60) })}
                  </Txt>
                  <Icon name="chevron" size={14} color={colors.textFaint} strokeWidth={2} />
                </Row>
              </Pressable>
            ))}
          </View>
          <View style={{ marginTop: space.lg }}>
            {locked ? (
              <Button title={t('solo.unlock')} icon="lock" onPress={() => router.push({ pathname: '/paywall', params: { feature: 'soloPlans' } })} />
            ) : (
              <Button title={t('home.start')} icon="play" onPress={() => start(adapt(plan).plan)} />
            )}
          </View>
        </View>
      )}
    </View>
  );
}

/** The drill a plan is built around (its first non-footwork drill), for the card's picture. */
function mainDrill(plan: Plan, categoryOf: (id: string) => CategoryId): string {
  return (plan.items.find((it) => categoryOf(it.drillId) !== 'fw') ?? plan.items[0])?.drillId ?? '';
}
