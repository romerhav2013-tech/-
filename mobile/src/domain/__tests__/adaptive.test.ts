import { adaptPlan } from '../adaptive';
import type { Plan } from '../types';
import { CATALOG, result, session } from './helpers';

const base: Plan = {
  id: 'free_basics20',
  name: { he: 'x', en: 'x' },
  source: 'free',
  items: [
    { drillId: 'fh_cross', sec: 300, reps: 0, restSec: 30 },
    { drillId: 'bh_cross', sec: 300, reps: 0, restSec: 30 },
    { drillId: 'ch_push', sec: 240, reps: 0, restSec: 0 },
  ],
};

describe('adaptive engine', () => {
  it('leaves the plan alone without enough data', () => {
    const r = adaptPlan(base, [session('2026-11-01T18:00', [result('fh_cross', 3, 1)])], CATALOG);
    expect(r.plan.items).toEqual(base.items);
    expect(r.adjustments).toHaveLength(0);
    expect(r.plan.id).toBe('free_basics20:adaptive');
    expect(r.plan.source).toBe('adaptive');
  });

  it('progresses ≥85% to the harder drill and regresses <50% to more rest / less volume', () => {
    const sessions = [
      session('2026-11-01T18:00', [result('fh_cross', 45, 5), result('bh_cross', 10, 20), result('ch_push', 30, 15)]),
    ];
    const r = adaptPlan(base, sessions, CATALOG);
    const kinds = Object.fromEntries(r.adjustments.map((a) => [a.drillId, a]));
    expect(kinds.fh_cross.kind).toBe('progress');
    expect(r.plan.items[0].drillId).toBe('fh_line');
    // bh_cross has no easier drill → volume down and more rest
    expect(kinds.bh_cross.kind).toBe('volumeDown');
    expect(r.plan.items[1].sec).toBe(240);
    expect(r.plan.items[1].restSec).toBe(40);
    // 67% → keep
    expect(kinds.ch_push.kind).toBe('keep');
  });

  it('does not progress into drills the user cannot access', () => {
    const freeOnly = new Map([...CATALOG].filter(([, d]) => !d.premium));
    const r = adaptPlan(base, [session('2026-11-01T18:00', [result('fh_cross', 45, 5)])], freeOnly);
    expect(r.adjustments[0].kind).toBe('volumeUp');
    expect(r.plan.items[0]).toMatchObject({ drillId: 'fh_cross', sec: 360, restSec: 25 });
  });

  it('adds a block for the weakest category', () => {
    const sessions = [session('2026-11-01T18:00', [result('fh_cross', 20, 10), result('sv_short', 5, 15)])];
    const r = adaptPlan(base, sessions, CATALOG);
    const add = r.adjustments.find((a) => a.kind === 'addWeakness');
    expect(add?.category).toBe('sv');
    const last = r.plan.items[r.plan.items.length - 1];
    expect(CATALOG.get(last.drillId)!.category).toBe('sv');
    expect(r.plan.items[r.plan.items.length - 2].restSec).toBe(30);
  });

  it('only looks at the last 3 sessions', () => {
    const old = session('2026-10-01T18:00', [result('fh_cross', 0, 100)]);
    const recent = [1, 2, 3].map((d) => session(`2026-11-0${d}T18:00`, [result('fh_cross', 9, 1)]));
    const r = adaptPlan(base, [old, ...recent], CATALOG);
    expect(r.adjustments[0].kind).toBe('progress');
  });
});
