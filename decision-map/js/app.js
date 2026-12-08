// Entry point: settings, storage, theme, language, router and service worker.
import { createStore, memoryBackend } from './core/store.js';
import { makeTranslator, clinical } from './core/i18n.js';
import { idbBackend } from './platform/idb.js';
import { loadSettings, saveSettings, clearSettings } from './platform/settings.js';
import { toast } from './ui/toast.js';
import { h } from './ui/dom.js';
import { notFound } from './ui/page.js';
import { homeScreen } from './screens/home.js';
import { caseScreen } from './screens/case.js';
import { caseEditorScreen } from './screens/editor.js';
import { caseFamilyScreen } from './screens/family.js';
import { practiceListScreen, practiceEditorScreen, practiceReviewScreen, practiceFamilyScreen } from './screens/practice.js';
import { aboutScreen } from './screens/about.js';
import { settingsScreen } from './screens/settings.js';

const darkQuery = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;

async function openStorage() {
  try {
    if (!('indexedDB' in window)) throw new Error('no indexedDB');
    const backend = idbBackend();
    await backend.getAll();
    return { backend, ok: true };
  } catch {
    return { backend: memoryBackend(), ok: false };
  }
}

const { backend, ok: storageOk } = await openStorage();

const ctx = {
  settings: loadSettings(),
  store: createStore(backend),
  storageOk,
  toast,
  t: null,
  clin: null,
  navigate(hash) {
    if (location.hash === hash) route();
    else location.hash = hash;
  },
  theme() {
    return document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
  },
  updateSettings(patch) {
    const langChanged = patch.uiLang && patch.uiLang !== ctx.settings.uiLang;
    Object.assign(ctx.settings, patch);
    saveSettings(ctx.settings);
    applyTheme();
    if (langChanged) {
      applyLanguage();
      route();
    }
  },
  async deleteEverything() {
    await ctx.store.clearAll();
    clearSettings();
    ctx.settings = loadSettings();
    applyLanguage();
    applyTheme();
  },
};

function applyLanguage() {
  ctx.t = makeTranslator(ctx.settings.uiLang);
  ctx.clin = clinical(ctx.settings.uiLang);
  document.documentElement.lang = ctx.t.lang;
  document.documentElement.dir = ctx.t.dir;
  document.title = `${ctx.t('appName')} – Best Case/Worst Case`;
  const skip = document.getElementById('skip-link');
  if (skip) skip.textContent = ctx.t('skipToContent');
}

function applyTheme() {
  const s = ctx.settings.theme;
  const dark = s === 'dark' || (s === 'auto' && darkQuery && darkQuery.matches);
  const next = dark ? 'dark' : 'light';
  if (document.documentElement.getAttribute('data-theme') !== next) {
    document.documentElement.setAttribute('data-theme', next);
    window.dispatchEvent(new CustomEvent('dm-theme'));
  }
}

if (darkQuery) {
  const onChange = () => applyTheme();
  if (darkQuery.addEventListener) darkQuery.addEventListener('change', onChange);
  else if (darkQuery.addListener) darkQuery.addListener(onChange);
}

const routes = [
  [/^#?\/?$/, homeScreen],
  [/^#\/case\/([\w-]+)$/, caseScreen],
  [/^#\/edit\/([\w-]+)\/([\w-]+)$/, caseEditorScreen],
  [/^#\/family\/([\w-]+)\/([\w-]+)$/, caseFamilyScreen],
  [/^#\/practice$/, practiceListScreen],
  [/^#\/practice\/([\w-]+)$/, practiceEditorScreen],
  [/^#\/practice\/([\w-]+)\/review$/, practiceReviewScreen],
  [/^#\/practice\/([\w-]+)\/family$/, practiceFamilyScreen],
  [/^#\/about$/, aboutScreen],
  [/^#\/settings$/, settingsScreen],
];

const root = document.getElementById('app');
let cleanup = null;
let routeToken = 0;
let firstRoute = true;

async function route() {
  const token = ++routeToken;
  if (typeof cleanup === 'function') {
    try { await cleanup(); } catch { /* ignore */ }
  }
  cleanup = null;
  root.replaceChildren();
  root.className = '';
  const hash = location.hash || '#/';
  const match = routes.find(([re]) => re.test(hash));
  try {
    if (!match) notFound(root, ctx);
    else {
      const params = hash.match(match[0]).slice(1);
      const result = await match[1](root, ctx, params);
      if (token !== routeToken) { if (typeof result === 'function') result(); return; }
      cleanup = result;
    }
  } catch (err) {
    console.error(err);
    root.replaceChildren();
    notFound(root, ctx);
  }
  if (!firstRoute) {
    const heading = root.querySelector('h1');
    if (heading) {
      heading.setAttribute('tabindex', '-1');
      heading.focus({ preventScroll: true });
    }
    window.scrollTo(0, 0);
  }
  firstRoute = false;
}

applyLanguage();
applyTheme();
window.addEventListener('hashchange', route);
route();

if (!storageOk) toast(ctx.t('storageUnavailable'), { timeout: 9000 });

// Ask the browser to keep our data (reduces the chance Safari clears it after a week of non-use).
if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});

// ---- Service worker: offline support and updates ----
// Note: this module uses top-level await, so the "load" event may already have fired here.
function whenLoaded(fn) {
  if (document.readyState === 'complete') fn();
  else window.addEventListener('load', fn, { once: true });
}

if ('serviceWorker' in navigator) {
  whenLoaded(async () => {
    try {
      const reg = await navigator.serviceWorker.register('./sw.js');
      const hadController = !!navigator.serviceWorker.controller;
      const offerUpdate = (worker) => {
        toast(ctx.t('updateReady'), {
          timeout: 0,
          action: { label: ctx.t('reload'), onClick: () => worker.postMessage('skipWaiting') },
        });
      };
      if (reg.waiting && hadController) offerUpdate(reg.waiting);
      reg.addEventListener('updatefound', () => {
        const worker = reg.installing;
        if (!worker) return;
        worker.addEventListener('statechange', () => {
          if (worker.state !== 'installed') return;
          if (navigator.serviceWorker.controller) offerUpdate(worker);
          else toast(ctx.t('offlineReady'));
        });
      });
      let reloading = false;
      navigator.serviceWorker.addEventListener('controllerchange', () => {
        if (!hadController || reloading) return;
        reloading = true;
        location.reload();
      });
    } catch (err) {
      console.warn('Service worker not registered', err);
    }
  });
}

export { ctx, h };
