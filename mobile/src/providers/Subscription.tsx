import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { router } from 'expo-router';
import type { CustomerInfo, PurchasesOfferings, PurchasesPackage } from 'react-native-purchases';
import type { CategoryId, Drill, Entitlement, PremiumFeature } from '@/domain/types';
import { hasFeature } from '@/domain/entitlements';
import { buildCatalog, drillFromRow, type DrillTeaser } from '@/domain/drills/catalog';
import teaserRows from '@/domain/drills/teasers.json';
import {
  Purchases,
  configurePurchases,
  entitlementsFrom,
  plansFrom,
  purchasesReady,
  type Plans,
} from '@/lib/purchases';
import { callFunction, supabase } from '@/lib/supabase';
import { DEMO } from '@/lib/config';
import { FRIENDS, isFriendCode } from '@/lib/friendCodes';
import { KEYS, loadJSON, saveJSON } from '@/lib/storage';
import { useApp } from './AppState';
import { useAuth } from './Auth';


// Demo and friends builds only. The env checks are inlined at build time, so in store
// builds this require is removed before bundling and the premium catalog never ships.
const BUNDLED_DRILLS: Drill[] =
  process.env.EXPO_PUBLIC_DEMO === '1' || process.env.EXPO_PUBLIC_FRIENDS === '1'
    ? (require('../../supabase/seed/drills.premium.json') as Drill[])
    : [];
// Without a server, locked drills get their names (and the library its locked rows) from the
// bundled teasers: the public columns the drill_teasers view gives everyone (id, category,
// level, name), written by scripts/build-seed.mjs. No paid content is in that file.
const BUNDLED_TEASERS = teaserRows as DrillTeaser[];

/**
 * Subscription state (RevenueCat) + the drill catalog the user can access.
 *
 * Entitlements are the union of what RevenueCat reports on this device and what the
 * server mirrored in `entitlements` (covers web and other devices). After a purchase or
 * restore we ask the server to re-sync immediately so premium content unlocks at once.
 */

interface SubscriptionContextValue {
  entitlements: Entitlement[];
  isPremium: boolean;
  isCoach: boolean;
  has: (f: PremiumFeature) => boolean;
  /** Navigate to the paywall when a feature is locked; returns whether it is available. */
  requireFeature: (f: PremiumFeature) => boolean;
  plans: Plans;
  offeringsLoaded: boolean;
  purchase: (pkg: PurchasesPackage) => Promise<boolean>;
  restore: () => Promise<boolean>;
  managementURL: string | null;
  // Catalog
  catalog: Map<string, Drill>;
  teasers: DrillTeaser[];
  getDrill: (id: string) => Drill | undefined;
  nameOf: (id: string) => Drill['name'];
  categoryOf: (id: string) => CategoryId;
  refreshCatalog: () => Promise<void>;
}

const Ctx = createContext<SubscriptionContextValue | null>(null);

