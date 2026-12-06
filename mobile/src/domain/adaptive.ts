import type { CategoryId, Drill, Plan, PlanItem, Session } from './types';

/**
 * Adaptive training engine (premium).
 *
 * After every workout we look at the success rate of each drill over the last few
 * sessions and rewrite the *next* plan:
 *   ≥ 85%  → progress: swap to the harder drill of the chain, or add volume
 *   70–85% → small volume increase
 *   50–70% → keep as is (the sweet spot for learning)
 *   < 50%  → regress: swap to the easier drill, or cut volume and add rest
 * The weakest category also gets an extra block at the end of the session.
 *
 * Everything is deterministic and pure so it can be unit-tested.
 */

export const ADAPTIVE = {
  /** Fewer attempts than this = not enough data to judge a drill. */
  minAttempts: 10,
  progressAt: 0.85,
  volumeUpAt: 0.7,
  keepAt: 0.5,
  /** How many recent sessions feed the performance estimate. */
  lookbackSessions: 3,
  maxItems: 8,
  maxSec: 600,
  minRestSec: 15,
} as const;

export interface DrillPerformance {
  success: number;
  miss: number;
  attempts: number;
  pct: number; // 0..1
}

export type AdjustmentKind = 'progress' | 'volumeUp' | 'keep' | 'regress' | 'volumeDown' | 'addWeakness';

export interface Adjustment {
  kind: AdjustmentKind;
  drillId: string;
  /** Set when the drill was swapped (progress / regress) or added. */
  newDrillId?: string;
  /** Success rate that triggered the change, 0..1. */
  pct?: number;
  category?: CategoryId;
}

export interface AdaptedPlan {
  plan: Plan;
  adjustments: Adjustment[];
}

/** Aggregate success/miss per drill across the most recent sessions. */
export function drillPerformance(sessions: Session[], lookback: number = ADAPTIVE.lookbackSessions): Map<string, DrillPerformance> {
  const recent = [...sessions]
    .sort((a, b) => Date.parse(b.startedAt) - Date.parse(a.startedAt))
    .slice(0, lookback);
  const map = new Map<string, DrillPerformance>();
  for (const s of recent) {
    for (const r of s.results) {
      const p = map.get(r.drillId) ?? { success: 0, miss: 0, attempts: 0, pct: 0 };
      p.success += r.success;
      p.miss += r.miss;
      p.attempts = p.success + p.miss;
      p.pct = p.attempts ? p.success / p.attempts : 0;
      map.set(r.drillId, p);
    }
  }
  return map;
}

/** Same aggregation by category. */
export function categoryPerformance(
  sessions: Session[],
  lookback: number = ADAPTIVE.lookbackSessions,
): Map<CategoryId, DrillPerformance> {
  const recent = [...sessions]
    .sort((a, b) => Date.parse(b.startedAt) - Date.parse(a.startedAt))
    .slice(0, lookback);
  const map = new Map<CategoryId, DrillPerformance>();
  for (const s of recent) {
    for (const r of s.results) {
      const p = map.get(r.category) ?? { success: 0, miss: 0, attempts: 0, pct: 0 };
      p.success += r.success;
      p.miss += r.miss;
      p.attempts = p.success + p.miss;
      p.pct = p.attempts ? p.success / p.attempts : 0;
      map.set(r.category, p);
    }
  }
  return map;
}

const round15 = (sec: number) => Math.round(sec / 15) * 15;

function scaleVolume(item: PlanItem, factor: number, restDelta: number): PlanItem {
  return {
    ...item,
    sec: item.sec ? Math.min(ADAPTIVE.maxSec, Math.max(60, round15(item.sec * factor))) : 0,
    reps: item.reps ? Math.max(5, Math.round(item.reps * factor)) : 0,
    restSec: item.restSec ? Math.max(ADAPTIVE.minRestSec, item.restSec + restDelta) : item.restSec,
  };
}

