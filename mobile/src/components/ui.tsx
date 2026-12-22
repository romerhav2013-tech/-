import { Fragment, type ReactNode } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets, type Edge } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { boldFamily, fonts, levelColor, radius, space, type, useTheme } from '@/lib/theme';
import { useApp } from '@/providers/AppState';
import { isRTL, t } from '@/lib/i18n';
import { Icon, type IconName } from './Icon';
import { BrandMark } from './brand';

/**
 * Shared building blocks ("clean cards" design system, see .claude/skills/tt-design).
 * White cards with a light border on a light grey page, bold sans titles, blue pill buttons and
 * chips. The ball orange is kept for the live moment, nothing else.
 */

/** Keeps text lines readable on tablets and wide browser windows. */
const READABLE: ViewStyle = { width: '100%', maxWidth: 760, alignSelf: 'center' };

export function Screen({
  children,
  scroll = true,
  edges = ['top'],
  padded = true,
  style,
  footer,
}: {
  children: ReactNode;
  scroll?: boolean;
  edges?: Edge[];
  padded?: boolean;
  style?: StyleProp<ViewStyle>;
  /** The screen's one main action, fixed in the thumb zone above the bottom inset. */
  footer?: ReactNode;
}) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const inner = padded ? { paddingHorizontal: space.lg, paddingTop: space.md, paddingBottom: footer ? space.xl : space.xxl * 2 } : undefined;
  return (
    <SafeAreaView edges={edges} style={[{ flex: 1, backgroundColor: colors.bg }, style]}>
      {scroll ? (
        // iOS needs explicit keyboard avoidance; Android resizes the window (adjustResize).
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <ScrollView contentContainerStyle={[inner, READABLE]} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
            {children}
          </ScrollView>
        </KeyboardAvoidingView>
      ) : (
        <View style={[{ flex: 1 }, inner]}>{children}</View>
      )}
      {footer ? (
        <View
          style={{
            paddingHorizontal: space.lg,
            paddingTop: space.md,
            paddingBottom: edges.includes('bottom') ? space.md : Math.max(insets.bottom, space.md),
            borderTopWidth: StyleSheet.hairlineWidth,
            borderTopColor: colors.border,
            backgroundColor: colors.bg,
          }}
        >
          <View style={READABLE}>{footer}</View>
        </View>
      ) : null}
    </SafeAreaView>
  );
}

type Variant = keyof typeof type;

export function Txt({
  children,
  v = 'body',
  dim,
  faint,
  bold,
  color,
  center,
  style,
  numberOfLines,
}: {
  children: ReactNode;
  v?: Variant;
  dim?: boolean;
  faint?: boolean;
  bold?: boolean;
  color?: string;
  center?: boolean;
  style?: StyleProp<TextStyle>;
  numberOfLines?: number;
}) {
  const { colors } = useTheme();
  const base = type[v];
  return (
    <Text
      numberOfLines={numberOfLines}
      style={[
        base,
        {
          color: color ?? (faint ? colors.textFaint : dim || v === 'eyebrow' ? colors.textDim : colors.text),
          fontFamily: bold ? boldFamily(base) : base.fontFamily,
          textAlign: center ? 'center' : 'auto',
          writingDirection: isRTL() ? 'rtl' : 'ltr',
        },
        style,
      ]}
    >
      {children}
    </Text>
  );
}

/** A number in the bold sans (stats, scores, timers). */
export function Num({ children, size = 34, color, style }: { children: ReactNode; size?: number; color?: string; style?: StyleProp<TextStyle> }) {
  const { colors } = useTheme();
  return (
    <Text style={[{ fontFamily: fonts.num, fontSize: size, lineHeight: size * 1.12, color: color ?? colors.text, writingDirection: 'ltr' }, style]}>
      {children}
    </Text>
  );
}

export function useHaptic() {
  const { settings } = useApp();
  return (kind: 'light' | 'medium' | 'success' | 'warning' = 'light') => {
    if (!settings.haptics) return;
    if (kind === 'success') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    else if (kind === 'warning') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
    else
      Haptics.impactAsync(kind === 'medium' ? Haptics.ImpactFeedbackStyle.Medium : Haptics.ImpactFeedbackStyle.Light).catch(
        () => {},
      );
  };
}

