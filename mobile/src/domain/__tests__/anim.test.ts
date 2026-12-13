import { cycleLength, frameAt, type AnimSpec } from '../drills/anim';
import { ANIM_SPECS, animFor } from '../drills/animSpecs';
import { FREE_DRILLS } from '../drills/free';
import { PREMIUM } from './helpers';

const ALL = [...FREE_DRILLS, ...PREMIUM];

function sample(spec: AnimSpec, seconds = 3 * cycleLength(spec), step = 1 / 30) {
  const frames = [];
  for (let t = 0; t < seconds; t += step) frames.push({ t, f: frameAt(spec, t) });
  return frames;
}

describe('drill animations', () => {
  it('every drill has its own demo', () => {
    const missing = ALL.filter((d) => !ANIM_SPECS[d.id]).map((d) => d.id);
    expect(missing).toEqual([]);
    expect(Object.keys(ANIM_SPECS).filter((id) => !ALL.some((d) => d.id === id))).toEqual([]);
  });

  it('falls back by category for unknown drills', () => {
    expect(animFor({ id: 'new_drill', category: 'sv' })).toBe(ANIM_SPECS.sv_short);
  });

  it.each(ALL.map((d) => [d.id]))('%s moves smoothly and stays in view', (id) => {
    const spec = ANIM_SPECS[id];
    expect(cycleLength(spec)).toBeGreaterThan(0.3);
    const frames = sample(spec);
    let prev: (typeof frames)[number]['f'] | null = null;
    for (const { f } of frames) {
      for (const v of [f.me.x, f.me.y]) expect(Number.isFinite(v)).toBe(true);
      expect(f.me.y).toBeLessThan(0.5); // never crosses the net
      expect(f.me.x).toBeGreaterThan(-0.3);
      expect(f.me.x).toBeLessThan(1.3);
      if (f.opp) expect(f.opp.y).toBeGreaterThan(0.5);
      if (f.ball) {
        // Never through the table top; below it only off the table (chops, lobs far back).
        const overTable = f.ball.x >= 0 && f.ball.x <= 1 && f.ball.y >= 0 && f.ball.y <= 1;
        expect(f.ball.h).toBeGreaterThanOrEqual(overTable ? -1e-9 : -0.6);
        expect(f.ball.x).toBeGreaterThan(-0.5);
        expect(f.ball.x).toBeLessThan(1.5);
        expect(f.ball.y).toBeGreaterThan(-0.5);
        expect(f.ball.y).toBeLessThan(1.5);
      }
      // Players glide: no teleporting between frames (1/30 s).
      if (prev) {
        expect(Math.abs(f.me.x - prev.me.x)).toBeLessThan(0.12);
        if (f.opp && prev.opp) expect(Math.abs(f.opp.x - prev.opp.x)).toBeLessThan(0.12);
      }
      prev = f;
    }
  });

  it('a rally hands the ball from one player to the other', () => {
    const frames = sample(ANIM_SPECS.fh_cross, 4);
    const who = frames.map((x) => x.f.caption?.who).filter(Boolean);
    expect(who).toContain('me');
    expect(who).toContain('opp');
    // The cross-court forehand bounces on the opponent's forehand side (my left).
    const mine = frames.find((x) => x.f.caption?.who === 'me')!.f;
    expect(mine.bounce!.x).toBeLessThan(0.5);
    expect(mine.bounce!.y).toBeGreaterThan(0.5);
    expect(mine.caption!.stroke).toBe('fh');
  });

  it('a serve bounces on both sides', () => {
    const f = frameAt(ANIM_SPECS.sv_short, 0.1);
    expect(f.caption?.kind).toBe('serve');
    expect(f.path).toHaveLength(4);
    expect(f.path[1].y).toBeLessThan(0.5);
    expect(f.path[2].y).toBeGreaterThan(0.5);
  });

  it('the point pauses, the server tosses, and the point restarts', () => {
    const spec = ANIM_SPECS.sv_third;
    const C = cycleLength(spec);
    expect(frameAt(spec, C - 1.1).ball).toBeNull();
    const toss = frameAt(spec, C - 0.4);
    expect(toss.toss).toBe(true);
    expect(toss.ball!.h).toBeGreaterThan(0.2);
    expect(frameAt(spec, C + 0.1).caption?.kind).toBe('serve');
  });

  it('cycles through serve zones in order', () => {
    const spec = ANIM_SPECS.sv_target_zones;
    const C = cycleLength(spec);
    const spots = [0, 1, 2, 3, 4, 5].map((i) => frameAt(spec, i * C + 0.2).bounce);
    expect(new Set(spots.map((p) => `${p!.x}:${p!.y}`)).size).toBe(6);
  });

  it('footwork drills move without a ball', () => {
    const frames = sample(ANIM_SPECS.fw_side_shuffle);
    expect(frames.every((x) => x.f.ball === null)).toBe(true);
    const xs = frames.map((x) => x.f.me.x);
    expect(Math.max(...xs) - Math.min(...xs)).toBeGreaterThan(0.5);
  });
});
