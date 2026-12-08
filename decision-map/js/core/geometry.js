// Pure geometry helpers for the hand-drawn look. No DOM access – safe to test in Node.

export const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const round1 = (v) => Math.round(v * 10) / 10;

/** FNV-1a string hash → unsigned 32-bit int. */
export function hashString(str) {
  let h = 2166136261;
  const s = String(str);
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** Small seeded PRNG (mulberry32). Same seed → same sequence, so shapes look stable. */
export function rng(seed) {
  let a = (typeof seed === 'string' ? hashString(seed) : Number(seed) || 0) >>> 0;
  return function next() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Least-squares fit of x as a function of y: x = a + b*y (good for near-vertical strokes). */
export function fitVertical(points) {
  const n = points.length;
  let mx = 0;
  let my = 0;
  for (const p of points) { mx += p.x; my += p.y; }
  mx /= n; my /= n;
  let num = 0;
  let den = 0;
  for (const p of points) {
    const dy = p.y - my;
    num += dy * (p.x - mx);
    den += dy * dy;
  }
  const b = den === 0 ? 0 : num / den;
  return { a: mx - b * my, b, meanX: mx, meanY: my };
}

export const WOBBLE_SAMPLES = 24;

function interpResidual(res, y) {
  if (y <= res[0].y) return res[0].r;
  const last = res[res.length - 1];
  if (y >= last.y) return last.r;
  for (let i = 0; i < res.length - 1; i++) {
    const p = res[i];
    const q = res[i + 1];
    if (y >= p.y && y <= q.y) {
      const span = q.y - p.y;
      return span === 0 ? (p.r + q.r) / 2 : lerp(p.r, q.r, (y - p.y) / span);
    }
  }
  return 0;
}

/**
 * Turn a free-hand stroke into a vertical line that still looks hand drawn.
 * The tilt is removed, but a fraction (`keep`) of the hand's wobble is kept.
 * Returns { x, top, bottom, wobble[] } or null when the stroke is too short.
 */
export function straighten(points, { minLength = 60, keep = 0.35, maxDx = 7, seed = 1 } = {}) {
  if (!Array.isArray(points) || points.length < 2) return null;
  let top = Infinity;
  let bottom = -Infinity;
  for (const p of points) {
    if (p.y < top) top = p.y;
    if (p.y > bottom) bottom = p.y;
  }
  if (bottom - top < minLength) return null;
  const { a, b } = fitVertical(points);
  const x = a + b * ((top + bottom) / 2);
  const res = points.map((p) => ({ y: p.y, r: p.x - (a + b * p.y) })).sort((p, q) => p.y - q.y);
  const rand = rng(seed);
  const raw = [];
  for (let i = 0; i < WOBBLE_SAMPLES; i++) {
    const t = i / (WOBBLE_SAMPLES - 1);
    const y = top + t * (bottom - top);
    // A little synthetic tremor so even a perfectly straight mouse line looks hand made.
    raw.push(clamp(interpResidual(res, y) * keep + (rand() - 0.5) * 1.6, -maxDx, maxDx));
  }
  const wobble = raw.map((v, i) => {
    const prev = raw[Math.max(0, i - 1)];
    const next = raw[Math.min(raw.length - 1, i + 1)];
    return round1((prev + 2 * v + next) / 4);
  });
  return { x: round1(x), top: round1(top), bottom: round1(bottom), wobble };
}

/** Interpolated horizontal offset of a line at relative position t (0 = top, 1 = bottom). */
export function wobbleAt(wobble, t) {
  if (!Array.isArray(wobble) || wobble.length === 0) return 0;
  if (wobble.length === 1) return wobble[0];
  const tt = clamp(Number.isFinite(t) ? t : 0, 0, 1) * (wobble.length - 1);
  const i = Math.floor(tt);
  if (i >= wobble.length - 1) return wobble[wobble.length - 1];
  return lerp(wobble[i], wobble[i + 1], tt - i);
}

export function distToSegment(px, py, ax, ay, bx, by) {
  const dx = bx - ax;
  const dy = by - ay;
  const len2 = dx * dx + dy * dy;
  let t = len2 === 0 ? 0 : ((px - ax) * dx + (py - ay) * dy) / len2;
  t = clamp(t, 0, 1);
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}

/** True if (x, y) is within r of the polyline. */
export function polylineHit(points, x, y, r) {
  if (!points || points.length === 0) return false;
  if (points.length === 1) return Math.hypot(points[0].x - x, points[0].y - y) <= r;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1];
    const b = points[i];
    if (distToSegment(x, y, a.x, a.y, b.x, b.y) <= r) return true;
  }
  return false;
}

export function bbox(points) {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const p of points) {
    if (p.x < minX) minX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.x > maxX) maxX = p.x;
    if (p.y > maxY) maxY = p.y;
  }
  return { minX, minY, maxX, maxY, cx: (minX + maxX) / 2, cy: (minY + maxY) / 2 };
}

// ---- Hand-drawn shapes. They return plain points so any renderer can stroke them. ----

/** Five-point star drawn as one stroke that overshoots its start a little, like a pen would. */
export function starPath(cx, cy, R, rand) {
  const pts = [];
  const inner = R * 0.42;
  for (let i = 0; i < 10; i++) {
    const ang = -Math.PI / 2 + (i * Math.PI) / 5;
    const rr = (i % 2 === 0 ? R : inner) * (1 + (rand() - 0.5) * 0.08);
    pts.push({ x: cx + Math.cos(ang) * rr + (rand() - 0.5) * 1.2, y: cy + Math.sin(ang) * rr + (rand() - 0.5) * 1.2 });
  }
  const first = pts[0];
  const second = pts[1];
  pts.push({ x: first.x + (rand() - 0.5) * 1.5, y: first.y + (rand() - 0.5) * 1.5 });
  pts.push({ x: lerp(first.x, second.x, 0.18), y: lerp(first.y, second.y, 0.18) });
  return pts;
}

/** Square whose four edges overshoot the corners slightly. */
export function squareEdges(cx, cy, half, rand) {
  const base = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  const corners = base.map(([sx, sy]) => ({ x: cx + sx * half + (rand() - 0.5) * 3.2, y: cy + sy * half + (rand() - 0.5) * 3.2 }));
  const edges = corners.map((a, i) => {
    const b = corners[(i + 1) % 4];
    const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    const ux = (b.x - a.x) / len;
    const uy = (b.y - a.y) / len;
    const o1 = 1.5 + rand() * 2.5;
    const o2 = 1.5 + rand() * 2.5;
    return [{ x: a.x - ux * o1, y: a.y - uy * o1 }, { x: b.x + ux * o2, y: b.y + uy * o2 }];
  });
  return { corners, edges };
}

/** Oval drawn as a loop that does not close perfectly. */
export function ellipsePath(cx, cy, rx, ry, rand) {
  const pts = [];
  const a0 = -2.4 + rand() * 0.5;
  const total = Math.PI * 2 * 1.08;
  const phase = rand() * Math.PI * 2;
  const steps = 44;
  for (let i = 0; i <= steps; i++) {
    const s = i / steps;
    const th = a0 + s * total;
    const k = 1 + 0.06 * s + 0.025 * Math.sin(3 * th + phase);
    pts.push({ x: cx + Math.cos(th) * rx * k, y: cy + Math.sin(th) * ry * k });
  }
  return pts;
}
