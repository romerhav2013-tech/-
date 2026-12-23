/**
 * 3D drawing of a drill demo: a real-size table, two articulated players with rackets, and the
 * ball, seen through a choice of cameras. Everything is projected to flat 2D primitives here
 * (pure TypeScript, so it is testable); the component only turns them into SVG.
 *
 * World coordinates are metres: X across the table (player's left → right), Y along it
 * (player's end → opponent's end, net at 0), Z up from the floor. The scene is built for a
 * right-handed player; for a left-hander the finished picture is mirrored.
 */
import {
  frameAt,
  HIT_WINDOW,
  NET_H,
  PALM_H,
  reach,
  TABLE_H,
  TABLE_L,
  TABLE_W,
  TOSS_SEC,
  TOSS_UP,
  tossH,
  type AnimSpec,
  type Frame,
  type Kind,
  type PlayerFrame,
  type Side,
  type Strike,
  type Stroke,
  type Zone,
} from './anim';

export type V3 = [number, number, number];
export type P2 = [number, number];

// --- Vector helpers -----------------------------------------------------------

const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mul = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const len = (a: V3) => Math.sqrt(dot(a, a));
const norm = (a: V3): V3 => {
  const l = len(a);
  return l > 1e-9 ? mul(a, 1 / l) : [0, 0, 0];
};
const mix = (a: V3, b: V3, p: number): V3 => [a[0] + (b[0] - a[0]) * p, a[1] + (b[1] - a[1]) * p, a[2] + (b[2] - a[2]) * p];
export const dist3 = (a: V3, b: V3) => len(sub(a, b));
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const ease = (p: number) => (p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2);
const easeIn = (p: number) => p * p;
const easeOut = (p: number) => 1 - (1 - p) * (1 - p);
const UP: V3 = [0, 0, 1];

/** Table units (+ height above the table in metres) → world. */
export function toWorld(x: number, y: number, h: number): V3 {
  return [(x - 0.5) * TABLE_W, (y - 0.5) * TABLE_L, TABLE_H + h];
}
/** A point on the floor. */
const floorAt = (x: number, y: number): V3 => [(x - 0.5) * TABLE_W, (y - 0.5) * TABLE_L, 0];

// --- Cameras --------------------------------------------------------------------

export type ViewId = 'top' | 'side' | 'player' | 'front';
export const VIEWS: ViewId[] = ['top', 'side', 'player', 'front'];

export interface Camera {
  view: ViewId;
  eye: V3;
  f: V3;
  r: V3;
  u: V3;
  focal: number;
  cx: number;
  cy: number;
  W: number;
  H: number;
  mirror: boolean;
}

interface ViewDef {
  eye: V3;
  target: V3;
  fit: V3[];
}

const box = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number): V3[] => {
  const out: V3[] = [];
  for (const x of [x0, x1]) for (const y of [y0, y1]) for (const z of [z0, z1]) out.push([x, y, z]);
  return out;
};

const VIEW_DEFS: Record<ViewId, ViewDef> = {
  // From high above, tilted a little so the players' height and the ball's arc show.
  top: { eye: [0, -3.4, 8], target: [0, -0.1, 0.4], fit: box(-1.0, 1.0, -2.6, 2.55, 0, 1.5) },
  // From the side of the table (a little towards the player), at about chest height.
  side: { eye: [5.0, -1.3, 1.9], target: [0, -0.15, 0.75], fit: box(-0.8, 0.8, -2.55, 2.45, 0, 1.85) },
  // From behind the player, over the shoulder.
  player: {
    eye: [-1.4, -7.6, 4.4],
    target: [0.05, 0.3, 0.75],
    fit: [...box(-1.0, 1.0, -1.37, 2.4, 0, 2.05), ...box(-0.9, 1.0, -2.55, -2.55, 0, 1.8)],
  },
  // From behind the partner: the player faces the camera.
  front: {
    eye: [1.4, 7.6, 4.4],
    target: [-0.05, -0.3, 0.75],
    fit: [...box(-1.0, 1.0, -2.4, 1.37, 0, 2.05), ...box(-1.0, 0.9, 2.5, 2.5, 0, 1.8)],
  },
};

/** Drawing size of each view (SVG units): the top view is tall, the side view wide. */
export const VIEW_SIZE: Record<ViewId, { W: number; H: number }> = {
  top: { W: 360, H: 400 },
  side: { W: 360, H: 250 },
  player: { W: 360, H: 330 },
  front: { W: 360, H: 330 },
};

/** A camera looking from `eye` at `target` with a fixed lens. */
function lookCamera(view: ViewId, eye: V3, target: V3, focal: number, W: number, H: number, mirror: boolean): Camera {
  const f = norm(sub(target, eye));
  const r = norm(cross(f, UP));
  return { view, eye, f, r, u: cross(r, f), focal, cx: W / 2, cy: H * 0.52, W, H, mirror };
}

/**
 * The player's own view: just behind and above their head, following them as they move, so
 * the ball comes towards the viewer and the racket arm meets it in front.
 */
export function playerCamera(f: Frame, W: number, H: number, mirror = false): Camera {
  const b = floorAt(f.me.x, f.me.y);
  return lookCamera('player', [b[0], b[1] - 0.9, 2.05], [b[0] * 0.5, b[1] + 2.4, 0.8], W * 0.62, W, H, mirror);
}

/** The camera for a view at this frame (only the player's view moves). */
export function cameraFor(view: ViewId, f: Frame, fixed: Camera): Camera {
  return view === 'player' ? playerCamera(f, fixed.W, fixed.H, fixed.mirror) : fixed;
}

export function makeCamera(view: ViewId, W: number, H: number, mirror = false, pad = 10): Camera {
  const d = VIEW_DEFS[view];
  const f = norm(sub(d.target, d.eye));
  const r = norm(cross(f, UP));
  const u = cross(r, f);
  let x0 = Infinity;
  let x1 = -Infinity;
  let y0 = Infinity;
  let y1 = -Infinity;
  for (const p of d.fit) {
    const v = sub(p, d.eye);
    const zc = dot(v, f);
    const x = dot(v, r) / zc;
    const y = dot(v, u) / zc;
    x0 = Math.min(x0, x);
    x1 = Math.max(x1, x);
    y0 = Math.min(y0, y);
    y1 = Math.max(y1, y);
  }
  const focal = Math.min((W - 2 * pad) / (x1 - x0), (H - 2 * pad) / (y1 - y0));
  return { view, eye: d.eye, f, r, u, focal, cx: W / 2 - (focal * (x0 + x1)) / 2, cy: H / 2 + (focal * (y0 + y1)) / 2, W, H, mirror };
}

