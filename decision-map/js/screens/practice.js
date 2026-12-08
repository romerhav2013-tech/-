// Practice mode for residents: fictional cases, drawing, then a self-review with the reminders.
// Practice drawings live only in memory and are never saved.
import { h, nextId } from '../ui/dom.js';
import { icon } from '../ui/icons.js';
import { pageHeader, linkButton, notFound } from '../ui/page.js';
import { confirmDialog } from '../ui/dialogs.js';
import { createDrawing, completeness } from '../core/model.js';
import { renderToCanvas } from '../render/renderer.js';
import { mountEditor } from './editor.js';
import { mountFamily } from './family.js';

const drawings = new Map(); // practice id → drawing (memory only)
const startedAt = new Map();

function findCase(ctx, id) {
  return ctx.clin.practice.find((p) => p.id === id) || null;
}

function getDrawing(ctx, pc) {
  if (!drawings.has(pc.id)) {
    drawings.set(pc.id, createDrawing({ dir: ctx.t.dir, titles: pc.options }));
    startedAt.set(pc.id, Date.now());
  }
  return drawings.get(pc.id);
}

export function practiceListScreen(root, ctx) {
  const { t } = ctx;
  root.append(h('div', { class: 'page' },
    pageHeader(ctx, { title: t('practiceTitle'), backHref: '#/' }),
    h('p', { class: 'lead' }, t('practiceIntro')),
    h('p', { class: 'muted' }, t('practiceNotSaved')),
    h('ul', { class: 'practice-list' }, ctx.clin.practice.map((pc) => h('li', {},
      h('a', { class: 'practice-card', href: `#/practice/${pc.id}` },
        h('span', { class: 'badge' }, t('fictional')),
        h('strong', {}, pc.title),
        h('span', { class: 'muted' }, pc.summary),
        h('span', { class: 'practice-go' }, t('startDrawing'), icon('next'))))))));
}

function vignetteAside(el, ctx, pc) {
  el.append(
    h('span', { class: 'badge' }, ctx.t('fictional')),
    h('h2', {}, pc.title),
    pc.vignette.map((p) => h('p', {}, p)),
    h('h3', {}, ctx.t('reflectTitle')),
    h('ul', { class: 'prompts' }, pc.prompts.map((q) => h('li', {}, q))),
    h('p', { class: 'hint' }, ctx.clin.practiceTip));
  return null;
}

export function practiceEditorScreen(root, ctx, [id]) {
  const pc = findCase(ctx, id);
  if (!pc) return notFound(root, ctx);
  return mountEditor(root, ctx, {
    title: pc.title,
    subtitle: ctx.t('practiceTitle'),
    drawing: getDrawing(ctx, pc),
    onChange: (d) => drawings.set(pc.id, d),
    backHref: '#/practice',
    familyHref: `#/practice/${pc.id}/family`,
    finishHref: `#/practice/${pc.id}/review`,
    asideLabel: ctx.t('caseText'),
    asideIcon: 'book',
    renderAside: (el) => vignetteAside(el, ctx, pc),
  });
}

export function practiceFamilyScreen(root, ctx, [id]) {
  const pc = findCase(ctx, id);
  if (!pc) return notFound(root, ctx);
  const d = getDrawing(ctx, pc);
  let lang = ctx.settings.familyLang;
  return mountFamily(root, ctx, {
    versions: [{ id: 'practice', day: 1, createdAt: startedAt.get(pc.id) || Date.now(), drawing: d }],
    startId: 'practice',
    lang,
    onLang: (code) => { lang = code; },
    exitHref: () => `#/practice/${pc.id}`,
  });
}

export function practiceReviewScreen(root, ctx, [id]) {
  const { t, clin } = ctx;
  const pc = findCase(ctx, id);
  if (!pc) return notFound(root, ctx);
  const d = getDrawing(ctx, pc);
  const comp = completeness(d);
  const thumb = h('canvas', { class: 'review-thumb', 'aria-label': t('yourDrawing'), role: 'img' });

  root.append(h('div', { class: 'page' },
    pageHeader(ctx, { title: `${t('reviewTitle')}: ${pc.title}`, backHref: `#/practice/${pc.id}` }),
    h('section', { class: 'section' },
      h('h2', {}, t('yourDrawing')),
      h('div', { class: 'review-drawing' }, thumb),
      h('p', { class: `status${comp.complete === comp.total ? ' ok' : ''}` }, t('completeStatus', { done: comp.complete, total: comp.total }))),
    h('section', { class: 'section' },
      h('h2', {}, t('selfCheck')),
      h('ul', { class: 'checklist' }, clin.checklist.map((item) => {
        const cid = nextId('chk');
        return h('li', { class: 'check-row' }, h('input', { type: 'checkbox', id: cid }), h('label', { for: cid }, item.text));
      })),
      h('ul', { class: 'tips' }, clin.tips.map((tip) => h('li', {}, tip)))),
    h('section', { class: 'section' },
      h('h2', {}, t('reflectTitle')),
      h('ul', { class: 'prompts' }, pc.prompts.map((q) => h('li', {}, q))),
      h('p', { class: 'hint' }, clin.practiceTip)),
    h('div', { class: 'row' },
      linkButton(`#/practice/${pc.id}`, t('backToDrawing'), { iconName: 'edit' }),
      h('button', {
        type: 'button', class: 'btn',
        onClick: async () => {
          if (!(await confirmDialog(t, { title: t('drawAgain'), text: t('confirmStartOver'), ok: t('drawAgain') }))) return;
          drawings.delete(pc.id);
          ctx.navigate(`#/practice/${pc.id}`);
        },
      }, icon('undo'), h('span', {}, t('drawAgain'))),
      linkButton('#/practice', t('otherCases'), { iconName: 'practice' }))));

  requestAnimationFrame(() => renderToCanvas(thumb, d, { cssWidth: Math.min(640, root.clientWidth - 40), theme: ctx.theme() }));
}
