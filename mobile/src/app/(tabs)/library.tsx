import { useMemo, useState } from 'react';
import { FlatList, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Chip, Eyebrow, LevelBars, Row, Txt } from '@/components/ui';
import { Icon } from '@/components/Icon';
import { CATEGORY_IDS, type CategoryId, type Level } from '@/domain/types';
import { FREE_DRILLS } from '@/domain/drills/free';
import { filterDrills, type DrillTeaser } from '@/domain/drills/catalog';
import { L, t } from '@/lib/i18n';
import { CATEGORY_COLORS, fonts, radius, space, useTheme } from '@/lib/theme';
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

  const header = (
    <View style={{ gap: space.md, paddingBottom: space.md }}>
      <View style={{ gap: 2 }}>
        <Eyebrow>{t('lib.count', { n: total })}</Eyebrow>
        <Txt v="h1">{t('lib.title')}</Txt>
      </View>
      {/* Search */}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, height: 48, borderRadius: radius.md, backgroundColor: colors.surface, paddingHorizontal: space.md }}>
        <Icon name="search" size={19} color={colors.textDim} strokeWidth={2.2} />
        <TextInput
          placeholder={t('lib.search')}
          placeholderTextColor={colors.textFaint}
          value={query}
          onChangeText={setQuery}
          returnKeyType="search"
          accessibilityLabel={t('lib.search')}
          style={{ flex: 1, color: colors.text, fontFamily: fonts.medium, fontSize: 16, textAlign: 'auto', height: 48 }}
        />
        {query ? (
          <Pressable accessibilityRole="button" accessibilityLabel={t('common.close')} onPress={() => setQuery('')} hitSlop={10}>
            <Icon name="close" size={17} color={colors.textDim} />
          </Pressable>
        ) : null}
      </View>
      {/* Category */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingEnd: space.lg }} style={{ marginHorizontal: -space.lg, paddingStart: space.lg }}>
        <Chip label={t('lib.all')} active={category === 'all'} onPress={() => setCategory('all')} />
        {CATEGORY_IDS.map((c) => (
          <Chip key={c} label={t(`cat.${c}` as 'cat.fh')} active={category === c} onPress={() => setCategory(c)} />
        ))}
      </ScrollView>
      {/* Level: a segmented control, visually distinct from the category chips */}
      <View style={{ flexDirection: 'row', backgroundColor: colors.surface, borderRadius: radius.sm, padding: 3 }}>
        {([0, 1, 2, 3] as const).map((lv) => {
          const on = level === lv;
          return (
            <Pressable
              key={lv}
              accessibilityRole="button"
              accessibilityState={{ selected: on }}
              onPress={() => setLevel(lv)}
              style={{ flex: 1, height: 34, borderRadius: radius.sm - 3, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 6, backgroundColor: on ? colors.surface3 : 'transparent' }}
            >
              <Txt v="caption" bold color={on ? colors.text : colors.textDim}>
                {lv ? t(`level.${lv}` as 'level.1') : t('lib.allLevels')}
              </Txt>
            </Pressable>
          );
        })}
      </View>
    </View>
  );

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: colors.bg }}>
      <FlatList
        data={items}
        keyExtractor={(d) => d.id}
        ListHeaderComponent={header}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingHorizontal: space.lg, paddingTop: space.md, paddingBottom: 80, width: '100%', maxWidth: 760, alignSelf: 'center' }}
        ItemSeparatorComponent={() => <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: colors.surface2, marginStart: 56 }} />}
        ListEmptyComponent={
          <Txt dim center style={{ marginTop: space.xl }}>
            {t('lib.empty')}
          </Txt>
        }
        renderItem={({ item }) => {
          const cc = CATEGORY_COLORS[item.category] ?? colors.accent;
          return (
            <Pressable
              accessibilityRole="button"
              onPress={() => (item.locked ? requireFeature('fullLibrary') : router.push({ pathname: '/drill/[id]', params: { id: item.id } }))}
              style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: space.md, opacity: pressed ? 0.6 : 1 })}
            >
              <View style={{ width: 44, height: 44, borderRadius: radius.sm, backgroundColor: cc + '24', alignItems: 'center', justifyContent: 'center' }}>
                <Txt style={{ fontFamily: fonts.heavy, fontSize: 14 }} color={cc}>
                  {t(`cat.short.${item.category}` as 'cat.short.fh')}
                </Txt>
              </View>
              <View style={{ flex: 1, gap: 3 }}>
                <Txt bold numberOfLines={1} color={item.locked ? colors.textDim : colors.text}>
                  {L(item.name)}
                </Txt>
                <Row gap={8}>
                  <LevelBars level={item.level} color={colors.textDim} />
                  <Txt v="caption" dim>
                    {t(`level.${item.level}` as 'level.1')} · {t(`cat.${item.category}` as 'cat.fh')}
                  </Txt>
                </Row>
              </View>
              {item.premium ? (
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3, paddingHorizontal: 7, paddingVertical: 3, borderRadius: radius.xs, backgroundColor: item.locked ? colors.surface2 : colors.gold + '26' }}>
                  {item.locked ? <Icon name="lock" size={11} color={colors.textDim} strokeWidth={2.6} /> : null}
                  <Txt v="eyebrow" color={item.locked ? colors.textDim : colors.gold} style={{ fontSize: 10, lineHeight: 13 }}>
                    PRO
                  </Txt>
                </View>
              ) : (
                <Icon name="chevron" size={16} color={colors.textFaint} strokeWidth={2.4} />
              )}
            </Pressable>
          );
        }}
      />
    </SafeAreaView>
  );
}
