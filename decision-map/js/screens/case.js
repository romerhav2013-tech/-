// One case: its day-by-day versions, family language, rename and delete.
import { h, nextId, select } from '../ui/dom.js';
import { icon } from '../ui/icons.js';
import { pageHeader, linkButton, notFound } from '../ui/page.js';
import { openDialog, confirmDialog } from '../ui/dialogs.js';
import {
  sortedVersions, addVersion, suggestDay, deleteVersion, renameCase, setFamilyLang, latestVersion, cleanAlias, looksIdentifying,
} from '../core/cases.js';
import { completeness } from '../core/model.js';
import { formatDate } from '../core/i18n.js';
import { renderToCanvas } from '../render/renderer.js';
import { LANGUAGES } from '../content/translations.js';

export async function caseScreen(root, ctx, [caseId]) {
  const { t } = ctx;
  let c = await ctx.store.getCase(caseId);
  if (!c) return notFound(root, ctx);

  const save = async () => { await ctx.store.saveCase(c); };
  const page = h('div', { class: 'page' });
  root.append(page);

  function render() {
    page.replaceChildren();
    const famId = nextId('fam');
    const fam = select(LANGUAGES.map((l) => ({ value: l.code, label: l.name })), c.familyLang, { id: famId });
    fam.addEventListener('change', async () => { c = setFamilyLang(c, fam.value); await save(); });

    const list = h('ul', { class: 'version-list' });
    const versions = sortedVersions(c);
    for (const v of [...versions].reverse()) {
      const thumb = h('canvas', { class: 'thumb', 'aria-hidden': 'true' });
      const comp = completeness(v.drawing);
      list.append(h('li', { class: 'version-card' },
        h('a', { class: 'version-thumb', href: `#/edit/${c.id}/${v.id}`, 'aria-label': `${t('openDrawing')} – ${t('day', { n: v.day })}` }, thumb),
        h('div', { class: 'version-info' },
          h('h3', {}, t('day', { n: v.day })),
          h('p', { class: 'muted' }, formatDate(v.createdAt, t.locale)),
          h('p', { class: 'muted small' }, t('completeStatus', { done: comp.complete, total: comp.total })),
          h('div', { class: 'row' },
            linkButton(`#/edit/${c.id}/${v.id}`, t('openDrawing'), { iconName: 'edit' }),
            linkButton(`#/family/${c.id}/${v.id}`, t('familyView'), { iconName: 'family' }),
            versions.length > 1 ? h('button', {
              type: 'button', class: 'btn danger icon-only', 'aria-label': `${t('deleteVersion')} – ${t('day', { n: v.day })}`, title: t('deleteVersion'),
              onClick: async () => {
                if (!(await confirmDialog(t, { title: t('deleteVersion'), text: t('confirmDeleteVersion'), danger: true }))) return;
                c = deleteVersion(c, v.id);
                await save();
                render();
              },
            }, icon('trash')) : null))));
      requestAnimationFrame(() => renderToCanvas(thumb, v.drawing, { cssWidth: 150, maxHeight: 150, theme: ctx.theme() }));
    }

    page.append(
      pageHeader(ctx, {
        title: c.alias,
        backHref: '#/',
        actions: [h('button', { type: 'button', class: 'btn', onClick: rename }, icon('edit'), h('span', {}, t('rename')))],
      }),
      h('div', { class: 'field inline' }, h('label', { for: famId }, t('familyLanguage')), fam),
      h('section', { class: 'section', 'aria-labelledby': 'ver-h' },
        h('div', { class: 'section-head' },
          h('h2', { id: 'ver-h' }, t('versionsTitle')),
          h('button', { type: 'button', class: 'btn primary', onClick: newVersion }, icon('plus'), h('span', {}, t('newVersion')))),
        list),
      h('section', { class: 'section danger-zone' },
        h('button', { type: 'button', class: 'btn danger', onClick: removeCase }, icon('trash'), h('span', {}, t('deleteCase')))));
  }

  async function rename() {
    const id = nextId('alias');
    const input = h('input', { id, type: 'text', maxlength: '40', value: c.alias, dir: 'auto', autocomplete: 'off', autofocus: true });
    const warn = h('p', { class: 'warn', hidden: !looksIdentifying(c.alias) }, t('aliasWarning'));
    input.addEventListener('input', () => { warn.hidden = !looksIdentifying(input.value); });
    const res = await openDialog({
      title: t('rename'),
      body: [h('div', { class: 'field' }, h('label', { for: id }, t('caseAlias')), input, h('p', { class: 'hint' }, t('aliasHint')), warn)],
      actions: [{ label: t('cancel'), value: null }, { label: t('save'), value: 'ok', kind: 'primary' }],
    });
    if (res !== 'ok' || !cleanAlias(input.value)) return;
    c = renameCase(c, input.value);
    await save();
    render();
  }

  async function newVersion() {
    const dayId = nextId('day');
    const day = h('input', { id: dayId, type: 'number', min: '1', max: '999', inputmode: 'numeric', value: String(suggestDay(c)) });
    const copyId = nextId('copy');
    const copy = h('input', { id: copyId, type: 'checkbox', checked: true });
    const res = await openDialog({
      title: t('newVersion'),
      body: [
        h('div', { class: 'field' }, h('label', { for: dayId }, t('dayNumber')), day),
        h('div', { class: 'check-row' }, copy, h('label', { for: copyId }, t('copyPrevious'))),
      ],
      actions: [{ label: t('cancel'), value: null }, { label: t('create'), value: 'ok', kind: 'primary' }],
    });
    if (res !== 'ok') return;
    const latest = latestVersion(c);
    const out = addVersion(c, { day: Number(day.value) || suggestDay(c), copyFrom: copy.checked && latest ? latest.id : null, dir: latest ? latest.drawing.dir : t.dir });
    c = out.case;
    await save();
    ctx.navigate(`#/edit/${c.id}/${out.version.id}`);
  }

  async function removeCase() {
    if (!(await confirmDialog(t, { title: t('deleteCase'), text: t('confirmDeleteCase'), danger: true }))) return;
    await ctx.store.deleteCase(c.id);
    ctx.navigate('#/');
  }

  render();
  const onTheme = () => render();
  window.addEventListener('dm-theme', onTheme);
  return () => window.removeEventListener('dm-theme', onTheme);
}
