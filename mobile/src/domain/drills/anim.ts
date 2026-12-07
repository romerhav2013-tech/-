/**
 * Animated drill demos: a top-down table where the ball, both players and the strokes move
 * the way the drill is played. Pure TypeScript (no React) so it can be unit-tested.
 *
 * Coordinates are in "table units", always for a right-handed player (the view mirrors
 * them for left-handers):
 *   x: 0 = the player's left sideline … 1 = right sideline
 *   y: 0 = the player's end line … 1 = the opponent's end line (net at 0.5)
 * Values outside 0…1 are off the table (players stand behind their end line).
 */

export type Kind =
  | 'drive'
  | 'counter'
  | 'top'
  | 'loop'
  | 'power'
  | 'block'
  | 'punch'
  | 'push'
  | 'drop'
  | 'chop'
  | 'flick'
  | 'smash'
  | 'lob'
  | 'serve';
export type Depth = 'short' | 'half' | 'long';
export type Stroke = 'fh' | 'bh';
export type Side = 'me' | 'opp';

/** One-of value: a list is picked at random each cycle, or in order when `cycle` is set. */
type OneOf<T> = T | T[];

export interface Shot {
  by: Side;
  /** Where the ball bounces on the other side (x). */
  to: OneOf<number>;
  kind: OneOf<Kind>;
  depth?: OneOf<Depth>;
  /** Force the stroke (otherwise it follows the side of the body the ball is on). */
  stroke?: Stroke;
  /** Walk through the lists in order instead of picking at random. */
  cycle?: boolean;
}

export interface Move {
  x: OneOf<number>;
  /** Distance from the table: 0 = normal, negative = step in, positive = step back. */
  d?: OneOf<number>;
  /** Shadow stroke at the end of the move ('auto' = by side). */
  stroke?: Stroke | 'auto';
  /** Jump in place (rope skipping, split step). */
  hop?: boolean;
  cycle?: boolean;
}

export interface Zone {
  x: number;
  depth: Depth;
}

export interface AnimSpec {
  /** A rally (or a sequence) of shots. */
  shots?: Shot[];
  /** true: the rally repeats without stopping. false: the point ends and restarts. */
  loop?: boolean;
  /** Footwork without a ball. */
  moves?: Move[];
  /** Speed multiplier (1 = normal). */
  tempo?: number;
  /** Extra distance from the table for long balls. */
  meBack?: number;
  oppBack?: number;
  /** Target zones drawn on the opponent's side. */
  zones?: Zone[];
  /** Hop each time the opponent hits (split step). */
  splitStep?: boolean;
  /** Return to the centre between shots. */
  recover?: boolean;
}

export interface Pt {
  x: number;
  y: number;
}

export interface PlayerFrame {
  /** Body centre. */
  x: number;
  y: number;
  /** Racket position. */
  px: number;
  py: number;
  stroke: Stroke;
  /** 0…1, peaks at contact. */
  swing: number;
  /** 0…1, jump height. */
  hop: number;
}

export interface Caption {
  who: Side;
  kind?: Kind;
  stroke?: Stroke;
  depth?: Depth;
}

export interface Frame {
  ball: { x: number; y: number; h: number; opacity: number } | null;
  me: PlayerFrame;
  opp: PlayerFrame | null;
  /** Flight path of the current shot. */
  path: Pt[];
  bounce: Pt | null;
  caption: Caption | null;
  /** Floor markers for footwork drills. */
  markers: Pt[];
}

// ---------------------------------------------------------------------------

const BASE: Record<Kind, number> = {
  serve: 1.5,
  push: 1.25,
  drop: 1.2,
  chop: 1.5,
  lob: 1.9,
  block: 0.9,
  punch: 0.75,
  counter: 0.75,
  drive: 0.95,
  top: 1.0,
  loop: 1.3,
  power: 0.8,
  flick: 0.9,
  smash: 0.7,
};

