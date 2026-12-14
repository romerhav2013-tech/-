import { useEffect } from 'react';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider, router, SplashScreen } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AppProvider, useApp } from '@/providers/AppState';
import { AuthProvider } from '@/providers/Auth';
import { SubscriptionProvider } from '@/providers/Subscription';
import { useTheme } from '@/lib/theme';
import { initSounds } from '@/lib/sounds';
import { useBackgroundServices } from '@/lib/sync';
import { Notifications } from '@/lib/notifications';
import { useFonts } from 'expo-font';
import { Rubik_400Regular, Rubik_500Medium, Rubik_600SemiBold, Rubik_700Bold } from '@expo-google-fonts/rubik';
import { Karantina_700Bold } from '@expo-google-fonts/karantina';
import { BarlowCondensed_700Bold, BarlowCondensed_800ExtraBold } from '@expo-google-fonts/barlow-condensed';

SplashScreen.preventAutoHideAsync().catch(() => {});

/**
 * Root layout: providers (local state → auth → subscription), theme, and the stack.
 * Until onboarding is finished the tab layout redirects to /onboarding.
 */
export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <AppProvider>
          <WhenReady />
        </AppProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

function WhenReady() {
  const { ready: stateReady } = useApp();
  // The app's own typefaces (bundled, so they load offline). A font error never blocks the app.
  const [fontsLoaded, fontError] = useFonts({
    Rubik_400Regular,
    Rubik_500Medium,
    Rubik_600SemiBold,
    Rubik_700Bold,
    Karantina_700Bold,
    BarlowCondensed_700Bold,
    BarlowCondensed_800ExtraBold,
  });
  const ready = stateReady && (fontsLoaded || !!fontError);
  useEffect(() => {
    if (ready) SplashScreen.hideAsync().catch(() => {});
  }, [ready]);
  if (!ready) return null;
  return (
    <AuthProvider>
      <SubscriptionProvider>
        <RootStack />
      </SubscriptionProvider>
    </AuthProvider>
  );
}

function RootStack() {
  const { colors, isDark } = useTheme();
  useBackgroundServices();

  useEffect(() => {
    initSounds();
    // Open the screen a tapped notification points to (e.g. the weekly summary).
    const sub = Notifications.addNotificationResponseReceivedListener((r) => {
      const url = r.notification.request.content.data?.url;
      if (typeof url === 'string') router.push(url as never);
    });
    return () => sub.remove();
  }, []);

  const base = isDark ? DarkTheme : DefaultTheme;
  const navTheme = {
    ...base,
    colors: { ...base.colors, background: colors.bg, card: colors.surface, text: colors.text, border: colors.border, primary: colors.accent },
  };

  return (
    <ThemeProvider value={navTheme}>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg } }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="onboarding" options={{ gestureEnabled: false }} />
        <Stack.Screen name="workout" options={{ presentation: 'fullScreenModal', gestureEnabled: false, animation: 'fade' }} />
        <Stack.Screen name="summary" options={{ gestureEnabled: false }} />
        <Stack.Screen name="paywall" options={{ presentation: 'modal' }} />
        <Stack.Screen name="auth" options={{ presentation: 'modal' }} />
        <Stack.Screen name="consent" options={{ presentation: 'modal' }} />
      </Stack>
    </ThemeProvider>
  );
}
