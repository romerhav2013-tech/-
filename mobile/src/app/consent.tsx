import { useState } from 'react';
import { Alert, View } from 'react-native';
import { router } from 'expo-router';
import { Button, Card, Gap, Input, ModalHeader, Row, Screen, ToggleRow, Txt } from '@/components/ui';
import { Icon } from '@/components/Icon';
import { isValidEmail } from '@/domain/age';
import { t } from '@/lib/i18n';
import { callFunction } from '@/lib/supabase';
import { space, useTheme } from '@/lib/theme';
import { useApp } from '@/providers/AppState';
import { useAuth } from '@/providers/Auth';

/**
 * Parental consent for ages 12–15. Until a parent approves, the app works in local-only mode:
 * no cloud sync, AI analysis, coach link or purchases.
 *
 * - With a server: the parent gets an email with a 6-digit code (and a link when a consent page
 *   is hosted). The child types the code here, the server checks it and marks the profile.
 * - Without a server (offline build): the parent approves on this device after a short adult
 *   check. The approval is stored locally and can be withdrawn at any time.
 */
export default function Consent() {
  const { colors } = useTheme();
  const { settings, updateSettings } = useApp();
  const { consent, ageStatus, configured } = useAuth();

  if (ageStatus !== 'needsConsent') {
    return (
      <Screen edges={['top', 'bottom']}>
        <ModalHeader title={t('consent.title')} onClose={() => router.back()} />
        <Row>
          <Icon name="check" color={colors.success} />
          <Txt style={{ flex: 1 }}>{t('consent.ok')}</Txt>
        </Row>
      </Screen>
    );
  }

  if (consent === 'granted') {
    const local = !configured ? settings.parentConsent : null;
    return (
      <Screen edges={['top', 'bottom']}>
        <ModalHeader title={t('consent.title')} onClose={() => router.back()} />
        <Icon name="shield" size={48} color={colors.success} />
        <Gap h={space.md} />
        <Txt v="h1">{t('consent.grantedTitle')}</Txt>
        <Gap h={space.sm} />
        <Txt dim>{t('consent.grantedBody')}</Txt>
        {local && (
          <Card style={{ marginTop: space.lg }}>
            <Txt dim>{t('consent.grantedBy', { name: local.name, date: new Date(local.at).toLocaleDateString(settings.locale) })}</Txt>
          </Card>
        )}
        <Gap />
        {local ? (
          <Button
            title={t('consent.withdraw')}
            variant="secondary"
            onPress={() =>
              Alert.alert(t('consent.withdraw'), t('consent.withdrawConfirm'), [
                { text: t('common.cancel'), style: 'cancel' },
                { text: t('consent.withdraw'), style: 'destructive', onPress: () => updateSettings({ parentConsent: null }) },
              ])
            }
          />
        ) : (
          <Txt v="caption" dim>
            {t('consent.localNote')}
          </Txt>
        )}
        <Gap h={space.md} />
        <Button title={t('common.close')} onPress={() => router.back()} />
      </Screen>
    );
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
      {configured ? <EmailFlow /> : <ParentHereFlow />}
      <Txt v="caption" dim style={{ marginTop: space.lg }}>
        {t('consent.localNote')}
      </Txt>
    </Screen>
  );
}