/**
 * A pill: primary is filled blue, secondary a blue outline. Pressing dims it. One primary per screen.
 */
export function Button({
  title,
  onPress,
  variant = 'primary',
  size = 'lg',
  icon,
  disabled,
  loading,
  style,
  accessibilityLabel,
}: {
  title: string;
  onPress?: () => void;
  /** primary = blue, court = rest, live = the ball (workout only). */
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger' | 'court' | 'live' | 'white';
  /** xl: the workout controls (64 pt, read and hit from a step away); sm: inside a card. */
  size?: 'sm' | 'md' | 'lg' | 'xl';
  icon?: IconName;
  disabled?: boolean;
  loading?: boolean;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
}) {
  const { colors } = useTheme();
  const haptic = useHaptic();
  const look = {
    primary: { bg: colors.cta, edge: colors.ctaEdge, fg: colors.onCta },
    white: { bg: '#FFFFFF', edge: 'rgba(255,255,255,0.55)', fg: colors.table },
    court: { bg: colors.rest, edge: colors.rest, fg: colors.onRest },
    live: { bg: colors.live, edge: colors.liveEdge, fg: colors.onLive },
    danger: { bg: colors.danger, edge: colors.dangerEdge, fg: colors.white },
    secondary: { bg: 'transparent', edge: colors.accent, fg: colors.accent },
    ghost: { bg: 'transparent', edge: 'transparent', fg: colors.textDim },
  }[variant];
  const h = size === 'xl' ? 64 : size === 'lg' ? 54 : size === 'md' ? 46 : 36;
  const outlined = variant === 'secondary';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? title}
      accessibilityState={{ disabled: disabled || loading }}
      disabled={disabled || loading}
      // The small pill is 36 tall; its touch area reaches 44.
      hitSlop={size === 'sm' ? { top: 4, bottom: 4 } : undefined}
      onPress={() => {
        haptic('light');
        onPress?.();
      }}
      style={[{ borderRadius: radius.pill, opacity: disabled ? 0.35 : 1 }, style]}
    >
      {({ pressed }) => (
        <View>
          <View
            style={[
              styles.button,
              { backgroundColor: look.bg, minHeight: h, opacity: pressed ? 0.72 : 1, borderWidth: outlined ? 1.5 : 0, borderColor: look.edge },
              size === 'sm' && { paddingHorizontal: space.lg, gap: 6 },
            ]}
          >
            {loading ? (
              <ActivityIndicator color={look.fg} />
            ) : (
              <>
                {icon && <Icon name={icon} color={look.fg} size={size === 'sm' ? 15 : size === 'md' ? 17 : 19} strokeWidth={2} />}
                <Text maxFontSizeMultiplier={1.4} style={{ color: look.fg, fontSize: size === 'xl' ? 19 : size === 'lg' ? 17 : size === 'md' ? 15 : 14, fontFamily: variant === 'ghost' ? fonts.semibold : fonts.bold }}>{title}</Text>
              </>
            )}
          </View>
        </View>
      )}
    </Pressable>
  );
}

export function Card({
  children,
  onPress,
  style,
  accent,
  tone = 'surface',
}: {
  children: ReactNode;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
  /** Highlighted: a blue frame (the recommended plan, an upgrade offer). */
  accent?: boolean;
  tone?: 'surface' | 'raised' | 'inverse';
}) {
  const { colors } = useTheme();
  const base: ViewStyle = {
    backgroundColor: tone === 'raised' ? colors.surface2 : tone === 'inverse' ? colors.inverse : colors.surface,
    borderRadius: radius.lg,
    padding: space.lg,
    borderWidth: accent ? 1.5 : tone === 'surface' ? 1 : 0,
    borderColor: accent ? colors.accent : colors.border,
  };
  if (!onPress) return <View style={[base, style]}>{children}</View>;
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [base, { opacity: pressed ? 0.8 : 1 }, style]}
    >
      {children}
    </Pressable>
  );
}

export function Row({ children, gap = space.md, style }: { children: ReactNode; gap?: number; style?: StyleProp<ViewStyle> }) {
  return <View style={[{ flexDirection: 'row', alignItems: 'center', gap }, style]}>{children}</View>;
}

export function Gap({ h = space.lg }: { h?: number }) {
  return <View style={{ height: h }} />;
}

