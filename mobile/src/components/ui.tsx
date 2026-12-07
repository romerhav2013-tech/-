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
import { font, radius, space, useTheme } from '@/lib/theme';
import { useApp } from '@/providers/AppState';
import { t } from '@/lib/i18n';
import { Icon, type IconName } from './Icon';

/** Shared building blocks so every screen looks consistent in dark and light mode. */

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
  const inner = padded ? { padding: space.lg, paddingBottom: space.xxl * 2 } : undefined;
  return (
    <SafeAreaView edges={edges} style={[{ flex: 1, backgroundColor: colors.bg }, style]}>
      {scroll ? (
        // iOS needs explicit keyboard avoidance; Android resizes the window (adjustResize).
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <ScrollView contentContainerStyle={[inner, READABLE]} keyboardShouldPersistTaps="handled">
            {children}
          </ScrollView>
        </KeyboardAvoidingView>
      ) : (
        <View style={[{ flex: 1 }, inner]}>{children}</View>
      )}
    </SafeAreaView>
  );
}

type Variant = 'caption' | 'body' | 'bodyLg' | 'title' | 'h1' | 'hero' | 'display';

export function Txt({
  children,
  v = 'body',
  dim,
  bold,
  color,
  center,
  style,
  numberOfLines,
}: {
  children: ReactNode;
  v?: Variant;
  dim?: boolean;
  bold?: boolean;
  color?: string;
  center?: boolean;
  style?: StyleProp<TextStyle>;
  numberOfLines?: number;
}) {
  const { colors } = useTheme();
  const heavy = v === 'h1' || v === 'hero' || v === 'display' || v === 'title';
  return (
    <Text
      numberOfLines={numberOfLines}
      style={[
        {
          fontSize: font[v],
          color: color ?? (dim ? colors.textDim : colors.text),
          fontWeight: bold || heavy ? (v === 'display' || v === 'hero' ? '800' : '700') : '400',
          textAlign: center ? 'center' : 'auto',
          lineHeight: v === 'display' ? font.display * 1.05 : undefined,
          fontVariant: v === 'display' || v === 'hero' ? ['tabular-nums'] : undefined,
          writingDirection: 'auto',
        },
        style,
      ]}
    >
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
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  size?: 'md' | 'lg';
  icon?: IconName;
  disabled?: boolean;
  loading?: boolean;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
}) {
  const { colors } = useTheme();
  const haptic = useHaptic();
  const bg =
    variant === 'primary' ? colors.accent : variant === 'danger' ? colors.danger : variant === 'secondary' ? colors.surface2 : 'transparent';
  const fg = variant === 'primary' || variant === 'danger' ? colors.onAccent : variant === 'ghost' ? colors.accent : colors.text;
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
      style={({ pressed }) => [
        styles.button,
        {
          backgroundColor: pressed && variant === 'primary' ? colors.accentPressed : bg,
          minHeight: size === 'lg' ? 56 : 46,
          opacity: disabled ? 0.45 : pressed ? 0.85 : 1,
          borderWidth: variant === 'secondary' ? StyleSheet.hairlineWidth : 0,
          borderColor: colors.border,
        },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={fg} />
      ) : (
        <>
          {icon && <Icon name={icon} color={fg} size={size === 'lg' ? 22 : 18} />}
          <Text style={{ color: fg, fontSize: size === 'lg' ? font.bodyLg : font.body, fontWeight: '700' }}>{title}</Text>
        </>
      )}
    </Pressable>
  );
}

export function Card({
  children,
  onPress,
  style,
  accent,
}: {
  children: ReactNode;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
  accent?: boolean;
}) {
  const { colors } = useTheme();
  const base: ViewStyle = {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: space.lg,
    borderWidth: accent ? 1.5 : StyleSheet.hairlineWidth,
    borderColor: accent ? colors.accent : colors.border,
  };
  if (!onPress) return <View style={[base, style]}>{children}</View>;
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [base, { opacity: pressed ? 0.8 : 1 }, style]}>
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

