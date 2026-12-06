import { View } from 'react-native';
import { router } from 'expo-router';
import { Card, ModalHeader, Pill, ProgressBar, Row, Screen, Txt } from '@/components/ui';
import { Icon } from '@/components/Icon';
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
      <ModalHeader title={t('progs.title')} onClose={() => router.back()} />
      <Txt dim>{t('progs.sub')}</Txt>
      <View style={{ gap: space.md, marginTop: space.lg }}>
        {PROGRAMS.map((p) => {
          const progress = data.programs[p.id];
          const active = data.activeProgramId === p.id;
          return (
            <Card key={p.id} accent={active} onPress={() => router.push({ pathname: '/programs/[id]', params: { id: p.id } })}>
              <Row style={{ justifyContent: 'space-between' }}>
                <Pill label={t(`goal.${p.goal}` as TKey)} />
                {!unlocked ? <Icon name="lock" size={18} color={colors.textDim} /> : active ? <Pill label={t('progs.active')} color={colors.success} /> : null}
              </Row>
              <Txt v="title" style={{ marginTop: space.sm }}>
                {L(p.name)}
              </Txt>
              <Txt dim style={{ marginTop: 4 }}>
                {L(p.tagline)}
              </Txt>
              <Row gap={space.lg} style={{ marginTop: space.md }}>
                <Txt v="caption" dim>
                  {t('progs.weeks', { n: p.weeks })}
                </Txt>
                <Txt v="caption" dim>
                  {t('progs.perWeek', { n: p.sessionsPerWeek })}
                </Txt>
                <Txt v="caption" dim>
                  {t(`level.${p.level}` as TKey)}
                </Txt>
              </Row>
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
