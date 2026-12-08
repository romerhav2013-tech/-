// Tiny DOM helpers (no framework).

/** h('button', { class: 'btn', onClick: fn }, 'text', childNode, [more]) */
export function h(tag, props, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
    else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2).toLowerCase(), v);
    else if (k === 'value') el.value = v;
    else if (k === 'checked') el.checked = !!v;
    else if (k === 'html') el.innerHTML = v; // only used for our own static SVG icons
    else if (v === true) el.setAttribute(k, '');
    else el.setAttribute(k, String(v));
  }
  append(el, children);
  return el;
}

export function append(el, children) {
  for (const c of children.flat(Infinity)) {
    if (c == null || c === false) continue;
    el.append(c instanceof Node ? c : document.createTextNode(String(c)));
  }
  return el;
}

let uid = 0;
export const nextId = (prefix = 'id') => `${prefix}-${++uid}`;

export function debounce(fn, ms) {
  let timer = null;
  let pending = false;
  const run = () => { timer = null; pending = false; return fn(); };
  const d = () => { pending = true; clearTimeout(timer); timer = setTimeout(run, ms); };
  d.flush = () => { if (pending) { clearTimeout(timer); return run(); } return undefined; };
  return d;
}

export function select(options, value, props = {}) {
  const s = h('select', props, options.map((o) => h('option', { value: o.value }, o.label)));
  s.value = value;
  return s;
}
