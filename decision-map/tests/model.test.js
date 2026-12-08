import test from 'node:test';
import assert from 'node:assert/strict';
import {
  COL_W, PAGE_H, LINE_MIN_Y, LINE_MAX_Y, MIN_LINE_LEN, MAX_OPTIONS, MIN_OPTIONS,
  createDrawing, columnOrder, layout, columnAt, setLine, placeMark, moveMark, moveLineEnd, removeMark,
  clearLine, setNote, setTitle, setDir, addOption, removeOption, addInk, inkAbsolute, inkHits, removeInk,
  hitTest, markPositions, completeness, normalizeDrawing, lineFromStroke, describe,
} from '../js/core/model.js';

const line = (x = 200, top = 200, bottom = 800) => ({ x, top, bottom, wobble: [0, 1, -1, 0] });

function drawn(dir = 'ltr') {
  let d = createDrawing({ dir, titles: ['Surgery', 'No surgery'] });
  d = setLine(d, d.options[0].id, line());
  d = setLine(d, d.options[1].id, line(250, 400, 700));
  return d;
}

test('createDrawing has 2 options by default and caps at 3', () => {
  const d = createDrawing();
  assert.equal(d.options.length, MIN_OPTIONS);
  assert.equal(d.dir, 'rtl');
  assert.equal(createDrawing({ titles: ['a', 'b', 'c', 'd'] }).options.length, MAX_OPTIONS);
  assert.equal(createDrawing({ titles: ['only'] }).options.length, 2);
});

test('columnOrder reverses for right-to-left', () => {
  assert.deepEqual(columnOrder(['a', 'b', 'c'], 'ltr'), ['a', 'b', 'c']);
  assert.deepEqual(columnOrder(['a', 'b', 'c'], 'rtl'), ['c', 'b', 'a']);
  const src = ['a', 'b'];
  columnOrder(src, 'rtl');
  assert.deepEqual(src, ['a', 'b'], 'does not mutate input');
});

test('layout puts the first option on the right in RTL and on the left in LTR', () => {
  const d = createDrawing({ dir: 'rtl', titles: ['first', 'second'] });
  const L = layout(d);
  assert.equal(L.width, 2 * COL_W);
  assert.equal(L.height, PAGE_H);
  const first = L.columns.find((c) => c.option.title === 'first');
  assert.equal(first.x0, COL_W);
  const ltr = layout(setDir(d, 'ltr'));
  assert.equal(ltr.columns.find((c) => c.option.title === 'first').x0, 0);
  assert.equal(columnAt(d, 10).option.title, 'second');
  assert.equal(columnAt(d, 9999).option.title, 'first', 'clamped to last column');
});

test('setLine clamps into the drawing area and keeps a minimum length', () => {
  let d = createDrawing({ dir: 'ltr' });
  d = setLine(d, d.options[0].id, { x: -50, top: 0, bottom: 5000, wobble: [] });
  const l = d.options[0].line;
  assert.equal(l.top, LINE_MIN_Y);
  assert.equal(l.bottom, LINE_MAX_Y);
  assert.equal(l.x, 30);
  d = setLine(d, d.options[0].id, { x: 200, top: 500, bottom: 505, wobble: [] });
  assert.ok(d.options[0].line.bottom - d.options[0].line.top >= MIN_LINE_LEN);
});

test('operations never mutate the previous drawing', () => {
  const d = drawn();
  const before = JSON.stringify(d);
  placeMark(d, d.options[0].id, 'best', 100);
  moveMark(d, d.options[0].id, 'worst', 900);
  addInk(d, [{ x: 10, y: 300 }, { x: 20, y: 310 }]);
  setTitle(d, d.options[0].id, 'x');
  assert.equal(JSON.stringify(d), before);
});

test('star sits on top, square on bottom; tapping beyond the line extends it', () => {
  let d = drawn();
  const id = d.options[0].id;
  d = placeMark(d, id, 'best', 500); // tap in the middle → star still at the top
  assert.ok(d.options[0].marks.best);
  assert.equal(d.options[0].line.top, 200);
  d = placeMark(d, id, 'best', 160); // tap above → line extends
  assert.equal(d.options[0].line.top, 160);
  d = placeMark(d, id, 'worst', 900);
  assert.equal(d.options[0].line.bottom, 900);
  const pos = markPositions(d).filter((m) => m.optionId === id);
  assert.deepEqual(pos.map((m) => [m.key, m.y]), [['best', 160], ['worst', 900]]);
});

