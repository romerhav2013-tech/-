import { router, useLocalSearchParams } from 'expo-router';
import { Card, ModalHeader, Row, Screen, Section, Stat, Txt } from '@/components/ui';
import { Icon } from '@/components/Icon';
import { sessionTotals } from '@/domain/stats';
import { L, t } from '@/lib/i18n';
import { longDate, mmss } from '@/lib/format';
import { useTheme } from '@/lib/theme';
import { useApp } from '@/providers/AppState';
import { useSubscription } from '@/providers/Subscription';

const FEELINGS = ['', '😫', '😕', '🙂', '😀', '🤩'];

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
      <Txt dim>{longDate(s.startedAt, settings.locale)}</Txt>
      <Card style={{ marginTop: 16 }}>
        <Row>
          <Stat value={mmss(s.durationSec)} label={t('sum.time')} />
          <Stat value={tot.pct !== null ? `${tot.pct}%` : '—'} label={t('sum.success')} color={colors.accent} />
          <Stat value={s.feeling ? FEELINGS[s.feeling] : '—'} label={t('sum.feeling')} />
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
            {s.notes.good ? <Txt>✅ {s.notes.good}</Txt> : null}
            {s.notes.improve ? <Txt style={{ marginTop: 8 }}>🎯 {s.notes.improve}</Txt> : null}
          </Card>
        </Section>
      ) : null}
    </Screen>
  );
}
