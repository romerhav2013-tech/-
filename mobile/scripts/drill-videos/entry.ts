import { frameAt, cycleLength } from '@/domain/drills/anim';
import { animFor } from '@/domain/drills/animSpecs';
import { FREE_DRILLS } from '@/domain/drills/free';
import { buildScene, makeCamera, staticScene, PALETTE_DARK, VIEW_SIZE, L_BEHIND_NET, L_FLOOR, L_FRONT, L_UNDER, type Prim, type ViewId } from '@/domain/drills/rig';
import premium from '../../supabase/seed/drills.premium.json';

const drills: any[] = [...FREE_DRILLS, ...(premium as any[])];
const SLOW_ME = 0.2, SLOW_OPP = 0.45;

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

(window as any).TT = {
  list: () => drills.map((d) => ({ id: d.id, he: d.name.he, en: d.name.en })),
  // Times at 30 fps, slowed around hits as in the app, covering `cycles` cycles from -1.
  times(id: string, cycles: number) {
    const d = drills.find((x) => x.id === id); const spec = animFor(d);
    const end = -1 + Math.max(4, Math.min(12, cycleLength(spec) * cycles));
    const out: number[] = []; let t = -1;
    while (t < end && out.length < 900) {
      out.push(t);
      const c = frameAt(spec, t).contact;
      t += (1 / 30) * Math.min(1 - (1 - SLOW_ME) * c.me, 1 - (1 - SLOW_OPP) * c.opp);
    }
    return out;
  },
  render(canvas: HTMLCanvasElement, id: string, view: ViewId, t: number, scale: number) {
    const d = drills.find((x) => x.id === id); const spec = animFor(d);
    const { W, H } = VIEW_SIZE[view]; const pal = PALETTE_DARK;
    const cam = makeCamera(view, W, H, false);
    const st = staticScene(cam, pal, spec.zones);
    const scene = buildScene(spec, t, { frame: frameAt(spec, t), view, cam, pal, labels: { me: 'אני', opp: 'שותף' } });
    const ctx = canvas.getContext('2d')!;
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ctx.fillStyle = pal.floor; ctx.fillRect(0, 0, W, H);
    const L = (l: number) => scene.prims.filter((p) => p.layer === l);
    draw(ctx, st.under); draw(ctx, L(L_FLOOR)); draw(ctx, L(L_UNDER)); draw(ctx, st.table); draw(ctx, L(L_BEHIND_NET)); draw(ctx, st.net); draw(ctx, L(L_FRONT));
    ctx.font = 'bold 13px "DejaVu Sans"'; ctx.textAlign = 'center';
    for (const l of scene.labels) { ctx.fillStyle = l.color; ctx.fillText(l.text, l.x, l.y); }
    const c = frameAt(spec, t).contact;
    return Math.max(c.me, c.opp) > 0.4;
  },
};
