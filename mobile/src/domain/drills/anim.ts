/**
 * Animated drill demos: where the ball, both players and their strokes are at any moment,
 * the way the drill is played. Pure TypeScript (no React) so it can be unit-tested; the 3D
 * figures and cameras are in rig.ts.
 *
 * Positions are in "table units", always for a right-handed player (the view mirrors
 * them for left-handers):
 *   x: 0 = the player's left sideline … 1 = right sideline
 *   y: 0 = the player's end line … 1 = the opponent's end line (net at 0.5)
 * Values outside 0…1 are off the table (players stand behind their end line).
 * Heights are in metres above the playing surface (negative = below it, off the table).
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

/** A point in table units with a height in metres above the playing surface. */
export interface Pt3 extends Pt {
  h: number;
}

/** A moment when a player's racket meets the ball (or a shadow stroke without a ball). */
export interface Strike {
  t: number;
  /** Contact point (table units) and height above the table (m). */
  x: number;
  y: number;
  h: number;
  stroke: Stroke;
  kind: Kind;
}

export interface PlayerFrame {
  /** Body centre on the floor (table units). */
  x: number;
  y: number;
  stroke: Stroke;
  /** 0…1, peaks at contact. */
  swing: number;
  /** 0…1, jump height. */
  hop: number;
  /** The last stroke (t <= now) and the next one (t > now), so the rig can swing the arm. */
  prev: Strike | null;
  next: Strike | null;
}

export interface Caption {
  who: Side;
  kind?: Kind;
  stroke?: Stroke;
  depth?: Depth;
}

export interface Frame {
  ball: (Pt3 & { opacity: number }) | null;
  /** The ball is still in the server's hand or in the toss. */
  toss: boolean;
  me: PlayerFrame;
  opp: PlayerFrame | null;
  /** Key points of the current shot: strike → (own bounce) → bounce → where it is met. */
  path: Pt[];
  /** The whole flight of the current shot, for drawing. */
  arc: Pt3[];
  bounce: Pt | null;
  /** Bounces of the current shot and when they happen. */
  bounces: (Pt & { t: number })[];
  caption: Caption | null;
  /** Floor markers for footwork drills. */
  markers: Pt[];
  /** 0…1 how close each player is to the moment of contact (for slow motion). */
  contact: { me: number; opp: number };
}

// ---------------------------------------------------------------------------
// Real sizes (metres).

export const TABLE_W = 1.525;
export const TABLE_L = 2.74;
export const TABLE_H = 0.76;
export const NET_H = 0.1525;

/**
 * Where the racket meets the ball relative to the body (metres): `side` towards the racket
 * hand, `fwd` in front of the body. Forehand is out to the side, backhand in front.
 */
export function reach(stroke: Stroke, kind: Kind): { side: number; fwd: number } {
  if (kind === 'serve') return stroke === 'fh' ? { side: 0.1, fwd: 0.32 } : { side: -0.02, fwd: 0.34 };
  return stroke === 'fh' ? { side: 0.42, fwd: 0.3 } : { side: -0.06, fwd: 0.4 };
}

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

/** Highest point of the flight towards the bounce (m above the table, before the net check). */
const PEAK: Record<Kind, number> = {
  serve: 0.22,
  push: 0.14,
  drop: 0.1,
  chop: 0.35,
  lob: 2.2,
  block: 0.16,
  punch: 0.14,
  counter: 0.15,
  drive: 0.24,
  top: 0.32,
  loop: 0.55,
  power: 0.2,
  flick: 0.2,
  smash: 0.05,
};

/** Height above the table where each stroke meets the ball (m). */
const CONTACT_H: Record<Kind, number> = {
  serve: 0.12,
  push: 0.1,
  drop: 0.08,
  chop: 0,
  lob: 0.1,
  block: 0.2,
  punch: 0.2,
  counter: 0.2,
  drive: 0.22,
  top: 0.18,
  loop: 0.05,
  power: 0.25,
  flick: 0.12,
  smash: 0.6,
};

