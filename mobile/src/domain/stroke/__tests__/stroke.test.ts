import { analyzeStroke, LM_COUNT, LM_SIZE, rateValue, STROKES, type Check, type CheckId, type PoseFrame, type Stroke } from '../analyze';
import { CHECKS, drillsFor, say } from '../feedback';
import { cropAround, frameAt } from '../view';
import { FREE_DRILLS } from '../../drills/free';
import TEASERS from '../../drills/teasers.json';

type P = [number, number, number];
interface Shape {
  /** Racket hand over the swing, from -1 (backswing) to 1 (finish): racket side, up, forward. */
  hand: (k: number) => P;
  /** Shoulder turn in degrees over the swing. */
  turn?: (k: number) => number;
  bend?: number;
  lean?: number;
  swings?: number;
  seenHand?: number;
}
/**
 * A right-handed player filmed from the front, built from body points alone: x is left in the
 * picture for the player's right side, y is down and the camera is at minus z.
 */
function player({ hand, turn = () => 0, bend = 0.12, lean = 0.12, swings = 2, seenHand = 0.95 }: Shape): PoseFrame[] {
  const frames: PoseFrame[] = [];
  const beat = 1.2;
  for (let i = 0; i < 15 * beat * swings; i++) {
    const t = i / 15;
    const at = (t % beat) / beat;
    // Wait, swing forward in 0.3 s, then come back slowly.
    const k = at < 0.3 ? -1 : at < 0.55 ? -Math.cos(((at - 0.3) / 0.25) * Math.PI) : Math.cos(((at - 0.55) / 0.45) * Math.PI);
    const a = (turn(k) * Math.PI) / 180;
    const p: P[] = Array.from({ length: LM_COUNT }, () => [0, -0.6, 0]);
    // Player's right is -x, forward is -z, up is -y.
    const put = (n: number, right: number, up: number, fwd: number) => (p[n] = [-right, -up, -fwd]);
    const shoulder = (side: number) => put(side > 0 ? 12 : 11, 0.18 * side * Math.cos(a), 0.5, lean + 0.18 * side * Math.sin(a));
    shoulder(1);
    shoulder(-1);
    const [r, u, f] = hand(k);
    put(14, (0.18 + r) / 2 + 0.08, (0.5 + u) / 2 - 0.08, (lean + f) / 2);
    put(16, r, u, f);
    put(13, -0.26, 0.25, 0.1);
    put(15, -0.2, 0.2, 0.3);
    for (const s of [1, -1]) {
      const n = s > 0 ? 1 : 0;
      put(23 + n, 0.12 * s, 0, 0);
      put(25 + n, 0.25 * s, -0.38, bend);
      put(27 + n, 0.3 * s, -0.76, 0);
    }
    const lm = p.flatMap(([x, y, z], n) => [0.5 + x / 3, 0.5 + y / 2, x, y, z, n === 16 || n === 14 ? seenHand : 0.95]);
    frames.push({ t, lm });
  }
  return frames;
}
/** Forehand: from beside the hip to in front of the face. */
const FOREHAND: Shape = { hand: (k) => [0.32 - 0.22 * (k + 1), 0.18 + 0.17 * (k + 1), 0.05 + 0.2 * (k + 1)], turn: (k) => 25 * k };
const mirror = (frames: PoseFrame[]): PoseFrame[] =>
  frames.map(({ t, lm }) => {
    const out = [...lm!];
    for (let i = 11; i < LM_COUNT; i++) {
      const o = i * LM_SIZE;
      const from = (i % 2 ? i + 1 : i - 1) * LM_SIZE;
      out.splice(o, LM_SIZE, 1 - lm![from], lm![from + 1], -lm![from + 2], lm![from + 3], lm![from + 4], lm![from + 5]);
    }
    return { t, lm: out };
  });
const ok = (frames: PoseFrame[], stroke: Stroke, hand: 'right' | 'left' = 'right') => {
  const r = analyzeStroke(frames, stroke, hand);
  if (!r.ok) throw new Error(r.problem);
  return r.analysis;
};
const check = (checks: Check[], id: CheckId) => checks.find((c) => c.id === id)!;

describe('finding strokes', () => {
  test('counts the strokes and puts contact inside each one', () => {
    const a = ok(player({ ...FOREHAND, swings: 3 }), 'fh_drive');
    expect(a.strokes).toBe(3);
    expect(a.moments.start).toBeLessThan(a.moments.hit);
    expect(a.moments.hit).toBeLessThan(a.moments.end);
    expect(a.moments.end - a.moments.start).toBeLessThan(0.8);
  });
  test('nobody in the clip, or only for a moment', () => {
    expect(analyzeStroke([], 'push', 'right')).toEqual({ ok: false, problem: 'no_player' });
    expect(analyzeStroke(player(FOREHAND).map((f, i) => (i < 5 ? f : { t: f.t, lm: null })), 'fh_drive', 'right')).toEqual({ ok: false, problem: 'no_player' });
  });
  test('a player who stands still has no stroke', () => {
    for (const s of STROKES) expect(analyzeStroke(player({ hand: () => [0.2, 0.3, 0.3] }), s, 'right')).toEqual({ ok: false, problem: 'no_stroke' });
  });
  test('a hand behind the body is said, not guessed', () => {
    expect(analyzeStroke(player({ ...FOREHAND, seenHand: 0.1 }), 'fh_drive', 'right')).toEqual({ ok: false, problem: 'arm_hidden' });
  });
  test('the wrong hand is noticed', () => {
    expect(analyzeStroke(player(FOREHAND), 'fh_drive', 'left')).toEqual({ ok: false, problem: 'other_hand' });
  });
  test('a left-hander gets the same numbers as the same stroke mirrored', () => {
    const right = ok(player(FOREHAND), 'fh_drive');
    const left = ok(mirror(player(FOREHAND)), 'fh_drive', 'left');
    expect(left.checks).toEqual(right.checks);
  });
});

