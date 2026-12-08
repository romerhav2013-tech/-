import test from 'node:test';
import assert from 'node:assert/strict';
import { LANGUAGES, UI } from '../js/content/translations.js';
import { CLINICAL, REFERENCES } from '../js/content/clinical.js';
import {
  makeTranslator, clinical, langDir, detectTextDir, missingKeys, interpolate, placeholders, formatDate, DEFAULT_LANG,
} from '../js/core/i18n.js';
import { createDrawing, layout } from '../js/core/model.js';

const codes = LANGUAGES.map((l) => l.code);

test('the four required languages exist, Hebrew is the default', () => {
  for (const c of ['he', 'ar', 'ru', 'en']) assert.ok(codes.includes(c), c);
  assert.equal(DEFAULT_LANG, 'he');
  assert.equal(langDir('he'), 'rtl');
  assert.equal(langDir('ar'), 'rtl');
  assert.equal(langDir('ru'), 'ltr');
  assert.equal(langDir('en'), 'ltr');
});

test('every language in LANGUAGES has UI and clinical blocks, and nothing extra', () => {
  assert.deepEqual(Object.keys(UI).sort(), [...codes].sort());
  assert.deepEqual(Object.keys(CLINICAL).sort(), [...codes].sort());
});

for (const code of codes) {
  test(`UI translation "${code}" has every key, non-empty, with the same placeholders`, () => {
    assert.deepEqual(missingKeys(UI.en, UI[code]), []);
  });
  test(`clinical content "${code}" has the same structure, ids and list lengths`, () => {
    assert.deepEqual(missingKeys(CLINICAL.en, CLINICAL[code]), []);
  });
}

test('missingKeys reports problems', () => {
  const problems = missingKeys({ a: 'x {n}', b: ['1', '2'], c: { id: 'k', t: 'y' } }, { a: 'x', b: ['1'], c: { id: 'z', t: '' }, extra: 'e' });
  assert.ok(problems.some((p) => p.startsWith('a: placeholders')));
  assert.ok(problems.some((p) => p.startsWith('b: has 1')));
  assert.ok(problems.some((p) => p.startsWith('c.id')));
  assert.ok(problems.some((p) => p.startsWith('c.t: missing')));
  assert.ok(problems.some((p) => p.startsWith('extra: unknown')));
});

test('translator interpolates and falls back', () => {
  const t = makeTranslator('he');
  assert.equal(t('day', { n: 3 }), 'יום 3');
  assert.equal(t.dir, 'rtl');
  const fake = makeTranslator('he', { he: {}, en: { hello: 'Hello {name}' } });
  assert.equal(fake('hello', { name: 'X' }), 'Hello X');
  assert.equal(fake('nope'), 'nope');
  assert.equal(makeTranslator('xx').lang, 'he', 'unknown language → default');
  assert.equal(interpolate('{a}-{b}', { a: 1 }), '1-{b}');
  assert.deepEqual(placeholders('{done} of {total} {done}'), ['done', 'total']);
});

test('clinical content falls back to English for a partial language', () => {
  const c = clinical('xx', { en: { a: 'A', list: ['1'] }, xx: {} });
  assert.equal(c.a, 'A');
  assert.equal(clinical('ru').legend.best.label, 'Лучший сценарий');
});

test('column order follows the language direction (RTL: first option on the right)', () => {
  for (const code of codes) {
    const d = createDrawing({ dir: langDir(code), titles: ['first', 'second', 'third'] });
    const visual = layout(d).columns.map((c) => c.option.title);
    assert.deepEqual(visual, langDir(code) === 'rtl' ? ['third', 'second', 'first'] : ['first', 'second', 'third'], code);
  }
});

test('free-text direction is detected from the first strong character', () => {
  assert.equal(detectTextDir('ניתוח'), 'rtl');
  assert.equal(detectTextDir('جراحة'), 'rtl');
  assert.equal(detectTextDir('Операция'), 'ltr');
  assert.equal(detectTextDir('12% ICU'), 'ltr');
  assert.equal(detectTextDir('12% טיפול נמרץ'), 'rtl');
  assert.equal(detectTextDir('123 !'), null);
});

test('references are exactly the three allowed sources', () => {
  assert.deepEqual(REFERENCES.map((r) => r.doi), [
    '10.1001/jamasurg.2016.5674',
    '10.1016/j.jpainsymman.2016.11.014',
    '10.1089/pmr.2020.0038',
  ]);
});

test('practice cases: 3–4 fictional cases with 2–3 options each', () => {
  const p = CLINICAL.en.practice;
  assert.ok(p.length >= 3 && p.length <= 4);
  for (const c of p) assert.ok(c.options.length >= 2 && c.options.length <= 3, c.id);
});

test('formatDate works for every locale', () => {
  for (const l of LANGUAGES) assert.ok(formatDate(Date.UTC(2026, 0, 2), l.locale).length > 4, l.code);
});
