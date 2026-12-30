/**
 * The AI coach's eye: reads a player's body positions over a short clip, finds the strokes in
 * it and measures them. Pure maths on numbers from the pose model (src/lib/pose), so nothing
 * here needs a phone, a server or a picture.
 *
 * Positions are in metres from the middle of the hips: x right in the picture, y down, z away
 * from the camera. A left-hander is mirrored first, so everything below thinks right-handed.
 */

export const STROKES = ['fh_drive', 'bh_drive', 'fh_loop', 'bh_loop', 'serve', 'push', 'flick', 'block'] as const;
export type Stroke = (typeof STROKES)[number];
export type Hand = 'right' | 'left';

/** Numbers per landmark in `PoseFrame.lm`: picture x, y (0 to 1), body x, y, z (metres), how surely it is seen (0 to 1). */
export const LM_SIZE = 6;
export const LM_COUNT = 33;
/** `lm` is null when nobody was found in that picture. */
export interface PoseFrame {
  /** Seconds from the start of the clip. */
  t: number;
  lm: number[] | null;
}

export type CheckId = 'knees' | 'width' | 'lean' | 'rotation' | 'freeHand' | 'elbow' | 'forearm' | 'lift' | 'size' | 'finish' | 'toss' | 'contactHeight' | 'consistency';
export type AreaId = 'stance' | 'body' | 'arm';
export type Rating = 'good' | 'ok' | 'needs_work';
export const AREA_OF: Record<CheckId, AreaId> = {
  knees: 'stance', width: 'stance',
  lean: 'body', rotation: 'body', freeHand: 'body',
  elbow: 'arm', forearm: 'arm', lift: 'arm', size: 'arm', finish: 'arm', toss: 'arm', contactHeight: 'arm', consistency: 'arm',
};

export interface Check {
  id: CheckId;
  /** Degrees, centimetres or percent, by check (see feedback.ts). Null when the camera did not see it. */
  value: number | null;
  rating: Rating | null;
  /** Which side of the good range the value falls on. */
  side: 'low' | 'high' | null;
}
export interface Analysis {
  stroke: Stroke;
  /** How many strokes were found; the values are the middle one of them. */
  strokes: number;
  checks: Check[];
  /** The weakest check, or null when everything is in range. */
  priority: CheckId | null;
  /** The swing went the other way than this stroke does: probably filmed the other side. */
  otherSide: boolean;
  /** Seconds of the clearest stroke: end of the backswing, the hit, end of the swing. */
  moments: { start: number; hit: number; end: number };
}
export type Problem = 'no_player' | 'arm_hidden' | 'no_stroke' | 'other_hand';
export type AnalysisResult = { ok: true; analysis: Analysis } | { ok: false; problem: Problem };

// --- landmarks ---------------------------------------------------------------------------
const L_SH = 11, R_SH = 12, R_EL = 14, L_WR = 15, R_WR = 16, L_HIP = 23, R_HIP = 24, L_KN = 25, R_KN = 26, L_AN = 27, R_AN = 28;
type V = readonly [number, number, number];
interface Body {
  t: number;
  /** Body positions of all landmarks. */
  p: V[];
  seen: number[];
}
const sub = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: V, b: V) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const len = (a: V) => Math.hypot(a[0], a[1], a[2]);
const deg = (r: number) => (r * 180) / Math.PI;
const mid = (a: V, b: V): V => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
const angle = (a: V, b: V, c: V) => {
  const u = sub(a, b);
  const w = sub(c, b);
  return deg(Math.acos(Math.max(-1, Math.min(1, dot(u, w) / (len(u) * len(w) || 1)))));
};
const median = (xs: number[]) => {
  const s = [...xs].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};
/** Left and right landmarks swapped, for left-handers. */
const twin = (i: number) => (i === 0 ? 0 : i <= 6 ? ((i + 2) % 6) + 1 : i % 2 ? i + 1 : i - 1);

