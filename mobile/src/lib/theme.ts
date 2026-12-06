import { useColorScheme } from 'react-native';
import { useApp } from '@/providers/AppState';

/**
 * Design tokens. Sporty and high-contrast: deep navy + energetic orange.
 * Workout mode uses the `display` sizes so the timer is readable from a few metres away.
 */
export const palette = {
  accent: '#FF7A1A',
  accentPressed: '#E5620A',
  onAccent: '#FFFFFF',
  success: '#22C55E',
  danger: '#EF4444',
  warning: '#F59E0B',
  info: '#3B82F6',
  gold: '#FBBF24',
};

const dark = {
  bg: '#0B1220',
  surface: '#131C2E',
  surface2: '#1B2640',
  border: '#26324A',
  text: '#E8EDF7',
  textDim: '#93A0B8',
  rest: '#3B82F6',
  overlay: 'rgba(5,9,18,0.72)',
};

const light: typeof dark = {
  bg: '#F4F6FA',
  surface: '#FFFFFF',
  surface2: '#EDF1F7',
  border: '#D9E0EB',
  text: '#0B1220',
  textDim: '#59657D',
  rest: '#2563EB',
  overlay: 'rgba(11,18,32,0.45)',
};

export type Colors = typeof dark & typeof palette;

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 };
export const radius = { sm: 10, md: 14, lg: 20, pill: 999 };
export const font = {
  caption: 13,
  body: 16,
  bodyLg: 18,
  title: 22,
  h1: 30,
  hero: 44,
  display: 112, // workout timer
};

export function useTheme() {
  const system = useColorScheme();
  const { settings } = useApp();
  const mode = settings.themeMode === 'system' ? (system ?? 'dark') : settings.themeMode;
  const isDark = mode === 'dark';
  const colors: Colors = { ...(isDark ? dark : light), ...palette };
  return { colors, isDark };
}
