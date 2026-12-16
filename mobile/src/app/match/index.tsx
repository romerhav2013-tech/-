import { useCallback, useState } from 'react';
import { View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { Button, Card, Header, Input, ListGroup, ListItem, ModalHeader, Num, Screen, Section, Segmented, ToggleRow, Txt, useHaptic } from '@/components/ui';
import { ScoreTable } from '@/components/ScoreTable';
import { gamesToWin, view, type BestOf, type Player } from '@/domain/match';
import { isRTL, t } from '@/lib/i18n';
import { shortDate } from '@/lib/format';
import { loadLiveMatch, loadMatches, type SavedMatch } from '@/lib/matches';
import { fonts, space, useTheme } from '@/lib/theme';
import { useApp } from '@/providers/AppState';

/**
 * Setting up a match for the umpire: two names, the length, who serves first (or a toss),
 * and the voice. An open match can be picked up again; finished ones are listed below.
 */
/** Two scores, the first player's where their name sits: on the right in Hebrew. */
const pair = (x: [number, number]) => (isRTL() ? `${x[1]}:${x[0]}` : `${x[0]}:${x[1]}`);

export default function MatchSetup() {
  const { colors } = useTheme();
  const { settings, updateSettings } = useApp();
  const haptic = useHaptic();
  const [a, setA] = useState(() => settings.profile?.name?.trim().split(/\s+/)[0] ?? '');
  const [b, setB] = useState('');
  const [bestOf, setBestOf] = useState<BestOf>(5);
  const [first, setFirst] = useState<Player>(0);
  const [tossed, setTossed] = useState(false);
  const [open, setOpen] = useState<SavedMatch | null>(null);
  const [recent, setRecent] = useState<SavedMatch[]>([]);

  useFocusEffect(
    useCallback(() => {
      loadLiveMatch().then((m) => setOpen(m && !m.endedAt ? m : null));
      loadMatches().then(setRecent);
    }, []),
  );

  const nameA = a.trim() || t('match.nameA');
  const nameB = b.trim() || t('match.nameB');
  const names: [string, string] = [nameA, nameB];

  function toss() {
    const p: Player = Math.random() < 0.5 ? 0 : 1;
    haptic('medium');
    setFirst(p);
    setTossed(true);
  }

  function start() {
    router.push({ pathname: '/match/play', params: { a: nameA, b: nameB, bestOf: String(bestOf), first: String(first) } });
  }

  const openView = open ? view(open.config, open.actions) : null;

  return (
    <Screen footer={<Button title={t('match.start')} icon="play" onPress={start} />}>
      <ModalHeader onClose={() => router.back()} />
      <Header title={t('match.title')} />
      <Txt dim>{t('match.sub')}</Txt>

      {open && openView ? (
        <Card accent style={{ marginTop: space.lg }}>
          <Txt v="caption" color={colors.accent} style={{ fontFamily: fonts.bold }}>
            {t('match.open')}
          </Txt>
          <Txt v="title" style={{ marginTop: 2 }}>
            {t('match.vs', { a: open.config.names[0], b: open.config.names[1] })}
          </Txt>
          <Txt dim style={{ marginTop: 2 }}>
            {t('match.openSub', { n: openView.game, a: openView.games[0], b: openView.games[1] })}
          </Txt>
          <Button title={t('match.resume')} icon="play" variant="secondary" style={{ marginTop: space.md }} onPress={() => router.push({ pathname: '/match/play', params: { resume: '1' } })} />
          <Txt v="caption" faint center style={{ marginTop: space.sm }}>
            {t('match.openNote')}
          </Txt>
        </Card>
      ) : null}

      <Section title={t('match.players')}>
        {/* The two names on a small table, as they will stand on the scoreboard */}
        <ScoreTable compact centreLine={false} style={{ height: 76, marginBottom: space.lg }}>
          {names.map((n, i) => (
            <View key={i} style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: space.md }}>
              <Txt color={colors.white} center numberOfLines={1} style={{ fontFamily: fonts.bold, fontSize: 17, alignSelf: 'stretch' }}>
                {n}
              </Txt>
            </View>
          ))}
        </ScoreTable>
        <View style={{ gap: space.md }}>
          <Input label={t('match.player1')} value={a} onChangeText={setA} placeholder={t('match.nameA')} maxLength={24} autoCorrect={false} returnKeyType="next" />
          <Input label={t('match.player2')} value={b} onChangeText={setB} placeholder={t('match.nameB')} maxLength={24} autoCorrect={false} returnKeyType="done" />
        </View>
      </Section>

      <Section title={t('match.length')}>
        <Segmented<string>
          options={[3, 5, 7].map((n) => ({ value: String(n), label: t('match.gamesN', { n }) }))}
          value={String(bestOf)}
          onChange={(x) => setBestOf(Number(x) as BestOf)}
        />
        <Txt v="caption" dim style={{ marginTop: space.sm }}>
          {t('match.winAt', { k: gamesToWin(bestOf), n: bestOf })}
        </Txt>
      </Section>

      <Section title={t('match.firstServe')} action={<Button title={t('match.toss')} icon="refresh" variant="secondary" size="sm" onPress={toss} />}>
        <Segmented<string>
          options={[
            { value: '0', label: nameA },
            { value: '1', label: nameB },
          ]}
          value={String(first)}
          onChange={(x) => {
            setFirst(x === '1' ? 1 : 0);
            setTossed(false);
          }}
        />
        {tossed ? (
          <Txt v="caption" color={colors.accent} style={{ marginTop: space.sm, fontFamily: fonts.bold }}>
            {t('match.tossResult', { name: names[first] })}
          </Txt>
        ) : null}
      </Section>

      <View style={{ marginTop: space.xl }}>
        <ListGroup>
          <ToggleRow title={t('match.voice')} subtitle={t('match.voiceSub')} value={settings.umpireVoice} onChange={(x) => updateSettings({ umpireVoice: x })} />
        </ListGroup>
      </View>

      {recent.length > 0 && (
        <Section title={t('match.recent')}>
          <ListGroup>
            {recent.slice(0, 10).map((r) => {
              const rv = view(r.config, r.actions);
              return (
                <ListItem
                  key={r.id}
                  title={t('match.vs', { a: r.config.names[0], b: r.config.names[1] })}
                  subtitle={`${rv.done.map(pair).join('   ')} · ${shortDate(r.endedAt ?? r.startedAt, settings.locale)}`}
                  right={
                    <Num size={20} style={{ fontFamily: fonts.heavy, lineHeight: 26 }}>
                      {pair(rv.games)}
                    </Num>
                  }
                />
              );
            })}
          </ListGroup>
        </Section>
      )}
    </Screen>
  );
}