/** A high ball is hit high: a smash near the top of the bounce, other strokes as it comes down. */
export function contactH(kind: Kind, incoming?: Kind): number {
  if (incoming === 'lob' && kind !== 'lob') return kind === 'smash' ? 1.0 : 0.6;
  return CONTACT_H[kind];
}

const DEFAULT_DEPTH: Partial<Record<Kind, Depth>> = { push: 'half', drop: 'short', serve: 'short' };

/** The ball passes at least this high over the net (net 15.25 cm + the drawn ball). */
export const NET_CLEAR = 0.22;
const MOVE_SEC = 0.9;
const HOP_SEC = 0.45;
const PAUSE_SEC = 1.2;
/** The server holds the ball, then tosses it up. */
export const TOSS_SEC = 0.95;
export const TOSS_UP = 0.75;
const TOSS_PEAK = 0.42;
/** Height of the open palm before the toss (just above the playing surface, as the rules ask). */
export const PALM_H = 0.03;
/** Seconds either side of contact that count as "the hit" (slow motion). */
export const HIT_WINDOW = 0.2;
/** Shadow strokes in footwork drills are played at this height. */
const SHADOW_H = 0.22;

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
const other = (s: Side): Side => (s === 'me' ? 'opp' : 'me');

function strikeY(side: Side, incoming: Depth, back: number): number {
  const mine = incoming === 'short' ? 0.13 : incoming === 'half' ? -0.01 - back * 0.5 : -0.07 - back;
  return side === 'me' ? mine : 1 - mine;
}

function bounceY(side: Side, depth: Depth): number {
  const mine = depth === 'short' ? 0.3 : depth === 'half' ? 0.17 : 0.07;
  return side === 'me' ? mine : 1 - mine;
}

/** Body position (floor, table units) for a racket at (x, y). */
function bodyFor(side: Side, x: number, y: number, stroke: Stroke, kind: Kind): Pt {
  const r = reach(stroke, kind);
  const s = side === 'me' ? 1 : -1;
  return { x: x - (s * r.side) / TABLE_W, y: y - (s * r.fwd) / TABLE_L };
}

/** Ready position between points (the body; a right-hander stands a little to the backhand side). */
function readyBody(side: Side): Pt {
  return side === 'me' ? { x: 0.45, y: -0.2 } : { x: 0.55, y: 1.2 };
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
  /** Contact height of this shot and of the one that answers it (m). */
  h: number;
  endH: number;
  t0: number;
  dur: number;
}

interface Key {
  t: number;
  /** Body position. */
  x: number;
  y: number;
  stroke: Stroke;
  strike: Strike | null;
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

function picksFor(spec: AnimSpec, idx: number) {
  return (spec.shots ?? []).map((s, i) => {
    const kind = pick(s.kind, idx, i * 3 + 2, !!s.cycle);
    return {
      to: pick(s.to, idx, i * 3 + 1, !!s.cycle),
      kind,
      depth: pick(s.depth ?? DEFAULT_DEPTH[kind] ?? 'long', idx, i * 3 + 3, !!s.cycle),
    };
  });
}

function resolveCycle(spec: AnimSpec, idx: number): Resolved[] {
  const shots = spec.shots ?? [];
  const tempo = spec.tempo ?? 1;
  const C = cycleLength(spec);
  const picks = picksFor(spec, idx);
  if (!shots.length) return [];

  // Where does the first hitter stand, and what did they just receive?
  let from: number;
  let incoming: Depth;
  let inKind: Kind | undefined;
  if (spec.loop) {
    const prev = picksFor(spec, idx - 1);
    const last = prev[prev.length - 1];
    from = last.to;
    incoming = last.depth;
    inKind = last.kind;
  } else {
    const first = shots[0];
    if (picks[0].kind === 'serve') from = first.by === 'me' ? (first.stroke === 'bh' ? 0.5 : 0.3) : 0.7;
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
    const h = contactH(p.kind, inKind);
    out.push({ by: s.by, from, fromY, to: p.to, kind: p.kind, depth: p.depth, stroke, h, endH: 0, t0: t, dur });
    t += dur;
    from = p.to;
    incoming = p.depth;
    inKind = p.kind;
  });
  // Each flight ends where the next stroke meets it.
  out.forEach((r, i) => {
    const nextKind = i + 1 < out.length ? out[i + 1].kind : spec.loop ? picksFor(spec, idx + 1)[0].kind : undefined;
    r.endH = nextKind ? contactH(nextKind, r.kind) : 0;
  });
  return out;
}

