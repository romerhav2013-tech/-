import { useMemo, useState } from 'react';
import { FlatList, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Chip, TableLine, Txt } from '@/components/ui';
import { Icon } from '@/components/Icon';
import { CATEGORY_IDS, type CategoryId } from '@/domain/types';
import { FREE_DRILLS } from '@/domain/drills/free';
import { filterDrills, type DrillTeaser } from '@/domain/drills/catalog';
import { L, t } from '@/lib/i18n';
import { catColors, fonts, radius, space, useTheme } from '@/lib/theme';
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
  const [query, setQuery] = useState('');

  const items = useMemo<Item[]>(() => {
    const free: Item[] = FREE_DRILLS.map((d) => ({ ...d, locked: false, premium: false }));
    const premium: Item[] = isPremium
      ? [...catalog.values()].filter((d) => d.premium).map((d) => ({ ...d, locked: false, premium: true }))
      : teasers.map((d) => ({ ...d, locked: true, premium: true }));
    return filterDrills([...free, ...premium], { category, level: 0, query });
  }, [catalog, teasers, isPremium, category, query]);

  const header = (
    <View style={{ gap: space.md, paddingBottom: space.md }}>
      <View style={{ marginTop: space.sm, marginBottom: space.sm }}>
        <Txt v="eyebrow">{t('lib.count', { n: items.length })}</Txt>
        <Txt v="h1">{t('lib.title')}</Txt>
        <TableLine />
      </View>
      {/* Search */}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, height: 48, borderRadius: radius.sm, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, paddingHorizontal: space.md }}>
        <Icon name="search" size={19} color={colors.textDim} strokeWidth={1.8} />
        <TextInput
          placeholder={t('lib.search')}
          placeholderTextColor={colors.textFaint}
          value={query}
          onChangeText={setQuery}
          returnKeyType="search"
          accessibilityLabel={t('lib.search')}
          style={{ flex: 1, color: colors.text, fontFamily: fonts.regular, fontSize: 16, textAlign: 'auto', height: 48 }}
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
          <Chip key={c} label={t(`cat.${c}` as 'cat.fh')} color={catColors[c]} active={category === c} onPress={() => setCategory(c)} />
        ))}
      </ScrollView>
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
        ItemSeparatorComponent={() => <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: colors.border }} />}
        ListEmptyComponent={
          <Txt dim center style={{ marginTop: space.xl }}>
            {t('lib.empty')}
          </Txt>
        }
        renderItem={({ item }) => {
          const c = catColors[item.category];
          return (
            <Pressable
              accessibilityRole="button"
              onPress={() => (item.locked ? requireFeature('fullLibrary') : router.push({ pathname: '/drill/[id]', params: { id: item.id } }))}
              style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: space.md, minHeight: 60, opacity: pressed ? 0.6 : 1 })}
            >
              {/* The category's colour, with the level as one to three bars */}
              <View style={{ width: 44, height: 44, borderRadius: 12, backgroundColor: c.bg, opacity: item.locked ? 0.45 : 1, flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'center', gap: 3, paddingBottom: 11 }}>
                {[1, 2, 3].map((l) => (
                  <View key={l} style={{ width: 5, height: 8 + l * 5, borderRadius: 2, backgroundColor: c.fg, opacity: l <= item.level ? 1 : 0.3 }} />
                ))}
              </View>
              <View style={{ flex: 1, gap: 2 }}>
                <Txt v="bodyLg" numberOfLines={1} color={item.locked ? colors.textDim : colors.text} style={{ fontSize: 16, lineHeight: 22 }}>
                  {L(item.name)}
                </Txt>
                <Txt v="caption" dim>
                  {t(`cat.${item.category}` as 'cat.fh')} · {t(`level.${item.level}` as 'level.1')}
                </Txt>
              </View>
              {item.locked ? (
                <Icon name="lock" size={16} color={colors.textFaint} strokeWidth={1.8} />
              ) : (
                <Icon name="chevron" size={16} color={colors.textFaint} strokeWidth={2} />
              )}
            </Pressable>
          );
        }}
      />
    </SafeAreaView>
  );
}