function toBody(f: PoseFrame, hand: Hand): Body | null {
  if (!f.lm || f.lm.length < LM_COUNT * LM_SIZE) return null;
  const p: V[] = [];
  const seen: number[] = [];
  for (let i = 0; i < LM_COUNT; i++) {
    const o = (hand === 'left' ? twin(i) : i) * LM_SIZE;
    p.push([hand === 'left' ? -f.lm[o + 2] : f.lm[o + 2], f.lm[o + 3], f.lm[o + 4]]);
    seen.push(f.lm[o + 5]);
  }
  return { t: f.t, p, seen };
}

/** The longest run in which the same person is followed without a jump or a long gap. */
function longestRun(frames: PoseFrame[]): PoseFrame[] {
  let best: PoseFrame[] = [];
  let run: PoseFrame[] = [];
  const hip = (f: PoseFrame) => {
    const a = f.lm!;
    return [(a[L_HIP * LM_SIZE] + a[R_HIP * LM_SIZE]) / 2, (a[L_HIP * LM_SIZE + 1] + a[R_HIP * LM_SIZE + 1]) / 2];
  };
  for (const f of frames) {
    if (!f.lm) continue;
    const last = run[run.length - 1];
    if (last) {
      const [x, y] = hip(f);
      const [px, py] = hip(last);
      if (f.t - last.t > 0.4 || Math.hypot(x - px, y - py) > 0.22) run = [];
    }
    run.push(f);
    if (run.length > best.length) best = run;
  }
  return best;
}

/** Drops single wrong pictures (median of three), then evens out the model's jitter. */
const smooth = (xs: number[]) => {
  const near = (v: number[], i: number) => [v[Math.max(0, i - 1)], v[i], v[Math.min(v.length - 1, i + 1)]];
  const clean = xs.map((x, i) => (i && i < xs.length - 1 ? median(near(xs, i)) : x));
  return clean.map((_, i) => {
    const [p, c, n] = near(clean, i);
    return (p + 2 * c + n) / 4;
  });
};

interface Track {
  /** Hand position along the player's forward, racket side and up (metres). */
  f: number[];
  s: number[];
  u: number[];
}

function track(bodies: Body[], fwd: V, right: V, wrist: number): Track {
  return {
    f: smooth(bodies.map((b) => dot(b.p[wrist], fwd))),
    s: smooth(bodies.map((b) => dot(b.p[wrist], right))),
    u: smooth(bodies.map((b) => -b.p[wrist][1])),
  };
}
const rate = (xs: number[], t: number[]) =>
  xs.map((_, i) => {
    const a = Math.max(0, i - 1);
    const b = Math.min(xs.length - 1, i + 1);
    return b > a ? (xs[b] - xs[a]) / (t[b] - t[a] || 1) : 0;
  });

const FOREHAND: Stroke[] = ['fh_drive', 'fh_loop'];
const BACKHAND: Stroke[] = ['bh_drive', 'bh_loop', 'flick'];
/** Short strokes: the hand never gets fast. */
const SOFT: Stroke[] = ['push', 'block', 'flick'];

/** How strongly the hand is swinging the way this stroke swings, at every moment (m/s). */
function swing(tr: Track, t: number[], stroke: Stroke): number[] {
  const f = rate(tr.f, t);
  const s = rate(tr.s, t);
  const u = rate(tr.u, t);
  const across = FOREHAND.includes(stroke) ? -1 : BACKHAND.includes(stroke) ? 1 : 0;
  const rise = stroke === 'push' || stroke === 'serve' ? 0 : 0.6;
  return f.map((v, i) => v + 0.6 * across * s[i] + rise * Math.max(0, u[i]));
}

interface Swing {
  a: number;
  hit: number;
  b: number;
}
function findSwings(sig: number[], t: number[], stroke: Stroke): Swing[] {
  const top = Math.max(...sig);
  if (top < (SOFT.includes(stroke) ? 0.45 : 0.8)) return [];
  const peaks: number[] = [];
  const order = sig.map((_, i) => i).sort((x, y) => sig[y] - sig[x]);
  for (const i of order) {
    if (sig[i] < top * 0.5) break;
    if (peaks.every((k) => Math.abs(t[k] - t[i]) > 0.45)) peaks.push(i);
  }
  return peaks
    .sort((x, y) => x - y)
    .map((hit) => {
      let a = hit;
      let b = hit;
      const floor = sig[hit] * 0.15;
      while (a > 0 && sig[a - 1] > floor && t[hit] - t[a - 1] < 0.7) a--;
      while (b < sig.length - 1 && sig[b + 1] > floor && t[b + 1] - t[hit] < 0.6) b++;
      return { a: Math.max(0, a - 1), hit, b: Math.min(sig.length - 1, b + 1) };
    })
    .filter((w) => w.b - w.a >= 2);
}

