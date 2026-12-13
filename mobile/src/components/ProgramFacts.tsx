import { View } from 'react-native';
import { LevelBars, Num, Row, Txt } from './ui';
import { t, type TKey } from '@/lib/i18n';
import { space, useTheme } from '@/lib/theme';

/** Weeks · sessions per week · level, as a compact numeric strip. */
export function ProgramFacts({ weeks, perWeek, level }: { weeks: number; perWeek: number; level: number }) {
  const { colors } = useTheme();
  return (
    <Row gap={space.xl} style={{ marginTop: space.md, paddingTop: space.md, borderTopWidth: 1, borderTopColor: colors.surface2 }}>
      <View>
        <Num size={26}>{weeks}</Num>
        <Txt v="caption" dim>
          {t('progs.weeksUnit')}
        </Txt>
      </View>
      <View>
        <Num size={26}>{`${perWeek}×`}</Num>
        <Txt v="caption" dim>
          {t('progs.perWeekUnit')}
        </Txt>
      </View>
      <View style={{ gap: 6 }}>
        <View style={{ height: 27, justifyContent: 'flex-end' }}>
          <LevelBars level={level} />
        </View>
        <Txt v="caption" dim>
          {t(`level.${level}` as TKey)}
        </Txt>
      </View>
    </Row>
  );
}
