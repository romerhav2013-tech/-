// Browser bundle for render.js: draws one video frame, or one still picture, of a drill onto a
// canvas. Bundle with esbuild (see README.md). Pure domain code only: no React Native.
import { frameAt, cycleLength, type Caption, type Kind } from '@/domain/drills/anim';
import { animFor } from '@/domain/drills/animSpecs';
import { FREE_DRILLS } from '@/domain/drills/free';
import { buildScene, makeCamera, project, staticScene, HALL, PALETTE_HALL, L_BEHIND_NET, L_FLOOR, L_FRONT, L_UNDER, type Camera, type Palette, type Prim, type ViewId } from '@/domain/drills/rig';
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

/** The first moment the player ("me") meets the ball, for a still that shows the drill's stroke. */
function stillTime(d: any): number {
  const spec = animFor(d);
  const cyc = cycleLength(spec);
  let best = -1, bestC = 0;
  for (let t = 0; t < cyc * 2; t += 1 / 120) {
    const c = frameAt(spec, t).contact.me;
    if (c > bestC + 0.01) { bestC = c; best = t; }
    if (bestC > 0.97 && c < bestC - 0.2) break;
  }
  return best >= 0 && bestC > 0.5 ? best : cyc * 0.4;
}

(window as any).TT = {
  list: () => drills.map((d) => ({ id: d.id, he: d.name.he, en: d.name.en })),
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
  /**
   * A still of the drill for its card: the room only, no text, at the moment the player hits.
   * view 'side' for the drill pictures, 'player' (behind the player) for the welcome picture.
   */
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
