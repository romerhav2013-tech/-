import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import Svg, { Circle, G, Line, Polygon, Polyline, Rect, Text as SvgText } from 'react-native-svg';
import type { AnimSpec, Caption, Kind } from '@/domain/drills/anim';
import { frameAt, keyMoments } from '@/domain/drills/anim';
import { myKinds, stepsFor, type Step } from '@/domain/drills/explain';
import {
  buildScene,
  cameraFor,
  L_BEHIND_NET,
  L_FLOOR,
  L_FRONT,
  L_UNDER,
  makeCamera,
  PALETTE_DARK,
  PALETTE_LIGHT,
  staticScene,
  VIEW_SIZE,
  VIEWS,
  type Prim,
  type ViewId,
} from '@/domain/drills/rig';
import { t, type TKey } from '@/lib/i18n';
import { fonts, radius, space, useTheme } from '@/lib/theme';
import { Icon } from './Icon';
import { Chip, Row, Segmented, Txt } from './ui';

/** Start a little before 0 so a serve begins with the ball in the hand. */
const START = -1.0;
/** Playback speed at the moment of contact (mine / the partner's) when "slow at hit" is on. */
const SLOW_ME = 0.2;
const SLOW_OPP = 0.45;

/**
 * Animation clock that runs only while the screen is visible and playing. `rate(t)` gives the
 * playback speed at sim time t, so the demo can slow down around each hit.
 */
