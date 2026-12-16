import type { ReactNode } from 'react';
import { View } from 'react-native';
import Svg, { Circle, Ellipse, G, Line, Path, Polygon, Rect } from 'react-native-svg';
import { useTheme } from '@/lib/theme';
import { Icon, type IconName } from './Icon';

/**
 * Our mark, as on the app icon: the blue table with its net and the orange ball, on a dark tile.
 * Fixed colours (it is the logo, the same in both themes).
 */
export function BrandMark({ size = 34 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 1024 1024" accessibilityRole="image" accessibilityLabel="TT Coach">
      <Rect x={0} y={0} width={1024} height={1024} rx={240} fill="#0F1012" />
      <Polygon points="305,420 718,420 891,798 133,798" fill="#1F4796" stroke="#F2F1EC" strokeWidth={26} strokeLinejoin="round" />
      <Line x1={512} y1={420} x2={512} y2={798} stroke="#F2F1EC" strokeWidth={14} />
      <Rect x={210} y={520} width={604} height={24} fill="#F2F1EC" />
      <Rect x={210} y={544} width={604} height={38} fill="#3C3D41" />
      <Circle cx={651} cy={258} r={62} fill="#FF6B1A" />
    </Svg>
  );
}

/**
 * Brand graphics: a table seen from the player's end and the ball's flight. Flat colour only
 * (no gloss), drawn from the real object. Used once, on the first onboarding step.
 */
export function TableArt({ height = 170, width = 360, flight = true }: { height?: number; width?: number; flight?: boolean }) {
  const { colors, isDark } = useTheme();
  const W = 360;
  const H = 200;
  // Table top as a trapezoid (near edge wide, far edge narrow).
  const near = { y: 178, l: 40, r: 320 };
  const far = { y: 92, l: 112, r: 248 };
  const mid = (a: number, b: number, k: number) => a + (b - a) * k;
  const netK = 0.42; // perspective: the net sits closer to the far end on screen
  const netY = mid(near.y, far.y, netK + 0.12);
  const netL = mid(near.l, far.l, netK + 0.12);
  const netR = mid(near.r, far.r, netK + 0.12);
  const table = isDark ? '#1B3E86' : '#2557B8';
  const tableEdge = isDark ? '#132C60' : '#1B438F';
  return (
    <Svg width="100%" height={height} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid meet" style={{ maxWidth: width * 2, alignSelf: 'center' }}>
      {/* floor shadow */}
      <Ellipse cx={180} cy={190} rx={150} ry={9} fill="#000" opacity={isDark ? 0.5 : 0.12} />
      {/* table body edge */}
      <Polygon points={`${near.l},${near.y} ${near.r},${near.y} ${near.r},${near.y + 7} ${near.l},${near.y + 7}`} fill={tableEdge} />
      <Polygon points={`${near.l},${near.y} ${near.r},${near.y} ${far.r},${far.y} ${far.l},${far.y}`} fill={table} />
      {/* white lines */}
      <G stroke="#FFFFFF" strokeOpacity={0.9} strokeLinecap="round">
        <Line x1={near.l} y1={near.y} x2={far.l} y2={far.y} strokeWidth={2} />
        <Line x1={near.r} y1={near.y} x2={far.r} y2={far.y} strokeWidth={2} />
        <Line x1={near.l} y1={near.y} x2={near.r} y2={near.y} strokeWidth={2.4} />
        <Line x1={far.l} y1={far.y} x2={far.r} y2={far.y} strokeWidth={1.4} />
        <Line x1={180} y1={near.y} x2={180} y2={far.y} strokeWidth={1} strokeOpacity={0.6} />
      </G>
      {/* net */}
      <Polygon points={`${netL - 6},${netY} ${netR + 6},${netY} ${netR + 6},${netY - 13} ${netL - 6},${netY - 13}`} fill={isDark ? '#0B0B0D' : '#1F1F24'} opacity={0.55} />
      <Line x1={netL - 6} y1={netY - 13} x2={netR + 6} y2={netY - 13} stroke="#FFFFFF" strokeWidth={1.6} />
      <Line x1={netL - 6} y1={netY} x2={netL - 6} y2={netY - 15} stroke={colors.textDim} strokeWidth={2.5} />
      <Line x1={netR + 6} y1={netY} x2={netR + 6} y2={netY - 15} stroke={colors.textDim} strokeWidth={2.5} />
      {flight && (
        <>
          {/* the ball's path: from the far side, a bounce on our half, up towards the racket */}
          <Path d="M150 70 Q 190 20 214 138 Q 228 92 268 48" stroke={colors.live} strokeWidth={2.4} fill="none" strokeDasharray="1 7" strokeLinecap="round" opacity={0.9} />
          <Ellipse cx={214} cy={140} rx={9} ry={2.4} fill={colors.live} opacity={0.35} />
          <Circle cx={268} cy={48} r={8} fill={colors.live} />
        </>
      )}
    </Svg>
  );
}

