import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { Button, Eyebrow, Input, Notice, Row, Screen, Segmented, TableLine, Txt } from '@/components/ui';
import { TableArt } from '@/components/brand';
import { Icon } from '@/components/Icon';
import { ageStatus, MIN_AGE } from '@/domain/age';
import { t } from '@/lib/i18n';
import { ensurePermission } from '@/lib/notifications';
import { fonts, radius, space, useTheme } from '@/lib/theme';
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

  // The step's main action sits in the thumb zone.
  const footer =
    step === 0 ? (
      <Button title={t('common.continue')} onPress={() => setStep(1)} />
    ) : step === 1 ? (
      <Button title={t('common.continue')} onPress={submitAge} disabled={!day || !month || year.length !== 4} />
    ) : step === 2 ? (
      <Button title={t('common.continue')} onPress={() => setStep(3)} />
    ) : (
      <View style={{ gap: space.sm }}>
        <Button title={t('onb.remindYes')} onPress={() => finish(true)} />
        <Button title={t('onb.remindNo')} variant="secondary" onPress={() => finish(false)} />
      </View>
    );

  return (
    <Screen edges={['top', 'bottom']} footer={footer}>
      <Row gap={6} style={{ marginBottom: space.xl }}>
        {[0, 1, 2, 3].map((i) => (
          <View key={i} style={{ flex: 1, height: 2, backgroundColor: i <= step ? colors.line : colors.surface3 }} />
        ))}
      </Row>

      {step === 0 && (
        <View style={{ gap: space.lg }}>
          <TableArt height={150} />
          <View>
            <Txt v="h1" style={{ fontSize: 64, lineHeight: 66 }}>
              TT Coach
            </Txt>
            <TableLine width={56} />
            <Txt v="bodyLg" style={{ marginTop: space.md, fontFamily: fonts.regular }}>
              {t('onb.tagline')}
            </Txt>
          </View>
          <View style={{ gap: space.md }}>
            {[t('onb.point1'), t('onb.point2'), t('onb.point3')].map((text) => (
              <Row key={text} gap={space.md} style={{ alignItems: 'flex-start' }}>
                <Icon name="check" size={18} color={colors.text} strokeWidth={2} />
                <Txt style={{ flex: 1 }}>{text}</Txt>
              </Row>
            ))}
          </View>
          <View style={{ gap: space.sm }}>
            <Eyebrow>{t('onb.chooseLanguage')}</Eyebrow>
            <Segmented
              options={[
                { value: 'he', label: 'עברית' },
                { value: 'en', label: 'English' },
              ]}
              value={settings.locale}
              onChange={(code) => changeLocale(code)}
            />
          </View>
        </View>
      )}

      {step === 1 && (
        <View style={{ gap: space.lg }}>
          <View>
            <Eyebrow>{t('onb.stepOf', { i: 1, n: 3 })}</Eyebrow>
            <Txt v="h1">{t('onb.ageTitle')}</Txt>
          </View>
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
          <Button title={t('common.back')} variant="ghost" onPress={() => setStep(0)} />
        </View>
      )}

      {step === 2 && (
        <View style={{ gap: space.lg }}>
          {status === 'needsConsent' && (
            <Notice body={t('onb.minorNote')} />
          )}
          <View>
            <Eyebrow>{t('onb.stepOf', { i: 2, n: 3 })}</Eyebrow>
            <Txt v="h1">{t('onb.handTitle')}</Txt>
          </View>
          <Row>
            {(['right', 'left'] as const).map((h) => (
              <Pressable
                key={h}
                accessibilityRole="button"
                accessibilityState={{ selected: settings.handedness === h }}
                onPress={() => updateSettings({ handedness: h })}
                style={{
                  flex: 1,
                  paddingVertical: space.xl,
                  borderRadius: radius.md,
                  alignItems: 'center',
                  gap: space.md,
                  backgroundColor: colors.surface,
                  borderWidth: settings.handedness === h ? 2 : 1,
                  borderColor: settings.handedness === h ? colors.accent : colors.border,
                }}
              >
                {/* the racket is drawn for a right-hander; mirrored for the left hand */}
                <View style={{ transform: [{ scaleX: h === 'left' ? 1 : -1 }] }}>
                  <Icon name="paddle" size={56} color={settings.handedness === h ? colors.text : colors.textFaint} strokeWidth={1.8} />
                </View>
                <Txt bold>
                  {h === 'right' ? t('onb.right') : t('onb.left')}
                </Txt>
              </Pressable>
            ))}
          </Row>
        </View>
      )}

      {step === 3 && (
        <View style={{ gap: space.lg }}>
          <View>
            <Eyebrow>{t('onb.stepOf', { i: 3, n: 3 })}</Eyebrow>
            <Txt v="h1">{t('onb.remindTitle')}</Txt>
          </View>
          <Txt dim>{t('onb.remindBody')}</Txt>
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