/** Small spaced label above a title or a block. */
export function Eyebrow({ children }: { children: ReactNode; color?: string }) {
  return (
    <Txt v="eyebrow">
      {children}
    </Txt>
  );
}

/** Screen title block: optional context line over the bold title. */
export function Header({ eyebrow, title, right }: { eyebrow?: string; title: string; right?: ReactNode }) {
  return (
    <View style={{ marginBottom: space.xl }}>
      <Row style={{ justifyContent: 'space-between', alignItems: 'flex-end' }}>
        <View style={{ flex: 1, gap: 2 }}>
          {eyebrow ? <Eyebrow>{eyebrow}</Eyebrow> : null}
          <Txt v="h1" numberOfLines={2}>
            {title}
          </Txt>
        </View>
        {right}
      </Row>
    </View>
  );
}

export function Section({ title, action, children, eyebrow }: { title: string; action?: ReactNode; children: ReactNode; eyebrow?: string }) {
  return (
    <View style={{ marginTop: space.xl + space.sm }}>
      <Row style={{ justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: space.md }}>
        <View style={{ flex: 1, gap: 2 }}>
          {eyebrow ? <Eyebrow>{eyebrow}</Eyebrow> : null}
          <Txt v="title">{title}</Txt>
        </View>
        {action}
      </Row>
      {children}
    </View>
  );
}

/** "See all ›" style text action for section headers. */
export function LinkAction({ label, onPress }: { label: string; onPress: () => void }) {
  const { colors } = useTheme();
  return (
    <Pressable accessibilityRole="button" onPress={onPress} hitSlop={{ top: 14, bottom: 14, left: 10, right: 10 }} style={({ pressed }) => ({ opacity: pressed ? 0.5 : 1 })}>
      <Row gap={2}>
        <Txt v="caption" bold color={colors.accent} style={{ fontSize: 14 }}>
          {label}
        </Txt>
        <Icon name="chevron" size={14} color={colors.accent} strokeWidth={2.4} />
      </Row>
    </Pressable>
  );
}

/** Filter chip: a light grey pill; selected, filled blue. */
export function Chip({ label, active, onPress, icon, color }: { label: string; active?: boolean; onPress?: () => void; icon?: IconName; color?: { bg: string; fg: string } }) {
  const { colors } = useTheme();
  const on = color ?? { bg: colors.inverse, fg: colors.onInverse };
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      onPress={onPress}
      // The pill is 38 tall; the touch area reaches 46.
      hitSlop={{ top: 4, bottom: 4, left: 2, right: 2 }}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        paddingHorizontal: 16,
        minHeight: 38,
        borderRadius: radius.pill,
        backgroundColor: active ? on.bg : colors.surface2,
        opacity: pressed ? 0.7 : 1,
      })}
    >
      {color && !active ? <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: color.bg }} /> : null}
      {icon && <Icon name={icon} size={15} color={active ? on.fg : colors.textDim} strokeWidth={2} />}
      <Text style={{ color: active ? on.fg : colors.text, fontFamily: active ? fonts.bold : fonts.semibold, fontSize: 15 }}>{label}</Text>
    </Pressable>
  );
}