export interface Proj {
  x: number;
  y: number;
  /** Distance along the view direction (larger = further away). */
  d: number;
  /** Pixels per metre at that distance. */
  s: number;
}

export function project(cam: Camera, p: V3): Proj {
  const v = sub(p, cam.eye);
  const zc = Math.max(0.05, dot(v, cam.f));
  const sx = cam.cx + (cam.focal * dot(v, cam.r)) / zc;
  return { x: cam.mirror ? cam.W - sx : sx, y: cam.cy - (cam.focal * dot(v, cam.u)) / zc, d: zc, s: cam.focal / zc };
}

const xy = (cam: Camera, p: V3): P2 => {
  const q = project(cam, p);
  return [q.x, q.y];
};

/** Is `p` hidden under the table top as seen from the camera? (All cameras are above the table.) */
export function underTable(cam: Camera, p: V3): boolean {
  if (p[2] >= TABLE_H - 0.005) return false;
  const e = cam.eye;
  const s = (e[2] - TABLE_H) / (e[2] - p[2]);
  const hx = e[0] + (p[0] - e[0]) * s;
  const hy = e[1] + (p[1] - e[1]) * s;
  return Math.abs(hx) <= TABLE_W / 2 && Math.abs(hy) <= TABLE_L / 2;
}

const NET_HALF = TABLE_W / 2 + 0.1525;

/** Is `p` behind the net as seen from the camera? */
export function behindNet(cam: Camera, p: V3): boolean {
  const e = cam.eye;
  if (Math.sign(e[1]) === Math.sign(p[1]) || p[1] === 0) return false;
  const s = e[1] / (e[1] - p[1]);
  const hx = e[0] + (p[0] - e[0]) * s;
  const hz = e[2] + (p[2] - e[2]) * s;
  return Math.abs(hx) <= NET_HALF && hz >= TABLE_H && hz <= TABLE_H + NET_H;
}

// --- Strokes ----------------------------------------------------------------------

/**
 * Racket path of a right-hander's forehand, relative to the contact point, in the body's frame
 * [right, forward, up] (m): where the backswing starts and where the follow-through ends.
 * `tilt` is the racket face angle (deg, + = open / facing up). `yaw` turns the shoulders
 * (rad, + = to the left) at the end of the backswing and of the follow-through.
 */
interface SwingDef {
  back: V3;
  follow: V3;
  tilt: number;
  yawB: number;
  yawF: number;
}

const SWING: Record<Kind, SwingDef> = {
  drive: { back: [0.18, -0.32, -0.1], follow: [-0.38, 0.12, 0.32], tilt: -15, yawB: -0.55, yawF: 0.4 },
  counter: { back: [0.1, -0.2, -0.04], follow: [-0.28, 0.1, 0.22], tilt: -15, yawB: -0.35, yawF: 0.3 },
  top: { back: [0.16, -0.3, -0.32], follow: [-0.34, 0.1, 0.45], tilt: -35, yawB: -0.6, yawF: 0.45 },
  loop: { back: [0.2, -0.32, -0.5], follow: [-0.3, 0.05, 0.62], tilt: -45, yawB: -0.65, yawF: 0.4 },
  power: { back: [0.26, -0.42, -0.25], follow: [-0.5, 0.12, 0.42], tilt: -25, yawB: -0.8, yawF: 0.6 },
  block: { back: [0.03, -0.07, 0.02], follow: [-0.04, 0.08, 0.01], tilt: -20, yawB: -0.1, yawF: 0.05 },
  punch: { back: [0.06, -0.16, 0], follow: [-0.12, 0.18, 0.06], tilt: -5, yawB: -0.2, yawF: 0.15 },
  push: { back: [0.04, -0.14, 0.12], follow: [-0.04, 0.22, -0.06], tilt: 50, yawB: -0.1, yawF: 0.05 },
  drop: { back: [0.02, -0.07, 0.05], follow: [0, 0.06, -0.02], tilt: 45, yawB: -0.05, yawF: 0 },
  chop: { back: [0.08, -0.12, 0.48], follow: [-0.06, 0.26, -0.34], tilt: 55, yawB: -0.45, yawF: 0.2 },
  flick: { back: [0.02, -0.1, -0.07], follow: [-0.14, 0.16, 0.18], tilt: -10, yawB: -0.15, yawF: 0.15 },
  smash: { back: [0.24, -0.36, 0.28], follow: [-0.48, 0.2, -0.5], tilt: -15, yawB: -0.75, yawF: 0.6 },
  lob: { back: [0.14, -0.22, -0.32], follow: [-0.2, 0.1, 0.7], tilt: 10, yawB: -0.45, yawF: 0.35 },
  serve: { back: [0.22, -0.18, 0.16], follow: [-0.32, 0.18, -0.02], tilt: 60, yawB: -0.4, yawF: 0.2 },
};

/** The swing for a stroke: the backhand mirrors the forehand towards the body, a little shorter. */
function swingFor(stroke: Stroke, kind: Kind): SwingDef {
  const s = SWING[kind];
  if (stroke === 'fh') return s;
  const m = (v: V3): V3 => [-v[0] * 0.8, v[1] * 0.85, v[2]];
  return { back: m(s.back), follow: m(s.follow), tilt: s.tilt, yawB: -s.yawB * 0.5, yawF: -s.yawF * 0.5 };
}

/** Racket in front of the body between strokes [right, forward, up]. */
const READY: V3 = [0.14, 0.36, 1.0];
/** Free hand between strokes. */
const FREE_READY: V3 = [-0.24, 0.26, 1.0];

/** Phase lengths (s): ready→backswing, backswing→contact, contact→follow-through, back to ready. */
const TP = 0.35;
const TB = 0.33;
const TF = 0.3;
const TR = 0.4;
const T_ALL = TP + TB + TF + TR;

function contactLocal(s: Strike): V3 {
  const r = reach(s.stroke, s.kind);
  return [r.side, r.fwd, TABLE_H + s.h];
}

/** Interpolate around the body's vertical axis, so the racket travels on an arc. */
function arc(a: V3, b: V3, p: number): V3 {
  const ra = Math.hypot(a[0], a[1]);
  const rb = Math.hypot(b[0], b[1]);
  const pa = Math.atan2(a[1], a[0]);
  let pb = Math.atan2(b[1], b[0]);
  if (pb - pa > Math.PI) pb -= 2 * Math.PI;
  if (pa - pb > Math.PI) pb += 2 * Math.PI;
  const r = ra + (rb - ra) * p;
  const ph = pa + (pb - pa) * p;
  return [r * Math.cos(ph), r * Math.sin(ph), a[2] + (b[2] - a[2]) * p];
}

