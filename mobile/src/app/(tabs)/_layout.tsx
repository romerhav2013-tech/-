import { Pressable, Text, View } from 'react-native';
import { Redirect, Tabs } from 'expo-router';
import type { BottomTabBarProps } from 'expo-router/build/layouts/Tabs';
import { Icon, type IconName } from '@/components/Icon';
import { useHaptic } from '@/components/ui';
import { t } from '@/lib/i18n';
import { fonts, radius, useTheme } from '@/lib/theme';
import { useApp } from '@/providers/AppState';

const TABS: { name: string; icon: IconName; label: () => string }[] = [
  { name: 'index', icon: 'home', label: () => t('tabs.home') },
  { name: 'library', icon: 'grid', label: () => t('tabs.library') },
  { name: 'coach', icon: 'sparkles', label: () => t('tabs.ai') },
  { name: 'progress', icon: 'chart', label: () => t('tabs.progress') },
  { name: 'profile', icon: 'user', label: () => t('tabs.profile') },
];

/** Own tab bar: the active tab gets a solid pill behind its icon; the rest stay quiet. */
function TabBar({ state, emitter, navigateToTab, insets }: BottomTabBarProps) {
  const { colors } = useTheme();
  const haptic = useHaptic();
  return (
    <View
      style={{
        flexDirection: 'row',
        backgroundColor: colors.bg,
        borderTopWidth: 1,
        borderTopColor: colors.surface2,
        paddingTop: 8,
        paddingBottom: Math.max(insets.bottom, 10),
        paddingHorizontal: 6,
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
              if (!focused && !event.defaultPrevented) {
                haptic('light');
                navigateToTab(route.key);
              }
            }}
            style={{ flex: 1, alignItems: 'center', gap: 4 }}
          >
            <View
              style={{
                width: 56,
                height: 32,
                borderRadius: radius.pill,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: focused ? colors.inverse : 'transparent',
              }}
            >
              <Icon name={tab.icon} size={21} color={focused ? colors.onInverse : colors.textDim} strokeWidth={focused ? 2.4 : 2} />
            </View>
            <Text
              numberOfLines={1}
              style={{ fontSize: 11, fontFamily: focused ? fonts.heavy : fonts.medium, color: focused ? colors.text : colors.textDim }}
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
