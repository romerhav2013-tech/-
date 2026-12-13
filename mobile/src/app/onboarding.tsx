import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { Button, Card, Eyebrow, Gap, IconTile, Input, Num, Row, Screen, Txt } from '@/components/ui';
import { TableArt } from '@/components/brand';
import { Icon } from '@/components/Icon';
import { ageStatus, MIN_AGE } from '@/domain/age';
import { t } from '@/lib/i18n';
import { ensurePermission } from '@/lib/notifications';
import { radius, space, useTheme } from '@/lib/theme';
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
      <Row gap={6} style={{ marginBottom: space.lg }}>
        {[0, 1, 2, 3].map((i) => (
          <View key={i} style={{ flex: 1, height: 4, borderRadius: 2, backgroundColor: i <= step ? colors.accent : colors.surface2 }} />
        ))}
      </Row>

      {step === 0 && (
        <View style={{ gap: space.lg }}>
          <View style={{ alignItems: 'center', marginTop: space.sm }}>
            <TableArt height={170} />
            <Row gap={0} style={{ marginTop: space.md, direction: 'ltr' }}>
              <Num size={46} style={{ letterSpacing: 1 }}>
                TT COACH
              </Num>
              <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: colors.accent, marginStart: 4, marginTop: 18 }} />
            </Row>
            <Txt v="title" center style={{ marginTop: space.xs }}>
              {t('onb.tagline')}
            </Txt>
          </View>
          <View style={{ gap: space.sm }}>
            <Eyebrow>{t('onb.chooseLanguage')}</Eyebrow>
            <View style={{ flexDirection: 'row', backgroundColor: colors.surface, borderRadius: radius.md, padding: 4 }}>
              {(
                [
                  ['he', 'עברית'],
                  ['en', 'English'],
                ] as const
              ).map(([code, label]) => {
                const on = settings.locale === code;
                return (
                  <Pressable
                    key={code}
                    accessibilityRole="button"
                    accessibilityState={{ selected: on }}
                    onPress={() => changeLocale(code)}
                    style={{ flex: 1, height: 42, borderRadius: radius.md - 4, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? colors.inverse : 'transparent' }}
                  >
                    <Txt bold color={on ? colors.onInverse : colors.textDim}>
                      {label}
                    </Txt>
                  </Pressable>
                );
              })}
            </View>
          </View>
          <View style={{ gap: space.md }}>
            {(
              [
                ['target', colors.accent, t('onb.point1')],
                ['sparkles', colors.court, t('onb.point2')],
                ['chart', colors.success, t('onb.point3')],
              ] as const
            ).map(([icon, color, text]) => (
              <Row key={text}>
                <IconTile name={icon} color={color} size={38} />
                <Txt style={{ flex: 1 }}>{text}</Txt>
              </Row>
            ))}
          </View>
          <Gap h={space.sm} />
          <Button title={t('common.continue')} onPress={() => setStep(1)} />
        </View>
      )}

      {step === 1 && (
        <View style={{ gap: space.lg }}>
          <Eyebrow>{t('onb.stepOf', { i: 1, n: 3 })}</Eyebrow>
          <Txt v="h1" style={{ marginTop: -space.md }}>
            {t('onb.ageTitle')}
          </Txt>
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
          <Eyebrow>{t('onb.stepOf', { i: 2, n: 3 })}</Eyebrow>
          <Txt v="h1" style={{ marginTop: -space.md }}>
            {t('onb.handTitle')}
          </Txt>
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
                  borderRadius: radius.lg,
                  alignItems: 'center',
                  gap: space.md,
                  backgroundColor: settings.handedness === h ? colors.inverse : colors.surface,
                }}
              >
                {/* the racket is drawn for a right-hander; mirrored for the left hand */}
                <View style={{ transform: [{ scaleX: h === 'left' ? 1 : -1 }] }}>
                  <Icon name="paddle" size={56} color={settings.handedness === h ? colors.accent : colors.textDim} strokeWidth={1.8} />
                </View>
                <Txt bold color={settings.handedness === h ? colors.onInverse : undefined}>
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
          <Eyebrow>{t('onb.stepOf', { i: 3, n: 3 })}</Eyebrow>
          <Txt v="h1" style={{ marginTop: -space.md }}>
            {t('onb.remindTitle')}
          </Txt>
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
