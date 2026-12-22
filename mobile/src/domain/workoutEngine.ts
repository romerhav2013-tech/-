import type { CategoryId, DrillResult, Plan, PlanItem, Session } from './types';

/**
 * Pure workout state machine: prep → work → rest → work → … → done.
 *
 * Time is never counted with intervals: each phase stores its start timestamp, and
 * remaining time is computed from `now`. This survives the app going to the
 * background, timer drift and re-renders. The UI calls `tick(state, Date.now())`
 * a few times per second and reacts to the returned events (voice, beeps, haptics).
 */

export type Phase = 'prep' | 'work' | 'rest' | 'done';

export const PREP_SEC = 5;
/** Seconds announced at the end of a timed phase ("3, 2, 1"). */
export const COUNTDOWN_FROM = 3;

export interface EngineState {
  plan: Plan;
  index: number;
  phase: Phase;
  /** Start of the current phase in ms, shifted forward by time spent paused. */
  phaseStart: number;
  pausedAt: number | null;
  startedAt: number;
  /** Counters for the current item. */
  success: number;
  miss: number;
  results: DrillResult[];
  /** Countdown numbers already announced in the current phase. */
  announced: number[];
  halfwayAnnounced: boolean;
}

export type EngineEvent =
  | { type: 'phase'; phase: Phase; index: number }
  | { type: 'countdown'; n: number }
  | { type: 'halfway' }
  | { type: 'repsReached' }
  | { type: 'done' };

export interface StepResult {
  state: EngineState;
  events: EngineEvent[];
}

export type CategoryOf = (drillId: string) => CategoryId;

export function currentItem(s: EngineState): PlanItem | undefined {
  return s.plan.items[s.index];
}

/** Length of the current phase in seconds, or null when untimed (work with sec = 0). */
export function phaseDuration(s: EngineState): number | null {
  const it = currentItem(s);
  switch (s.phase) {
    case 'prep':
      return PREP_SEC;
    case 'work':
      return it && it.sec > 0 ? it.sec : null;
    case 'rest':
      return it ? it.restSec : 0;
    default:
      return 0;
  }
}

export function elapsedMs(s: EngineState, now: number): number {
  const end = s.pausedAt ?? now;
  return Math.max(0, end - s.phaseStart);
}

/** Whole seconds left in the phase (rounded up so the display shows 1 until it ends). */
export function remainingSec(s: EngineState, now: number): number | null {
  const dur = phaseDuration(s);
  if (dur === null) return null;
  return Math.max(0, Math.ceil(dur - elapsedMs(s, now) / 1000));
}

export function createEngine(plan: Plan, now: number): StepResult {
  if (!plan.items.length) throw new Error('Plan has no items');
  const state: EngineState = {
    plan,
    index: 0,
    phase: 'prep',
    phaseStart: now,
    pausedAt: null,
    startedAt: now,
    success: 0,
    miss: 0,
    results: [],
    announced: [],
    halfwayAnnounced: false,
  };
  return { state, events: [{ type: 'phase', phase: 'prep', index: 0 }] };
}

function enter(s: EngineState, phase: Phase, index: number, now: number): EngineState {
  return { ...s, phase, index, phaseStart: now, pausedAt: null, announced: [], halfwayAnnounced: false };
}

export type FinishReason = 'time' | 'reps' | 'manual' | 'skip';

/** Close the current work item, store its result and move to rest / next item / done. */
function finishWork(s: EngineState, now: number, reason: FinishReason, categoryOf: CategoryOf): StepResult {
  const it = currentItem(s)!;
  const actualSec = Math.round(elapsedMs(s, now) / 1000);
  const attempts = s.success + s.miss;
  const result: DrillResult = {
    drillId: it.drillId,
    category: categoryOf(it.drillId),
    plannedSec: it.sec,
    actualSec: it.sec > 0 ? Math.min(it.sec, actualSec) : actualSec,
    success: s.success,
    miss: s.miss,
    // A skipped item still counts if the athlete actually worked on it.
    completed: reason !== 'skip' || actualSec >= 5 || attempts > 0,
  };
  const base: EngineState = { ...s, results: [...s.results, result], success: 0, miss: 0 };
  const isLast = s.index >= s.plan.items.length - 1;
  if (isLast) {
    return { state: enter(base, 'done', s.index, now), events: [{ type: 'phase', phase: 'done', index: s.index }, { type: 'done' }] };
  }
  if (it.restSec > 0) {
    return { state: enter(base, 'rest', s.index, now), events: [{ type: 'phase', phase: 'rest', index: s.index }] };
  }
  return { state: enter(base, 'work', s.index + 1, now), events: [{ type: 'phase', phase: 'work', index: s.index + 1 }] };
}

/** Advance time. Emits countdown / halfway / phase events as boundaries are crossed. */
export function tick(s: EngineState, now: number, categoryOf: CategoryOf): StepResult {
  if (s.phase === 'done' || s.pausedAt !== null) return { state: s, events: [] };
  const dur = phaseDuration(s);
  if (dur === null) return { state: s, events: [] }; // untimed work: waits for reps or manual finish
  const events: EngineEvent[] = [];
  let state = s;
  const left = remainingSec(s, now)!;

  if (left <= 0) {
    if (s.phase === 'prep') return { state: enter(s, 'work', s.index, now), events: [{ type: 'phase', phase: 'work', index: s.index }] };
    if (s.phase === 'rest') return { state: enter(s, 'work', s.index + 1, now), events: [{ type: 'phase', phase: 'work', index: s.index + 1 }] };
    return finishWork(s, now, 'time', categoryOf);
  }

  if (s.phase === 'work' && !s.halfwayAnnounced && dur >= 60 && elapsedMs(s, now) >= (dur * 1000) / 2) {
    state = { ...state, halfwayAnnounced: true };
    events.push({ type: 'halfway' });
  }
  if (left <= COUNTDOWN_FROM && dur > COUNTDOWN_FROM && !state.announced.includes(left)) {
    state = { ...state, announced: [...state.announced, left] };
    events.push({ type: 'countdown', n: left });
  }
  return { state, events };
}

