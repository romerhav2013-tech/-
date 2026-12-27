import { nextCue } from '../drills/cues';

describe('direction cues', () => {
  it('gives directions only to drills whose text promises an arrow', () => {
    expect(nextCue('fw_shadow', () => 0)).toEqual({ dir: -1, far: false });
    expect(nextCue('fw_shadow', () => 0.99)).toEqual({ dir: 1, far: false });
    expect(nextCue('fw_react', () => 0.99)).toEqual({ dir: 1, far: true });
    expect(nextCue('fw_shadow_random_long', () => 0.999)).toEqual({ dir: 0, far: false });
    expect(nextCue('fw_jump_rope')).toBeNull();
  });
});
