// Shared page chrome for the simple (non-drawing) screens.
import { h } from './dom.js';
import { icon } from './icons.js';

export function linkButton(href, label, { iconName, kind = '', iconOnly = false } = {}) {
  return h('a', { class: `btn ${kind}${iconOnly ? ' icon-only' : ''}`, href, 'aria-label': iconOnly ? label : null, title: iconOnly ? label : null },
    iconName ? icon(iconName) : null, iconOnly ? null : h('span', {}, label));
}

export function pageHeader(ctx, { title, backHref, actions = [] }) {
  return h('header', { class: 'page-header' },
    backHref ? linkButton(backHref, ctx.t('back'), { iconName: 'back', iconOnly: true }) : null,
    h('h1', { class: 'page-title', tabindex: '-1' }, title),
    actions.length ? h('div', { class: 'page-actions' }, actions) : null);
}

export function notFound(root, ctx) {
  root.append(h('div', { class: 'page' },
    pageHeader(ctx, { title: ctx.t('notFound'), backHref: '#/' }),
    h('p', {}, linkButton('#/', ctx.t('goHome'), { kind: 'primary' }))));
}