export function SubscriptionProvider({ children }: { children: ReactNode }) {
  const { settings } = useApp();
  const { user, ensureUser, cloudOk } = useAuth();
  const [info, setInfo] = useState<CustomerInfo | null>(null);
  const [serverEnts, setServerEnts] = useState<Entitlement[]>([]);
  const [offerings, setOfferings] = useState<PurchasesOfferings | null>(null);
  const [offeringsLoaded, setOfferingsLoaded] = useState(false);
  const [teasers, setTeasers] = useState<DrillTeaser[]>([]);
  const [premiumDrills, setPremiumDrills] = useState<Drill[]>([]);

  // --- RevenueCat -----------------------------------------------------------
  useEffect(() => {
    if (!configurePurchases(user?.id)) {
      setOfferingsLoaded(true);
      return;
    }
    const listener = (ci: CustomerInfo) => setInfo(ci);
    Purchases.addCustomerInfoUpdateListener(listener);
    Purchases.getCustomerInfo().then(setInfo).catch(() => {});
    Purchases.getOfferings()
      .then(setOfferings)
      .catch(() => {})
      .finally(() => setOfferingsLoaded(true));
    return () => {
      Purchases.removeCustomerInfoUpdateListener(listener);
    };
    // configure once; identity changes are handled below
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Keep the RevenueCat identity equal to the Supabase user id.
  useEffect(() => {
    if (!purchasesReady()) return;
    (async () => {
      try {
        if (user) setInfo((await Purchases.logIn(user.id)).customerInfo);
        else if (!(await Purchases.isAnonymous())) setInfo(await Purchases.logOut());
      } catch {
        /* offline: keep the cached info */
      }
    })();
  }, [user]);

  // --- Server mirror of entitlements ----------------------------------------
  const loadServerEntitlements = useCallback(async () => {
    if (!supabase || !user) {
      setServerEnts([]);
      return;
    }
    const { data } = await supabase.from('entitlements').select('entitlement, expires_at');
    const now = Date.now();
    setServerEnts(
      (data ?? [])
        .filter((r) => !r.expires_at || Date.parse(r.expires_at) > now)
        .map((r) => r.entitlement as Entitlement),
    );
  }, [user]);
  useEffect(() => {
    loadServerEntitlements();
  }, [loadServerEntitlements]);

  const entitlements = useMemo<Entitlement[]>(() => {
    if (DEMO || (__DEV__ && settings.devPremium)) return ['premium', 'coach'];
    const friend: Entitlement[] = FRIENDS && settings.friendCode && isFriendCode(settings.friendCode) ? ['premium'] : [];
    return [...new Set([...entitlementsFrom(info), ...serverEnts, ...friend])];
  }, [info, serverEnts, settings.devPremium, settings.friendCode]);

  const has = useCallback((f: PremiumFeature) => hasFeature(entitlements, f), [entitlements]);
  const requireFeature = useCallback(
    (f: PremiumFeature) => {
      if (has(f)) return true;
      router.push({ pathname: '/paywall', params: { feature: f } });
      return false;
    },
    [has],
  );

  // --- Catalog --------------------------------------------------------------
  const isPremium = hasFeature(entitlements, 'fullLibrary');

  /**
   * Full premium drill rows. The database returns them only with an active entitlement, so
   * an empty answer means "not yet" (for example right after a purchase, before the server
   * has the entitlement) and never replaces drills already on the device.
   */
  const fetchPremiumDrills = useCallback(async () => {
    if (!supabase) return false;
    const { data: d, error } = await supabase.from('drills').select('*').eq('premium', true).order('sort');
    if (error || !d?.length) return false;
    const list = d.map(drillFromRow);
    setPremiumDrills(list);
    saveJSON(KEYS.premiumDrills, list);
    return true;
  }, []);

  const refreshCatalog = useCallback(async () => {
    if (!supabase) return;
    const { data: t } = await supabase.from('drill_teasers').select('id, category, level, name, premium').order('sort');
    if (t?.length) {
      const list = t.filter((r) => r.premium) as DrillTeaser[];
      setTeasers(list);
      saveJSON(KEYS.teasers, list);
    }
    if (isPremium) await fetchPremiumDrills();
  }, [isPremium, fetchPremiumDrills]);

  useEffect(() => {
    (async () => {
      const stored = await loadJSON<DrillTeaser[]>(KEYS.teasers);
      setTeasers(stored?.length ? stored : BUNDLED_TEASERS);
      if (isPremium) setPremiumDrills((await loadJSON<Drill[]>(KEYS.premiumDrills)) ?? []);
      refreshCatalog().catch(() => {});
    })();
  }, [isPremium, refreshCatalog]);

  const catalog = useMemo(
    () => buildCatalog(!isPremium ? [] : BUNDLED_DRILLS.length ? BUNDLED_DRILLS : premiumDrills),
    [isPremium, premiumDrills],
  );
  const teaserMap = useMemo(() => new Map(teasers.map((t) => [t.id, t])), [teasers]);
  const getDrill = useCallback((id: string) => catalog.get(id), [catalog]);
  const nameOf = useCallback(
    (id: string) => catalog.get(id)?.name ?? teaserMap.get(id)?.name ?? { he: id, en: id },
    [catalog, teaserMap],
  );
  const categoryOf = useCallback(
    (id: string): CategoryId =>
      catalog.get(id)?.category ?? teaserMap.get(id)?.category ?? (id.split('_')[0] as CategoryId) ?? 'fh',
    [catalog, teaserMap],
  );

  // --- Purchases ------------------------------------------------------------
  const syncServer = useCallback(async () => {
    try {
      await callFunction('revenuecat-webhook', {});
    } catch {
      /* the webhook will catch up */
    }
    await loadServerEntitlements();
  }, [loadServerEntitlements]);

  const purchase = useCallback(
    async (pkg: PurchasesPackage) => {
      if (!cloudOk) throw new Error('consent_required');
      const u = await ensureUser();
      if (purchasesReady()) await Purchases.logIn(u.id);
      const { customerInfo } = await Purchases.purchasePackage(pkg);
      setInfo(customerInfo);
      await syncServer();
      // Now the server knows: load the drills (the catalog effect may have run too early).
      await fetchPremiumDrills().catch(() => false);
      return entitlementsFrom(customerInfo).length > 0;
    },
    [cloudOk, ensureUser, syncServer, fetchPremiumDrills],
  );

  const restore = useCallback(async () => {
    if (!purchasesReady()) return false;
    if (cloudOk && supabase) {
      const u = await ensureUser();
      await Purchases.logIn(u.id);
    }
    const ci = await Purchases.restorePurchases();
    setInfo(ci);
    await syncServer();
    await fetchPremiumDrills().catch(() => false);
    return entitlementsFrom(ci).length > 0;
  }, [cloudOk, ensureUser, syncServer, fetchPremiumDrills]);

  const value: SubscriptionContextValue = {
    entitlements,
    isPremium,
    isCoach: hasFeature(entitlements, 'coachMode'),
    has,
    requireFeature,
    plans: plansFrom(offerings),
    offeringsLoaded,
    purchase,
    restore,
    managementURL: info?.managementURL ?? null,
    catalog,
    teasers,
    getDrill,
    nameOf,
    categoryOf,
    refreshCatalog,
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useSubscription() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useSubscription must be used inside SubscriptionProvider');
  return ctx;
}

