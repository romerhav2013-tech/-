import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createCase, addVersion, updateVersion, deleteVersion, sortedVersions, latestVersion, suggestDay,
  adjacentVersions, renameCase, cleanAlias, looksIdentifying, normalizeCase, sortCases, setFamilyLang,
} from '../js/core/cases.js';
import { createStore, memoryBackend } from '../js/core/store.js';
import { setLine, placeMark, setNote } from '../js/core/model.js';

const T0 = new Date(2026, 0, 10, 9, 0).getTime();
const day = (n) => T0 + (n - 1) * 86400000;

test('createCase starts with a Day 1 version and a clean alias', () => {
  const c = createCase({ alias: '  bed   K  ', familyLang: 'ar', dir: 'rtl', titles: ['ניתוח', 'בלי ניתוח'], now: T0 });
  assert.equal(c.alias, 'bed K');
  assert.equal(c.familyLang, 'ar');
  assert.equal(c.versions.length, 1);
  assert.equal(c.versions[0].day, 1);
  assert.equal(c.versions[0].drawing.dir, 'rtl');
  assert.deepEqual(c.versions[0].drawing.options.map((o) => o.title), ['ניתוח', 'בלי ניתוח']);
});

test('aliases are limited and digit runs trigger a privacy warning', () => {
  assert.equal(cleanAlias('x'.repeat(100)).length, 40);
  assert.equal(looksIdentifying('גברת כ׳'), false);
  assert.equal(looksIdentifying('room 12'), false);
  assert.equal(looksIdentifying('ת"ז 012345678'), true);
  assert.equal(looksIdentifying('054-1234567'), true);
});

test('suggestDay counts days since the case was opened, skipping taken days', () => {
  let c = createCase({ now: T0 });
  assert.equal(suggestDay(c, day(1)), 2, 'day 1 is taken → next free');
  assert.equal(suggestDay(c, day(3)), 3);
  c = addVersion(c, { day: 3, now: day(3) }).case;
  assert.equal(suggestDay(c, day(3)), 4);
});

test('addVersion can copy the previous drawing and resets the checklist', () => {
  let c = createCase({ now: T0, dir: 'ltr' });
  const v1 = c.versions[0];
  let d = setLine(v1.drawing, v1.drawing.options[0].id, { x: 200, top: 200, bottom: 800, wobble: [] });
  d = placeMark(d, d.options[0].id, 'best', 0);
  d = setNote(d, d.options[0].id, 'best', 'home');
  c = updateVersion(c, v1.id, { drawing: d, checklist: { choice: true } }, T0 + 1);
  const { case: c2, version: v3 } = addVersion(c, { day: 3, copyFrom: v1.id, now: day(3) });
  assert.equal(c2.versions.length, 2);
  assert.equal(v3.day, 3);
  assert.equal(v3.drawing.options[0].marks.best.note, 'home');
  assert.deepEqual(v3.checklist, {});
  v3.drawing.options[0].title = 'changed';
  assert.notEqual(c2.versions[0].drawing.options[0].title, 'changed', 'deep copy');
  const blank = addVersion(c2, { day: 4, now: day(4) }).version;
  assert.equal(blank.drawing.options[0].line, null);
  assert.equal(blank.drawing.dir, 'ltr', 'keeps the column order of the case');
});

test('versions are sorted by day and can be paged through', () => {
  let c = createCase({ now: T0 });
  c = addVersion(c, { day: 5, now: day(5) }).case;
  c = addVersion(c, { day: 3, now: day(3) }).case;
  assert.deepEqual(sortedVersions(c).map((v) => v.day), [1, 3, 5]);
  assert.equal(latestVersion(c).day, 5);
  const mid = sortedVersions(c)[1];
  const adj = adjacentVersions(c, mid.id);
  assert.equal(adj.index, 1);
  assert.equal(adj.total, 3);
  assert.equal(adj.prev.day, 1);
  assert.equal(adj.next.day, 5);
});

test('deleteVersion keeps at least one version', () => {
  let c = createCase({ now: T0 });
  const only = c.versions[0].id;
  assert.equal(deleteVersion(c, only), c);
  c = addVersion(c, { day: 2, now: day(2) }).case;
  c = deleteVersion(c, only);
  assert.equal(c.versions.length, 1);
  assert.equal(c.versions[0].day, 2);
});

test('rename, family language and sorting', () => {
  const a = createCase({ alias: 'a', now: T0 });
  const b = renameCase(createCase({ alias: 'b', now: T0 }), 'bb', T0 + 5);
  assert.equal(b.alias, 'bb');
  assert.deepEqual(sortCases([a, b]).map((c) => c.alias), ['bb', 'a']);
  assert.equal(setFamilyLang(a, 'ru').familyLang, 'ru');
});

test('normalizeCase rejects junk and repairs partial data', () => {
  assert.equal(normalizeCase(null), null);
  assert.equal(normalizeCase({ alias: 'no id' }), null);
  const c = normalizeCase({ id: 'x', alias: 5, versions: [{ day: 'z', drawing: null, checklist: { a: true, b: 'yes' }, calc: { value: 12 } }] });
  assert.equal(c.alias, '');
  assert.equal(c.versions[0].day, 1);
  assert.deepEqual(c.versions[0].checklist, { a: true });
  assert.deepEqual(c.versions[0].calc, { value: '', source: '' });
  assert.equal(c.versions[0].drawing.options.length, 2);
  const empty = normalizeCase({ id: 'y', versions: [] });
  assert.equal(empty.versions.length, 1);
});

test('store saves and loads cases with all their versions', async () => {
  const backend = memoryBackend();
  const store = createStore(backend);
  let c = createCase({ alias: 'case A', now: T0 });
  const v1 = c.versions[0];
  const d = setLine(v1.drawing, v1.drawing.options[0].id, { x: 120, top: 220, bottom: 760, wobble: [1, -1] });
  c = updateVersion(c, v1.id, { drawing: d, calc: { value: '23%', source: 'ACS NSQIP' } }, T0 + 1);
  c = addVersion(c, { day: 3, copyFrom: v1.id, now: day(3) }).case;
  await store.saveCase(c);
  await store.saveCase(createCase({ alias: 'case B', now: T0 - 1000 }));

  const list = await store.listCases();
  assert.deepEqual(list.map((x) => x.alias), ['case A', 'case B']);
  const loaded = await store.getCase(c.id);
  assert.deepEqual(loaded, c);
  assert.equal(loaded.versions[1].drawing.options[0].line.x, 120);

  await store.deleteCase(c.id);
  assert.equal(await store.getCase(c.id), null);
  await store.clearAll();
  assert.equal((await store.listCases()).length, 0);
});

test('store ignores corrupt records instead of crashing', async () => {
  const backend = memoryBackend();
  await backend.put({ id: 'ok', versions: [] });
  await backend.put({ id: '', junk: true });
  const store = createStore(backend);
  const list = await store.listCases();
  assert.equal(list.length, 1);
  assert.equal(list[0].id, 'ok');
});
