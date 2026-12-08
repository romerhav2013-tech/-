// Clean view for the patient and family: the drawing, a legend in the chosen language, day paging.
// No surgeon reminders here.
import { h, nextId, select } from '../ui/dom.js';
import { icon } from '../ui/icons.js';
import { notFound } from '../ui/page.js';
import { layout, describe } from '../core/model.js';
import { sortedVersions, setFamilyLang } from '../core/cases.js';
import { makeTranslator, clinical, formatDate } from '../core/i18n.js';
import { drawScene, drawMark, THEMES } from '../render/renderer.js';
import { exportPngBlob, exportFilename } from '../render/exporter.js';
import { shareFlow } from '../platform/share.js';
import { LANGUAGES } from '../content/translations.js';

const SIDE_BY_SIDE = '(min-width: 900px) and (orientation: landscape)';

/**
 * src: { versions: [Version] (sorted), startId, lang, onLang(code), exitHref(versionId), onPage?(versionId) }
 */
export function mountFamily(root, ctx, src) {
  let idx = Math.max(0, src.versions.findIndex((v) => v.id === src.startId));
  let lang = src.lang;
  const el = h('div', { class: 'family' });
  root.append(el);
  root.className = 'full';
  let canvas = null;
  let wrap = null;
  let ro = null;
  const mq = window.matchMedia(SIDE_BY_SIDE);

  function build() {
    const ft = makeTranslator(lang);
    const fc = clinical(lang);
    const v = src.versions[idx];
    el.lang = ft.lang;
    el.dir = ft.dir;
    el.replaceChildren();
    if (ro) ro.disconnect();

    const langId = nextId('flang');
    const langSel = select(LANGUAGES.map((l) => ({ value: l.code, label: l.name })), lang, { id: langId });
    langSel.addEventListener('change', () => { lang = langSel.value; src.onLang(lang); build(); });

    const pager = h('div', { class: 'pager' },
      src.versions.length > 1 ? h('button', {
        type: 'button', class: 'btn icon-only', 'aria-label': ft('prevVersion'), title: ft('prevVersion'), disabled: idx === 0,
        onClick: () => page(-1),
      }, icon('back')) : null,
      h('div', { class: 'pager-label', 'aria-live': 'polite' },
        h('strong', {}, ft('day', { n: v.day })),
        h('span', {}, formatDate(v.createdAt, ft.locale))),
      src.versions.length > 1 ? h('button', {
        type: 'button', class: 'btn icon-only', 'aria-label': ft('nextVersion'), title: ft('nextVersion'), disabled: idx === src.versions.length - 1,
        onClick: () => page(1),
      }, icon('next')) : null);

    canvas = h('canvas', { class: 'family-canvas', role: 'img', dir: ft.dir });
    wrap = h('div', { class: 'family-canvas-wrap' }, canvas);

    const desc = describe(v.drawing, {
      option: (i) => ft('optionN', { n: i + 1 }),
      mark: (k) => fc.legend[k].label,
      noNote: ft('noNote'),
      noLine: ft('noLine'),
      lineOnly: ft('lineWithoutMarks'),
    });
    canvas.setAttribute('aria-label', `${ft('canvasLabel')} – ${ft('day', { n: v.day })}`);

    const legendItems = ['best', 'likely', 'worst'].map((k) => {
      const ic = h('canvas', { class: 'legend-icon', 'aria-hidden': 'true', width: '128', height: '128' });
      const c2 = ic.getContext('2d');
      c2.scale(2, 2);
      drawMark(c2, k, 32, 32, 0.85, THEMES[ctx.theme()], `legend:${k}`);
      return h('li', {}, ic, h('div', {}, h('strong', {}, fc.legend[k].label), h('span', {}, fc.legend[k].text)));
    });

    el.append(
      h('div', { class: 'family-bar' },
        h('a', { class: 'btn', href: src.exitHref(v.id) }, icon('back'), h('span', {}, ft('exitFamily'))),
        pager,
        h('div', { class: 'family-tools' },
          h('label', { class: 'sr-only', for: langId }, ft('familyLanguage')),
          langSel,
          h('button', { type: 'button', class: 'btn primary', onClick: () => share(v) }, icon('share'), h('span', {}, ft('shareOrSave'))))),
      h('div', { class: 'family-main' },
        h('h1', { class: 'sr-only', tabindex: '-1' }, `${ft('appName')} – ${ft('day', { n: v.day })}`),
        wrap,
        h('section', { class: 'legend', 'aria-labelledby': 'legend-h' },
          h('p', { class: 'family-intro' }, fc.familyIntro),
          h('h2', { id: 'legend-h' }, ft('legendTitle')),
          h('p', {}, fc.legendIntro),
          h('ul', { class: 'legend-list' }, legendItems),
          h('p', { class: 'disclaimer' }, fc.disclaimer),
          h('details', { class: 'text-version' },
            h('summary', {}, ft('textVersion')),
            desc.map((o) => h('div', {},
              h('h3', { dir: 'auto' }, o.name),
              o.status ? h('p', {}, o.status) : h('ul', {}, o.items.map((it) => h('li', {}, h('strong', {}, `${it.label}: `), h('span', { dir: 'auto' }, it.note))))))))));

    ro = new ResizeObserver(() => resize());
    ro.observe(wrap);
    resize();
  }

  function resize() {
    const v = src.versions[idx];
    const L = layout(v.drawing);
    const w = wrap.clientWidth;
    if (w <= 0) return;
    let scale = w / L.width;
    if (mq.matches) {
      const hgt = wrap.clientHeight;
      if (hgt > 0) scale = Math.min(scale, hgt / L.height);
    }
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    const cw = Math.floor(L.width * scale);
    const ch = Math.floor(L.height * scale);
    canvas.style.width = `${cw}px`;
    canvas.style.height = `${ch}px`;
    canvas.width = Math.round(cw * dpr);
    canvas.height = Math.round(ch * dpr);
    const c = canvas.getContext('2d');
    c.setTransform(scale * dpr, 0, 0, scale * dpr, 0, 0);
    drawScene(c, v.drawing, { theme: ctx.theme() });
  }

  function page(delta) {
    const next = idx + delta;
    if (next < 0 || next >= src.versions.length) return;
    idx = next;
    if (src.onPage) src.onPage(src.versions[idx].id);
    build();
    const label = el.querySelector('.pager-label');
    if (label) label.focus?.();
  }

  function share(v) {
    shareFlow(ctx, {
      buildBlob: () => exportPngBlob({ drawing: v.drawing, lang, day: v.day, date: v.createdAt }),
      filename: exportFilename(v.day, v.createdAt),
      title: makeTranslator(lang)('appName'),
    });
  }

  const onKey = (e) => {
    if (document.querySelector('dialog[open]')) return;
    if (e.target && /^(INPUT|SELECT|TEXTAREA)$/u.test(e.target.tagName)) return;
    const rtl = el.dir === 'rtl';
    if (e.key === 'ArrowLeft') page(rtl ? 1 : -1);
    if (e.key === 'ArrowRight') page(rtl ? -1 : 1);
  };
  document.addEventListener('keydown', onKey);
  const onTheme = () => build();
  window.addEventListener('dm-theme', onTheme);
  build();

  return () => {
    if (ro) ro.disconnect();
    document.removeEventListener('keydown', onKey);
    window.removeEventListener('dm-theme', onTheme);
  };
}

export async function caseFamilyScreen(root, ctx, [caseId, versionId]) {
  let c = await ctx.store.getCase(caseId);
  if (!c || !c.versions.some((v) => v.id === versionId)) return notFound(root, ctx);
  return mountFamily(root, ctx, {
    versions: sortedVersions(c),
    startId: versionId,
    lang: c.familyLang || ctx.settings.familyLang,
    onLang: async (code) => { c = setFamilyLang(c, code); await ctx.store.saveCase(c); },
    exitHref: (id) => `#/edit/${caseId}/${id}`,
    onPage: (id) => history.replaceState(null, '', `#/family/${caseId}/${id}`),
  });
}
