import { Pressable, View, useWindowDimensions } from 'react-native';
import { router } from 'expo-router';
import { Button, Header, ModalHeader, ProgressBar, Row, Screen, Section, Txt } from '@/components/ui';
import { DrillThumb } from '@/components/DrillThumb';
import { ProgramTile } from '@/components/ProgramTile';
import { PROGRAM_GROUPS, type Program, type ProgramProgress } from '@/domain/types';
import { PROGRAMS, getProgram, nextSession, programCompletion, programSessions, sessionsDone } from '@/domain/programs';
import { L, t } from '@/lib/i18n';
import { useContinueProgram } from '@/lib/plans';
import { fonts, radius, space, useTheme } from '@/lib/theme';
import { useApp } from '@/providers/AppState';
import { useSubscription } from '@/providers/Subscription';

const open = (id: string) => router.push({ pathname: '/programs/[id]', params: { id } });

/**
 * The programs: the one in progress first, as a large card with its next session, then every
 * program as a picture card in four groups (a first program, one stroke in depth, movement and
 * match play, no partner).
 */
export default function Programs() {
  const { data } = useApp();
  const { has } = useSubscription();
  const { width } = useWindowDimensions();
  const locked = !has('programs');
  // Two picture cards a row, inside the screen's padding (and its reading width on tablets).
  const tile = Math.floor((Math.min(width, 760) - space.lg * 2 - space.md) / 2);
  const active = data.activeProgramId ? getProgram(data.activeProgramId) : undefined;
  const weeks = PROGRAMS.map((p) => p.weeks);

  return (
    <Screen>
      <ModalHeader onClose={() => router.back()} />
      <Header title={t('progs.title')} />
      <Txt dim style={{ marginTop: -space.md }}>
        {t('progs.subN', { n: PROGRAMS.length, a: Math.min(...weeks), b: Math.max(...weeks) })}
      </Txt>

      {active ? <ActiveProgram program={active} progress={data.programs[active.id]} /> : null}

      {PROGRAM_GROUPS.map((g) => (
        <Section key={g} title={t(`progs.group.${g}`)}>
          <Txt v="caption" dim style={{ marginTop: -space.sm, marginBottom: space.md, fontSize: 14, lineHeight: 20 }}>
            {t(`progs.groupSub.${g}`)}
          </Txt>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.md }}>
            {PROGRAMS.filter((p) => p.group === g).map((p) => (
              <ProgramTile
                key={p.id}
                program={p}
                width={tile}
                progress={data.programs[p.id]}
                active={data.activeProgramId === p.id}
                locked={locked}
                onPress={() => open(p.id)}
              />
            ))}
          </View>
        </Section>
      ))}
    </Screen>
  );
}

/** The program in progress: its picture, the next session, how far along, and one button. */
function ActiveProgram({ program, progress }: { program: Program; progress?: ProgramProgress }) {
  const { colors } = useTheme();
  const go = useContinueProgram();
  const p = progress ?? { programId: program.id, startedAt: '', completed: [] };
  const next = nextSession(program, p);
  const pct = programCompletion(program, p);
  // The card opens the program; the button below it starts the next session. They are
  // siblings, not nested: a button inside a button is invalid and confuses screen readers.
  return (
    <View style={{ marginTop: space.xl, borderRadius: radius.lg, overflow: 'hidden', backgroundColor: colors.surface, borderWidth: 1.5, borderColor: colors.accent }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${t('progs.yours')}: ${L(program.name)}`}
        onPress={() => open(program.id)}
        style={({ pressed }) => ({ opacity: pressed ? 0.85 : 1 })}
      >
        <DrillThumb id={program.cover} aspect={16 / 9} radius={0} />
        <View style={{ paddingHorizontal: space.lg, paddingTop: space.lg, paddingBottom: next ? 0 : space.lg }}>
          <Txt v="caption" color={colors.accent} style={{ fontFamily: fonts.bold }}>
            {t('progs.yours')}
          </Txt>
          <Txt style={{ fontFamily: fonts.heavy, fontSize: 24, lineHeight: 30, marginTop: 2 }}>{L(program.name)}</Txt>
          <Txt dim style={{ marginTop: 2 }}>
            {next ? `${t('progs.nextTitle')}: ${t('progs.nextSub', { w: next.week, d: next.day })}` : t('progs.finished')}
          </Txt>
          <View style={{ marginTop: space.lg, gap: 6 }}>
            <ProgressBar value={pct} height={8} />
            <Row style={{ justifyContent: 'space-between' }}>
              <Txt v="caption" dim>
                {t('progs.sessionsDone', { done: sessionsDone(program, p), total: programSessions(program) })}
              </Txt>
              <Txt v="caption" bold style={{ writingDirection: 'ltr' }}>{`${Math.round(pct * 100)}%`}</Txt>
            </Row>
          </View>
        </View>
      </Pressable>
      {next ? (
        <View style={{ padding: space.lg }}>
          <Button title={t('progs.continue')} icon="play" onPress={() => go(program)} />
        </View>
      ) : null}
    </View>
  );
}