interface ArmState {
  /** Racket centre, body frame. */
  pos: V3;
  /** Shoulder turn (rad). */
  yaw: number;
  /** Racket face angle (deg). */
  tilt: number;
  stroke: Stroke;
  /** 0…1 how far into a stroke (for crouching). */
  effort: number;
  /** Lowest contact height around now (m from the floor). */
  low: number;
}

function armAt(pf: PlayerFrame, t: number): ArmState {
  const { prev: P, next: N } = pf;
  let pos = READY;
  let yaw = 0;
  let tilt = 0;
  let stroke: Stroke = N?.stroke ?? P?.stroke ?? 'fh';
  let effort = 0;
  let low = 2;
  const gap = P && N ? N.t - P.t : Infinity;
  const k = Math.min(1, gap / (T_ALL + 0.05));
  if (P) {
    const dt = t - P.t;
    const sw = swingFor(P.stroke, P.kind);
    const c = contactLocal(P);
    const fol = add(c, sw.follow);
    if (dt < TF * k) {
      const q = easeOut(dt / (TF * k));
      pos = arc(c, fol, q);
      yaw = sw.yawF * q;
      tilt = sw.tilt;
      stroke = P.stroke;
    } else if (dt < (TF + TR) * k) {
      const q = ease((dt - TF * k) / (TR * k));
      pos = arc(fol, READY, q);
      yaw = sw.yawF * (1 - q);
      tilt = sw.tilt * (1 - q);
      stroke = P.stroke;
    }
    const w = clamp01(1 - dt / 0.6);
    effort = Math.max(effort, w);
    if (w > 0) low = Math.min(low, c[2]);
  }
  if (N) {
    const dt = N.t - t;
    const sw = swingFor(N.stroke, N.kind);
    const c = contactLocal(N);
    const bk = add(c, sw.back);
    if (dt < TB * k) {
      const q = easeIn(1 - dt / (TB * k));
      pos = arc(bk, c, q);
      yaw = sw.yawB * (1 - q);
      tilt = sw.tilt;
      stroke = N.stroke;
    } else if (dt < (TB + TP) * k) {
      const q = ease(1 - (dt - TB * k) / (TP * k));
      pos = arc(READY, bk, q);
      yaw = sw.yawB * q;
      tilt = sw.tilt * q;
      stroke = N.stroke;
    }
    const w = clamp01(1 - dt / 0.6);
    effort = Math.max(effort, w);
    if (w > 0) low = Math.min(low, c[2]);
  }
  return { pos, yaw, tilt, stroke, effort, low };
}

// --- Figure -------------------------------------------------------------------------

export interface Pose {
  side: Side;
  feet: [V3, V3];
  knees: [V3, V3];
  hips: [V3, V3];
  pelvis: V3;
  chest: V3;
  shoulders: [V3, V3];
  neck: V3;
  head: V3;
  /** Racket arm (right): elbow, hand; free arm (left): elbow, hand. */
  elbowR: V3;
  handR: V3;
  elbowL: V3;
  handL: V3;
  paddle: { c: V3; n: V3; a: V3; b: V3; red: boolean };
  /** Where the hand was meant to be (to check the arm reaches). */
  handTarget: V3;
  floor: V3;
}

const UPPER = 0.3;
const FORE = 0.3;
const THIGH = 0.46;
const SHIN = 0.46;
export const PADDLE_R = 0.11;
const HANDLE = 0.1;

function ik(S: V3, T: V3, L1: number, L2: number, pole: V3): { e: V3; h: V3 } {
  const d = sub(T, S);
  const dist = len(d);
  const dir = dist > 1e-6 ? mul(d, 1 / dist) : ([0, 0, -1] as V3);
  const D = Math.max(0.05, Math.min(dist, L1 + L2 - 1e-4));
  const a = (L1 * L1 - L2 * L2 + D * D) / (2 * D);
  const b = Math.sqrt(Math.max(0, L1 * L1 - a * a));
  let pp = sub(pole, mul(dir, dot(pole, dir)));
  if (len(pp) < 1e-6) pp = Math.abs(dir[2]) < 0.9 ? cross(dir, UP) : cross(dir, [1, 0, 0]);
  pp = norm(pp);
  return { e: add(add(S, mul(dir, a)), mul(pp, b)), h: add(S, mul(dir, D)) };
}

