import { useColorScheme, type TextStyle } from 'react-native';
import { useApp } from '@/providers/AppState';

/**
 * Design tokens: "paper and magazine" (see docs/DESIGN-HE.md and .claude/skills/tt-design).
 * The app reads like a well-set sports page: warm paper, ink type, a serif for headlines,
 * thin rules and generous white space. One colour carries meaning: the orange ball, for
 * the live moment (a running drill, the session result) and the one action that matters.
 * Rest and quiet states use a calm slate blue (the table, seen in shadow).
 * Dark mode is the same page at night: warm ink, not navy.
 */
export const palette = {
  /** The table, for the session card: deep slate, the same in both themes. */
  table: '#24384F',
  tableEdge: '#172638',
  /** The ball. */
  ball: '#E8611A',
  success: '#3F7D58',
  successEdge: '#2C5C40',
  danger: '#B3412E', // red rubber, muted
  dangerEdge: '#842D1F',
  warning: '#C08A2A',
  gold: '#B8913E', // medals only
  white: '#FFFFFF',
};

const dark = {
  bg: '#1A1815',
  surface: '#23201C',
  surface2: '#2C2924',
  surface3: '#3A362F',
  border: '#36322B',
  text: '#F2EDE4',
  textDim: '#B5AC9F',
  textFaint: '#7F776B',
  /** Selected chip / segment. */
  inverse: '#F2EDE4',
  onInverse: '#1A1815',
  /** Primary button: paper on ink. */
  cta: '#F2EDE4',
  ctaEdge: '#C9C1B4',
  onCta: '#1A1815',
  /** Links, selection, progress: the ball, softened for night. */
  accent: '#F07A3A',
  accentEdge: '#B9541F',
  onAccent: '#1A1815',
  /** The ball: the live moment. */
  live: '#F07A3A',
  liveEdge: '#B9541F',
  onLive: '#1A1815',
  /** Rest between drills: the table in shadow, calm slate. */
  rest: '#8FA9C6',
  onRest: '#1A1815',
  line: '#F2EDE4',
  overlay: 'rgba(14,12,10,0.72)',
};

const light: typeof dark = {
  bg: '#F2EDE4',
  surface: '#FAF7F1',
  surface2: '#E9E2D6',
  surface3: '#DCD3C4',
  border: '#DDD5C7',
  text: '#1C1A17',
  textDim: '#5E574E',
  textFaint: '#8E857A',
  inverse: '#1C1A17',
  onInverse: '#F2EDE4',
  /** Primary button: ink on paper. */
  cta: '#1C1A17',
  ctaEdge: '#000000',
  onCta: '#F2EDE4',
  accent: '#C4501A',
  accentEdge: '#933A11',
  onAccent: '#FFFFFF',
  live: '#E8611A',
  liveEdge: '#A9450F',
  onLive: '#FFFFFF',
  rest: '#3E5A78',
  onRest: '#FFFFFF',
  line: '#1C1A17',
  overlay: 'rgba(28,26,23,0.45)',
};

export type Colors = typeof dark & typeof palette;

/** Two colours only: the ball and the table. Used in this order for figures and medals. */
export const hues = ['#E8611A', '#24384F'];

/** 4 pt grid. Screen edges use lg (16) everywhere. */
export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 };
/** Radius by role: controls 8, cards 14; pills only for tiny status marks. */
export const radius = { xs: 4, sm: 8, md: 10, lg: 14, pill: 999 };

/**
 * Font families (loaded in app/_layout). On Android a custom font's weight comes from its
 * family, so never set fontWeight.
 *  - Assistant: the interface text (Hebrew and Latin, quiet and open).
 *  - Frank Ruhl Libre: headlines and the numbers that matter, like a newspaper's.
 */
export const fonts = {
  regular: 'Assistant_400Regular',
  medium: 'Assistant_500Medium',
  semibold: 'Assistant_600SemiBold',
  bold: 'Assistant_700Bold',
  display: 'FrankRuhlLibre_500Medium',
  displayLight: 'FrankRuhlLibre_300Light',
  num: 'FrankRuhlLibre_500Medium',
  numHeavy: 'FrankRuhlLibre_700Bold',
};

export const font = {
  micro: 11,
  caption: 13,
  body: 16,
  bodyLg: 18,
  title: 20,
  h1: 30,
  hero: 44,
  display: 132, // workout timer
};

/** The type scale. Each entry is a complete text style. Letter spacing stays 0 on Hebrew. */
export const type: Record<'eyebrow' | 'caption' | 'body' | 'bodyLg' | 'title' | 'h1' | 'hero' | 'display', TextStyle> = {
  eyebrow: { fontFamily: fonts.medium, fontSize: 13, lineHeight: 18 },
  caption: { fontFamily: fonts.regular, fontSize: font.caption, lineHeight: 18 },
  body: { fontFamily: fonts.regular, fontSize: font.body, lineHeight: 24 },
  bodyLg: { fontFamily: fonts.medium, fontSize: font.bodyLg, lineHeight: 26 },
  title: { fontFamily: fonts.display, fontSize: font.title + 2, lineHeight: 28 },
  h1: { fontFamily: fonts.display, fontSize: font.h1 + 4, lineHeight: 40 },
  hero: { fontFamily: fonts.num, fontSize: font.hero, lineHeight: 52 },
  display: { fontFamily: fonts.num, fontSize: font.display, lineHeight: font.display * 1.02 },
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
