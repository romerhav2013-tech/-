import type { ReactNode } from 'react';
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
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { boldFamily, fonts, radius, space, type, useTheme } from '@/lib/theme';
import { useApp } from '@/providers/AppState';
import { isRTL, t } from '@/lib/i18n';
import { Icon, type IconName } from './Icon';

/**
 * Shared building blocks ("Arena" design system). Surfaces are separated by tone, not outlines;
 * the accent is kept for the main action; controls give a physical press.
 */

/** Keeps text lines readable on tablets and wide browser windows. */
const READABLE: ViewStyle = { width: '100%', maxWidth: 760, alignSelf: 'center' };

export function Screen({
  children,
  scroll = true,
  edges = ['top'],
  padded = true,
  style,
}: {
  children: ReactNode;
  scroll?: boolean;
  edges?: Edge[];
  padded?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const { colors } = useTheme();
  const inner = padded ? { paddingHorizontal: space.lg, paddingTop: space.md, paddingBottom: space.xxl * 2 } : undefined;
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

/** A number in the condensed sports face (stats, scores, timers). */
export function Num({ children, size = 34, color, style }: { children: ReactNode; size?: number; color?: string; style?: StyleProp<TextStyle> }) {
  const { colors } = useTheme();
  return (
    <Text style={[{ fontFamily: fonts.numHeavy, fontSize: size, lineHeight: size * 1.05, color: color ?? colors.text, writingDirection: 'ltr' }, style]}>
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

const EDGE = 4;

/**
 * Tactile button: sits on a darker edge and sinks into it when pressed. One primary per screen.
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
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger' | 'court';
  size?: 'md' | 'lg';
  icon?: IconName;
  disabled?: boolean;
  loading?: boolean;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
}) {
  const { colors } = useTheme();
  const haptic = useHaptic();
  const look = {
    primary: { bg: colors.accent, edge: colors.accentEdge, fg: colors.onAccent },
    court: { bg: colors.court, edge: colors.courtEdge, fg: '#FFFFFF' },
    danger: { bg: colors.danger, edge: '#A3121F', fg: '#FFFFFF' },
    secondary: { bg: colors.surface2, edge: colors.surface3, fg: colors.text },
    ghost: { bg: 'transparent', edge: 'transparent', fg: colors.accent },
  }[variant];
  const h = size === 'lg' ? 56 : 46;
  const tactile = variant !== 'ghost';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? title}
      accessibilityState={{ disabled: disabled || loading }}
      disabled={disabled || loading}
      onPress={() => {
        haptic('light');
        onPress?.();
      }}
      style={[{ borderRadius: radius.md, opacity: disabled ? 0.4 : 1 }, style]}
    >
      {({ pressed }) => (
        <View style={{ borderRadius: radius.md, backgroundColor: look.edge, paddingBottom: tactile ? (pressed ? 1 : EDGE) : 0, marginTop: tactile && pressed ? EDGE - 1 : 0 }}>
          <View
            style={[
              styles.button,
              { backgroundColor: look.bg, minHeight: h, opacity: !tactile && pressed ? 0.6 : 1 },
            ]}
          >
            {loading ? (
              <ActivityIndicator color={look.fg} />
            ) : (
              <>
                {icon && <Icon name={icon} color={look.fg} size={size === 'lg' ? 20 : 18} strokeWidth={2.4} />}
                <Text style={{ color: look.fg, fontSize: size === 'lg' ? 17 : 15, fontFamily: fonts.heavy, letterSpacing: 0.2 }}>{title}</Text>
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
  /** Highlighted: a thin accent frame (the recommended plan, an upgrade offer). */
  accent?: boolean;
  tone?: 'surface' | 'raised' | 'inverse';
}) {
  const { colors } = useTheme();
  const base: ViewStyle = {
    backgroundColor: tone === 'raised' ? colors.surface2 : tone === 'inverse' ? colors.inverse : colors.surface,
    borderRadius: radius.lg,
    padding: space.lg,
    borderWidth: accent ? 1.5 : 0,
    borderColor: accent ? colors.accent : 'transparent',
  };
  if (!onPress) return <View style={[base, style]}>{children}</View>;
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [base, { transform: [{ scale: pressed ? 0.985 : 1 }], opacity: pressed ? 0.92 : 1 }, style]}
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
export function Eyebrow({ children, color }: { children: ReactNode; color?: string }) {
  return (
    <Txt v="eyebrow" color={color}>
      {children}
    </Txt>
  );
}

/** Screen title block: optional eyebrow line, then a heavy title. */
export function Header({ eyebrow, title, right }: { eyebrow?: string; title: string; right?: ReactNode }) {
  return (
    <Row style={{ justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: space.lg }}>
      <View style={{ flex: 1, gap: 2 }}>
        {eyebrow ? <Eyebrow>{eyebrow}</Eyebrow> : null}
        <Txt v="h1">{title}</Txt>
      </View>
      {right}
    </Row>
  );
}

export function Section({ title, action, children, eyebrow }: { title: string; action?: ReactNode; children: ReactNode; eyebrow?: string }) {
  return (
    <View style={{ marginTop: space.xxl }}>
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
    <Pressable accessibilityRole="button" onPress={onPress} hitSlop={10} style={({ pressed }) => ({ opacity: pressed ? 0.5 : 1 })}>
      <Row gap={2}>
        <Txt v="caption" bold color={colors.textDim}>
          {label}
        </Txt>
        <Icon name="chevron" size={14} color={colors.textDim} strokeWidth={2.4} />
      </Row>
    </Pressable>
  );
}

/** Filter chip. Selected = inverted (light on dark), so orange stays reserved for actions. */
export function Chip({ label, active, onPress, icon }: { label: string; active?: boolean; onPress?: () => void; icon?: IconName }) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      onPress={onPress}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        paddingHorizontal: 14,
        minHeight: 36,
        borderRadius: radius.pill,
        backgroundColor: active ? colors.inverse : 'transparent',
        borderWidth: 1.5,
        borderColor: active ? colors.inverse : colors.surface3,
        opacity: pressed ? 0.7 : 1,
      })}
    >
      {icon && <Icon name={icon} size={15} color={active ? colors.onInverse : colors.textDim} strokeWidth={2.4} />}
      <Text style={{ color: active ? colors.onInverse : colors.text, fontFamily: fonts.bold, fontSize: 14 }}>{label}</Text>
    </Pressable>
  );
}