export function poseAt(side: Side, pf: PlayerFrame, t: number): Pose {
  const F: V3 = side === 'me' ? [0, 1, 0] : [0, -1, 0];
  const R: V3 = side === 'me' ? [1, 0, 0] : [-1, 0, 0];
  const lift = pf.hop * 0.13;
  const floor = floorAt(pf.x, pf.y);
  const O = add(floor, [0, 0, lift]);
  const L = (v: V3): V3 => add(add(add(O, mul(R, v[0])), mul(F, v[1])), mul(UP, v[2]));

  const arm = armAt(pf, t);
  const crouch = 0.06 + arm.effort * Math.max(0, Math.min(0.2, (1.05 - arm.low) * 0.4));
  const yaw = arm.yaw;
  const Ry = add(mul(R, Math.cos(yaw)), mul(F, Math.sin(yaw)));
  const Fy = sub(mul(F, Math.cos(yaw)), mul(R, Math.sin(yaw)));
  const Rh = norm(add(mul(R, Math.cos(yaw * 0.5)), mul(F, Math.sin(yaw * 0.5))));

  const pelvis = add(O, [0, 0, 0.93 - crouch]);
  const hips: [V3, V3] = [add(pelvis, mul(Rh, -0.11)), add(pelvis, mul(Rh, 0.11))];
  const feet: [V3, V3] = [L([-0.27, 0.06, 0.03]), L([0.27, -0.06, 0.03])];
  const kneeL = ik(hips[0], feet[0], THIGH, SHIN, add(F, mul(R, -0.3))).e;
  const kneeR = ik(hips[1], feet[1], THIGH, SHIN, add(F, mul(R, 0.3))).e;
  const chest = add(add(pelvis, mul(F, 0.1 + crouch * 0.5)), [0, 0, 0.44]);
  const shoulders: [V3, V3] = [add(chest, mul(Ry, -0.19)), add(chest, mul(Ry, 0.19))];
  const neck = add(add(chest, mul(F, 0.03)), [0, 0, 0.1]);
  const head = add(add(chest, mul(Fy, 0.06)), [0, 0, 0.24]);

  // Racket: centre on the stroke path, face towards the opponent, tilted open or closed.
  const c = L(arm.pos);
  const tl = (arm.tilt * Math.PI) / 180;
  const n = norm(add(mul(F, Math.cos(tl)), mul(UP, Math.sin(tl))));
  let toSh = sub(shoulders[1], c);
  toSh = sub(toSh, mul(n, dot(toSh, n)));
  const hdir = len(toSh) > 1e-6 ? norm(toSh) : ([0, 0, -1] as V3);
  const handTarget = add(c, mul(hdir, PADDLE_R + HANDLE));
  const pole = arm.stroke === 'fh' ? add(add(mul(R, 0.35), mul(F, -0.25)), [0, 0, -1]) : add(add(mul(R, 0.6), mul(F, 0.2)), [0, 0, -0.6]);
  const armR = ik(shoulders[1], handTarget, UPPER, FORE, pole);
  // If the hand cannot quite reach, the racket goes where the hand is.
  const shift = sub(armR.h, handTarget);
  const pc = add(c, shift);
  const red = arm.stroke === 'fh';

  // Free arm: balances in front of the body; for a serve it holds the ball on an open palm, then tosses it.
  let free = L(FREE_READY);
  const N = pf.next;
  if (N && N.kind === 'serve' && N.t - t <= TOSS_SEC + 0.35) {
    const left = N.t - t;
    const ball = toWorld(N.x, N.y, tossH(N.h, left));
    const palm = add(ball, [0, 0, -0.03]);
    if (left > TOSS_SEC) free = mix(L(FREE_READY), add(toWorld(N.x, N.y, PALM_H), [0, 0, -0.03]), ease(1 - (left - TOSS_SEC) / 0.35));
    else if (left > TOSS_UP * 0.8) free = palm;
    else {
      const q = clamp01((TOSS_UP * 0.8 - left) / 0.3);
      const after = L([-0.2, 0.3, 1.22]);
      const handAt = add(toWorld(N.x, N.y, tossH(N.h, TOSS_UP * 0.8)), [0, 0, -0.03]);
      free = mix(handAt, after, ease(q));
    }
  }
  const armL = ik(shoulders[0], free, UPPER, FORE, add(mul(R, -0.4), [0, 0, -1]));

  return {
    side,
    feet,
    knees: [kneeL, kneeR],
    hips,
    pelvis,
    chest,
    shoulders,
    neck,
    head,
    elbowR: armR.e,
    handR: armR.h,
    elbowL: armL.e,
    handL: armL.h,
    paddle: { c: pc, n, a: hdir, b: norm(cross(n, hdir)), red },
    handTarget,
    floor,
  };
}

// --- Scene primitives -----------------------------------------------------------------

export type Prim =
  | { k: 'line'; a: P2; b: P2; w: number; color: string; op: number; dash?: string; layer: number; d: number }
  | { k: 'poly'; pts: P2[]; fill: string; stroke?: string; sw?: number; op: number; dash?: string; layer: number; d: number }
  | { k: 'path'; pts: P2[]; color: string; w: number; op: number; dash?: string; layer: number; d: number }
  | { k: 'circle'; c: P2; r: number; fill: string; stroke?: string; sw?: number; op: number; layer: number; d: number };

export interface Label {
  x: number;
  y: number;
  text: string;
  color: string;
}

export interface Palette {
  floor: string;
  table: string;
  tableSide: string;
  lines: string;
  leg: string;
  net: string;
  me: string;
  opp: string;
  skin: string;
  /** The partner's skin and both players' hair and socks (defaults if not given). */
  skinOpp?: string;
  hair?: string;
  hairOpp?: string;
  sock?: string;
  shorts: string;
  shoe: string;
  ball: string;
  ballEdge: string;
  shadow: string;
  path: string;
  hit: string;
  zone: string;
}

/**
 * The competition hall at night: a dark floor, the blue table under its lamp, barriers with a
 * blue top line. Used for the drill pictures, the videos and the demo in the app, in both themes,
 * so a drill looks the same everywhere. The player ("me") wears the ball's orange, the partner white.
 */
export const HALL = {
  floor: '#151B2B',
  floorLit: '#24304C',
  wall: '#0C111D',
  barrier: '#1A2440',
  barrierTop: '#2F6BEF',
  me: '#FF7A1A',
  opp: '#E9EDF3',
  mePath: '#FFB46B',
  oppPath: '#B9C6DE',
  labelOpp: '#C9D2E3',
};

export const PALETTE_HALL: Palette = {
  floor: HALL.floor,
  table: '#1F63C6',
  tableSide: '#123D7E',
  lines: '#FFFFFF',
  leg: '#3A4358',
  net: '#05070C',
  me: HALL.me,
  opp: HALL.opp,
  skin: '#E9B48C',
  skinOpp: '#B97C58',
  hair: '#3B2717',
  hairOpp: '#15110F',
  sock: '#FFFFFF',
  shorts: '#0F1420',
  shoe: '#FFFFFF',
  ball: '#FFFFFF',
  ballEdge: '#0E1726',
  shadow: '#000000',
  path: HALL.mePath,
  hit: HALL.me,
  zone: '#FFC94A',
};

/** The app draws the same hall in both themes (it reads like the drill's video). */
export const PALETTE_DARK: Palette = PALETTE_HALL;
export const PALETTE_LIGHT: Palette = PALETTE_HALL;

/** Layers, back to front: floor, under the table, (table), behind the net, (net), the rest. */
export const L_FLOOR = 0;
export const L_UNDER = 1;
export const L_BEHIND_NET = 2;
export const L_FRONT = 3;

function layerOf(cam: Camera, p: V3): number {
  if (underTable(cam, p)) return L_UNDER;
  if (behindNet(cam, p)) return L_BEHIND_NET;
  return L_FRONT;
}

/** A circle lying on a horizontal plane at height z, as a projected polygon. */
function flatCircle(cam: Camera, c: V3, r: number, n = 12): P2[] {
  const pts: P2[] = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    pts.push(xy(cam, [c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r, c[2]]));
  }
  return pts;
}

function segment(cam: Camera, a: V3, b: V3, wMeters: number, color: string, op: number, minPx = 1.2): Prim {
  const m = mix(a, b, 0.5);
  const pm = project(cam, m);
  return { k: 'line', a: xy(cam, a), b: xy(cam, b), w: Math.max(minPx, wMeters * pm.s), color, op, layer: layerOf(cam, m), d: pm.d };
}

