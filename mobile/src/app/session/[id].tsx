import { router, useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';
import { Card, Eyebrow, ModalHeader, Row, Screen, Section, Stat, Txt } from '@/components/ui';
import { Face } from '@/components/brand';
import { Icon } from '@/components/Icon';
import { sessionTotals } from '@/domain/stats';
import { L, t } from '@/lib/i18n';
import { longDate, mmss } from '@/lib/format';
import { useTheme } from '@/lib/theme';
import { useApp } from '@/providers/AppState';
import { useSubscription } from '@/providers/Subscription';

export default function SessionDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors } = useTheme();
  const { data, settings } = useApp();
  const { nameOf } = useSubscription();
  const s = data.sessions.find((x) => x.id === id);
  if (!s) {
    return (
      <Screen>
        <ModalHeader onClose={() => router.back()} />
      </Screen>
    );
  }
  const tot = sessionTotals(s);
  return (
    <Screen>
      <ModalHeader title={L(s.planName)} onClose={() => router.back()} />
      <Eyebrow>{longDate(s.startedAt, settings.locale)}</Eyebrow>
      <Card style={{ marginTop: 16 }}>
        <Row>
          <Stat value={mmss(s.durationSec)} label={t('sum.time')} />
          <Stat value={tot.pct !== null ? `${tot.pct}%` : '—'} label={t('sum.success')} color={colors.accent} />
          {s.feeling ? (
            <View style={{ flex: 1, alignItems: 'center', gap: 6 }}>
              <Face level={s.feeling} size={36} color={colors.text} />
              <Txt v="caption" dim>
                {t(`sum.feel${s.feeling}` as 'sum.feel1')}
              </Txt>
            </View>
          ) : (
            <Stat value="—" label={t('sum.feeling')} />
          )}
        </Row>
      </Card>
      <Section title={t('sum.results')}>
        <Card>
          {s.results.map((r, i) => {
            const n = r.success + r.miss;
            return (
              <Row key={`${r.drillId}-${i}`} style={{ paddingVertical: 8 }}>
                <Icon name={r.completed ? 'check' : 'minus'} size={18} color={r.completed ? colors.success : colors.textDim} />
                <Txt style={{ flex: 1 }}>{L(nameOf(r.drillId))}</Txt>
                <Txt dim>{n ? `${r.success}/${n}` : mmss(r.actualSec)}</Txt>
              </Row>
            );
          })}
        </Card>
      </Section>
      {s.notes && (s.notes.good || s.notes.improve) ? (
        <Section title={t('sum.notes')}>
          <Card>
            {s.notes.good ? (
              <Row style={{ alignItems: 'flex-start' }}>
                <Icon name="check" size={18} color={colors.success} />
                <Txt style={{ flex: 1 }}>{s.notes.good}</Txt>
              </Row>
            ) : null}
            {s.notes.improve ? (
              <Row style={{ alignItems: 'flex-start', marginTop: 8 }}>
                <Icon name="target" size={18} color={colors.accent} />
                <Txt style={{ flex: 1 }}>{s.notes.improve}</Txt>
              </Row>
            ) : null}
          </Card>
        </Section>
      ) : null}
    </Screen>
  );
}
