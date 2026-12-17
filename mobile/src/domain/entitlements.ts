import type { Entitlement, PremiumFeature } from './types';

/**
 * Which entitlement unlocks which feature. The coach plan includes everything in premium.
 * Entitlements come from RevenueCat (client) and are mirrored to Supabase by the
 * revenuecat-webhook function, where RLS enforces the same rules server-side.
 */
export const FEATURE_REQUIREMENT: Record<PremiumFeature, Entitlement> = {
  fullLibrary: 'premium',
  videos: 'premium',
  programs: 'premium',
  aiCoach: 'premium',
  adaptive: 'premium',
  advancedStats: 'premium',
  fullHistory: 'premium',
  cloudSync: 'premium',
  soloPlans: 'premium',
  coachMode: 'coach',
};

export function hasEntitlement(active: Entitlement[], needed: Entitlement): boolean {
  if (needed === 'premium') return active.includes('premium') || active.includes('coach');
  return active.includes(needed);
}

export function hasFeature(active: Entitlement[], feature: PremiumFeature): boolean {
  return hasEntitlement(active, FEATURE_REQUIREMENT[feature]);
}

/** Max athletes a coach can manage (also enforced in the join_coach SQL function). */
export const COACH_MAX_ATHLETES = 30;
