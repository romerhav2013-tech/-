import { Pressable, View } from 'react-native';
import { DrillThumb } from './DrillThumb';
import { LevelTag, ProBadge, Txt } from './ui';
import type { Program, ProgramProgress } from '@/domain/types';
import { programCompletion } from '@/domain/programs';
import { L, t } from '@/lib/i18n';
import { fonts, radius, space, useTheme } from '@/lib/theme';

/**
 * A program as a picture card: its cover drill in the hall, the name, weeks and sessions a week,
 * and the level. A started program shows how far it got as a thin bar along the picture's foot.
 */
export function ProgramTile({
  program,
  width,
  progress,
  active,
  locked,
  onPress,
}: {
  program: Program;
  width: number;
  progress?: ProgramProgress;
  active?: boolean;
  locked?: boolean;
  onPress: () => void;
}) {
  const { colors } = useTheme();
  const pct = progress ? programCompletion(program, progress) : null;
  const meta = t('progs.tileMeta', { w: program.weeks, p: program.sessionsPerWeek });
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={[L(program.name), meta, t(`level.${program.level}` as 'level.1'), active ? t('progs.active') : null, locked ? t('lib.pro') : null].filter(Boolean).join(', ')}
      onPress={onPress}
      style={({ pressed }) => ({
        width,
        borderRadius: radius.lg,
        backgroundColor: colors.surface,
        borderWidth: active ? 1.5 : 1,
        borderColor: active ? colors.accent : colors.border,
        overflow: 'hidden',
        opacity: pressed ? 0.8 : 1,
      })}
    >
      <View>
        <DrillThumb id={program.cover} aspect={16 / 10} radius={0} />
        {active ? (
          <View style={{ position: 'absolute', top: space.sm, start: space.sm, paddingHorizontal: 8, paddingVertical: 2, borderRadius: radius.pill, backgroundColor: colors.inverse }}>
            <Txt v="caption" color={colors.onInverse} style={{ fontFamily: fonts.bold, fontSize: 12, lineHeight: 16 }}>
              {t('progs.active')}
            </Txt>
          </View>
        ) : locked ? (
          <View style={{ position: 'absolute', top: space.sm, start: space.sm }}>
            <ProBadge />
          </View>
        ) : null}
        {pct !== null ? (
          <View style={{ position: 'absolute', bottom: 0, start: 0, end: 0, height: 4, backgroundColor: colors.overlay }}>
            <View style={{ width: `${Math.round(Math.max(0.03, pct) * 100)}%`, height: 4, backgroundColor: colors.accent }} />
          </View>
        ) : null}
      </View>
      <View style={{ padding: space.md, gap: 4 }}>
        <Txt numberOfLines={2} style={{ fontFamily: fonts.bold, fontSize: 16, lineHeight: 21, minHeight: 42 }}>
          {L(program.name)}
        </Txt>
        <Txt v="caption" dim numberOfLines={1}>
          {meta}
        </Txt>
        <LevelTag level={program.level} />
      </View>
    </Pressable>
  );
}