/** Lowest peak that still takes the ball over the net between a and b. */
function netPeak(a: Pt, b: Pt, ha: number, hb: number): number {
  const q = (0.5 - a.y) / (b.y - a.y);
  if (!(q > 0 && q < 1)) return 0;
  const base = ha * (1 - q) + hb * q;
  return Math.max(0, (NET_CLEAR - base) / (4 * q * (1 - q)));
}

interface Flight {
  pts: Pt[];
  hs: number[];
  peaks: number[];
  fr: number[];
}

/** Points of a shot's flight: strike → (own bounce for serves) → bounce → where it is met. */
function flight(r: Resolved, spec: AnimSpec, dead: boolean): Flight {
  const recv = other(r.by);
  const back = recv === 'me' ? spec.meBack ?? 0 : spec.oppBack ?? 0;
  const S = { x: r.from, y: r.fromY };
  const B = { x: r.to, y: bounceY(recv, r.depth) };
  let R: Pt = { x: r.to, y: strikeY(recv, r.depth, back) };
  let endH = r.endH;
  if (dead) {
    // Nobody returns it: a short ball bounces again on the table, a long one drops off the end.
    const dir = recv === 'me' ? -1 : 1;
    R = r.depth === 'short' ? { x: r.to + (r.to - r.from) * 0.15, y: B.y + dir * 0.13 } : { x: r.to + (r.to - r.from) * 0.3, y: B.y + dir * 0.32 };
    endH = 0;
  }
  if (r.kind === 'serve') {
    const own = { x: lerp(r.from, r.to, 0.3), y: bounceY(r.by, 'half') + (r.by === 'me' ? 0.06 : -0.06) };
    const p2 = Math.max(PEAK.serve, netPeak(own, B, 0, 0));
    return { pts: [S, own, B, R], hs: [r.h, 0, 0, endH], peaks: [0.06, p2, p2 * 0.6], fr: [0.3, 0.37, 0.33] };
  }
  const p1 = Math.max(PEAK[r.kind], netPeak(S, B, r.h, 0));
  const p2 = r.kind === 'smash' ? 0.5 : p1 * 0.55;
  return { pts: [S, B, R], hs: [r.h, 0, endH], peaks: [p1, p2], fr: [0.55, 0.45] };
}

