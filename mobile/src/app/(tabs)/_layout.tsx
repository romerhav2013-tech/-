import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Redirect, Tabs } from 'expo-router';
import type { BottomTabBarProps } from 'expo-router/build/layouts/Tabs';
import { Icon, type IconName } from '@/components/Icon';
import { t } from '@/lib/i18n';
import { fonts, useTheme } from '@/lib/theme';
import { useApp } from '@/providers/AppState';

const TABS: { name: string; icon: IconName; label: () => string }[] = [
  { name: 'index', icon: 'home', label: () => t('tabs.home') },
  { name: 'library', icon: 'grid', label: () => t('tabs.library') },
  { name: 'coach', icon: 'video', label: () => t('tabs.ai') },
  { name: 'progress', icon: 'chart', label: () => t('tabs.progress') },
  { name: 'profile', icon: 'user', label: () => t('tabs.profile') },
];

/**
 * Own tab bar. The active tab is marked the way the table marks its edge: a 2 px line on top,
 * plus full-strength icon and label. No pill, no haptic (plain navigation).
 */
function TabBar({ state, emitter, navigateToTab, insets }: BottomTabBarProps) {
  const { colors } = useTheme();
  return (
    <View
      style={{
        flexDirection: 'row',
        backgroundColor: colors.bg,
        borderTopWidth: StyleSheet.hairlineWidth,
        borderTopColor: colors.border,
        paddingBottom: Math.max(insets.bottom, 8),
        paddingHorizontal: 4,
      }}
    >
      {state.routes.map((route, i) => {
        const tab = TABS.find((x) => x.name === route.name);
        if (!tab) return null;
        const focused = state.index === i;
        return (
          <Pressable
            key={route.key}
            accessibilityRole="tab"
            accessibilityState={{ selected: focused }}
            accessibilityLabel={tab.label()}
            onPress={() => {
              const event = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
              if (!focused && !event.defaultPrevented) navigateToTab(route.key);
            }}
            style={({ pressed }) => ({ flex: 1, alignItems: 'center', gap: 4, paddingTop: 10, minHeight: 56, opacity: pressed ? 0.6 : 1 })}
          >
            <View style={{ position: 'absolute', top: 0, width: 28, height: 2, backgroundColor: focused ? colors.line : 'transparent' }} />
            <Icon name={tab.icon} size={22} color={focused ? colors.text : colors.textFaint} strokeWidth={focused ? 2 : 1.8} />
            <Text
              numberOfLines={1}
              maxFontSizeMultiplier={1.3}
              style={{ fontSize: 11, lineHeight: 14, fontFamily: focused ? fonts.semibold : fonts.regular, color: focused ? colors.text : colors.textDim }}
            >
              {tab.label()}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export default function TabsLayout() {
  const { settings } = useApp(); // also re-renders labels on language change
  if (!settings.onboarded) return <Redirect href="/onboarding" />;
  return (
    <Tabs screenOptions={{ headerShown: false }} tabBar={(props) => <TabBar {...props} />}>
      {TABS.map((tab) => (
        <Tabs.Screen key={tab.name} name={tab.name} options={{ title: tab.label() }} />
      ))}
    </Tabs>
  );
}
