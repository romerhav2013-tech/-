// Service worker: makes the app work offline (hospital reception is often poor).
// Bump CACHE_VERSION on every release (and APP_VERSION in js/version.js – a test checks they match).
// No data is ever sent anywhere: this only caches the app's own files.

const CACHE_VERSION = '1.0.0';
const CACHE = `decision-map-${CACHE_VERSION}`;

const ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './css/app.css',
  './icons/icon.svg',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './icons/apple-touch-icon.png',
  './js/app.js',
  './js/version.js',
  './js/content/clinical.js',
  './js/content/translations.js',
  './js/core/cases.js',
  './js/core/geometry.js',
  './js/core/history.js',
  './js/core/i18n.js',
  './js/core/layout.js',
  './js/core/model.js',
  './js/core/store.js',
  './js/platform/idb.js',
  './js/platform/settings.js',
  './js/platform/share.js',
  './js/render/exporter.js',
  './js/render/renderer.js',
  './js/screens/about.js',
  './js/screens/case.js',
  './js/screens/editor.js',
  './js/screens/family.js',
  './js/screens/home.js',
  './js/screens/practice.js',
  './js/screens/settings.js',
  './js/ui/dialogs.js',
  './js/ui/dom.js',
  './js/ui/icons.js',
  './js/ui/page.js',
  './js/ui/toast.js',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(ASSETS.map((url) => new Request(url, { cache: 'reload' })))),
  );
  // First install activates at once; later updates wait until the user taps "Update now".
  if (!self.registration.active) self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k.startsWith('decision-map-') && k !== CACHE).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('message', (event) => {
  if (event.data === 'skipWaiting') self.skipWaiting();
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin || !url.href.startsWith(self.registration.scope)) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const hit = await cache.match(req, { ignoreSearch: true });
    if (hit) return hit;
    if (req.mode === 'navigate') {
      const shell = await cache.match('./index.html');
      if (shell) return shell;
    }
    try {
      const res = await fetch(req);
      if (res.ok && res.type === 'basic') cache.put(req, res.clone());
      return res;
    } catch (err) {
      if (req.mode === 'navigate') {
        const shell = await cache.match('./index.html');
        if (shell) return shell;
      }
      throw err;
    }
  })());
});