/** The table, net and target zones: they never move, so they are built once per camera. */
export function staticScene(cam: Camera, pal: Palette, zones: Zone[] = []): { under: Prim[]; table: Prim[]; net: Prim[] } {
  const hw = TABLE_W / 2;
  const hl = TABLE_L / 2;
  const top = TABLE_H;
  const bot = TABLE_H - 0.03;
  const under: Prim[] = [];
  // Shadow of the table on the floor and its legs.
  under.push({
    k: 'poly',
    pts: [[-hw, -hl], [hw, -hl], [hw, hl], [-hw, hl]].map(([x, y]) => xy(cam, [x * 0.92, y * 0.95, 0])),
    fill: pal.shadow,
    op: 0.22,
    layer: L_FLOOR,
    d: 1e9,
  });
  for (const sx of [-1, 1]) {
    for (const sy of [-1, 1]) {
      under.push(segment(cam, [sx * (hw - 0.12), sy * (hl - 0.3), bot], [sx * (hw - 0.12), sy * (hl - 0.3), 0], 0.05, pal.leg, 1));
    }
  }

  const table: Prim[] = [];
  const SIDE_NORMALS: V3[] = [
    [0, -1, 0],
    [1, 0, 0],
    [0, 1, 0],
    [-1, 0, 0],
  ];
  // Sides of the table top that face the camera.
  const corners: V3[] = [
    [-hw, -hl, 0],
    [hw, -hl, 0],
    [hw, hl, 0],
    [-hw, hl, 0],
  ];
  for (let i = 0; i < 4; i++) {
    const a = corners[i];
    const b = corners[(i + 1) % 4];
    const mid: V3 = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, top];
    const out = SIDE_NORMALS[i];
    if (dot(out, sub(cam.eye, mid)) <= 0) continue;
    table.push({
      k: 'poly',
      pts: [xy(cam, [a[0], a[1], top]), xy(cam, [b[0], b[1], top]), xy(cam, [b[0], b[1], bot]), xy(cam, [a[0], a[1], bot])],
      fill: pal.tableSide,
      op: 1,
      layer: 0,
      d: 0,
    });
  }
  table.push({ k: 'poly', pts: corners.map((c) => xy(cam, [c[0], c[1], top])), fill: pal.table, op: 1, layer: 0, d: 0 });
  // White edge lines (2 cm) and the centre line, drawn a touch thicker so they read on a phone.
  const edgeW = (p: V3) => Math.max(1, 0.025 * project(cam, p).s);
  for (let i = 0; i < 4; i++) {
    const a: V3 = [corners[i][0], corners[i][1], top];
    const b: V3 = [corners[(i + 1) % 4][0], corners[(i + 1) % 4][1], top];
    table.push({ k: 'line', a: xy(cam, a), b: xy(cam, b), w: edgeW(mix(a, b, 0.5)), color: pal.lines, op: 0.95, layer: 0, d: 0 });
  }
  table.push({ k: 'line', a: xy(cam, [0, -hl, top]), b: xy(cam, [0, hl, top]), w: Math.max(0.7, edgeW([0, 0, top]) * 0.5), color: pal.lines, op: 0.7, layer: 0, d: 0 });
  // Target zones on the opponent's side.
  for (const z of zones) {
    const zy = z.depth === 'short' ? 0.7 : z.depth === 'half' ? 0.83 : 0.93;
    const c = toWorld(z.x, zy, 0.002);
    const w = 0.22;
    const h = 0.3;
    table.push({
      k: 'poly',
      pts: [
        [c[0] - w / 2, c[1] - h / 2],
        [c[0] + w / 2, c[1] - h / 2],
        [c[0] + w / 2, c[1] + h / 2],
        [c[0] - w / 2, c[1] + h / 2],
      ].map(([x, y]) => xy(cam, [x, y, c[2]])),
      fill: pal.zone,
      stroke: pal.zone,
      sw: 1.5,
      dash: '5 3',
      op: 0.35,
      layer: 0,
      d: 0,
    });
  }

  const net: Prim[] = [];
  const nb = TABLE_H;
  const nt = TABLE_H + NET_H;
  net.push({
    k: 'poly',
    pts: [xy(cam, [-NET_HALF, 0, nb]), xy(cam, [NET_HALF, 0, nb]), xy(cam, [NET_HALF, 0, nt]), xy(cam, [-NET_HALF, 0, nt])],
    fill: pal.net,
    op: 0.45,
    layer: 0,
    d: 0,
  });
  net.push(segment(cam, [-NET_HALF, 0, nt], [NET_HALF, 0, nt], 0.02, pal.lines, 0.95));
  for (const sx of [-1, 1]) net.push(segment(cam, [sx * NET_HALF, 0, nb - 0.02], [sx * NET_HALF, 0, nt + 0.01], 0.025, '#94A3B8', 1));
  return { under, table, net };
}

/** A darker or lighter shade of a #RRGGBB colour (k < 1 darker). */
function shade(hex: string, k: number): string {
  const m = /^#([0-9a-f]{6})$/i.exec(hex);
  if (!m) return hex;
  const n = parseInt(m[1], 16);
  return (
    '#' +
    [(n >> 16) & 255, (n >> 8) & 255, n & 255]
      .map((v) => Math.round(Math.max(0, Math.min(255, v * k))).toString(16).padStart(2, '0'))
      .join('')
  );
}

/** Convex hull of 2D points (monotone chain). */
function hull(pts: P2[]): P2[] {
  const p = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  if (p.length < 3) return p;
  const cr = (o: P2, a: P2, b: P2) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo: P2[] = [];
  for (const q of p) {
    while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop();
    lo.push(q);
  }
  const hi: P2[] = [];
  for (let i = p.length - 1; i >= 0; i--) {
    const q = p[i];
    while (hi.length >= 2 && cr(hi[hi.length - 2], hi[hi.length - 1], q) <= 0) hi.pop();
    hi.push(q);
  }
  return lo.slice(0, -1).concat(hi.slice(0, -1));
}

/** A horizontal-ish ellipse around the body at c, spanned by r (sideways) and f (front). */
function ring(c: V3, r: V3, f: V3, rx: number, ry: number, n = 10): V3[] {
  const out: V3[] = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    out.push(add(c, add(mul(r, Math.cos(a) * rx), mul(f, Math.sin(a) * ry))));
  }
  return out;
}