/** Swap an item to another drill, keeping rest and using the new drill's suggested volume. */
function swapTo(item: PlanItem, drill: Drill): PlanItem {
  return {
    drillId: drill.id,
    sec: item.sec ? Math.min(ADAPTIVE.maxSec, drill.durationSec) : 0,
    reps: drill.reps ?? item.reps,
    restSec: item.restSec,
  };
}

/**
 * Rewrite `base` (the plan the athlete would do next) using recent performance.
 * `catalog` must contain every drill the athlete can access; swaps to drills that
 * are not in the catalog (e.g. premium drills for a free user) are skipped.
 */
export function adaptPlan(base: Plan, sessions: Session[], catalog: Map<string, Drill>): AdaptedPlan {
  const perf = drillPerformance(sessions);
  const adjustments: Adjustment[] = [];
  const usedIds = new Set<string>();

  const items = base.items.map((item) => {
    const p = perf.get(item.drillId);
    const drill = catalog.get(item.drillId);
    if (!p || p.attempts < ADAPTIVE.minAttempts || !drill) {
      usedIds.add(item.drillId);
      return item;
    }
    let next = item;
    if (p.pct >= ADAPTIVE.progressAt) {
      const harder = drill.harderId ? catalog.get(drill.harderId) : undefined;
      if (harder && !usedIds.has(harder.id)) {
        next = swapTo(item, harder);
        adjustments.push({ kind: 'progress', drillId: item.drillId, newDrillId: harder.id, pct: p.pct });
      } else {
        next = scaleVolume(item, 1.2, -5);
        adjustments.push({ kind: 'volumeUp', drillId: item.drillId, pct: p.pct });
      }
    } else if (p.pct >= ADAPTIVE.volumeUpAt) {
      next = scaleVolume(item, 1.1, 0);
      adjustments.push({ kind: 'volumeUp', drillId: item.drillId, pct: p.pct });
    } else if (p.pct >= ADAPTIVE.keepAt) {
      adjustments.push({ kind: 'keep', drillId: item.drillId, pct: p.pct });
    } else {
      const easier = drill.easierId ? catalog.get(drill.easierId) : undefined;
      if (easier && !usedIds.has(easier.id)) {
        next = swapTo(item, easier);
        adjustments.push({ kind: 'regress', drillId: item.drillId, newDrillId: easier.id, pct: p.pct });
      } else {
        next = scaleVolume(item, 0.8, 10);
        adjustments.push({ kind: 'volumeDown', drillId: item.drillId, pct: p.pct });
      }
    }
    usedIds.add(next.drillId);
    return next;
  });

  // Extra block for the weakest category (below the "volume up" bar), if there is room.
  const catPerf = categoryPerformance(sessions);
  let weakest: { cat: CategoryId; pct: number } | null = null;
  for (const [cat, p] of catPerf) {
    if (p.attempts < ADAPTIVE.minAttempts || p.pct >= ADAPTIVE.volumeUpAt) continue;
    if (!weakest || p.pct < weakest.pct) weakest = { cat, pct: p.pct };
  }
  if (weakest && items.length < ADAPTIVE.maxItems) {
    const candidates = [...catalog.values()]
      .filter((d) => d.category === weakest!.cat && !usedIds.has(d.id))
      .sort((a, b) => a.level - b.level || a.id.localeCompare(b.id));
    const pick = candidates[0];
    if (pick) {
      // Give the previous last item a rest so the extra block is not back-to-back.
      const last = items[items.length - 1];
      if (last && !last.restSec) items[items.length - 1] = { ...last, restSec: 30 };
      items.push({ drillId: pick.id, sec: Math.min(240, pick.durationSec), reps: pick.reps ?? 0, restSec: 0 });
      adjustments.push({ kind: 'addWeakness', drillId: pick.id, newDrillId: pick.id, pct: weakest.pct, category: weakest.cat });
    }
  }

  return {
    plan: { ...base, id: `${base.id}:adaptive`, source: base.source === 'program' ? 'program' : 'adaptive', items },
    adjustments,
  };
}
