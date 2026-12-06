import type { CategoryId, Drill, DrillResult, Session } from '../types';
import premiumJson from '../../../supabase/seed/drills.premium.json';
import { buildCatalog } from '../drills/catalog';

export const PREMIUM = premiumJson as unknown as Drill[];
export const CATALOG = buildCatalog(PREMIUM);
export const categoryOf = (id: string): CategoryId => CATALOG.get(id)!.category;

let n = 0;
export function result(drillId: string, success: number, miss: number, extra: Partial<DrillResult> = {}): DrillResult {
  return { drillId, category: categoryOf(drillId), plannedSec: 300, actualSec: 300, success, miss, completed: true, ...extra };
}
export function session(startedAt: string | Date, results: DrillResult[], durationSec = 1200): Session {
  return {
    id: `s${++n}`,
    startedAt: new Date(startedAt).toISOString(),
    durationSec,
    planId: 'p',
    planName: { he: 'p', en: 'p' },
    source: 'free',
    results,
    feeling: 0,
  };
}
