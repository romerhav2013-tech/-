import { router, useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';
import { Card, Figures, Header, ModalHeader, Row, Screen, Section, Txt } from '@/components/ui';
import { Face } from '@/components/brand';
import { Icon } from '@/components/Icon';
import { sessionTotals } from '@/domain/stats';
import { L, t } from '@/lib/i18n';
import { longDate, mmss } from '@/lib/format';
import { space, useTheme } from '@/lib/theme';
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
      <ModalHeader onClose={() => router.back()} />
      <Header eyebrow={longDate(s.startedAt, settings.locale)} title={L(s.planName)} />
      <View>
        <Figures
          items={[
            { value: mmss(s.durationSec), label: t('sum.time') },
            { value: tot.pct !== null ? `${tot.pct}%` : '-', label: t('sum.success') },
            { value: s.results.filter((r) => r.completed).length, label: t('sum.drills') },
          ]}
        />
      </View>
      {s.feeling ? (
        <Row style={{ marginTop: space.lg }} gap={space.md}>
          <Face level={s.feeling} size={28} color={colors.text} />
          <Txt>{t(`sum.feel${s.feeling}` as 'sum.feel1')}</Txt>
        </Row>
      ) : null}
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
                <Icon name="target" size={18} color={colors.textDim} strokeWidth={1.8} />
                <Txt style={{ flex: 1 }}>{s.notes.improve}</Txt>
              </Row>
            ) : null}
          </Card>
        </Section>
      ) : null}
    </Screen>
  );
}
