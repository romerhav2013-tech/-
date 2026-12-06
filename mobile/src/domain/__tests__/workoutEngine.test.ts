import { createEngine, pause, record, remainingSec, resume, skip, tick, toSession, finishEarly, PREP_SEC } from '../workoutEngine';
import type { Plan } from '../types';
import { categoryOf } from './helpers';

const plan: Plan = {
  id: 'p', name: { he: 'p', en: 'p' }, source: 'free',
  items: [
    { drillId: 'fh_cross', sec: 60, reps: 0, restSec: 20 },
    { drillId: 'sv_short', sec: 0, reps: 3, restSec: 0 },
  ],
};
const T0 = 1_000_000;
const s = (n: number) => T0 + n * 1000;

describe('workout engine', () => {
  it('runs prep → work → rest → untimed work → done', () => {
    let { state } = createEngine(plan, T0);
    expect(state.phase).toBe('prep');
    expect(remainingSec(state, s(0))).toBe(PREP_SEC);

    let r = tick(state, s(PREP_SEC), categoryOf);
    expect(r.events).toContainEqual({ type: 'phase', phase: 'work', index: 0 });
    state = r.state;

    state = record(state, 'success', s(10), categoryOf).state;
    state = record(state, 'miss', s(11), categoryOf).state;

    r = tick(state, s(PREP_SEC + 30), categoryOf);
    expect(r.events).toContainEqual({ type: 'halfway' });
    state = r.state;

    r = tick(state, s(PREP_SEC + 58), categoryOf);
    expect(r.events).toContainEqual({ type: 'countdown', n: 2 });
    expect(tick(r.state, s(PREP_SEC + 58.5), categoryOf).events).toEqual([]); // announced once
    state = r.state;

    r = tick(state, s(PREP_SEC + 60), categoryOf);
    expect(r.state.phase).toBe('rest');
    expect(r.state.results[0]).toMatchObject({ drillId: 'fh_cross', success: 1, miss: 1, actualSec: 60, completed: true, category: 'fh' });
    state = skip(r.state, s(70), categoryOf).state; // skip rest
    expect(state.phase).toBe('work');
    expect(state.index).toBe(1);
    expect(remainingSec(state, s(80))).toBeNull(); // untimed

    state = record(state, 'success', s(75), categoryOf).state;
    state = record(state, 'success', s(76), categoryOf).state;
    r = record(state, 'miss', s(77), categoryOf);
    expect(r.events[0]).toEqual({ type: 'repsReached' });
    expect(r.state.phase).toBe('done');

    const session = toSession(r.state, s(77), 'id1');
    expect(session.results).toHaveLength(2);
    expect(session.durationSec).toBe(77);
  });

  it('pausing freezes the clock', () => {
    let { state } = createEngine(plan, T0);
    state = pause(state, s(2));
    expect(remainingSec(state, s(100))).toBe(3);
    state = resume(state, s(100));
    expect(remainingSec(state, s(101))).toBe(2);
  });

  it('a skipped item with no work does not count as completed', () => {
    let { state } = createEngine(plan, T0);
    state = skip(state, s(1), categoryOf).state; // skip prep
    const r = skip(state, s(2), categoryOf);
    expect(r.state.results[0].completed).toBe(false);
  });

  it('finishing early keeps the worked-on item', () => {
    let { state } = createEngine(plan, T0);
    state = skip(state, s(1), categoryOf).state;
    state = record(state, 'success', s(3), categoryOf).state;
    const done = finishEarly(state, s(20), categoryOf);
    expect(done.phase).toBe('done');
    expect(done.results).toHaveLength(1);
    expect(done.results[0].success).toBe(1);
  });
});
