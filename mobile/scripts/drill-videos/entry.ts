// Browser bundle for render.js: draws one video frame of a drill onto a canvas.
// Bundle with esbuild (see README.md). Pure domain code only: no React Native.
import { frameAt, cycleLength, type Caption, type Kind } from '@/domain/drills/anim';
import { animFor } from '@/domain/drills/animSpecs';
import { FREE_DRILLS } from '@/domain/drills/free';
import { buildScene, makeCamera, project, staticScene, PALETTE_DARK, L_BEHIND_NET, L_FLOOR, L_FRONT, L_UNDER, type Palette, type Prim, type ViewId } from '@/domain/drills/rig';
import { he } from '@/lib/i18n/he';
import premium from '../../supabase/seed/drills.premium.json';

const drills: any[] = [...FREE_DRILLS, ...(premium as any[])];
const tr = (k: string) => (he as Record<string, string>)[k] ?? k;

// The colours of a competition hall: red sports floor, blue table, blue barriers, dark walls.
// "Me" wears yellow and the partner white, so whoever is playing the ball is easy to follow,
// and the ball's path and the caption take the colour of the player who hit it.
export const HALL = {
  wall: '#17181C',
  floor: '#7A2E25',
  floorLit: '#93392D',
  barrier: '#1D3F94',
  barrierTop: '#E9EDF5',
  me: '#FFC42E',
  meInk: '#1B1606',
  opp: '#F1F3F7',
  oppBand: '#2C3442',
  text: '#F4F2EE',
  dim: '#B9B3AA',
};
const PAL: Palette = {
  ...PALETTE_DARK,
  // the hall's own table and marks, kept apart from the app's paper palette
  table: '#1D5FB4',
  tableSide: '#103E78',
  lines: '#F8FAFC',
  ball: '#FFFFFF',
  ballEdge: '#0F172A',
  path: '#FDE68A',
  hit: '#FACC15',
  zone: '#FACC15',
  floor: HALL.floor,
  leg: '#2A2D33',
  net: '#0E0F12',
  me: HALL.me,
  opp: HALL.opp,
  shorts: '#22252B',
  shoe: '#F4F4F4',
  shadow: '#000000',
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

// Output size and layout (4:5). The scene is drawn in view units (SW x SH) and scaled by K.
const W = 720, H = 900, HEAD = 104, BAND = 128, K = 2;
const SW = W / K, SH = (H - HEAD - BAND) / K;

/** The hall behind the table: barrier boards on the far side and the dark wall above them. */
function hall(ctx: CanvasRenderingContext2D, view: ViewId, cam: ReturnType<typeof makeCamera>) {
  ctx.fillStyle = HALL.floor; ctx.fillRect(0, 0, SW, SH);
  // Light from the lamp above the table.
  const c = project(cam, [0, 0, 0]);
  const g = ctx.createRadialGradient(c.x, c.y, 10, c.x, c.y, SW * 0.75);
  g.addColorStop(0, HALL.floorLit); g.addColorStop(1, HALL.floor);
  ctx.fillStyle = g; ctx.fillRect(0, 0, SW, SH);
  if (view === 'side') {
    // Barriers along the far side line of the court, 75 cm high, and the wall behind.
    const X = -3.2;
    const base: [number, number][] = [], top: [number, number][] = [];
    for (let y = -14; y <= 14; y += 1) {
      const a = project(cam, [X, y, 0]), b = project(cam, [X, y, 0.75]);
      base.push([a.x, a.y]); top.push([b.x, b.y]);
    }
    ctx.fillStyle = HALL.wall; ctx.beginPath(); ctx.moveTo(-50, -50); ctx.lineTo(SW + 50, -50);
    for (let i = top.length - 1; i >= 0; i--) ctx.lineTo(top[i][0], top[i][1]);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = HALL.barrier; ctx.beginPath();
    top.forEach((q, i) => (i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])));
    for (let i = base.length - 1; i >= 0; i--) ctx.lineTo(base[i][0], base[i][1]);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = HALL.barrierTop; ctx.lineWidth = 1; ctx.beginPath();
    top.forEach((q, i) => (i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]))); ctx.stroke();
  } else {
    // From above: barrier boards at the court's ends, if they are in the picture.
    for (const sy of [-1, 1]) {
      const pts = [[-4, sy * 5.6, 0], [4, sy * 5.6, 0], [4, sy * 5.6, 0.75], [-4, sy * 5.6, 0.75]].map((p) => project(cam, p as any));
      ctx.fillStyle = HALL.barrier; ctx.beginPath(); pts.forEach((q, i) => (i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y))); ctx.closePath(); ctx.fill();
    }
  }
}

