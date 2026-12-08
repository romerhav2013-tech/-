import { h } from './dom.js';

let region = null;

function getRegion() {
  if (!region) region = document.getElementById('toast');
  return region;
}

/** Short status message, announced to screen readers. Optional action button. */
export function toast(message, { action, timeout = 4500 } = {}) {
  const r = getRegion();
  if (!r) return;
  const item = h('div', { class: 'toast-item' }, h('span', {}, message));
  if (action) {
    item.append(h('button', { type: 'button', class: 'btn small', onClick: () => { action.onClick(); item.remove(); } }, action.label));
  }
  r.append(item);
  if (timeout) setTimeout(() => item.remove(), action ? timeout * 3 : timeout);
}
