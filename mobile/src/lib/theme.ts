import { useColorScheme, type TextStyle } from 'react-native';
import { useApp } from '@/providers/AppState';

/**
 * Design tokens: "clean cards" (see docs/DESIGN-HE.md section 15 and .claude/skills/tt-design).
 * White cards on a light grey page, bold sans type, a picture for every drill. One blue, taken
 * from the playing table, carries actions and selection. The ball's orange marks the live moment
 * (a running drill) and the player in the pictures. Dark mode is the hall at night: deep navy.
 */
export const palette = {
  /** The table top under the lamp. */
  table: '#1F63C6',
  tableEdge: '#123D7E',
  /** The net and its posts, on the umpire's scoreboard. */
  net: '#0A1428',
  /** The ball. */
  ball: '#FF6B1A',
  success: '#16A05A',
  successEdge: '#0F7A44',
  danger: '#DC3D3D', // red rubber
  dangerEdge: '#A82929',
  warning: '#EF8A17',
  gold: '#D9A21E', // medals only
  white: '#FFFFFF',
};

const dark = {
  bg: '#0B1120',
  surface: '#141C2E',
  surface2: '#1C2640',
  surface3: '#2A3654',
  border: '#26314A',
  text: '#F2F5FB',
  textDim: '#A7B1C6',
  textFaint: '#6F7A92',
  /** Selected chip / segment: the blue, filled. */
  inverse: '#2F6BEF',
  onInverse: '#FFFFFF',
  /** Primary button: white on the table blue. */
  cta: '#2F6BEF',
  ctaEdge: '#2153C4',
  onCta: '#FFFFFF',
  /** Links, selection, progress: the blue, lifted for a dark page. */
  accent: '#7FA6F8',
  accentEdge: '#4D82F5',
  onAccent: '#0B1120',
  /** A pale blue plate behind selected rows and badges. */
  accentSoft: '#1B2B52',
  /** The ball: the live moment. */
  live: '#FF7A2E',
  liveEdge: '#D9520A',
  onLive: '#0B1120',
  /** Rest between drills: the table blue. */
  rest: '#6E9BF7',
  onRest: '#0B1120',
  line: '#7FA6F8',
  overlay: 'rgba(5,8,16,0.72)',
};

const light: typeof dark = {
  bg: '#F3F5F9',
  surface: '#FFFFFF',
  surface2: '#EEF1F6',
  surface3: '#E1E6EE',
  border: '#E2E7EF',
  text: '#0E1726',
  textDim: '#5A6578',
  textFaint: '#8F9AAE',
  inverse: '#1F66E0',
  onInverse: '#FFFFFF',
  cta: '#1F66E0',
  ctaEdge: '#174FB0',
  onCta: '#FFFFFF',
  accent: '#1F66E0',
  accentEdge: '#174FB0',
  onAccent: '#FFFFFF',
  accentSoft: '#E8F0FE',
  live: '#F05A14',
  liveEdge: '#C2470D',
  onLive: '#FFFFFF',
  rest: '#1F66E0',
  onRest: '#FFFFFF',
  line: '#1F66E0',
  overlay: 'rgba(14,23,38,0.45)',
};

export type Colors = typeof dark & typeof palette;

/** The table blue and the ball, in this order, for figures and medals. */
export const hues = ['#1F66E0', '#F05A14'];

/** Difficulty, as a coloured dot beside the level's name: easy green, middle orange, hard red. */
export function levelColor(level: number, colors: Colors): string {
  return level <= 1 ? colors.success : level === 2 ? colors.warning : colors.danger;
}

/** 4 pt grid. Screen edges use lg (16) everywhere. */
export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 };
/** Radius by role: small controls 10, pictures 14, cards 18, buttons and chips are pills. */
export const radius = { xs: 6, sm: 10, md: 14, lg: 18, pill: 999 };

/**
 * Font families (loaded in app/_layout). On Android a custom font's weight comes from its
 * family, so never set fontWeight. One family, Assistant (Hebrew and Latin), in five weights:
 * 800 for screen titles and the numbers that matter, 700 for card titles, 400 to 600 for the rest.
 */
export const fonts = {
  regular: 'Assistant_400Regular',
  medium: 'Assistant_500Medium',
  semibold: 'Assistant_600SemiBold',
  bold: 'Assistant_700Bold',
  heavy: 'Assistant_800ExtraBold',
  display: 'Assistant_800ExtraBold',
  num: 'Assistant_700Bold',
  numHeavy: 'Assistant_800ExtraBold',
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
  eyebrow: { fontFamily: fonts.semibold, fontSize: 13, lineHeight: 18 },
  caption: { fontFamily: fonts.regular, fontSize: font.caption, lineHeight: 18 },
  body: { fontFamily: fonts.regular, fontSize: font.body, lineHeight: 24 },
  bodyLg: { fontFamily: fonts.medium, fontSize: font.bodyLg, lineHeight: 26 },
  title: { fontFamily: fonts.bold, fontSize: font.title, lineHeight: 26 },
  h1: { fontFamily: fonts.display, fontSize: font.h1, lineHeight: 38 },
  hero: { fontFamily: fonts.numHeavy, fontSize: font.hero, lineHeight: 52 },
  display: { fontFamily: fonts.numHeavy, fontSize: font.display, lineHeight: font.display * 1.04 },
};

/** Map a bold flag onto the matching family (weights must not be faked on Android). */
export function boldFamily(base: TextStyle): string {
  if (base.fontFamily === fonts.regular) return fonts.semibold;
  if (base.fontFamily === fonts.medium || base.fontFamily === fonts.semibold) return fonts.bold;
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
