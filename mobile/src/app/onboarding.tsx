import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { Button, Chip, Gap, Input, Row, Screen, Txt, Card } from '@/components/ui';
import { Icon } from '@/components/Icon';
import { ageStatus, MIN_AGE } from '@/domain/age';
import { t } from '@/lib/i18n';
import { ensurePermission } from '@/lib/notifications';
import { space, useTheme } from '@/lib/theme';
import { useApp } from '@/providers/AppState';

/**
 * First-run flow: language → birth date (age gate) → playing hand → reminders.
 * No account is created here; the free features work fully offline.
 */
export default function Onboarding() {
  const { colors } = useTheme();
  const { settings, updateSettings, changeLocale } = useApp();
  const [step, setStep] = useState(0);
  const [day, setDay] = useState('');
  const [month, setMonth] = useState('');
  const [year, setYear] = useState('');
  const [ageError, setAgeError] = useState<string | null>(null);

  const birthDate = `${year.padStart(4, '0')}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;

  function submitAge() {
    const status = ageStatus(birthDate, new Date());
    if (status === 'invalid') return setAgeError(t('onb.ageInvalid'));
    if (status === 'tooYoung') return setAgeError(t('onb.tooYoung', { n: MIN_AGE }));
    setAgeError(null);
    updateSettings({ birthDate });
    setStep(2);
  }

  async function finish(withReminders: boolean) {
    if (withReminders) {
      const granted = await ensurePermission(true);
      updateSettings({ reminders: { ...settings.reminders, enabled: granted, weeklySummary: granted } });
    } else {
      updateSettings({ reminders: { ...settings.reminders, enabled: false, weeklySummary: false } });
    }
    updateSettings({ onboarded: true });
    router.replace('/');
  }

  const status = settings.birthDate ? ageStatus(settings.birthDate, new Date()) : null;

  return (
    <Screen edges={['top', 'bottom']}>
      <Row gap={6} style={{ justifyContent: 'center', marginBottom: space.xl }}>
        {[0, 1, 2, 3].map((i) => (
          <View key={i} style={{ width: i === step ? 28 : 8, height: 8, borderRadius: 4, backgroundColor: i <= step ? colors.accent : colors.surface2 }} />
        ))}
      </Row>

      {step === 0 && (
        <View style={{ gap: space.lg }}>
          <View style={{ alignItems: 'center', gap: space.md, marginVertical: space.xl }}>
            <View style={{ width: 96, height: 96, borderRadius: 28, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center' }}>
              <Txt v="hero" color="#fff">
                🏓
              </Txt>
            </View>
            <Txt v="hero" center>
              TT Coach
            </Txt>
            <Txt v="bodyLg" dim center>
              {t('onb.tagline')}
            </Txt>
          </View>
          <Txt bold>{t('onb.chooseLanguage')}</Txt>
          <Row>
            <Chip label="עברית" active={settings.locale === 'he'} onPress={() => changeLocale('he')} />
            <Chip label="English" active={settings.locale === 'en'} onPress={() => changeLocale('en')} />
          </Row>
          <Gap />
          {[
            ['target', t('onb.point1')],
            ['sparkles', t('onb.point2')],
            ['chart', t('onb.point3')],
          ].map(([icon, text]) => (
            <Row key={text}>
              <Icon name={icon as 'target'} color={colors.accent} />
              <Txt style={{ flex: 1 }}>{text}</Txt>
            </Row>
          ))}
          <Gap />
          <Button title={t('common.continue')} onPress={() => setStep(1)} />
        </View>
      )}

      {step === 1 && (
        <View style={{ gap: space.lg }}>
          <Txt v="h1">{t('onb.ageTitle')}</Txt>
          <Txt dim>{t('onb.ageWhy')}</Txt>
          <Row>
            <View style={{ flex: 1 }}>
              <Input label={t('onb.day')} keyboardType="number-pad" maxLength={2} value={day} onChangeText={setDay} placeholder="DD" />
            </View>
            <View style={{ flex: 1 }}>
              <Input label={t('onb.month')} keyboardType="number-pad" maxLength={2} value={month} onChangeText={setMonth} placeholder="MM" />
            </View>
            <View style={{ flex: 1.4 }}>
              <Input label={t('onb.year')} keyboardType="number-pad" maxLength={4} value={year} onChangeText={setYear} placeholder="YYYY" />
            </View>
          </Row>
          {ageError && <Txt color={colors.danger}>{ageError}</Txt>}
          <Button title={t('common.continue')} onPress={submitAge} disabled={!day || !month || year.length !== 4} />
          <Button title={t('common.back')} variant="ghost" onPress={() => setStep(0)} />
        </View>
      )}

      {step === 2 && (
        <View style={{ gap: space.lg }}>
          {status === 'needsConsent' && (
            <Card accent>
              <Row style={{ alignItems: 'flex-start' }}>
                <Icon name="shield" color={colors.accent} />
                <Txt style={{ flex: 1 }}>{t('onb.minorNote')}</Txt>
              </Row>
            </Card>
          )}
          <Txt v="h1">{t('onb.handTitle')}</Txt>
          <Row>
            {(['right', 'left'] as const).map((h) => (
              <Pressable
                key={h}
                accessibilityRole="button"
                accessibilityState={{ selected: settings.handedness === h }}
                onPress={() => updateSettings({ handedness: h })}
                style={{
                  flex: 1,
                  padding: space.xl,
                  borderRadius: 16,
                  alignItems: 'center',
                  gap: 8,
                  backgroundColor: settings.handedness === h ? colors.accent : colors.surface,
                  borderWidth: 1,
                  borderColor: colors.border,
                }}
              >
                <Txt v="hero">{h === 'right' ? '🫱' : '🫲'}</Txt>
                <Txt bold color={settings.handedness === h ? '#fff' : undefined}>
                  {h === 'right' ? t('onb.right') : t('onb.left')}
                </Txt>
              </Pressable>
            ))}
          </Row>
          <Button title={t('common.continue')} onPress={() => setStep(3)} />
        </View>
      )}

      {step === 3 && (
        <View style={{ gap: space.lg }}>
          <Icon name="bell" size={56} color={colors.accent} />
          <Txt v="h1">{t('onb.remindTitle')}</Txt>
          <Txt dim>{t('onb.remindBody')}</Txt>
          <Button title={t('onb.remindYes')} icon="bell" onPress={() => finish(true)} />
          <Button title={t('onb.remindNo')} variant="secondary" onPress={() => finish(false)} />
          <Txt v="caption" dim center>
            {t('onb.legal')}
          </Txt>
          <Row style={{ justifyContent: 'center' }}>
            <Button title={t('legal.terms')} variant="ghost" size="md" onPress={() => router.push('/legal/terms')} />
            <Button title={t('legal.privacy')} variant="ghost" size="md" onPress={() => router.push('/legal/privacy')} />
          </Row>
        </View>
      )}
    </Screen>
  );
}
