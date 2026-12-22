// Browser bundle for render.js: draws one video frame, or one still picture, of a drill onto a
// canvas. Bundle with esbuild (see README.md). Pure domain code only: no React Native.
import { frameAt, cycleLength, TABLE_H, TABLE_L, TABLE_W, TOSS_SEC, type Caption, type Kind } from '@/domain/drills/anim';
import { animFor } from '@/domain/drills/animSpecs';
import { FREE_DRILLS } from '@/domain/drills/free';
import { buildScene, makeCamera, project, staticScene, toWorld, HALL, PALETTE_HALL, L_BEHIND_NET, L_FLOOR, L_FRONT, L_UNDER, type Camera, type Palette, type Prim, type V3, type ViewId } from '@/domain/drills/rig';
import { he } from '@/lib/i18n/he';
import premium from '../../supabase/seed/drills.premium.json';

const drills: any[] = [...FREE_DRILLS, ...(premium as any[])];
const tr = (k: string) => (he as Record<string, string>)[k] ?? k;
const find = (id: string) => drills.find((x) => x.id === id);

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

// --- Drill videos ----------------------------------------------------------------------
// 720 x 900 (4:5). The whole frame is the hall: the drill's name sits on a dark fade at the top,
// the moment (who is on the ball, which stroke) on one at the bottom. Each category has two camera
// places. The first shows the drill at almost real speed, then the camera glides around the table
// to the second, where the player's strokes play in slow motion. The scene is drawn at twice the
// size and scaled down, so thin lines (the net, the table's edges) stay smooth when the camera moves.

const VW = 720, VH = 900;
/** Pixels per scene unit in the video; the scene is drawn SS times larger and scaled down. */
const U = 2, SS = 2;
const UW = VW / U, UH = VH / U;
/** Where the players, the table and the ball stay, clear of the title and the caption (scene units). */
const SAFE = { x0: 14, x1: UW - 14, y0: 80, y1: UH - 60 };
const FPS = 30;
/** Speed of the drill near each player's contact: almost real speed first, slow motion after the glide. */
const SPEED_A = { me: 0.6, opp: 0.85 };
const SPEED_B = { me: 0.24, opp: 0.55 };
const FADE = 8, FADE_IN = 6, MAX_FRAMES = 13 * FPS, LABELS = 2.2 * FPS;
const INK = 'rgba(6,9,17,';

type AngleKey = 'behind' | 'behindSide' | 'side' | 'frontSide' | 'front' | 'high' | 'overhead';
/** A camera place; `far` is how far up the table the picture must reach (m from the net, + towards the partner). */
interface Angle { eye: V3; target: V3; far: number }
const WHOLE = TABLE_L / 2;

/**
 * Camera places in metres, for a drill played mostly on side s (1 forehand, -1 backhand). The
 * table's centre is 0,0 and the player stands at -y. The picture is tall, so most places look
 * along the table; the side places come close to the player and show their half only.
 */
function angleOf(k: AngleKey, s: number): Angle {
  switch (k) {
    // The broadcast camera, high behind the player: rhythm and where every ball goes.
    case 'behind': return { eye: [1.0 * s, -6.6, 4.0], target: [0, 0.5, 0.5], far: WHOLE };
    // Behind the player's corner: the stroke from behind and the line of the ball.
    case 'behindSide': return { eye: [2.6 * s, -4.9, 2.6], target: [0.2 * s, 0, 0.8], far: WHOLE };
    // From the side at chest height, close: the swing from low to high.
    case 'side': return { eye: [3.9 * s, -2.3, 1.55], target: [0.1 * s, -1.2, 0.95], far: -0.45 };
    // In front of the player and to the side, past the corner of the table: the feet and every step.
    case 'frontSide': return { eye: [2.8 * s, -0.9, 1.5], target: [0, -1.9, 0.8], far: -0.9 };
    // From the far end: the player faces the camera (only when no partner stands there).
    case 'front': return { eye: [1.3 * s, 5.8, 3.0], target: [0, -0.9, 0.8], far: WHOLE };
    // Steep from behind and above: short balls near the net and where they land.
    case 'high': return { eye: [0.8 * s, -4.9, 4.4], target: [0, 0.35, 0.5], far: WHOLE };
    // Steeper still, over the player: steps to the sides and the marks on the floor.
    case 'overhead': return { eye: [0.3 * s, -4.8, 6.0], target: [0, -1.3, 0.3], far: 0.3 };
  }
}

