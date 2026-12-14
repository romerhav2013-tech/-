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
  /** The table top, for the session card: the same blue in both themes. */
  table: '#1F5BD6',
  tableEdge: '#163F96',
  /** Premium: a violet card with a yellow ball badge. */
  pro: '#6A3DE8',
  proEdge: '#4A25B0',
  ball: '#FFC21A',
  success: '#2E9E63',
  successEdge: '#1F7448',
  danger: '#D93A3A', // red rubber
  dangerEdge: '#9E2626',
  warning: '#E3A21A',
  gold: '#D9A53A', // medals only
  white: '#FFFFFF',
};

const dark = {
  bg: '#111829',
  surface: '#1A2238',
  surface2: '#232D47',
  surface3: '#313D5C',
  border: '#2A3552',
  text: '#F4F6FB',
  textDim: '#A3ADC4',
  textFaint: '#6F7A96',
  /** Selected chip / segment. */
  inverse: '#F2F1EC',
  onInverse: '#111829',
  /** Primary button: the table's blue. */
  cta: '#3D7BEA',
  ctaEdge: '#2A5BB5',
  onCta: '#FFFFFF',
  /** The table's blue, lifted to read on dark. */
  accent: '#4C86F0',
  accentEdge: '#2F5FB8',
  onAccent: '#FFFFFF',
  /** The ball. */
  live: '#FF6A1A',
  liveEdge: '#B8460A',
  onLive: '#FFFFFF',
  line: '#F2F1EC',
  overlay: 'rgba(8,12,24,0.72)',
};

const light: typeof dark = {
  bg: '#F1F4FA',
  surface: '#FFFFFF',
  surface2: '#E6EBF4',
  surface3: '#D3DBE9',
  border: '#DCE2EE',
  text: '#0F1526',
  textDim: '#556079',
  textFaint: '#8892A8',
  inverse: '#111214',
  onInverse: '#F1F4FA',
  cta: '#2563EB',
  ctaEdge: '#1A47B0',
  onCta: '#FFFFFF',
  accent: '#2563EB',
  accentEdge: '#1A47B0',
  onAccent: '#FFFFFF',
  live: '#E2540A',
  liveEdge: '#A63D06',
  onLive: '#FFFFFF',
  line: '#111214',
  overlay: 'rgba(17,18,20,0.45)',
};

export type Colors = typeof dark & typeof palette;

/**
 * One colour per drill category, used for chips, row markers and plan tags, so a glance at a
 * list shows what kind of training it is. All read with white text except the yellow.
 */
export const catColors: Record<'fh' | 'bh' | 'sv' | 'rc' | 'fw' | 'ts' | 'ch' | 'bl', { bg: string; fg: string }> = {
  fh: { bg: '#FF6A1A', fg: '#FFFFFF' }, // forehand: the ball
  bh: { bg: '#2F6FE8', fg: '#FFFFFF' }, // backhand: the table
  sv: { bg: '#8B4DF0', fg: '#FFFFFF' }, // serve
  rc: { bg: '#0EA5A0', fg: '#FFFFFF' }, // receive
  fw: { bg: '#22A653', fg: '#FFFFFF' }, // footwork: the green table
  ts: { bg: '#E5363D', fg: '#FFFFFF' }, // topspin: red rubber
  ch: { bg: '#E0458E', fg: '#FFFFFF' }, // short game
  bl: { bg: '#FFC21A', fg: '#1A1405' }, // block: the yellow ball
};
/** Accent hues for figures and medals, in a fixed order. */
export const hues = ['#FF6A1A', '#2F6FE8', '#22A653', '#8B4DF0', '#E0458E', '#0EA5A0', '#E5363D', '#FFC21A'];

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
