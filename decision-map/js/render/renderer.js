// Canvas renderer with a pen-and-paper look. The same function draws the editor, the family view,
// thumbnails and the exported PNG, so they always look alike.
// The caller sets the transform so that 1 unit = 1 scene unit (see model.js).

import {
  layout, markPositions, markY, inkAbsolute, lineXAt, COL_W, PAGE_H, TITLE_BOTTOM, MARK_KEYS,
} from '../core/model.js';
import { rng, hashString, wobbleAt, starPath, squareEdges, ellipsePath } from '../core/geometry.js';
import { wrapText, stackBoxes, noteSide } from '../core/layout.js';
import { detectTextDir } from '../core/i18n.js';

export const FONT_STACK = 'system-ui, -apple-system, "Segoe UI", Roboto, "Noto Sans", "Noto Sans Hebrew", "Noto Sans Arabic", Arial, sans-serif';

export const THEMES = {
  light: {
    paper: '#fbf8f1',
    rule: 'rgba(60, 95, 140, 0.09)',
    sep: 'rgba(40, 40, 40, 0.13)',
    ink: '#1f3a5f',
    note: '#1c2737',
    fill: 'rgba(31, 58, 95, 0.10)',
    muted: 'rgba(28, 39, 55, 0.42)',
    red: '#b3261e',
    highlight: 'rgba(255, 205, 0, 0.38)',
    halo: 'rgba(11, 99, 197, 0.18)',
  },
  dark: {
    paper: '#20252b',
    rule: 'rgba(200, 215, 235, 0.06)',
    sep: 'rgba(255, 255, 255, 0.12)',
    ink: '#ece6d6',
    note: '#f3efe6',
    fill: 'rgba(236, 230, 214, 0.12)',
    muted: 'rgba(243, 239, 230, 0.45)',
    red: '#ff8a80',
    highlight: 'rgba(255, 214, 10, 0.28)',
    halo: 'rgba(143, 193, 239, 0.28)',
  },
};

const NOTE_FONT = 26;
const NOTE_LH = 33;
export const PEN_WIDTH = { ink: 3.2, red: 3.2, highlight: 22 };

const mid = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, p: ((a.p ?? 0.5) + (b.p ?? 0.5)) / 2, w: ((a.w ?? 0) + (b.w ?? 0)) / 2 });

/** Smooth stroke whose width can change along the way (pen pressure, hand tremor). */
function strokeVariable(ctx, pts, widthOf) {
  const n = pts.length;
  if (n === 0) return;
  if (n === 1) {
    ctx.beginPath();
    ctx.arc(pts[0].x, pts[0].y, widthOf(pts[0]) / 2, 0, Math.PI * 2);
    ctx.fillStyle = ctx.strokeStyle;
    ctx.fill();
    return;
  }
  if (n === 2) {
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    ctx.lineTo(pts[1].x, pts[1].y);
    ctx.lineWidth = widthOf(mid(pts[0], pts[1]));
    ctx.stroke();
    return;
  }
  let start = pts[0];
  for (let i = 1; i < n - 1; i++) {
    const ctrl = pts[i];
    const end = i === n - 2 ? pts[n - 1] : mid(pts[i], pts[i + 1]);
    ctx.beginPath();
    ctx.moveTo(start.x, start.y);
    ctx.quadraticCurveTo(ctrl.x, ctrl.y, end.x, end.y);
    ctx.lineWidth = widthOf(ctrl);
    ctx.stroke();
    start = end;
  }
}

function smoothPath(ctx, pts) {
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  if (pts.length === 1) { ctx.lineTo(pts[0].x + 0.1, pts[0].y); return; }
  for (let i = 1; i < pts.length - 1; i++) {
    const m = mid(pts[i], pts[i + 1]);
    ctx.quadraticCurveTo(pts[i].x, pts[i].y, m.x, m.y);
  }
  const last = pts[pts.length - 1];
  ctx.lineTo(last.x, last.y);
}

export function drawInkStroke(ctx, stroke, th) {
  const pts = stroke.points;
  if (!pts.length) return;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  if (stroke.color === 'highlight') {
    ctx.strokeStyle = th.highlight;
    ctx.lineWidth = stroke.width || PEN_WIDTH.highlight;
    smoothPath(ctx, pts);
    ctx.stroke();
  } else {
    ctx.strokeStyle = stroke.color === 'red' ? th.red : th.ink;
    const base = stroke.width || PEN_WIDTH.ink;
    strokeVariable(ctx, pts, (p) => base * (0.55 + 0.9 * (p.p ?? 0.5)));
  }
  ctx.restore();
}

function drawPaper(ctx, w, h, th) {
  ctx.fillStyle = th.paper;
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = th.rule;
  ctx.lineWidth = 1.2;
  for (let y = 150; y < h - 10; y += 50) {
    ctx.beginPath();
    ctx.moveTo(14, y);
    ctx.lineTo(w - 14, y);
    ctx.stroke();
  }
}

