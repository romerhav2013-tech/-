import { useMemo, useState } from 'react';
import { FlatList, ScrollView, View } from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Card, Chip, Input, Pill, Row, Txt } from '@/components/ui';
import { Icon } from '@/components/Icon';
import { CATEGORY_IDS, type CategoryId, type Level } from '@/domain/types';
import { FREE_DRILLS } from '@/domain/drills/free';
import { filterDrills, type DrillTeaser } from '@/domain/drills/catalog';
import { L, t } from '@/lib/i18n';
import { space, useTheme } from '@/lib/theme';
import { useLocale } from '@/providers/AppState';
import { useSubscription } from '@/providers/Subscription';

interface Item extends DrillTeaser {
  locked: boolean;
  premium: boolean;
}

export default function Library() {
  const { colors } = useTheme();
  useLocale();
  const { catalog, teasers, isPremium, requireFeature } = useSubscription();
  const [category, setCategory] = useState<CategoryId | 'all'>('all');
  const [level, setLevel] = useState<Level | 0>(0);
  const [query, setQuery] = useState('');

  const items = useMemo<Item[]>(() => {
    const free: Item[] = FREE_DRILLS.map((d) => ({ ...d, locked: false, premium: false }));
    const premium: Item[] = isPremium
      ? [...catalog.values()].filter((d) => d.premium).map((d) => ({ ...d, locked: false, premium: true }))
      : teasers.map((d) => ({ ...d, locked: true, premium: true }));
    return filterDrills([...free, ...premium], { category, level, query });
  }, [catalog, teasers, isPremium, category, level, query]);

  const total = FREE_DRILLS.length + (isPremium ? catalog.size - FREE_DRILLS.length : teasers.length);

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: colors.bg }}>
      <View style={{ padding: space.lg, paddingBottom: space.sm, gap: space.md }}>
        <Txt v="h1">{t('lib.title')}</Txt>
        <Txt v="caption" dim>
          {t('lib.count', { n: total })}
        </Txt>
        <Input placeholder={t('lib.search')} value={query} onChangeText={setQuery} returnKeyType="search" />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
          <Chip label={t('lib.all')} active={category === 'all'} onPress={() => setCategory('all')} />
          {CATEGORY_IDS.map((c) => (
            <Chip key={c} label={t(`cat.${c}` as 'cat.fh')} active={category === c} onPress={() => setCategory(c)} />
          ))}
        </ScrollView>
        <Row gap={8}>
          {([0, 1, 2, 3] as const).map((lv) => (
            <Chip key={lv} label={lv ? t(`level.${lv}` as 'level.1') : t('lib.allLevels')} active={level === lv} onPress={() => setLevel(lv)} />
          ))}
        </Row>
      </View>
      <FlatList
        data={items}
        keyExtractor={(d) => d.id}
        contentContainerStyle={{ padding: space.lg, paddingTop: space.sm, gap: space.md, paddingBottom: 80 }}
        ListEmptyComponent={<Txt dim center>{t('lib.empty')}</Txt>}
        renderItem={({ item }) => (
          <Card
            onPress={() => (item.locked ? requireFeature('fullLibrary') : router.push({ pathname: '/drill/[id]', params: { id: item.id } }))}
            style={{ opacity: item.locked ? 0.75 : 1 }}
          >
            <Row>
              <View style={{ width: 44, height: 44, borderRadius: 12, backgroundColor: colors.surface2, alignItems: 'center', justifyContent: 'center' }}>
                <Txt bold color={colors.accent}>
                  {t(`cat.short.${item.category}` as 'cat.short.fh')}
                </Txt>
              </View>
              <View style={{ flex: 1, gap: 4 }}>
                <Txt bold numberOfLines={1}>
                  {L(item.name)}
                </Txt>
                <Row gap={6}>
                  <Pill label={t(`level.${item.level}` as 'level.1')} color={colors.textDim} />
                  {item.premium && <Pill label="PRO" icon={item.locked ? 'lock' : 'star'} />}
                </Row>
              </View>
              <Icon name={item.locked ? 'lock' : 'chevron'} size={18} color={colors.textDim} />
            </Row>
          </Card>
        )}
      />
    </SafeAreaView>
  );
}