/** One-of-N control (language, theme, hand): a track with the selected option raised. */
export function Segmented<T extends string>({ options, value, onChange }: { options: { value: T; label: string }[]; value: T; onChange: (v: T) => void }) {
  const { colors } = useTheme();
  return (
    <View style={{ flexDirection: 'row', backgroundColor: colors.surface, borderRadius: radius.md, padding: 4 }}>
      {options.map((o) => {
        const on = o.value === value;
        return (
          <Pressable
            key={o.value}
            accessibilityRole="button"
            accessibilityState={{ selected: on }}
            onPress={() => onChange(o.value)}
            style={{ flex: 1, minHeight: 40, borderRadius: radius.md - 4, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? colors.inverse : 'transparent', paddingHorizontal: 6 }}
          >
            <Text numberOfLines={1} style={{ fontFamily: on ? fonts.heavy : fonts.bold, fontSize: 14, color: on ? colors.onInverse : colors.textDim }}>
              {o.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/** Small square-ish tag (level, category, PRO). */
export function Pill({ label, color, icon, solid }: { label: string; color?: string; icon?: IconName; solid?: boolean }) {
  const { colors } = useTheme();
  const c = color ?? colors.textDim;
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        alignSelf: 'flex-start',
        paddingHorizontal: 7,
        paddingVertical: 2,
        borderRadius: radius.xs,
        backgroundColor: solid ? c : c + '1F',
      }}
    >
      {icon && <Icon name={icon} size={11} color={solid ? '#fff' : c} strokeWidth={2.6} />}
      <Text style={{ color: solid ? '#fff' : c, fontSize: 12, fontFamily: fonts.bold }}>{label}</Text>
    </View>
  );
}

export function ProgressBar({ value, color, height = 6 }: { value: number; color?: string; height?: number }) {
  const { colors } = useTheme();
  return (
    <View style={{ height, borderRadius: height, backgroundColor: colors.surface3, overflow: 'hidden' }}>
      <View style={{ width: `${Math.round(Math.min(1, Math.max(0, value)) * 100)}%`, height, borderRadius: height, backgroundColor: color ?? colors.accent }} />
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

/** A rounded square holding an icon, tinted with its colour. */
export function IconTile({ name, color, size = 40, solid }: { name: IconName; color?: string; size?: number; solid?: boolean }) {
  const { colors } = useTheme();
  const c = color ?? colors.text;
  return (
    <View style={{ width: size, height: size, borderRadius: size * 0.3, alignItems: 'center', justifyContent: 'center', backgroundColor: solid ? c : colors.surface2 }}>
      <Icon name={name} size={size * 0.5} color={solid ? '#fff' : c} strokeWidth={2.2} />
    </View>
  );
}

export function ListItem({
  title,
  subtitle,
  icon,
  iconColor,
  right,
  onPress,
  danger,
}: {
  title: string;
  subtitle?: string;
  icon?: IconName;
  iconColor?: string;
  right?: ReactNode;
  onPress?: () => void;
  danger?: boolean;
}) {
  const { colors } = useTheme();
  const content = (
    <Row style={{ paddingVertical: space.md, minHeight: 60 }}>
      {icon && <IconTile name={icon} size={36} color={danger ? colors.danger : iconColor ?? colors.textDim} />}
      <View style={{ flex: 1 }}>
        <Txt color={danger ? colors.danger : undefined} bold>
          {title}
        </Txt>
        {subtitle ? (
          <Txt v="caption" dim>
            {subtitle}
          </Txt>
        ) : null}
      </View>
      {right ?? (onPress ? <Icon name="chevron" size={16} color={colors.textFaint} strokeWidth={2.4} /> : null)}
    </Row>
  );
  if (!onPress) return content;
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => ({ opacity: pressed ? 0.6 : 1 })}>
      {content}
    </Pressable>
  );
}

/** Grouped list: one surface, rows separated by inset hairlines. */
export function ListGroup({ children }: { children: ReactNode }) {
  const { colors } = useTheme();
  const items = (Array.isArray(children) ? children : [children]).flat().filter(Boolean);
  return (
    <View style={{ backgroundColor: colors.surface, borderRadius: radius.lg, paddingHorizontal: space.lg, paddingVertical: space.xs }}>
      {items.map((c, i) => (
        <View key={i}>
          {i > 0 && <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: colors.border, marginStart: 48 }} />}
          {c}
        </View>
      ))}
    </View>
  );
}

export function ToggleRow({ title, subtitle, value, onChange }: { title: string; subtitle?: string; value: boolean; onChange: (v: boolean) => void }) {
  const { colors } = useTheme();
  return (
    <ListItem
      title={title}
      subtitle={subtitle}
      right={
        // react-native-web positions the thumb with a left-to-right transform, so it slides out of
        // the track in RTL unless the switch itself is laid out LTR.
        <View style={Platform.OS === 'web' ? { direction: 'ltr' } : undefined}>
          <Switch
            value={value}
            onValueChange={onChange}
            trackColor={{ true: colors.accent, false: colors.surface3 }}
            thumbColor="#ffffff"
            {...(Platform.OS === 'web' ? { activeThumbColor: '#ffffff' } : {})}
            accessibilityLabel={title}
          />
        </View>
      }
    />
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
        {...rest}
        style={[
          {
            minHeight: 52,
            borderRadius: radius.md,
            paddingHorizontal: space.md,
            backgroundColor: colors.surface2,
            color: colors.text,
            fontSize: 16,
            fontFamily: fonts.medium,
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

export function Empty({ icon, text }: { icon: IconName; text: string }) {
  const { colors } = useTheme();
  return (
    <View style={{ alignItems: 'center', padding: space.xl, gap: space.md }}>
      <View style={{ width: 64, height: 64, borderRadius: 32, backgroundColor: colors.surface2, alignItems: 'center', justifyContent: 'center' }}>
        <Icon name={icon} size={28} color={colors.textDim} />
      </View>
      <Txt dim center>
        {text}
      </Txt>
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
    borderRadius: radius.md,
  },
});