/** A tapered limb from a to b (widths in metres), rounded at both ends, as one outline. */
function limb(cam: Camera, a: V3, b: V3, wa: number, wb: number, color: string, op: number, dBias = 0): Prim {
  const pa = project(cam, a);
  const pb = project(cam, b);
  const ra = Math.max(1.6, wa * pa.s) / 2;
  const rb = Math.max(1.6, wb * pb.s) / 2;
  const ang = Math.atan2(pb.y - pa.y, pb.x - pa.x);
  const pts: P2[] = [];
  const N = 6;
  for (let i = 0; i <= N; i++) {
    const th = ang + Math.PI / 2 - (i / N) * Math.PI;
    pts.push([pb.x + Math.cos(th) * rb, pb.y + Math.sin(th) * rb]);
  }
  for (let i = 0; i <= N; i++) {
    const th = ang - Math.PI / 2 - (i / N) * Math.PI;
    pts.push([pa.x + Math.cos(th) * ra, pa.y + Math.sin(th) * ra]);
  }
  const m = mix(a, b, 0.5);
  return { k: 'poly', pts, fill: color, op, layer: layerOf(cam, m), d: project(cam, m).d + dBias };
}

/**
 * A player drawn as a person: torso with volume, tapered arms and legs, a short-sleeved shirt and
 * shorts, socks and shoes, hands, and a head with hair that shows from behind and above and a face
 * that shows from the front and the side. The limbs on the far side are a shade darker.
 */
function figurePrims(cam: Camera, pose: Pose, shirt: string, pal: Palette, op: number, armOnly = false): Prim[] {
  const out: Prim[] = [];
  const opp = pose.side === 'opp';
  const skin = (opp ? pal.skinOpp : undefined) ?? pal.skin;
  const hair = (opp ? pal.hairOpp : pal.hair) ?? '#2B1D14';
  const sock = pal.sock ?? '#F4F4F4';
  const Rs = norm(sub(pose.shoulders[1], pose.shoulders[0]));
  const Rh = norm(sub(pose.hips[1], pose.hips[0]));
  const spine = norm(sub(pose.chest, pose.pelvis));
  const Fs = norm(cross(spine, Rs));
  const Fh = norm(cross(spine, Rh));
  const DARK = 0.84;
  const depth = (p: V3) => project(cam, p).d;

  const arm = (i: 0 | 1, sleeve = true) => {
    const sh = pose.shoulders[i];
    const el = i ? pose.elbowR : pose.elbowL;
    const hd = i ? pose.handR : pose.handL;
    const far = depth(pose.shoulders[i]) > depth(pose.shoulders[1 - i]);
    const sk = far ? shade(skin, DARK) : skin;
    if (sleeve) out.push(limb(cam, sh, mix(sh, el, 0.5), 0.12, 0.1, far ? shade(shirt, DARK) : shirt, op, -0.004));
    out.push(limb(cam, mix(sh, el, 0.35), el, 0.088, 0.072, sk, op));
    out.push(limb(cam, el, hd, 0.074, 0.054, sk, op));
    const ph = project(cam, hd);
    out.push({ k: 'circle', c: [ph.x, ph.y], r: Math.max(1.6, 0.045 * ph.s), fill: sk, op, layer: layerOf(cam, hd), d: ph.d });
  };

  if (armOnly) {
    // Seen through the player's eyes: only the arms and the racket are in view.
    arm(1);
    const ph = project(cam, pose.handL);
    out.push(limb(cam, pose.elbowL, pose.handL, 0.074, 0.054, skin, op));
    out.push({ k: 'circle', c: [ph.x, ph.y], r: Math.max(1.6, 0.045 * ph.s), fill: skin, op, layer: layerOf(cam, pose.handL), d: ph.d });
    out.push(...racketPrims(cam, pose));
    return out;
  }

  // Shadow on the floor.
  out.push({ k: 'poly', pts: flatCircle(cam, [pose.floor[0], pose.floor[1], 0.002], 0.33), fill: pal.shadow, op: 0.2 * op, layer: L_FLOOR, d: 1e8 });

  // Legs: shoe, sock, calf, thigh, and the leg of the shorts over the thigh.
  const toe = norm([Fh[0], Fh[1], 0]);
  for (const i of [0, 1] as const) {
    const far = depth(pose.knees[i]) > depth(pose.knees[1 - i]);
    const sk = far ? shade(skin, DARK) : skin;
    const ft = pose.feet[i];
    const ankle = add(ft, [0, 0, 0.07]);
    const kn = pose.knees[i];
    const hp = pose.hips[i];
    out.push(limb(cam, add(ft, mul(toe, -0.06)), add(ft, mul(toe, 0.16)), 0.085, 0.075, far ? shade(pal.shoe, 0.9) : pal.shoe, op, -0.002));
    out.push(limb(cam, ft, add(ankle, [0, 0, 0.06]), 0.075, 0.072, far ? shade(sock, 0.9) : sock, op, -0.001));
    const calf = mix(kn, ankle, 0.35);
    out.push(limb(cam, kn, calf, 0.105, 0.112, sk, op));
    out.push(limb(cam, calf, ankle, 0.112, 0.068, sk, op));
    out.push(limb(cam, hp, kn, 0.155, 0.105, sk, op));
    out.push(limb(cam, hp, mix(hp, kn, 0.5), 0.18, 0.16, far ? shade(pal.shorts, 0.85) : pal.shorts, op, -0.003));
  }

  // Shorts at the hips, then the shirt: three stacked sections, so the waist narrows.
  const waist = mix(pose.chest, pose.pelvis, 0.72);
  const Rw = norm(mix(Rs, Rh, 0.6));
  const Fw = norm(mix(Fs, Fh, 0.6));
  const dT = depth(mix(pose.chest, pose.pelvis, 0.5));
  const lT = layerOf(cam, mix(pose.chest, pose.pelvis, 0.5));
  const shorts = hull([...ring(add(pose.pelvis, mul(spine, 0.06)), Rh, Fh, 0.16, 0.11), ...ring(add(pose.pelvis, mul(spine, -0.09)), Rh, Fh, 0.17, 0.115)].map((p) => xy(cam, p)));
  out.push({ k: 'poly', pts: shorts, fill: pal.shorts, op, layer: lT, d: dT + 0.002 });
  const rings = [
    ring(add(pose.chest, mul(spine, 0.06)), Rs, Fs, 0.17, 0.09),
    ring(add(pose.chest, mul(spine, 0.0)), Rs, Fs, 0.21, 0.105),
    ring(add(pose.chest, mul(spine, -0.12)), Rs, Fs, 0.18, 0.115),
    ring(waist, Rw, Fw, 0.15, 0.1),
    ring(add(pose.pelvis, mul(spine, 0.05)), Rh, Fh, 0.16, 0.105),
  ];
  for (let k = 0; k < rings.length - 1; k++) {
    out.push({ k: 'poly', pts: hull([...rings[k], ...rings[k + 1]].map((p) => xy(cam, p))), fill: shirt, op, layer: lT, d: dT });
  }

  // Neck and head. Hair sits back and up, the face forward: whichever the camera sees more of is on top.
  out.push(limb(cam, add(pose.chest, mul(spine, 0.04)), add(pose.neck, [0, 0, 0.05]), 0.115, 0.1, shade(skin, 0.92), op, 0.003));
  const up: V3 = [0, 0, 1];
  const toCam = norm(sub(cam.eye, pose.head));
  const hairDir = norm(add(mul(Fs, -1), mul(up, 0.5)));
  const hairOnTop = dot(toCam, hairDir) > dot(toCam, Fs) + 0.25;
  const dh = depth(pose.head);
  const ph = project(cam, add(pose.head, add(mul(Fs, -0.026), mul(up, 0.03))));
  const pf = project(cam, add(pose.head, add(mul(Fs, 0.026), mul(up, -0.018))));
  out.push({ k: 'circle', c: [ph.x, ph.y], r: Math.max(3, 0.104 * ph.s), fill: hair, op, layer: layerOf(cam, pose.head), d: dh - (hairOnTop ? 0.002 : 0.001) });
  out.push({ k: 'circle', c: [pf.x, pf.y], r: Math.max(2.6, 0.09 * pf.s), fill: skin, op, layer: layerOf(cam, pose.head), d: dh - (hairOnTop ? 0.001 : 0.002) });

  arm(0);
  arm(1);
  out.push(...racketPrims(cam, pose));
  return out;
}

