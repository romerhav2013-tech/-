import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { router } from 'expo-router';
import * as Linking from 'expo-linking';
import { Button, Gap, Header, Input, Notice, Screen, Txt } from '@/components/ui';
import { parseAuthLink } from '@/lib/authLink';
import { t } from '@/lib/i18n';
import { supabase } from '@/lib/supabase';
import { space, useTheme } from '@/lib/theme';

type Step = 'working' | 'newPassword' | 'confirmed' | 'saved' | 'invalid';

/**
 * Where links from account emails land (ttcoach://auth-callback): a password reset opens a
 * "new password" form, an address confirmation signs the user in and says so.
 */
export default function AuthCallback() {
  const { colors } = useTheme();
  const url = Linking.useURL();
  const [step, setStep] = useState<Step>('working');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Each link is handled once: it can arrive both as the launch address and from the listener.
  const handled = useRef<string | null>(null);
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    // A link that never arrives (the screen opened by hand) should not spin forever.
    const timer = setTimeout(() => mounted.current && setStep((s) => (s === 'working' ? 'invalid' : s)), 8000);
    return () => {
      mounted.current = false;
      clearTimeout(timer);
    };
  }, []);

  useEffect(() => {
    (async () => {
      const raw = url ?? (await Linking.getInitialURL());
      const link = parseAuthLink(raw);
      if (!link || handled.current === raw) return;
      handled.current = raw;
      const show = (s: Step) => mounted.current && setStep(s);
      if (!supabase || link.kind === 'error') return show('invalid');
      try {
        if (link.kind === 'tokens') {
          // On the web the client has already read these tokens from the address bar.
          const { data: current } = await supabase.auth.getSession();
          if (current.session?.access_token !== link.accessToken) {
            const { error: e } = await supabase.auth.setSession({ access_token: link.accessToken, refresh_token: link.refreshToken });
            if (e) throw e;
          }
          show(link.type === 'recovery' ? 'newPassword' : 'confirmed');
        } else {
          const { data, error: e } = await supabase.auth.exchangeCodeForSession(link.code);
          if (e || !data.session) throw e ?? new Error('no_session');
          // The library remembers which request started this link (a reset reports 'recovery').
          show((data as { redirectType?: string | null }).redirectType === 'recovery' ? 'newPassword' : 'confirmed');
        }
      } catch {
        show('invalid');
      }
    })();
  }, [url]);

  async function save() {
    setError(null);
    if (password.length < 8) return setError(t('auth.shortPassword'));
    if (!supabase) return;
    setBusy(true);
    const { error: e } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (e) return setError(t('auth.generic'));
    setStep('saved');
  }

  const done = () => router.replace('/');

  return (
    <Screen
      edges={['top', 'bottom']}
      footer={
        step === 'newPassword' ? (
          <Button title={t('cb.save')} onPress={save} loading={busy} />
        ) : step === 'working' ? null : (
          <Button title={t('common.continue')} onPress={done} />
        )
      }
    >
      {step === 'working' ? (
        <View style={{ alignItems: 'center', gap: space.md, marginTop: space.xxl }}>
          <ActivityIndicator color={colors.accent} />
          <Txt dim>{t('cb.working')}</Txt>
        </View>
      ) : step === 'newPassword' ? (
        <View style={{ gap: space.md }}>
          <Header title={t('cb.newPassTitle')} />
          <Txt dim>{t('cb.newPassBody')}</Txt>
          <Gap h={space.sm} />
          <Input
            label={t('auth.password')}
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            autoComplete="new-password"
            textContentType="newPassword"
            autoCapitalize="none"
          />
          {error ? <Notice tone="error" body={error} /> : null}
        </View>
      ) : (
        <View style={{ gap: space.md }}>
          <Header title={step === 'invalid' ? t('auth.reset') : t('auth.signIn')} />
          <Notice
            tone={step === 'invalid' ? 'error' : 'success'}
            body={step === 'invalid' ? t('cb.invalid') : step === 'saved' ? t('cb.saved') : t('cb.confirmed')}
          />
        </View>
      )}
    </Screen>
  );
}
