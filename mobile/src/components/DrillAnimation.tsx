import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import Svg, { Circle, Ellipse, G, Line, Polyline, Rect, Text as SvgText } from 'react-native-svg';
import type { AnimSpec, Caption, Depth, Kind, PlayerFrame } from '@/domain/drills/anim';
import { frameAt } from '@/domain/drills/anim';
import { t, type TKey } from '@/lib/i18n';
import { radius, space, useTheme } from '@/lib/theme';
import { Icon } from './Icon';
import { Row, Txt } from './ui';

// Drawing area (SVG units). The table is 120 × 220, the real proportions of 152.5 × 274 cm.
const W = 240;
const H = 370;
const TX = 60;
const TW = 120;
const TY = 75;
const TH = 220;
const NET = TY + TH / 2;

const ME = '#FF7A1A';
const OPP = '#94A3B8';
const TABLE = '#1E5AA8';

/** A frame clock that runs only while the screen is visible and playing. */
function useClock(playing: boolean, speed: number) {
  const [time, setTime] = useState(0);
  const [focused, setFocused] = useState(true);
  useFocusEffect(
    useCallback(() => {
      setFocused(true);
      return () => setFocused(false);
    }, []),
  );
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
      // ~30 fps is plenty for a diagram and keeps re-renders cheap.
      if (dt >= 1 / 32) {
        last.current = now;
        setTime((x) => x + Math.min(dt, 0.1) * speed);
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, focused, speed]);
  return time;
}