function useClock(playing: boolean, rate: (t: number) => number, resetKey: unknown) {
  const [time, setTime] = useState(START);
  const [focused, setFocused] = useState(true);
  useFocusEffect(
    useCallback(() => {
      setFocused(true);
      return () => setFocused(false);
    }, []),
  );
  useEffect(() => setTime(START), [resetKey]);
  const rateRef = useRef(rate);
  useEffect(() => {
    rateRef.current = rate;
  }, [rate]);
  const last = useRef<number | null>(null);
  useEffect(() => {
    if (!playing || !focused) {
      last.current = null;
      return;
    }
    let raf = 0;
    const tick = (now: number) => {
      if (last.current === null) last.current = now;
      const dt = (now - last.current) / 1000;
      // ~30 fps keeps re-renders cheap on phones.
      if (dt >= 1 / 32) {
        last.current = now;
        setTime((x) => x + Math.min(dt, 0.1) * rateRef.current(x));
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, focused]);
  return [time, setTime] as const;
}

function PrimEl({ p }: { p: Prim }) {
  switch (p.k) {
    case 'line':
      return <Line x1={p.a[0]} y1={p.a[1]} x2={p.b[0]} y2={p.b[1]} stroke={p.color} strokeWidth={p.w} strokeLinecap="round" opacity={p.op} strokeDasharray={p.dash} />;
    case 'poly':
      return (
        <Polygon
          points={p.pts.map((q) => `${q[0].toFixed(1)},${q[1].toFixed(1)}`).join(' ')}
          fill={p.fill}
          stroke={p.stroke ?? 'none'}
          strokeWidth={p.sw ?? 0}
          strokeLinejoin="round"
          strokeDasharray={p.dash}
          opacity={p.op}
        />
      );
    case 'path':
      return <Polyline points={p.pts.map((q) => `${q[0].toFixed(1)},${q[1].toFixed(1)}`).join(' ')} fill="none" stroke={p.color} strokeWidth={p.w} strokeDasharray={p.dash} opacity={p.op} />;
    case 'circle':
      return <Circle cx={p.c[0]} cy={p.c[1]} r={p.r} fill={p.fill} stroke={p.stroke ?? 'none'} strokeWidth={p.sw ?? 0} opacity={p.op} />;
  }
}

/** The table and net never move: rendered once per camera. */
const StaticLayer = memo(function StaticLayer({ prims }: { prims: Prim[] }) {
  return (
    <G>
      {prims.map((p, i) => (
        <PrimEl key={i} p={p} />
      ))}
    </G>
  );
});

/** `steps`: the walkthrough built from the demo, for places with no written instructions. */
export function DrillAnimation({ spec, lefty, steps = true }: { spec: AnimSpec; lefty: boolean; steps?: boolean }) {
  const { colors, isDark } = useTheme();
  const [view, setView] = useState<ViewId>('top');
  const [playing, setPlaying] = useState(true);
  const [half, setHalf] = useState(false);
  const [slowHit, setSlowHit] = useState(true);

  const rate = useCallback(
    (x: number) => {
      const base = half ? 0.5 : 1;
      if (!slowHit) return base;
      const c = frameAt(spec, x).contact;
      return base * Math.min(1 - (1 - SLOW_ME) * c.me, 1 - (1 - SLOW_OPP) * c.opp);
    },
    [spec, half, slowHit],
  );
  const [time, setTime] = useClock(playing, rate, spec);

  const { W, H } = VIEW_SIZE[view];
  const pal = isDark ? PALETTE_DARK : PALETTE_LIGHT;
  const fixedCam = useMemo(() => makeCamera(view, W, H, lefty), [view, W, H, lefty]);
  const frame = useMemo(() => frameAt(spec, time), [spec, time]);
  // Only the player's own view moves with the player; the others are fixed cameras.
  const cam = view === 'player' ? cameraFor(view, frame, fixedCam) : fixedCam;
  const stat = useMemo(() => staticScene(cam, pal, spec.zones), [cam, pal, spec.zones]);
  const labels = useMemo(() => ({ me: t('anim.meShort'), opp: t('anim.opp') }), []);
  const scene = useMemo(() => buildScene(spec, time, { frame, view, cam, pal, labels }), [spec, time, frame, view, cam, pal, labels]);
  const slowNow = slowHit && rate(time) < (half ? 0.5 : 1) * 0.6;
  // "Slow at the hit" only means something when someone hits: not in footwork without strokes.
  const hasHits = Boolean(spec.shots?.length) || Boolean(spec.moves?.some((m) => m.stroke));

  const layer = (l: number) => scene.prims.filter((p) => p.layer === l).map((p, i) => <PrimEl key={`${l}-${i}`} p={p} />);

  return (
    // A white card around the hall: the cameras on top, the picture, then the controls.
    <View style={{ borderRadius: radius.lg, overflow: 'hidden', backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border }}>
      {/* Camera */}
      <View style={{ padding: space.sm, backgroundColor: colors.surface }} accessibilityLabel={t('anim.views')}>
        <Segmented<ViewId> options={VIEWS.map((v) => ({ value: v, label: t(`anim.view.${v}` as TKey) }))} value={view} onChange={setView} />
      </View>

      <View style={{ backgroundColor: pal.floor }}>
        <View style={{ width: '100%', maxWidth: 460, alignSelf: 'center', aspectRatio: W / H }} accessible accessibilityLabel={t('anim.a11y')}>
        <Svg width="100%" height="100%" viewBox={`0 0 ${W} ${H}`}>
          <Rect x={0} y={0} width={W} height={H} fill={pal.floor} />
          <StaticLayer prims={stat.under} />
          {layer(L_FLOOR)}
          {layer(L_UNDER)}
          <StaticLayer prims={stat.table} />
          {layer(L_BEHIND_NET)}
          <StaticLayer prims={stat.net} />
          {layer(L_FRONT)}
          {scene.labels.map((l, i) => (
            <SvgText key={i} x={l.x} y={l.y} fontSize={13} fontFamily={fonts.bold} fill={l.color} textAnchor="middle">
              {l.text}
            </SvgText>
          ))}
        </Svg>
        {slowNow && (
          <View
            pointerEvents="none"
            style={{ position: 'absolute', top: 8, alignSelf: 'center', paddingHorizontal: 10, paddingVertical: 3, borderRadius: radius.pill, backgroundColor: colors.overlay }}
          >
            <Txt v="caption" bold color="#FFFFFF">
              {t('anim.slowBadge')}
            </Txt>
          </View>
        )}
        </View>
      </View>

      {/* Controls and what is happening now */}
      <View style={{ paddingHorizontal: space.md, paddingVertical: space.sm, backgroundColor: colors.surface, gap: space.sm }}>
        <Row gap={space.sm} style={{ flexWrap: 'wrap' }}>
          <Pressable
            onPress={() => setPlaying((p) => !p)}
            accessibilityRole="button"
            accessibilityLabel={playing ? t('anim.pause') : t('anim.play')}
            hitSlop={6}
            style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center' }}
          >
            <Icon name={playing ? 'pause' : 'play'} size={18} color={colors.onAccent} />
          </Pressable>
          <Pressable
            onPress={() => setTime(START)}
            accessibilityRole="button"
            accessibilityLabel={t('anim.restart')}
            hitSlop={6}
            style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: colors.surface2, alignItems: 'center', justifyContent: 'center' }}
          >
            <Icon name="undo" size={18} color={colors.text} />
          </Pressable>
          <Chip label="×0.5" active={half} onPress={() => setHalf((s) => !s)} />
          {hasHits ? <Chip label={t('anim.slowHit')} active={slowHit} onPress={() => setSlowHit((s) => !s)} /> : null}
        </Row>
        <Txt v="body" bold numberOfLines={2}>
          {captionText(scene.frame.caption)}
        </Txt>
      </View>

      {steps ? <DrillSteps spec={spec} /> : null}
    </View>
  );
}