/** One-of-N control (language, theme, hand): a grey track, the selected option a blue pill. */
export function Segmented<T extends string>({ options, value, onChange }: { options: { value: T; label: string }[]; value: T; onChange: (v: T) => void }) {
  const { colors } = useTheme();
  return (
    <View style={{ flexDirection: 'row', borderRadius: radius.pill, padding: 4, backgroundColor: colors.surface2 }}>
      {options.map((o) => {
        const on = o.value === value;
        return (
          <Pressable
            key={o.value}
            accessibilityRole="button"
            accessibilityState={{ selected: on }}
            onPress={() => onChange(o.value)}
            style={{ flex: 1, minHeight: 40, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? colors.inverse : 'transparent', paddingHorizontal: 6 }}
          >
            <Text numberOfLines={1} style={{ fontFamily: on ? fonts.bold : fonts.semibold, fontSize: 15, color: on ? colors.onInverse : colors.textDim }}>
              {o.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/** Quiet status tag (a state, never decoration): neutral plate, text in its meaning colour. */
export function Pill({ label, color, icon }: { label: string; color?: string; icon?: IconName; solid?: boolean }) {
  const { colors } = useTheme();
  const c = color ?? colors.textDim;
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        alignSelf: 'flex-start',
        paddingHorizontal: 10,
        paddingVertical: 3,
        borderRadius: radius.pill,
        backgroundColor: colors.surface2,
      }}
    >
      {icon && <Icon name={icon} size={12} color={c} strokeWidth={2.2} />}
      <Text style={{ color: c, fontSize: 12, lineHeight: 16, fontFamily: fonts.semibold }}>{label}</Text>
    </View>
  );
}

/** Progress: a rounded blue bar that fills from the start side. */
export function ProgressBar({ value, color, height = 6 }: { value: number; color?: string; height?: number }) {
  const { colors } = useTheme();
  return (
    <View style={{ height, borderRadius: height / 2, backgroundColor: colors.surface3, overflow: 'hidden' }}>
      <View style={{ width: `${Math.round(Math.min(1, Math.max(0, value)) * 100)}%`, height, borderRadius: height / 2, backgroundColor: color ?? colors.accent }} />
    </View>
  );
}

/** Difficulty as three rising bars (1–3), like a signal meter. */
export function LevelBars({ level, color }: { level: number; color?: string }) {
  const { colors } = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 2, direction: 'ltr' }}>
      {[1, 2, 3].map((i) => (
        <View key={i} style={{ width: 4, height: 4 + i * 3, borderRadius: 1, backgroundColor: i <= level ? color ?? colors.text : colors.surface3 }} />
      ))}
    </View>
  );
}

export function ListItem({
  title,
  subtitle,
  icon,
  iconColor,
  tint,
  right,
  onPress,
  danger,
}: {
  title: string;
  subtitle?: string;
  icon?: IconName;
  iconColor?: string;
  /** Kept for callers; rows draw no colour tiles. */
  tint?: string;
  right?: ReactNode;
  onPress?: () => void;
  danger?: boolean;
}) {
  const { colors } = useTheme();
  const content = (
    <Row style={{ paddingVertical: space.md, minHeight: 56 }} gap={space.lg}>
      {icon ? <Icon name={icon} size={20} color={danger ? colors.danger : iconColor ?? colors.textDim} strokeWidth={1.6} /> : null}
      <View style={{ flex: 1 }}>
        <Txt color={danger ? colors.danger : undefined} v="bodyLg" style={{ fontSize: 16, lineHeight: 22, fontFamily: fonts.semibold }}>
          {title}
        </Txt>
        {subtitle ? (
          <Txt v="caption" dim>
            {subtitle}
          </Txt>
        ) : null}
      </View>
      {right ?? (onPress ? <Icon name="chevron" size={16} color={colors.textFaint} strokeWidth={2} /> : null)}
    </Row>
  );
  if (!onPress) return content;
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => ({ opacity: pressed ? 0.6 : 1 })}>
      {content}
    </Pressable>
  );
}

/** Grouped list: one white card, rows separated by hairlines. */
export function ListGroup({ children }: { children: ReactNode }) {
  const { colors } = useTheme();
  const items = (Array.isArray(children) ? children : [children]).flat().filter(Boolean);
  return (
    <View style={{ backgroundColor: colors.surface, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, paddingHorizontal: space.lg }}>
      {items.map((c, i) => (
        <View key={i}>
          {i > 0 && <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: colors.border }} />}
          {c}
        </View>
      ))}
    </View>
  );
}

export function ToggleRow({ title, subtitle, value, onChange }: { title: string; subtitle?: string; value: boolean; onChange: (v: boolean) => void }) {
  const { colors } = useTheme();
  // The whole row is the switch: a bigger target, and one control for screen readers.
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel={title}
      accessibilityHint={subtitle}
      accessibilityState={{ checked: value }}
      onPress={() => onChange(!value)}
      style={({ pressed }) => ({ opacity: pressed ? 0.7 : 1 })}
    >
      <ListItem
        title={title}
        subtitle={subtitle}
        right={
          // Drawn only: touches and screen readers go to the row.
          <View aria-hidden accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ pointerEvents: 'none' }}>
            {Platform.OS === 'web' ? (
              // On the web a real <input> would be one more keyboard stop with no name.
              <View style={{ width: 40, height: 22, borderRadius: 11, padding: 2, backgroundColor: value ? colors.accent : colors.surface3 }}>
                <View style={{ width: 18, height: 18, borderRadius: 9, backgroundColor: colors.white, alignSelf: value ? 'flex-end' : 'flex-start' }} />
              </View>
            ) : (
              <Switch value={value} trackColor={{ true: colors.accent, false: colors.surface3 }} thumbColor={colors.white} />
            )}
          </View>
        }
      />
    </Pressable>
  );
}