/** Achievement medal. Earned: a flat disc in its own colour with a struck rim; not yet: a quiet outline. */
export function Medal({ icon, earned, size = 64, color }: { icon: IconName; earned: boolean; size?: number; color?: string }) {
  const { colors } = useTheme();
  const r = size / 2;
  return (
    <View style={{ width: size, height: size }}>
      <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        {earned ? (
          <>
            <Circle cx={r} cy={r} r={r - 1} fill={color ?? colors.gold} />
            <Circle cx={r} cy={r} r={r - 6} fill="none" stroke="#FFFFFF" strokeOpacity={0.45} strokeWidth={1.5} />
          </>
        ) : (
          <Circle cx={r} cy={r} r={r - 2} fill="none" stroke={colors.surface3} strokeWidth={2} />
        )}
      </Svg>
      <View style={{ position: 'absolute', inset: 0, alignItems: 'center', justifyContent: 'center' }}>
        <Icon name={icon} size={size * 0.42} color={earned ? (color && color !== '#FFC21A' ? '#FFFFFF' : '#4A2E05') : colors.textFaint} strokeWidth={2.2} />
      </View>
    </View>
  );
}

/** How the workout felt, 1 (hard) … 5 (great), drawn rather than emoji. */
export function Face({ level, size = 30, color }: { level: number; size?: number; color: string }) {
  const curve = [-5, -2.5, 0, 3, 5][Math.max(1, Math.min(5, level)) - 1];
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Circle cx={12} cy={12} r={10} stroke={color} strokeWidth={1.8} fill="none" />
      {level <= 1 ? (
        <>
          <Path d="M7 9.5l2.5 1M17 9.5l-2.5 1" stroke={color} strokeWidth={1.8} strokeLinecap="round" />
        </>
      ) : (
        <>
          <Circle cx={8.8} cy={9.8} r={1.25} fill={color} />
          <Circle cx={15.2} cy={9.8} r={1.25} fill={color} />
        </>
      )}
      {level >= 5 ? (
        <Path d="M7.5 13.5h9a4.5 4.5 0 0 1-9 0z" fill={color} />
      ) : (
        <Path d={`M8 ${15.5 - curve / 2} Q 12 ${15.5 + curve} 16 ${15.5 - curve / 2}`} stroke={color} strokeWidth={1.8} fill="none" strokeLinecap="round" />
      )}
    </Svg>
  );
}

/** Circular progress (0..1) with content in the middle. */
export function Ring({
  value,
  size = 120,
  stroke = 10,
  color,
  track,
  children,
}: {
  value: number;
  size?: number;
  stroke?: number;
  color?: string;
  track?: string;
  children?: ReactNode;
}) {
  const { colors } = useTheme();
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const v = Math.min(1, Math.max(0, value));
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={{ position: 'absolute' }}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={track ?? colors.surface3} strokeWidth={stroke} fill="none" />
        {v > 0 && (
          <Circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            stroke={color ?? colors.accent}
            strokeWidth={stroke}
            fill="none"
            strokeLinecap="round"
            strokeDasharray={`${c * v} ${c}`}
            transform={`rotate(-90 ${size / 2} ${size / 2})`}
          />
        )}
      </Svg>
      {children}
    </View>
  );
}