// --- what is good ------------------------------------------------------------------------
/** [ok from, good from, good to, ok to]; outside ok needs work. */
type Range = readonly [number, number, number, number];
const NO = Infinity;
const RANGES: Record<Stroke, Partial<Record<CheckId, Range>>> = {
  fh_drive: { knees: [100, 110, 158, 167], width: [36, 50, 110, 130], lean: [3, 8, 45, 55], rotation: [10, 20, NO, NO], freeHand: [-10, 2, NO, NO], elbow: [70, 85, 140, 155], lift: [-5, 5, 50, 65], size: [22, 35, NO, NO], finish: [-28, -12, NO, NO] },
  bh_drive: { knees: [100, 110, 158, 167], width: [36, 50, 110, 130], lean: [3, 8, 45, 55], elbow: [75, 90, 152, 166], forearm: [12, 25, NO, NO], lift: [-5, 5, 55, 68], size: [16, 25, NO, NO] },
  fh_loop: { knees: [90, 100, 152, 163], width: [42, 58, 120, 140], lean: [5, 12, 50, 60], rotation: [16, 30, NO, NO], freeHand: [-10, 2, NO, NO], elbow: [80, 95, 158, 169], lift: [14, 26, 78, 88], size: [32, 50, NO, NO], finish: [-20, -5, NO, NO] },
  bh_loop: { knees: [90, 100, 152, 163], width: [42, 55, 120, 140], lean: [5, 12, 50, 60], elbow: [75, 90, 158, 169], forearm: [18, 32, NO, NO], lift: [14, 26, 78, 88], size: [24, 38, NO, NO] },
  serve: { knees: [90, 105, 165, 172], lean: [4, 12, 60, 72], toss: [7, 14, NO, NO], contactHeight: [-NO, -NO, -20, -8] },
  push: { knees: [100, 110, 158, 167], width: [36, 48, 110, 130], lean: [4, 10, 50, 60], elbow: [75, 90, 162, 172], lift: [-62, -48, 14, 28], size: [-NO, -NO, 48, 65] },
  flick: { knees: [100, 110, 160, 168], lean: [6, 14, 60, 70], elbow: [75, 88, 160, 170], forearm: [12, 22, NO, NO], lift: [2, 12, 70, 82] },
  block: { knees: [100, 110, 158, 167], width: [36, 48, 110, 130], lean: [3, 8, 45, 55], elbow: [62, 75, 138, 154], size: [-NO, -NO, 32, 48] },
};
/** What each check needs the camera to see. */
const NEEDS: Record<CheckId, number[]> = {
  knees: [L_KN, R_KN, L_AN, R_AN], width: [L_AN, R_AN], lean: [L_SH, R_SH, L_HIP, R_HIP], rotation: [L_SH, R_SH],
  freeHand: [L_WR], elbow: [R_SH, R_EL, R_WR], forearm: [R_SH, R_EL, R_WR], lift: [R_WR], size: [R_WR], finish: [R_WR, R_SH],
  toss: [L_WR], contactHeight: [R_WR, R_SH], consistency: [R_WR],
};
/** What matters most first, when two checks are equally weak. */
const WEIGHT: Record<CheckId, number> = {
  lift: 1.25, knees: 1.2, size: 1.15, rotation: 1.15, elbow: 1.1, toss: 1.1, forearm: 1.05, width: 1, finish: 1, lean: 1, contactHeight: 0.95, consistency: 0.9, freeHand: 0.8,
};
const POINTS: Record<Rating, number> = { good: 1, ok: 0.6, needs_work: 0.2 };