export function Divider() {
  const { colors } = useTheme();
  return <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: colors.border }} />;
}

export function Input(props: TextInputProps & { label?: string }) {
  const { colors } = useTheme();
  const { label, style, ...rest } = props;
  return (
    <View style={{ gap: 6 }}>
      {label ? <Eyebrow>{label}</Eyebrow> : null}
      <TextInput
        placeholderTextColor={colors.textFaint}
        accessibilityLabel={label}
        {...rest}
        style={[
          {
            minHeight: 52,
            borderRadius: radius.md,
            paddingHorizontal: space.lg,
            backgroundColor: colors.surface,
            borderWidth: 1,
            borderColor: colors.border,
            color: colors.text,
            fontSize: 16,
            fontFamily: fonts.regular,
            textAlign: 'auto',
          },
          style,
        ]}
      />
    </View>
  );
}

/** A metric: big condensed number over a small label. */
export function Stat({ value, label, color, align = 'center' }: { value: string | number; label: string; color?: string; align?: 'center' | 'start' }) {
  return (
    <View style={{ flex: 1, alignItems: align === 'center' ? 'center' : 'flex-start', gap: 2 }}>
      <Num size={38} color={color}>
        {value}
      </Num>
      <Txt v="caption" dim center={align === 'center'}>
        {label}
      </Txt>
    </View>
  );
}

/** A strip of supporting figures in a white card (drill facts, session totals). */
export function Figures({ items }: { items: { value: string | number; label: string; color?: string }[] }) {
  const { colors } = useTheme();
  return (
    <View style={{ flexDirection: 'row', backgroundColor: colors.surface, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, paddingVertical: space.md }}>
      {items.map((it, i) => (
        <Fragment key={it.label}>
          {/* a divider element, not borderEnd: it lands between the figures in RTL and LTR alike */}
          {i > 0 ? <View style={{ width: StyleSheet.hairlineWidth, backgroundColor: colors.border }} /> : null}
          <View style={{ flex: 1, alignItems: 'center', gap: 2, paddingHorizontal: 2 }}>
            <Num size={26} color={it.color} style={{ fontFamily: fonts.numHeavy }}>{it.value}</Num>
            <Txt v="caption" dim center numberOfLines={2} style={{ fontSize: 12, lineHeight: 15 }}>
              {it.label}
            </Txt>
          </View>
        </Fragment>
      ))}
    </View>
  );
}

/**
 * The one figure a screen is about (sessions this week): a large number at the start side with
 * what it counts and what it compares to beside it, in a white card.
 */
export function HeroFigure({ value, label, note, color }: { value: string | number; label: string; note?: string; color?: string }) {
  const { colors } = useTheme();
  return (
    <View
      accessible
      accessibilityLabel={[`${value} ${label}`, note].filter(Boolean).join('. ')}
      style={{ flexDirection: 'row', alignItems: 'center', gap: space.lg, paddingVertical: space.lg, paddingHorizontal: space.xl, borderRadius: radius.lg, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border }}
    >
      <Num size={76} color={color ?? colors.accent} style={{ fontFamily: fonts.numHeavy, lineHeight: 80 }}>
        {value}
      </Num>
      <View style={{ flex: 1, gap: 2 }}>
        <Txt v="title">{label}</Txt>
        {note ? <Txt dim>{note}</Txt> : null}
      </View>
    </View>
  );
}

export function Empty({ icon, text }: { icon: IconName; text: string }) {
  const { colors } = useTheme();
  return (
    <View style={{ alignItems: 'center', padding: space.xl, gap: space.md }}>
      <Icon name={icon} size={28} color={colors.textFaint} strokeWidth={1.8} />
      <Txt dim center>
        {text}
      </Txt>
    </View>
  );
}

/**
 * Inline message for the result of an action (replaces success/error pop-ups).
 * Errors sit under the control that failed; success replaces the content it confirms.
 */
