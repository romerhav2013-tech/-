import { useState } from 'react';
import { Platform, Pressable, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import type { PurchasesPackage } from 'react-native-purchases';
import { Button, Card, Gap, Input, ModalHeader, Notice, Row, Screen, TableLine, Txt, useHaptic } from '@/components/ui';
import { Icon } from '@/components/Icon';
import { Medal } from '@/components/brand';
import { annualSavingsPct, COMPARISON, PRICING } from '@/domain/paywall';
import type { PremiumFeature } from '@/domain/types';
import { t, type TKey } from '@/lib/i18n';
import { isCancelled } from '@/lib/purchases';
import { hasPurchases } from '@/lib/config';
import { fonts, hues, radius, space, useTheme } from '@/lib/theme';
import { FRIENDS, isFriendCode, normalizeCode } from '@/lib/friendCodes';
import { useApp } from '@/providers/AppState';
import { useAuth } from '@/providers/Auth';
import { useSubscription } from '@/providers/Subscription';

type Choice = 'annual' | 'monthly' | 'coach';

/**
 * Paywall. Rules we follow on purpose:
 *  - a large, always-visible close button; closing never nags,
 *  - the real price, renewal period and trial terms right next to the button,
 *  - an honest free vs premium comparison,
 *  - "Restore purchases" is always available.
 */
export default function Paywall() {
  const { feature, trigger } = useLocalSearchParams<{ feature?: PremiumFeature; trigger?: string }>();
  const { colors } = useTheme();
  const { plans, purchase, restore, isPremium, entitlements, offeringsLoaded } = useSubscription();
  const { cloudOk, ageStatus, configured } = useAuth();
  const [choice, setChoice] = useState<Choice>(feature === 'coachMode' ? 'coach' : 'annual');
  const [busy, setBusy] = useState<'buy' | 'restore' | null>(null);
  // Results are shown on the screen: success turns it into the "you're in" state, problems
  // appear right above the button.
  const [notice, setNotice] = useState<{ tone: 'error' | 'info'; title: string; body: string } | null>(null);
  const [justBought, setJustBought] = useState(false);
  const haptic = useHaptic();
  const storeReady = hasPurchases() && configured;
  const savings = annualSavingsPct(
    plans.monthly?.product.price ?? PRICING.monthly,
    plans.annual?.product.price ?? PRICING.annual,
  );

  const close = () => (router.canGoBack() ? router.back() : router.replace('/'));

  const pkg: PurchasesPackage | null = choice === 'annual' ? plans.annual : choice === 'monthly' ? plans.monthly : plans.coach;
  const fallbackPrice = { annual: `₪${PRICING.annual}`, monthly: `₪${PRICING.monthly.toFixed(2)}`, coach: `₪${PRICING.coachMonthly.toFixed(2)}` };
  const price = (c: Choice) => {
    const p = c === 'annual' ? plans.annual : c === 'monthly' ? plans.monthly : plans.coach;
    return p?.product.priceString ?? fallbackPrice[c];
  };
  const hasTrial = (p: PurchasesPackage | null) => Boolean(p?.product.introPrice && p.product.introPrice.price === 0);

  async function buy() {
    if (!cloudOk) {
      router.push('/consent');
      return;
    }
    if (!pkg) return;
    setNotice(null);
    setBusy('buy');
    try {
      const ok = await purchase(pkg);
      if (ok) {
        haptic('success');
        setJustBought(true);
      }
    } catch (e) {
      if (!isCancelled(e)) setNotice({ tone: 'error', title: t('pw.errorTitle'), body: t(errorKey(e)) });
    } finally {
      setBusy(null);
    }
  }

  async function doRestore() {
    setNotice(null);
    setBusy('restore');
    try {
      const ok = await restore();
      if (ok) haptic('success');
      else setNotice({ tone: 'info', title: t('pw.nothingTitle'), body: t('pw.nothingBody') });
    } catch (e) {
      setNotice({ tone: 'error', title: t('pw.errorTitle'), body: t(errorKey(e)) });
    } finally {
      setBusy(null);
    }
  }

  const hasCoach = entitlements.includes('coach');
  if (isPremium && (feature !== 'coachMode' || hasCoach)) {
    return (
      <Screen edges={['top', 'bottom']} footer={<Button title={t('common.close')} onPress={close} />}>
        <ModalHeader onClose={close} />
        <Medal icon="star" earned size={64} />
        <Gap h={space.md} />
        <Txt v="h1">{justBought ? t('pw.thanksTitle') : hasCoach ? t('pw.alreadyCoach') : t('pw.alreadyTitle')}</Txt>
        <TableLine />
        <Txt v="bodyLg" dim style={{ marginTop: space.md }}>
          {justBought ? t('pw.thanksBody') : t('pw.alreadyBody')}
        </Txt>
        <Card style={{ marginTop: space.xl, gap: space.sm }}>
          {COMPARISON.filter((r) => r.premium === true && r.free !== true).map((row) => (
            <Row key={row.key} gap={space.sm}>
              <Icon name="check" size={20} color={colors.text} strokeWidth={2} />
              <Txt style={{ flex: 1 }}>{t(`cmp.${row.key}` as TKey)}</Txt>
            </Row>
          ))}
          {hasCoach && (
            <Row gap={space.sm}>
              <Icon name="check" size={20} color={colors.text} strokeWidth={2} />
              <Txt style={{ flex: 1 }}>{t('pw.coachSub')}</Txt>
            </Row>
          )}
        </Card>
      </Screen>
    );
  }

  const featureLine = feature ? (`pw.feature.${feature}` as TKey) : trigger === 'workout' ? 'pw.afterWorkout' : null;

  const cta =
    ageStatus === 'needsConsent' && !cloudOk ? (
      <Button title={t('consent.open')} icon="shield" onPress={() => router.push('/consent')} />
    ) : storeReady ? (
      <Button
        title={hasTrial(pkg) ? t('pw.ctaTrial', { n: PRICING.trialDays }) : t('pw.cta')}
        onPress={buy}
        loading={busy === 'buy'}
        disabled={!pkg || busy !== null}
      />
    ) : (
      <Txt dim center style={{ paddingVertical: space.md }}>
        {Platform.OS === 'web' ? t('pw.webOnly') : offeringsLoaded ? t('pw.notConfigured') : t('common.loading')}
      </Txt>
    );

  // Friends build: no store, Premium opens with an invite code.
  const friendsMode = FRIENDS && !storeReady;

  return (
    <Screen
      edges={['top', 'bottom']}
      footer={friendsMode ? <FriendCodeEntry onUnlocked={() => setJustBought(true)} /> : 
        <View style={{ gap: space.sm }}>
          {notice && <Notice tone={notice.tone} title={notice.title} body={notice.body} />}
          {cta}
          {/* Terms right next to the button (store requirements) */}
          <Txt v="caption" dim center style={{ fontSize: 12, lineHeight: 16 }}>
            {choice === 'coach'
              ? t('pw.termsCoach', { price: price('coach') })
              : t(hasTrial(pkg) ? 'pw.terms' : 'pw.termsNoTrial', { n: PRICING.trialDays, price: choice === 'annual' ? t('pw.perYear', { price: price('annual') }) : t('pw.perMonth', { price: price('monthly') }) })}{' '}
            {Platform.OS === 'ios' ? t('pw.renewIos') : t('pw.renewAndroid')}
          </Txt>
        </View>
      }
    >
      <ModalHeader onClose={close} />
      <Txt v="h1">{t('pw.headline')}</Txt>
      <TableLine />
      <Txt v="bodyLg" dim style={{ marginTop: space.md, fontFamily: fonts.regular }}>
        {featureLine ? t(featureLine) : t('pw.sub')}
      </Txt>
      {ageStatus === 'needsConsent' && !cloudOk ? (
        <Txt style={{ marginTop: space.md }}>{t('pw.needConsent')}</Txt>
      ) : null}

      {/* What you get: four lines, not a feature matrix */}
      <View style={{ marginTop: space.xl, gap: space.md }}>
        {(['adaptive', 'drills', 'programs', 'ai'] as const).map((k, i) => (
          <Row key={k} style={{ alignItems: 'flex-start' }} gap={space.md}>
            <View style={{ width: 26, height: 26, borderRadius: 13, backgroundColor: hues[i], alignItems: 'center', justifyContent: 'center' }}>
              <Icon name="check" size={16} color={colors.white} strokeWidth={2.6} />
            </View>
            <Txt style={{ flex: 1 }}>{t(`pw.benefit.${k}` as TKey)}</Txt>
          </Row>
        ))}
      </View>

      {friendsMode ? (
        <Txt dim style={{ marginTop: space.xl }}>
          {t('pw.code_body')}
        </Txt>
      ) : (
        planSection()
      )}
      <Button title={t('pw.notNow')} variant="ghost" onPress={close} />
    </Screen>
  );

  function planSection() {
    return (
      <>
      {/* Plans */}
      <View accessibilityRole="radiogroup" style={{ marginTop: space.xl, gap: space.sm }}>
        {feature !== 'coachMode' && (
          <>
            <PlanOption
              selected={choice === 'annual'}
              onPress={() => setChoice('annual')}
              title={t('pw.annual')}
              price={t('pw.perYear', { price: price('annual') })}
              sub={`${plans.annual?.product.pricePerMonthString ? t('pw.perMonthEq', { price: plans.annual.product.pricePerMonthString }) : t('pw.perMonthEq', { price: `₪${(PRICING.annual / 12).toFixed(2)}` })} · ${t('pw.save', { n: savings })}`}
            />
            <PlanOption selected={choice === 'monthly'} onPress={() => setChoice('monthly')} title={t('pw.monthly')} price={t('pw.perMonth', { price: price('monthly') })} />
          </>
        )}
        <PlanOption selected={choice === 'coach'} onPress={() => setChoice('coach')} title={t('pw.coach')} price={t('pw.perMonth', { price: price('coach') })} sub={t('pw.coachSub')} />
      </View>

      <Row style={{ justifyContent: 'center', marginTop: space.lg, flexWrap: 'wrap' }} gap={0}>
        <Button title={t('pw.restore')} variant="ghost" size="md" onPress={doRestore} loading={busy === 'restore'} disabled={!storeReady || busy !== null} />
        <Button title={t('legal.terms')} variant="ghost" size="md" onPress={() => router.push('/legal/terms')} />
        <Button title={t('legal.privacy')} variant="ghost" size="md" onPress={() => router.push('/legal/privacy')} />
      </Row>
      </>
    );
  }
}

function FriendCodeEntry({ onUnlocked }: { onUnlocked: () => void }) {
  const { updateSettings } = useApp();
  const haptic = useHaptic();
  const [code, setCode] = useState('');
  const [wrong, setWrong] = useState(false);
  const submit = () => {
    if (!isFriendCode(code)) {
      setWrong(true);
      haptic('warning');
      return;
    }
    updateSettings({ friendCode: normalizeCode(code) });
    haptic('success');
    onUnlocked();
  };
  return (
    <View style={{ gap: space.sm }}>
      <Input
        label={t('pw.code_label')}
        value={code}
        onChangeText={(v) => {
          setCode(v);
          setWrong(false);
        }}
        placeholder="TT-XXXX-XXXX"
        autoCapitalize="characters"
        autoCorrect={false}
        onSubmitEditing={submit}
        returnKeyType="done"
        style={{ fontFamily: fonts.numHeavy, fontSize: 20, letterSpacing: 2, writingDirection: 'ltr', textAlign: 'center' }}
      />
      {wrong && <Notice tone="error" body={t('pw.code_wrong')} />}
      <Button title={t('pw.code_cta')} onPress={submit} disabled={normalizeCode(code).length < 8} />
    </View>
  );
}

function errorKey(e: unknown): TKey {
  const m = e instanceof Error ? e.message : '';
  if (m === 'consent_required') return 'pw.needConsent';
  if (m === 'not_configured') return 'pw.notConfigured';
  return 'pw.errorBody';
}

function PlanOption({ selected, onPress, title, price, sub }: { selected: boolean; onPress: () => void; title: string; price: string; sub?: string }) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ checked: selected }}
      onPress={onPress}
      style={({ pressed }) => ({
        borderRadius: radius.md,
        padding: space.lg,
        borderWidth: selected ? 2 : 1,
        borderColor: selected ? colors.accent : colors.border,
        backgroundColor: colors.surface,
        opacity: pressed ? 0.85 : 1,
      })}
    >
      <Row gap={space.md}>
        <View style={{ width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: selected ? colors.accent : colors.textFaint, alignItems: 'center', justifyContent: 'center' }}>
          {selected && <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: colors.accent }} />}
        </View>
        <View style={{ flex: 1, gap: 2 }}>
          <Txt v="bodyLg" style={{ fontFamily: fonts.semibold }}>
            {title}
          </Txt>
          {sub ? (
            <Txt v="caption" dim>
              {sub}
            </Txt>
          ) : null}
        </View>
        <Txt style={{ fontFamily: fonts.numHeavy, fontSize: 20, lineHeight: 24, writingDirection: 'ltr' }}>{price}</Txt>
      </Row>
    </Pressable>
  );
}
