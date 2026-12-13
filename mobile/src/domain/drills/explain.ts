/**
 * A plain-language walkthrough of a drill demo, built from its AnimSpec: who hits which stroke
 * to where, in order. Returns keys and values only; the UI turns them into words.
 */
import type { AnimSpec, Depth, Kind, Side, Stroke } from './anim';

export type Target =
  | 'oppFh'
  | 'oppBh'
  | 'oppMid'
  | 'oppElbow'
  | 'oppWideFh'
  | 'oppWideBh'
  | 'myFh'
  | 'myBh'
  | 'myMid'
  | 'myElbow'
  | 'myWideFh'
  | 'myWideBh';

export interface ShotStep {
  type: 'shot';
  who: Side;
  stroke: Stroke | 'either';
  kinds: Kind[];
  targets: Target[];
  depths: Depth[];
  /** Several options: picked in turn, or at random. */
  order: 'cycle' | 'random' | null;
}

export interface MoveStep {
  type: 'move';
  dirs: ('fh' | 'bh' | 'center')[];
  depth: 'in' | 'out' | null;
  hop: boolean;
  stroke: Stroke | 'auto' | null;
}

export type Step = ShotStep | MoveStep;

const arr = <T>(v: T | T[]): T[] => (Array.isArray(v) ? v : [v]);
const uniq = <T>(a: T[]): T[] => a.filter((v, i) => a.indexOf(v) === i);

/** Where a ball lands, named from the receiver's point of view (right-handers). */
export function targetOf(by: Side, x: number): Target {
  if (by === 'me') {
    // Opponent's side: their forehand is on my left.
    if (x < 0.1) return 'oppWideFh';
    if (x < 0.36) return 'oppFh';
    if (x < 0.46) return 'oppElbow';
    if (x <= 0.6) return 'oppMid';
    if (x <= 0.9) return 'oppBh';
    return 'oppWideBh';
  }
  if (x > 0.9) return 'myWideFh';
  if (x > 0.64) return 'myFh';
  if (x > 0.54) return 'myElbow';
  if (x >= 0.38) return 'myMid';
  if (x >= 0.1) return 'myBh';
  return 'myWideBh';
}

const DEFAULT_DEPTH: Partial<Record<Kind, Depth>> = { push: 'half', drop: 'short', serve: 'short' };

export function stepsFor(spec: AnimSpec): Step[] {
  if (spec.moves?.length) {
    return spec.moves.map((m) => {
      const xs = arr(m.x);
      const ds = arr(m.d ?? 0);
      const dirs = uniq(xs.map((x) => (x > 0.56 ? 'fh' : x < 0.44 ? 'bh' : 'center') as MoveStep['dirs'][number]));
      const d = Math.max(...ds.map(Math.abs)) === 0 ? null : ds.some((v) => v < 0) ? 'in' : 'out';
      return { type: 'move', dirs, depth: d, hop: !!m.hop, stroke: m.stroke ?? null };
    });
  }
  const shots = spec.shots ?? [];
  return shots.map((s, i) => {
    let stroke: Stroke | 'either';
    if (s.stroke) stroke = s.stroke;
    else {
      // The stroke follows where the previous ball came: my right = forehand, the partner's left.
      const prev = i > 0 ? shots[i - 1] : spec.loop ? shots[shots.length - 1] : null;
      const froms = prev ? arr(prev.to) : [s.by === 'me' ? 0.3 : 0.7];
      const set = uniq(froms.map((x) => (s.by === 'me' ? (x >= 0.5 ? 'fh' : 'bh') : x <= 0.5 ? 'fh' : 'bh') as Stroke));
      stroke = set.length === 1 ? set[0] : 'either';
      if (!prev && arr(s.kind).includes('serve')) stroke = 'fh';
    }
    const kinds = uniq(arr(s.kind));
    const targets = uniq(arr(s.to).map((x) => targetOf(s.by, x)));
    const explicit = s.depth !== undefined;
    const depths = explicit ? uniq(arr(s.depth!)) : uniq(kinds.map((k) => DEFAULT_DEPTH[k]).filter((d): d is Depth => !!d));
    const many = arr(s.to).length > 1 || arr(s.kind).length > 1 || (s.depth !== undefined && arr(s.depth).length > 1);
    return { type: 'shot', who: s.by, stroke, kinds, targets, depths, order: many ? (s.cycle ? 'cycle' : 'random') : null };
  });
}

/** The strokes the player practises (for the "how to hit" tips), most important first. */
export function myKinds(spec: AnimSpec): Kind[] {
  const out: Kind[] = [];
  for (const s of spec.shots ?? []) if (s.by === 'me') for (const k of arr(s.kind)) if (!out.includes(k)) out.push(k);
  return out;
}