export function Notice({ tone = 'info', title, body, action }: { tone?: 'info' | 'success' | 'error'; title?: string; body: string; action?: ReactNode }) {
  const { colors } = useTheme();
  const c = tone === 'error' ? colors.danger : tone === 'success' ? colors.success : colors.textDim;
  return (
    <View
      accessibilityLiveRegion="polite"
      accessibilityRole={tone === 'error' ? 'alert' : undefined}
      style={{ flexDirection: 'row', gap: space.md, paddingVertical: space.md, paddingHorizontal: space.lg, borderRadius: radius.md, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border }}
    >
      <Icon name={tone === 'error' ? 'alert' : tone === 'success' ? 'check' : 'info'} size={18} color={c} strokeWidth={2} />
      <View style={{ flex: 1, gap: 2 }}>
        {title ? <Txt bold>{title}</Txt> : null}
        <Txt v="caption" dim style={{ fontSize: 14, lineHeight: 20 }}>
          {body}
        </Txt>
        {action}
      </View>
    </View>
  );
}

/** Header row with a close/back button for modal screens. */
export function ModalHeader({ title, onClose }: { title?: string; onClose: () => void }) {
  const { colors } = useTheme();
  return (
    <Row style={{ justifyContent: 'space-between', marginBottom: space.md }}>
      <Txt v="title">{title ?? ''}</Txt>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('common.close')}
        onPress={onClose}
        hitSlop={12}
        style={({ pressed }) => ({
          width: 40,
          height: 40,
          borderRadius: 20,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: colors.surface2,
          opacity: pressed ? 0.6 : 1,
        })}
      >
        <Icon name="close" color={colors.text} size={20} strokeWidth={2.4} />
      </Pressable>
    </Row>
  );
}

const styles = StyleSheet.create({
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.sm,
    paddingHorizontal: space.xl,
    borderRadius: radius.pill,
  },
});

/** A drill category, a quiet kicker above the title. */
export function CatTag({ label }: { label: string }) {
  const { colors } = useTheme();
  return <Text style={{ color: colors.accent, fontFamily: fonts.bold, fontSize: 14, lineHeight: 20 }}>{label}</Text>;
}

/** The premium mark on a drill or a feature: a small blue pill with a crown. */
export function ProBadge() {
  const { colors } = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3, alignSelf: 'flex-start', paddingHorizontal: 8, paddingVertical: 2, borderRadius: radius.pill, backgroundColor: colors.inverse }}>
      <Icon name="crown" size={11} color={colors.onInverse} strokeWidth={2.2} />
      <Text style={{ color: colors.onInverse, fontFamily: fonts.heavy, fontSize: 11, lineHeight: 15, writingDirection: 'ltr' }}>PRO</Text>
    </View>
  );
}

/** A drill's level: a coloured dot and its name (easy green, middle orange, hard red). */
export function LevelTag({ level }: { level: number }) {
  const { colors } = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
      <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: levelColor(level, colors) }} />
      <Txt v="caption" dim style={{ fontFamily: fonts.semibold }}>
        {t(`level.${Math.max(1, Math.min(3, level))}` as 'level.1')}
      </Txt>
    </View>
  );
}

/**
 * The top bar of the main tabs: our mark and name at the start, one round button at the end.
 * The mark is the app icon (the table and the ball), so the bar and the home screen agree.
 */
export function AppBar({ action }: { action?: { icon: IconName; label: string; onPress: () => void } }) {
  const { colors } = useTheme();
  return (
    <Row style={{ justifyContent: 'space-between', minHeight: 48, marginBottom: space.md }}>
      <Row gap={10}>
        <BrandMark size={34} />
        <Text style={{ color: colors.text, fontFamily: fonts.heavy, fontSize: 21, lineHeight: 26, writingDirection: 'ltr' }}>TT Coach</Text>
      </Row>
      {action ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={action.label}
          onPress={action.onPress}
          hitSlop={6}
          style={({ pressed }) => ({
            width: 44,
            height: 44,
            borderRadius: 22,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: colors.surface,
            borderWidth: 1,
            borderColor: colors.border,
            opacity: pressed ? 0.6 : 1,
          })}
        >
          <Icon name={action.icon} size={21} color={colors.text} strokeWidth={1.9} />
        </Pressable>
      ) : null}
    </Row>
  );
}
