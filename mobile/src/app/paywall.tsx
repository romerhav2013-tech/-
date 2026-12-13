import { useState } from 'react';
import { Alert, Platform, Pressable, StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import type { PurchasesPackage } from 'react-native-purchases';
import { Button, Card, Gap, ModalHeader, Pill, Row, Screen, Txt } from '@/components/ui';
import { Icon } from '@/components/Icon';
import { Medal, TableArt } from '@/components/brand';
import { annualSavingsPct, COMPARISON, PRICING } from '@/domain/paywall';
import type { PremiumFeature } from '@/domain/types';
import { t, type TKey } from '@/lib/i18n';
import { isCancelled } from '@/lib/purchases';
import { hasPurchases } from '@/lib/config';
import { fonts, radius, space, useTheme } from '@/lib/theme';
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
    setBusy('buy');
    try {
      const ok = await purchase(pkg);
      if (ok) {
        Alert.alert(t('pw.thanksTitle'), t('pw.thanksBody'));
        close();
      }
    } catch (e) {
      if (!isCancelled(e)) Alert.alert(t('pw.errorTitle'), t(errorKey(e)));
    } finally {
      setBusy(null);
    }
  }

  async function doRestore() {
    setBusy('restore');
    try {
      const ok = await restore();
      Alert.alert(ok ? t('pw.restoredTitle') : t('pw.nothingTitle'), ok ? t('pw.restoredBody') : t('pw.nothingBody'));
      if (ok) close();
    } catch (e) {
      Alert.alert(t('pw.errorTitle'), t(errorKey(e)));
    } finally {
      setBusy(null);
    }
  }

  const hasCoach = entitlements.includes('coach');
  if (isPremium && (feature !== 'coachMode' || hasCoach)) {
    return (
      <Screen edges={['top', 'bottom']}>
        <ModalHeader onClose={close} />
        <Medal icon="star" earned size={72} />
        <Gap h={space.md} />
        <Txt v="h1">{hasCoach ? t('pw.alreadyCoach') : t('pw.alreadyTitle')}</Txt>
        <Txt v="bodyLg" dim style={{ marginTop: space.sm }}>
          {t('pw.alreadyBody')}
        </Txt>
        <Card style={{ marginTop: space.xl, gap: space.sm }}>
          {COMPARISON.filter((r) => r.premium === true && r.free !== true).map((row) => (
            <Row key={row.key} gap={space.sm}>
              <Icon name="check" size={20} color={colors.success} strokeWidth={2.5} />
              <Txt style={{ flex: 1 }}>{t(`cmp.${row.key}` as TKey)}</Txt>
            </Row>
          ))}
          {hasCoach && (
            <Row gap={space.sm}>
              <Icon name="check" size={20} color={colors.success} strokeWidth={2.5} />
              <Txt style={{ flex: 1 }}>{t('pw.coachSub')}</Txt>
            </Row>
          )}
        </Card>
        <Gap />
        <Button title={t('common.close')} onPress={close} />
      </Screen>
    );
  }

  const featureLine = feature ? (`pw.feature.${feature}` as TKey) : trigger === 'workout' ? 'pw.afterWorkout' : null;

  return (
    <Screen edges={['top', 'bottom']}>
      <ModalHeader onClose={close} />
      <TableArt height={120} />
      <Txt v="eyebrow" color={colors.gold} style={{ marginTop: space.sm }}>
        TT COACH PREMIUM
      </Txt>
      <Txt v="h1" style={{ marginTop: 2 }}>
        {t('pw.headline')}
      </Txt>
      <Txt v="bodyLg" dim style={{ marginTop: space.sm }}>
        {featureLine ? t(featureLine) : t('pw.sub')}
      </Txt>

      {/* Comparison */}
      <Card style={{ marginTop: space.xl, paddingVertical: space.md }}>
        {/* the Premium column sits on a tinted band */}
        <View pointerEvents="none" style={{ position: 'absolute', top: 6, bottom: 6, left: space.lg, right: space.lg, flexDirection: 'row' }}>
          <View style={{ flex: 1 }} />
          <View style={{ width: 72 }} />
          <View style={{ width: 72, borderRadius: radius.md, backgroundColor: colors.accent + '1A' }} />
        </View>
        <Row style={{ paddingBottom: space.sm }}>
          <View style={{ flex: 1 }} />
          <Txt v="caption" dim bold style={{ width: 72, textAlign: 'center' }}>
            {t('pw.free')}
          </Txt>
          <Txt v="caption" bold color={colors.accent} style={{ width: 72, textAlign: 'center' }}>
            {t('pw.premium')}
          </Txt>
        </Row>
        {COMPARISON.map((row) => (
          <Row key={row.key} style={{ paddingVertical: 9, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.surface3 }}>
            <Txt style={{ flex: 1 }} bold={row.feature === feature}>
              {t(`cmp.${row.key}` as TKey)}
            </Txt>
            <Cell v={row.free} />
            <Cell v={row.premium} accent />
          </Row>
        ))}
      </Card>

      {/* Plans */}
      <View style={{ marginTop: space.xl, gap: space.md }}>
        {feature !== 'coachMode' && (
          <>
            <PlanOption
              selected={choice === 'annual'}
              onPress={() => setChoice('annual')}
              title={t('pw.annual')}
              price={t('pw.perYear', { price: price('annual') })}
              sub={plans.annual?.product.pricePerMonthString ? t('pw.perMonthEq', { price: plans.annual.product.pricePerMonthString }) : t('pw.perMonthEq', { price: `₪${(PRICING.annual / 12).toFixed(2)}` })}
              badge={t('pw.save', { n: savings })}
              recommended
            />
            <PlanOption selected={choice === 'monthly'} onPress={() => setChoice('monthly')} title={t('pw.monthly')} price={t('pw.perMonth', { price: price('monthly') })} />
          </>
        )}
        <PlanOption selected={choice === 'coach'} onPress={() => setChoice('coach')} title={t('pw.coach')} price={t('pw.perMonth', { price: price('coach') })} sub={t('pw.coachSub')} />
      </View>

      <Gap h={space.xl} />
      {ageStatus === 'needsConsent' && !cloudOk ? (
        <Card accent>
          <Txt>{t('pw.needConsent')}</Txt>
          <Gap h={space.md} />
          <Button title={t('consent.open')} icon="shield" onPress={() => router.push('/consent')} />
        </Card>
      ) : storeReady ? (
        <Button
          title={hasTrial(pkg) ? t('pw.ctaTrial', { n: PRICING.trialDays }) : t('pw.cta')}
          onPress={buy}
          loading={busy === 'buy'}
          disabled={!pkg || busy !== null}
        />
      ) : (
        <Card>
          <Txt dim center>
            {Platform.OS === 'web' ? t('pw.webOnly') : offeringsLoaded ? t('pw.notConfigured') : t('common.loading')}
          </Txt>
        </Card>
      )}

      {/* Terms right next to the button (store requirements) */}
      <Txt v="caption" dim center style={{ marginTop: space.md }}>
        {choice === 'coach'
          ? t('pw.termsCoach', { price: price('coach') })
          : t(hasTrial(pkg) ? 'pw.terms' : 'pw.termsNoTrial', { n: PRICING.trialDays, price: choice === 'annual' ? t('pw.perYear', { price: price('annual') }) : t('pw.perMonth', { price: price('monthly') }) })}
      </Txt>
      <Txt v="caption" dim center style={{ marginTop: 6 }}>
        {Platform.OS === 'ios' ? t('pw.renewIos') : t('pw.renewAndroid')}
      </Txt>

      <Row style={{ justifyContent: 'center', marginTop: space.md, flexWrap: 'wrap' }} gap={0}>
        <Button title={t('pw.restore')} variant="ghost" size="md" onPress={doRestore} loading={busy === 'restore'} disabled={!storeReady || busy !== null} />
        <Button title={t('legal.terms')} variant="ghost" size="md" onPress={() => router.push('/legal/terms')} />
        <Button title={t('legal.privacy')} variant="ghost" size="md" onPress={() => router.push('/legal/privacy')} />
      </Row>
      <Button title={t('pw.notNow')} variant="ghost" onPress={close} />
    </Screen>
  );
}

