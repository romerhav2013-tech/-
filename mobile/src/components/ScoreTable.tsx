import type { ReactNode } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import { radius, useTheme } from '@/lib/theme';

/**
 * The umpire's scoreboard drawn as the table seen from the umpire's chair: the blue top inside
 * its dark apron, the white edge line, the white centre line, and the net across the middle
 * with its two posts sticking out. Each player's half holds their score. Children are the two
 * halves, start side first.
 */
export function ScoreTable({ children, style, compact, centreLine = true }: { children: ReactNode; style?: StyleProp<ViewStyle>; compact?: boolean; centreLine?: boolean }) {
  const { colors } = useTheme();
  const post = compact ? 6 : 10;
  return (
    <View style={[{ backgroundColor: colors.tableEdge, borderRadius: radius.lg + 4, padding: compact ? 4 : 5 }, style]}>
      <View style={{ flex: 1, flexDirection: 'row', backgroundColor: colors.table, borderRadius: radius.lg - 2, borderWidth: compact ? 2 : 2.5, borderColor: colors.white }}>
        {/* the centre line, behind the numbers */}
        {centreLine && <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: '50%', height: 2, marginTop: -1, backgroundColor: colors.white, opacity: 0.45 }} />}
        {children}
      </View>
      {/* the net and its posts */}
      <View pointerEvents="none" style={{ position: 'absolute', top: -post, bottom: -post, left: '50%', width: compact ? 5 : 7, marginLeft: compact ? -2.5 : -3.5, borderRadius: 3, backgroundColor: colors.net }} />
    </View>
  );
}
