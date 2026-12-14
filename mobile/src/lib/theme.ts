import { useColorScheme, type TextStyle } from 'react-native';
import { useApp } from '@/providers/AppState';

/**
 * Design tokens: "the playing hall" (see docs/DESIGN-HE.md and .claude/skills/tt-design).
 * Every colour names what in the hall it comes from:
 *  - surfaces: the hall's neutral floor and walls (graphite at night, light by day), no tint;
 *  - brand: the table's blue top, used for selection, progress and links;
 *  - live: the orange ball, only on live moments (a running drill, the session result);
 *  - line: the table's white line, the one divider/progress language.
 * The primary button is ink on light and chalk-white on dark, so the brand colour is not
 * spent on every button.
 */
export const palette = {
  success: '#2E9E63',
  successEdge: '#1F7448',
  danger: '#D93A3A', // red rubber
  dangerEdge: '#9E2626',
  warning: '#E3A21A',
  gold: '#D9A53A', // medals only
  white: '#FFFFFF',
};

const dark = {
  bg: '#0F1012',
  surface: '#18191C',
  surface2: '#222327',
  surface3: '#2E2F34',
  border: '#2A2B30',
  text: '#F2F1EC',
  textDim: '#9C9BA3',
  textFaint: '#6B6A72',
  /** Selected chip / segment. */
  inverse: '#F2F1EC',
  onInverse: '#0F1012',
  /** Primary button: chalk on the dark floor. */
  cta: '#F2F1EC',
  ctaEdge: '#B9B7B0',
  onCta: '#0F1012',
  /** The table's blue, lifted to read on dark. */
  accent: '#4C86F0',
  accentEdge: '#2F5FB8',
  onAccent: '#FFFFFF',
  /** The ball. */
  live: '#FF6A1A',
  liveEdge: '#B8460A',
  onLive: '#FFFFFF',
  line: '#F2F1EC',
  overlay: 'rgba(8,8,10,0.78)',
};

const light: typeof dark = {
  bg: '#F4F3EF',
  surface: '#FFFFFF',
  surface2: '#ECEAE4',
  surface3: '#DDDAD2',
  border: '#DDDAD2',
  text: '#111214',
  textDim: '#5E5D64',
  textFaint: '#8C8B92',
  inverse: '#111214',
  onInverse: '#F4F3EF',
  cta: '#111214',
  ctaEdge: '#000000',
  onCta: '#F4F3EF',
  accent: '#1D4FB8',
  accentEdge: '#143A8A',
  onAccent: '#FFFFFF',
  live: '#E2540A',
  liveEdge: '#A63D06',
  onLive: '#FFFFFF',
  line: '#111214',
  overlay: 'rgba(17,18,20,0.45)',
};

export type Colors = typeof dark & typeof palette;

/** 4 pt grid. Screen edges use lg (16) everywhere. */
export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 };
/** Radius by role: controls 10, cards 16; pills only for tiny status marks. */
export const radius = { xs: 6, sm: 10, md: 12, lg: 16, pill: 999 };

/**
 * Font families (loaded in app/_layout). On Android a custom font's weight comes from its
 * family, so never set fontWeight.
 *  - Rubik: the interface (Hebrew and Latin from one design).
 *  - Karantina: screen titles only, short, like a sports poster.
 *  - Barlow Condensed: every number that matters, like a scoreboard.
 */
export const fonts = {
  regular: 'Rubik_400Regular',
  medium: 'Rubik_500Medium',
  semibold: 'Rubik_600SemiBold',
  bold: 'Rubik_700Bold',
  display: 'Karantina_700Bold',
  num: 'BarlowCondensed_700Bold',
  numHeavy: 'BarlowCondensed_800ExtraBold',
};

export const font = {
  micro: 11,
  caption: 13,
  body: 16,
  bodyLg: 18,
  title: 20,
  h1: 46,
  hero: 44,
  display: 132, // workout timer
};

/** The type scale. Each entry is a complete text style. Letter spacing stays 0 on Hebrew. */
export const type: Record<'eyebrow' | 'caption' | 'body' | 'bodyLg' | 'title' | 'h1' | 'hero' | 'display', TextStyle> = {
  eyebrow: { fontFamily: fonts.medium, fontSize: 13, lineHeight: 18 },
  caption: { fontFamily: fonts.regular, fontSize: font.caption, lineHeight: 18 },
  body: { fontFamily: fonts.regular, fontSize: font.body, lineHeight: 24 },
  bodyLg: { fontFamily: fonts.medium, fontSize: font.bodyLg, lineHeight: 26 },
  title: { fontFamily: fonts.semibold, fontSize: font.title, lineHeight: 26 },
  h1: { fontFamily: fonts.display, fontSize: font.h1, lineHeight: 52 },
  hero: { fontFamily: fonts.numHeavy, fontSize: font.hero, lineHeight: 48 },
  display: { fontFamily: fonts.numHeavy, fontSize: font.display, lineHeight: font.display * 1.02 },
};

/** Map a bold flag onto the matching family (weights must not be faked on Android). */
export function boldFamily(base: TextStyle): string {
  if (base.fontFamily === fonts.regular) return fonts.medium;
  if (base.fontFamily === fonts.medium) return fonts.semibold;
  return base.fontFamily as string;
}

export function useTheme() {
  const system = useColorScheme();
  const { settings } = useApp();
  // Halls are bright: with no system preference, start light.
  const mode = settings.themeMode === 'system' ? (system ?? 'light') : settings.themeMode;
  const isDark = mode === 'dark';
  const colors: Colors = { ...(isDark ? dark : light), ...palette };
  return { colors, isDark };
}
