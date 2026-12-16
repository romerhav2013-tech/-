// Browser bundle for render.js: draws one video frame, or one still picture, of a drill onto a
// canvas. Bundle with esbuild (see README.md). Pure domain code only: no React Native.
import { frameAt, cycleLength, TABLE_H, TABLE_L, TABLE_W, type Caption, type Kind } from '@/domain/drills/anim';
import { animFor } from '@/domain/drills/animSpecs';
import { FREE_DRILLS } from '@/domain/drills/free';
import { buildScene, makeCamera, project, staticScene, toWorld, HALL, PALETTE_HALL, L_BEHIND_NET, L_FLOOR, L_FRONT, L_UNDER, type Camera, type Palette, type Prim, type V3, type ViewId } from '@/domain/drills/rig';
import { he } from '@/lib/i18n/he';
import premium from '../../supabase/seed/drills.premium.json';

const drills: any[] = [...FREE_DRILLS, ...(premium as any[])];
const tr = (k: string) => (he as Record<string, string>)[k] ?? k;
const find = (id: string) => drills.find((x) => x.id === id);

// The app's "clean cards" look around the picture: white bands, dark bold type, the table blue.
export const CHROME = {
  white: '#FFFFFF',
  border: '#E2E7EF',
  ink: '#0E1726',
  dim: '#5A6578',
  faint: '#8F9AAE',
  blue: '#1F66E0',
  me: HALL.me,
  opp: '#8F9AAE',
};

const SLOW_ME = 0.2, SLOW_OPP = 0.45;
const SHOW_DEPTH: Kind[] = ['serve', 'push', 'drop'];

function captionText(c: Caption | null): string {
  if (!c) return tr('anim.ready');
  const parts = [c.who === 'me' ? tr('anim.me') : tr('anim.opp')];
  if (c.stroke && c.kind !== 'serve') parts.push(tr(c.stroke === 'fh' ? 'anim.fh' : 'anim.bh'));
  if (c.kind) parts.push(tr(`anim.k.${c.kind}`));
  if (c.kind && c.depth && SHOW_DEPTH.includes(c.kind)) parts.push(tr(`anim.d.${c.depth}`));
  if (!c.kind && !c.stroke) parts.push(tr('anim.step'));
  return parts.join(' · ');
}

function draw(ctx: CanvasRenderingContext2D, prims: Prim[]) {
  for (const p of prims) {
    ctx.globalAlpha = p.op ?? 1;
    ctx.setLineDash((p as any).dash ? String((p as any).dash).split(/[ ,]+/).map(Number) : []);
    if (p.k === 'line' || p.k === 'path') {
      ctx.beginPath();
      const pts = p.k === 'line' ? [p.a, p.b] : p.pts;
      pts.forEach((q, i) => (i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])));
      ctx.strokeStyle = p.color; ctx.lineWidth = p.w; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.stroke();
    } else if (p.k === 'poly') {
      ctx.beginPath(); p.pts.forEach((q, i) => (i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]))); ctx.closePath();
      if (p.fill && p.fill !== 'none') { ctx.fillStyle = p.fill; ctx.fill(); }
      if (p.stroke && p.stroke !== 'none' && p.sw) { ctx.strokeStyle = p.stroke; ctx.lineWidth = p.sw; ctx.lineJoin = 'round'; ctx.stroke(); }
    } else if (p.k === 'circle') {
      ctx.beginPath(); ctx.arc(p.c[0], p.c[1], p.r, 0, Math.PI * 2);
      if (p.fill && p.fill !== 'none') { ctx.fillStyle = p.fill; ctx.fill(); }
      if (p.stroke && p.stroke !== 'none' && p.sw) { ctx.strokeStyle = p.stroke; ctx.lineWidth = p.sw; ctx.stroke(); }
    }
  }
  ctx.globalAlpha = 1; ctx.setLineDash([]);
}

