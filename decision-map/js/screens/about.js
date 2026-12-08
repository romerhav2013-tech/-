// "About the method": own-words explanation, credit, the three sources, and an honest note.
import { h } from '../ui/dom.js';
import { pageHeader } from '../ui/page.js';
import { REFERENCES } from '../content/clinical.js';
import { APP_VERSION } from '../version.js';

export function aboutScreen(root, ctx) {
  const { t, clin } = ctx;
  const a = clin.about;
  root.append(h('div', { class: 'page prose' },
    pageHeader(ctx, { title: t('aboutTitle'), backHref: '#/' }),
    a.sections.map((s) => h('section', { class: 'section' }, h('h2', {}, s.title), s.paragraphs.map((p) => h('p', {}, p)))),
    h('section', { class: 'section callout' }, h('h2', {}, a.honesty.title), h('p', {}, a.honesty.text)),
    h('section', { class: 'section' }, h('h2', {}, a.credit.title), h('p', {}, a.credit.text)),
    h('section', { class: 'section' },
      h('h2', {}, t('sourcesTitle')),
      h('ol', { class: 'refs', dir: 'ltr' }, REFERENCES.map((r) => h('li', {},
        h('span', {}, `${r.text} `),
        h('a', { href: `https://doi.org/${r.doi}`, target: '_blank', rel: 'noopener noreferrer' }, `doi:${r.doi}`))))),
    h('p', { class: 'muted small' }, t('appVersion', { v: APP_VERSION }))));
}
