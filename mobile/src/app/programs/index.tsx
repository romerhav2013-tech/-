import { View } from 'react-native';
import { router } from 'expo-router';
import { Card, Eyebrow, Header, ModalHeader, Pill, ProgressBar, Row, Screen, Txt } from '@/components/ui';
import { ProgramFacts } from '@/components/ProgramFacts';
import { PROGRAMS, programCompletion } from '@/domain/programs';
import { L, t, type TKey } from '@/lib/i18n';
import { space, useTheme } from '@/lib/theme';
import { useApp } from '@/providers/AppState';
import { useSubscription } from '@/providers/Subscription';

export default function Programs() {
  const { colors } = useTheme();
  const { data } = useApp();
  const { has } = useSubscription();
  const unlocked = has('programs');
  return (
    <Screen>
      <ModalHeader onClose={() => router.back()} />
      <Header title={t('progs.title')} />
      <Txt dim>{t('progs.sub')}</Txt>
      <View style={{ gap: space.md, marginTop: space.lg }}>
        {PROGRAMS.map((p) => {
          const progress = data.programs[p.id];
          const active = data.activeProgramId === p.id;
          return (
            <Card key={p.id} accent={active} onPress={() => router.push({ pathname: '/programs/[id]', params: { id: p.id } })}>
              <Row style={{ justifyContent: 'space-between' }}>
                <Eyebrow>{t(`goal.${p.goal}` as TKey)}</Eyebrow>
                {!unlocked ? <Pill label="PRO" icon="lock" /> : active ? <Pill label={t('progs.active')} color={colors.success} /> : null}
              </Row>
              <Txt v="title" style={{ marginTop: 4 }}>
                {L(p.name)}
              </Txt>
              <Txt dim style={{ marginTop: 4 }}>
                {L(p.tagline)}
              </Txt>
              <ProgramFacts weeks={p.weeks} perWeek={p.sessionsPerWeek} level={p.level} />
              {progress && (
                <View style={{ marginTop: space.md }}>
                  <ProgressBar value={programCompletion(p, progress)} />
                </View>
              )}
            </Card>
          );
        })}
      </View>
    </Screen>
  );
}