test('likely mark is clamped inside the range and follows when the range shrinks', () => {
  let d = drawn();
  const id = d.options[0].id;
  d = placeMark(d, id, 'likely', 50);
  assert.equal(d.options[0].marks.likely.y, 200);
  d = moveMark(d, id, 'likely', 600);
  assert.equal(d.options[0].marks.likely.y, 600);
  d = placeMark(d, id, 'worst', 800);
  d = moveMark(d, id, 'worst', 450); // drag square up past the oval
  assert.equal(d.options[0].line.bottom, 450);
  assert.equal(d.options[0].marks.likely.y, 450);
  d = moveMark(d, id, 'worst', 100); // cannot cross the top
  assert.equal(d.options[0].line.bottom, d.options[0].line.top + MIN_LINE_LEN);
});

test('moveLineEnd changes the length without marks', () => {
  let d = drawn();
  const id = d.options[0].id;
  d = moveLineEnd(d, id, 'top', 300);
  d = moveLineEnd(d, id, 'bottom', 950);
  assert.equal(d.options[0].line.top, 300);
  assert.equal(d.options[0].line.bottom, 950);
});

test('replacing a line keeps the oval at the same relative position', () => {
  let d = drawn();
  const id = d.options[0].id;
  d = placeMark(d, id, 'likely', 350); // 25% of 200..800
  d = setLine(d, id, line(200, 400, 800));
  assert.equal(d.options[0].marks.likely.y, 500);
});

test('marks cannot be placed without a line', () => {
  const d = createDrawing();
  const after = placeMark(d, d.options[0].id, 'best', 300);
  assert.equal(after.options[0].marks.best, null);
});

test('notes and titles are stored as written (trimmed, length-limited)', () => {
  let d = drawn();
  const id = d.options[0].id;
  d = placeMark(d, id, 'best', 0);
  d = setNote(d, id, 'best', 'בבית תוך שבוע   \n');
  assert.equal(d.options[0].marks.best.note, 'בבית תוך שבוע');
  d = setNote(d, id, 'best', 'x'.repeat(1000));
  assert.equal(d.options[0].marks.best.note.length, 400);
  d = setTitle(d, id, '  ניתוח  ');
  assert.equal(d.options[0].title, 'ניתוח');
});

test('add/remove options respects 2..3 and removes that column ink', () => {
  let d = drawn();
  d = addOption(d, 'third');
  assert.equal(d.options.length, 3);
  assert.equal(addOption(d).options.length, 3);
  const third = d.options[2].id;
  const x0 = layout(d).columns.find((c) => c.optionId === third).x0;
  d = addInk(d, [{ x: x0 + 50, y: 300 }, { x: x0 + 60, y: 320 }]);
  assert.equal(d.ink.length, 1);
  d = removeOption(d, third);
  assert.equal(d.options.length, 2);
  assert.equal(d.ink.length, 0);
  assert.equal(removeOption(d, d.options[0].id).options.length, 2);
});

test('ink is anchored to its column and survives a change of column order', () => {
  let d = drawn('ltr');
  const pts = [{ x: 100, y: 500, p: 0.5 }, { x: 140, y: 520, p: 0.9 }];
  d = addInk(d, pts, { color: 'red', width: 3 });
  const s = d.ink[0];
  assert.equal(s.optionId, d.options[0].id);
  assert.equal(s.color, 'red');
  const absLtr = inkAbsolute(d)[0].points[0];
  assert.deepEqual([absLtr.x, absLtr.y], [100, 500]);
  const rtl = setDir(d, 'rtl');
  const absRtl = inkAbsolute(rtl)[0].points[0];
  assert.deepEqual([absRtl.x, absRtl.y], [100 + COL_W, 500], 'moves with its column');
});

test('handwriting next to a mark follows the mark when it is dragged', () => {
  let d = drawn('ltr');
  const id = d.options[0].id;
  d = placeMark(d, id, 'likely', 500);
  d = addInk(d, [{ x: 260, y: 490 }, { x: 320, y: 510 }]);
  assert.equal(d.ink[0].mark, 'likely');
  d = moveMark(d, id, 'likely', 600);
  const p = inkAbsolute(d)[0].points[0];
  assert.deepEqual([p.x, p.y], [260, 590]);
  // Removing the mark leaves the writing where it is.
  d = removeMark(d, id, 'likely');
  assert.equal(d.ink[0].mark, null);
  const q = inkAbsolute(d)[0].points[0];
  assert.deepEqual([q.x, q.y], [260, 590]);
});

test('long strokes (arrows) are not anchored to a mark', () => {
  let d = drawn('ltr');
  d = placeMark(d, d.options[0].id, 'likely', 500);
  d = addInk(d, [{ x: 260, y: 200 }, { x: 260, y: 700 }]);
  assert.equal(d.ink[0].mark, null);
});

test('clearLine removes line and marks but keeps handwriting in place', () => {
  let d = drawn('ltr');
  const id = d.options[0].id;
  d = placeMark(d, id, 'best', 0);
  d = addInk(d, [{ x: 260, y: 210 }, { x: 300, y: 220 }]);
  d = clearLine(d, id);
  assert.equal(d.options[0].line, null);
  assert.equal(d.options[0].marks.best, null);
  assert.equal(inkAbsolute(d)[0].points[0].y, 210);
});

