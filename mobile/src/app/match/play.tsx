import { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View, useWindowDimensions, type LayoutChangeEvent } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { Icon, type IconName } from '@/components/Icon';
import { ScoreTable } from '@/components/ScoreTable';
import { Button, Num, Row, Txt, useHaptic } from '@/components/ui';
import { act, gamesToWin, openingCalls, undoLast, view, type BestOf, type Call, type MatchView, type Player } from '@/domain/match';
import { isRTL, t } from '@/lib/i18n';
import { mmss, uuid } from '@/lib/format';
import { forgetMatch, keepMatch, loadLiveMatch, saveLiveMatch, type SavedMatch } from '@/lib/matches';
import { say, stopSpeech } from '@/lib/speech';
import { afterPrefix, callsText } from '@/lib/umpire';
import { fonts, radius, space, useTheme } from '@/lib/theme';
import { useApp } from '@/providers/AppState';

/** A timeout lasts up to a minute (ITTF 3.4.4.3). */
const TIMEOUT_SEC = 60;

/** The clock, for the event handlers below (never read while drawing). */
const clock = () => Date.now();

/**
 * The umpire. The phone stands at the side of the table like an umpire's chair: the screen is
 * the table seen from there, each player's half holds their score, and a tap on a half gives
 * that player the point. The rules (who serves, when ends change, when a game or the match is
 * over) live in domain/match.ts; this screen draws the state and speaks the calls.
 */
