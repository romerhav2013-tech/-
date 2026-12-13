import { ANIM_SPECS } from '../drills/animSpecs';
import { myKinds, stepsFor, targetOf } from '../drills/explain';
import { he } from '../../lib/i18n/he';
import { en } from '../../lib/i18n/en';

describe('drill demo explanations', () => {
  it('names landing spots from the receiver’s point of view', () => {
    expect(targetOf('me', 0.25)).toBe('oppFh');
    expect(targetOf('me', 0.75)).toBe('oppBh');
    expect(targetOf('me', 0.5)).toBe('oppMid');
    expect(targetOf('opp', 0.75)).toBe('myFh');
    expect(targetOf('opp', 0.25)).toBe('myBh');
    expect(targetOf('opp', 0.58)).toBe('myElbow');
    expect(targetOf('opp', 0.93)).toBe('myWideFh');
  });

  it('cross-court forehand: me forehand drive to their forehand, then theirs to mine', () => {
    const s = stepsFor(ANIM_SPECS.fh_cross);
    expect(s).toEqual([
      { type: 'shot', who: 'me', stroke: 'fh', kinds: ['drive'], targets: ['oppFh'], depths: [], order: null },
      { type: 'shot', who: 'opp', stroke: 'fh', kinds: ['drive'], targets: ['myFh'], depths: [], order: null },
    ]);
  });

  it('every drill gets steps and tips that exist in both languages', () => {
    for (const [id, spec] of Object.entries(ANIM_SPECS)) {
      const steps = stepsFor(spec);
      expect(steps.length).toBeGreaterThan(0);
      for (const st of steps) {
        const keys =
          st.type === 'shot'
            ? [...st.kinds.map((k) => `anim.k.${k}`), ...st.targets.map((x) => `anim.tgt.${x}`), ...st.depths.map((d) => `anim.d.${d}`)]
            : [...st.dirs.map((d) => `anim.mv.${d}`), ...(st.depth ? [`anim.mv.${st.depth}`] : [])];
        for (const k of keys) {
          expect([id, k, k in he && k in en]).toEqual([id, k, true]);
        }
      }
      for (const k of spec.moves?.length ? ['footwork'] : myKinds(spec)) expect(`anim.tip.${k}` in he && `anim.tip.${k}` in en).toBe(true);
    }
  });
});
