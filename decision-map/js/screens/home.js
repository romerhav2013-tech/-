// Home: list of cases by nickname + navigation.
import { h, nextId, select } from '../ui/dom.js';
import { icon } from '../ui/icons.js';
import { linkButton } from '../ui/page.js';
import { openDialog } from '../ui/dialogs.js';
import { createCase, cleanAlias, looksIdentifying, latestVersion } from '../core/cases.js';
import { formatDate } from '../core/i18n.js';
import { LANGUAGES } from '../content/translations.js';

export async function homeScreen(root, ctx) {
  const { t } = ctx;
  const list = h('ul', { class: 'case-list', 'aria-live': 'polite' });
  root.append(h('div', { class: 'page' },
    h('header', { class: 'app-header' },
      h('div', { class: 'brand' },
        h('span', { class: 'brand-logo' }, icon('logo', { size: 40 })),
        h('div', {}, h('h1', { class: 'brand-title', tabindex: '-1' }, t('appName')), h('p', { class: 'tagline' }, t('tagline')))),
      h('nav', { class: 'top-nav', 'aria-label': t('mainNav') },
        linkButton('#/practice', t('navPractice'), { iconName: 'practice' }),
        linkButton('#/about', t('navAbout'), { iconName: 'book' }),
        linkButton('#/settings', t('navSettings'), { iconName: 'settings' }))),
    h('section', { class: 'section', 'aria-labelledby': 'cases-h' },
      h('div', { class: 'section-head' },
        h('h2', { id: 'cases-h' }, t('casesTitle')),
        h('button', { type: 'button', class: 'btn primary', onClick: () => newCaseDialog(ctx) }, icon('plus'), h('span', {}, t('newCase')))),
      list),
    h('p', { class: 'privacy-note' }, icon('check', { size: 18 }), h('span', {}, t('privacyShort')))));

  const cases = await ctx.store.listCases();
  if (!cases.length) {
    list.append(h('li', { class: 'empty' }, t('noCases')));
    return;
  }
  for (const c of cases) {
    const v = latestVersion(c);
    list.append(h('li', {},
      h('a', { class: 'case-card', href: `#/case/${c.id}` },
        h('span', { class: 'case-alias', dir: 'auto' }, c.alias || t('aliasDefault', { n: '' }).trim()),
        h('span', { class: 'case-meta' },
          h('span', {}, t('day', { n: v ? v.day : 1 })),
          h('span', {}, t('versionsCount', { n: c.versions.length })),
          h('span', {}, t('updatedAt', { date: formatDate(c.updatedAt, t.locale, { day: 'numeric', month: 'short' }) }))),
        icon('next'))));
  }
}

export async function newCaseDialog(ctx) {
  const { t } = ctx;
  const aliasId = nextId('alias');
  const hintId = nextId('hint');
  const warnId = nextId('warn');
  const input = h('input', { id: aliasId, type: 'text', maxlength: '40', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', dir: 'auto', 'aria-describedby': `${hintId} ${warnId}`, autofocus: true });
  const warn = h('p', { id: warnId, class: 'warn', hidden: true }, t('aliasWarning'));
  input.addEventListener('input', () => { warn.hidden = !looksIdentifying(input.value); });
  const famId = nextId('fam');
  const fam = select(LANGUAGES.map((l) => ({ value: l.code, label: l.name })), ctx.settings.familyLang, { id: famId });

  const count = (await ctx.store.listCases()).length;
  const choice = await openDialog({
    title: t('newCase'),
    body: [
      h('div', { class: 'field' }, h('label', { for: aliasId }, t('caseAlias')), input, h('p', { id: hintId, class: 'hint' }, t('aliasHint')), warn),
      h('div', { class: 'field' }, h('label', { for: famId }, t('familyLanguage')), fam),
    ],
    actions: [{ label: t('cancel'), value: null }, { label: t('create'), value: 'ok', kind: 'primary' }],
  });
  if (choice !== 'ok') return;
  const alias = cleanAlias(input.value) || t('aliasDefault', { n: count + 1 });
  const c = createCase({ alias, familyLang: fam.value, dir: t.dir, titles: ctx.clin.defaultTitles });
  await ctx.store.saveCase(c);
  ctx.navigate(`#/edit/${c.id}/${c.versions[0].id}`);
}
