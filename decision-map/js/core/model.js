// The drawing model: options (columns), their vertical lines, the three marks, notes and free ink.
// Pure functions only. Every operation returns a NEW drawing (the old one is never mutated),
// which makes undo/redo simple.
//
// Coordinates are "scene units": each column is COL_W wide and the page is PAGE_H tall.
// The renderer scales the scene to whatever screen it is shown on.

import { clamp, round1, bbox, polylineHit, wobbleAt, straighten } from './geometry.js';

export const COL_W = 500;
export const PAGE_H = 1000;
export const TITLE_BOTTOM = 120;
export const LINE_MIN_Y = 140;
export const LINE_MAX_Y = 975;
export const MIN_LINE_LEN = 60;
export const MIN_OPTIONS = 2;
export const MAX_OPTIONS = 3;
/** best = star (top of the line), likely = oval, worst = square (bottom of the line). */
export const MARK_KEYS = ['best', 'likely', 'worst'];
export const ANCHOR_DIST = 110;
export const MAX_NOTE = 400;
export const MAX_TITLE = 60;
export const INK_COLORS = ['ink', 'red', 'highlight'];

export function newId() {
  const c = globalThis.crypto;
  if (c && typeof c.randomUUID === 'function') return c.randomUUID();
  const bytes = new Uint8Array(16);
  if (c && typeof c.getRandomValues === 'function') c.getRandomValues(bytes);
  else for (let i = 0; i < 16; i++) bytes[i] = Math.floor(Math.random() * 256);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

const clone = (o) => structuredClone(o);
const str = (v) => (typeof v === 'string' ? v : '');

function mutate(d, fn) {
  const nd = clone(d);
  fn(nd);
  return nd;
}

export function createOption(title = '') {
  return { id: newId(), title: str(title).slice(0, MAX_TITLE), line: null, marks: { best: null, likely: null, worst: null } };
}

export function createDrawing({ dir = 'rtl', titles = ['', ''] } = {}) {
  const list = (Array.isArray(titles) ? titles : []).slice(0, MAX_OPTIONS);
  while (list.length < MIN_OPTIONS) list.push('');
  return { v: 1, dir: dir === 'ltr' ? 'ltr' : 'rtl', options: list.map((t) => createOption(t)), ink: [] };
}

// ---- Layout ----

/** Items in visual left-to-right order. Right-to-left languages put the first option on the right. */
export function columnOrder(items, dir) {
  return dir === 'rtl' ? [...items].reverse() : [...items];
}

export function layout(d) {
  const visual = columnOrder(d.options, d.dir);
  return {
    width: d.options.length * COL_W,
    height: PAGE_H,
    columns: visual.map((o, vi) => ({ optionId: o.id, option: o, index: d.options.indexOf(o), x0: vi * COL_W })),
  };
}

export function findOption(d, id) {
  return d.options.find((o) => o.id === id) || null;
}

export function columnAt(d, x) {
  const L = layout(d);
  const vi = clamp(Math.floor(x / COL_W), 0, L.columns.length - 1);
  return L.columns[vi];
}

export function columnOf(d, optionId) {
  return layout(d).columns.find((c) => c.optionId === optionId) || null;
}

/** y position of a mark, or null if the mark (or the line) is missing. */
export function markY(option, key) {
  const l = option.line;
  if (!l || !option.marks[key]) return null;
  if (key === 'best') return l.top;
  if (key === 'worst') return l.bottom;
  return option.marks.likely.y;
}

export function lineXAt(option, x0, y) {
  const l = option.line;
  const t = l.bottom === l.top ? 0 : (y - l.top) / (l.bottom - l.top);
  return x0 + l.x + wobbleAt(l.wobble, t);
}

export function markPositions(d) {
  const out = [];
  for (const col of layout(d).columns) {
    const o = col.option;
    if (!o.line) continue;
    for (const key of MARK_KEYS) {
      const y = markY(o, key);
      if (y == null) continue;
      out.push({ optionId: o.id, key, x: lineXAt(o, col.x0, y), y, note: o.marks[key].note || '' });
    }
  }
  return out;
}

// ---- Lines and marks ----

/** Build a line from a raw stroke given in column-local coordinates. */
export function lineFromStroke(localPoints, seed = 1) {
  return straighten(localPoints, { minLength: MIN_LINE_LEN, seed });
}

function clampLikely(o) {
  if (o.marks.likely) o.marks.likely.y = round1(clamp(o.marks.likely.y, o.line.top, o.line.bottom));
}
function setTop(o, y) {
  o.line.top = round1(clamp(y, LINE_MIN_Y, o.line.bottom - MIN_LINE_LEN));
  clampLikely(o);
}
function setBottom(o, y) {
  o.line.bottom = round1(clamp(y, o.line.top + MIN_LINE_LEN, LINE_MAX_Y));
  clampLikely(o);
}

/** Set (or replace) an option's line. The oval keeps its relative position on the new line. */
export function setLine(d, optionId, line) {
  if (!line) return d;
  return mutate(d, (nd) => {
    const o = findOption(nd, optionId);
    if (!o) return;
    const top = clamp(line.top, LINE_MIN_Y, LINE_MAX_Y - MIN_LINE_LEN);
    const bottom = clamp(line.bottom, top + MIN_LINE_LEN, LINE_MAX_Y);
    const old = o.line;
    if (old && o.marks.likely) {
      const t = old.bottom === old.top ? 0.5 : (o.marks.likely.y - old.top) / (old.bottom - old.top);
      o.marks.likely.y = round1(top + clamp(t, 0, 1) * (bottom - top));
    }
    o.line = {
      x: round1(clamp(line.x, 30, COL_W - 30)),
      top: round1(top),
      bottom: round1(bottom),
      wobble: (Array.isArray(line.wobble) ? line.wobble : []).filter(Number.isFinite).slice(0, 64),
    };
  });
}

/**
 * Place a mark on an option's line.
 * The star always sits on the top end and the square on the bottom end (that is what the
 * method means by "range"): tapping above/below the line extends it to the tap.
 */
export function placeMark(d, optionId, key, y) {
  if (!MARK_KEYS.includes(key)) return d;
  return mutate(d, (nd) => {
    const o = findOption(nd, optionId);
    if (!o || !o.line) return;
    const prev = o.marks[key];
    const note = prev ? prev.note || '' : '';
    if (key === 'best') {
      if (y < o.line.top) setTop(o, y);
      o.marks.best = { note };
    } else if (key === 'worst') {
      if (y > o.line.bottom) setBottom(o, y);
      o.marks.worst = { note };
    } else {
      o.marks.likely = { y: round1(clamp(y, o.line.top, o.line.bottom)), note };
    }
  });
}

/** Drag a mark. Dragging the star/square changes the line's length. */
export function moveMark(d, optionId, key, y) {
  return mutate(d, (nd) => {
    const o = findOption(nd, optionId);
    if (!o || !o.line) return;
    if (key === 'best' || key === 'top') setTop(o, y);
    else if (key === 'worst' || key === 'bottom') setBottom(o, y);
    else if (key === 'likely' && o.marks.likely) o.marks.likely.y = round1(clamp(y, o.line.top, o.line.bottom));
  });
}

export function moveLineEnd(d, optionId, end, y) {
  return moveMark(d, optionId, end === 'top' ? 'top' : 'bottom', y);
}

/** Handwriting anchored to a mark stays where it is on the page when the mark goes away. */
function detachInk(nd, o, key) {
  const my = markY(o, key);
  if (my == null) return;
  for (const s of nd.ink) {
    if (s.optionId === o.id && s.mark === key) {
      s.points = s.points.map(([x, y, p]) => [x, round1(y + my), p]);
      s.mark = null;
    }
  }
}

export function removeMark(d, optionId, key) {
  return mutate(d, (nd) => {
    const o = findOption(nd, optionId);
    if (!o || !o.marks[key]) return;
    detachInk(nd, o, key);
    o.marks[key] = null;
  });
}

export function clearLine(d, optionId) {
  return mutate(d, (nd) => {
    const o = findOption(nd, optionId);
    if (!o || !o.line) return;
    for (const key of MARK_KEYS) detachInk(nd, o, key);
    o.marks = { best: null, likely: null, worst: null };
    o.line = null;
  });
}

export function setNote(d, optionId, key, text) {
  return mutate(d, (nd) => {
    const o = findOption(nd, optionId);
    if (!o || !o.marks[key]) return;
    o.marks[key].note = str(text).replace(/\s+$/u, '').slice(0, MAX_NOTE);
  });
}

export function setTitle(d, optionId, title) {
  return mutate(d, (nd) => {
    const o = findOption(nd, optionId);
    if (o) o.title = str(title).trim().slice(0, MAX_TITLE);
  });
}

export function setDir(d, dir) {
  return mutate(d, (nd) => { nd.dir = dir === 'ltr' ? 'ltr' : 'rtl'; });
}

export function addOption(d, title = '') {
  if (d.options.length >= MAX_OPTIONS) return d;
  return mutate(d, (nd) => { nd.options.push(createOption(title)); });
}

export function removeOption(d, optionId) {
  if (d.options.length <= MIN_OPTIONS || !findOption(d, optionId)) return d;
  return mutate(d, (nd) => {
    nd.options = nd.options.filter((o) => o.id !== optionId);
    nd.ink = nd.ink.filter((s) => s.optionId !== optionId);
  });
}

// ---- Free ink ----
// Each stroke is anchored to the column where the pen went down, so it moves with its column
// when columns are added or the column order changes. A short stroke written next to a mark is
// also anchored to that mark, so handwritten notes follow the mark when it is dragged.

export function anchorFor(d, absPoints) {
  const b = bbox(absPoints);
  const col = columnAt(d, absPoints[0].x);
  const o = col.option;
  let mark = null;
  if (o.line && b.maxY - b.minY <= ANCHOR_DIST * 2) {
    let bestDist = Infinity;
    for (const key of MARK_KEYS) {
      const y = markY(o, key);
      if (y == null) continue;
      const dist = Math.abs(y - b.cy);
      if (dist < ANCHOR_DIST && dist < bestDist) { bestDist = dist; mark = key; }
    }
  }
  return { optionId: o.id, x0: col.x0, mark, baseY: mark ? markY(o, mark) : 0 };
}

/** absPoints: [{x, y, p}] in scene coordinates (p = pen pressure 0..1). */
export function addInk(d, absPoints, { color = 'ink', width = 3.2, id = newId() } = {}) {
  if (!Array.isArray(absPoints) || absPoints.length === 0) return d;
  const a = anchorFor(d, absPoints);
  return mutate(d, (nd) => {
    nd.ink.push({
      id,
      optionId: a.optionId,
      mark: a.mark,
      color: INK_COLORS.includes(color) ? color : 'ink',
      width: round1(width),
      points: absPoints.map((p) => [round1(p.x - a.x0), round1(p.y - a.baseY), Math.round(clamp(p.p ?? 0.5, 0, 1) * 100) / 100]),
    });
  });
}

/** Strokes with absolute scene coordinates, ready to render or hit-test. */
export function inkAbsolute(d) {
  const cols = new Map(layout(d).columns.map((c) => [c.optionId, c]));
  const out = [];
  for (const s of d.ink) {
    const col = cols.get(s.optionId);
    if (!col) continue;
    const baseY = s.mark ? markY(col.option, s.mark) ?? 0 : 0;
    out.push({ id: s.id, color: s.color, width: s.width, points: s.points.map(([x, y, p]) => ({ x: x + col.x0, y: y + baseY, p })) });
  }
  return out;
}

export function inkHits(d, x, y, r) {
  return inkAbsolute(d).filter((s) => polylineHit(s.points, x, y, r + s.width / 2)).map((s) => s.id);
}

export function removeInk(d, ids) {
  if (!ids || ids.length === 0) return d;
  const set = new Set(ids);
  return mutate(d, (nd) => { nd.ink = nd.ink.filter((s) => !set.has(s.id)); });
}

// ---- Hit testing ----

export function hitTest(d, x, y, r = 30) {
  let hit = null;
  let best = Infinity;
  for (const m of markPositions(d)) {
    const dist = Math.hypot(m.x - x, m.y - y);
    if (dist <= r && dist < best) { best = dist; hit = { type: 'mark', optionId: m.optionId, key: m.key }; }
  }
  if (hit) return hit;
  const L = layout(d);
  for (const col of L.columns) {
    const o = col.option;
    if (!o.line) continue;
    for (const end of ['top', 'bottom']) {
      const ey = o.line[end];
      const dist = Math.hypot(lineXAt(o, col.x0, ey) - x, ey - y);
      if (dist <= r && dist < best) { best = dist; hit = { type: 'end', optionId: o.id, end }; }
    }
  }
  if (hit) return hit;
  if (x < 0 || x > L.width || y < 0 || y > PAGE_H) return null;
  const col = columnAt(d, x);
  if (y < TITLE_BOTTOM) return { type: 'title', optionId: col.optionId };
  return { type: 'column', optionId: col.optionId };
}

// ---- Summaries ----

export function completeness(d) {
  const options = d.options.map((o) => ({
    optionId: o.id,
    title: o.title,
    line: !!o.line,
    best: !!o.marks.best,
    likely: !!o.marks.likely,
    worst: !!o.marks.worst,
    notes: MARK_KEYS.filter((k) => o.marks[k] && o.marks[k].note && o.marks[k].note.trim()).length,
  }));
  return { options, total: options.length, complete: options.filter((o) => o.best && o.likely && o.worst).length };
}

/**
 * Plain-text description of the drawing (for screen readers and the text version).
 * labels: { option(i) → string, mark(key) → string, noNote, noLine, lineOnly }
 */
export function describe(d, labels) {
  return d.options.map((o, i) => {
    const name = o.title || labels.option(i);
    if (!o.line) return { name, items: [], status: labels.noLine };
    const items = [];
    for (const key of MARK_KEYS) {
      if (!o.marks[key]) continue;
      items.push({ key, label: labels.mark(key), note: (o.marks[key].note || '').trim() || labels.noNote });
    }
    return { name, items, status: items.length ? '' : labels.lineOnly };
  });
}

// ---- Loading saved data safely ----

export function normalizeDrawing(raw) {
  if (!raw || typeof raw !== 'object' || !Array.isArray(raw.options)) return createDrawing();
  const options = raw.options.slice(0, MAX_OPTIONS).map((o) => {
    const opt = { id: str(o && o.id) || newId(), title: str(o && o.title).slice(0, MAX_TITLE), line: null, marks: { best: null, likely: null, worst: null } };
    const l = o && o.line;
    if (l && [l.x, l.top, l.bottom].every(Number.isFinite)) {
      const top = clamp(l.top, LINE_MIN_Y, LINE_MAX_Y - MIN_LINE_LEN);
      const bottom = clamp(l.bottom, top + MIN_LINE_LEN, LINE_MAX_Y);
      opt.line = { x: clamp(l.x, 30, COL_W - 30), top, bottom, wobble: Array.isArray(l.wobble) ? l.wobble.filter(Number.isFinite).slice(0, 64) : [] };
      for (const k of MARK_KEYS) {
        const m = o.marks && o.marks[k];
        if (!m || typeof m !== 'object') continue;
        const note = str(m.note).slice(0, MAX_NOTE);
        if (k === 'likely') {
          if (Number.isFinite(m.y)) opt.marks.likely = { y: clamp(m.y, top, bottom), note };
        } else {
          opt.marks[k] = { note };
        }
      }
    }
    return opt;
  });
  while (options.length < MIN_OPTIONS) options.push(createOption());
  const ids = new Set();
  for (const o of options) {
    if (ids.has(o.id)) o.id = newId();
    ids.add(o.id);
  }
  const ink = (Array.isArray(raw.ink) ? raw.ink : [])
    .filter((s) => s && ids.has(s.optionId) && Array.isArray(s.points))
    .map((s) => {
      const o = options.find((x) => x.id === s.optionId);
      return {
        id: str(s.id) || newId(),
        optionId: s.optionId,
        mark: MARK_KEYS.includes(s.mark) && o.marks[s.mark] ? s.mark : null,
        color: INK_COLORS.includes(s.color) ? s.color : 'ink',
        width: Number.isFinite(s.width) ? clamp(s.width, 0.5, 40) : 3.2,
        points: s.points
          .filter((p) => Array.isArray(p) && Number.isFinite(p[0]) && Number.isFinite(p[1]))
          .map((p) => [p[0], p[1], Number.isFinite(p[2]) ? clamp(p[2], 0, 1) : 0.5]),
      };
    })
    .filter((s) => s.points.length > 0);
  return { v: 1, dir: raw.dir === 'ltr' ? 'ltr' : 'rtl', options, ink };
}