/** Step-by-step explanation and stroke tips, built from the drill's spec. */
const DrillSteps = memo(function DrillSteps({ spec }: { spec: AnimSpec }) {
  const { colors } = useTheme();
  const steps = useMemo(() => stepsFor(spec), [spec]);
  const kinds = useMemo(() => myKinds(spec).slice(0, 3), [spec]);
  return (
    <View style={{ padding: space.md, gap: space.sm, backgroundColor: colors.surface, borderTopWidth: 1, borderTopColor: colors.border }}>
      <Txt v="bodyLg" bold>
        {t('anim.steps')}
      </Txt>
      {steps.map((s, i) => (
        <Row key={i} gap={space.sm} style={{ alignItems: 'flex-start' }}>
          <View
            style={{
              width: 22,
              height: 22,
              borderRadius: 11,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: s.type === 'shot' && s.who === 'opp' ? colors.surface2 : colors.accent,
            }}
          >
            <Txt v="caption" bold color={s.type === 'shot' && s.who === 'opp' ? colors.text : colors.onAccent}>
              {i + 1}
            </Txt>
          </View>
          <Txt v="body" style={{ flex: 1 }}>
            {stepText(s)}
          </Txt>
        </Row>
      ))}
      {!spec.moves?.length && (
        <Txt v="caption" color={colors.textDim}>
          {t(spec.loop ? 'anim.loop' : 'anim.point')}
        </Txt>
      )}
      <Txt v="bodyLg" bold style={{ marginTop: space.sm }}>
        {t('anim.how')}
      </Txt>
      {(spec.moves?.length ? ['footwork'] : kinds).map((k) => (
        <Txt key={k} v="body" color={colors.textDim}>
          {t(`anim.tip.${k}` as TKey)}
        </Txt>
      ))}
    </View>
  );
});

function strokeName(s: 'fh' | 'bh' | 'either') {
  return s === 'either' ? t('anim.either') : t(s === 'fh' ? 'anim.fh' : 'anim.bh');
}

