import { Alert, Pressable, StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Button, Figures, LevelTag, ModalHeader, Num, Pill, ProBadge, ProgressBar, Row, Screen, Section, Txt } from '@/components/ui';
import { DrillThumb } from '@/components/DrillThumb';
import { Icon } from '@/components/Icon';
import type { Program, ProgramPhase, ProgramProgress } from '@/domain/types';
import {
  expandSession,
  getProgram,
  nextSession,
  phaseDrillIds,
  phaseStatus,
  programCompletion,
  programSessions,
  sessionKey,
  sessionsDone,
  typicalMinutes,
} from '@/domain/programs';
import { L, t } from '@/lib/i18n';
import { planMinutes } from '@/lib/format';
import { useContinueProgram, useOpenDrill } from '@/lib/plans';
import { fonts, radius, space, useTheme } from '@/lib/theme';
import { useApp } from '@/providers/AppState';
import { useSubscription } from '@/providers/Subscription';

/**
 * One program: its picture and facts, how far along it is, the next session drill by drill,
 * and the whole plan as a timeline of phases with a dot for every session.
 */
export default function ProgramDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors } = useTheme();
  const { data, stopProgram } = useApp();
  const { nameOf, has } = useSubscription();
  const go = useContinueProgram();
  const openDrill = useOpenDrill();
  const program = getProgram(id);
  if (!program) return null;

  const saved = data.programs[program.id];
  const progress: ProgramProgress = saved ?? { programId: program.id, startedAt: '', completed: [] };
  const next = nextSession(program, progress);
  const active = data.activeProgramId === program.id;
  const locked = !has('programs');
  const preview = expandSession(program, next?.week ?? 1, next?.day ?? 1);
  const pct = programCompletion(program, progress);

  return (
    <Screen
      footer={
        next ? <Button title={saved ? t('progs.continue') : t('progs.start')} icon={locked ? 'crown' : 'play'} onPress={() => go(program)} /> : undefined
      }
    >
      <ModalHeader onClose={() => router.back()} />

      <View>
        <DrillThumb id={program.cover} aspect={16 / 9} radius={radius.lg} />
        {locked ? (
          <View style={{ position: 'absolute', top: space.md, start: space.md }}>
            <ProBadge />
          </View>
        ) : null}
      </View>

      <Txt v="caption" color={colors.accent} style={{ fontFamily: fonts.bold, marginTop: space.lg }}>
        {t(`progs.group.${program.group}`)}
      </Txt>
      <Txt v="h1">{L(program.name)}</Txt>
      <Row gap={space.sm} style={{ marginTop: 2 }}>
        <LevelTag level={program.level} />
        <Txt faint>·</Txt>
        <Txt v="caption" dim style={{ fontFamily: fonts.semibold }}>
          {t('progs.sessionsCount', { n: programSessions(program) })}
        </Txt>
      </Row>
      <Txt dim style={{ marginTop: space.md }}>
        {L(program.tagline)}
      </Txt>

      <View style={{ marginTop: space.lg }}>
        <Figures
          items={[
            { value: program.weeks, label: t('progs.weeksUnit') },
            { value: program.sessionsPerWeek, label: t('progs.perWeekLabel') },
            { value: typicalMinutes(program), label: t('progs.minPerSession') },
          ]}
        />
      </View>

      {saved ? (
        <View style={{ marginTop: space.lg, padding: space.lg, borderRadius: radius.lg, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, gap: space.md }}>
          <Row gap={space.md}>
            <Num size={34} color={colors.accent} style={{ fontFamily: fonts.numHeavy }}>{`${Math.round(pct * 100)}%`}</Num>
            <View style={{ flex: 1 }}>
              <Txt bold>{t('progs.yourProgress')}</Txt>
              <Txt v="caption" dim>
                {t('progs.sessionsDone', { done: sessionsDone(program, progress), total: programSessions(program) })}
                {next ? ` · ${t('progs.weekOf', { w: next.week, n: program.weeks })}` : ''}
              </Txt>
            </View>
          </Row>
          <ProgressBar value={pct} height={8} />
        </View>
      ) : null}

      <Section
        eyebrow={next ? t('progs.nextSub', { w: next.week, d: next.day }) : undefined}
        title={next ? t('progs.nextTitle') : t('progs.finished')}
        action={
          next ? (
            <Txt v="caption" dim style={{ fontFamily: fonts.semibold }}>
              {t('common.minutes', { n: planMinutes(preview.items) })}
            </Txt>
          ) : undefined
        }
      >
        {next ? (
          <View style={{ borderRadius: radius.lg, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, paddingHorizontal: space.md }}>
            {preview.items.map((it, i) => (
              <Pressable
                key={`${it.drillId}-${i}`}
                accessibilityRole="button"
                onPress={() => openDrill(it.drillId)}
                style={({ pressed }) => ({
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: space.md,
                  paddingVertical: space.md,
                  borderTopWidth: i ? StyleSheet.hairlineWidth : 0,
                  borderTopColor: colors.border,
                  opacity: pressed ? 0.6 : 1,
                })}
              >
                <DrillThumb id={it.drillId} width={72} height={46} radius={radius.sm} />
                <Txt numberOfLines={2} style={{ flex: 1, fontFamily: fonts.semibold, fontSize: 15, lineHeight: 20 }}>
                  {L(nameOf(it.drillId))}
                </Txt>
                <Txt v="caption" dim style={{ fontFamily: fonts.semibold }}>
                  {it.sec ? t('common.minShort', { n: Math.max(1, Math.round(it.sec / 60)) }) : t('common.reps', { n: it.reps })}
                </Txt>
                <Icon name="chevron" size={14} color={colors.textFaint} strokeWidth={2} />
              </Pressable>
            ))}
          </View>
        ) : null}
      </Section>

      <Section title={t('progs.plan')}>
        {program.phases.map((ph, i) => (
          <Phase key={ph.fromWeek} program={program} phase={ph} index={i} last={i === program.phases.length - 1} progress={progress} next={next} />
        ))}
      </Section>

      {active ? (
        <Pressable
          accessibilityRole="button"
          onPress={() =>
            Alert.alert(t('progs.stop'), t('progs.stopBody'), [
              { text: t('common.cancel'), style: 'cancel' },
              { text: t('progs.stop'), style: 'destructive', onPress: stopProgram },
            ])
          }
          hitSlop={8}
          style={({ pressed }) => ({ alignSelf: 'center', minHeight: 44, justifyContent: 'center', marginTop: space.sm, opacity: pressed ? 0.6 : 1 })}
        >
          <Txt bold color={colors.danger}>
            {t('progs.stop')}
          </Txt>
        </Pressable>
      ) : null}
    </Screen>
  );
}