/** The two camera places of each category: alone at the table, and with a partner at the far end. */
const VIDEO_ANGLES: Record<string, { solo: [AngleKey, AngleKey]; pair: [AngleKey, AngleKey] }> = {
  fh: { solo: ['behindSide', 'side'], pair: ['behindSide', 'side'] },
  bh: { solo: ['behindSide', 'side'], pair: ['behindSide', 'side'] },
  ts: { solo: ['side', 'behind'], pair: ['side', 'behind'] },
  bl: { solo: ['behind', 'side'], pair: ['behind', 'side'] },
  sv: { solo: ['front', 'side'], pair: ['behind', 'side'] },
  rc: { solo: ['behind', 'side'], pair: ['behind', 'side'] },
  ch: { solo: ['high', 'side'], pair: ['high', 'side'] },
  fw: { solo: ['overhead', 'frontSide'], pair: ['overhead', 'behindSide'] },
};

interface VFrame { t: number; p: number; slow: number; cap: string; who: 'me' | 'opp' | null }
interface VPlan { d: any; A: Angle; B: Angle; fitA: V3[]; fitB: V3[]; frames: VFrame[] }

/** Points that must stay in the picture over the whole video: the table, the players, the ball. */
function videoFit(spec: ReturnType<typeof animFor>, a: Angle, t0: number, t1: number): V3[] {
  const hw = TABLE_W / 2, hl = TABLE_L / 2;
  const yFar = a.far;
  const whole = a.far >= hl;
  const pts: V3[] = [[-hw, -hl, TABLE_H], [hw, -hl, TABLE_H], [-hw, yFar, TABLE_H], [hw, yFar, TABLE_H]];
  const body = (x: number, y: number, top: number) => {
    const m = toWorld(x, y, -TABLE_H);
    for (const dx of [-0.5, 0.5]) for (const dy of [-0.4, 0.4]) for (const z of [0, top]) pts.push([m[0] + dx, m[1] + dy, z]);
  };
  for (let t = t0; t <= t1; t += 0.08) {
    const f = frameAt(spec, t);
    body(f.me.x, f.me.y, 2.0 + 0.13 * f.me.hop);
    if (f.opp && whole) body(f.opp.x, f.opp.y, 2.0);
    // The marks on the floor of a footwork drill.
    for (const m of f.markers) { const q = toWorld(m.x, m.y, -TABLE_H); pts.push([q[0] - 0.25, q[1] - 0.25, 0], [q[0] + 0.25, q[1] + 0.25, 0]); }
    if (f.ball && f.ball.opacity > 0.5) {
      // A lob may leave the top of the picture, as on television: only its lower part counts.
      const b = toWorld(f.ball.x, f.ball.y, Math.min(f.ball.h, 0.9));
      if (whole || b[1] < yFar) pts.push(b);
    }
  }
  return pts;
}

/** A camera at eye looking at target, its lens set so `pts` fill the safe part of the picture. */
function fitCamera(eye: V3, target: V3, pts: V3[]): Camera {
  const f = vnorm(vsub(target, eye));
  const r = vnorm(vcross(f, [0, 0, 1]));
  const u = vcross(r, f);
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  for (const p of pts) {
    const v = vsub(p, eye); const z = vdot(v, f);
    const x = vdot(v, r) / z, y = vdot(v, u) / z;
    x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
  }
  // The points carry half a metre of room on each side of a player, so when the height has room
  // to spare the sides may be cropped a little: the picture is tall, the table and the players wide.
  const focal = Math.min((1.15 * (SAFE.x1 - SAFE.x0)) / (x1 - x0), (SAFE.y1 - SAFE.y0) / (y1 - y0));
  const cx = (SAFE.x0 + SAFE.x1) / 2 - (focal * (x0 + x1)) / 2;
  const cy = (SAFE.y0 + SAFE.y1) / 2 + (focal * (y0 + y1)) / 2;
  return { view: 'top', eye, f, r, u, focal, cx, cy, W: UW, H: UH, mirror: false };
}