export function rateValue(value: number, r: Range): Pick<Check, 'rating' | 'side'> {
  const side = value < r[1] ? 'low' : value > r[2] ? 'high' : null;
  if (!side) return { rating: 'good', side: null };
  return { rating: value >= r[0] && value <= r[3] ? 'ok' : 'needs_work', side };
}

const SEEN = 0.5;

function measure(bodies: Body[], w: Swing, tr: Track, fwd: V, right: V): Record<Exclude<CheckId, 'consistency'>, number> {
  const at = bodies[w.a];
  const hit = bodies[w.hit];
  const span = bodies.slice(w.a, w.b + 1);
  const knee = (b: Body) => (angle(b.p[L_HIP], b.p[L_KN], b.p[L_AN]) + angle(b.p[R_HIP], b.p[R_KN], b.p[R_AN])) / 2;
  const elbow = (b: Body) => angle(b.p[R_SH], b.p[R_EL], b.p[R_WR]);
  const leg = (b: Body) => (len(sub(b.p[L_HIP], b.p[L_KN])) + len(sub(b.p[L_KN], b.p[L_AN])) + len(sub(b.p[R_HIP], b.p[R_KN])) + len(sub(b.p[R_KN], b.p[R_AN]))) / 2;
  const feet = (b: Body) => {
    const d = sub(b.p[R_AN], b.p[L_AN]);
    return (100 * Math.hypot(d[0], d[2])) / (leg(b) || 1);
  };
  const lean = (b: Body) => {
    const d = sub(mid(b.p[L_SH], b.p[R_SH]), mid(b.p[L_HIP], b.p[R_HIP]));
    return deg(Math.atan2(dot(d, fwd), -d[1]));
  };
  /** Where the shoulders point: 0 square to the front, minus when the racket shoulder is back. */
  const yaw = (b: Body) => {
    const d = sub(b.p[R_SH], b.p[L_SH]);
    return deg(Math.atan2(dot(d, fwd), dot(d, right)));
  };
  const yaws = smooth(span.map(yaw));
  const df = tr.f[w.b] - tr.f[w.a];
  const ds = tr.s[w.b] - tr.s[w.a];
  const du = tr.u[w.b] - tr.u[w.a];
  const elbows = smooth(span.map(elbow));
  // The toss: how far the free hand rises in the second before the hit.
  const before = bodies.filter((b) => b.t <= hit.t && b.t > hit.t - 1.4).map((b) => -b.p[L_WR][1]);
  let low = Infinity;
  let toss = 0;
  for (const h of before) {
    low = Math.min(low, h);
    toss = Math.max(toss, h - low);
  }
  const shoulderUp = (b: Body) => -mid(b.p[L_SH], b.p[R_SH])[1];
  return {
    knees: median(span.map(knee)),
    width: median(span.map(feet)),
    lean: median(span.map(lean)),
    rotation: Math.max(...yaws.map((y) => y - yaws[0])),
    freeHand: 100 * median(span.map((b) => -b.p[L_WR][1])),
    elbow: (elbow(bodies[Math.max(0, w.hit - 1)]) + elbow(hit) + elbow(bodies[Math.min(bodies.length - 1, w.hit + 1)])) / 3,
    forearm: Math.max(...elbows.map((e, i) => e - Math.min(...elbows.slice(0, i + 1)))),
    lift: deg(Math.atan2(du, Math.hypot(df, ds))),
    size: 100 * Math.hypot(df, ds, du),
    finish: 100 * (Math.max(...tr.u.slice(w.hit, w.b + 1)) - shoulderUp(at)),
    toss: 100 * toss,
    contactHeight: 100 * (tr.u[w.hit] - shoulderUp(hit)),
  };
}

/** A forehand starts beside the body and crosses it; a backhand starts in front and opens out. */
function wrongSide(stroke: Stroke, from: number, across: number): boolean {
  if (FOREHAND.includes(stroke)) return from < 0.08 && across > 0.05;
  if (stroke === 'bh_drive' || stroke === 'bh_loop') return from > 0.28 && across < -0.05;
  return false;
}