describe('measurements', () => {
  const values = (shape: Shape, stroke: Stroke = 'fh_drive') => ok(player(shape), stroke).checks;
  test('knees, turn, lift and size follow the body', () => {
    const c = values(FOREHAND);
    expect(check(c, 'rotation').value).toBeGreaterThan(38);
    expect(check(c, 'rotation').value).toBeLessThan(52);
    expect(check(c, 'lift').value).toBeGreaterThan(20);
    expect(check(c, 'lift').value).toBeLessThan(40);
    expect(check(c, 'knees').value).toBeLessThan(150);
    expect(check(c, 'lean').rating).toBe('good');
  });
  test('straight legs are the first thing to fix', () => {
    const a = ok(player({ ...FOREHAND, bend: 0 }), 'fh_drive');
    expect(check(a.checks, 'knees')).toMatchObject({ rating: 'needs_work', side: 'high' });
    expect(a.priority).toBe('knees');
  });
  test('a still body and a falling hand are seen', () => {
    const c = values({ hand: (k) => [0.3 - 0.2 * (k + 1), 0.45 - 0.15 * (k + 1), 0.05 + 0.2 * (k + 1)] });
    expect(check(c, 'rotation')).toMatchObject({ rating: 'needs_work', side: 'low' });
    expect(check(c, 'lift')).toMatchObject({ rating: 'needs_work', side: 'low' });
  });
  test('one wrong picture does not change the result much', () => {
    const frames = player(FOREHAND);
    const bad = frames.map((f, i) => {
      if (i !== 9) return f;
      const lm = [...f.lm!];
      lm[16 * LM_SIZE + 3] += 0.8;
      return { t: f.t, lm };
    });
    const a = check(ok(frames, 'fh_drive').checks, 'size').value!;
    expect(Math.abs(check(ok(bad, 'fh_drive').checks, 'size').value! - a)).toBeLessThan(12);
  });
  test('ranges', () => {
    expect(rateValue(5, [2, 4, 6, 8])).toEqual({ rating: 'good', side: null });
    expect(rateValue(3, [2, 4, 6, 8])).toEqual({ rating: 'ok', side: 'low' });
    expect(rateValue(9, [2, 4, 6, 8])).toEqual({ rating: 'needs_work', side: 'high' });
  });
});

describe('what the coach says', () => {
  const ids = new Set([...FREE_DRILLS, ...TEASERS].map((d) => d.id));
  test('every check has words for each side it can miss, in both languages', () => {
    for (const stroke of STROKES)
      for (const v of [-500, 500])
        for (const c of ok(player(FOREHAND), stroke).checks) {
          const side = v < 0 ? 'low' : 'high';
          const said = say({ id: c.id, value: v, rating: 'needs_work', side }, stroke);
          expect(said).not.toBeNull();
          for (const x of [said!.name, said!.saw]) for (const s of [x.he, x.en]) expect(s).not.toMatch(/\{\{|—|–|!/);
        }
  });
  test('nothing is said about what the camera did not see', () => {
    expect(say({ id: 'knees', value: null, rating: null, side: null }, 'push')).toBeNull();
  });
  test('recommended drills exist, three at most, without repeats', () => {
    for (const stroke of STROKES)
      for (const p of [null, ...(Object.keys(CHECKS) as CheckId[])]) {
        const d = drillsFor(stroke, p);
        expect(d.length).toBe(3);
        expect(new Set(d).size).toBe(3);
        for (const id of d) expect(ids.has(id)).toBe(true);
      }
  });
});

describe('the pictures', () => {
  test('the crop holds the player and stays inside the picture', () => {
    const c = cropAround(player(FOREHAND), 720, 405, 0.72);
    expect(c.w / c.h).toBeCloseTo(0.72);
    expect(c.x).toBeGreaterThanOrEqual(0);
    expect(c.y).toBeGreaterThanOrEqual(0);
    expect(c.x + c.w).toBeLessThanOrEqual(720.01);
    expect(c.y + c.h).toBeLessThanOrEqual(405.01);
  });
  test('the nearest followed picture', () => {
    const f = player(FOREHAND);
    f[3] = { t: f[3].t, lm: null };
    expect(frameAt(f, f[3].t)?.lm).not.toBeNull();
    expect(frameAt([], 1)).toBeNull();
  });
});
