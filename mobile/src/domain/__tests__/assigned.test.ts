import { MAX_ASSIGNED_ITEMS, parseAssignedPlan } from '../assigned';

const item = { drillId: 'fh_cross', sec: 300, reps: 0, restSec: 30 };

describe('parseAssignedPlan: coach plans from the database never break Home', () => {
  it('keeps a well-formed plan as it is', () => {
    expect(parseAssignedPlan({ name: { he: 'א', en: 'a' }, items: [item] })).toEqual({ name: { he: 'א', en: 'a' }, items: [item] });
  });

  it.each([null, undefined, 'plan', 42, [], {}, { name: 'x' }, { items: [item] }, { name: 'x', items: 'nope' }, { name: { he: '', en: '' }, items: [item] }])(
    'rejects %p',
    (raw) => expect(parseAssignedPlan(raw)).toBeNull(),
  );

  it('drops broken items and keeps the rest', () => {
    const p = parseAssignedPlan({
      name: 'x',
      items: [item, null, { drillId: 5 }, { drillId: 'DROP TABLE', sec: 60 }, { drillId: 'bh_cross', sec: 0, reps: 0 }, { drillId: 'sv_short', reps: 10 }],
    });
    expect(p?.items.map((i) => i.drillId)).toEqual(['fh_cross', 'sv_short']);
  });

  it('rejects a plan with no usable item', () => {
    expect(parseAssignedPlan({ name: 'x', items: [{ drillId: 'fh_cross' }] })).toBeNull();
  });

  it('clamps numbers into sane ranges and fills a missing rest', () => {
    const p = parseAssignedPlan({ name: 'x', items: [{ drillId: 'fh_cross', sec: 1e9, reps: -4, restSec: 1e6 }, { drillId: 'bh_cross', sec: 30.6 }] });
    expect(p?.items).toEqual([
      { drillId: 'fh_cross', sec: 3600, reps: 0, restSec: 600 },
      { drillId: 'bh_cross', sec: 31, reps: 0, restSec: 30 },
    ]);
  });

  it('fills a missing language from the other one and accepts a plain-text name', () => {
    expect(parseAssignedPlan({ name: { he: 'אימון' }, items: [item] })?.name).toEqual({ he: 'אימון', en: 'אימון' });
    expect(parseAssignedPlan({ name: 'Monday', items: [item] })?.name).toEqual({ he: 'Monday', en: 'Monday' });
  });

  it(`keeps at most ${MAX_ASSIGNED_ITEMS} items`, () => {
    expect(parseAssignedPlan({ name: 'x', items: Array.from({ length: 50 }, () => item) })?.items).toHaveLength(MAX_ASSIGNED_ITEMS);
  });
});
