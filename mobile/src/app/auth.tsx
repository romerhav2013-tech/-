import { useState } from 'react';
import { View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Button, Gap, Header, Input, ModalHeader, Notice, Screen, Txt } from '@/components/ui';
import { isValidEmail } from '@/domain/age';
import { t } from '@/lib/i18n';
import { space, useTheme } from '@/lib/theme';
import { useAuth } from '@/providers/Auth';

type Mode = 'signin' | 'signup' | 'link' | 'reset';

/** Email + password sign-in / sign-up, and "secure your account" for anonymous users. */
export default function AuthScreen() {
  const params = useLocalSearchParams<{ mode?: Mode }>();
  const { colors } = useTheme();
  const { signIn, signUp, linkEmail, resetPassword } = useAuth();
  const [mode, setMode] = useState<Mode>(params.mode ?? 'signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  /** An email was sent (confirm, link or reset): the screen says so in place of the form. */
  const [sent, setSent] = useState<string | null>(null);

  async function submit() {
    setError(null);
    if (!isValidEmail(email)) return setError(t('auth.badEmail'));
    if (mode !== 'reset' && password.length < 8) return setError(t('auth.shortPassword'));
    setBusy(true);
    try {
      if (mode === 'signin') {
        await signIn(email, password);
        router.back();
      } else if (mode === 'signup') {
        const { needsConfirmation } = await signUp(email, password);
        if (needsConfirmation) setSent(t('auth.checkEmailBody'));
        else router.back();
      } else if (mode === 'link') {
        await linkEmail(email, password);
        setSent(t('auth.linkBody'));
      } else {
        await resetPassword(email);
        setSent(t('auth.resetBody'));
      }
    } catch (e) {
      const msg = e instanceof Error ? e.message : '';
      setError(/invalid login/i.test(msg) ? t('auth.invalid') : /already/i.test(msg) ? t('auth.exists') : t('auth.generic'));
    } finally {
      setBusy(false);
    }
  }

  const title = { signin: t('auth.signIn'), signup: t('auth.signUp'), link: t('auth.link'), reset: t('auth.reset') }[mode];

  if (sent) {
    return (
      <Screen edges={['top', 'bottom']} footer={<Button title={t('common.close')} onPress={() => router.back()} />}>
        <ModalHeader onClose={() => router.back()} />
        <Notice tone="success" title={t('auth.checkEmailTitle')} body={sent} />
      </Screen>
    );
  }

  return (
    <Screen edges={['top', 'bottom']}>
      <ModalHeader onClose={() => router.back()} />
      <Header title={title} />
      <Txt dim>{mode === 'link' ? t('auth.linkSub') : t('auth.sub')}</Txt>
      <Gap />
      <View style={{ gap: space.md }}>
        <Input label={t('auth.email')} value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" autoComplete="email" textContentType="emailAddress" />
        {mode !== 'reset' && (
          <Input
            label={t('auth.password')}
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
            textContentType={mode === 'signin' ? 'password' : 'newPassword'}
          />
        )}
        {error && <Txt color={colors.danger}>{error}</Txt>}
        <Button title={title} onPress={submit} loading={busy} />
      </View>
      <Gap />
      {mode === 'signin' && (
        <>
          <Button title={t('auth.toSignUp')} variant="ghost" onPress={() => setMode('signup')} />
          <Button title={t('auth.forgot')} variant="ghost" onPress={() => setMode('reset')} />
        </>
      )}
      {(mode === 'signup' || mode === 'reset') && <Button title={t('auth.toSignIn')} variant="ghost" onPress={() => setMode('signin')} />}
    </Screen>
  );
}
