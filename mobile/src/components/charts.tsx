import { useState } from 'react';
import { Pressable, View, type LayoutChangeEvent } from 'react-native';
import { isRTL } from '@/lib/i18n';
import Svg, { Circle, Line, Path, Rect, Text as SvgText } from 'react-native-svg';
import { fonts, useTheme } from '@/lib/theme';
import { Txt } from './ui';

/**
 * Minimal SVG charts. One series per chart (the screen title names it), thin 2 px
 * lines, ≥8 px markers, recessive grid, and tap-to-inspect instead of hover.
 * Time runs in reading direction (right→left in Hebrew).
 */

interface Point {
  label: string;
  value: number;
}

function useWidth() {
  const [w, setW] = useState(0);
  return { w, onLayout: (e: LayoutChangeEvent) => setW(e.nativeEvent.layout.width) };
}

export function LineChart({ data, height = 180, max = 100, suffix = '%' }: { data: Point[]; height?: number; max?: number; suffix?: string }) {
  const { colors } = useTheme();
  const { w, onLayout } = useWidth();
  const [sel, setSel] = useState<number | null>(null);
  const pad = { top: 16, bottom: 24, side: 28 };
  const rtl = isRTL();
  const innerW = Math.max(1, w - pad.side * 2);
  const innerH = height - pad.top - pad.bottom;
  const xAt = (i: number) => {
    const f = data.length > 1 ? i / (data.length - 1) : 0.5;
    return pad.side + (rtl ? 1 - f : f) * innerW;
  };
  const yAt = (v: number) => pad.top + innerH - (Math.min(max, Math.max(0, v)) / max) * innerH;
  const path = data.map((p, i) => `${i ? 'L' : 'M'}${xAt(i).toFixed(1)},${yAt(p.value).toFixed(1)}`).join(' ');
  const active = sel ?? data.length - 1;

  return (
    <View onLayout={onLayout}>
      {w > 0 && (
        <Pressable
          accessibilityRole="image"
          accessibilityLabel={data.map((p) => `${p.label}: ${p.value}${suffix}`).join(', ')}
          onPress={(e) => {
            const x = e.nativeEvent.locationX;
            let best = 0;
            data.forEach((_, i) => {
              if (Math.abs(xAt(i) - x) < Math.abs(xAt(best) - x)) best = i;
            });
            setSel(best);
          }}
        >
          <Svg width={w} height={height}>
            {[0, 0.5, 1].map((f) => (
              <Line key={f} x1={pad.side} x2={w - pad.side} y1={yAt(max * f)} y2={yAt(max * f)} stroke={colors.border} strokeWidth={1} strokeDasharray={f ? '3,4' : undefined} />
            ))}
            {[0, 0.5, 1].map((f) => (
              <SvgText key={`t${f}`} x={rtl ? w - 13 : 13} y={yAt(max * f) + 4} fontSize={11} fontFamily={fonts.num} fill={colors.textDim} textAnchor="middle">
                {Math.round(max * f)}
              </SvgText>
            ))}
            <Path d={path} stroke={colors.accent} strokeWidth={2} fill="none" strokeLinejoin="round" strokeLinecap="round" />
            {data.map((p, i) => (
              <Circle key={i} cx={xAt(i)} cy={yAt(p.value)} r={i === active ? 6 : 4} fill={i === active ? colors.accent : colors.surface} stroke={colors.accent} strokeWidth={2} />
            ))}
          </Svg>
        </Pressable>
      )}
      {data[active] && (
        <Txt v="caption" dim center>
          {data[active].label} · {data[active].value}
          {suffix}
        </Txt>
      )}
    </View>
  );
}

export function BarChart({ data, height = 160, suffix = '' }: { data: Point[]; height?: number; suffix?: string }) {
  const { colors } = useTheme();
  const { w, onLayout } = useWidth();
  const [sel, setSel] = useState<number | null>(null);
  const rtl = isRTL();
  const max = Math.max(1, ...data.map((d) => d.value));
  const pad = { top: 12, bottom: 22 };
  const innerH = height - pad.top - pad.bottom;
  const slot = data.length ? w / data.length : 0;
  const barW = Math.max(6, Math.min(28, slot * 0.6));
  const active = sel ?? data.length - 1;

  return (
    <View onLayout={onLayout}>
      {w > 0 && (
        // One touch area over the whole chart picks the nearest bar: bars are too thin to hit,
        // and press handlers on SVG shapes are not supported on the web.
        <Pressable
          accessibilityRole="image"
          accessibilityLabel={data.map((p) => `${p.label}: ${p.value}${suffix}`).join(', ')}
          onPress={(e) => {
            if (!slot) return;
            const idx = Math.min(data.length - 1, Math.max(0, Math.floor(e.nativeEvent.locationX / slot)));
            setSel(rtl ? data.length - 1 - idx : idx);
          }}
        >
        <Svg width={w} height={height}>
          <Line x1={0} x2={w} y1={pad.top + innerH} y2={pad.top + innerH} stroke={colors.border} strokeWidth={1} />
          {data.map((d, i) => {
            const idx = rtl ? data.length - 1 - i : i;
            const h = (d.value / max) * innerH;
            const x = idx * slot + (slot - barW) / 2;
            return (
              <Rect
                key={i}
                x={x}
                y={pad.top + innerH - h}
                width={barW}
                height={Math.max(h, d.value ? 2 : 0)}
                rx={4}
                fill={i === active ? colors.live : colors.accent}
                fillOpacity={i === active ? 1 : 0.55}
              />
            );
          })}
          {data.map((d, i) => {
            const idx = rtl ? data.length - 1 - i : i;
            return (
              <SvgText key={`l${i}`} x={idx * slot + slot / 2} y={height - 6} fontSize={11} fontFamily={fonts.medium} fill={colors.textDim} textAnchor="middle">
                {d.label}
              </SvgText>
            );
          })}
        </Svg>
        </Pressable>
      )}
      {data[active] && (
        <Txt v="caption" dim center>
          {data[active].label} · {data[active].value}
          {suffix}
        </Txt>
      )}
    </View>
  );
}

/** Horizontal bar per category, used for strengths / weaknesses. */
export function CategoryBars({ rows }: { rows: { label: string; pct: number; attempts: number }[] }) {
  const { colors } = useTheme();
  return (
    <View style={{ gap: 10 }}>
      {rows.map((r, i) => (
        <View key={r.label} style={{ gap: 4 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Txt v="caption" bold>
              {r.label}
            </Txt>
            <Txt v="caption" dim>
              {r.pct}% · {r.attempts}
            </Txt>
          </View>
          <View style={{ height: 10, borderRadius: 5, backgroundColor: colors.surface2, overflow: 'hidden' }}>
            <View
              style={{
                width: `${r.pct}%`,
                height: 10,
                borderRadius: 5,
                backgroundColor: i === 0 ? colors.accent : colors.textFaint,
              }}
            />
          </View>
        </View>
      ))}
    </View>
  );
}
