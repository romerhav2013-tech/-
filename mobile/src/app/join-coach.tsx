import { useCallback, useEffect, useState } from 'react';
import { Alert, View } from 'react-native';
import { router } from 'expo-router';
import { Button, Gap, Header, Input, ListGroup, ListItem, ModalHeader, Notice, Screen, Section, Txt } from '@/components/ui';
import { t } from '@/lib/i18n';
import { supabase } from '@/lib/supabase';
import { fonts, space, useTheme } from '@/lib/theme';
import { useAuth } from '@/providers/Auth';

/** Athletes join a coach with a 6-character code; their workouts are then shared with the coach. */
export default function JoinCoach() {
  const { colors } = useTheme();
  const { user, ensureUser, cloudOk, configured } = useAuth();
  const [result, setResult] = useState<{ ok: boolean; text: string } | null>(null);
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [coaches, setCoaches] = useState<{ coach_id: string; name: string }[]>([]);

  const load = useCallback(async () => {
    if (!supabase || !user) return;
    const { data: links } = await supabase.from('coach_links').select('coach_id').eq('athlete_id', user.id);
    setCoaches((links ?? []).map((l) => ({ coach_id: l.coach_id, name: t('join.yourCoach') })));
  }, [user]);
  useEffect(() => {
    load();
  }, [load]);

  async function join() {
    if (!cloudOk) return router.push('/consent');
    if (!supabase) return setResult({ ok: false, text: t('ai.err.not_configured') });
    setBusy(true);
    setResult(null);
    try {
      const u = await ensureUser();
      if (name.trim()) await supabase.from('profiles').update({ display_name: name.trim().slice(0, 60) }).eq('id', u.id);
      const { data: coachId, error } = await supabase.rpc('join_coach', { invite_code: code });
      // A wrong code returns null (the attempt is counted against guessing).
      if (!error && !coachId) throw new Error('join.errCode');
      if (error) {
        const m = error.message;
        throw new Error(
          /limit/.test(m)
            ? 'join.errFull'
            : /invalid|expired/.test(m)
              ? 'join.errCode'
              : /inactive/.test(m)
                ? 'join.errInactive'
                : /consent/.test(m)
                  ? 'join.errConsent'
                  : /too many/.test(m)
                    ? 'join.errTooMany'
                    : 'join.errGeneric',
        );
      }
      setResult({ ok: true, text: t('join.okBody') });
      setCode('');
      load();
    } catch (e) {
      setResult({ ok: false, text: t((e instanceof Error ? e.message : 'join.errGeneric') as 'join.errGeneric') });
    } finally {
      setBusy(false);
    }
  }

  async function leave(coachId: string) {
    if (!supabase || !user) return;
    Alert.alert(t('join.leave'), t('join.leaveBody'), [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('join.leave'),
        style: 'destructive',
        onPress: async () => {
          await supabase!.from('coach_links').delete().eq('coach_id', coachId).eq('athlete_id', user.id);
          load();
        },
      },
    ]);
  }

  return (
    <Screen edges={['top', 'bottom']}>
      <ModalHeader onClose={() => router.back()} />
      <Header title={t('join.title')} />
      <Txt dim>{t('join.sub')}</Txt>
      <Gap />
      {!configured ? (
        <Txt dim>{t('ai.err.not_configured')}</Txt>
      ) : (
        <View style={{ gap: space.md }}>
          <Input label={t('join.name')} value={name} onChangeText={setName} maxLength={60} autoComplete="name" />
          <Input label={t('join.code')} value={code} onChangeText={(v) => setCode(v.toUpperCase())} autoCapitalize="characters" maxLength={6} style={{ fontSize: 28, letterSpacing: 6, textAlign: 'center', fontFamily: fonts.num }} />
          {result && !result.ok && <Txt color={colors.danger}>{result.text}</Txt>}
          {result?.ok && <Notice tone="success" title={t('join.okTitle')} body={result.text} />}
          <Button title={t('join.cta')} onPress={join} loading={busy} disabled={code.length !== 6 || !name.trim()} />
        </View>
      )}
      {coaches.length > 0 && (
        <Section title={t('join.current')}>
          <ListGroup>
            {coaches.map((c) => (
              <ListItem key={c.coach_id} title={c.name} icon="users" right={<Button title={t('join.leave')} variant="ghost" size="md" onPress={() => leave(c.coach_id)} />} />
            ))}
          </ListGroup>
        </Section>
      )}
    </Screen>
  );
}