/** The room around the table, w x h in view units: a dark hall, the table under its lamp. */
function hall(ctx: CanvasRenderingContext2D, view: ViewId, cam: Camera, w: number, h: number) {
  ctx.fillStyle = HALL.floor; ctx.fillRect(0, 0, w, h);
  const c = project(cam, [0, 0, 0]);
  const g = ctx.createRadialGradient(c.x, c.y, 8, c.x, c.y, w * 0.8);
  g.addColorStop(0, HALL.floorLit); g.addColorStop(1, HALL.floor);
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  // Barriers, 75 cm high, around the court; from the side, the far ones and the wall above them.
  const boards = (pts: [number, number, number][][]) => {
    for (const quad of pts) {
      const q = quad.map((p) => project(cam, p));
      ctx.fillStyle = HALL.barrier; ctx.beginPath(); q.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y))); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = HALL.barrierTop; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(q[2].x, q[2].y); ctx.lineTo(q[3].x, q[3].y); ctx.stroke();
    }
  };
  if (view === 'side') {
    const X = -3.2;
    const top: [number, number][] = [];
    for (let y = -14; y <= 14; y += 1) { const b = project(cam, [X, y, 0.75]); top.push([b.x, b.y]); }
    ctx.fillStyle = HALL.wall; ctx.beginPath(); ctx.moveTo(-50, -50); ctx.lineTo(w + 50, -50);
    for (let i = top.length - 1; i >= 0; i--) ctx.lineTo(top[i][0], top[i][1]);
    ctx.closePath(); ctx.fill();
    boards([[[X, -14, 0], [X, 14, 0], [X, 14, 0.75], [X, -14, 0.75]]]);
  } else if (view === 'player') {
    // Behind the far end: the end barrier and the dark hall above it.
    const Y = 6.2;
    const l = project(cam, [-9, Y, 0.75]), r = project(cam, [9, Y, 0.75]);
    ctx.fillStyle = HALL.wall; ctx.beginPath(); ctx.moveTo(-50, -50); ctx.lineTo(w + 50, -50); ctx.lineTo(w + 50, r.y); ctx.lineTo(-50, l.y); ctx.closePath(); ctx.fill();
    boards([[[-9, Y, 0], [9, Y, 0], [9, Y, 0.75], [-9, Y, 0.75]]]);
  } else {
    boards([-1, 1].map((sy) => [[-4, sy * 5.6, 0], [4, sy * 5.6, 0], [4, sy * 5.6, 0.75], [-4, sy * 5.6, 0.75]] as [number, number, number][]));
  }
}

/** The drill at time t: room, table, players and ball, in view units. */
function scene(ctx: CanvasRenderingContext2D, d: any, t: number, view: ViewId, cam: Camera, w: number, h: number, withLabels: boolean) {
  const spec = animFor(d);
  const frame = frameAt(spec, t);
  const who = frame.caption?.who ?? null;
  const pal: Palette = { ...PALETTE_HALL, path: who === 'opp' ? HALL.oppPath : HALL.mePath, hit: who === 'opp' ? HALL.opp : HALL.me };
  hall(ctx, view, cam, w, h);
  const st = staticScene(cam, pal, spec.zones);
  const sc = buildScene(spec, t, { frame, view, cam, pal, labels: { me: tr('anim.me'), opp: tr('anim.opp') } });
  const L = (l: number) => sc.prims.filter((p) => p.layer === l);
  draw(ctx, st.under); draw(ctx, L(L_FLOOR)); draw(ctx, L(L_UNDER)); draw(ctx, st.table); draw(ctx, L(L_BEHIND_NET)); draw(ctx, st.net); draw(ctx, L(L_FRONT));
  if (withLabels) {
    ctx.font = '13px AS'; ctx.textAlign = 'center';
    for (const l of sc.labels) { ctx.fillStyle = l.color === pal.me ? HALL.me : HALL.labelOpp; ctx.fillText(l.text, l.x, l.y); }
  }
  return frame;
}

// Video size and layout (4:5). The scene is drawn in view units (SW x SH) and scaled by K.
const W = 720, H = 900, HEAD = 112, BAND = 124, K = 2;
const SW = W / K, SH = (H - HEAD - BAND) / K;

