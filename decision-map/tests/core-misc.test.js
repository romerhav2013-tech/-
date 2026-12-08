import test from 'node:test';
import assert from 'node:assert/strict';
import { createHistory, push, undo, redo, canUndo, canRedo } from '../js/core/history.js';
import { rng, hashString, wobbleAt, straighten, polylineHit, starPath, squareEdges, ellipsePath } from '../js/core/geometry.js';
import { wrapText, stackBoxes, noteSide } from '../js/core/layout.js';

test('history: push, undo, redo', () => {
  let h = createHistory({ n: 0 });
  assert.equal(canUndo(h), false);
  h = push(h, { n: 1 });
  h = push(h, { n: 2 });
  assert.equal(h.present.n, 2);
  h = undo(h);
  assert.equal(h.present.n, 1);
  assert.equal(canRedo(h), true);
  h = redo(h);
  assert.equal(h.present.n, 2);
  h = undo(undo(h));
  assert.equal(h.present.n, 0);
  assert.equal(undo(h), h, 'undo at the start is a no-op');
  h = push(h, { n: 9 });
  assert.equal(canRedo(h), false, 'a new action clears redo');
});

test('history ignores identical states and respects the limit', () => {
  let h = createHistory({ n: 0 }, 3);
  h = push(h, { n: 0 });
  assert.equal(h.past.length, 0);
  for (let i = 1; i <= 10; i++) h = push(h, { n: i });
  assert.equal(h.past.length, 3);
  assert.deepEqual(h.past.map((s) => s.n), [7, 8, 9]);
});

test('rng is deterministic per seed', () => {
  const a = rng('x');
  const b = rng('x');
  const c = rng('y');
  const sa = [a(), a(), a()];
  assert.deepEqual(sa, [b(), b(), b()]);
  assert.notDeepEqual(sa, [c(), c(), c()]);
  assert.ok(sa.every((v) => v >= 0 && v < 1));
  assert.equal(hashString('abc'), hashString('abc'));
});

test('wobbleAt interpolates and clamps', () => {
  assert.equal(wobbleAt([0, 10], 0.5), 5);
  assert.equal(wobbleAt([0, 10], -1), 0);
  assert.equal(wobbleAt([0, 10], 2), 10);
  assert.equal(wobbleAt([], 0.5), 0);
});

test('straighten keeps only a fraction of the hand wobble', () => {
  const pts = [];
  for (let i = 0; i <= 40; i++) pts.push({ x: 100 + (i % 2 ? 10 : -10), y: i * 10 });
  const l = straighten(pts, { keep: 0.35, maxDx: 7 });
  assert.ok(Math.abs(l.x - 100) < 2);
  assert.ok(l.wobble.every((w) => Math.abs(w) <= 7));
});

test('polylineHit', () => {
  const pts = [{ x: 0, y: 0 }, { x: 100, y: 0 }];
  assert.ok(polylineHit(pts, 50, 3, 4));
  assert.ok(!polylineHit(pts, 50, 10, 4));
  assert.ok(polylineHit([{ x: 5, y: 5 }], 6, 6, 2));
});

test('hand-drawn shapes are stable for a seed and close to their size', () => {
  const s1 = starPath(0, 0, 25, rng(1));
  const s2 = starPath(0, 0, 25, rng(1));
  assert.deepEqual(s1, s2);
  assert.equal(s1.length, 12);
  assert.ok(s1.every((p) => Math.hypot(p.x, p.y) < 30));
  const sq = squareEdges(0, 0, 20, rng(2));
  assert.equal(sq.edges.length, 4);
  const el = ellipsePath(0, 0, 30, 20, rng(3));
  assert.ok(el.length > 40);
  assert.notDeepEqual(el[0], el[el.length - 1], 'the loop does not close perfectly');
});

const mono = (s) => s.length * 10; // fake measure: 10 units per character

test('wrapText wraps by words, keeps newlines and breaks long words', () => {
  assert.deepEqual(wrapText('aa bb cc', 50, mono), ['aa bb', 'cc']);
  assert.deepEqual(wrapText('line1\nline2', 100, mono), ['line1', 'line2']);
  assert.deepEqual(wrapText('abcdefghij', 40, mono), ['abcd', 'efgh', 'ij']);
  assert.deepEqual(wrapText('', 40, mono), []);
  assert.deepEqual(wrapText('בבית תוך שבוע', 60, mono), ['בבית', 'תוך', 'שבוע']);
});

test('stackBoxes resolves overlaps and keeps boxes on the page', () => {
  assert.deepEqual(stackBoxes([{ y: 100, h: 50 }, { y: 120, h: 50 }], { gap: 10 }), [100, 160]);
  assert.deepEqual(stackBoxes([{ y: 300, h: 10 }, { y: 100, h: 10 }], { gap: 0 }), [300, 100]);
  const tops = stackBoxes([{ y: 900, h: 80 }, { y: 950, h: 80 }], { gap: 10, minY: 0, maxY: 1000 });
  assert.ok(tops[1] + 80 <= 1000);
  assert.ok(tops[0] + 80 + 10 <= tops[1]);
});

test('noteSide picks the side with more room', () => {
  assert.equal(noteSide(100, 500), 'right');
  assert.equal(noteSide(400, 500), 'left');
});