function errorKey(e: unknown): TKey {
  const m = e instanceof Error ? e.message : '';
  if (m === 'consent_required') return 'pw.needConsent';
  if (m === 'not_configured') return 'pw.notConfigured';
  return 'pw.errorBody';
}

function Cell({ v, accent }: { v: string | boolean; accent?: boolean }) {
  const { colors } = useTheme();
  return (
    <View style={{ width: 72, alignItems: 'center' }}>
      {typeof v === 'boolean' ? (
        v ? <Icon name="check" size={20} color={accent ? colors.accent : colors.success} strokeWidth={2.5} /> : <Icon name="minus" size={18} color={colors.textDim} />
      ) : (
        <Txt v="caption" bold color={accent ? colors.accent : undefined} center>
          {t(v as TKey)}
        </Txt>
      )}
    </View>
  );
}

function PlanOption({
  selected,
  onPress,
  title,
  price,
  sub,
  badge,
  recommended,
}: {
  selected: boolean;
  onPress: () => void;
  title: string;
  price: string;
  sub?: string;
  badge?: string;
  recommended?: boolean;
}) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ checked: selected }}
      onPress={onPress}
      style={({ pressed }) => ({
        borderRadius: radius.lg,
        padding: space.lg,
        paddingTop: recommended ? space.lg + 4 : space.lg,
        borderWidth: 2,
        borderColor: selected ? colors.accent : colors.surface,
        backgroundColor: selected ? colors.accent + '12' : colors.surface,
        opacity: pressed ? 0.85 : 1,
      })}
    >
      {recommended && (
        <View style={{ position: 'absolute', top: -12, start: 14, paddingHorizontal: 10, paddingVertical: 3, borderRadius: radius.pill, backgroundColor: colors.accent }}>
          <Txt v="caption" bold color={colors.onAccent} style={{ fontSize: 12, lineHeight: 16 }}>
            {t('pw.recommended')}
          </Txt>
        </View>
      )}
      <Row>
        <View style={{ width: 24, height: 24, borderRadius: 12, borderWidth: 2, borderColor: selected ? colors.accent : colors.textFaint, backgroundColor: selected ? colors.accent : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
          {selected && <Icon name="check" size={14} color={colors.onAccent} strokeWidth={3.4} />}
        </View>
        <View style={{ flex: 1, gap: 2 }}>
          <Row gap={8}>
            <Txt bold v="bodyLg">
              {title}
            </Txt>
            {badge && <Pill label={badge} color={colors.success} />}
          </Row>
          {sub ? (
            <Txt v="caption" dim>
              {sub}
            </Txt>
          ) : null}
        </View>
        <Txt style={{ fontFamily: fonts.numHeavy, fontSize: 20, writingDirection: 'ltr' }}>{price}</Txt>
      </Row>
    </Pressable>
  );
}