/** A fixed camera for the view, `zoom` times closer, moved up by `lift` and sideways by `shift` (view units). */
function camera(view: ViewId, w: number, h: number, zoom = 1, lift = 0, shift = 0) {
  const c = makeCamera(view, w, h, false, view === 'top' ? 10 : 8);
  if (zoom !== 1 || lift || shift) {
    c.focal *= zoom;
    c.cx = w / 2 + (c.cx - w / 2) * zoom + shift;
    c.cy = h * 0.5 + (c.cy - h * 0.5) * zoom - lift;
  }
  return c;
}
const cams: Record<string, Camera> = {};
// From the side the picture is wide and short: come closer, so the floor under it is not empty.
const videoCam = (view: ViewId) => (cams[view] ??= view === 'side' ? camera('side', SW, SH, 1.22, 8) : camera(view, SW, SH));

/** Our mark, as on the app icon and in the app bar: the table and the ball on a dark tile. */
function logo(ctx: CanvasRenderingContext2D, x: number, y: number, s: number) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s / 1024, s / 1024);
  ctx.fillStyle = '#0F1012'; ctx.beginPath(); ctx.roundRect(0, 0, 1024, 1024, 240); ctx.fill();
  ctx.beginPath(); ctx.moveTo(305, 420); ctx.lineTo(718, 420); ctx.lineTo(891, 798); ctx.lineTo(133, 798); ctx.closePath();
  ctx.fillStyle = '#1F4796'; ctx.fill(); ctx.strokeStyle = '#F2F1EC'; ctx.lineWidth = 26; ctx.lineJoin = 'round'; ctx.stroke();
  ctx.lineWidth = 14; ctx.beginPath(); ctx.moveTo(512, 420); ctx.lineTo(512, 798); ctx.stroke();
  ctx.fillStyle = '#F2F1EC'; ctx.fillRect(210, 520, 604, 24);
  ctx.fillStyle = '#3C3D41'; ctx.fillRect(210, 544, 604, 38);
  ctx.fillStyle = '#FF6B1A'; ctx.beginPath(); ctx.arc(651, 258, 62, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function fit(ctx: CanvasRenderingContext2D, text: string, family: string, size: number, min: number, maxW: number) {
  let fs = size; ctx.font = `${fs}px ${family}`;
  while (ctx.measureText(text).width > maxW && fs > min) { fs -= 2; ctx.font = `${fs}px ${family}`; }
  return fs;
}

function pill(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, align: 'left' | 'right', dot?: string) {
  ctx.font = '21px AS';
  const tw = ctx.measureText(text).width, padX = 16, h = 38, dw = dot ? 18 : 0;
  const w = tw + padX * 2 + dw;
  const x0 = align === 'right' ? x - w : x;
  ctx.fillStyle = 'rgba(14,23,38,0.62)'; ctx.beginPath(); ctx.roundRect(x0, y, w, h, h / 2); ctx.fill();
  ctx.fillStyle = CHROME.white; ctx.textAlign = 'right';
  ctx.fillText(text, x0 + w - padX, y + 26);
  if (dot) { ctx.fillStyle = dot; ctx.beginPath(); ctx.arc(x0 + padX + 5, y + h / 2, 6, 0, Math.PI * 2); ctx.fill(); }
}

/** The first moment `who` meets the ball (by default the player), for a still that shows the stroke. */
function stillTime(d: any, who: 'me' | 'opp' = 'me'): number {
  const spec = animFor(d);
  const cyc = cycleLength(spec);
  let best = -1, bestC = 0;
  for (let t = 0; t < cyc * 2; t += 1 / 120) {
    const c = frameAt(spec, t).contact[who];
    if (c > bestC + 0.01) { bestC = c; best = t; }
    if (bestC > 0.97 && c < bestC - 0.2) break;
  }
  if (best >= 0 && bestC > 0.5) return best;
  return who === 'opp' ? stillTime(d, 'me') : cyc * 0.4;
}

// --- Drill pictures ------------------------------------------------------------------
// Each category is seen from its own place in the hall, and the picture carries the drill's own
// pattern: every shot of one round drawn over the table, and the player's steps on the floor.

const vsub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const vdot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const vcross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const vnorm = (a: V3): V3 => { const l = Math.hypot(a[0], a[1], a[2]); return [a[0] / l, a[1] / l, a[2] / l]; };

interface Shot { eye: V3; target: V3; view: ViewId; fit: 'near' | 'all'; steps: boolean }
/** Where each category is seen from, in metres: the table's centre is 0,0 and the player stands at -y. */
export const SHOTS: Record<string, Shot> = {
  // From the side, on the forehand side: the stroke's whole swing.
  ts: { eye: [5.0, -1.4, 1.9], target: [0, -0.3, 0.8], view: 'side', fit: 'near', steps: false },
  // From the side, on the backhand side.
  bl: { eye: [-5.0, -1.4, 1.9], target: [0, -0.3, 0.8], view: 'side', fit: 'near', steps: false },
  // Behind the player and above, over the forehand side: both players and where the ball goes.
  fh: { eye: [2.3, -3.9, 2.7], target: [0.15, -0.3, 0.85], view: 'top', fit: 'all', steps: true },
  // The same over the backhand side.
  bh: { eye: [-2.3, -3.9, 2.7], target: [-0.15, -0.3, 0.85], view: 'top', fit: 'all', steps: true },
  // From where the receiver stands: the server faces the camera.
  sv: { eye: [0.8, 6.2, 3.0], target: [0, -0.8, 0.85], view: 'front', fit: 'all', steps: false },
  // The broadcast camera, high behind the player.
  rc: { eye: [0.3, -4.6, 3.1], target: [0, 0.4, 0.8], view: 'top', fit: 'all', steps: false },
  // High at the net: the short balls on the player's half.
  ch: { eye: [3.4, 0.8, 3.4], target: [0, -0.5, 0.75], view: 'top', fit: 'near', steps: false },
  // From above: the steps on the floor.
  fw: { eye: [0, -3.6, 7], target: [0, -0.4, 0.4], view: 'top', fit: 'near', steps: true },
};

/**
 * The shots that suit each category, its own first. render.js lets the drills of a category take
 * turns between them, wide and closer on the player, so pictures next to each other differ.
 */
const CANDIDATES: Record<string, string[]> = {
  fh: ['fh', 'ts', 'rc', 'ch'],
  bh: ['bh', 'bl', 'rc', 'sv'],
  ts: ['ts', 'fh', 'bl', 'bh'],
  bl: ['bl', 'bh', 'sv', 'ts', 'rc', 'fh'],
  sv: ['sv', 'ts', 'fh', 'bh', 'rc', 'fw', 'ch'],
  rc: ['rc', 'sv', 'bh', 'fh'],
  ch: ['ch', 'sv', 'rc', 'bl'],
  fw: ['fw', 'rc', 'fh', 'bh'],
};
/** The moment of the picture: the player's hit, a moment after it, or the partner's hit. */
type Moment = 'hit' | 'after' | 'opp';
function candidates(cat: string): [string, number, Moment][] {
  const [own, ...rest] = CANDIDATES[cat] ?? CANDIDATES.ts;
  const out: [string, number, Moment][] = [];
  for (const m of ['hit', 'after', 'opp'] as Moment[]) {
    // Closer only where the camera sees the player's face or side, not from behind or above.
    const close = (k: string) => k !== 'rc' && k !== 'fw';
    out.push([own, 1, m]);
    if (close(own)) out.push([own, 1.45, m]);
    for (const k of rest) out.push([k, 1, m]);
    for (const k of rest) if (close(k)) out.push([k, 1.45, m]);
  }
  return out;
}

/** A camera at the shot's place, its lens set so `fit` fills the picture. */
function shotCamera(s: Shot, w: number, h: number, fit: V3[], pad: number): Camera {
  const f = vnorm(vsub(s.target, s.eye));
  const r = vnorm(vcross(f, [0, 0, 1]));
  const u = vcross(r, f);
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  for (const p of fit) {
    const v = vsub(p, s.eye); const z = vdot(v, f);
    const x = vdot(v, r) / z, y = vdot(v, u) / z;
    x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
  }
  const focal = Math.min((w - 2 * pad) / (x1 - x0), (h - 2 * pad) / (y1 - y0));
  return { view: s.view, eye: s.eye, f, r, u, focal, cx: w / 2 - (focal * (x0 + x1)) / 2, cy: h / 2 + (focal * (y0 + y1)) / 2, W: w, H: h, mirror: false };
}

/** The room for any camera: the lit floor, the barriers on the far sides and the dark hall above them. */
function room(ctx: CanvasRenderingContext2D, cam: Camera, w: number, h: number) {
  ctx.fillStyle = HALL.floor; ctx.fillRect(0, 0, w, h);
  const c = project(cam, [0, 0, 0]);
  const g = ctx.createRadialGradient(c.x, c.y, 8, c.x, c.y, w * 0.8);
  g.addColorStop(0, HALL.floorLit); g.addColorStop(1, HALL.floor);
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  const X = 3.4, Y = 6.6, e = cam.eye;
  const walls: V3[][] = [];
  if (Math.abs(e[0]) > 1.2) { const x = -Math.sign(e[0]) * X; walls.push([[x, -Y, 0], [x, Y, 0], [x, Y, 0.75], [x, -Y, 0.75]]); }
  if (Math.abs(e[1]) > 1.2) { const y = -Math.sign(e[1]) * Y; walls.push([[-X, y, 0], [X, y, 0], [X, y, 0.75], [-X, y, 0.75]]); }
  const fill = (pts: V3[], color: string) => {
    ctx.fillStyle = color; ctx.beginPath();
    pts.map((p) => project(cam, p)).forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
    ctx.closePath(); ctx.fill();
  };
  for (const q of walls) fill([q[3], q[2], [q[2][0], q[2][1], 9], [q[3][0], q[3][1], 9]], HALL.wall);
  for (const q of walls) {
    fill(q, HALL.barrier);
    const a = project(cam, q[2]), b = project(cam, q[3]);
    ctx.strokeStyle = HALL.barrierTop; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
  }
}

/** One round of the drill: every shot's flight and bounces, and where the player stands. */
function rally(d: any) {
  const spec = animFor(d);
  const cyc = cycleLength(spec);
  const seen = new Set<string>();
  const arcs: { pts: V3[]; who: 'me' | 'opp' }[] = [];
  const bounces: { p: V3; who: 'me' | 'opp' }[] = [];
  const steps: V3[] = [];
  for (let t = 0; t < cyc; t += 1 / 60) {
    const f = frameAt(spec, t);
    steps.push(toWorld(f.me.x, f.me.y, -TABLE_H));
    if (f.arc.length < 2 || !f.ball || f.toss) continue;
    const a = f.arc[0], b = f.arc[f.arc.length - 1];
    const k = [a.x, a.y, b.x, b.y].map((n) => n.toFixed(2)).join();
    if (seen.has(k)) continue;
    seen.add(k);
    const who = f.caption?.who ?? 'me';
    arcs.push({ pts: f.arc.map((p) => toWorld(p.x, p.y, p.h)), who });
    for (const q of f.bounces) bounces.push({ p: toWorld(q.x, q.y, 0.004), who });
  }
  return { arcs, bounces, steps };
}

/** Points that must be in the picture: the table (or the player's half of it), the player, and the partner when the whole table shows. */
function fitPoints(s: Shot, me: { x: number; y: number }, opp: { x: number; y: number } | null, steps: V3[]): V3[] {
  const hw = TABLE_W / 2, hl = TABLE_L / 2;
  const y1 = s.fit === 'near' ? 0.15 : hl;
  const pts: V3[] = [[-hw, -hl, TABLE_H], [hw, -hl, TABLE_H], [-hw, y1, TABLE_H], [hw, y1, TABLE_H]];
  const body = (b: { x: number; y: number }, top: number) => {
    const m = toWorld(b.x, b.y, -TABLE_H);
    for (const dx of [-0.45, 0.45]) for (const dy of [-0.4, 0.4]) for (const z of [0, top]) pts.push([m[0] + dx, m[1] + dy, z]);
  };
  body(me, 1.9);
  if (opp && s.fit === 'all' && s.view !== 'front' && s.eye[2] < 6) body(opp, 1.95);
  for (const p of steps) pts.push(p);
  return pts;
}

/** A drill's picture: its category's shot, the moment the player hits, its pattern drawn over the table. */
function card(ctx: CanvasRenderingContext2D, d: any, shotKey: string, w: number, h: number, zoom = 1, moment: Moment = 'hit') {
  const s = SHOTS[shotKey];
  const spec = animFor(d);
  const t = moment === 'opp' ? stillTime(d, 'opp') : stillTime(d, 'me') + (moment === 'after' ? 0.3 : 0);
  const frame = frameAt(spec, t);
  const r = rally(d);
  // The player's steps, when they move far enough for it to be part of the drill.
  const xs = r.steps.map((p) => p[0]), ys = r.steps.map((p) => p[1]);
  const moves = Math.max(...xs) - Math.min(...xs) > 0.45 || Math.max(...ys) - Math.min(...ys) > 0.45;
  const steps = moves && s.steps;
  const cam = shotCamera(s, w, h, fitPoints(s, frame.me, frame.opp, steps ? r.steps : []), 12);
  if (zoom !== 1) {
    // Closer on the player: their chest moves halfway to the middle of the picture.
    const p = project(cam, toWorld(frame.me.x, frame.me.y, 1.15 - TABLE_H));
    const tx = (p.x + w / 2) / 2, ty = (p.y + h / 2) / 2;
    cam.cx = tx - zoom * (p.x - cam.cx); cam.cy = ty - zoom * (p.y - cam.cy); cam.focal *= zoom;
  }
  const pal: Palette = { ...PALETTE_HALL, path: HALL.mePath, hit: HALL.me };
  room(ctx, cam, w, h);
  const st = staticScene(cam, pal, spec.zones);
  // From the partner's side the camera stands where the partner would, and the shots of the
  // player's half and the close ones would only cut them at the edge: leave the partner out.
  const opp = s.view === 'front' || s.fit === 'near' || zoom !== 1 ? null : frame.opp;
  const sc = buildScene(spec, t, { frame: { ...frame, arc: [], opp }, view: s.view, cam, pal, labels: { me: '', opp: '' } });
  const L = (l: number) => sc.prims.filter((p) => p.layer === l);
  const line = (pts: V3[], color: string, width: number, op: number, dash: number[] = []) => {
    ctx.globalAlpha = op; ctx.setLineDash(dash); ctx.strokeStyle = color; ctx.lineWidth = width; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath(); pts.map((p) => project(cam, p)).forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y))); ctx.stroke();
    ctx.globalAlpha = 1; ctx.setLineDash([]);
  };
  draw(ctx, st.under); draw(ctx, L(L_FLOOR));
  if (steps) line(r.steps, HALL.mePath, 1.4, 0.75, [1, 4]);
  draw(ctx, L(L_UNDER)); draw(ctx, st.table);
  for (const a of r.arcs) line(a.pts, a.who === 'me' ? HALL.mePath : HALL.oppPath, 1.2, a.who === 'me' ? 0.95 : 0.7);
  for (const b of r.bounces) {
    const p = project(cam, b.p);
    ctx.fillStyle = b.who === 'me' ? HALL.mePath : HALL.oppPath; ctx.beginPath(); ctx.arc(p.x, p.y, Math.max(1.6, 0.035 * p.s), 0, Math.PI * 2); ctx.fill();
  }
  draw(ctx, L(L_BEHIND_NET)); draw(ctx, st.net); draw(ctx, L(L_FRONT));
}

