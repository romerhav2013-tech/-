import { useMemo, useState } from 'react';
import { FlatList, Pressable, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppBar, LevelTag, ProBadge, Segmented, Txt, useHaptic } from '@/components/ui';
import { DrillThumb } from '@/components/DrillThumb';
import { Icon } from '@/components/Icon';
import { GlossaryLink, TermRows } from '@/components/terms';
import { CATEGORY_IDS, type CategoryId, type Level } from '@/domain/types';
import { FREE_DRILLS } from '@/domain/drills/free';
import { filterDrills, type DrillTeaser } from '@/domain/drills/catalog';
import { searchTerms } from '@/domain/terms';
import { L, t } from '@/lib/i18n';
import { fonts, radius, space, useTheme } from '@/lib/theme';
import { useLocale } from '@/providers/AppState';
import { useSubscription } from '@/providers/Subscription';

interface Item extends DrillTeaser {
  locked: boolean;
  premium: boolean;
}

type Tab = 'tech' | 'level';
const LEVELS: Level[] = [1, 2, 3];

export default function Library() {
  const { colors } = useTheme();
  useLocale();
  const haptic = useHaptic();
  const { catalog, teasers, isPremium, requireFeature } = useSubscription();
  const [category, setCategory] = useState<CategoryId | 'all'>('all');
  const [level, setLevel] = useState<Level | 0>(0);
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<Tab>('tech');

  const items = useMemo<Item[]>(() => {
    const free: Item[] = FREE_DRILLS.map((d) => ({ ...d, locked: false, premium: false }));
    const premium: Item[] = isPremium
      ? [...catalog.values()].filter((d) => d.premium).map((d) => ({ ...d, locked: false, premium: true }))
      : teasers.map((d) => ({ ...d, locked: true, premium: true }));
    return filterDrills([...free, ...premium], { category, level, query });
  }, [catalog, teasers, isPremium, category, level, query]);

  // A search for a term also offers its explanation, above the drills.
  const terms = useMemo(() => (query.trim().length > 1 ? searchTerms(query).slice(0, 2).map((x) => x.id) : []), [query]);

  const active = (category !== 'all' ? 1 : 0) + (level ? 1 : 0);
  const summary =
    [category !== 'all' ? t(`cat.${category}` as 'cat.fh') : null, level ? t(`level.${level}` as 'level.1') : null].filter(Boolean).join(' · ') ||
    t('lib.allDrills');
  const options: { key: string; label: string; on: boolean; pick: () => void }[] =
    tab === 'tech'
      ? [
          { key: 'all', label: t('lib.all'), on: category === 'all', pick: () => setCategory('all') },
          ...CATEGORY_IDS.map((c) => ({ key: c, label: t(`cat.${c}` as 'cat.fh'), on: category === c, pick: () => setCategory(c) })),
        ]
      : [
          { key: 'all', label: t('lib.allLevels'), on: level === 0, pick: () => setLevel(0) },
          ...LEVELS.map((l) => ({ key: String(l), label: t(`level.${l}` as 'level.1'), on: level === l, pick: () => setLevel(l) })),
        ];

  const header = (
    <View style={{ paddingBottom: space.lg }}>
      <AppBar action={{ icon: 'settings', label: t('home.settings'), onPress: () => router.push('/settings') }} />
      <View style={{ marginBottom: space.lg }}>
        <Txt v="h1">{t('lib.title')}</Txt>
        <Txt v="caption" dim>
          {t('lib.count', { n: items.length })}
        </Txt>
      </View>

      {/* Search and filter, in one white card. */}
      <View style={{ backgroundColor: colors.surface, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, padding: space.md, gap: space.md }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, height: 46, borderRadius: radius.md, backgroundColor: colors.surface2, paddingHorizontal: space.md }}>
          <Icon name="search" size={19} color={colors.textDim} strokeWidth={2} />
          <TextInput
            placeholder={t('lib.search')}
            placeholderTextColor={colors.textFaint}
            value={query}
            onChangeText={setQuery}
            returnKeyType="search"
            accessibilityLabel={t('lib.search')}
            style={{ flex: 1, color: colors.text, fontFamily: fonts.medium, fontSize: 16, textAlign: 'auto', height: 46 }}
          />
          {query ? (
            <Pressable accessibilityRole="button" accessibilityLabel={t('common.close')} onPress={() => setQuery('')} hitSlop={10}>
              <Icon name="close" size={17} color={colors.textDim} />
            </Pressable>
          ) : null}
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityState={{ expanded: open }}
          accessibilityLabel={`${t('lib.filterBy')}: ${summary}`}
          onPress={() => setOpen((o) => !o)}
          style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: space.sm, minHeight: 44, opacity: pressed ? 0.6 : 1 })}
        >
          <Icon name="filter" size={19} color={colors.text} strokeWidth={1.9} />
          <Txt bold style={{ flex: 1 }}>
            {t('lib.filterBy')}
          </Txt>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, maxWidth: '60%', minHeight: 36, paddingHorizontal: 14, borderRadius: radius.pill, borderWidth: 1, borderColor: active ? colors.accent : colors.border, backgroundColor: active ? colors.accentSoft : colors.surface }}>
            <Txt v="caption" numberOfLines={1} color={active ? colors.accent : colors.text} style={{ fontFamily: fonts.bold, fontSize: 14, flexShrink: 1 }}>
              {summary}
            </Txt>
            <View style={{ transform: [{ rotate: open ? '180deg' : '0deg' }] }}>
              <Icon name="chevronDown" size={16} color={active ? colors.accent : colors.textDim} strokeWidth={2.2} />
            </View>
          </View>
        </Pressable>

        {open ? (
          <View style={{ gap: space.sm }}>
            <Segmented<Tab>
              options={[
                { value: 'tech', label: t('lib.technique') },
                { value: 'level', label: t('lib.level') },
              ]}
              value={tab}
              onChange={(v) => {
                haptic('light');
                setTab(v);
              }}
            />
            <View>
              {options.map((o) => (
                <Pressable
                  key={o.key}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: o.on }}
                  onPress={() => {
                    haptic('light');
                    o.pick();
                  }}
                  style={({ pressed }) => ({
                    flexDirection: 'row',
                    alignItems: 'center',
                    minHeight: 44,
                    paddingHorizontal: space.md,
                    borderRadius: radius.sm,
                    backgroundColor: o.on ? colors.accentSoft : pressed ? colors.surface2 : 'transparent',
                  })}
                >
                  <Txt style={{ flex: 1, fontFamily: o.on ? fonts.bold : fonts.medium }} color={o.on ? colors.accent : colors.text}>
                    {o.label}
                  </Txt>
                  {o.on ? <Icon name="check" size={18} color={colors.accent} strokeWidth={2.4} /> : null}
                </Pressable>
              ))}
            </View>
            <Pressable
              accessibilityRole="button"
              disabled={!active}
              onPress={() => {
                setCategory('all');
                setLevel(0);
              }}
              style={({ pressed }) => ({ alignSelf: 'flex-start', minHeight: 40, justifyContent: 'center', paddingHorizontal: space.md, opacity: !active ? 0.4 : pressed ? 0.6 : 1 })}
            >
              <Txt bold color={colors.accent}>
                {t('lib.clearAll')}
              </Txt>
            </Pressable>
          </View>
        ) : null}
      </View>

      <View style={{ marginTop: space.md }}>{terms.length ? <TermRows ids={terms} /> : <GlossaryLink />}</View>
    </View>
  );

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: colors.bg }}>
      <FlatList
        data={items}
        keyExtractor={(d) => d.id}
        ListHeaderComponent={header}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingHorizontal: space.lg, paddingTop: space.sm, paddingBottom: 80, width: '100%', maxWidth: 760, alignSelf: 'center' }}
        ItemSeparatorComponent={() => <View style={{ height: space.md }} />}
        ListEmptyComponent={
          <Txt dim center style={{ marginTop: space.xl }}>
            {t('lib.empty')}
          </Txt>
        }
        renderItem={({ item }) => (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={[L(item.name), t(`level.${item.level}` as 'level.1'), item.premium ? t('lib.pro') : null, item.locked ? t('lib.locked') : null].filter(Boolean).join(', ')}
            onPress={() => (item.locked ? requireFeature('fullLibrary') : router.push({ pathname: '/drill/[id]', params: { id: item.id } }))}
            style={({ pressed }) => ({
              flexDirection: 'row',
              alignItems: 'center',
              gap: space.md,
              padding: space.sm + 2,
              borderRadius: radius.lg,
              backgroundColor: colors.surface,
              borderWidth: 1,
              borderColor: colors.border,
              opacity: pressed ? 0.75 : 1,
            })}
          >
            <DrillThumb id={item.id} width={112} height={72} locked={item.locked} />
            <View style={{ flex: 1, gap: 5 }}>
              <Txt numberOfLines={2} style={{ fontFamily: fonts.bold, fontSize: 16, lineHeight: 21 }}>
                {L(item.name)}
              </Txt>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, flexWrap: 'wrap' }}>
                {item.premium ? <ProBadge /> : null}
                <LevelTag level={item.level} />
              </View>
            </View>
            <View
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
              style={{ minHeight: 34, paddingHorizontal: 14, borderRadius: radius.pill, borderWidth: 1.5, borderColor: colors.accent, alignItems: 'center', justifyContent: 'center' }}
            >
              <Txt v="caption" color={colors.accent} style={{ fontFamily: fonts.bold, fontSize: 13 }}>
                {t('lib.view')}
              </Txt>
            </View>
          </Pressable>
        )}
      />
    </SafeAreaView>
  );
}