/** The racket's look. A real blade is about 15 x 16 cm; this one is a little larger, so it reads in a wide shot. */
const RACKET = {
  red: '#CF1F2E',
  black: '#24262C',
  /** The blade's wood: its edge, the throat and the rim around the rubber. */
  wood: '#D8AE74',
  handle: '#A36A39',
  handleEdge: '#5B391C',
};
/** Half the blade's height (towards the handle) and width, its thickness with both rubbers, one rubber. */
const BLADE_A = 0.094;
const BLADE_B = 0.088;
const BLADE_T = 0.012;
const RUBBER_T = 0.0025;

function racketPrims(cam: Camera, pose: Pose): Prim[] {
  const out: Prim[] = [];
  const { c, n, a, b } = pose.paddle;
  const at = (u: number, v: number, z: number): V3 => add(add(add(c, mul(a, u)), mul(b, v)), mul(n, z));
  const pc = project(cam, c);
  const layer = layerOf(cam, c);
  // Keep the blade on top of the hand that holds it.
  const d0 = pc.d - 0.02;

  // The handle, from inside the throat into the hand, a little wider towards its end. It is a
  // solid stick, so it keeps its width from any side: the width is laid across the screen.
  const hand = add(c, mul(a, PADDLE_R + HANDLE));
  const axis: [number, number][] = [
    [BLADE_A - 0.01, 0.0125],
    [BLADE_A + 0.06, 0.0125],
    [PADDLE_R + HANDLE - 0.01, 0.015],
    [PADDLE_R + HANDLE + 0.02, 0.0175],
  ];
  const ax = axis.map(([u, w]) => ({ p: project(cam, add(c, mul(a, u))), w }));
  const h0 = ax[0].p, h1 = ax[ax.length - 1].p;
  const hl = Math.hypot(h1.x - h0.x, h1.y - h0.y);
  if (hl > 0.5) {
    const px = -(h1.y - h0.y) / hl, py = (h1.x - h0.x) / hl;
    const side = (k: number) => ax.map(({ p, w }) => [p.x + px * k * w * p.s, p.y + py * k * w * p.s] as P2);
    const ph = project(cam, hand);
    out.push({
      k: 'poly',
      pts: [...side(1), ...side(-1).reverse()],
      fill: RACKET.handle,
      stroke: RACKET.handleEdge,
      sw: Math.max(0.6, 0.0025 * ph.s),
      op: 1,
      layer: layerOf(cam, hand),
      // Under the hand that holds it.
      d: Math.max(project(cam, mix(c, hand, 0.75)).d, ph.d) + 0.002,
    });
  }

  // The throat: the blade narrows into the handle.
  const throat: P2[] = [];
  const t0 = BLADE_A - 0.03, t1 = BLADE_A + 0.016;
  for (let i = 0; i <= 6; i++) {
    const q = i / 6;
    throat.push(xy(cam, at(t0 + (t1 - t0) * q, 0.0125 + 0.026 * (1 - q) * (1 - q), 0)));
  }
  for (let i = 6; i >= 0; i--) {
    const q = i / 6;
    throat.push(xy(cam, at(t0 + (t1 - t0) * q, -(0.0125 + 0.026 * (1 - q) * (1 - q)), 0)));
  }
  out.push({ k: 'poly', pts: throat, fill: RACKET.wood, op: 1, layer, d: d0 + 0.0004 });

  // The blade, a slab: rubber, wood, rubber. Each layer's edge is drawn as the hull of its two
  // faces, far side first, so a blade seen edge-on is a thin wooden bar between red and black.
  const outline = (z: number): P2[] => {
    const pts: P2[] = [];
    for (let i = 0; i < 28; i++) {
      const th = (i / 28) * Math.PI * 2;
      const u = Math.cos(th) * BLADE_A;
      // A little narrower towards the handle, like a real blade.
      pts.push(xy(cam, at(u, Math.sin(th) * BLADE_B * (1 - 0.07 * (u / BLADE_A)), z)));
    }
    return pts;
  };
  const facing = dot(n, norm(sub(cam.eye, c)));
  const s = facing >= 0 ? 1 : -1;
  // The face towards the ball (n) is red for a forehand, black for a backhand.
  const nColor = pose.paddle.red ? RACKET.red : RACKET.black;
  const otherColor = pose.paddle.red ? RACKET.black : RACKET.red;
  const near = s > 0 ? nColor : otherColor;
  const far = s > 0 ? otherColor : nColor;
  const rings = [-BLADE_T / 2, -BLADE_T / 2 + RUBBER_T, BLADE_T / 2 - RUBBER_T, BLADE_T / 2].map((z) => outline(s * z));
  const fills = [far, RACKET.wood, near];
  for (let k = 0; k < 3; k++) {
    out.push({ k: 'poly', pts: hull([...rings[k], ...rings[k + 1]]), fill: fills[k], op: 1, layer, d: d0 - 0.0001 * k });
  }
  // The face that is seen, with a thin wooden rim, so a black face still shows on the dark floor.
  // The rim fades as the blade turns edge-on, where the edges above take over.
  const open = Math.max(0, Math.min(1, (Math.abs(facing) - 0.25) / 0.35));
  out.push({
    k: 'poly',
    pts: rings[3],
    fill: near,
    stroke: open > 0 ? RACKET.wood : undefined,
    sw: open > 0 ? Math.max(0.9, 0.0055 * pc.s) * open : undefined,
    op: 1,
    layer,
    d: d0 - 0.0004,
  });
  return out;
}

