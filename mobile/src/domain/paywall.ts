import type { PremiumFeature } from './types';

/**
 * Paywall rules. Prices shown in the app always come from the store via RevenueCat
 * (localised, with tax). The constants below are only fallbacks for display when the
 * store cannot be reached, and the source of truth for the README/store setup.
 */
export const PRICING = {
  currency: 'ILS',
  monthly: 29.9,
  annual: 199,
  coachMonthly: 79.9,
  trialDays: 7,
} as const;

/** Saving of the annual plan vs paying monthly for 12 months, in whole percent. */
export function annualSavingsPct(monthly: number = PRICING.monthly, annual: number = PRICING.annual): number {
  if (monthly <= 0) return 0;
  return Math.max(0, Math.round((1 - annual / (monthly * 12)) * 100));
}

/** The post-workout paywall appears once, right after the 3rd completed workout. */
export const POST_WORKOUT_PAYWALL_AFTER = 3;

export function shouldShowPostWorkoutPaywall(args: {
  completedWorkouts: number;
  alreadyShown: boolean;
  isPremium: boolean;
}): boolean {
  return !args.isPremium && !args.alreadyShown && args.completedWorkouts >= POST_WORKOUT_PAYWALL_AFTER;
}

/**
 * Rows of the free-vs-premium comparison table. `free` / `premium` are i18n keys
 * (or true/false for a check / dash). Keep this honest: it is what users see before paying.
 */
export interface ComparisonRow {
  key: string;
  free: string | boolean;
  premium: string | boolean;
  feature?: PremiumFeature;
}

export const COMPARISON: ComparisonRow[] = [
  { key: 'drills', free: 'cmp.drillsFree', premium: 'cmp.drillsPremium', feature: 'fullLibrary' },
  // Every drill the user can open has an animated demo, free or premium.
  { key: 'videos', free: true, premium: true },
  { key: 'timer', free: true, premium: true },
  { key: 'programs', free: false, premium: true, feature: 'programs' },
  { key: 'aiCoach', free: false, premium: true, feature: 'aiCoach' },
  { key: 'adaptive', free: false, premium: true, feature: 'adaptive' },
  { key: 'history', free: 'cmp.history7', premium: 'cmp.historyAll', feature: 'fullHistory' },
  { key: 'advancedStats', free: false, premium: true, feature: 'advancedStats' },
  { key: 'solo', free: 'cmp.soloFree', premium: 'cmp.soloPremium', feature: 'soloPlans' },
  { key: 'cloudSync', free: false, premium: true, feature: 'cloudSync' },
];