export function stepText(s: Step): string {
  if (s.type === 'move') {
    const parts: string[] = [];
    if (s.hop) parts.push(t('anim.mv.hop'));
    else {
      parts.push(s.dirs.map((d) => t(`anim.mv.${d}` as TKey)).join(' / '));
      if (s.depth) parts.push(t(`anim.mv.${s.depth}` as TKey));
    }
    if (s.stroke) parts.push(t('anim.mv.shadow', { stroke: s.stroke === 'auto' ? t('anim.either') : strokeName(s.stroke) }));
    return parts.join(' · ');
  }
  const who = s.who === 'me' ? t('anim.me') : t('anim.opp');
  const kind = s.kinds.map((k) => t(`anim.k.${k}` as TKey)).join(' / ');
  const head = s.kinds.length === 1 && s.kinds[0] === 'serve' ? `${who} · ${kind}` : `${who} · ${strokeName(s.stroke)} · ${kind}`;
  const depth = s.depths.length ? ` (${s.depths.map((d) => t(`anim.d.${d}` as TKey)).join(' / ')})` : '';
  const target = s.targets.map((x) => t(`anim.tgt.${x}` as TKey)).join(' / ');
  const order = s.order ? ` · ${t(`anim.order.${s.order}` as TKey)}` : '';
  return `${head}${depth} ${t('anim.arrow')} ${target}${order}`;
}

function captionText(c: Caption | null): string {
  if (!c) return t('anim.ready');
  const parts = [c.who === 'me' ? t('anim.me') : t('anim.opp')];
  if (c.stroke && c.kind !== 'serve') parts.push(t(c.stroke === 'fh' ? 'anim.fh' : 'anim.bh'));
  if (c.kind) parts.push(t(`anim.k.${c.kind}` as TKey));
  if (c.kind && c.depth && SHOW_DEPTH.includes(c.kind)) parts.push(t(`anim.d.${c.depth}` as TKey));
  if (!c.kind && !c.stroke) parts.push(t('anim.step'));
  return parts.join(' · ');
}

const SHOW_DEPTH: Kind[] = ['serve', 'push', 'drop'];

/**
 * Still pictures of the drill: the moments of contact in the first rally, drawn from the side.
 * They read without playing anything (bright halls, reduced motion, a quick look).
 */
export function DrillStills({ spec, lefty }: { spec: AnimSpec; lefty: boolean }) {
  const { colors, isDark } = useTheme();
  const view: ViewId = 'side';
  const { W, H } = VIEW_SIZE[view];
  const pal = isDark ? PALETTE_DARK : PALETTE_LIGHT;
  const cam = useMemo(() => makeCamera(view, W, H, lefty), [W, H, lefty]);
  const stat = useMemo(() => staticScene(cam, pal, spec.zones), [cam, pal, spec.zones]);
  const labels = useMemo(() => ({ me: t('anim.meShort'), opp: t('anim.opp') }), []);
  const moments = useMemo(() => keyMoments(spec), [spec]);
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
      {moments.map((m, i) => {
        const frame = frameAt(spec, m.t);
        const scene = buildScene(spec, m.t, { frame, view, cam, pal, labels });
        const layer = (l: number) => scene.prims.filter((p) => p.layer === l).map((p, k) => <PrimEl key={`${l}-${k}`} p={p} />);
        return (
          <View key={i} style={{ width: '48.5%', borderRadius: radius.md, overflow: 'hidden', backgroundColor: pal.floor }}>
            <View style={{ width: '100%', aspectRatio: W / H }}>
              <Svg width="100%" height="100%" viewBox={`0 0 ${W} ${H}`}>
                <Rect x={0} y={0} width={W} height={H} fill={pal.floor} />
                <StaticLayer prims={stat.under} />
                {layer(L_FLOOR)}
                {layer(L_UNDER)}
                <StaticLayer prims={stat.table} />
                {layer(L_BEHIND_NET)}
                <StaticLayer prims={stat.net} />
                {layer(L_FRONT)}
              </Svg>
            </View>
            <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center', paddingHorizontal: space.sm, paddingVertical: 6, backgroundColor: colors.surface }}>
              <Txt v="caption" bold color={colors.accent}>
                {i + 1}
              </Txt>
              <Txt v="caption" dim numberOfLines={1} style={{ flex: 1 }}>
                {m.who === 'me' ? t('anim.stillMe') : t('anim.stillOpp')}
              </Txt>
            </View>
          </View>
        );
      })}
    </View>
  );
}

