import { View, type DimensionValue, type StyleProp, type ViewStyle } from 'react-native';
import { Image } from 'expo-image';
import { DRILL_THUMBS } from '@/content/drillThumbs';
import { HALL } from '@/domain/drills/rig';
import { radius as R, useTheme } from '@/lib/theme';
import { Icon } from './Icon';

/**
 * A drill's picture: a still of its demo in the hall, at the moment the player hits
 * (rendered by scripts/drill-videos). Drills without one get the empty hall and the racket.
 */
export function DrillThumb({
  id,
  width = '100%',
  height,
  aspect = 16 / 10,
  radius = R.md,
  locked,
  style,
}: {
  id: string;
  width?: DimensionValue;
  height?: number;
  /** Used when no height is given. */
  aspect?: number;
  radius?: number;
  /** A small lock in the corner (premium drill without premium). */
  locked?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const { colors } = useTheme();
  const src = DRILL_THUMBS[id];
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[{ width, height, aspectRatio: height ? undefined : aspect, borderRadius: radius, overflow: 'hidden', backgroundColor: HALL.floor }, style]}
    >
      {src ? (
        <Image source={src} style={{ width: '100%', height: '100%' }} contentFit="cover" transition={0} />
      ) : (
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="paddle" size={28} color={HALL.me} />
        </View>
      )}
      {locked ? (
        <View style={{ position: 'absolute', top: 6, start: 6, width: 26, height: 26, borderRadius: 13, backgroundColor: colors.overlay, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="lock" size={14} color={colors.white} strokeWidth={2.2} />
        </View>
      ) : null}
    </View>
  );
}
