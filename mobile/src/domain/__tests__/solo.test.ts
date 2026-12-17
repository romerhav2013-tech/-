import premium from '../../../supabase/seed/drills.premium.json';
import { FREE_DRILLS, FREE_PLANS } from '../drills/free';
import { SOLO_GROUPS, SOLO_PLANS } from '../solo';
import { FEATURE_REQUIREMENT } from '../entitlements';
import type { Drill } from '../types';

const ALL = new Map<string, Drill>([...FREE_DRILLS, ...(premium as Drill[])].map((d) => [d.id, d]));

describe('solo workouts', () => {
  it('use only drills that exist', () => {
    for (const p of SOLO_PLANS) for (const it of p.items) expect(ALL.has(it.drillId)).toBe(true);
  });

  it('use drills that fit the setup of their group', () => {
    for (const p of SOLO_PLANS) {
      const mode = p.group === 'robot' ? 'robot' : 'solo';
      for (const it of p.items) expect(`${p.id}:${it.drillId}:${ALL.get(it.drillId)?.modes.includes(mode)}`).toBe(`${p.id}:${it.drillId}:true`);
    }
  });

  it('keep home workouts off the table', () => {
    for (const p of SOLO_PLANS.filter((x) => x.group === 'home')) for (const it of p.items) expect(ALL.get(it.drillId)?.category).toBe('fw');
  });

  it('have unique ids, every group filled, and sane items', () => {
    expect(new Set(SOLO_PLANS.map((p) => p.id)).size).toBe(SOLO_PLANS.length);
    for (const g of SOLO_GROUPS) expect(SOLO_PLANS.some((p) => p.group === g)).toBe(true);
    for (const p of SOLO_PLANS) {
      expect(p.items.length).toBeGreaterThanOrEqual(3);
      for (const it of p.items) {
        expect(it.sec).toBeGreaterThan(0);
        expect(it.restSec).toBeGreaterThanOrEqual(0);
      }
      expect(SOLO_PLANS.some((x) => x.id === p.id) && !FREE_PLANS.some((x) => x.id === p.id)).toBe(true);
    }
  });

  it('are a premium feature, and the free solo plan stays free', () => {
    expect(FEATURE_REQUIREMENT.soloPlans).toBe('premium');
    expect(FREE_PLANS.find((p) => p.id === 'free_solo')).toBeDefined();
  });
});