function drawSeparators(ctx, L, th) {
  ctx.save();
  ctx.strokeStyle = th.sep;
  ctx.lineWidth = 1.5;
  ctx.setLineDash([2, 10]);
  for (let i = 1; i < L.columns.length; i++) {
    const x = i * COL_W;
    ctx.beginPath();
    ctx.moveTo(x, 30);
    ctx.lineTo(x, PAGE_H - 30);
    ctx.stroke();
  }
  ctx.restore();
}

function setFont(ctx, size, weight = 400) {
  ctx.font = `${weight} ${size}px ${FONT_STACK}`;
}

function drawTitle(ctx, col, th, opts) {
  const o = col.option;
  const real = (o.title || '').trim();
  let text = real;
  let color = th.ink;
  if (!text) {
    if (!opts.editor) return;
    text = opts.placeholderTitle ? opts.placeholderTitle(col.index) : '';
    color = th.muted;
  }
  if (!text) return;
  let size = 38;
  setFont(ctx, size, 600);
  while (ctx.measureText(text).width > COL_W - 40 && size > 20) { size -= 2; setFont(ctx, size, 600); }
  const cx = col.x0 + COL_W / 2;
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.direction = detectTextDir(text) || 'ltr';
  ctx.fillText(text, cx, 76);
  if (real) {
    // A quick hand-drawn underline.
    const w = Math.min(ctx.measureText(text).width + 16, COL_W - 30);
    const r = rng(hashString(`${o.id}:u`));
    ctx.strokeStyle = th.ink;
    ctx.lineCap = 'round';
    const pts = [];
    for (let i = 0; i <= 8; i++) pts.push({ x: cx - w / 2 + (w * i) / 8, y: 94 + Math.sin(i / 2.3) * 1.6 + (r() - 0.5) * 1.4, p: 0.5 });
    strokeVariable(ctx, pts, () => 2.4);
  }
}

function drawHandLine(ctx, col, th) {
  const o = col.option;
  const l = o.line;
  const len = l.bottom - l.top;
  const steps = Math.max(8, Math.round(len / 14));
  const r = rng(hashString(`${o.id}:line`));
  const pts = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const edge = i === 0 || i === steps;
    pts.push({ x: col.x0 + l.x + wobbleAt(l.wobble, t), y: l.top + t * len, w: 3.7 + r() * 1.0 - (edge ? 0.9 : 0) });
  }
  ctx.save();
  ctx.strokeStyle = th.ink;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  strokeVariable(ctx, pts, (p) => p.w);
  ctx.restore();
}

function polyPath(ctx, pts, close) {
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
  if (close) ctx.closePath();
}

/** One mark (star / oval / square) in a hand-drawn style. Also used for the legend. */
export function drawMark(ctx, key, cx, cy, size, th, seed) {
  const r = rng(typeof seed === 'string' ? hashString(seed) : seed || 1);
  ctx.save();
  ctx.strokeStyle = th.ink;
  ctx.lineWidth = 3.4 * size;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const fill = () => {
    ctx.fillStyle = th.paper;
    ctx.fill();
    ctx.fillStyle = th.fill;
    ctx.fill();
  };
  if (key === 'best') {
    const pts = starPath(cx, cy, 25 * size, r);
    polyPath(ctx, pts.slice(0, 10), true);
    fill();
    polyPath(ctx, pts, false);
    ctx.stroke();
  } else if (key === 'worst') {
    const { corners, edges } = squareEdges(cx, cy, 19 * size, r);
    polyPath(ctx, corners, true);
    fill();
    for (const [a, b] of edges) {
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }
  } else {
    const pts = ellipsePath(cx, cy, 31 * size, 19 * size, r);
    ctx.beginPath();
    ctx.ellipse(cx, cy, 31 * size, 19 * size, 0, 0, Math.PI * 2);
    fill();
    smoothPath(ctx, pts);
    ctx.stroke();
  }
  ctx.restore();
}

function drawNotes(ctx, col, th) {
  const o = col.option;
  if (!o.line) return;
  const side = noteSide(o.line.x, COL_W);
  const pad = 42;
  const edge = 16;
  const lineX = col.x0 + o.line.x;
  const boxW = side === 'right' ? COL_W - o.line.x - pad - edge : o.line.x - pad - edge;
  const anchorX = side === 'right' ? lineX + pad : lineX - pad;
  setFont(ctx, NOTE_FONT, 400);
  const measure = (s) => ctx.measureText(s).width;
  const items = [];
  for (const key of MARK_KEYS) {
    const m = o.marks[key];
    const note = m && m.note ? m.note.trim() : '';
    if (!note) continue;
    const lines = wrapText(note, boxW, measure);
    items.push({ y: markY(o, key), lines, dir: detectTextDir(note) || 'ltr' });
  }
  if (!items.length) return;
  const tops = stackBoxes(items.map((it) => ({ y: it.y - NOTE_LH * 0.6, h: it.lines.length * NOTE_LH })), { gap: 10, minY: TITLE_BOTTOM, maxY: PAGE_H - 8 });
  ctx.fillStyle = th.note;
  ctx.textBaseline = 'alphabetic';
  // Align each note toward its mark.
  ctx.textAlign = side === 'right' ? 'left' : 'right';
  items.forEach((it, i) => {
    ctx.direction = it.dir;
    it.lines.forEach((ln, j) => ctx.fillText(ln, anchorX, tops[i] + NOTE_LH * 0.76 + j * NOTE_LH));
  });
}