function ballAt(f: Flight, p: number): Pt3 {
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

/** Height of the tossed ball `left` seconds before the server hits it at `contact` (m above the table). */
export function tossH(contact: number, left: number): number {
  if (left >= TOSS_UP) return PALM_H;
  const q = 1 - Math.max(0, left) / TOSS_UP;
  return PALM_H + (contact - PALM_H) * q + TOSS_PEAK * 4 * q * (1 - q);
}

/** The ball in the server's hand and in the toss, `left` seconds before contact. */
function tossAt(r: Resolved, left: number): Pt3 {
  return { x: r.from, y: r.fromY, h: tossH(r.h, left) };
}

function strikeOf(r: Resolved): Strike {
  return { t: r.t0, x: r.from, y: r.fromY, h: r.h, stroke: r.stroke, kind: r.kind };
}

function keysFor(side: Side, cycles: Resolved[][], spec: AnimSpec, idx0: number): Key[] {
  const keys: Key[] = [];
  cycles.forEach((cyc, ci) => {
    cyc.forEach((r) => {
      if (r.by !== side) return;
      const b = bodyFor(side, r.from, r.fromY, r.stroke, r.kind);
      keys.push({ t: r.t0, x: b.x, y: b.y, stroke: r.stroke, strike: strikeOf(r) });
    });
    // Between points both players go back to their ready position (the server to the serve spot).
    if (!spec.loop && cyc.length) {
      const last = cyc[cyc.length - 1];
      const end = last.t0 + last.dur + PAUSE_SEC * 0.5;
      const nextFirst = resolveCycle(spec, idx0 + ci + 1)[0];
      if (nextFirst && nextFirst.by === side && nextFirst.kind === 'serve') {
        const b = bodyFor(side, nextFirst.from, nextFirst.fromY, nextFirst.stroke, nextFirst.kind);
        keys.push({ t: end, x: b.x, y: b.y, stroke: nextFirst.stroke, strike: null });
      } else {
        const b = readyBody(side);
        keys.push({ t: end, x: b.x, y: b.y, stroke: 'fh', strike: null });
      }
    }
  });
  keys.sort((a, b) => a.t - b.t);
  if (spec.recover) {
    const extra: Key[] = [];
    for (let i = 0; i < keys.length - 1; i++) {
      if (keys[i].strike && keys[i + 1].strike) {
        extra.push({ t: lerp(keys[i].t, keys[i + 1].t, 0.45), x: readyBody(side).x, y: keys[i].y, stroke: keys[i].stroke, strike: null });
      }
    }
    keys.push(...extra);
    keys.sort((a, b) => a.t - b.t);
  }
  return keys;
}

function playerAt(side: Side, keys: Key[], t: number, hopTimes: number[]): PlayerFrame {
  const home = readyBody(side);
  const strikes = keys.filter((k) => k.strike).map((k) => k.strike!);
  let prev: Strike | null = null;
  let next: Strike | null = null;
  for (const s of strikes) {
    if (s.t <= t) prev = s;
    else if (!next) next = s;
  }
  let swing = 0;
  for (const s of [prev, next]) if (s) swing = Math.max(swing, 1 - Math.abs(t - s.t) / HIT_WINDOW);
  let hop = 0;
  for (const h of hopTimes) hop = Math.max(hop, 1 - Math.abs(t - h) / 0.16);
  if (!keys.length) return { x: home.x, y: home.y, stroke: 'fh', swing: 0, hop: clamp01(hop), prev, next };

  let i = keys.findIndex((k) => k.t > t);
  if (i === -1) i = keys.length;
  const a = keys[Math.max(0, i - 1)];
  const b = keys[Math.min(keys.length - 1, i)];
  const span = b.t - a.t;
  // Leave after the follow-through, arrive a little before the next contact.
  const p = span > 0 ? ease(clamp01((t - a.t - span * 0.2) / (span * 0.7))) : 0;
  return {
    x: lerp(a.x, b.x, p),
    y: lerp(a.y, b.y, p),
    stroke: p < 0.5 ? a.stroke : b.stroke,
    swing: clamp01(swing),
    hop: clamp01(hop),
    prev,
    next,
  };
}

function contactOf(p: PlayerFrame | null): number {
  return p ? p.swing : 0;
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
      // x / d place the body; a shadow stroke is played from there.
      const body = { x, y: -0.14 - d };
      const stroke: Stroke = m.stroke && m.stroke !== 'auto' ? m.stroke : autoStroke('me', x);
      const at = tt + dur * 0.65;
      let strike: Strike | null = null;
      if (m.stroke) {
        const r = reach(stroke, 'drive');
        strike = { t: at, x: body.x + r.side / TABLE_W, y: body.y + r.fwd / TABLE_L, h: SHADOW_H, stroke, kind: 'drive' };
      }
      keys.push({ t: at, x: body.x, y: body.y, stroke, strike });
      if (m.hop) hops.push(tt + dur * 0.5);
      if (c === idx) {
        markers.push(body);
        if (t >= tt && t < tt + dur) caption = { who: 'me', stroke: m.stroke ? stroke : undefined };
      }
      tt += dur;
    });
  }
  keys.sort((a, b) => a.t - b.t);
  markers = markers.filter((m, i) => markers.findIndex((n) => Math.abs(n.x - m.x) < 0.01 && Math.abs(n.y - m.y) < 0.01) === i);
  const me = playerAt('me', keys, t, hops);
  return {
    ball: null,
    toss: false,
    me,
    opp: null,
    path: [],
    arc: [],
    bounce: null,
    bounces: [],
    caption,
    markers,
    contact: { me: contactOf(me), opp: 0 },
  };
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
  const me = playerAt('me', keysFor('me', cycles, spec, idx - 1), t, spec.splitStep ? oppHits : []);
  // Serve-only drills are practised alone: no opponent on the far side.
  const opp = shots.some((s) => s.by === 'opp') ? playerAt('opp', keysFor('opp', cycles, spec, idx - 1), t, []) : null;
  const contact = { me: contactOf(me), opp: contactOf(opp) };
  const empty = { toss: false, me, opp, path: [], arc: [], bounce: null, bounces: [], caption: null, markers: [], contact };

  const r = cur.find((s) => t >= s.t0 && t < s.t0 + s.dur);
  if (!r) {
    // Between points: the server holds the ball, then tosses it.
    const nxt = cycles[2][0];
    if (!spec.loop && nxt && nxt.kind === 'serve' && nxt.t0 - t <= TOSS_SEC) {
      const left = nxt.t0 - t;
      const b = tossAt(nxt, left);
      return {
        ...empty,
        ball: { ...b, opacity: clamp01((TOSS_SEC - left) / 0.12) },
        toss: true,
        caption: { who: nxt.by, kind: 'serve', stroke: nxt.stroke, depth: nxt.depth },
      };
    }
    return { ...empty, ball: null };
  }

  const dead = !spec.loop && r === cur[cur.length - 1];
  const f = flight(r, spec, dead);
  const p = (t - r.t0) / r.dur;
  const b = ballAt(f, p);
  let opacity = dead ? clamp01((1 - p) * 4) : 1;
  // A point that does not start with a serve: the ball appears on the feeder's racket.
  if (!spec.loop && r === cur[0] && r.kind !== 'serve') opacity = Math.min(opacity, clamp01(p / 0.06));
  const arc: Pt3[] = [];
  for (let i = 0; i <= 28; i++) arc.push(ballAt(f, i / 28));
  const bounces: (Pt & { t: number })[] = [];
  let acc = 0;
  for (let i = 0; i < f.fr.length; i++) {
    acc += f.fr[i];
    if (f.hs[i + 1] === 0 && (i + 1 < f.pts.length - 1 || (dead && r.depth === 'short'))) bounces.push({ ...f.pts[i + 1], t: r.t0 + acc * r.dur });
  }
  return {
    ...empty,
    ball: { ...b, opacity },
    path: f.pts,
    arc,
    bounce: f.pts[f.pts.length - 2],
    bounces,
    caption: { who: r.by, kind: r.kind, stroke: r.stroke, depth: r.depth },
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

/** The first four moments of contact (mine or the partner's), found by sampling the clock. */
export function keyMoments(spec: AnimSpec, count = 4): { t: number; who: 'me' | 'opp' }[] {
  const out: { t: number; who: 'me' | 'opp' }[] = [];
  const step = 0.02;
  let prev = { me: 0, opp: 0 };
  let rising = { me: false, opp: false };
  for (let x = -1; x < 20 && out.length < count; x += step) {
    const c = frameAt(spec, x).contact;
    for (const who of ['me', 'opp'] as const) {
      // a peak: the contact weight stopped rising
      if (rising[who] && c[who] < prev[who] && prev[who] > 0.5) out.push({ t: x - step, who });
      rising = { ...rising, [who]: c[who] > prev[who] };
    }
    prev = c;
  }
  if (out.length === 0) return [0, 0.5, 1, 1.5].map((x) => ({ t: x, who: 'me' as const }));
  return out;
}
