import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, BackHandler, Pressable, View, useWindowDimensions } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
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
import { nextCue, type Cue } from '@/domain/drills/cues';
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
  const insets = useSafeAreaInsets();
  const { pendingPlan, settings, addSession } = useApp();
  const { nameOf, categoryOf, getDrill } = useSubscription();
  const haptic = useHaptic();
  const [state, setState] = useState<EngineState | null>(null);
  const stateRef = useRef<EngineState | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const nextRhythmBeep = useRef(0);
  const finished = useRef(false);
  const [cue, setCue] = useState<{ step: Cue; until: number } | null>(null);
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
            const step = nextCue(it.drillId);
            setCue(step && { step, until: n + CUE_MS });
          }
          nextRhythmBeep.current = n + 2000 + Math.random() * 1000;
        }
      } else {
        nextRhythmBeep.current = 0;
        setCue(null);
      }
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
  // Only while this screen is in front, so Back also closes a drill page opened from here.
  useFocusEffect(
    useCallback(() => {
      const sub = BackHandler.addEventListener('hardwareBackPress', () => {
        if (finished.current || !stateRef.current) return false;
        confirmExit();
        return true;
      });
      return () => sub.remove();
    }, [confirmExit]),
  );

  /** Pause and open the drill's instructions; the workout waits, paused, for the way back. */
  const showHow = (id: string) => {
    const s = stateRef.current;
    if (!s) return;
    stopSpeech();
    if (s.pausedAt === null) apply({ state: pause(s, Date.now()), events: [] });
    router.push({ pathname: '/drill/[id]', params: { id, inWorkout: '1' } });
  };

  if (!state) return <View style={{ flex: 1, backgroundColor: colors.bg }} />;

  const it = currentItem(state)!;
  const left = remainingSec(state, now);
  const paused = state.pausedAt !== null;
  // The ball's orange while playing, the table's blue while resting, neutral while getting ready.
  const phaseColor = state.phase === 'work' ? colors.live : state.phase === 'rest' ? colors.rest : colors.accent;
  const phaseLabel = state.phase === 'prep' ? t('wo.prep') : state.phase === 'rest' ? t('wo.rest') : t('wo.work');
  const nextItem = state.plan.items[state.index + 1];
  const attempts = state.success + state.miss;
  // While resting, the drill to read about is the next one.
  const shownId = state.phase === 'rest' && nextItem ? nextItem.drillId : it.drillId;
  const shownDrill = getDrill(shownId);

  const dur = phaseDuration(state);
  const ringValue = dur ? 1 - elapsedMs(state, now) / 1000 / dur : it.reps ? attempts / it.reps : 0;
  const working = state.phase === 'work';
  // What the screen has left for the drill and its timer, after the top bar and the two buttons.
  const room = height - insets.top - insets.bottom - 64 - 96 - space.lg * 2;
  const short = room < (landscape ? 260 : 600);
  // Everything beside the ring has a known height, so the ring takes the rest and nothing overlaps.
  const besideRing = (short ? 22 + 68 : 22 + 100) + (landscape && working ? 0 : 60) + (nextItem && state.phase !== 'rest' ? 32 : 0) + (landscape || !working ? 0 : short ? 196 : 228);
  const ring = Math.round(Math.max(96, Math.min(room - besideRing, landscape ? 300 : width - space.xl * 2, height * (working ? 0.34 : 0.44), 330)));
  const bare = ring < 200;
  const timerText = left !== null ? mmss(left) : `${attempts}/${it.reps}`;
  const timerSize = Math.round(Math.max(Math.min(88, ring * 0.38), ring * (timerText.length > 5 ? 0.26 : 0.32)));
  const total = state.plan.items.length;

  const howButton = shownDrill ? (
      <Pressable
        accessibilityRole="button"
        onPress={() => showHow(shownId)}
        hitSlop={6}
        style={({ pressed }) => ({
          minHeight: 40,
          justifyContent: 'center',
          paddingHorizontal: space.lg,
          marginBottom: short ? space.sm : space.md,
          alignSelf: 'center',
          borderRadius: radius.pill,
          borderWidth: 1.5,
          borderColor: colors.accent,
          opacity: pressed ? 0.6 : 1,
        })}
      >
        <Txt color={colors.accent} style={{ fontFamily: fonts.bold, fontSize: 15, lineHeight: 20 }}>
          {t('wo.how')}
        </Txt>
      </Pressable>
  ) : null;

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
          <Txt v="h1" center style={{ marginTop: 2, marginBottom: space.sm, fontSize: short ? 27 : 40, lineHeight: short ? 33 : 46 }} numberOfLines={2}>
            {state.phase === 'rest' && nextItem ? t('wo.next', { drill: name(nextItem.drillId) }) : name(it.drillId)}
          </Txt>
          {landscape && working ? null : howButton}
          {bare ? (
            // No room for a readable ring: the number alone, large. The line at the top shows the progress.
            <Row gap={space.md} style={{ justifyContent: 'center', height: 100 }}>
              <Num size={88} color={paused ? colors.textDim : colors.text}>
                {timerText}
              </Num>
              {cue && !paused ? <View style={{ width: 72, alignItems: 'center' }}>{now < cue.until ? <Direction cue={cue.step} color={phaseColor} size={72} /> : null}</View> : null}
            </Row>
          ) : (
            <Ring value={ringValue} size={ring} stroke={Math.max(8, ring * 0.035)} color={paused ? colors.textFaint : phaseColor} track={colors.surface2}>
              <Num size={timerSize} color={paused ? colors.textDim : colors.text}>
                {timerText}
              </Num>
              {cue && !paused ? (
                // The place is kept between cues, so the timer does not jump.
                <View style={{ height: arrowSize(ring) }}>{now < cue.until ? <Direction cue={cue.step} color={phaseColor} size={arrowSize(ring)} /> : null}</View>
              ) : null}
              {working && left === null && (
                <Txt v="caption" dim center>
                  {t('wo.repsHint')}
                </Txt>
              )}
              {working && left !== null && it.reps > 0 && (
                <Txt v="caption" dim center>
                  {t('wo.repsTarget', { done: attempts, n: it.reps })}
                </Txt>
              )}
            </Ring>
          )}
          {state.phase !== 'rest' && nextItem && (
            <Txt v="caption" dim style={{ marginTop: space.md }}>
              {t('wo.next', { drill: name(nextItem.drillId) })}
            </Txt>
          )}
        </View>

        {/* Counters. Portrait: size to content (flex:0 means a 0% basis on web, which let the controls cover them). */}
        {state.phase === 'work' && (
          <View style={[{ justifyContent: 'center', gap: space.sm }, landscape ? { flex: 1 } : { flexShrink: 0 }]}>
            {landscape ? howButton : null}
            {shownDrill?.success && !(landscape && short) ? (
              <Txt v="caption" dim center numberOfLines={2}>
                {t('wo.successIs', { rule: L(shownDrill.success) })}
              </Txt>
            ) : null}
            <Row gap={space.md}>
              <CounterButton label={t('wo.success')} count={state.success} color={colors.success} edge={colors.successEdge} icon="check" low={short} onPress={() => { haptic('light'); apply(record(stateRef.current!, 'success', Date.now(), categoryOf)); }} />
              <CounterButton label={t('wo.miss')} count={state.miss} color={colors.danger} edge={colors.dangerEdge} icon="close" low={short} onPress={() => { haptic('light'); apply(record(stateRef.current!, 'miss', Date.now(), categoryOf)); }} />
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

/** How long an arrow stays: gone before the next beep, so the same side twice still reads as two cues. */
const CUE_MS = 1300;
const arrowSize = (ring: number) => Math.round(Math.min(96, ring * 0.32));

/** Which way to step on this beep. Real left and right, so it is not mirrored in Hebrew. */
function Direction({ cue, color, size }: { cue: Cue; color: string; size: number }) {
  const label = t(cue.dir === 0 ? 'wo.cueCenter' : cue.dir < 0 ? 'wo.cueLeft' : 'wo.cueRight');
  if (cue.dir === 0) {
    return <View accessible accessibilityLabel={label} style={{ width: size * 0.6, height: size * 0.6, marginVertical: size * 0.2, borderRadius: size * 0.3, borderWidth: 6, borderColor: color }} />;
  }
  const arrow = (k: number) => (
    <View key={k} style={{ marginHorizontal: -size / 4, transform: [{ rotate: cue.dir < 0 ? '90deg' : '-90deg' }] }}>
      <Icon name="chevronDown" size={size} color={color} strokeWidth={3.4} />
    </View>
  );
  return (
    <View accessible accessibilityLabel={label} style={{ flexDirection: 'row' }}>
      {arrow(0)}
      {cue.far ? arrow(1) : null}
    </View>
  );
}

function CounterButton({ label, count, color, edge, icon, low, onPress }: { label: string; count: number; color: string; edge: string; icon: 'check' | 'close'; low: boolean; onPress: () => void }) {
  const { colors } = useTheme();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`${label}: ${count}`} onPress={onPress} style={{ flex: 1 }}>
      {({ pressed }) => (
        <View style={{ borderRadius: radius.lg, opacity: pressed ? 0.75 : 1 }}>
          <View style={{ minHeight: low ? 84 : 112, borderRadius: radius.lg, backgroundColor: color, borderWidth: 1, borderColor: edge, alignItems: 'center', justifyContent: 'center', gap: 2 }}>
            <Row gap={8}>
              <Icon name={icon} color={colors.white} size={24} strokeWidth={3} />
              <Num size={low ? 40 : 56} color={colors.white}>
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
