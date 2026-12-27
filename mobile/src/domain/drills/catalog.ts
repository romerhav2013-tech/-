import type { CategoryId, Drill, Level } from '../types';
import { matchesByTerm } from '../terms';
import { FREE_DRILLS } from './free';

/**
 * The drill catalog the app works with at runtime.
 *
 * - Free drills are bundled with the app (src/domain/drills/free.ts).
 * - Premium drills live in the Supabase `drills` table. Row Level Security only returns
 *   the full rows (description, tips, video path) to users with an active entitlement.
 * - Everyone can read the `drill_teasers` view (id, category, level, name) so the
 *   library can show locked premium drills with a lock icon.
 *
 * The premium JSON in supabase/seed is the source for the seed script and for tests;
 * it is deliberately NOT imported by app code so paid content is not shipped in the bundle.
 */

export interface DrillTeaser {
  id: string;
  category: CategoryId;
  level: Level;
  name: Drill['name'];
}

export function buildCatalog(premium: Drill[] = []): Map<string, Drill> {
  const map = new Map<string, Drill>();
  for (const d of FREE_DRILLS) map.set(d.id, d);
  for (const d of premium) map.set(d.id, { ...d, premium: true });
  return map;
}

/** Normalise a row as it comes from Supabase (snake_case) into a Drill. */
export function drillFromRow(row: Record<string, any>): Drill {
  return {
    id: row.id,
    category: row.category,
    level: row.level,
    durationSec: row.duration_sec,
    reps: row.reps ?? undefined,
    modes: row.modes ?? [],
    rhythm: row.rhythm ?? false,
    premium: row.premium ?? true,
    name: row.name,
    description: row.description,
    steps: row.steps ?? undefined,
    success: row.success ?? undefined,
    tips: row.tips,
    mistakes: row.mistakes,
    videoPath: row.video_path ?? null,
    easierId: row.easier_id ?? null,
    harderId: row.harder_id ?? null,
  };
}

/** Library filter shared by the library screen and tests. */
export function filterDrills<T extends { id: string; category: CategoryId; level: Level; name: Drill['name'] }>(
  drills: T[],
  opts: { category?: CategoryId | 'all'; level?: Level | 0; query?: string },
): T[] {
  const q = opts.query?.trim().toLowerCase() ?? '';
  return drills.filter(
    (d) =>
      (!opts.category || opts.category === 'all' || d.category === opts.category) &&
      (!opts.level || d.level === opts.level) &&
      (!q || d.name.he.toLowerCase().includes(q) || d.name.en.toLowerCase().includes(q) || matchesByTerm(d.name, q)),
  );
}
