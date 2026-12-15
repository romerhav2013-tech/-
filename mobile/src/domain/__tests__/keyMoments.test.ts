import { keyMoments } from '@/domain/drills/anim';
import { animFor } from '@/domain/drills/animSpecs';
import { FREE_DRILLS } from '@/domain/drills/free';

describe('keyMoments', () => {
  it('finds up to four ordered contact moments for every free drill', () => {
    for (const d of FREE_DRILLS) {
      const m = keyMoments(animFor(d as never));
      expect(m.length).toBeGreaterThan(0);
      expect(m.length).toBeLessThanOrEqual(4);
      for (let i = 1; i < m.length; i++) expect(m[i].t).toBeGreaterThan(m[i - 1].t);
    }
  });
});