(window as any).TT = {
  list: () => drills.map((d) => ({ id: d.id, he: d.name.he, en: d.name.en, cat: d.category })),
  /** A drill's picture from a shot in SHOTS (by default its category's), `zoom` times closer on the player. */
  card(canvas: HTMLCanvasElement, id: string, shotKey?: string, zoom = 1, moment: Moment = 'hit') {
    const d = find(id);
    const ctx = canvas.getContext('2d')!;
    const k = canvas.width / 360, w = 360, h = canvas.height / k;
    ctx.setTransform(k, 0, 0, k, 0, 0);
    card(ctx, d, shotKey ?? (SHOTS[d.category] ? d.category : 'ts'), w, h, zoom, moment);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
  },
  /** The [shot, zoom, moment] to try for a drill's picture, best first. */
  candidates: (id: string) => candidates(find(id).category),
  /** Sim times at 30 fps, slowed around hits as in the app, and where the camera cuts. */
  times(id: string) {
    const spec = animFor(find(id));
    const cyc = cycleLength(spec);
    const end = -1 + Math.max(5, Math.min(14, cyc * 2));
    const cut = -1 + Math.max(2.5, Math.min(7, cyc));
    const out: { t: number; view: ViewId }[] = []; let t = -1;
    while (t < end && out.length < 1000) {
      out.push({ t, view: t < cut ? 'side' : 'top' });
      const c = frameAt(spec, t).contact;
      t += (1 / 30) * Math.min(1 - (1 - SLOW_ME) * c.me, 1 - (1 - SLOW_OPP) * c.opp);
    }
    return out;
  },
  render(canvas: HTMLCanvasElement, id: string, view: ViewId, t: number, sinceCut: number, hits: number) {
    const d = find(id);
    const ctx = canvas.getContext('2d')!;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.direction = 'rtl';

    // Header: our mark and the drill's name, bold, on white; its category and level under it.
    ctx.fillStyle = CHROME.white; ctx.fillRect(0, 0, W, HEAD);
    ctx.textAlign = 'right'; ctx.fillStyle = CHROME.ink;
    fit(ctx, d.name.he, 'AX', 40, 24, W - 170);
    ctx.fillText(d.name.he, W - 32, 56);
    ctx.font = '21px AR'; ctx.fillStyle = CHROME.dim;
    ctx.fillText(`${tr(`cat.${d.category}`)} · ${tr(`level.${d.level}`)}`, W - 32, 90);
    logo(ctx, 32, 34, 44);

    // The room and the drill.
    ctx.save(); ctx.translate(0, HEAD); ctx.beginPath(); ctx.rect(0, 0, W, H - HEAD - BAND); ctx.clip(); ctx.scale(K, K);
    const frame = scene(ctx, d, t, view, videoCam(view), SW, SH, true);
    ctx.restore();
    const who = frame.caption?.who ?? null;

    // Notes over the picture, as on a broadcast: the camera after a cut, slow motion at a hit.
    const c = frame.contact; const slow = Math.max(c.me, c.opp) > 0.4;
    if (sinceCut < 1.6) { ctx.globalAlpha = Math.min(1, (1.6 - sinceCut) * 2); pill(ctx, view === 'side' ? 'מהצד' : 'מלמעלה', W - 24, HEAD + 20, 'right'); ctx.globalAlpha = 1; }
    if (slow) pill(ctx, 'הילוך איטי', 24, HEAD + 20, 'left', HALL.me);

    // The moment: white band, a dot in the colour of the player on the ball, the caption in bold.
    const y0 = H - BAND;
    ctx.fillStyle = CHROME.white; ctx.fillRect(0, y0, W, BAND);
    ctx.fillStyle = CHROME.border; ctx.fillRect(0, y0, W, 2);
    const cap = captionText(frame.caption);
    const x1 = who ? W - 62 : W - 32;
    if (who) { ctx.fillStyle = who === 'opp' ? CHROME.opp : CHROME.me; ctx.beginPath(); ctx.arc(W - 40, y0 + BAND / 2, 9, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = CHROME.ink; ctx.textAlign = 'right';
    const cf = fit(ctx, cap, 'AB', 34, 22, x1 - 170);
    ctx.fillText(cap, x1, y0 + BAND / 2 + cf * 0.36);
    if (hits > 0) {
      ctx.textAlign = 'left'; ctx.font = '60px AX'; ctx.fillStyle = CHROME.blue;
      ctx.fillText(String(hits).padStart(2, '0'), 32, y0 + BAND / 2 + 22);
    }
    return { contact: Math.max(c.me, c.opp) };
  },
  /** A plain still of the drill, the room only and no pattern, at the moment the player hits (the welcome picture). */
  poster(canvas: HTMLCanvasElement, id: string, view: ViewId, zoom = 1, lift = 0, shift = 0) {
    const d = find(id);
    const ctx = canvas.getContext('2d')!;
    const k = canvas.width / 360, w = 360, h = canvas.height / k;
    ctx.setTransform(k, 0, 0, k, 0, 0);
    ctx.direction = 'rtl';
    scene(ctx, d, stillTime(d), view, camera(view, w, h, zoom, lift, shift), w, h, false);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
  },
};
