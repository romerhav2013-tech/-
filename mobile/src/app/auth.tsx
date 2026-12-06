import { useState } from 'react';
import { Alert, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Button, Gap, Input, ModalHeader, Screen, Txt } from '@/components/ui';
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
        if (needsConfirmation) Alert.alert(t('auth.checkEmailTitle'), t('auth.checkEmailBody'));
        router.back();
      } else if (mode === 'link') {
        await linkEmail(email, password);
        Alert.alert(t('auth.checkEmailTitle'), t('auth.linkBody'));
        router.back();
      } else {
        await resetPassword(email);
        Alert.alert(t('auth.checkEmailTitle'), t('auth.resetBody'));
        setMode('signin');
      }
    } catch (e) {
      const msg = e instanceof Error ? e.message : '';
      setError(/invalid login/i.test(msg) ? t('auth.invalid') : /already/i.test(msg) ? t('auth.exists') : t('auth.generic'));
    } finally {
      setBusy(false);
    }
  }

  const title = { signin: t('auth.signIn'), signup: t('auth.signUp'), link: t('auth.link'), reset: t('auth.reset') }[mode];

  return (
    <Screen edges={['top', 'bottom']}>
      <ModalHeader title={title} onClose={() => router.back()} />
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
