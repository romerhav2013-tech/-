import { Alert, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Button, Card, Gap, ModalHeader, Pill, ProgressBar, Row, Screen, Section, Txt } from '@/components/ui';
import { expandSession, getProgram, nextSession, programCompletion, sessionKey } from '@/domain/programs';
import { L, t, type TKey } from '@/lib/i18n';
import { planMinutes } from '@/lib/format';
import { useAdaptive, useStartWorkout } from '@/lib/plans';
import { radius, space, useTheme } from '@/lib/theme';
import { useApp } from '@/providers/AppState';
import { useSubscription } from '@/providers/Subscription';

export default function ProgramDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors } = useTheme();
  const { data, startProgram, stopProgram } = useApp();
  const { requireFeature, nameOf } = useSubscription();
  const start = useStartWorkout();
  const adapt = useAdaptive();
  const program = getProgram(id);
  if (!program) return null;

  const progress = data.programs[program.id] ?? { programId: program.id, startedAt: '', completed: [] };
  const next = nextSession(program, progress);
  const active = data.activeProgramId === program.id;
  const preview = expandSession(program, next?.week ?? 1, next?.day ?? 1);

  function go() {
    if (!requireFeature('programs')) return;
    if (!next) return;
    startProgram(program!.id);
    start(adapt(expandSession(program!, next.week, next.day)).plan);
  }

  return (
    <Screen>
      <ModalHeader onClose={() => router.back()} />
      <Pill label={t(`goal.${program.goal}` as TKey)} />
      <Txt v="h1" style={{ marginTop: space.sm }}>
        {L(program.name)}
      </Txt>
      <Txt v="bodyLg" dim style={{ marginTop: 4 }}>
        {L(program.tagline)}
      </Txt>
      <Row gap={space.lg} style={{ marginTop: space.md }}>
        <Txt dim>{t('progs.weeks', { n: program.weeks })}</Txt>
        <Txt dim>{t('progs.perWeek', { n: program.sessionsPerWeek })}</Txt>
        <Txt dim>{t(`level.${program.level}` as TKey)}</Txt>
      </Row>
      {data.programs[program.id] && (
        <View style={{ marginTop: space.md, gap: 6 }}>
          <ProgressBar value={programCompletion(program, progress)} />
          <Txt v="caption" dim>
            {t('home.programProgress', { n: Math.round(programCompletion(program, progress) * 100) })}
          </Txt>
        </View>
      )}

      <Section title={next ? t('progs.nextSession', { w: next.week, d: next.day }) : t('progs.finished')}>
        <Card>
          {preview.items.map((it, i) => (
            <Row key={`${it.drillId}-${i}`} style={{ paddingVertical: 4 }}>
              <Txt style={{ flex: 1 }} numberOfLines={1}>
                {L(nameOf(it.drillId))}
              </Txt>
              <Txt dim>{it.sec ? t('common.minShort', { n: Math.round(it.sec / 60) }) : t('common.reps', { n: it.reps })}</Txt>
            </Row>
          ))}
          <Txt v="caption" dim style={{ marginTop: space.sm }}>
            {t('common.minutes', { n: planMinutes(preview.items) })}
          </Txt>
        </Card>
        <Gap h={space.md} />
        {next && <Button title={data.programs[program.id] ? t('progs.continue') : t('progs.start')} icon="play" onPress={go} />}
        {active && (
          <Button
            title={t('progs.stop')}
            variant="ghost"
            onPress={() =>
              Alert.alert(t('progs.stop'), t('progs.stopBody'), [
                { text: t('common.cancel'), style: 'cancel' },
                { text: t('progs.stop'), style: 'destructive', onPress: stopProgram },
              ])
            }
          />
        )}
      </Section>

      <Section title={t('progs.plan')}>
        {program.phases.map((ph) => (
          <Card key={ph.fromWeek} style={{ marginBottom: space.md }}>
            <Txt bold>
              {ph.fromWeek === ph.toWeek ? t('progs.week', { n: ph.fromWeek }) : t('progs.weekRange', { a: ph.fromWeek, b: ph.toWeek })} · {L(ph.focus)}
            </Txt>
            <View style={{ marginTop: space.sm, gap: 6 }}>
              {Array.from({ length: ph.toWeek - ph.fromWeek + 1 }, (_, k) => ph.fromWeek + k).map((w) => (
                <Row key={w} gap={6}>
                  <Txt v="caption" dim style={{ width: 54 }}>
                    {t('progs.weekShort', { n: w })}
                  </Txt>
                  {Array.from({ length: program.sessionsPerWeek }, (_, d) => {
                    const done = progress.completed.includes(sessionKey(w, d + 1));
                    const isNext = next?.week === w && next?.day === d + 1;
                    return (
                      <View
                        key={d}
                        style={{
                          width: 28,
                          height: 28,
                          borderRadius: radius.sm,
                          backgroundColor: done ? colors.accent : colors.surface2,
                          borderWidth: isNext ? 2 : 0,
                          borderColor: colors.accent,
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        <Txt v="caption" color={done ? '#fff' : colors.textDim}>
                          {d + 1}
                        </Txt>
                      </View>
                    );
                  })}
                </Row>
              ))}
            </View>
          </Card>
        ))}
      </Section>
    </Screen>
  );
}
