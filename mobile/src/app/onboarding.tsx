import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { Image } from 'expo-image';
import { Button, Eyebrow, Input, Notice, Row, Screen, Segmented, Txt } from '@/components/ui';
import { BrandMark } from '@/components/brand';
import { hasSupabase } from '@/lib/config';
import { Icon } from '@/components/Icon';
import { ageStatus, MIN_AGE } from '@/domain/age';
import { t } from '@/lib/i18n';
import { ensurePermission } from '@/lib/notifications';
import { fonts, radius, space, useTheme } from '@/lib/theme';
import { useApp, type PlayerProfile } from '@/providers/AppState';

/**
 * First-run flow: language → name and email → birth date (age gate) → a short player
 * questionnaire (hand, grip, level, years, style, goals, week) → reminders.
 * The answers stay on this device and pick the first plans.
 */
const N = 10; // numbered steps after the welcome screen
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
type Draft = Omit<PlayerProfile, 'goals'> & { goals: PlayerProfile['goals'] };
export default function Onboarding() {
  const { colors } = useTheme();
  const { settings, updateSettings, changeLocale } = useApp();
  const [step, setStep] = useState(0);
  const [day, setDay] = useState('');
  const [month, setMonth] = useState('');
  const [year, setYear] = useState('');
  const [ageError, setAgeError] = useState<string | null>(null);
  const [emailError, setEmailError] = useState(false);
  const [p, setP] = useState<Draft>(
    settings.profile ?? { name: '', email: '', grip: 'shake', level: 'club', years: '1to3', style: 'unsure', goals: [], perWeek: 2, minutes: 30 },
  );
  const set = (patch: Partial<Draft>) => setP((cur) => ({ ...cur, ...patch }));

  const birthDate = `${year.padStart(4, '0')}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;

  function submitAge() {
    const status = ageStatus(birthDate, new Date());
    if (status === 'invalid') return setAgeError(t('onb.ageInvalid'));
    if (status === 'tooYoung') return setAgeError(t('onb.tooYoung', { n: MIN_AGE }));
    setAgeError(null);
    updateSettings({ birthDate });
    setStep(3);
  }

  function submitAccount() {
    if (!EMAIL.test(p.email.trim())) return setEmailError(true);
    setEmailError(false);
    set({ email: p.email.trim().toLowerCase(), name: p.name.trim() });
    setStep(2);
  }

  async function finish(withReminders: boolean) {
    if (withReminders) {
      const granted = await ensurePermission(true);
      updateSettings({ reminders: { ...settings.reminders, enabled: granted, weeklySummary: granted } });
    } else {
      updateSettings({ reminders: { ...settings.reminders, enabled: false, weeklySummary: false } });
    }
    updateSettings({ onboarded: true, profile: p });
    router.replace('/');
  }

  const status = settings.birthDate ? ageStatus(settings.birthDate, new Date()) : null;

  // The step's main action sits in the thumb zone.
  const next = () => setStep(step + 1);
  const footer =
    step === 0 ? (
      <View style={{ gap: space.xs }}>
        <Button title={t('onb.start')} onPress={next} />
        {hasSupabase() ? <Button title={t('onb.haveAccount')} variant="ghost" onPress={() => router.push('/auth')} /> : null}
      </View>
    ) : step === 1 ? (
      <Button title={t('common.continue')} onPress={submitAccount} disabled={!p.name.trim() || !p.email.trim()} />
    ) : step === 2 ? (
      <Button title={t('common.continue')} onPress={submitAge} disabled={!day || !month || year.length !== 4} />
    ) : step < N ? (
      <Button title={t('common.continue')} onPress={next} disabled={step === 8 && p.goals.length === 0} />
    ) : (
      <View style={{ gap: space.sm }}>
        <Button title={t('onb.remindYes')} onPress={() => finish(true)} />
        <Button title={t('onb.remindNo')} variant="secondary" onPress={() => finish(false)} />
      </View>
    );

  const head = (i: number, title: string, sub?: string) => (
    <View style={{ gap: space.sm }}>
      <Eyebrow>{t('onb.stepOf', { i, n: N })}</Eyebrow>
      <Txt v="h1">{title}</Txt>
      {sub ? <Txt dim>{sub}</Txt> : null}
    </View>
  );
  const back = step > 0 ? <Button title={t('common.back')} variant="ghost" onPress={() => setStep(step - 1)} /> : null;

  return (
    <Screen edges={['top', 'bottom']} footer={footer}>
      {step > 0 && (
        <Row gap={4} style={{ marginBottom: space.xl }}>
          {Array.from({ length: N }, (_, i) => (
            <View key={i} style={{ flex: 1, height: 4, borderRadius: 2, backgroundColor: i < step ? colors.accent : colors.surface3 }} />
          ))}
        </Row>
      )}

      {step === 0 && (
        <View style={{ flex: 1 }}>
          <Row style={{ justifyContent: 'space-between' }}>
            <Row gap={10}>
              <BrandMark size={34} />
              <Txt style={{ fontFamily: fonts.heavy, fontSize: 21, lineHeight: 26, writingDirection: 'ltr' }}>TT Coach</Txt>
            </Row>
            {/* Language: a small two-way switch */}
            <View style={{ flexDirection: 'row', padding: 3, borderRadius: radius.pill, backgroundColor: colors.surface2 }}>
              {(['he', 'en'] as const).map((code) => {
                const on = settings.locale === code;
                return (
                  <Pressable
                    key={code}
                    accessibilityRole="button"
                    accessibilityState={{ selected: on }}
                    onPress={() => changeLocale(code)}
                    style={{ minHeight: 34, paddingHorizontal: 12, borderRadius: radius.pill, justifyContent: 'center', backgroundColor: on ? colors.surface : 'transparent' }}
                  >
                    <Txt v="caption" color={on ? colors.text : colors.textDim} style={{ fontFamily: on ? fonts.bold : fonts.medium }}>
                      {code === 'he' ? 'עברית' : 'English'}
                    </Txt>
                  </Pressable>
                );
              })}
            </View>
          </Row>
          {/* The hall: a still from the app's own drill demos */}
          <Image
            source={require('../../assets/images/hall-hero.jpg')}
            accessibilityIgnoresInvertColors
            accessible={false}
            contentFit="cover"
            style={{ width: '100%', aspectRatio: 3 / 2, borderRadius: radius.lg + 4, marginTop: space.xl, marginBottom: space.xl, backgroundColor: colors.surface3 }}
          />
          <View style={{ gap: space.md }}>
            <Txt style={{ fontFamily: fonts.heavy, fontSize: 40, lineHeight: 46, color: colors.text }}>
              {t('onb.w1')}
              {'\n'}
              {t('onb.w2')}
              {'\n'}
              <Txt style={{ fontFamily: fonts.heavy, fontSize: 40, lineHeight: 46, color: colors.accent }}>{t('onb.w3')}</Txt>
            </Txt>
            <Txt v="bodyLg" dim style={{ fontFamily: fonts.medium, fontSize: 17, lineHeight: 26, maxWidth: 340 }}>
              {t('onb.lede')}
            </Txt>
          </View>
        </View>
      )}

      {step === 1 && (
        <View style={{ gap: space.lg }}>
          {head(1, t('onb.accountTitle'), t('onb.accountSub'))}
          <Input label={t('onb.name')} value={p.name} onChangeText={(v) => set({ name: v })} autoComplete="name" textContentType="name" maxLength={40} />
          <Input
            label={t('onb.email')}
            value={p.email}
            onChangeText={(v) => {
              set({ email: v });
              setEmailError(false);
            }}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="email"
            textContentType="emailAddress"
            placeholder="name@example.com"
            style={{ writingDirection: 'ltr', textAlign: 'left' }}
          />
          {emailError && <Notice tone="error" body={t('onb.emailWrong')} />}
          <Txt v="caption" dim>
            {t('onb.emailWhy')}
          </Txt>
          {back}
        </View>
      )}

      {step === 2 && (
        <View style={{ gap: space.lg }}>
          {head(2, t('onb.ageTitle'))}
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
          {back}
        </View>
      )}

      {step === 3 && (
        <View style={{ gap: space.lg }}>
          {status === 'needsConsent' && (
            <Notice body={t('onb.minorNote')} />
          )}
          {head(3, t('onb.handTitle'))}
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

      {step === 4 && (
        <View style={{ gap: space.lg }}>
          {head(4, t('onb.gripTitle'))}
          <Options value={p.grip} onChange={(grip) => set({ grip })} options={[['shake', t('onb.grip.shake'), t('onb.grip.shakeSub')], ['pen', t('onb.grip.pen'), t('onb.grip.penSub')]]} />
          {back}
        </View>
      )}

      {step === 5 && (
        <View style={{ gap: space.lg }}>
          {head(5, t('onb.levelTitle'))}
          <Options
            value={p.level}
            onChange={(level) => set({ level })}
            options={[
              ['new', t('onb.level.new'), t('onb.level.newSub')],
              ['club', t('onb.level.club'), t('onb.level.clubSub')],
              ['advanced', t('onb.level.advanced'), t('onb.level.advancedSub')],
              ['league', t('onb.level.league'), t('onb.level.leagueSub')],
            ]}
          />
          {back}
        </View>
      )}

      {step === 6 && (
        <View style={{ gap: space.lg }}>
          {head(6, t('onb.yearsTitle'))}
          <Options
            value={p.years}
            onChange={(years) => set({ years })}
            options={[
              ['lt1', t('onb.years.lt1')],
              ['1to3', t('onb.years.1to3')],
              ['3to5', t('onb.years.3to5')],
              ['gt5', t('onb.years.gt5')],
            ]}
          />
          {back}
        </View>
      )}

      {step === 7 && (
        <View style={{ gap: space.lg }}>
          {head(7, t('onb.styleTitle'))}
          <Options
            value={p.style}
            onChange={(style) => set({ style })}
            options={[
              ['attack', t('onb.style.attack'), t('onb.style.attackSub')],
              ['defend', t('onb.style.defend'), t('onb.style.defendSub')],
              ['allround', t('onb.style.allround'), t('onb.style.allroundSub')],
              ['unsure', t('onb.style.unsure')],
            ]}
          />
          {back}
        </View>
      )}

      {step === 8 && (
        <View style={{ gap: space.lg }}>
          {head(8, t('onb.goalsTitle'), t('onb.goalsSub'))}
          <Options
            multi
            value={p.goals}
            onChange={(g) => set({ goals: p.goals.includes(g) ? p.goals.filter((x) => x !== g) : p.goals.length < 3 ? [...p.goals, g] : p.goals })}
            options={(['technique', 'serve', 'footwork', 'fitness', 'matches', 'fun'] as const).map((g) => [g, t(`onb.goal.${g}` as 'onb.goal.fun')] as [typeof g, string])}
          />
          {back}
        </View>
      )}

      {step === 9 && (
        <View style={{ gap: space.lg }}>
          {head(9, t('onb.weekTitle'))}
          <Eyebrow>{t('onb.perWeek')}</Eyebrow>
          <Segmented options={([1, 2, 3, 4] as const).map((n) => ({ value: String(n), label: n === 4 ? '4+' : String(n) }))} value={String(p.perWeek)} onChange={(v) => set({ perWeek: Number(v) as Draft['perWeek'] })} />
          <Eyebrow>{t('onb.minutes')}</Eyebrow>
          <Segmented options={([15, 30, 45, 60] as const).map((n) => ({ value: String(n), label: t('common.minShort', { n }) }))} value={String(p.minutes)} onChange={(v) => set({ minutes: Number(v) as Draft['minutes'] })} />
          {back}
        </View>
      )}

      {step === N && (
        <View style={{ gap: space.lg }}>
          {head(N, t('onb.remindTitle'))}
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

/** A vertical list of answers: one (or, with multi, several) can be chosen. */
function Options<T extends string>({
  value,
  onChange,
  options,
  multi,
}: {
  value: T | T[];
  onChange: (v: T) => void;
  options: [T, string, string?][];
  multi?: boolean;
}) {
  const { colors } = useTheme();
  return (
    <View accessibilityRole={multi ? undefined : 'radiogroup'} style={{ gap: space.sm }}>
      {options.map(([v, label, sub]) => {
        const on = Array.isArray(value) ? value.includes(v) : value === v;
        return (
          <Pressable
            key={v}
            accessibilityRole={multi ? 'checkbox' : 'radio'}
            accessibilityState={{ checked: on }}
            onPress={() => onChange(v)}
            style={({ pressed }) => ({
              flexDirection: 'row',
              alignItems: 'center',
              gap: space.md,
              minHeight: 60,
              paddingHorizontal: space.lg,
              paddingVertical: space.md,
              borderRadius: radius.md,
              backgroundColor: colors.surface,
              borderWidth: on ? 2 : 1,
              borderColor: on ? colors.accent : colors.border,
              opacity: pressed ? 0.8 : 1,
            })}
          >
            <View style={{ flex: 1, gap: 2 }}>
              <Txt v="bodyLg" style={{ fontSize: 16, lineHeight: 22 }}>
                {label}
              </Txt>
              {sub ? (
                <Txt v="caption" dim>
                  {sub}
                </Txt>
              ) : null}
            </View>
            <View style={{ width: 22, height: 22, borderRadius: multi ? 6 : 11, borderWidth: 2, borderColor: on ? colors.accent : colors.textFaint, backgroundColor: on ? colors.accent : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
              {on && <Icon name="check" size={14} color={colors.onAccent} strokeWidth={3} />}
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