function drawEmptyHint(ctx, col, th, text) {
  const cx = col.x0 + COL_W / 2;
  ctx.save();
  ctx.strokeStyle = th.muted;
  ctx.lineWidth = 2;
  ctx.setLineDash([6, 12]);
  ctx.beginPath();
  ctx.moveTo(cx, 220);
  ctx.lineTo(cx, 860);
  ctx.stroke();
  ctx.setLineDash([]);
  if (text) {
    setFont(ctx, 26, 500);
    ctx.textAlign = 'center';
    ctx.direction = detectTextDir(text) || 'ltr';
    const w = ctx.measureText(text).width + 24;
    ctx.fillStyle = th.paper;
    ctx.fillRect(cx - w / 2, 518, w, 44);
    ctx.fillStyle = th.muted;
    ctx.fillText(text, cx, 550);
  }
  ctx.restore();
}

function drawHandle(ctx, x, y, th) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, 10, 0, Math.PI * 2);
  ctx.fillStyle = th.paper;
  ctx.fill();
  ctx.strokeStyle = th.ink;
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.restore();
}

/**
 * Draw a whole drawing.
 * opts: { theme: 'light'|'dark', editor: bool, selected: {optionId,key}|null,
 *         placeholderTitle(i), emptyHint: string }
 */
export function drawScene(ctx, d, opts = {}) {
  const th = THEMES[opts.theme] || THEMES.light;
  const L = layout(d);
  ctx.save();
  drawPaper(ctx, L.width, L.height, th);
  drawSeparators(ctx, L, th);
  for (const col of L.columns) drawTitle(ctx, col, th, opts);
  const strokes = inkAbsolute(d);
  for (const s of strokes) if (s.color === 'highlight') drawInkStroke(ctx, s, th);
  for (const col of L.columns) {
    if (col.option.line) drawHandLine(ctx, col, th);
    else if (opts.editor) drawEmptyHint(ctx, col, th, opts.emptyHint);
  }
  for (const col of L.columns) drawNotes(ctx, col, th);
  for (const m of markPositions(d)) {
    if (opts.selected && opts.selected.optionId === m.optionId && opts.selected.key === m.key) {
      ctx.beginPath();
      ctx.arc(m.x, m.y, 40, 0, Math.PI * 2);
      ctx.fillStyle = th.halo;
      ctx.fill();
    }
    drawMark(ctx, m.key, m.x, m.y, 1, th, `${m.optionId}:${m.key}`);
  }
  if (opts.editor) {
    for (const col of L.columns) {
      const o = col.option;
      if (!o.line) continue;
      if (!o.marks.best) drawHandle(ctx, lineXAt(o, col.x0, o.line.top), o.line.top, th);
      if (!o.marks.worst) drawHandle(ctx, lineXAt(o, col.x0, o.line.bottom), o.line.bottom, th);
    }
  }
  for (const s of strokes) if (s.color !== 'highlight') drawInkStroke(ctx, s, th);
  ctx.restore();
}

/** The raw stroke while it is being drawn. */
export function drawLiveStroke(ctx, points, color, width, theme) {
  drawInkStroke(ctx, { points, color, width }, THEMES[theme] || THEMES.light);
}

/** Render a drawing into a canvas element of a given CSS size (used for thumbnails). */
export function renderToCanvas(canvas, d, { cssWidth, theme = 'light', maxHeight = Infinity } = {}) {
  const L = layout(d);
  let scale = cssWidth / L.width;
  if (L.height * scale > maxHeight) scale = maxHeight / L.height;
  const dpr = Math.min(globalThis.devicePixelRatio || 1, 2);
  canvas.style.width = `${Math.round(L.width * scale)}px`;
  canvas.style.height = `${Math.round(L.height * scale)}px`;
  canvas.width = Math.round(L.width * scale * dpr);
  canvas.height = Math.round(L.height * scale * dpr);
  const ctx = canvas.getContext('2d');
  ctx.setTransform(scale * dpr, 0, 0, scale * dpr, 0, 0);
  drawScene(ctx, d, { theme });
}