/** Server mode: request an email to the parent, then enter the code from it. */
function EmailFlow() {
  const { colors } = useTheme();
  const { settings } = useApp();
  const { ensureUser, refreshProfile, profile } = useAuth();
  const [email, setEmail] = useState(profile?.parent_email ?? '');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState<'send' | 'verify' | 'check' | null>(null);
  const [sent, setSent] = useState(Boolean(profile?.parent_email));
  const [codeError, setCodeError] = useState<string | null>(null);

  async function send() {
    if (!isValidEmail(email)) return Alert.alert(t('auth.badEmail'));
    setBusy('send');
    try {
      await ensureUser();
      await refreshProfile(); // copies the birth date → the server marks consent as pending
      const res = await callFunction<{ ok: boolean; sent: boolean }>('parental-consent', {
        action: 'request',
        parentEmail: email.trim(),
        locale: settings.locale,
      });
      if (res && res.sent === false) Alert.alert(t('pw.errorTitle'), t('consent.notSent'));
      setSent(true);
      setCodeError(null);
    } catch (e) {
      const c = e instanceof Error ? e.message : '';
      Alert.alert(t('pw.errorTitle'), c === 'rate_limited' ? t('consent.rateLimited') : c === 'same_email' ? t('consent.sameEmail') : t('consent.error'));
    } finally {
      setBusy(null);
    }
  }

  async function verify() {
    const clean = code.replace(/\D/g, '');
    if (clean.length !== 6) return setCodeError(t('consent.codeBad'));
    setBusy('verify');
    setCodeError(null);
    try {
      await callFunction('parental-consent', { action: 'verify_code', code: clean });
      await refreshProfile();
    } catch (e) {
      const c = e instanceof Error ? e.message : '';
      setCodeError(
        c === 'wrong_code'
          ? t('consent.codeWrong')
          : c === 'too_many_attempts'
            ? t('consent.codeLocked')
            : c === 'no_request'
              ? t('consent.codeExpired')
              : t('consent.error'),
      );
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
    <View style={{ gap: space.md }}>
      <Input
        label={t('consent.parentEmail')}
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        autoCorrect={false}
        keyboardType="email-address"
        textContentType="emailAddress"
      />
      <Button
        title={sent ? t('consent.resend') : t('consent.cta')}
        icon="mail"
        variant={sent ? 'secondary' : 'primary'}
        onPress={send}
        loading={busy === 'send'}
        disabled={busy !== null}
      />
      {sent && (
        <Card style={{ gap: space.md }}>
          <Txt dim>{t('consent.sent', { email: email.trim() })}</Txt>
          <Input
            label={t('consent.codeLabel')}
            value={code}
            onChangeText={(v) => setCode(v.replace(/\D/g, '').slice(0, 6))}
            keyboardType="number-pad"
            textContentType="oneTimeCode"
            maxLength={6}
            placeholder="123456"
            style={{ fontSize: 24, letterSpacing: 6, textAlign: 'center' }}
          />
          {codeError && <Txt color={colors.danger}>{codeError}</Txt>}
          <Button title={t('consent.codeCta')} icon="check" onPress={verify} loading={busy === 'verify'} disabled={busy !== null || code.length !== 6} />
          <Button title={t('consent.check')} variant="ghost" size="md" onPress={check} loading={busy === 'check'} disabled={busy !== null} />
        </Card>
      )}
    </View>
  );
}

const WORDS: Record<'he' | 'en', string[]> = {
  he: ['אפס', 'אחת', 'שתיים', 'שלוש', 'ארבע', 'חמש', 'שש', 'שבע', 'שמונה', 'תשע'],
  en: ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'],
};

function newQuestion() {
  return { a: 6 + Math.floor(Math.random() * 4), b: 6 + Math.floor(Math.random() * 4) };
}

/** No server: the parent approves on this device, after a short check that an adult is holding it. */
function ParentHereFlow() {
  const { colors } = useTheme();
  const { settings, updateSettings } = useApp();
  const [step, setStep] = useState<'intro' | 'gate' | 'confirm' | 'done'>('intro');
  const [q, setQ] = useState(newQuestion);
  const [answer, setAnswer] = useState('');
  const [year, setYear] = useState('');
  const [gateError, setGateError] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [guardian, setGuardian] = useState(false);
  const [readPolicy, setReadPolicy] = useState(false);

  const words = WORDS[settings.locale === 'he' ? 'he' : 'en'];
  const nowYear = new Date().getFullYear();

  function checkGate() {
    const y = Number(year);
    if (Number(answer) !== q.a * q.b) {
      setGateError(t('consent.gateWrong'));
      setAnswer('');
      setQ(newQuestion());
      return;
    }
    if (!Number.isInteger(y) || y > nowYear - 18 || y < nowYear - 100) {
      setGateError(t('consent.gateAdult'));
      return;
    }
    setGateError(null);
    setStep('confirm');
  }

  function approve() {
    updateSettings({ parentConsent: { name: name.trim(), at: new Date().toISOString() } });
    setStep('done');
  }

  if (step === 'intro') {
    return (
      <View style={{ gap: space.md }}>
        <Card style={{ gap: space.sm }}>
          <Row>
            <Icon name="user" color={colors.accent} />
            <Txt bold style={{ flex: 1 }}>
              {t('consent.hereTitle')}
            </Txt>
          </Row>
          <Txt dim>{t('consent.hereBody')}</Txt>
        </Card>
        <Button title={t('consent.hereCta')} onPress={() => setStep('gate')} />
      </View>
    );
  }

  if (step === 'gate') {
    return (
      <View style={{ gap: space.md }}>
        <Txt v="title">{t('consent.gateTitle')}</Txt>
        <Input
          label={t('consent.gateQ', { a: words[q.a], b: words[q.b] })}
          value={answer}
          onChangeText={(v) => setAnswer(v.replace(/\D/g, '').slice(0, 3))}
          keyboardType="number-pad"
        />
        <Input
          label={t('consent.gateYear')}
          value={year}
          onChangeText={(v) => setYear(v.replace(/\D/g, '').slice(0, 4))}
          keyboardType="number-pad"
          placeholder="1985"
        />
        {gateError && <Txt color={colors.danger}>{gateError}</Txt>}
        <Button title={t('common.continue')} onPress={checkGate} disabled={!answer || year.length !== 4} />
        <Button title={t('common.back')} variant="ghost" size="md" onPress={() => setStep('intro')} />
      </View>
    );
  }

  if (step === 'confirm') {
    return (
      <View style={{ gap: space.md }}>
        <Txt v="title">{t('consent.confirmTitle')}</Txt>
        <Input label={t('consent.parentName')} value={name} onChangeText={setName} autoCapitalize="words" textContentType="name" />
        <Card style={{ paddingVertical: 0 }}>
          <ToggleRow title={t('consent.iAmGuardian')} value={guardian} onChange={setGuardian} />
          <ToggleRow title={t('consent.iReadPolicy')} value={readPolicy} onChange={setReadPolicy} />
        </Card>
        <Button title={t('legal.privacy')} variant="ghost" size="md" onPress={() => router.push('/legal/privacy')} />
        <Button title={t('consent.approve')} icon="check" onPress={approve} disabled={name.trim().length < 2 || !guardian || !readPolicy} />
        <Button title={t('common.back')} variant="ghost" size="md" onPress={() => setStep('gate')} />
      </View>
    );
  }

  return (
    <Row>
      <Icon name="check" color={colors.success} />
      <Txt style={{ flex: 1 }}>{t('consent.grantedBody')}</Txt>
    </Row>
  );
}
