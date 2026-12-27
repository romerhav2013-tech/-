import { useMemo } from 'react';
import { View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { DrillAnimation } from '@/components/DrillAnimation';
import { Icon } from '@/components/Icon';
import { InWorkout, Steps, TermRows, TermText } from '@/components/terms';
import { ListGroup, ListItem, ModalHeader, Row, Screen, Section, Txt } from '@/components/ui';
import { FREE_DRILLS } from '@/domain/drills/free';
import { termById } from '@/domain/glossary';
import { drillsForTerm, linkTexts } from '@/domain/terms';
import { L, t } from '@/lib/i18n';
import { space, useTheme } from '@/lib/theme';
import { useApp } from '@/providers/AppState';
import { useSubscription } from '@/providers/Subscription';

const MAX_DRILLS = 6;

/** One term: what it means, how it looks, how to do it, and the drills that practise it. */
export default function TermDetail() {
  const { id, inWorkout } = useLocalSearchParams<{ id: string; inWorkout?: string }>();
  const { colors } = useTheme();
  const { settings } = useApp();
  const { teasers, getDrill, requireFeature } = useSubscription();
  const term = termById(id);
  const loc = settings.locale;

  const linked = useMemo(() => {
    if (!term) return null;
    const how = term.how?.[loc] ?? [];
    const all = linkTexts([term.short[loc], ...how, term.when?.[loc] ?? '', term.mistake?.[loc] ?? ''], loc).map((parts) =>
      // The term does not link to its own page.
      parts.map((p) => (p.term === term.id ? { text: p.text } : p)),
    );
    return { short: all[0], how: all.slice(1, 1 + how.length), when: all[1 + how.length], mistake: all[2 + how.length] };
  }, [term, loc]);
  const drills = useMemo(() => (term ? drillsForTerm(term.id, [...FREE_DRILLS, ...teasers]).slice(0, MAX_DRILLS) : []), [term, teasers]);

  if (!term || !linked) {
    return (
      <Screen>
        <ModalHeader onClose={() => router.back()} />
        <Txt dim>{t('glos.empty')}</Txt>
      </Screen>
    );
  }

  return (
    <InWorkout.Provider value={!!inWorkout}>
      <Screen>
        <ModalHeader onClose={() => router.back()} />
        <Txt v="h1">{L(term.name)}</Txt>
        {term.also?.[loc].length ? (
          <Txt v="caption" dim style={{ marginTop: 2 }}>
            {t('glos.also', { names: term.also[loc].join(', ') })}
          </Txt>
        ) : null}
        <View style={{ marginTop: space.lg }}>
          <TermText parts={linked.short} large />
        </View>

        {term.demo ? (
          <View style={{ marginTop: space.xl, gap: space.sm }}>
            <DrillAnimation spec={term.demo} lefty={settings.handedness === 'left'} steps={false} />
            <Txt v="caption" dim>
              {t('anim.legend')}
            </Txt>
          </View>
        ) : null}

        {linked.how.length ? (
          <Section title={t('glos.how')}>
            <Steps items={linked.how} />
          </Section>
        ) : null}
        {term.when ? (
          <Section title={t('glos.when')}>
            <TermText parts={linked.when} />
          </Section>
        ) : null}
        {term.mistake ? (
          <Section title={t('glos.mistake')}>
            <Row gap={space.md} style={{ alignItems: 'flex-start' }}>
              <View style={{ width: 16, height: 24, justifyContent: 'center' }}>
                <Icon name="close" size={14} color={colors.danger} strokeWidth={2.4} />
              </View>
              <View style={{ flex: 1 }}>
                <TermText parts={linked.mistake} />
              </View>
            </Row>
          </Section>
        ) : null}

        <Section title={t('glos.related')}>
          <TermRows ids={term.related} />
        </Section>

        {drills.length && !inWorkout ? (
          <Section title={t('glos.drills')}>
            <ListGroup>
              {drills.map((d) => {
                const open = !!getDrill(d.id);
                return (
                  <ListItem
                    key={d.id}
                    title={L(d.name)}
                    subtitle={t(`level.${d.level}` as 'level.1')}
                    right={open ? undefined : <Icon name="lock" size={16} color={colors.textFaint} strokeWidth={2} />}
                    onPress={() => (open ? router.push({ pathname: '/drill/[id]', params: { id: d.id } }) : requireFeature('fullLibrary'))}
                  />
                );
              })}
            </ListGroup>
          </Section>
        ) : null}
      </Screen>
    </InWorkout.Provider>
  );
}