export function analyzeStroke(frames: PoseFrame[], stroke: Stroke, hand: Hand): AnalysisResult {
  const run = longestRun(frames);
  if (run.length < 8 || run[run.length - 1].t - run[0].t < 0.7) return { ok: false, problem: 'no_player' };
  const bodies = run.map((f) => toBody(f, hand)!).filter(Boolean);
  const t = bodies.map((b) => b.t);
  const seen = (i: number) => median(bodies.map((b) => b.seen[i]));
  if (seen(L_SH) < SEEN && seen(R_SH) < SEEN) return { ok: false, problem: 'no_player' };

  // Which way the player faces: from the hips and shoulders over the whole clip, since the model's depth is noisy in one picture.
  let rx = 0;
  let rz = 0;
  for (const b of bodies) {
    const h = sub(b.p[R_HIP], b.p[L_HIP]);
    const s = sub(b.p[R_SH], b.p[L_SH]);
    rx += h[0] + s[0] / 2;
    rz += h[2] + s[2] / 2;
  }
  const n = Math.hypot(rx, rz) || 1;
  const right: V = [rx / n, 0, rz / n];
  const fwd: V = [-right[2], 0, right[0]];

  const tr = track(bodies, fwd, right, R_WR);
  const sig = swing(tr, t, stroke);
  const swings = findSwings(sig, t, stroke);

  // The free hand doing the swinging means the racket is in the other hand.
  if (stroke !== 'serve') {
    const speed = (x: Track) => {
      const f = rate(x.f, t);
      const s = rate(x.s, t);
      const u = rate(x.u, t);
      return Math.max(...f.map((v, i) => Math.hypot(v, s[i], u[i])));
    };
    if (speed(track(bodies, fwd, right, L_WR)) > 1.7 * speed(tr) && speed(track(bodies, fwd, right, L_WR)) > 1) return { ok: false, problem: 'other_hand' };
  }
  if (!swings.length) return { ok: false, problem: 'no_stroke' };

  // Only the strokes count, not what the camera saw while the player picked up the ball.
  const during = swings.flatMap((w) => bodies.slice(w.a, w.b + 1));
  const share = (i: number) => during.filter((b) => b.seen[i] >= SEEN).length / during.length;
  // The body often covers the hand for part of a backhand; a third of the swing is enough to follow it.
  const visible = (i: number) => share(i) >= (i === R_WR || i === R_EL ? 0.34 : 0.5);
  if (!visible(R_WR)) return { ok: false, problem: 'arm_hidden' };

  const all = swings.map((w) => measure(bodies, w, tr, fwd, right));
  const ranges = RANGES[stroke];
  const checks: Check[] = (Object.keys(ranges) as Exclude<CheckId, 'consistency'>[]).map((id) => {
    if (!NEEDS[id].every(visible)) return { id, value: null, rating: null, side: null };
    const value = Math.round(median(all.map((m) => m[id])));
    return { id, value, ...rateValue(value, ranges[id]!) };
  });
  if (swings.length >= 3) {
    // How far from each other the hits are, in the space around the body.
    const m = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
    const hits = swings.map((w) => [tr.f[w.hit], tr.s[w.hit], tr.u[w.hit]]);
    const c = [0, 1, 2].map((k) => m(hits.map((h) => h[k])));
    const value = Math.round(100 * m(hits.map((h) => Math.hypot(h[0] - c[0], h[1] - c[1], h[2] - c[2]))));
    checks.push({ id: 'consistency', value, ...rateValue(value, [-NO, -NO, 10, 18]) });
  }

  const rated = checks.filter((c) => c.rating);
  const weak = rated.filter((c) => c.rating !== 'good').sort((a, b) => (1 - POINTS[b.rating!]) * WEIGHT[b.id] - (1 - POINTS[a.rating!]) * WEIGHT[a.id]);
  const best = swings.reduce((a, b) => (sig[b.hit] > sig[a.hit] ? b : a));
  return {
    ok: true,
    analysis: {
      stroke,
      strokes: swings.length,
      checks,
      priority: weak[0]?.id ?? null,
      otherSide: wrongSide(stroke, median(swings.map((w) => tr.s[w.a])), median(swings.map((w) => tr.s[w.b] - tr.s[w.a]))),
      moments: { start: t[best.a], hit: t[best.hit], end: t[best.b] },
    },
  };
}

