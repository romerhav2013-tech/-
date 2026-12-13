import { useColorScheme, type TextStyle } from 'react-native';
import { useApp } from '@/providers/AppState';

/**
 * Design tokens — "Arena": a table-tennis hall at night. A near-black, warm-neutral canvas
 * (no navy tint), one hot accent taken from the ball, and the table's court blue as the
 * second, calmer colour. Rules (see docs/DESIGN-HE.md):
 *  - Orange is spent on the one most important action of a screen and on "live" moments.
 *  - Surfaces are separated by tone, not by outlines.
 *  - Numbers are set in a condensed sports face; words in Heebo.
 */
export const palette = {
  accent: '#FF6A1A',
  accentPressed: '#E85A0C',
  /** The darker edge under tactile buttons. */
  accentEdge: '#B8460A',
  onAccent: '#FFFFFF',
  court: '#2F6FE0',
  courtEdge: '#1F4FA8',
  success: '#22C55E',
  danger: '#FF3B4A',
  warning: '#FFC21A',
  info: '#2F6FE0',
  gold: '#F5B83D',
};

const dark = {
  bg: '#0B0B0D',
  surface: '#161619',
  surface2: '#202024',
  surface3: '#2B2B31',
  border: '#2B2B31',
  text: '#F4F3EF',
  textDim: '#A3A1AA',
  textFaint: '#6E6C75',
  /** Inverted chip / selected segment. */
  inverse: '#F4F3EF',
  onInverse: '#0B0B0D',
  rest: '#2F6FE0',
  overlay: 'rgba(5,5,7,0.78)',
  /** Soft glow behind the accent (hero art, live timer). */
  glow: 'rgba(255,106,26,0.16)',
};

const light: typeof dark = {
  bg: '#F3F2EE',
  surface: '#FFFFFF',
  surface2: '#EAE8E2',
  surface3: '#DCD9D1',
  border: '#DCD9D1',
  text: '#121214',
  textDim: '#5C5A62',
  textFaint: '#8E8C94',
  inverse: '#121214',
  onInverse: '#FFFFFF',
  rest: '#2563EB',
  overlay: 'rgba(18,18,20,0.45)',
  glow: 'rgba(255,106,26,0.12)',
};

export type Colors = typeof dark & typeof palette;

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 };
/** Large containers get large radii, small controls small ones (never one radius for all). */
export const radius = { xs: 6, sm: 10, md: 14, lg: 22, pill: 999 };

/** Font families (loaded in app/_layout). On Android a custom font's weight comes from its family. */
export const fonts = {
  regular: 'Heebo_400Regular',
  medium: 'Heebo_500Medium',
  bold: 'Heebo_700Bold',
  heavy: 'Heebo_800ExtraBold',
  black: 'Heebo_900Black',
  num: 'BarlowCondensed_700Bold',
  numHeavy: 'BarlowCondensed_800ExtraBold',
};

export const font = {
  micro: 11,
  caption: 13,
  body: 16,
  bodyLg: 18,
  title: 22,
  h1: 32,
  hero: 44,
  display: 132, // workout timer
};

/** The type scale. Each entry is a complete text style. */
export const type: Record<'eyebrow' | 'caption' | 'body' | 'bodyLg' | 'title' | 'h1' | 'hero' | 'display', TextStyle> = {
  eyebrow: { fontFamily: fonts.bold, fontSize: 12, letterSpacing: 0.4, lineHeight: 16 },
  caption: { fontFamily: fonts.medium, fontSize: font.caption, lineHeight: 18 },
  body: { fontFamily: fonts.regular, fontSize: font.body, lineHeight: 24 },
  bodyLg: { fontFamily: fonts.medium, fontSize: font.bodyLg, lineHeight: 26 },
  title: { fontFamily: fonts.heavy, fontSize: font.title, lineHeight: 28, letterSpacing: -0.2 },
  h1: { fontFamily: fonts.black, fontSize: font.h1, lineHeight: 38, letterSpacing: -0.6 },
  hero: { fontFamily: fonts.numHeavy, fontSize: font.hero, lineHeight: 48 },
  display: { fontFamily: fonts.numHeavy, fontSize: font.display, lineHeight: font.display * 1.02 },
};

/** Map a bold flag onto the matching family (weights must not be faked on Android). */
export function boldFamily(base: TextStyle): string {
  if (base.fontFamily === fonts.regular || base.fontFamily === fonts.medium) return fonts.bold;
  return base.fontFamily as string;
}

/** One colour per drill category, used for the category tile and nowhere else. */
export const CATEGORY_COLORS: Record<string, string> = {
  fh: '#FF6A1A',
  bh: '#2F6FE0',
  sv: '#A66BFF',
  rc: '#14B8A6',
  fw: '#E8B21A',
  ts: '#FF3B4A',
  ch: '#EC4899',
  bl: '#22C55E',
};

export function useTheme() {
  const system = useColorScheme();
  const { settings } = useApp();
  const mode = settings.themeMode === 'system' ? (system ?? 'dark') : settings.themeMode;
  const isDark = mode === 'dark';
  const colors: Colors = { ...(isDark ? dark : light), ...palette };
  return { colors, isDark };
}
