import { cycleLength, frameAt, NET_H, TOSS_SEC } from '../drills/anim';
import { ANIM_SPECS } from '../drills/animSpecs';
import { VIEW_SIZE, buildScene, dist3, makeCamera, PALETTE_DARK, project, racketAt, staticScene, strikeWorld, toWorld, VIEWS } from '../drills/rig';

const IDS = Object.keys(ANIM_SPECS);
const BALL_R = 0.02;

describe('drill demos look physically right', () => {
  it.each(IDS.map((id) => [id]))('%s: ball clears the net, bounces on the table, never jumps', (id) => {
    const spec = ANIM_SPECS[id];
    if (spec.moves?.length) return;
    const C = cycleLength(spec);
    const dt = 1 / 120;
    let prev: ReturnType<typeof frameAt> | null = null;
    for (let t = 0; t < 2 * C; t += dt) {
      const f = frameAt(spec, t);
      if (f.ball && prev?.ball && f.ball.opacity > 0.5 && prev.ball.opacity > 0.5) {
        const a = prev.ball;
        const b = f.ball;
        // Crossing the net line inside the posts: over the net with room for the ball.
        if ((a.y - 0.5) * (b.y - 0.5) < 0) {
          const q = (0.5 - a.y) / (b.y - a.y);
          const x = a.x + (b.x - a.x) * q;
          const h = a.h + (b.h - a.h) * q;
          if (x > -0.1 && x < 1.1) expect(h).toBeGreaterThan(NET_H + BALL_R);
        }
        // Continuous flight: never more than 15 cm between 1/120 s frames.
        expect(dist3(toWorld(a.x, a.y, a.h), toWorld(b.x, b.y, b.h))).toBeLessThan(0.15);
      }
      for (const bn of f.bounces) {
        expect(bn.x).toBeGreaterThan(0);
        expect(bn.x).toBeLessThan(1);
        expect(bn.y).toBeGreaterThan(0);
        expect(bn.y).toBeLessThan(1);
      }
      // Each shot's main bounce is on the receiver's half; a serve bounces on the server's half first.
      if (f.caption?.kind && f.path.length) {
        const recvHalf = (y: number) => (f.caption!.who === 'me' ? y > 0.5 : y < 0.5);
        expect(recvHalf(f.bounce!.y)).toBe(true);
        if (f.caption.kind === 'serve') expect(recvHalf(f.path[1].y)).toBe(false);
      }
      prev = f;
    }
  });

  it.each(IDS.map((id) => [id]))('%s: the racket meets the ball at every contact', (id) => {
    const spec = ANIM_SPECS[id];
    const C = cycleLength(spec);
    let checked = 0;
    const seen = new Set<string>();
    for (let t = 0; t < 2 * C; t += 1 / 30) {
      const f = frameAt(spec, t);
      for (const [side, pf] of [['me', f.me], ['opp', f.opp]] as const) {
        const s = pf?.prev;
        if (!s || seen.has(`${side}${s.t}`)) continue;
        seen.add(`${side}${s.t}`);
        const exact = frameAt(spec, s.t);
        const p = side === 'me' ? exact.me : exact.opp!;
        const { racket, handMiss } = racketAt(side, p, s.t);
        // The arm really reaches; the racket centre is at the contact point.
        expect(handMiss).toBeLessThan(0.01);
        expect(dist3(racket, strikeWorld(s))).toBeLessThan(0.03);
        if (exact.ball && !spec.moves?.length) {
          const b = exact.ball;
          expect(dist3(toWorld(b.x, b.y, b.h), racket)).toBeLessThan(0.05);
        }
        checked++;
      }
    }
    if (spec.moves?.length && !spec.moves.some((m) => m.stroke)) return;
    expect(checked).toBeGreaterThan(0);
  });

  it('the serve toss goes up at least 16 cm from an open palm and falls onto the racket', () => {
    const spec = ANIM_SPECS.sv_short;
    const C = cycleLength(spec);
    const hs: number[] = [];
    for (let left = TOSS_SEC - 0.01; left > 0; left -= 0.01) {
      const f = frameAt(spec, C - left);
      expect(f.toss).toBe(true);
      hs.push(f.ball!.h);
    }
    const start = hs[0];
    const top = Math.max(...hs);
    expect(start).toBeGreaterThanOrEqual(0);
    expect(top - start).toBeGreaterThan(0.16);
    // Hit on the way down, behind the end line.
    expect(hs[hs.length - 1]).toBeLessThan(top);
    expect(frameAt(spec, C - 0.01).ball!.y).toBeLessThan(0);
  });

  it('every view keeps the table and both players in the picture', () => {
    // Collected and checked once: an expect per point took minutes.
    const bad: string[] = [];
    for (const view of VIEWS) {
      const { W, H } = VIEW_SIZE[view];
      const cam = makeCamera(view, W, H);
      for (const p of [toWorld(0, 0, 0), toWorld(1, 0, 0), toWorld(0, 1, 0), toWorld(1, 1, 0)]) {
        const q = project(cam, p);
        expect(q.x).toBeGreaterThan(0);
        expect(q.x).toBeLessThan(W);
        expect(q.y).toBeGreaterThan(0);
        expect(q.y).toBeLessThan(H);
      }
      const st = staticScene(cam, PALETTE_DARK, [{ x: 0.25, depth: 'long' }]);
      expect(st.table.length).toBeGreaterThan(4);
      for (const id of Object.keys(ANIM_SPECS)) {
        const spec = ANIM_SPECS[id];
        for (let t = 0; t < cycleLength(spec); t += 0.1) {
          const s = buildScene(spec, t, { view, cam, pal: PALETTE_DARK, labels: { me: 'me', opp: 'opp' } });
          for (const pr of s.prims) {
            const pts = pr.k === 'line' ? [pr.a, pr.b] : pr.k === 'circle' ? [pr.c] : pr.pts;
            for (const [x, y] of pts) if (!Number.isFinite(x) || !Number.isFinite(y)) bad.push(`${id} ${view} ${t.toFixed(1)} ${pr.k}`);
          }
          // Both players (their heads) stay in the picture.
          for (const l of s.labels) {
            if (!(l.x > 0 && l.x < W && l.y > 0 && l.y < H)) bad.push(`${id} ${view} ${t.toFixed(1)} out of the picture`);
          }
        }
      }
    }
    expect(bad).toEqual([]);
  });

  it('mirrors the picture for left-handers', () => {
    const r = makeCamera('top', 360, 400, false);
    const l = makeCamera('top', 360, 400, true);
    const p = toWorld(0.8, 0.2, 0);
    expect(project(l, p).x).toBeCloseTo(360 - project(r, p).x, 6);
  });
});
