import { createContext, useContext } from 'react';
import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Icon } from '@/components/Icon';
import { ListGroup, Num, Row, Txt } from '@/components/ui';
import { termById } from '@/domain/glossary';
import type { Segment } from '@/domain/terms';
import { L, t } from '@/lib/i18n';
import { fonts, space, useTheme } from '@/lib/theme';

/** True under a page opened from a running workout: its links lead only to other reading pages. */
export const InWorkout = createContext(false);

export const openTerm = (id: string, inWorkout = false) =>
  router.push({ pathname: '/glossary/[id]', params: inWorkout ? { id, inWorkout: '1' } : { id } });

/** Running text whose table-tennis terms are underlined and open their explanation. */
export function TermText({ parts, large, dim }: { parts: Segment[]; large?: boolean; dim?: boolean }) {
  const { colors } = useTheme();
  const inWorkout = useContext(InWorkout);
  return (
    <Txt v={large ? 'bodyLg' : 'body'} dim={dim} style={{ fontFamily: fonts.regular }}>
      {parts.map((p, i) =>
        p.term ? (
          <Text
            key={i}
            accessibilityRole="link"
            onPress={() => openTerm(p.term!, inWorkout)}
            style={{ color: colors.accent, fontFamily: fonts.semibold, textDecorationLine: 'underline' }}
          >
            {p.text}
          </Text>
        ) : (
          p.text
        ),
      )}
    </Txt>
  );
}

/** Numbered instructions, one action per line. */
export function Steps({ items }: { items: Segment[][] }) {
  const { colors } = useTheme();
  return (
    <View style={{ gap: space.md }}>
      {items.map((parts, i) => (
        <Row key={i} gap={space.md} style={{ alignItems: 'flex-start' }}>
          <View style={{ width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.accent }}>
            <Num size={15} color={colors.onAccent} style={{ fontFamily: fonts.numHeavy, lineHeight: 19 }}>
              {i + 1}
            </Num>
          </View>
          <View style={{ flex: 1, paddingTop: 2 }}>
            <TermText parts={parts} large />
          </View>
        </Row>
      ))}
    </View>
  );
}

/** Terms as rows: the name and the start of the explanation. */
export function TermRows({ ids }: { ids: string[] }) {
  const inWorkout = useContext(InWorkout);
  return (
    <ListGroup>
      {ids.map((id) => {
        const x = termById(id);
        return x ? <TermRow key={id} title={L(x.name)} body={L(x.short)} onPress={() => openTerm(id, inWorkout)} /> : null;
      })}
    </ListGroup>
  );
}

export function TermRow({ title, body, onPress }: { title: string; body: string; onPress: () => void }) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${title}. ${body}`}
      onPress={onPress}
      style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 56, paddingVertical: space.md, opacity: pressed ? 0.6 : 1 })}
    >
      <View style={{ flex: 1, gap: 2 }}>
        <Txt style={{ fontFamily: fonts.bold, fontSize: 16, lineHeight: 22 }}>{title}</Txt>
        <Txt v="caption" dim numberOfLines={2}>
          {body}
        </Txt>
      </View>
      <Icon name="chevron" size={16} color={colors.textFaint} strokeWidth={2} />
    </Pressable>
  );
}

/** The way into the glossary from other screens. */
export function GlossaryLink() {
  return (
    <ListGroup>
      <TermRow title={t('glos.title')} body={t('glos.entry')} onPress={() => router.push('/glossary')} />
    </ListGroup>
  );
}
