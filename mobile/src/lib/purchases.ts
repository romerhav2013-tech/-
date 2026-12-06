import Purchases, {
  LOG_LEVEL,
  PURCHASES_ERROR_CODE,
  type CustomerInfo,
  type PurchasesOfferings,
  type PurchasesPackage,
} from 'react-native-purchases';
import { Linking, Platform } from 'react-native';
import type { Entitlement } from '@/domain/types';
import { config, hasPurchases } from './config';

/**
 * Thin wrapper around RevenueCat.
 *
 * RevenueCat setup (see README):
 *   Entitlements:  "premium", "coach"   (coach products also grant premium)
 *   Offering "default": packages $rc_monthly (29.90 ₪) and $rc_annual (199 ₪, recommended),
 *                       both with a 7-day free trial configured in the stores.
 *   Offering "coach":   package $rc_monthly (79.90 ₪).
 * The app user id is the Supabase user id, so the webhook can mirror entitlements.
 */
let configured = false;

export function configurePurchases(appUserID?: string) {
  if (configured || !hasPurchases()) return false;
  if (__DEV__) Purchases.setLogLevel(LOG_LEVEL.WARN);
  Purchases.configure({ apiKey: config.revenueCatKey, appUserID: appUserID ?? null });
  configured = true;
  return true;
}

export const purchasesReady = () => configured;

export function entitlementsFrom(info: CustomerInfo | null): Entitlement[] {
  if (!info) return [];
  const active = info.entitlements.active;
  const out: Entitlement[] = [];
  if (active.premium) out.push('premium');
  if (active.coach) out.push('coach');
  return out;
}

export interface Plans {
  monthly: PurchasesPackage | null;
  annual: PurchasesPackage | null;
  coach: PurchasesPackage | null;
}

export function plansFrom(offerings: PurchasesOfferings | null): Plans {
  const main = offerings?.current ?? offerings?.all.default ?? null;
  const coach = offerings?.all.coach ?? null;
  return {
    monthly: main?.monthly ?? null,
    annual: main?.annual ?? null,
    coach: coach?.monthly ?? coach?.availablePackages[0] ?? null,
  };
}

export const isCancelled = (e: unknown) => {
  const err = e as { userCancelled?: boolean; code?: string };
  return Boolean(err?.userCancelled) || err?.code === PURCHASES_ERROR_CODE.PURCHASE_CANCELLED_ERROR;
};

export { Purchases };

/** Store subscription management page (cancelling can only be done there). */
export const openManageSubscriptions = (url?: string | null) =>
  Linking.openURL(
    url ||
      (Platform.OS === 'ios' ? 'https://apps.apple.com/account/subscriptions' : 'https://play.google.com/store/account/subscriptions'),
  );
