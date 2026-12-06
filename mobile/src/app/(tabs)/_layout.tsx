import { Redirect, Tabs } from 'expo-router';
import { Icon, type IconName } from '@/components/Icon';
import { t } from '@/lib/i18n';
import { useTheme } from '@/lib/theme';
import { useApp } from '@/providers/AppState';

const TABS: { name: string; icon: IconName; label: () => string }[] = [
  { name: 'index', icon: 'home', label: () => t('tabs.home') },
  { name: 'library', icon: 'grid', label: () => t('tabs.library') },
  { name: 'coach', icon: 'sparkles', label: () => t('tabs.ai') },
  { name: 'progress', icon: 'chart', label: () => t('tabs.progress') },
  { name: 'profile', icon: 'user', label: () => t('tabs.profile') },
];

export default function TabsLayout() {
  const { colors } = useTheme();
  const { settings } = useApp(); // also re-renders labels on language change
  if (!settings.onboarded) return <Redirect href="/onboarding" />;
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.accent,
        tabBarInactiveTintColor: colors.textDim,
        tabBarStyle: { backgroundColor: colors.surface, borderTopColor: colors.border, height: 64, paddingTop: 6 },
        tabBarLabelStyle: { fontSize: 12, fontWeight: '600' },
      }}
    >
      {TABS.map((tab) => (
        <Tabs.Screen
          key={tab.name}
          name={tab.name}
          options={{
            title: tab.label(),
            tabBarIcon: ({ color, size }) => <Icon name={tab.icon} color={String(color)} size={size ?? 24} />,
          }}
        />
      ))}
    </Tabs>
  );
}