export function Section({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
  return (
    <View style={{ marginTop: space.xl }}>
      <Row style={{ justifyContent: 'space-between', marginBottom: space.md }}>
        <Txt v="title">{title}</Txt>
        {action}
      </Row>
      {children}
    </View>
  );
}

export function Chip({ label, active, onPress, icon }: { label: string; active?: boolean; onPress?: () => void; icon?: IconName }) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      onPress={onPress}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        paddingHorizontal: space.md,
        minHeight: 38,
        borderRadius: radius.pill,
        backgroundColor: active ? colors.accent : colors.surface2,
      }}
    >
      {icon && <Icon name={icon} size={16} color={active ? colors.onAccent : colors.textDim} />}
      <Text style={{ color: active ? colors.onAccent : colors.text, fontWeight: '600', fontSize: font.caption + 1 }}>{label}</Text>
    </Pressable>
  );
}

export function Pill({ label, color, icon }: { label: string; color?: string; icon?: IconName }) {
  const { colors } = useTheme();
  const c = color ?? colors.accent;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-start', paddingHorizontal: 8, paddingVertical: 3, borderRadius: radius.pill, backgroundColor: c + '22' }}>
      {icon && <Icon name={icon} size={12} color={c} strokeWidth={2.5} />}
      <Text style={{ color: c, fontSize: 12, fontWeight: '700' }}>{label}</Text>
    </View>
  );
}

export function ProgressBar({ value, color, height = 8 }: { value: number; color?: string; height?: number }) {
  const { colors } = useTheme();
  return (
    <View style={{ height, borderRadius: height, backgroundColor: colors.surface2, overflow: 'hidden' }}>
      <View style={{ width: `${Math.round(Math.min(1, Math.max(0, value)) * 100)}%`, height, borderRadius: height, backgroundColor: color ?? colors.accent }} />
    </View>
  );
}

export function ListItem({
  title,
  subtitle,
  icon,
  right,
  onPress,
  danger,
}: {
  title: string;
  subtitle?: string;
  icon?: IconName;
  right?: ReactNode;
  onPress?: () => void;
  danger?: boolean;
}) {
  const { colors } = useTheme();
  const content = (
    <Row style={{ paddingVertical: space.md, minHeight: 56 }}>
      {icon && <Icon name={icon} color={danger ? colors.danger : colors.textDim} size={22} />}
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
      {right ?? (onPress ? <Icon name="chevron" size={18} color={colors.textDim} /> : null)}
    </Row>
  );
  if (!onPress) return content;
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => ({ opacity: pressed ? 0.6 : 1 })}>
      {content}
    </Pressable>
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
            trackColor={{ true: colors.accent, false: colors.surface2 }}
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
      {label ? (
        <Txt v="caption" dim bold>
          {label}
        </Txt>
      ) : null}
      <TextInput
        placeholderTextColor={colors.textDim}
        {...rest}
        style={[
          {
            minHeight: 52,
            borderRadius: radius.md,
            paddingHorizontal: space.md,
            backgroundColor: colors.surface2,
            color: colors.text,
            fontSize: font.body,
            borderWidth: StyleSheet.hairlineWidth,
            borderColor: colors.border,
            textAlign: 'auto',
          },
          style,
        ]}
      />
    </View>
  );
}

export function Stat({ value, label, color }: { value: string | number; label: string; color?: string }) {
  return (
    <View style={{ flex: 1, alignItems: 'center', gap: 2 }}>
      <Txt v="h1" color={color}>
        {value}
      </Txt>
      <Txt v="caption" dim center>
        {label}
      </Txt>
    </View>
  );
}

export function Empty({ icon, text }: { icon: IconName; text: string }) {
  const { colors } = useTheme();
  return (
    <View style={{ alignItems: 'center', padding: space.xl, gap: space.md }}>
      <Icon name={icon} size={40} color={colors.textDim} />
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
        style={{ width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surface2 }}
      >
        <Icon name="close" color={colors.text} size={22} />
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
