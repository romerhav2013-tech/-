import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, Pressable, View, useWindowDimensions } from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { Icon } from '@/components/Icon';
import { Button, ProgressBar, Row, Txt, useHaptic } from '@/components/ui';
import {
  createEngine,
  currentItem,
  finishEarly,
  pause,
  progress,
  record,
  remainingSec,
  resume,
  skip,
  tick,
  toSession,
  undo,
  type EngineEvent,
  type EngineState,
  type StepResult,
} from '@/domain/workoutEngine';
import { L, t } from '@/lib/i18n';
import { mmss, uuid } from '@/lib/format';
import { say, stopSpeech } from '@/lib/speech';
import { beep } from '@/lib/sounds';
import { radius, space, useTheme } from '@/lib/theme';
import { useApp } from '@/providers/AppState';
import { useSubscription } from '@/providers/Subscription';

/**
 * Active workout mode. Big type and big touch targets so it works from a few metres
 * away, the screen stays on, and everything important is also announced by voice.
 * The timing logic lives in domain/workoutEngine.ts; this screen only renders state
 * and turns engine events into voice, beeps and haptics.
 */
export default function Workout() {
  // Keep the screen on during the workout. Errors are ignored: some browsers refuse the
  // Wake Lock API, and deactivating a lock that never activated throws on web.
  useEffect(() => {
    const tag = 'workout';
    activateKeepAwakeAsync(tag).catch(() => {});
    return () => {
      try {
        Promise.resolve(deactivateKeepAwake(tag)).catch(() => {});
      } catch {}
    };
  }, []);
  const { colors } = useTheme();
  const { width, height } = useWindowDimensions();
  const landscape = width > height;
  const { pendingPlan, settings, addSession } = useApp();
  const { nameOf, categoryOf, getDrill } = useSubscription();
  const haptic = useHaptic();
  const [state, setState] = useState<EngineState | null>(null);
  const stateRef = useRef<EngineState | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const nextRhythmBeep = useRef(0);
  const finished = useRef(false);
  const loc = settings.locale;

  const name = useCallback((id: string) => L(nameOf(id)), [nameOf]);

  const announce = useCallback(
    (s: EngineState, events: EngineEvent[]) => {
      for (const e of events) {
        if (e.type === 'phase') {
          const it = s.plan.items[e.index];
          if (e.phase === 'prep') say(t('wo.sayPrep', { drill: name(it.drillId) }), loc, settings.voice);
          if (e.phase === 'work') {
            haptic('medium');
            beep(settings.beeps);
            say(
              it.sec
                ? t('wo.sayWorkTime', { drill: name(it.drillId), n: Math.round(it.sec / 60) || 1 })
                : t('wo.sayWorkReps', { drill: name(it.drillId), n: it.reps }),
              loc,
              settings.voice,
            );
          }
          if (e.phase === 'rest') {
            const next = s.plan.items[e.index + 1];
            say(t('wo.sayRest', { n: it.restSec, next: next ? name(next.drillId) : '' }), loc, settings.voice);
          }
        }
        if (e.type === 'countdown') {
          beep(settings.beeps);
          if (!settings.beeps) say(String(e.n), loc, settings.voice);
        }
        if (e.type === 'halfway') say(t('wo.sayHalfway'), loc, settings.voice);
        if (e.type === 'repsReached') {
          haptic('success');
          say(t('wo.sayRepsReached'), loc, settings.voice);
        }
        if (e.type === 'done') {
          haptic('success');
          say(t('wo.sayDone'), loc, settings.voice);
        }
      }
    },
    [haptic, loc, name, settings.beeps, settings.voice],
  );

  const apply = useCallback(
    (r: StepResult) => {
      stateRef.current = r.state;
      setState(r.state);
      announce(r.state, r.events);
    },
    [announce],
  );

  // Start.
  useEffect(() => {
    if (!pendingPlan || !pendingPlan.items.length) {
      router.back();
      return;
    }
    apply(createEngine(pendingPlan, Date.now()));
    return () => stopSpeech();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Clock: 4 ticks per second; timing is computed from timestamps, not tick counts.
  useEffect(() => {
    const id = setInterval(() => {
      const s = stateRef.current;
      const n = Date.now();
      setNow(n);
      if (!s) return;
      const r = tick(s, n, categoryOf);
      if (r.events.length || r.state !== s) apply(r);
      // Random rhythm beeps (every 2–3 s) for footwork drills.
      const cur = r.state;
      const it = currentItem(cur);
      if (cur.phase === 'work' && cur.pausedAt === null && it && getDrill(it.drillId)?.rhythm) {
        if (n >= nextRhythmBeep.current) {
          if (nextRhythmBeep.current) {
            beep(true);
            haptic('light');
          }
          nextRhythmBeep.current = n + 2000 + Math.random() * 1000;
        }
      } else nextRhythmBeep.current = 0;
    }, 250);
    return () => clearInterval(id);
  }, [apply, categoryOf, getDrill, haptic]);

  // Done → save and go to the summary.
  useEffect(() => {
    if (state?.phase !== 'done' || finished.current) return;
    finished.current = true;
    const session = toSession(state, Date.now(), uuid());
    if (!session.results.length) {
      router.back();
      return;
    }
    const outcome = addSession(session);
    router.replace({
      pathname: '/summary',
      params: { id: session.id, badges: outcome.badges.map((b) => b.id).join(','), programDone: outcome.programFinished ? '1' : '' },
    });
  }, [state, addSession]);

  if (!state) return <View style={{ flex: 1, backgroundColor: colors.bg }} />;

  const it = currentItem(state)!;
  const left = remainingSec(state, now);
  const paused = state.pausedAt !== null;
  const phaseColor = state.phase === 'work' ? colors.accent : state.phase === 'rest' ? colors.rest : colors.warning;
  const phaseLabel = state.phase === 'prep' ? t('wo.prep') : state.phase === 'rest' ? t('wo.rest') : t('wo.work');
  const nextItem = state.phase === 'rest' ? state.plan.items[state.index + 1] : state.plan.items[state.index + 1];
  const attempts = state.success + state.miss;

  function confirmExit() {
    const s = stateRef.current!;
    const worked = s.results.length > 0 || s.success + s.miss > 0;
    Alert.alert(t('wo.exitTitle'), worked ? t('wo.exitBody') : t('wo.exitBodyEmpty'), [
      { text: t('wo.continue'), style: 'cancel' },
      ...(worked
        ? [{ text: t('wo.saveExit'), onPress: () => apply({ state: finishEarly(s, Date.now(), categoryOf), events: [] }) }]
        : []),
      {
        text: t('wo.discard'),
        style: 'destructive' as const,
        onPress: () => {
          finished.current = true;
          stopSpeech();
          router.back();
        },
      },
    ]);
  }

  const big = Math.min(width, height) < 380 ? 88 : landscape ? 120 : 112;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={['top', 'bottom', 'left', 'right']}>
      {/* Top bar */}
      <Row style={{ paddingHorizontal: space.lg, paddingTop: space.sm, justifyContent: 'space-between' }}>
        <Pressable accessibilityRole="button" accessibilityLabel={t('wo.exitTitle')} onPress={confirmExit} hitSlop={12} style={{ width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surface2 }}>
          <Icon name="close" color={colors.text} />
        </Pressable>
        <Txt v="bodyLg" bold>
          {t('wo.itemOf', { i: Math.min(state.index + 1, state.plan.items.length), n: state.plan.items.length })}
        </Txt>
        <Txt v="bodyLg" dim style={{ minWidth: 48, textAlign: 'right' }}>
          {mmss((now - state.startedAt) / 1000)}
        </Txt>
      </Row>
      <View style={{ paddingHorizontal: space.lg, marginTop: space.md }}>
        <ProgressBar value={progress(state)} color={phaseColor} height={6} />
      </View>

      <View style={{ flex: 1, flexDirection: landscape ? 'row' : 'column', padding: space.lg, gap: space.lg }}>
        {/* Timer block */}
        <View style={{ flex: 1, minHeight: 0, alignItems: 'center', justifyContent: 'center' }}>
          <View style={{ paddingHorizontal: 16, paddingVertical: 6, borderRadius: radius.pill, backgroundColor: phaseColor + '26' }}>
            <Txt v="title" color={phaseColor}>
              {paused ? t('wo.paused') : phaseLabel}
            </Txt>
          </View>
          <Txt v="h1" center style={{ marginTop: space.md }} numberOfLines={2}>
            {state.phase === 'rest' && nextItem ? t('wo.next', { drill: name(nextItem.drillId) }) : name(it.drillId)}
          </Txt>
          <Txt v="display" center style={{ fontSize: big, lineHeight: big * 1.05 }} color={paused ? colors.textDim : colors.text}>
            {left !== null ? mmss(left) : `${attempts}/${it.reps}`}
          </Txt>
          {state.phase === 'work' && left === null && (
            <Txt v="bodyLg" dim>
              {t('wo.repsHint')}
            </Txt>
          )}
          {state.phase === 'work' && left !== null && it.reps > 0 && (
            <Txt v="bodyLg" dim>
              {t('wo.repsTarget', { done: attempts, n: it.reps })}
            </Txt>
          )}
          {state.phase !== 'rest' && nextItem && (
            <Txt dim style={{ marginTop: space.sm }}>
              {t('wo.next', { drill: name(nextItem.drillId) })}
            </Txt>
          )}
        </View>

        {/* Counters. Portrait: size to content (flex:0 means a 0% basis on web, which let the controls cover them). */}
        {state.phase === 'work' && (
          <View style={[{ justifyContent: 'center', gap: space.sm }, landscape ? { flex: 1 } : { flexShrink: 0 }]}>
            <Row gap={space.md}>
              <CounterButton label={t('wo.success')} count={state.success} color={colors.success} icon="check" onPress={() => { haptic('light'); apply(record(stateRef.current!, 'success', Date.now(), categoryOf)); }} />
              <CounterButton label={t('wo.miss')} count={state.miss} color={colors.danger} icon="close" onPress={() => { haptic('light'); apply(record(stateRef.current!, 'miss', Date.now(), categoryOf)); }} />
            </Row>
            <Row style={{ justifyContent: 'center' }} gap={space.xl}>
              <Pressable accessibilityRole="button" onPress={() => apply({ state: undo(stateRef.current!, 'success'), events: [] })} hitSlop={8}>
                <Txt v="caption" dim>
                  {t('wo.undoSuccess')}
                </Txt>
              </Pressable>
              <Pressable accessibilityRole="button" onPress={() => apply({ state: undo(stateRef.current!, 'miss'), events: [] })} hitSlop={8}>
                <Txt v="caption" dim>
                  {t('wo.undoMiss')}
                </Txt>
              </Pressable>
            </Row>
          </View>
        )}
      </View>

      {/* Controls */}
      <Row style={{ padding: space.lg, paddingTop: 0 }} gap={space.md}>
        <Button
          title={paused ? t('wo.resume') : t('wo.pause')}
          icon={paused ? 'play' : 'pause'}
          variant="secondary"
          style={{ flex: 1, minHeight: 64 }}
          onPress={() => {
            const n = Date.now();
            if (paused) apply({ state: resume(stateRef.current!, n), events: [] });
            else {
              stopSpeech();
              apply({ state: pause(stateRef.current!, n), events: [] });
            }
          }}
        />
        <Button
          title={state.phase === 'work' ? (it.sec ? t('wo.skip') : t('wo.done')) : t('wo.skip')}
          icon="skip"
          style={{ flex: 1, minHeight: 64 }}
          onPress={() => apply(skip(stateRef.current!, Date.now(), categoryOf))}
        />
      </Row>
    </SafeAreaView>
  );
}

function CounterButton({ label, count, color, icon, onPress }: { label: string; count: number; color: string; icon: 'check' | 'close'; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${label}: ${count}`}
      onPress={onPress}
      style={({ pressed }) => ({
        flex: 1,
        minHeight: 120,
        borderRadius: radius.lg,
        backgroundColor: color + (pressed ? '55' : '22'),
        borderWidth: 2,
        borderColor: color,
        alignItems: 'center',
        justifyContent: 'center',
        gap: 4,
      })}
    >
      <Icon name={icon} color={color} size={30} strokeWidth={3} />
      <Txt v="hero" color={color}>
        {count}
      </Txt>
      <Txt bold color={color}>
        {label}
      </Txt>
    </Pressable>
  );
}
