import { createEngine, finishEarly, planDone, skip, tick, toSession, PREP_SEC } from '../workoutEngine';
import type { Plan, PlanItem } from '../types';
import { categoryOf, result, session } from './helpers';

// A five-item plan, like a program day: warm-up, three drills, cool-down.
const items: PlanItem[] = ['fw_shadow', 'fh_cross', 'bh_cross', 'sv_short', 'fw_shadow'].map((drillId) => ({ drillId, sec: 60, reps: 0, restSec: 0 }));
const plan: Plan = { id: 'p', name: { he: 'p', en: 'p' }, source: 'program', programId: 'start', week: 1, day: 1, items };
const T0 = 1_000_000;
const at = (sec: number) => T0 + sec * 1000;

/** Run the plan, letting each item's time run out, for `n` items. */
function runItems(n: number) {
  let state = createEngine(plan, T0).state;
  let t = PREP_SEC;
  state = tick(state, at(t), categoryOf).state;
  for (let i = 0; i < n; i++) {
    t += 61;
    state = tick(state, at(t), categoryOf).state;
  }
  return { state, t };
}

describe('planDone: when a program day or a coach plan counts as done', () => {
  it('records how many items the plan had', () => {
    const { state, t } = runItems(5);
    expect(state.phase).toBe('done');
    expect(toSession(state, at(t), 'id').plannedItems).toBe(5);
  });

  it('a finished plan counts', () => {
    const { state, t } = runItems(5);
    expect(planDone(toSession(state, at(t), 'id'))).toBe(true);
  });

  it('"save and exit" after the warm-up keeps the session but does not count', () => {
    const { state, t } = runItems(1);
    const early = finishEarly(state, at(t + 10), categoryOf);
    const s = toSession(early, at(t + 10), 'id');
    expect(s.results.length).toBeGreaterThan(0); // the work is saved
    expect(planDone(s)).toBe(false);
  });

  it('most of the plan (3 of 5) counts', () => {
    const { state, t } = runItems(3);
    const s = toSession(finishEarly(state, at(t + 1), categoryOf), at(t + 1), 'id');
    expect(s.results.filter((r) => r.completed)).toHaveLength(3);
    expect(planDone(s)).toBe(true);
  });

  it('skipping every item in a few seconds does not count', () => {
    let state = createEngine(plan, T0).state;
    let t = 0;
    for (let i = 0; i < 20 && state.phase !== 'done'; i++) {
      t += 1;
      state = skip(state, at(t), categoryOf).state;
    }
    expect(state.phase).toBe('done');
    expect(planDone(toSession(state, at(t), 'id'))).toBe(false);
  });

  it('a session saved before the item count existed falls back to "anything done"', () => {
    expect(planDone(session('2026-12-01', [result('fh_cross', 5, 1)]))).toBe(true);
    expect(planDone(session('2026-12-01', [result('fh_cross', 0, 0, { completed: false })]))).toBe(false);
  });
});