/** Direction of the camera from what it looks at, seen from above (radians). */
const azimuth = (a: Angle) => Math.atan2(a.eye[1] - a.target[1], a.eye[0] - a.target[0]);
const easeInOut = (p: number) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);

/** The camera at glide position p (0 = first place, 1 = second): it circles the table, it does not cut across it. */
function videoCamera(plan: VPlan, p: number): Camera {
  const { A, B } = plan;
  if (p <= 0) return fitCamera(A.eye, A.target, plan.fitA);
  if (p >= 1) return fitCamera(B.eye, B.target, plan.fitB);
  const target: V3 = [0, 1, 2].map((i) => A.target[i] + (B.target[i] - A.target[i]) * p) as V3;
  const ra = [A.eye[0] - A.target[0], A.eye[1] - A.target[1]];
  const rb = [B.eye[0] - B.target[0], B.eye[1] - B.target[1]];
  const fa = Math.atan2(ra[1], ra[0]);
  let fb = Math.atan2(rb[1], rb[0]);
  if (fb - fa > Math.PI) fb -= 2 * Math.PI;
  if (fa - fb > Math.PI) fb += 2 * Math.PI;
  const phi = fa + (fb - fa) * p;
  const rho = Math.hypot(ra[0], ra[1]) + (Math.hypot(rb[0], rb[1]) - Math.hypot(ra[0], ra[1])) * p;
  const eye: V3 = [target[0] + rho * Math.cos(phi), target[1] + rho * Math.sin(phi), A.eye[2] + (B.eye[2] - A.eye[2]) * p];
  // Frame with both places' points and blend the two lenses, so the picture neither jumps nor breathes.
  const ca = fitCamera(eye, target, plan.fitA), cb = fitCamera(eye, target, plan.fitB);
  const k = (a: number, b: number) => a + (b - a) * p;
  return { ...ca, focal: k(ca.focal, cb.focal), cx: k(ca.cx, cb.cx), cy: k(ca.cy, cb.cy) };
}

const plans: Record<string, VPlan> = {};
function planVideo(id: string): VPlan {
  if (plans[id]) return plans[id];
  const d = find(id);
  const spec = animFor(d);
  const C = cycleLength(spec);
  const point = !spec.loop && !spec.moves?.length;
  // A point starts with the toss; a rally or a footwork pattern with its first move.
  const start = point ? -(TOSS_SEC + 0.25) : 0;
  const span = Math.max(2.4, Math.min(6, C));
  const speed = (t: number, k: { me: number; opp: number }) => {
    const c = frameAt(spec, t).contact;
    return Math.min(1 - (1 - k.me) * c.me, 1 - (1 - k.opp) * c.opp);
  };
  const frames: VFrame[] = [];
  const push = (t: number, p: number, slow: number) => {
    const c = frameAt(spec, t).caption;
    frames.push({ t, p, slow, cap: captionText(c), who: c?.who ?? null });
  };
  // Which side of the table the drill is played on: the camera goes to the side of most strokes.
  let fh = 0, bh = 0;
  for (let t = start; t < start + 2 * span; t += 1 / FPS) {
    const c = frameAt(spec, t).caption;
    if (c?.who === 'me' && c.stroke && c.kind !== 'serve') {
      if (c.stroke === 'fh') fh++;
      else bh++;
    }
  }
  const s = bh > fh ? -1 : 1;
  let hasOpp = false;
  for (let t = start; t < start + 2 * span && !hasOpp; t += 0.1) hasOpp = !!frameAt(spec, t).opp;
  const keys = (VIDEO_ANGLES[d.category] ?? VIDEO_ANGLES.fh)[hasOpp ? 'pair' : 'solo'];
  const A = angleOf(keys[0], s), B = angleOf(keys[1], s);
  // The glide takes longer the further the camera goes round: 1.2 s, up to 2 s for half a turn.
  const turn = Math.abs(Math.atan2(Math.sin(azimuth(B) - azimuth(A)), Math.cos(azimuth(B) - azimuth(A))));
  const glide = Math.round(FPS * (1.2 + 0.8 * (turn / Math.PI)));

  let t = start;
  while (t < start + span) { push(t, 0, 0); t += speed(t, SPEED_A) / FPS; }
  for (let i = 1; i <= glide; i++) { push(t, easeInOut(i / glide), 0); t += 0.8 / FPS; }
  const tB = t;
  while (t < tB + span && frames.length < MAX_FRAMES) {
    const s = speed(t, SPEED_B);
    push(t, 1, Math.max(0, Math.min(1, (1 - s) / 0.45)));
    t += s / FPS;
  }
  const tEnd = frames[frames.length - 1].t;
  plans[id] = { d, A, B, fitA: videoFit(spec, A, start, tEnd), fitB: videoFit(spec, B, start, tEnd), frames };
  return plans[id];
}

