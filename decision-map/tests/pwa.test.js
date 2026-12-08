import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { APP_VERSION } from '../js/version.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const sw = readFileSync(join(root, 'sw.js'), 'utf8');
const assets = [...sw.match(/const ASSETS = \[([\s\S]*?)\];/)[1].matchAll(/'([^']+)'/g)].map((m) => m[1]);

function walk(dir) {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}

test('service worker cache version matches the app version', () => {
  assert.equal(sw.match(/CACHE_VERSION = '([^']+)'/)[1], APP_VERSION);
});

test('every app file is precached for offline use, and every precached file exists', () => {
  const files = ['js', 'css', 'icons'].flatMap((d) => walk(join(root, d))).map((p) => `./${relative(root, p).split('\\').join('/')}`);
  for (const f of files) assert.ok(assets.includes(f), `missing from sw.js ASSETS: ${f}`);
  for (const a of assets) {
    if (a === './') continue;
    assert.ok(statSync(join(root, a)).isFile(), `listed in sw.js but missing: ${a}`);
  }
  for (const a of ['./', './index.html', './manifest.webmanifest']) assert.ok(assets.includes(a), a);
});

test('all paths are relative so the app works under /<repo>/ on GitHub Pages', () => {
  const html = readFileSync(join(root, 'index.html'), 'utf8');
  const refs = [...html.matchAll(/(?:href|src)="([^"]+)"/g)].map((m) => m[1]).filter((u) => !u.startsWith('#') && !u.startsWith('data:'));
  for (const r of refs) assert.ok(!r.startsWith('/') && !/^https?:/.test(r), `absolute path in index.html: ${r}`);
  const manifest = JSON.parse(readFileSync(join(root, 'manifest.webmanifest'), 'utf8'));
  assert.equal(manifest.start_url, './');
  assert.equal(manifest.scope, './');
  for (const i of manifest.icons) assert.ok(!i.src.startsWith('/'), i.src);
  for (const a of assets) assert.ok(a.startsWith('./'), a);
});

test('no external network dependencies (CDN, analytics, fonts) in app code', () => {
  const code = walk(join(root, 'js')).concat([join(root, 'index.html'), join(root, 'css/app.css'), join(root, 'sw.js')])
    .map((p) => [p, readFileSync(p, 'utf8')]);
  for (const [p, src] of code) {
    const urls = [...src.matchAll(/https?:\/\/[^\s'"`)]+/g)].map((m) => m[0])
      .filter((u) => !u.startsWith('https://doi.org/') && !u.startsWith('http://www.w3.org/'));
    assert.deepEqual(urls, [], `${relative(root, p)} references ${urls.join(', ')}`);
    assert.ok(!/document\.cookie/.test(src), `${p} uses cookies`);
  }
});
