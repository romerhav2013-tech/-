import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, BackHandler, Pressable, View, useWindowDimensions } from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { Icon } from '@/components/Icon';
import { Button, Num, Row, Txt, useHaptic } from '@/components/ui';
import { Ring } from '@/components/brand';
import {
  createEngine,
  currentItem,
  elapsedMs,
  finishEarly,
  pause,
  phaseDuration,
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
import { fonts, radius, space, useTheme } from '@/lib/theme';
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

  const confirmExit = useCallback(() => {
    const s = stateRef.current;
    if (!s) return;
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
  }, [apply, categoryOf]);

  // Android's back button and gesture ask before leaving, like the close button.
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (finished.current || !stateRef.current) return false;
      confirmExit();
      return true;
    });
    return () => sub.remove();
  }, [confirmExit]);

  if (!state) return <View style={{ flex: 1, backgroundColor: colors.bg }} />;

  const it = currentItem(state)!;
  const left = remainingSec(state, now);
  const paused = state.pausedAt !== null;
  // The ball's orange while playing, the table's blue while resting, neutral while getting ready.
  const phaseColor = state.phase === 'work' ? colors.live : state.phase === 'rest' ? colors.rest : colors.accent;
  const phaseLabel = state.phase === 'prep' ? t('wo.prep') : state.phase === 'rest' ? t('wo.rest') : t('wo.work');
  const nextItem = state.plan.items[state.index + 1];
  const attempts = state.success + state.miss;

  const dur = phaseDuration(state);
  const ringValue = dur ? 1 - elapsedMs(state, now) / 1000 / dur : it.reps ? attempts / it.reps : 0;
  const ring = Math.round(landscape ? Math.min(height * 0.62, 300) : Math.min(width - space.xl * 2, height * (state.phase === 'work' ? 0.34 : 0.44), 330));
  const timerText = left !== null ? mmss(left) : `${attempts}/${it.reps}`;
  const timerSize = Math.max(88, Math.round(ring * (timerText.length > 5 ? 0.26 : 0.32)));
  const total = state.plan.items.length;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={['top', 'bottom', 'left', 'right']}>

      {/* Top bar */}
      <Row style={{ paddingHorizontal: space.lg, paddingTop: space.sm, justifyContent: 'space-between' }}>
        <Pressable accessibilityRole="button" accessibilityLabel={t('wo.exitTitle')} onPress={confirmExit} hitSlop={12} style={({ pressed }) => ({ width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surface2, opacity: pressed ? 0.6 : 1 })}>
          <Icon name="close" color={colors.text} size={20} strokeWidth={2.2} />
        </Pressable>
        <View accessible accessibilityLabel={t('wo.itemOf', { i: Math.min(state.index + 1, total), n: total })} style={{ alignItems: 'center' }}>
          <Num size={22}>{`${Math.min(state.index + 1, total)}/${total}`}</Num>
        </View>
        <View style={{ minWidth: 44, alignItems: 'flex-end' }}>
          <Num size={22} color={colors.textDim}>
            {mmss((now - state.startedAt) / 1000)}
          </Num>
        </View>
      </Row>
      {/* One segment per drill */}
      <View style={{ flexDirection: 'row', gap: 4, paddingHorizontal: space.lg, marginTop: space.md }}>
        {state.plan.items.map((_, i) => {
          const fill = i < state.index ? 1 : i > state.index ? 0 : state.phase === 'rest' ? 1 : state.phase === 'work' ? Math.max(0.04, dur ? 1 - ringValue : ringValue) : 0;
          return (
            <View key={i} style={{ flex: 1, height: 4, borderRadius: 2, backgroundColor: colors.surface3, overflow: 'hidden' }}>
              <View style={{ width: `${Math.round(Math.min(1, fill) * 100)}%`, height: 4, backgroundColor: i < state.index ? colors.accent : phaseColor }} />
            </View>
          );
        })}
      </View>

      <View style={{ flex: 1, flexDirection: landscape ? 'row' : 'column', padding: space.lg, gap: space.lg }}>
        {/* Timer block */}
        <View style={{ flex: 1, minHeight: 0, alignItems: 'center', justifyContent: 'center' }}>
          <Txt v="title" color={paused ? colors.textDim : phaseColor} style={{ fontSize: 16, lineHeight: 20 }}>
            {paused ? t('wo.paused') : phaseLabel}
          </Txt>
          <Txt v="h1" center style={{ marginTop: 2, marginBottom: space.md, fontSize: 40, lineHeight: 46 }} numberOfLines={2}>
            {state.phase === 'rest' && nextItem ? t('wo.next', { drill: name(nextItem.drillId) }) : name(it.drillId)}
          </Txt>
          <Ring value={ringValue} size={ring} stroke={Math.max(8, ring * 0.035)} color={paused ? colors.textFaint : phaseColor} track={colors.surface2}>
            <Num size={timerSize} color={paused ? colors.textDim : colors.text}>
              {timerText}
            </Num>
            {state.phase === 'work' && left === null && (
              <Txt v="caption" dim>
                {t('wo.repsHint')}
              </Txt>
            )}
            {state.phase === 'work' && left !== null && it.reps > 0 && (
              <Txt v="caption" dim>
                {t('wo.repsTarget', { done: attempts, n: it.reps })}
              </Txt>
            )}
          </Ring>
          {state.phase !== 'rest' && nextItem && (
            <Txt v="caption" dim style={{ marginTop: space.md }}>
              {t('wo.next', { drill: name(nextItem.drillId) })}
            </Txt>
          )}
        </View>

        {/* Counters. Portrait: size to content (flex:0 means a 0% basis on web, which let the controls cover them). */}
        {state.phase === 'work' && (
          <View style={[{ justifyContent: 'center', gap: space.sm }, landscape ? { flex: 1 } : { flexShrink: 0 }]}>
            <Row gap={space.md}>
              <CounterButton label={t('wo.success')} count={state.success} color={colors.success} edge={colors.successEdge} icon="check" onPress={() => { haptic('light'); apply(record(stateRef.current!, 'success', Date.now(), categoryOf)); }} />
              <CounterButton label={t('wo.miss')} count={state.miss} color={colors.danger} edge={colors.dangerEdge} icon="close" onPress={() => { haptic('light'); apply(record(stateRef.current!, 'miss', Date.now(), categoryOf)); }} />
            </Row>
            <Row style={{ justifyContent: 'center' }} gap={space.xl}>
              <Pressable accessibilityRole="button" onPress={() => apply({ state: undo(stateRef.current!, 'success'), events: [] })} hitSlop={8} style={({ pressed }) => ({ minHeight: 40, justifyContent: 'center', opacity: pressed ? 0.5 : 1 })}>
                <Row gap={4}>
                  <Icon name="undo" size={14} color={colors.textDim} />
                  <Txt v="caption" dim>
                    {t('wo.undoSuccess')}
                  </Txt>
                </Row>
              </Pressable>
              <Pressable accessibilityRole="button" onPress={() => apply({ state: undo(stateRef.current!, 'miss'), events: [] })} hitSlop={8} style={({ pressed }) => ({ minHeight: 40, justifyContent: 'center', opacity: pressed ? 0.5 : 1 })}>
                <Row gap={4}>
                  <Icon name="undo" size={14} color={colors.textDim} />
                  <Txt v="caption" dim>
                    {t('wo.undoMiss')}
                  </Txt>
                </Row>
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
          size="xl"
          style={{ flex: 1 }}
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
          variant={state.phase === 'rest' ? 'court' : 'primary'}
          size="xl"
          style={{ flex: 1 }}
          onPress={() => apply(skip(stateRef.current!, Date.now(), categoryOf))}
        />
      </Row>
    </SafeAreaView>
  );
}

function CounterButton({ label, count, color, edge, icon, onPress }: { label: string; count: number; color: string; edge: string; icon: 'check' | 'close'; onPress: () => void }) {
  const { colors } = useTheme();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`${label}: ${count}`} onPress={onPress} style={{ flex: 1 }}>
      {({ pressed }) => (
        <View style={{ borderRadius: radius.lg, opacity: pressed ? 0.75 : 1 }}>
          <View style={{ minHeight: 112, borderRadius: radius.lg, backgroundColor: color, borderWidth: 1, borderColor: edge, alignItems: 'center', justifyContent: 'center', gap: 2 }}>
            <Row gap={8}>
              <Icon name={icon} color={colors.white} size={24} strokeWidth={3} />
              <Num size={56} color={colors.white}>
                {count}
              </Num>
            </Row>
            <Txt v="bodyLg" color={colors.white} style={{ fontFamily: fonts.semibold }}>
              {label}
            </Txt>
          </View>
        </View>
      )}
    </Pressable>
  );
}