test('eraser hit-testing finds strokes near the point', () => {
  let d = drawn('ltr');
  d = addInk(d, [{ x: 100, y: 900 }, { x: 200, y: 900 }], { width: 4 });
  assert.equal(inkHits(d, 150, 905, 5).length, 1);
  assert.equal(inkHits(d, 150, 960, 5).length, 0);
  d = removeInk(d, inkHits(d, 150, 900, 5));
  assert.equal(d.ink.length, 0);
});

test('hitTest prefers marks, then line ends, then title/column', () => {
  let d = drawn('ltr');
  const id = d.options[0].id;
  d = placeMark(d, id, 'best', 0);
  const star = markPositions(d)[0];
  assert.deepEqual(hitTest(d, star.x + 3, star.y + 3), { type: 'mark', optionId: id, key: 'best' });
  const bottom = d.options[0].line.bottom;
  assert.deepEqual(hitTest(d, 200, bottom), { type: 'end', optionId: id, end: 'bottom' });
  assert.deepEqual(hitTest(d, 100, 50), { type: 'title', optionId: id });
  assert.deepEqual(hitTest(d, 900, 500), { type: 'column', optionId: d.options[1].id });
  assert.equal(hitTest(d, -10, 500), null);
});

test('lineFromStroke straightens a tilted stroke to vertical and rejects short ones', () => {
  const pts = [];
  for (let i = 0; i <= 50; i++) pts.push({ x: 200 + i * 0.8 + (i % 3) * 2, y: 200 + i * 10 });
  const l = lineFromStroke(pts, 7);
  assert.ok(l);
  assert.equal(l.top, 200);
  assert.equal(l.bottom, 700);
  assert.ok(l.x > 210 && l.x < 235, `x near the middle of the stroke, got ${l.x}`);
  assert.ok(l.wobble.every((w) => Math.abs(w) <= 7), 'wobble stays subtle');
  assert.ok(l.wobble.some((w) => w !== 0), 'but the line is not perfectly straight');
  assert.equal(lineFromStroke([{ x: 0, y: 0 }, { x: 0, y: 20 }]), null);
});

test('completeness counts options that have all three marks', () => {
  let d = drawn('ltr');
  const [a, b] = d.options.map((o) => o.id);
  for (const k of ['best', 'likely', 'worst']) d = placeMark(d, a, k, 500);
  d = placeMark(d, b, 'best', 0);
  d = setNote(d, a, 'best', 'home');
  const c = completeness(d);
  assert.equal(c.total, 2);
  assert.equal(c.complete, 1);
  assert.equal(c.options[0].notes, 1);
});

test('describe gives a readable summary for screen readers', () => {
  let d = drawn('ltr');
  const a = d.options[0].id;
  d = placeMark(d, a, 'best', 0);
  d = setNote(d, a, 'best', 'Home in a week');
  d = clearLine(d, d.options[1].id);
  const out = describe(d, { option: (i) => `Option ${i + 1}`, mark: (k) => k.toUpperCase(), noNote: '-', noLine: 'not drawn', lineOnly: 'line only' });
  assert.equal(out[0].name, 'Surgery');
  assert.deepEqual(out[0].items, [{ key: 'best', label: 'BEST', note: 'Home in a week' }]);
  assert.equal(out[1].status, 'not drawn');
});

test('normalizeDrawing repairs bad or partial saved data', () => {
  assert.equal(normalizeDrawing(null).options.length, 2);
  const d = normalizeDrawing({
    dir: 'weird',
    options: [
      { id: 'a', title: 'A', line: { x: 200, top: 50, bottom: 900, wobble: [1, 'x', 2] }, marks: { best: { note: 'n' }, likely: { y: 5000, note: 3 }, worst: 'bad' } },
      { id: 'a', title: 5 },
    ],
    ink: [
      { id: 's1', optionId: 'a', mark: 'best', color: 'purple', points: [[1, 2], [3, 4, 9], ['x', 1]] },
      { id: 's2', optionId: 'missing', points: [[1, 1]] },
    ],
  });
  assert.equal(d.dir, 'rtl');
  assert.equal(d.options[0].line.top, LINE_MIN_Y);
  assert.deepEqual(d.options[0].line.wobble, [1, 2]);
  assert.equal(d.options[0].marks.likely.y, 900);
  assert.equal(d.options[0].marks.likely.note, '');
  assert.equal(d.options[0].marks.worst, null);
  assert.notEqual(d.options[1].id, 'a', 'duplicate ids are replaced');
  assert.equal(d.options[1].title, '');
  assert.equal(d.ink.length, 1);
  assert.equal(d.ink[0].color, 'ink');
  assert.deepEqual(d.ink[0].points, [[1, 2, 0.5], [3, 4, 1]]);
});