const cams: Record<string, ReturnType<typeof makeCamera>> = {};
function camFor(view: ViewId) {
  if (!cams[view]) {
    const c = makeCamera(view, SW, SH, false, view === 'side' ? 8 : 10);
    // From the side the picture is wide and short: come closer, so the floor under it is not empty.
    if (view === 'side') {
      const k = 1.22;
      c.focal *= k;
      c.cx = SW / 2 + (c.cx - SW / 2) * k;
      c.cy = SH * 0.5 + (c.cy - SH * 0.5) * k - 8;
    }
    cams[view] = c;
  }
  return cams[view];
}

(window as any).TT = {
  list: () => drills.map((d) => ({ id: d.id, he: d.name.he, en: d.name.en })),
  /** Sim times at 30 fps, slowed around hits as in the app, and where the camera cuts. */
  times(id: string) {
    const d = drills.find((x) => x.id === id); const spec = animFor(d);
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
    const d = drills.find((x) => x.id === id); const spec = animFor(d);
    const frame = frameAt(spec, t);
    const who = frame.caption?.who ?? null;
    const moment = who === 'opp' ? HALL.opp : HALL.me;
    const pal: Palette = { ...PAL, path: moment, hit: moment, zone: HALL.me };
    const cam = camFor(view);
    const ctx = canvas.getContext('2d')!;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.direction = 'rtl';

    // Header: the drill's name on the dark wall.
    ctx.fillStyle = HALL.wall; ctx.fillRect(0, 0, W, HEAD);
    ctx.textAlign = 'right'; ctx.fillStyle = HALL.text;
    let fs = 40; ctx.font = `${fs}px RB`;
    while (ctx.measureText(d.name.he).width > W - 190 && fs > 24) { fs -= 2; ctx.font = `${fs}px RB`; }
    ctx.fillText(d.name.he, W - 32, 66);
    ctx.textAlign = 'left'; ctx.font = '26px BC'; ctx.fillStyle = HALL.dim; ctx.fillText('TT COACH', 32, 64);

    // The hall and the drill.
    ctx.save(); ctx.translate(0, HEAD); ctx.beginPath(); ctx.rect(0, 0, W, H - HEAD - BAND); ctx.clip(); ctx.scale(K, K);
    hall(ctx, view, cam);
    const st = staticScene(cam, pal, spec.zones);
    const scene = buildScene(spec, t, { frame, view, cam, pal, labels: { me: tr('anim.me'), opp: tr('anim.opp') } });
    const L = (l: number) => scene.prims.filter((p) => p.layer === l);
    draw(ctx, st.under); draw(ctx, L(L_FLOOR)); draw(ctx, L(L_UNDER)); draw(ctx, st.table); draw(ctx, L(L_BEHIND_NET)); draw(ctx, st.net); draw(ctx, L(L_FRONT));
    ctx.font = '13px RB'; ctx.textAlign = 'center';
    for (const l of scene.labels) { ctx.fillStyle = l.color; ctx.fillText(l.text, l.x, l.y); }
    ctx.restore();

    // Corner notes, like an editor's: the camera after a cut, and slow motion at a hit.
    const c = frame.contact; const slow = Math.max(c.me, c.opp) > 0.4;
    ctx.textAlign = 'right'; ctx.font = '22px RM';
    if (sinceCut < 1.6) { ctx.globalAlpha = Math.min(1, (1.6 - sinceCut) * 2); ctx.fillStyle = HALL.text; ctx.fillText(view === 'side' ? 'מהצד' : 'מלמעלה', W - 28, HEAD + 40); ctx.globalAlpha = 1; }
    if (slow) {
      ctx.textAlign = 'left'; ctx.fillStyle = HALL.text; ctx.font = '22px RM'; ctx.fillText('הילוך איטי', 56, HEAD + 40);
      ctx.fillStyle = '#FF3B30'; ctx.beginPath(); ctx.arc(38, HEAD + 33, 7, 0, Math.PI * 2); ctx.fill();
    }

    // The moment: what is happening now, in the colour of the player on the ball, and the hit count.
    const y0 = H - BAND;
    ctx.fillStyle = who === 'me' ? HALL.me : who === 'opp' ? HALL.oppBand : HALL.wall; ctx.fillRect(0, y0, W, BAND);
    const ink = who === 'me' ? HALL.meInk : HALL.text;
    ctx.fillStyle = ink; ctx.textAlign = 'right';
    let cf = 36; const cap = captionText(frame.caption); ctx.font = `${cf}px RB`;
    while (ctx.measureText(cap).width > W - 190 && cf > 22) { cf -= 2; ctx.font = `${cf}px RB`; }
    ctx.fillText(cap, W - 32, y0 + BAND / 2 + cf * 0.36);
    if (hits > 0) {
      ctx.textAlign = 'left'; ctx.font = '64px BC'; ctx.fillStyle = ink; ctx.globalAlpha = 0.9;
      ctx.fillText(String(hits).padStart(2, '0'), 32, y0 + BAND / 2 + 23); ctx.globalAlpha = 1;
    }
    return { contact: Math.max(c.me, c.opp) };
  },
};
