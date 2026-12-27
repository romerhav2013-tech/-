import { useMemo, useState } from 'react';
import { Pressable, SectionList, StyleSheet, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Icon } from '@/components/Icon';
import { openTerm, TermRow } from '@/components/terms';
import { ModalHeader, Txt } from '@/components/ui';
import { TERM_GROUPS, TERMS } from '@/domain/glossary';
import { searchTerms } from '@/domain/terms';
import { L, t, type TKey } from '@/lib/i18n';
import { fonts, radius, space, useTheme } from '@/lib/theme';
import { useLocale } from '@/providers/AppState';

/** Every table-tennis term the drills use, by subject, with a search that knows other names. */
export default function Glossary() {
  const { colors } = useTheme();
  useLocale();
  const [query, setQuery] = useState('');
  const sections = useMemo(() => {
    const found = searchTerms(query);
    return TERM_GROUPS.map((g) => ({ key: g, data: found.filter((x) => x.group === g) })).filter((s) => s.data.length);
  }, [query]);

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: colors.bg }}>
      <SectionList
        sections={sections}
        keyExtractor={(x) => x.id}
        keyboardShouldPersistTaps="handled"
        stickySectionHeadersEnabled={false}
        contentContainerStyle={{ paddingHorizontal: space.lg, paddingTop: space.md, paddingBottom: 80, width: '100%', maxWidth: 760, alignSelf: 'center' }}
        ListHeaderComponent={
          <View>
            <ModalHeader onClose={() => router.back()} />
            <Txt v="h1">{t('glos.title')}</Txt>
            <Txt dim style={{ marginTop: space.xs }}>
              {t('glos.sub', { n: TERMS.length })}
            </Txt>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, height: 48, marginTop: space.lg, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, paddingHorizontal: space.md }}>
              <Icon name="search" size={19} color={colors.textDim} strokeWidth={2} />
              <TextInput
                placeholder={t('glos.search')}
                placeholderTextColor={colors.textFaint}
                value={query}
                onChangeText={setQuery}
                returnKeyType="search"
                accessibilityLabel={t('glos.search')}
                style={{ flex: 1, color: colors.text, fontFamily: fonts.medium, fontSize: 16, textAlign: 'auto', height: 46 }}
              />
              {query ? (
                <Pressable accessibilityRole="button" accessibilityLabel={t('lib.clearAll')} onPress={() => setQuery('')} hitSlop={12}>
                  <Icon name="close" size={17} color={colors.textDim} />
                </Pressable>
              ) : null}
            </View>
          </View>
        }
        ListEmptyComponent={
          <Txt dim center style={{ marginTop: space.xl }}>
            {t('glos.empty')}
          </Txt>
        }
        renderSectionHeader={({ section }) => (
          <Txt v="title" style={{ marginTop: space.xl + space.sm, marginBottom: space.md }}>
            {t(`glos.group.${section.key}` as TKey)}
          </Txt>
        )}
        renderItem={({ item, index, section }) => {
          const first = index === 0;
          const last = index === section.data.length - 1;
          return (
            <View
              style={{
                backgroundColor: colors.surface,
                borderColor: colors.border,
                borderStartWidth: 1,
                borderEndWidth: 1,
                borderTopWidth: first ? 1 : StyleSheet.hairlineWidth,
                borderBottomWidth: last ? 1 : 0,
                borderTopStartRadius: first ? radius.lg : 0,
                borderTopEndRadius: first ? radius.lg : 0,
                borderBottomStartRadius: last ? radius.lg : 0,
                borderBottomEndRadius: last ? radius.lg : 0,
                paddingHorizontal: space.lg,
              }}
            >
              <TermRow title={L(item.name)} body={L(item.short)} onPress={() => openTerm(item.id)} />
            </View>
          );
        }}
      />
    </SafeAreaView>
  );
}
