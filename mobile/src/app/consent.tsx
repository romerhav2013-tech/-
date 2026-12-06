import { useState } from 'react';
import { Alert, View } from 'react-native';
import { router } from 'expo-router';
import { Button, Card, Gap, Input, ModalHeader, Row, Screen, Txt } from '@/components/ui';
import { Icon } from '@/components/Icon';
import { isValidEmail } from '@/domain/age';
import { t } from '@/lib/i18n';
import { callFunction } from '@/lib/supabase';
import { space, useTheme } from '@/lib/theme';
import { useApp } from '@/providers/AppState';
import { useAuth } from '@/providers/Auth';

/**
 * Parental consent for ages 12–15. Until a parent approves by email, the app works in
 * local-only mode: no cloud sync, AI analysis, coach link or purchases.
 */
export default function Consent() {
  const { colors } = useTheme();
  const { settings } = useApp();
  const { consent, ageStatus, ensureUser, refreshProfile, configured, profile } = useAuth();
  const [email, setEmail] = useState(profile?.parent_email ?? '');
  const [busy, setBusy] = useState<'send' | 'check' | null>(null);
  const [sent, setSent] = useState(false);

  if (ageStatus !== 'needsConsent' || consent === 'granted') {
    return (
      <Screen edges={['top', 'bottom']}>
        <ModalHeader title={t('consent.title')} onClose={() => router.back()} />
        <Row>
          <Icon name="check" color={colors.success} />
          <Txt>{t('consent.ok')}</Txt>
        </Row>
      </Screen>
    );
  }

  async function send() {
    if (!isValidEmail(email)) return Alert.alert(t('auth.badEmail'));
    setBusy('send');
    try {
      await ensureUser();
      await refreshProfile(); // copies the birth date → the server marks consent as pending
      await callFunction('parental-consent', { action: 'request', parentEmail: email, locale: settings.locale });
      setSent(true);
    } catch (e) {
      const code = e instanceof Error ? e.message : '';
      Alert.alert(t('pw.errorTitle'), code === 'rate_limited' ? t('consent.rateLimited') : code === 'same_email' ? t('consent.sameEmail') : t('consent.error'));
    } finally {
      setBusy(null);
    }
  }

  async function check() {
    setBusy('check');
    await refreshProfile();
    setBusy(null);
  }

  return (
    <Screen edges={['top', 'bottom']}>
      <ModalHeader title={t('consent.title')} onClose={() => router.back()} />
      <Icon name="shield" size={48} color={colors.accent} />
      <Gap h={space.md} />
      <Txt v="bodyLg">{t('consent.body')}</Txt>
      <Card style={{ marginTop: space.lg }}>
        <Txt bold>{t('consent.whatTitle')}</Txt>
        {[t('consent.what1'), t('consent.what2'), t('consent.what3'), t('consent.what4')].map((w) => (
          <Txt key={w} dim style={{ marginTop: 6 }}>
            • {w}
          </Txt>
        ))}
      </Card>
      {consent === 'denied' && (
        <Txt color={colors.danger} style={{ marginTop: space.md }}>
          {t('consent.denied')}
        </Txt>
      )}
      <Gap />
      {!configured ? (
        <Txt dim>{t('ai.err.not_configured')}</Txt>
      ) : (
        <View style={{ gap: space.md }}>
          <Input label={t('consent.parentEmail')} value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" />
          <Button title={sent ? t('consent.resend') : t('consent.cta')} icon="mail" onPress={send} loading={busy === 'send'} disabled={busy !== null} />
          {sent && <Txt dim>{t('consent.sent', { email })}</Txt>}
          <Button title={t('consent.check')} variant="secondary" onPress={check} loading={busy === 'check'} />
        </View>
      )}
      <Txt v="caption" dim style={{ marginTop: space.lg }}>
        {t('consent.localNote')}
      </Txt>
    </Screen>
  );
}