const PEAK: Record<Kind, number> = {
  serve: 0.12,
  push: 0.22,
  drop: 0.18,
  chop: 0.45,
  lob: 1.1,
  block: 0.22,
  punch: 0.18,
  counter: 0.2,
  drive: 0.32,
  top: 0.45,
  loop: 0.6,
  power: 0.3,
  flick: 0.3,
  smash: 0.12,
};

const DEFAULT_DEPTH: Partial<Record<Kind, Depth>> = { push: 'half', drop: 'short', serve: 'short' };

const STRIKE_H = 0.12;
const MOVE_SEC = 0.9;
const HOP_SEC = 0.45;
const PAUSE_SEC = 0.9;

/** Small deterministic PRNG so the same cycle always looks the same. */
function rand(seed: number): number {
  let t = (seed * 2654435761 + 0x6d2b79f5) >>> 0;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

function pick<T>(v: OneOf<T>, cycleIdx: number, salt: number, inOrder: boolean): T {
  if (!Array.isArray(v)) return v;
  if (v.length === 1) return v[0];
  const i = inOrder ? mod(cycleIdx, v.length) : Math.floor(rand(cycleIdx * 97 + salt * 13 + 7) * v.length);
  return v[i];
}

const mod = (a: number, n: number) => ((a % n) + n) % n;
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const ease = (p: number) => (p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2);
const lerp = (a: number, b: number, p: number) => a + (b - a) * p;

function strikeY(side: Side, incoming: Depth, back: number): number {
  const mine = incoming === 'short' ? 0.13 : incoming === 'half' ? -0.01 - back * 0.5 : -0.07 - back;
  return side === 'me' ? mine : 1 - mine;
}

function bounceY(side: Side, depth: Depth): number {
  const mine = depth === 'short' ? 0.3 : depth === 'half' ? 0.17 : 0.07;
  return side === 'me' ? mine : 1 - mine;
}

/** Racket offset from the body: forehand on the racket side, backhand slightly across. */
function bodyX(side: Side, racketX: number, stroke: Stroke): number {
  const off = stroke === 'fh' ? 0.08 : -0.04;
  return side === 'me' ? racketX - off : racketX + off;
}

function autoStroke(side: Side, x: number): Stroke {
  return side === 'me' ? (x >= 0.5 ? 'fh' : 'bh') : x <= 0.5 ? 'fh' : 'bh';
}

// ---------------------------------------------------------------------------

interface Resolved {
  by: Side;
  from: number;
  fromY: number;
  to: number;
  kind: Kind;
  depth: Depth;
  stroke: Stroke;
  t0: number;
  dur: number;
}

interface Key {
  t: number;
  x: number;
  y: number;
  stroke: Stroke;
  strike: boolean;
  hop?: boolean;
}

/** Slot lengths do not depend on random picks, so cycles always line up. */
function slotDur(s: Shot, tempo: number) {
  const kinds = Array.isArray(s.kind) ? s.kind : [s.kind];
  return Math.max(...kinds.map((k) => BASE[k])) / tempo;
}

export function cycleLength(spec: AnimSpec): number {
  const tempo = spec.tempo ?? 1;
  if (spec.moves?.length) return spec.moves.reduce((a, m) => a + (m.hop ? HOP_SEC : MOVE_SEC) / tempo, 0);
  const shots = spec.shots ?? [];
  const sum = shots.reduce((a, s) => a + slotDur(s, tempo), 0);
  return spec.loop ? sum : sum + PAUSE_SEC;
}

function resolveCycle(spec: AnimSpec, idx: number): Resolved[] {
  const shots = spec.shots ?? [];
  const tempo = spec.tempo ?? 1;
  const C = cycleLength(spec);
  const picks = shots.map((s, i) => ({
    to: pick(s.to, idx, i * 3 + 1, !!s.cycle),
    kind: pick(s.kind, idx, i * 3 + 2, !!s.cycle),
    depth: pick(s.depth ?? DEFAULT_DEPTH[pick(s.kind, idx, i * 3 + 2, !!s.cycle)] ?? 'long', idx, i * 3 + 3, !!s.cycle),
  }));

  // Where does the first hitter stand?
  let from: number;
  let incoming: Depth;
  if (spec.loop && shots.length) {
    const prev = resolveLast(spec, idx - 1);
    from = prev.to;
    incoming = prev.depth;
  } else {
    const first = shots[0];
    const firstKind = picks[0]?.kind;
    if (firstKind === 'serve') from = first.by === 'me' ? (first.stroke === 'bh' ? 0.5 : 0.3) : 0.7;
    else from = 0.5;
    incoming = 'long';
  }

  const out: Resolved[] = [];
  let t = idx * C;
  shots.forEach((s, i) => {
    const p = picks[i];
    const back = s.by === 'me' ? spec.meBack ?? 0 : spec.oppBack ?? 0;
    const fromY = p.kind === 'serve' ? strikeY(s.by, 'long', 0) : strikeY(s.by, incoming, back);
    const stroke = s.stroke ?? autoStroke(s.by, from);
    const dur = slotDur(s, tempo);
    out.push({ by: s.by, from, fromY, to: p.to, kind: p.kind, depth: p.depth, stroke, t0: t, dur });
    t += dur;
    from = p.to;
    incoming = p.depth;
  });
  return out;
}

/** The last shot of a cycle (only its landing spot), without recursing further back. */
function resolveLast(spec: AnimSpec, idx: number) {
  const shots = spec.shots ?? [];
  const i = shots.length - 1;
  const s = shots[i];
  const kind = pick(s.kind, idx, i * 3 + 2, !!s.cycle);
  return {
    to: pick(s.to, idx, i * 3 + 1, !!s.cycle),
    depth: pick(s.depth ?? DEFAULT_DEPTH[kind] ?? 'long', idx, i * 3 + 3, !!s.cycle),
  };
}

/** Points of a shot's flight: strike → (own bounce for serves) → bounce → where it is met. */
function flight(r: Resolved, spec: AnimSpec, dead: boolean): { pts: Pt[]; hs: number[]; peaks: number[]; fr: number[] } {
  const recv: Side = r.by === 'me' ? 'opp' : 'me';
  const back = recv === 'me' ? spec.meBack ?? 0 : spec.oppBack ?? 0;
  const S = { x: r.from, y: r.fromY };
  const B = { x: r.to, y: bounceY(recv, r.depth) };
  let R: Pt = { x: r.to, y: strikeY(recv, r.depth, back) };
  let endH = STRIKE_H;
  if (dead) {
    // Nobody returns it: a short ball bounces again on the table, a long one drops off the end.
    const dir = recv === 'me' ? -1 : 1;
    R = r.depth === 'short' ? { x: r.to + (r.to - r.from) * 0.15, y: B.y + dir * 0.13 } : { x: r.to + (r.to - r.from) * 0.3, y: B.y + dir * 0.32 };
    endH = 0;
  }
  const startH = r.kind === 'smash' ? 0.75 : r.kind === 'serve' ? 0.3 : STRIKE_H;
  const peak = PEAK[r.kind];
  if (r.kind === 'serve') {
    const own = { x: lerp(r.from, r.to, 0.3), y: bounceY(r.by, 'half') + (r.by === 'me' ? 0.06 : -0.06) };
    return { pts: [S, own, B, R], hs: [startH, 0, 0, endH], peaks: [0.04, peak, peak * 0.6], fr: [0.3, 0.37, 0.33] };
  }
  return { pts: [S, B, R], hs: [startH, 0, endH], peaks: [peak, peak * 0.55], fr: [0.55, 0.45] };
}

function ballAt(f: ReturnType<typeof flight>, p: number) {
  let acc = 0;
  for (let i = 0; i < f.fr.length; i++) {
    const seg = f.fr[i];
    if (p <= acc + seg || i === f.fr.length - 1) {
      const q = clamp01((p - acc) / seg);
      const a = f.pts[i];
      const b = f.pts[i + 1];
      const h = f.hs[i] * (1 - q) + f.hs[i + 1] * q + f.peaks[i] * 4 * q * (1 - q);
      return { x: lerp(a.x, b.x, q), y: lerp(a.y, b.y, q), h };
    }
    acc += seg;
  }
  const last = f.pts[f.pts.length - 1];
  return { x: last.x, y: last.y, h: 0 };
}

function keysFor(side: Side, cycles: Resolved[][], spec: AnimSpec): Key[] {
  const keys: Key[] = [];
  for (const cyc of cycles) {
    cyc.forEach((r) => {
      if (r.by === side) keys.push({ t: r.t0, x: r.from, y: r.fromY, stroke: r.stroke, strike: true });
    });
    // Between points both players go back to their ready position.
    if (!spec.loop && cyc.length) {
      const last = cyc[cyc.length - 1];
      const end = last.t0 + last.dur + PAUSE_SEC * 0.6;
      keys.push({ t: end, x: 0.5, y: side === 'me' ? -0.08 : 1.08, stroke: side === 'me' ? 'fh' : 'fh', strike: false });
    }
  }
  keys.sort((a, b) => a.t - b.t);
  if (spec.recover) {
    const extra: Key[] = [];
    for (let i = 0; i < keys.length - 1; i++) {
      if (keys[i].strike && keys[i + 1].strike) {
        extra.push({ t: lerp(keys[i].t, keys[i + 1].t, 0.45), x: 0.5, y: keys[i].y, stroke: keys[i].stroke, strike: false });
      }
    }
    keys.push(...extra);
    keys.sort((a, b) => a.t - b.t);
  }
  return keys;
}

function playerAt(side: Side, keys: Key[], t: number, hopTimes: number[]): PlayerFrame {
  const home: PlayerFrame = {
    x: 0.5,
    y: side === 'me' ? -0.11 : 1.11,
    px: 0.58,
    py: side === 'me' ? -0.08 : 1.08,
    stroke: 'fh',
    swing: 0,
    hop: 0,
  };
  if (!keys.length) return home;
  let i = keys.findIndex((k) => k.t > t);
  if (i === -1) i = keys.length;
  const a = keys[Math.max(0, i - 1)];
  const b = keys[Math.min(keys.length - 1, i)];
  const span = b.t - a.t;
  const p = span > 0 ? ease(clamp01((t - a.t - span * 0.2) / (span * 0.7))) : 0;
  const rx = lerp(a.x, b.x, p);
  const ry = lerp(a.y, b.y, p);
  const stroke = p < 0.5 ? a.stroke : b.stroke;
  const bx = lerp(bodyX(side, a.x, a.stroke), bodyX(side, b.x, b.stroke), p);
  const dir = side === 'me' ? -1 : 1;
  let swing = 0;
  for (const k of [a, b]) if (k.strike) swing = Math.max(swing, 1 - Math.abs(t - k.t) / 0.2);
  let hop = 0;
  for (const h of hopTimes) hop = Math.max(hop, 1 - Math.abs(t - h) / 0.16);
  return { x: bx, y: ry + dir * 0.035, px: rx, py: ry, stroke, swing: clamp01(swing), hop: clamp01(hop) };
}

function moveFrame(spec: AnimSpec, t: number): Frame {
  const moves = spec.moves ?? [];
  const tempo = spec.tempo ?? 1;
  const C = cycleLength(spec);
  const idx = Math.floor(t / C);
  const keys: Key[] = [];
  const hops: number[] = [];
  let markers: Pt[] = [];
  let caption: Caption | null = null;
  for (const c of [idx - 1, idx, idx + 1]) {
    let tt = c * C;
    moves.forEach((m, i) => {
      const dur = (m.hop ? HOP_SEC : MOVE_SEC) / tempo;
      const x = pick(m.x, c, i * 2 + 1, !!m.cycle);
      const d = pick(m.d ?? 0, c, i * 2 + 2, !!m.cycle);
      const y = -0.08 - d;
      const stroke: Stroke = m.stroke && m.stroke !== 'auto' ? m.stroke : autoStroke('me', x);
      const at = tt + dur * 0.65;
      keys.push({ t: at, x, y, stroke, strike: !!m.stroke });
      if (m.hop) hops.push(tt + dur * 0.5);
      if (c === idx) {
        markers.push({ x, y });
        if (t >= tt && t < tt + dur) caption = { who: 'me', stroke: m.stroke ? stroke : undefined };
      }
      tt += dur;
    });
  }
  keys.sort((a, b) => a.t - b.t);
  markers = markers.filter((m, i) => markers.findIndex((n) => Math.abs(n.x - m.x) < 0.01 && Math.abs(n.y - m.y) < 0.01) === i);
  return { ball: null, me: playerAt('me', keys, t, hops), opp: null, path: [], bounce: null, caption, markers };
}

/** Everything needed to draw the demo at time `t` (seconds). */
export function frameAt(spec: AnimSpec, t: number): Frame {
  if (spec.moves?.length) return moveFrame(spec, t);
  const shots = spec.shots ?? [];
  const C = cycleLength(spec);
  const idx = Math.floor(t / C);
  const cycles = [idx - 1, idx, idx + 1].map((c) => resolveCycle(spec, c));
  const cur = cycles[1];

  const oppHits = cycles.flat().filter((r) => r.by === 'opp').map((r) => r.t0);
  const me = playerAt('me', keysFor('me', cycles, spec), t, spec.splitStep ? oppHits : []);
  // Serve-only drills are practised alone: no opponent on the far side.
  const opp = shots.some((s) => s.by === 'opp') ? playerAt('opp', keysFor('opp', cycles, spec), t, []) : null;

  const r = cur.find((s) => t >= s.t0 && t < s.t0 + s.dur);
  if (!r || !shots.length) return { ball: null, me, opp, path: [], bounce: null, caption: null, markers: [] };

  const dead = !spec.loop && r === cur[cur.length - 1];
  const f = flight(r, spec, dead);
  const p = (t - r.t0) / r.dur;
  const b = ballAt(f, p);
  const opacity = dead ? clamp01((1 - p) * 4) : 1;
  return {
    ball: { ...b, opacity },
    me,
    opp,
    path: f.pts,
    bounce: f.pts[f.pts.length - 2],
    caption: { who: r.by, kind: r.kind, stroke: r.stroke, depth: r.depth },
    markers: [],
  };
}

// --- Helpers used by the drill specs ----------------------------------------

/** Lateral spots on the player's own side (right-handed). */
export const F = 0.75;
export const B = 0.25;
export const M = 0.5;
export const E = 0.58;
export const WF = 0.93;
export const WB = 0.07;
/** Spots on the opponent's side, named from the opponent's point of view. */
export const oF = 0.25;
export const oB = 0.75;
export const oM = 0.5;
export const oE = 0.42;
export const oWF = 0.07;
export const oWB = 0.93;

type ShotOpts = { d?: OneOf<Depth>; s?: Stroke; cycle?: boolean };
export const me = (to: OneOf<number>, kind: OneOf<Kind>, o: ShotOpts = {}): Shot => ({ by: 'me', to, kind, depth: o.d, stroke: o.s, cycle: o.cycle });
export const op = (to: OneOf<number>, kind: OneOf<Kind>, o: ShotOpts = {}): Shot => ({ by: 'opp', to, kind, depth: o.d, stroke: o.s, cycle: o.cycle });
export const rally = (shots: Shot[], extra: Omit<AnimSpec, 'shots' | 'loop'> = {}): AnimSpec => ({ shots, loop: true, ...extra });
export const point = (shots: Shot[], extra: Omit<AnimSpec, 'shots' | 'loop'> = {}): AnimSpec => ({ shots, loop: false, ...extra });
export const footwork = (moves: Move[], extra: Omit<AnimSpec, 'moves'> = {}): AnimSpec => ({ moves, ...extra });