/** One phase on the timeline: a numbered stop on a line, its focus, its drills, and a dot per session. */
function Phase({
  program,
  phase,
  index,
  last,
  progress,
  next,
}: {
  program: Program;
  phase: ProgramPhase;
  index: number;
  last: boolean;
  progress: ProgramProgress;
  next: { week: number; day: number } | null;
}) {
  const { colors } = useTheme();
  const status = phaseStatus(program, phase, progress);
  const drills = phaseDrillIds(phase);
  const shown = drills.slice(0, 3);
  const weeks = Array.from({ length: phase.toWeek - phase.fromWeek + 1 }, (_, k) => phase.fromWeek + k);
  return (
    <View style={{ flexDirection: 'row', gap: space.md }}>
      {/* The line and the numbered stop */}
      <View style={{ width: 30, alignItems: 'center' }}>
        <View
          style={{
            width: 30,
            height: 30,
            borderRadius: 15,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: status === 'done' ? colors.accent : status === 'current' ? colors.surface : colors.surface2,
            borderWidth: status === 'current' ? 2 : 0,
            borderColor: colors.accent,
          }}
        >
          {status === 'done' ? (
            <Icon name="check" size={16} color={colors.onAccent} strokeWidth={2.6} />
          ) : (
            <Num size={15} color={status === 'current' ? colors.accent : colors.textDim} style={{ fontFamily: fonts.numHeavy, lineHeight: 18 }}>
              {index + 1}
            </Num>
          )}
        </View>
        {!last ? <View style={{ flex: 1, width: 2, borderRadius: 1, marginVertical: 4, backgroundColor: status === 'done' ? colors.accent : colors.border }} /> : null}
      </View>

      <View style={{ flex: 1, paddingBottom: last ? 0 : space.xl }}>
        <Row gap={space.sm} style={{ minHeight: 30, flexWrap: 'wrap' }}>
          <Txt style={{ fontFamily: fonts.bold, fontSize: 17, lineHeight: 22 }}>{L(phase.focus)}</Txt>
          {status === 'current' ? <Pill label={t('progs.phaseNow')} color={colors.accent} /> : status === 'done' ? <Pill label={t('progs.phaseDone')} color={colors.success} icon="check" /> : null}
        </Row>
        <Txt v="caption" dim>
          {phase.fromWeek === phase.toWeek ? t('progs.week', { n: phase.fromWeek }) : t('progs.weekRange', { a: phase.fromWeek, b: phase.toWeek })}
        </Txt>

        {/* The phase's drills, as pictures */}
        <Row gap={6} style={{ marginTop: space.md }}>
          {shown.map((d) => (
            <DrillThumb key={d} id={d} width={64} height={40} radius={radius.xs + 2} />
          ))}
          {drills.length > shown.length ? (
            <View style={{ height: 40, minWidth: 40, paddingHorizontal: 8, borderRadius: radius.xs + 2, backgroundColor: colors.surface2, alignItems: 'center', justifyContent: 'center' }}>
              <Num size={14} color={colors.textDim} style={{ fontFamily: fonts.numHeavy, lineHeight: 18 }}>{`+${drills.length - shown.length}`}</Num>
            </View>
          ) : null}
        </Row>

        {/* A row per week, a dot per session */}
        <View style={{ marginTop: space.md, gap: 6 }}>
          {weeks.map((w) => (
            <Row key={w} gap={6}>
              <Txt v="caption" dim style={{ width: 58 }}>
                {t('progs.week', { n: w })}
              </Txt>
              {Array.from({ length: program.sessionsPerWeek }, (_, d) => {
                const done = progress.completed.includes(sessionKey(w, d + 1));
                const isNext = next?.week === w && next?.day === d + 1;
                return (
                  <View
                    key={d}
                    accessible
                    accessibilityLabel={`${t('progs.nextSub', { w, d: d + 1 })}${done ? `, ${t('progs.phaseDone')}` : isNext ? `, ${t('progs.nextTitle')}` : ''}`}
                    style={{
                      width: 26,
                      height: 26,
                      borderRadius: 13,
                      alignItems: 'center',
                      justifyContent: 'center',
                      backgroundColor: done ? colors.accent : isNext ? colors.accentSoft : colors.surface2,
                      borderWidth: isNext ? 2 : 0,
                      borderColor: colors.accent,
                    }}
                  >
                    {done ? (
                      <Icon name="check" size={13} color={colors.onAccent} strokeWidth={2.8} />
                    ) : (
                      <Num size={12} color={isNext ? colors.accent : colors.textFaint} style={{ fontFamily: fonts.numHeavy, lineHeight: 15 }}>
                        {d + 1}
                      </Num>
                    )}
                  </View>
                );
              })}
            </Row>
          ))}
        </View>
      </View>
    </View>
  );
}
