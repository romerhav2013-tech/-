// Settings: languages, theme, pen-only, privacy and "delete everything".
import { h, nextId, select } from '../ui/dom.js';
import { icon } from '../ui/icons.js';
import { pageHeader } from '../ui/page.js';
import { confirmDialog } from '../ui/dialogs.js';
import { LANGUAGES } from '../content/translations.js';
import { APP_VERSION } from '../version.js';

export function settingsScreen(root, ctx) {
  const { t } = ctx;
  const s = ctx.settings;
  const langOpts = LANGUAGES.map((l) => ({ value: l.code, label: l.name }));

  const uiId = nextId('ui');
  const ui = select(langOpts, s.uiLang, { id: uiId });
  ui.addEventListener('change', () => ctx.updateSettings({ uiLang: ui.value }));

  const famId = nextId('fam');
  const fam = select(langOpts, s.familyLang, { id: famId });
  fam.addEventListener('change', () => ctx.updateSettings({ familyLang: fam.value }));

  const themeId = nextId('theme');
  const theme = select([
    { value: 'auto', label: t('themeAuto') },
    { value: 'light', label: t('themeLight') },
    { value: 'dark', label: t('themeDark') },
  ], s.theme, { id: themeId });
  theme.addEventListener('change', () => ctx.updateSettings({ theme: theme.value }));

  const penId = nextId('pen');
  const pen = h('input', { type: 'checkbox', id: penId, checked: s.penOnly });
  pen.addEventListener('change', () => ctx.updateSettings({ penOnly: pen.checked, penAsked: true }));

  root.append(h('div', { class: 'page' },
    pageHeader(ctx, { title: t('settingsTitle'), backHref: '#/' }),
    h('section', { class: 'section settings' },
      h('div', { class: 'field' }, h('label', { for: uiId }, t('uiLanguage')), ui),
      h('div', { class: 'field' }, h('label', { for: famId }, t('defaultFamilyLanguage')), fam),
      h('div', { class: 'field' }, h('label', { for: themeId }, t('theme')), theme),
      h('div', { class: 'check-row' }, pen, h('label', { for: penId }, t('penOnly')))),
    h('section', { class: 'section' },
      h('h2', {}, t('privacyTitle')),
      h('p', {}, t('privacyText')),
      h('p', {}, t('installTip')),
      h('ul', {}, h('li', {}, t('installHowIos')), h('li', {}, t('installHowAndroid')))),
    h('section', { class: 'section danger-zone' },
      h('button', {
        type: 'button', class: 'btn danger',
        onClick: async () => {
          if (!(await confirmDialog(t, { title: t('deleteAll'), text: t('confirmDeleteAll'), ok: t('deleteAll'), danger: true }))) return;
          await ctx.deleteEverything();
          ctx.toast(ctx.t('deletedAll'));
          ctx.navigate('#/');
        },
      }, icon('trash'), h('span', {}, t('deleteAll')))),
    h('p', { class: 'muted small' }, t('appVersion', { v: APP_VERSION }))));
}