export default function MatchPlay() {
  // The screen stays on for the whole match.
  useEffect(() => {
    const tag = 'match';
    activateKeepAwakeAsync(tag).catch(() => {});
    return () => {
      try {
        Promise.resolve(deactivateKeepAwake(tag)).catch(() => {});
      } catch {}
    };
  }, []);

  const params = useLocalSearchParams<{ a?: string; b?: string; bestOf?: string; first?: string; resume?: string }>();
  const { colors } = useTheme();
  const { settings, updateSettings } = useApp();
  const haptic = useHaptic();
  const { width, height } = useWindowDimensions();
  const landscape = width > height;
  const [m, setM] = useState<SavedMatch | null>(null);
  const [line, setLine] = useState('');
  const [flip, setFlip] = useState(false);
  const [pause, setPause] = useState<{ p: Player; until: number } | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [box, setBox] = useState({ w: 0, h: 0 });
  const voice = settings.umpireVoice;
  const locale = settings.locale;

  // Read inside timers and async work, so they always see the current values.
  const live = useRef({ voice, locale, haptic });
  useEffect(() => {
    live.current = { voice, locale, haptic };
  });

  const speak = useCallback((calls: Call[], names: [string, string]) => {
    if (!calls.length) return;
    const { spoken, shown } = callsText(calls, names);
    setLine(shown);
    say(spoken, live.current.locale, live.current.voice);
  }, []);

  // Pick up the open match, or start the one set up on the previous screen.
  useEffect(() => {
    let alive = true;
    (async () => {
      let match = params.resume ? await loadLiveMatch() : null;
      if (match?.endedAt) match = null;
      if (!match) {
        if (params.resume) {
          router.back();
          return;
        }
        const n = Number(params.bestOf);
        const bestOf: BestOf = n === 3 || n === 7 ? n : 5;
        match = {
          id: uuid(),
          config: { names: [params.a || t('match.nameA'), params.b || t('match.nameB')], bestOf, firstServer: params.first === '1' ? 1 : 0 },
          actions: [],
          startedAt: new Date().toISOString(),
          endedAt: null,
        };
        saveLiveMatch(match);
      }
      if (!alive) return;
      setM(match);
      speak(openingCalls(view(match.config, match.actions)), match.config.names);
    })();
    return () => {
      alive = false;
      stopSpeech();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // The timeout clock.
  useEffect(() => {
    if (!pause) return;
    const id = setInterval(() => {
      const n = Date.now();
      setNow(n);
      if (n >= pause.until) {
        setPause(null);
        live.current.haptic('warning');
        setLine(t('match.say.timeoutEnd'));
        say(t('match.say.timeoutEnd'), live.current.locale, live.current.voice);
      }
    }, 250);
    return () => clearInterval(id);
  }, [pause]);

  const commit = useCallback(
    (next: SavedMatch, calls: Call[]) => {
      setM(next);
      if (next.endedAt) {
        saveLiveMatch(null);
        keepMatch(next);
      } else saveLiveMatch(next);
      speak(calls, next.config.names);
    },
    [speak],
  );

  if (!m) return <View style={{ flex: 1, backgroundColor: colors.bg }} />;

  const v = view(m.config, m.actions);
  const names = m.config.names;
  const need = gamesToWin(m.config.bestOf);
  // Start side first. The halves trade places when the players change ends.
  const order: [Player, Player] = v.swapped !== flip ? [1, 0] : [0, 1];
  const last = m.actions[m.actions.length - 1];

  function point(p: Player) {
    const r = act(m!.config, m!.actions, { kind: 'point', p });
    if (r.actions === m!.actions) return;
    const after = view(m!.config, r.actions);
    haptic(after.winner !== null ? 'success' : after.game !== v.game ? 'medium' : 'light');
    commit({ ...m!, actions: r.actions, endedAt: after.winner !== null ? new Date().toISOString() : null }, r.calls);
  }

  function timeout(p: Player) {
    const r = act(m!.config, m!.actions, { kind: 'timeout', p });
    if (r.actions === m!.actions) return;
    haptic('medium');
    commit({ ...m!, actions: r.actions }, r.calls);
    const n = clock();
    setPause({ p, until: n + TIMEOUT_SEC * 1000 });
    setNow(n);
  }

  function undo() {
    if (!last) return;
    const actions = undoLast(m!.actions);
    if (m!.endedAt) forgetMatch(m!.id);
    if (last.kind === 'timeout') setPause(null);
    const back = view(m!.config, actions);
    haptic('light');
    // The umpire corrects the score, the server's points first.
    commit({ ...m!, actions, endedAt: null }, [{ type: 'score', server: back.score[back.server], receiver: back.score[back.server === 0 ? 1 : 0] }]);
  }

  function rematch() {
    setFlip(false);
    setPause(null);
    const next: SavedMatch = {
      id: uuid(),
      config: { ...m!.config, firstServer: m!.config.firstServer === 0 ? 1 : 0 },
      actions: [],
      startedAt: new Date().toISOString(),
      endedAt: null,
    };
    commit(next, openingCalls(view(next.config, [])));
  }

  function toggleVoice() {
    if (voice) stopSpeech();
    updateSettings({ umpireVoice: !voice });
  }

  const onTable = (e: LayoutChangeEvent) => {
    const { width: w, height: h } = e.nativeEvent.layout;
    if (Math.abs(w - box.w) > 1 || Math.abs(h - box.h) > 1) setBox({ w, h });
  };
  // Two digits fill most of a half; the rows above and below the number keep their room.
  const halfW = ((box.w || (landscape ? width - 300 : width) - space.lg * 2) - 20) / 2;
  const scoreSize = Math.round(Math.max(64, Math.min(halfW / 1.18, ((box.h || 420) - 150) * 0.9, 230)));

  const top = (
    <Row style={{ paddingHorizontal: space.lg, paddingTop: space.sm, justifyContent: 'space-between' }}>
      <RoundButton icon="close" label={t('common.close')} onPress={() => router.back()} />
      <View style={{ alignItems: 'center', flex: 1 }}>
        <Txt v="title" style={{ fontSize: 18, lineHeight: 22 }}>
          {v.winner !== null ? t('match.title') : t('match.gameHeader', { n: v.game })}
        </Txt>
        <Txt v="caption" dim>
          {t('match.toWin', { k: need })}
        </Txt>
      </View>
      <RoundButton icon="volume" label={voice ? t('match.voiceOn') : t('match.voiceOff')} on={voice} onPress={toggleVoice} />
    </Row>
  );

  if (v.winner !== null) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={['top', 'bottom', 'left', 'right']}>
        {top}
        <Result m={m} v={v} onRematch={rematch} onUndo={undo} />
      </SafeAreaView>
    );
  }

  // Finished games, written as they sit on the table: the left half's points on the left.
  const leftFirst: [Player, Player] = isRTL() ? [order[1], order[0]] : order;

  const tableArea = (
    <View style={{ flex: 1, paddingHorizontal: space.lg, paddingTop: space.lg + 4, paddingBottom: space.md + 4 }}>
      <View style={{ flex: 1 }} onLayout={onTable}>
        <ScoreTable style={{ flex: 1 }}>
          {order.map((p) => (
            <Half key={p} p={p} v={v} name={names[p]} need={need} size={scoreSize} onPress={() => point(p)} />
          ))}
        </ScoreTable>
        {pause && (
          <View style={{ ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center', borderRadius: radius.lg + 4, backgroundColor: colors.overlay }}>
            <View style={{ backgroundColor: colors.surface, borderRadius: radius.lg, padding: space.xl, alignItems: 'center', gap: space.sm, minWidth: 240 }}>
              <Txt v="title" center>
                {t('match.timeoutFor', { name: afterPrefix(names[pause.p]) })}
              </Txt>
              <Num size={64} style={{ fontFamily: fonts.numHeavy }}>
                {mmss(Math.max(0, Math.ceil((pause.until - now) / 1000)))}
              </Num>
              <Button
                title={t('match.timeoutBack')}
                icon="play"
                onPress={() => {
                  stopSpeech();
                  setPause(null);
                }}
              />
            </View>
          </View>
        )}
      </View>
    </View>
  );

  const controls = (
    <>
      {/* Each player's timeout, under their half (beside the table when the phone lies sideways, with the name) */}
      <Row style={{ paddingHorizontal: space.lg }} gap={space.md}>
        {order.map((p) => (
          <Pressable
            key={p}
            accessibilityRole="button"
            accessibilityState={{ disabled: v.timeouts[p] }}
            accessibilityLabel={`${v.timeouts[p] ? t('match.timeoutUsed') : t('match.timeout')}: ${names[p]}`}
            disabled={v.timeouts[p]}
            onPress={() => timeout(p)}
            style={({ pressed }) => ({ flex: 1, minHeight: 44, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.5 : 1 })}
          >
            <Row gap={6}>
              <Icon name="clock" size={16} color={v.timeouts[p] ? colors.textFaint : colors.accent} strokeWidth={2} />
              <Txt v="caption" numberOfLines={1} color={v.timeouts[p] ? colors.textFaint : colors.accent} style={{ fontFamily: fonts.bold, fontSize: 14, flexShrink: 1 }}>
                {`${v.timeouts[p] ? t('match.timeoutUsed') : t('match.timeout')}${landscape ? `: ${names[p]}` : ''}`}
              </Txt>
            </Row>
          </Pressable>
        ))}
      </Row>

      {/* What the umpire just said, for when the sound is off */}
      <View accessibilityLiveRegion="polite" style={{ minHeight: 56, paddingHorizontal: space.lg, alignItems: 'center', justifyContent: 'center' }}>
        <Txt v="bodyLg" center numberOfLines={landscape ? 3 : 2} style={{ fontFamily: fonts.bold }}>
          {line}
        </Txt>
        {m.actions.length === 0 ? (
          <Txt v="caption" dim center>
            {t('match.hint')}
          </Txt>
        ) : null}
      </View>

      {v.done.length > 0 && (
        <Row style={{ justifyContent: 'center', flexWrap: 'wrap', paddingHorizontal: space.lg, marginBottom: space.sm }} gap={6}>
          {v.done.map((g, i) => (
            <View key={i} style={{ paddingHorizontal: 10, paddingVertical: 3, borderRadius: radius.pill, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border }}>
              <Num size={15} color={colors.textDim} style={{ lineHeight: 19, fontFamily: fonts.bold }}>
                {`${g[leftFirst[0]]} : ${g[leftFirst[1]]}`}
              </Num>
            </View>
          ))}
        </Row>
      )}

      <View style={{ flexDirection: landscape ? 'column' : 'row', padding: space.lg, paddingTop: space.sm, gap: landscape ? space.sm : space.md }}>
        <Button
          title={last?.kind === 'timeout' ? t('match.undoTimeout') : t('match.undo')}
          icon="undo"
          variant="secondary"
          size={landscape ? 'md' : 'lg'}
          disabled={!last}
          style={landscape ? undefined : { flex: 1 }}
          onPress={undo}
        />
        <Button title={t('match.swap')} icon="refresh" variant="secondary" size={landscape ? 'md' : 'lg'} style={landscape ? undefined : { flex: 1 }} onPress={() => setFlip(!flip)} />
      </View>
    </>
  );

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={['top', 'bottom', 'left', 'right']}>
      {top}
      {landscape ? (
        // Sideways: the table takes the width, everything else stands beside it.
        <View style={{ flex: 1, flexDirection: 'row' }}>
          {tableArea}
          <View style={{ width: 300, justifyContent: 'center' }}>{controls}</View>
        </View>
      ) : (
        <>
          {tableArea}
          {controls}
        </>
      )}
    </SafeAreaView>
  );
}

/** One player's half of the table: name, games won, the score, and the ball when serving. */
function Half({ p, v, name, need, size, onPress }: { p: Player; v: MatchView; name: string; need: number; size: number; onPress: () => void }) {
  const { colors } = useTheme();
  const serving = v.server === p;
  const status = v.matchPoint === p ? t('match.matchPoint') : v.gamePoint === p ? t('match.gamePoint') : null;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${name}, ${v.score[p]}. ${t('match.gamesWon', { n: v.games[p] })}${serving ? `. ${t('match.serve')}` : ''}`}
      accessibilityHint={t('match.hint')}
      onPress={onPress}
      style={({ pressed }) => ({ flex: 1, alignItems: 'center', paddingTop: space.md, paddingBottom: space.sm, paddingHorizontal: space.md, borderRadius: radius.lg - 4, backgroundColor: pressed ? colors.tableEdge : 'transparent' })}
    >
      <Txt v="title" color={colors.white} center numberOfLines={1} style={{ fontFamily: fonts.bold, alignSelf: 'stretch' }}>
        {name}
      </Txt>
      {/* games won, one disc per game needed */}
      <Row gap={6} style={{ marginTop: 6 }}>
        {Array.from({ length: need }, (_, i) => (
          <View key={i} style={{ width: 11, height: 11, borderRadius: 6, borderWidth: 1.5, borderColor: colors.white, backgroundColor: i < v.games[p] ? colors.white : 'transparent', opacity: i < v.games[p] ? 1 : 0.55 }} />
        ))}
      </Row>
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <Num size={size} color={colors.white} style={{ fontFamily: fonts.numHeavy, lineHeight: size * 1.08 }}>
          {v.score[p]}
        </Num>
      </View>
      <View style={{ minHeight: 60, alignItems: 'center', justifyContent: 'flex-end', gap: 6 }}>
        {status ? (
          <View style={{ paddingHorizontal: 10, paddingVertical: 2, borderRadius: radius.pill, backgroundColor: colors.white }}>
            <Txt v="caption" color={colors.table} style={{ fontFamily: fonts.heavy }}>
              {status}
            </Txt>
          </View>
        ) : null}
        {serving ? (
          <Row gap={6}>
            <View style={{ width: 16, height: 16, borderRadius: 8, backgroundColor: colors.ball, borderWidth: 2, borderColor: colors.white }} />
            <Txt v="caption" color={colors.white} style={{ fontFamily: fonts.bold, fontSize: 14 }}>
              {v.serve === 0 ? t('match.serveOne') : t('match.serve')}
            </Txt>
            {v.serve !== 0 ? (
              <View accessible accessibilityLabel={t('match.serveOf', { i: v.serve })} style={{ flexDirection: 'row', gap: 4 }}>
                {[1, 2].map((i) => (
                  <View key={i} style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: colors.white, opacity: i <= v.serve ? 1 : 0.35 }} />
                ))}
              </View>
            ) : null}
          </Row>
        ) : null}
      </View>
    </Pressable>
  );
}

/** The end of the match: who took it, the games on the same table, every game's score. */
function Result({ m, v, onRematch, onUndo }: { m: SavedMatch; v: MatchView; onRematch: () => void; onUndo: () => void }) {
  const { colors } = useTheme();
  const w = v.winner!;
  // The winner on the start side.
  const order: [Player, Player] = w === 0 ? [0, 1] : [1, 0];
  const names = m.config.names;
  return (
    <>
      <ScrollView contentContainerStyle={{ padding: space.lg, paddingTop: space.xl, gap: space.lg }} showsVerticalScrollIndicator={false}>
        <View style={{ alignItems: 'center', gap: space.sm }}>
          <Icon name="trophy" size={40} color={colors.gold} strokeWidth={1.8} />
          <Txt v="h1" center>
            {t('match.wonBy', { name: afterPrefix(names[w]) })}
          </Txt>
        </View>
        <ScoreTable compact style={{ height: 150, marginVertical: space.sm }}>
          {order.map((p) => (
            <View key={p} style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: space.sm }}>
              <Txt color={colors.white} center numberOfLines={1} style={{ fontFamily: fonts.bold, alignSelf: 'stretch' }}>
                {names[p]}
              </Txt>
              <Num size={72} color={colors.white} style={{ fontFamily: fonts.numHeavy, lineHeight: 78 }}>
                {v.games[p]}
              </Num>
            </View>
          ))}
        </ScoreTable>
        <View style={{ backgroundColor: colors.surface, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, paddingHorizontal: space.lg }}>
          {v.done.map((g, i) => {
            const gw: Player = g[0] > g[1] ? 0 : 1;
            return (
              <Row key={i} style={{ justifyContent: 'space-between', minHeight: 48, borderTopWidth: i ? 1 : 0, borderTopColor: colors.border }}>
                <Txt dim>{t('match.gameHeader', { n: i + 1 })}</Txt>
                <Row gap={space.sm}>
                  <Txt style={{ fontFamily: fonts.semibold }} numberOfLines={1}>
                    {names[gw]}
                  </Txt>
                  <Num size={18} style={{ lineHeight: 24, fontFamily: fonts.heavy }}>
                    {`${g[gw]} : ${g[gw === 0 ? 1 : 0]}`}
                  </Num>
                </Row>
              </Row>
            );
          })}
        </View>
      </ScrollView>
      <View style={{ padding: space.lg, paddingTop: space.sm, gap: space.sm }}>
        <Button title={t('match.rematch')} icon="refresh" onPress={onRematch} />
        <Row gap={space.md}>
          <Button title={t('match.undo')} icon="undo" variant="ghost" size="md" style={{ flex: 1 }} onPress={onUndo} />
          <Button title={t('match.done')} variant="secondary" size="md" style={{ flex: 1 }} onPress={() => router.back()} />
        </Row>
      </View>
    </>
  );
}

function RoundButton({ icon, label, onPress, on }: { icon: IconName; label: string; onPress: () => void; on?: boolean }) {
  const { colors } = useTheme();
  const toggle = on !== undefined;
  return (
    <Pressable
      accessibilityRole={toggle ? 'switch' : 'button'}
      accessibilityState={toggle ? { checked: on } : undefined}
      accessibilityLabel={label}
      onPress={onPress}
      hitSlop={10}
      style={({ pressed }) => ({
        width: 44,
        height: 44,
        borderRadius: 22,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: toggle && on ? colors.accentSoft : colors.surface2,
        opacity: pressed ? 0.6 : 1,
      })}
    >
      <Icon name={icon} size={20} color={toggle ? (on ? colors.accent : colors.textFaint) : colors.text} strokeWidth={2.2} />
      {toggle && !on ? (
        // a slash across the speaker when the calls are off
        <View pointerEvents="none" style={{ position: 'absolute', width: 24, height: 2, borderRadius: 1, backgroundColor: colors.textFaint, transform: [{ rotate: '-45deg' }] }} />
      ) : null}
    </Pressable>
  );
}