export interface SceneOpts {
  view: ViewId;
  cam: Camera;
  /** The frame at t, if already computed. */
  frame?: Frame;
  pal: Palette;
  labels: { me: string; opp: string };
}

export interface Scene {
  prims: Prim[];
  labels: Label[];
  frame: Frame;
}

/** Everything that moves, at time t. */
export function buildScene(spec: AnimSpec, t: number, o: SceneOpts): Scene {
  const { cam, pal } = o;
  const f = o.frame ?? frameAt(spec, t);
  const prims: Prim[] = [];
  const labels: Label[] = [];

  // Footwork markers on the floor.
  for (const m of f.markers) {
    prims.push({ k: 'poly', pts: flatCircle(cam, floorAt(m.x, m.y), 0.2, 14), fill: 'none', stroke: pal.me, sw: 1.5, dash: '4 3', op: 0.7, layer: L_FLOOR, d: 1e7 });
  }

  // Players.
  const figures: [Side, PlayerFrame | null][] = [
    ['opp', f.opp],
    ['me', f.me],
  ];
  for (const [side, pf] of figures) {
    if (!pf) continue;
    const pose = poseAt(side, pf, t);
    const firstPerson = o.view === 'player' && side === 'me';
    const ghost = o.view === 'front' && side === 'opp';
    prims.push(...figurePrims(cam, pose, side === 'me' ? pal.me : pal.opp, pal, ghost ? 0.35 : 1, firstPerson));
    if (firstPerson) continue;
    const lp = project(cam, pose.head);
    labels.push({ x: lp.x, y: lp.y - 0.11 * lp.s - 6, text: side === 'me' ? o.labels.me : o.labels.opp, color: side === 'me' ? pal.me : pal.opp });
  }

  // Flight path of the current shot.
  if (f.arc.length > 1 && f.ball && !f.toss) {
    prims.push({ k: 'path', pts: f.arc.map((p) => xy(cam, toWorld(p.x, p.y, p.h))), color: pal.path, w: 1.4, op: 0.5, dash: '5 4', layer: L_FRONT, d: 1e6 });
  }

  // Bounce rings on the table.
  for (const b of f.bounces) {
    const age = t - b.t;
    if (age < 0 || age > 0.45) continue;
    const c = toWorld(b.x, b.y, 0.003);
    const ring = flatCircle(cam, c, 0.04 + 0.16 * (age / 0.45), 14);
    prims.push({ k: 'poly', pts: ring, fill: 'none', stroke: pal.lines, sw: 2, op: 1 - age / 0.45, layer: L_BEHIND_NET, d: 1e6 });
  }

  // The ball: shadow, trail, ball.
  if (f.ball) {
    const bw = toWorld(f.ball.x, f.ball.y, f.ball.h);
    const onTable = Math.abs(bw[0]) <= TABLE_W / 2 && Math.abs(bw[1]) <= TABLE_L / 2 && bw[2] >= TABLE_H;
    const surf = onTable ? TABLE_H + 0.002 : 0.002;
    const above = bw[2] - surf;
    prims.push({
      k: 'poly',
      pts: flatCircle(cam, [bw[0], bw[1], surf], 0.03 + 0.012 * above, 10),
      fill: pal.shadow,
      op: f.ball.opacity * 0.4 * clamp01(1 - above / 2.5),
      layer: onTable ? L_BEHIND_NET : L_FLOOR,
      d: 2e6,
    });
    // Trail: where the ball was over the last quarter second.
    let last = bw;
    for (let i = 1; i <= 8; i++) {
      const g = frameAt(spec, t - i * 0.03);
      if (!g.ball || g.ball.opacity < 0.3) break;
      const p = toWorld(g.ball.x, g.ball.y, g.ball.h);
      if (dist3(p, last) > 0.6) break;
      const s = segment(cam, last, p, 0.05 * (1 - i / 10), pal.ball, 0.45 * (1 - i / 9) * f.ball.opacity, 1);
      prims.push(s);
      last = p;
    }
    const pb = project(cam, bw);
    prims.push({
      k: 'circle',
      c: [pb.x, pb.y],
      r: Math.max(3.2, 0.035 * pb.s),
      fill: pal.ball,
      stroke: pal.ballEdge,
      sw: 1,
      op: f.ball.opacity,
      layer: layerOf(cam, bw),
      d: pb.d - 0.05,
    });
  }

  // Contact flash: a ring where racket meets ball.
  for (const [pf] of [[f.me], [f.opp]] as [PlayerFrame | null][]) {
    if (!pf) continue;
    for (const s of [pf.prev, pf.next]) {
      if (!s || spec.moves?.length) continue;
      const dt = t - s.t;
      if (dt < -0.04 || dt > HIT_WINDOW) continue;
      const q = clamp01((dt + 0.04) / (HIT_WINDOW + 0.04));
      const c = toWorld(s.x, s.y, s.h);
      const pc = project(cam, c);
      prims.push({ k: 'circle', c: [pc.x, pc.y], r: Math.max(4, (0.05 + 0.12 * q) * pc.s), fill: 'none', stroke: pal.hit, sw: 2.2, op: 1 - q, layer: L_FRONT, d: -1 });
    }
  }

  prims.sort((a, b) => a.layer - b.layer || b.d - a.d);
  return { prims, labels, frame: f };
}

/** Where the racket centre and the ball are (world) — for tests and the contact check. */
export function racketAt(side: Side, pf: PlayerFrame, t: number): { racket: V3; handMiss: number } {
  const p = poseAt(side, pf, t);
  return { racket: p.paddle.c, handMiss: dist3(p.handR, p.handTarget) };
}

export function strikeWorld(s: Strike): V3 {
  return toWorld(s.x, s.y, s.h);
}