/** The lamp over the table: a soft light on the table top. */
function tableLight(ctx: CanvasRenderingContext2D, cam: Camera) {
  const hw = TABLE_W / 2, hl = TABLE_L / 2;
  const q = [[-hw, -hl], [hw, -hl], [hw, hl], [-hw, hl]].map(([x, y]) => project(cam, [x, y, TABLE_H]));
  const c = project(cam, [0, 0, TABLE_H]);
  const r = Math.max(...q.map((p) => Math.hypot(p.x - c.x, p.y - c.y)));
  ctx.save();
  ctx.beginPath(); q.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y))); ctx.closePath(); ctx.clip();
  const g = ctx.createRadialGradient(c.x, c.y, 0, c.x, c.y, r);
  g.addColorStop(0, 'rgba(255,255,255,0.13)'); g.addColorStop(0.6, 'rgba(255,255,255,0.04)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, UW, UH);
  ctx.restore();
}

let big: HTMLCanvasElement | null = null;

/** Frame i of a drill's video onto a 720 x 900 canvas. */
function videoFrame(out: HTMLCanvasElement, id: string, i: number) {
  const plan = planVideo(id);
  const fr = plan.frames[i];
  const d = plan.d;
  const spec = animFor(d);
  const cam = videoCamera(plan, fr.p);

  // The hall, the table and the players, drawn large.
  big ??= document.createElement('canvas');
  if (big.width !== VW * SS) { big.width = VW * SS; big.height = VH * SS; }
  const b = big.getContext('2d')!;
  b.setTransform(U * SS, 0, 0, U * SS, 0, 0);
  const frame = frameAt(spec, fr.t);
  const who = frame.caption?.who ?? null;
  const pal: Palette = { ...PALETTE_HALL, path: who === 'opp' ? HALL.oppPath : HALL.mePath, hit: who === 'opp' ? HALL.opp : HALL.me };
  room(b, cam, UW, UH);
  const st = staticScene(cam, pal, spec.zones);
  const sc = buildScene(spec, fr.t, { frame, view: 'top', cam, pal, labels: { me: tr('anim.me'), opp: tr('anim.opp') } });
  const L = (l: number) => sc.prims.filter((p) => p.layer === l);
  draw(b, st.under); draw(b, L(L_FLOOR)); draw(b, L(L_UNDER)); draw(b, st.table); tableLight(b, cam);
  draw(b, L(L_BEHIND_NET)); draw(b, st.net); draw(b, L(L_FRONT));

  const ctx = out.getContext('2d')!;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(big, 0, 0, VW, VH);
  ctx.direction = 'rtl';

  // Who is who, for the first seconds: the name over each player's head.
  const la = i < LABELS ? 1 : Math.max(0, 1 - (i - LABELS) / 12);
  if (la > 0) {
    ctx.font = '22px AB'; ctx.textAlign = 'center';
    ctx.shadowColor = 'rgba(0,0,0,0.55)'; ctx.shadowBlur = 6;
    for (const l of sc.labels) {
      ctx.globalAlpha = la;
      ctx.fillStyle = l.text === tr('anim.me') ? HALL.me : HALL.labelOpp;
      ctx.fillText(l.text, l.x * U, l.y * U - 4);
    }
    ctx.globalAlpha = 1; ctx.shadowBlur = 0;
  }

  // A soft darkening at the edges, and the two fades that carry the text.
  const v = ctx.createRadialGradient(VW / 2, VH * 0.52, VH * 0.3, VW / 2, VH * 0.52, VH * 0.78);
  v.addColorStop(0, `${INK}0)`); v.addColorStop(1, `${INK}0.32)`);
  ctx.fillStyle = v; ctx.fillRect(0, 0, VW, VH);
  const top = ctx.createLinearGradient(0, 0, 0, 230);
  top.addColorStop(0, `${INK}0.86)`); top.addColorStop(0.55, `${INK}0.5)`); top.addColorStop(1, `${INK}0)`);
  ctx.fillStyle = top; ctx.fillRect(0, 0, VW, 230);
  const bot = ctx.createLinearGradient(0, VH - 230, 0, VH);
  bot.addColorStop(0, `${INK}0)`); bot.addColorStop(0.5, `${INK}0.55)`); bot.addColorStop(1, `${INK}0.9)`);
  ctx.fillStyle = bot; ctx.fillRect(0, VH - 230, VW, 230);

  // Title: the drill's name (800, as the app's screen titles), then its category and level, and our mark.
  ctx.textAlign = 'right'; ctx.fillStyle = '#FFFFFF';
  fit(ctx, d.name.he, 'AX', 38, 24, VW - 64 - 72);
  ctx.fillText(d.name.he, VW - 32, 66);
  ctx.font = '20px AS'; ctx.fillStyle = 'rgba(255,255,255,0.72)';
  ctx.fillText(`${tr(`cat.${d.category}`)} · ${tr(`level.${d.level}`)}`, VW - 32, 100);
  logo(ctx, 32, 34, 44);

  // The moment, at the bottom: a dot in the colour of the player on the ball, then the caption.
  // When it changes, the old one fades out, then the new one fades in.
  const caption = (text: string, w: 'me' | 'opp' | null, a: number) => {
    if (a <= 0) return;
    ctx.globalAlpha = a;
    const x1 = w ? VW - 62 : VW - 32;
    if (w) { ctx.fillStyle = w === 'opp' ? HALL.opp : HALL.me; ctx.beginPath(); ctx.arc(VW - 41, VH - 56, 9, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#FFFFFF'; ctx.textAlign = 'right';
    fit(ctx, text, 'AB', 32, 22, x1 - 230);
    ctx.fillText(text, x1, VH - 45);
    ctx.globalAlpha = 1;
  };
  let since = 0;
  while (since < 6 && i - since - 1 >= 0 && plan.frames[i - since - 1].cap === fr.cap) since++;
  const prev = i - since - 1 >= 0 ? plan.frames[i - since - 1] : null;
  const step = since + 1;
  if (step <= 3 && prev) caption(prev.cap, prev.who, 1 - step / 3);
  else if (step <= 6 && prev) caption(fr.cap, fr.who, (step - 3) / 3);
  else caption(fr.cap, fr.who, 1);

  // Slow motion, said only while it is on.
  if (fr.slow > 0.02) {
    ctx.globalAlpha = Math.min(1, fr.slow * 1.4);
    ctx.font = '21px AS'; ctx.textAlign = 'left'; ctx.fillStyle = 'rgba(255,255,255,0.86)';
    ctx.fillText('הילוך איטי', 56, VH - 47);
    ctx.fillStyle = HALL.me; ctx.beginPath(); ctx.arc(40, VH - 54, 6, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
  }

  // The last frames fade to the dark of the hall and the first ones come out of it, so the loop
  // dips to dark instead of jumping back to the start.
  const n = plan.frames.length;
  const dark = i >= n - FADE ? (i - (n - FADE) + 1) / FADE : i < FADE_IN ? 1 - (i + 1) / (FADE_IN + 1) : 0;
  if (dark > 0) { ctx.fillStyle = `${INK}${dark.toFixed(3)})`; ctx.fillRect(0, 0, VW, VH); }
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
  /** Plans a drill's video (camera places, timing, captions) and returns its number of frames. */
  videoPlan: (id: string) => planVideo(id).frames.length,
  /** Draws frame i of a drill's video onto a 720 x 900 canvas. */
  videoFrame: (canvas: HTMLCanvasElement, id: string, i: number) => videoFrame(canvas, id, i),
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