export function pause(s: EngineState, now: number): EngineState {
  if (s.pausedAt !== null || s.phase === 'done') return s;
  return { ...s, pausedAt: now };
}

export function resume(s: EngineState, now: number): EngineState {
  if (s.pausedAt === null) return s;
  return { ...s, phaseStart: s.phaseStart + (now - s.pausedAt), pausedAt: null };
}

/** Count a success or a miss. Untimed items finish automatically when the reps target is hit. */
export function record(s: EngineState, kind: 'success' | 'miss', now: number, categoryOf: CategoryOf): StepResult {
  if (s.phase !== 'work') return { state: s, events: [] };
  const state = kind === 'success' ? { ...s, success: s.success + 1 } : { ...s, miss: s.miss + 1 };
  const it = currentItem(state)!;
  if (it.reps > 0 && state.success + state.miss >= it.reps) {
    if (it.sec === 0) {
      const r = finishWork(state, now, 'reps', categoryOf);
      return { state: r.state, events: [{ type: 'repsReached' }, ...r.events] };
    }
    // Timed item: just let the athlete know the target was hit (once).
    if (state.success + state.miss === it.reps) return { state, events: [{ type: 'repsReached' }] };
  }
  return { state, events: [] };
}

/** Undo the last tap (fat-finger protection). */
export function undo(s: EngineState, kind: 'success' | 'miss'): EngineState {
  if (kind === 'success') return { ...s, success: Math.max(0, s.success - 1) };
  return { ...s, miss: Math.max(0, s.miss - 1) };
}

/** "Next" button: skip prep/rest, or finish/skip the current work item. */
export function skip(s: EngineState, now: number, categoryOf: CategoryOf): StepResult {
  const unpaused = resume(s, now);
  switch (unpaused.phase) {
    case 'prep':
      return { state: enter(unpaused, 'work', unpaused.index, now), events: [{ type: 'phase', phase: 'work', index: unpaused.index }] };
    case 'rest':
      return { state: enter(unpaused, 'work', unpaused.index + 1, now), events: [{ type: 'phase', phase: 'work', index: unpaused.index + 1 }] };
    case 'work': {
      const it = currentItem(unpaused)!;
      const reason: FinishReason = it.sec === 0 ? 'manual' : 'skip';
      return finishWork(unpaused, now, reason, categoryOf);
    }
    default:
      return { state: s, events: [] };
  }
}

/** End the workout early, keeping finished items and the current one if it was worked on. */
export function finishEarly(s: EngineState, now: number, categoryOf: CategoryOf): EngineState {
  const unpaused = resume(s, now);
  let results = unpaused.results;
  if (unpaused.phase === 'work') {
    const it = currentItem(unpaused)!;
    const actualSec = Math.round(elapsedMs(unpaused, now) / 1000);
    if (actualSec >= 5 || unpaused.success + unpaused.miss > 0) {
      results = [
        ...results,
        {
          drillId: it.drillId,
          category: categoryOf(it.drillId),
          plannedSec: it.sec,
          actualSec: it.sec > 0 ? Math.min(it.sec, actualSec) : actualSec,
          success: unpaused.success,
          miss: unpaused.miss,
          completed: false,
        },
      ];
    }
  }
  return { ...enter(unpaused, 'done', unpaused.index, now), results, success: 0, miss: 0 };
}

/** Overall progress 0..1 for the progress bar (by item count). */
export function progress(s: EngineState): number {
  if (s.phase === 'done') return 1;
  return s.index / s.plan.items.length;
}

/** Build the session record saved at the end of the workout. */
export function toSession(s: EngineState, now: number, id: string): Session {
  return {
    id,
    startedAt: new Date(s.startedAt).toISOString(),
    durationSec: Math.round((now - s.startedAt) / 1000),
    planId: s.plan.id,
    planName: s.plan.name,
    source: s.plan.source,
    programId: s.plan.programId,
    week: s.plan.week,
    day: s.plan.day,
    results: s.results.filter((r) => r.completed || r.success + r.miss > 0),
    plannedItems: s.plan.items.length,
    feeling: 0,
  };
}

/** Share of a plan's items that must be finished before a program day or a coach plan counts as done. */
export const PLAN_DONE_SHARE = 0.6;

/**
 * Did the athlete do enough of the plan to mark it done (program day, coach plan)?
 * "Save and exit" after the warm-up keeps the session but does not tick the day.
 */
export function planDone(s: Session): boolean {
  const done = s.results.filter((r) => r.completed).length;
  if (!s.plannedItems) return done > 0;
  return done >= Math.ceil(s.plannedItems * PLAN_DONE_SHARE);
}

/** A session counts towards streaks and the paywall counter only if something was done. */
export const sessionCounts = (s: Session) => s.results.some((r) => r.completed) && s.durationSec >= 60;