export function DrillAnimation({ spec, lefty }: { spec: AnimSpec; lefty: boolean }) {
  const { colors, isDark } = useTheme();
  const [playing, setPlaying] = useState(true);
  const [slow, setSlow] = useState(false);
  const time = useClock(playing, slow ? 0.5 : 1);
  const f = useMemo(() => frameAt(spec, time), [spec, time]);

  const X = (u: number) => TX + (lefty ? 1 - u : u) * TW;
  const Y = (v: number) => TY + TH - v * TH;
  const floor = isDark ? '#0E1626' : '#E6EBF2';

  return (
    <View
      style={{ borderRadius: radius.lg, overflow: 'hidden', backgroundColor: floor, borderWidth: 1, borderColor: colors.border }}
      accessible
      accessibilityLabel={t('anim.a11y')}
    >
      <View style={{ width: '100%', maxWidth: 420, alignSelf: 'center', aspectRatio: W / H }}>
        <Svg width="100%" height="100%" viewBox={`0 0 ${W} ${H}`}>
          {/* Table */}
          <Rect x={TX - 2} y={TY - 2} width={TW + 4} height={TH + 4} rx={3} fill="#0B3A75" />
          <Rect x={TX} y={TY} width={TW} height={TH} fill={TABLE} stroke="#FFFFFF" strokeWidth={2} />
          <Line x1={TX + TW / 2} y1={TY} x2={TX + TW / 2} y2={TY + TH} stroke="#FFFFFF" strokeWidth={0.8} opacity={0.8} />
          <Line x1={TX - 8} y1={NET} x2={TX + TW + 8} y2={NET} stroke="#E5E7EB" strokeWidth={3} />
          <Circle cx={TX - 8} cy={NET} r={2.5} fill="#9CA3AF" />
          <Circle cx={TX + TW + 8} cy={NET} r={2.5} fill="#9CA3AF" />

          {/* Target zones */}
          {spec.zones?.map((z, i) => {
            const cy = Y(1 - zoneDepth(z.depth));
            return (
              <Rect
                key={i}
                x={X(z.x) - 13}
                y={cy - 11}
                width={26}
                height={22}
                rx={4}
                fill="#FACC15"
                opacity={0.18}
                stroke="#FACC15"
                strokeWidth={1.2}
                strokeDasharray="4 3"
              />
            );
          })}

          {/* Floor markers (footwork) */}
          {f.markers.map((m, i) => (
            <Circle key={i} cx={X(m.x)} cy={Y(m.y)} r={6} fill="none" stroke={ME} strokeWidth={1.5} strokeDasharray="3 2" opacity={0.6} />
          ))}

          {/* Flight path of the current shot */}
          {f.path.length > 1 && (
            <Polyline
              points={f.path.map((p) => `${X(p.x)},${Y(p.y)}`).join(' ')}
              fill="none"
              stroke={f.caption?.who === 'me' ? ME : '#FFFFFF'}
              strokeWidth={1.4}
              strokeDasharray="4 4"
              opacity={0.55}
            />
          )}
          {f.bounce && <Circle cx={X(f.bounce.x)} cy={Y(f.bounce.y)} r={5} fill="none" stroke="#FFFFFF" strokeWidth={1.2} opacity={0.7} />}

          {f.opp && <Player p={f.opp} X={X} Y={Y} color={OPP} label="" />}
          <Player p={f.me} X={X} Y={Y} color={ME} label={t('anim.meShort')} />

          {/* Ball: shadow on the table, ball lifted by its height */}
          {f.ball && (
            <G opacity={f.ball.opacity}>
              <Ellipse cx={X(f.ball.x)} cy={Y(f.ball.y)} rx={3} ry={2} fill="#000000" opacity={0.3} />
              <Circle
                cx={X(f.ball.x) + f.ball.h * 5 * (lefty ? -1 : 1)}
                cy={Y(f.ball.y) - f.ball.h * 16}
                r={3.4 + f.ball.h * 2.2}
                fill="#FFFFFF"
                stroke="#F97316"
                strokeWidth={0.8}
              />
            </G>
          )}
        </Svg>
      </View>

      <Row style={{ paddingHorizontal: space.md, paddingVertical: space.sm, backgroundColor: colors.surface }} gap={space.sm}>
        <Pressable
          onPress={() => setPlaying((p) => !p)}
          accessibilityRole="button"
          accessibilityLabel={playing ? t('anim.pause') : t('anim.play')}
          hitSlop={8}
          style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center' }}
        >
          <Icon name={playing ? 'pause' : 'play'} size={18} color={colors.onAccent} />
        </Pressable>
        <Pressable
          onPress={() => setSlow((s) => !s)}
          accessibilityRole="button"
          accessibilityLabel={t('anim.slow')}
          hitSlop={8}
          style={{
            paddingHorizontal: 10,
            height: 30,
            borderRadius: 15,
            justifyContent: 'center',
            backgroundColor: slow ? colors.accent : colors.surface2,
          }}
        >
          <Txt v="caption" bold color={slow ? colors.onAccent : colors.text}>
            ×0.5
          </Txt>
        </Pressable>
        <Txt v="caption" style={{ flex: 1 }} numberOfLines={2}>
          {captionText(f.caption)}
        </Txt>
      </Row>
    </View>
  );
}

function Player({ p, X, Y, color, label }: { p: PlayerFrame; X: (u: number) => number; Y: (v: number) => number; color: string; label: string }) {
  const lift = p.hop * 5;
  const r = 4.5 * (1 + p.swing * 0.45);
  return (
    <G>
      <Ellipse cx={X(p.x)} cy={Y(p.y) + 3} rx={10} ry={4} fill="#000000" opacity={0.2} />
      <Line x1={X(p.x)} y1={Y(p.y) - lift} x2={X(p.px)} y2={Y(p.py) - lift} stroke={color} strokeWidth={3} strokeLinecap="round" />
      <Circle cx={X(p.x)} cy={Y(p.y) - lift} r={10} fill={color} stroke="#FFFFFF" strokeWidth={1.5} />
      {!!label && (
      <SvgText x={X(p.x)} y={Y(p.y) - lift + 3.5} fontSize={9} fontWeight="bold" fill="#FFFFFF" textAnchor="middle">
        {label}
      </SvgText>
      )}
      <Circle cx={X(p.px)} cy={Y(p.py) - lift} r={r} fill="#DC2626" stroke="#111827" strokeWidth={1.2} />
    </G>
  );
}

function zoneDepth(d: Depth) {
  return d === 'short' ? 0.3 : d === 'half' ? 0.17 : 0.07;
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
