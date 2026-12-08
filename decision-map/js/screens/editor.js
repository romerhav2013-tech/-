// The drawing screen. Pointer Events for finger, mouse and pen (with pressure when available).
import { h, nextId, debounce } from '../ui/dom.js';
import { icon } from '../ui/icons.js';
import { linkButton, notFound } from '../ui/page.js';
import { openDialog } from '../ui/dialogs.js';
import {
  layout, hitTest, findOption, columnOf, lineFromStroke, setLine, placeMark, moveMark, moveLineEnd, removeMark,
  setNote, setTitle, addOption, removeOption, setDir, clearLine, addInk, inkHits, removeInk, completeness, describe,
  MAX_NOTE, MAX_TITLE, MAX_OPTIONS, MIN_OPTIONS,
} from '../core/model.js';
import { createHistory, push, undo, redo, canUndo, canRedo } from '../core/history.js';
import { hashString } from '../core/geometry.js';
import { updateVersion } from '../core/cases.js';
import { drawScene, drawLiveStroke, PEN_WIDTH } from '../render/renderer.js';

const TOOLS = [
  { id: 'line', icon: 'line', label: 'toolLine' },
  { id: 'best', icon: 'best', label: 'toolBest' },
  { id: 'likely', icon: 'likely', label: 'toolLikely' },
  { id: 'worst', icon: 'worst', label: 'toolWorst' },
  { id: 'pen', icon: 'pen', label: 'toolPen' },
  { id: 'red', icon: 'red', label: 'toolRed' },
  { id: 'highlight', icon: 'highlight', label: 'toolHighlighter' },
  { id: 'eraser', icon: 'eraser', label: 'toolEraser' },
];
const INK_TOOLS = new Set(['pen', 'red', 'highlight']);
const MARK_TOOLS = new Set(['best', 'likely', 'worst']);
const TAP_SLOP = 8; // screen px

let markHintShown = false;

/**
 * Mount the editor.
 * src: { title, subtitle, drawing, onChange(drawing), backHref, familyHref, finishHref?,
 *        renderAside(el) → { update(drawing) }, asideLabel, asideIcon, flush?() }
 */
export function mountEditor(root, ctx, src) {
  const { t } = ctx;
  let hist = createHistory(src.drawing);
  let live = hist.present;
  let tool = 'line';
  let op = null;
  let selected = null;
  let scale = 1;
  let dpr = 1;
  let rafId = 0;

  // ---- DOM ----
  const undoBtn = h('button', { type: 'button', class: 'btn icon-only', 'aria-label': t('undo'), title: t('undo'), onClick: doUndo }, icon('undo'));
  const redoBtn = h('button', { type: 'button', class: 'btn icon-only', 'aria-label': t('redo'), title: t('redo'), onClick: doRedo }, icon('redo'));
  const asideId = nextId('aside');
  const asideBtn = h('button', { type: 'button', class: 'btn', 'aria-controls': asideId, 'aria-expanded': 'false', onClick: toggleAside },
    icon(src.asideIcon || 'list'), h('span', { class: 'label' }, src.asideLabel || t('remindersButton')));
  const optionsBtn = h('button', { type: 'button', class: 'btn', onClick: openOptions }, icon('columns'), h('span', { class: 'label' }, t('optionsButton')));

  const toolButtons = TOOLS.map((tl) => h('button', {
    type: 'button',
    class: `tool tool-${tl.id}`,
    'aria-pressed': tl.id === tool ? 'true' : 'false',
    'data-tool': tl.id,
    onClick: () => setTool(tl.id),
  }, icon(tl.icon, { size: 26 }), h('span', {}, t(tl.label))));

  const canvas = h('canvas', { class: 'drawing', role: 'img', 'aria-label': t('canvasLabel'), dir: t.dir });
  const wrap = h('div', { class: 'canvas-wrap' }, canvas);
  const aside = h('aside', { id: asideId, class: 'aside', 'aria-label': src.asideLabel || t('remindersTitle') });
  const srSummary = h('div', { class: 'sr-only', 'aria-live': 'polite' });

  const el = h('div', { class: 'editor', 'data-aside': window.matchMedia('(min-width: 1100px)').matches ? 'open' : 'closed' },
    h('div', { class: 'editor-bar' },
      linkButton(src.backHref, t('back'), { iconName: 'back', iconOnly: true }),
      h('div', { class: 'editor-title' }, h('h1', { dir: 'auto' }, src.title), src.subtitle ? h('span', { class: 'muted' }, src.subtitle) : null),
      h('div', { class: 'bar-group' }, undoBtn, redoBtn),
      h('div', { class: 'bar-group' }, optionsBtn, asideBtn,
        src.familyHref ? linkButton(src.familyHref, t('showFamily'), { iconName: 'family', kind: src.finishHref ? '' : 'primary' }) : null,
        src.finishHref ? linkButton(src.finishHref, t('finishPractice'), { iconName: 'check', kind: 'primary' }) : null)),
    h('div', { class: 'toolbar', role: 'toolbar', 'aria-label': t('toolsLabel') }, toolButtons),
    h('div', { class: 'editor-body' }, wrap, aside),
    srSummary);
  root.append(el);
  root.className = 'full';

  const asideApi = src.renderAside ? src.renderAside(aside) : null;
  syncAsideButton();

  // ---- State helpers ----
  function commit(next) {
    if (!next || next === hist.present) { live = hist.present; requestRender(); return; }
    const widthBefore = layout(hist.present).width;
    hist = push(hist, next);
    live = hist.present;
    src.onChange(live);
    updateChrome();
    if (layout(live).width !== widthBefore) resize();
    else requestRender();
  }

  function doUndo() { if (!canUndo(hist)) return; const w = layout(live).width; hist = undo(hist); live = hist.present; src.onChange(live); updateChrome(); if (layout(live).width !== w) resize(); else requestRender(); }
  function doRedo() { if (!canRedo(hist)) return; const w = layout(live).width; hist = redo(hist); live = hist.present; src.onChange(live); updateChrome(); if (layout(live).width !== w) resize(); else requestRender(); }

  function updateChrome() {
    undoBtn.disabled = !canUndo(hist);
    redoBtn.disabled = !canRedo(hist);
    if (asideApi && asideApi.update) asideApi.update(live);
    const desc = describe(live, {
      option: (i) => t('optionN', { n: i + 1 }),
      mark: (k) => ctx.clin.legend[k].label,
      noNote: t('noNote'),
      noLine: t('noLine'),
      lineOnly: t('lineWithoutMarks'),
    });
    canvas.setAttribute('aria-label', `${t('canvasLabel')}: ${desc.map((o) => `${o.name} – ${o.status || o.items.map((i) => `${i.label}: ${i.note}`).join('; ')}`).join('. ')}`);
  }

  function setTool(id) {
    tool = id;
    for (const b of toolButtons) b.setAttribute('aria-pressed', b.dataset.tool === id ? 'true' : 'false');
    canvas.dataset.tool = id;
  }

  function toggleAside() {
    el.dataset.aside = el.dataset.aside === 'open' ? 'closed' : 'open';
    syncAsideButton();
    resize();
  }
  function syncAsideButton() {
    asideBtn.setAttribute('aria-expanded', el.dataset.aside === 'open' ? 'true' : 'false');
  }

  // ---- Rendering ----
  function resize() {
    const L = layout(live);
    const w = wrap.clientWidth - 16;
    const hgt = wrap.clientHeight - 16;
    if (w <= 0 || hgt <= 0) return;
    scale = Math.min(w / L.width, hgt / L.height);
    dpr = Math.min(window.devicePixelRatio || 1, 3);
    const cw = Math.floor(L.width * scale);
    const ch = Math.floor(L.height * scale);
    canvas.style.width = `${cw}px`;
    canvas.style.height = `${ch}px`;
    canvas.width = Math.round(cw * dpr);
    canvas.height = Math.round(ch * dpr);
    render();
  }

  function requestRender() {
    if (rafId) return;
    rafId = requestAnimationFrame(() => { rafId = 0; render(); });
  }

  function render() {
    const c = canvas.getContext('2d');
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, canvas.width, canvas.height);
    c.setTransform(scale * dpr, 0, 0, scale * dpr, 0, 0);
    const theme = ctx.theme();
    drawScene(c, live, {
      theme,
      editor: true,
      selected,
      placeholderTitle: (i) => t('optionN', { n: i + 1 }),
      emptyHint: t('drawLineHere'),
    });
    if (op && (op.kind === 'ink' || op.kind === 'line')) {
      const color = op.kind === 'line' ? 'ink' : op.color;
      drawLiveStroke(c, op.points, color, op.kind === 'line' ? 3.6 : PEN_WIDTH[color], theme);
    }
  }

  // ---- Pointer input ----
  function toScene(e) {
    const r = canvas.getBoundingClientRect();
    const pen = e.pointerType === 'pen';
    return { x: (e.clientX - r.left) / scale, y: (e.clientY - r.top) / scale, p: pen ? (e.pressure || 0.5) : 0.5 };
  }

  function notePen() {
    if (ctx.settings.penAsked) return;
    ctx.updateSettings({ penOnly: true, penAsked: true });
    ctx.toast(t('penDetected'), { timeout: 7000 });
  }

  function onDown(e) {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (e.pointerType === 'pen') notePen();
    if (op) {
      // A pen landing while a palm/finger is "drawing": drop the finger stroke.
      if (op.pointerType === 'touch' && e.pointerType === 'pen') cancelOp();
      else return;
    }
    const p = toScene(e);
    const fingerBlocked = e.pointerType === 'touch' && ctx.settings.penOnly;
    const r = Math.max(30, 26 / scale);
    const hit = hitTest(live, p.x, p.y, r);
    let next = null;
    if (INK_TOOLS.has(tool)) {
      if (fingerBlocked) return;
      next = { kind: 'ink', color: tool === 'pen' ? 'ink' : tool, points: [p] };
    } else if (tool === 'eraser') {
      if (fingerBlocked) return;
      next = { kind: 'erase' };
      eraseAt(p);
    } else if (hit && (hit.type === 'mark' || hit.type === 'end')) {
      next = { kind: 'drag', hit, base: live, moved: false };
      if (hit.type === 'mark') selected = { optionId: hit.optionId, key: hit.key };
    } else if (hit && hit.type === 'title') {
      next = { kind: 'tapTitle', hit, moved: false };
    } else if (hit && hit.type === 'column') {
      if (tool === 'line') {
        if (fingerBlocked) return;
        next = { kind: 'line', optionId: hit.optionId, points: [p] };
      } else {
        next = { kind: 'tapPlace', hit, moved: false };
      }
    }
    if (!next) return;
    e.preventDefault();
    try { canvas.setPointerCapture(e.pointerId); } catch { /* ignore */ }
    next.pointerId = e.pointerId;
    next.pointerType = e.pointerType;
    next.startX = e.clientX;
    next.startY = e.clientY;
    op = next;
    requestRender();
  }

  function addPoint(points, q) {
    const last = points[points.length - 1];
    if (last && Math.hypot(last.x - q.x, last.y - q.y) < 0.8) return;
    points.push(q);
  }

  function onMove(e) {
    if (!op || e.pointerId !== op.pointerId) return;
    e.preventDefault();
    const moved = Math.hypot(e.clientX - op.startX, e.clientY - op.startY) > TAP_SLOP;
    switch (op.kind) {
      case 'ink':
      case 'line': {
        const events = typeof e.getCoalescedEvents === 'function' ? e.getCoalescedEvents() : [];
        for (const ev of events.length ? events : [e]) addPoint(op.points, toScene(ev));
        break;
      }
      case 'erase':
        eraseAt(toScene(e));
        break;
      case 'drag': {
        if (moved) op.moved = true;
        if (op.moved) {
          const y = toScene(e).y;
          live = op.hit.type === 'mark' ? moveMark(op.base, op.hit.optionId, op.hit.key, y) : moveLineEnd(op.base, op.hit.optionId, op.hit.end, y);
        }
        break;
      }
      default:
        if (moved) op.moved = true;
    }
    requestRender();
  }

  function eraseAt(p) {
    const ids = inkHits(live, p.x, p.y, Math.max(14, 16 / scale));
    if (ids.length) live = removeInk(live, ids);
  }

  function onUp(e) {
    if (!op || e.pointerId !== op.pointerId) return;
    const o = op;
    op = null;
    switch (o.kind) {
      case 'ink':
        commit(addInk(hist.present, o.points, { color: o.color, width: PEN_WIDTH[o.color] }));
        break;
      case 'line': {
        const col = columnOf(hist.present, o.optionId);
        const local = o.points.map((q) => ({ x: q.x - col.x0, y: q.y }));
        const line = lineFromStroke(local, hashString(`${o.optionId}:${Date.now()}`));
        if (!line) { ctx.toast(t('lineTooShort')); requestRender(); } else commit(setLine(hist.present, o.optionId, line));
        break;
      }
      case 'erase':
        commit(live);
        break;
      case 'drag':
        if (o.moved) { selected = null; commit(live); } else if (o.hit.type === 'mark' && !(MARK_TOOLS.has(tool) && tool !== o.hit.key)) openNote(o.hit);
        else if (MARK_TOOLS.has(tool)) { selected = null; place(o.hit.optionId, toScene(e).y); }
        else { selected = null; requestRender(); }
        break;
      case 'tapTitle':
        if (!o.moved) editTitle(o.hit.optionId);
        break;
      case 'tapPlace':
        if (!o.moved) place(o.hit.optionId, toScene(e).y);
        break;
      default:
    }
    requestRender();
  }

  function cancelOp() {
    if (!op) return;
    op = null;
    live = hist.present;
    selected = null;
    requestRender();
  }

  function onCancel(e) {
    if (op && e.pointerId === op.pointerId) cancelOp();
  }

  function place(optionId, y) {
    const o = findOption(hist.present, optionId);
    if (!MARK_TOOLS.has(tool)) return;
    if (!o || !o.line) { ctx.toast(t('needLine')); return; }
    commit(placeMark(hist.present, optionId, tool, y));
    if (!markHintShown) { markHintShown = true; ctx.toast(t('markHint'), { timeout: 6000 }); }
  }

  // ---- Dialogs ----
  async function openNote(hit) {
    const o = findOption(hist.present, hit.optionId);
    const m = o && o.marks[hit.key];
    if (!m) return;
    selected = { optionId: hit.optionId, key: hit.key };
    requestRender();
    const index = hist.present.options.indexOf(o);
    const taId = nextId('note');
    const ta = h('textarea', { id: taId, rows: '4', maxlength: String(MAX_NOTE), dir: 'auto', placeholder: t('notePlaceholder'), autofocus: true });
    ta.value = m.note || '';
    const chips = ctx.clin.lifeChips.map((word) => h('button', {
      type: 'button',
      class: 'chip',
      onClick: () => insertAtCursor(ta, word),
    }, word));
    const res = await openDialog({
      title: `${ctx.clin.legend[hit.key].label} – ${o.title || t('optionN', { n: index + 1 })}`,
      body: [
        h('label', { class: 'sr-only', for: taId }, ctx.clin.legend[hit.key].label),
        ta,
        h('p', { class: 'hint' }, t('lifeHelpers')),
        h('div', { class: 'chips' }, chips),
      ],
      actions: [
        { label: t('removeMark'), value: 'remove', kind: 'danger' },
        { label: t('cancel'), value: null },
        { label: t('save'), value: 'save', kind: 'primary' },
      ],
    });
    if (res === 'save') commit(setNote(hist.present, hit.optionId, hit.key, ta.value));
    else if (res === 'remove') commit(removeMark(hist.present, hit.optionId, hit.key));
    selected = null;
    requestRender();
  }

  async function editTitle(optionId) {
    const o = findOption(hist.present, optionId);
    if (!o) return;
    const id = nextId('title');
    const input = h('input', { id, type: 'text', maxlength: String(MAX_TITLE), dir: 'auto', value: o.title, autocomplete: 'off', autofocus: true });
    const res = await openDialog({
      title: t('editTitle'),
      body: [h('div', { class: 'field' }, h('label', { for: id }, t('optionTitle')), input)],
      actions: [{ label: t('cancel'), value: null }, { label: t('save'), value: 'save', kind: 'primary' }],
    });
    if (res === 'save') commit(setTitle(hist.present, optionId, input.value));
  }

  async function openOptions() {
    const body = h('div', { class: 'options-sheet' });
    const buildBody = () => {
      body.replaceChildren();
      const d = hist.present;
      d.options.forEach((o, i) => {
        const id = nextId('opt');
        const input = h('input', { id, type: 'text', dir: 'auto', maxlength: String(MAX_TITLE), value: o.title, placeholder: t('optionN', { n: i + 1 }), autocomplete: 'off' });
        input.addEventListener('change', () => commit(setTitle(hist.present, o.id, input.value)));
        body.append(h('fieldset', { class: 'option-row' },
          h('legend', {}, t('optionN', { n: i + 1 })),
          h('div', { class: 'field' }, h('label', { for: id }, t('optionTitle')), input),
          h('div', { class: 'row' },
            o.line ? h('button', { type: 'button', class: 'btn small', onClick: () => { commit(clearLine(hist.present, o.id)); buildBody(); } }, t('clearLine')) : null,
            d.options.length > MIN_OPTIONS ? h('button', { type: 'button', class: 'btn small danger', onClick: () => { commit(removeOption(hist.present, o.id)); buildBody(); } }, icon('trash', { size: 20 }), h('span', {}, t('removeOption'))) : null)));
      });
      if (d.options.length < MAX_OPTIONS) {
        body.append(h('button', { type: 'button', class: 'btn', onClick: () => { commit(addOption(hist.present)); buildBody(); } }, icon('plus'), h('span', {}, t('addOption'))));
      }
      const name = nextId('dir');
      const radio = (value, label) => {
        const id = nextId('r');
        const r = h('input', { type: 'radio', name, id, value, checked: d.dir === value });
        r.addEventListener('change', () => { if (r.checked) commit(setDir(hist.present, value)); });
        return h('div', { class: 'check-row' }, r, h('label', { for: id }, label));
      };
      body.append(h('fieldset', { class: 'option-row' }, h('legend', {}, t('columnOrder')), radio('rtl', t('orderRtl')), radio('ltr', t('orderLtr'))));
    };
    buildBody();
    await openDialog({ title: t('optionsTitle'), body: [body], actions: [{ label: t('done'), value: 'done', kind: 'primary' }] });
  }

  // ---- Wiring ----
  canvas.addEventListener('pointerdown', onDown);
  canvas.addEventListener('pointermove', onMove);
  canvas.addEventListener('pointerup', onUp);
  canvas.addEventListener('pointercancel', onCancel);
  // Stop iOS from scrolling / showing the magnifier while drawing.
  const stopTouch = (e) => { if (e.target === canvas) e.preventDefault(); };
  canvas.addEventListener('touchstart', stopTouch, { passive: false });
  canvas.addEventListener('touchmove', stopTouch, { passive: false });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  const onKey = (e) => {
    if (document.querySelector('dialog[open]')) return;
    const mod = e.ctrlKey || e.metaKey;
    if (mod && e.key.toLowerCase() === 'z') { e.preventDefault(); if (e.shiftKey) doRedo(); else doUndo(); }
    else if (mod && e.key.toLowerCase() === 'y') { e.preventDefault(); doRedo(); }
  };
  document.addEventListener('keydown', onKey);
  const onTheme = () => requestRender();
  window.addEventListener('dm-theme', onTheme);
  const ro = new ResizeObserver(() => resize());
  ro.observe(wrap);
  const onHide = () => { if (src.flush) src.flush(); };
  document.addEventListener('visibilitychange', onHide);
  window.addEventListener('pagehide', onHide);

  setTool(tool);
  updateChrome();
  resize();

  return async () => {
    ro.disconnect();
    document.removeEventListener('keydown', onKey);
    window.removeEventListener('dm-theme', onTheme);
    document.removeEventListener('visibilitychange', onHide);
    window.removeEventListener('pagehide', onHide);
    if (rafId) cancelAnimationFrame(rafId);
    if (src.flush) await src.flush();
  };
}

function insertAtCursor(ta, word) {
  const start = ta.selectionStart ?? ta.value.length;
  const end = ta.selectionEnd ?? ta.value.length;
  const before = ta.value.slice(0, start);
  const sep = before && !/\s$/u.test(before) ? '\n' : '';
  const insert = `${sep}${word}: `;
  ta.value = before + insert + ta.value.slice(end);
  const pos = start + insert.length;
  ta.focus();
  ta.setSelectionRange(pos, pos);
}

// ---- Surgeon reminders (never shown to the family) ----
export function remindersAside(el, ctx, api) {
  const { t, clin } = ctx;
  const v = api.getVersion();
  const status = h('p', { class: 'status', 'aria-live': 'polite' });
  const checks = clin.checklist.map((item) => {
    const id = nextId('chk');
    const cb = h('input', { type: 'checkbox', id, checked: !!(v.checklist && v.checklist[item.id]) });
    cb.addEventListener('change', () => {
      const cur = api.getVersion();
      api.update({ checklist: { ...cur.checklist, [item.id]: cb.checked } });
    });
    return h('li', { class: 'check-row' }, cb, h('label', { for: id }, item.text));
  });
  const valId = nextId('calc');
  const srcId = nextId('calc');
  const val = h('input', { id: valId, type: 'text', maxlength: '40', value: v.calc.value, placeholder: clin.calc.valuePlaceholder, dir: 'auto', autocomplete: 'off' });
  const source = h('input', { id: srcId, type: 'text', maxlength: '120', value: v.calc.source, placeholder: clin.calc.sourcePlaceholder, dir: 'auto', autocomplete: 'off' });
  const saveCalc = () => api.update({ calc: { value: val.value.trim(), source: source.value.trim() } });
  val.addEventListener('change', saveCalc);
  source.addEventListener('change', saveCalc);

  el.append(
    h('h2', {}, t('remindersTitle')),
    h('p', { class: 'only-you' }, icon('check', { size: 18 }), h('span', {}, t('onlyYou'))),
    h('ul', { class: 'checklist' }, checks),
    status,
    h('ul', { class: 'tips' }, clin.tips.map((tip) => h('li', {}, tip))),
    h('fieldset', { class: 'calc' },
      h('legend', {}, clin.calc.title),
      h('div', { class: 'field' }, h('label', { for: valId }, clin.calc.value), val),
      h('div', { class: 'field' }, h('label', { for: srcId }, clin.calc.source), source),
      h('p', { class: 'hint' }, clin.calc.note)));

  return {
    update(drawing) {
      const c = completeness(drawing);
      status.textContent = t('completeStatus', { done: c.complete, total: c.total });
      status.classList.toggle('ok', c.complete === c.total);
    },
  };
}

export async function caseEditorScreen(root, ctx, [caseId, versionId]) {
  let c = await ctx.store.getCase(caseId);
  const v = c && c.versions.find((x) => x.id === versionId);
  if (!c || !v) return notFound(root, ctx);
  const saver = debounce(async () => {
    try { await ctx.store.saveCase(c); } catch { ctx.toast(ctx.t('saveFailed')); }
  }, 350);
  const getVersion = () => c.versions.find((x) => x.id === versionId);
  return mountEditor(root, ctx, {
    title: c.alias,
    subtitle: ctx.t('day', { n: v.day }),
    drawing: v.drawing,
    onChange: (d) => { c = updateVersion(c, versionId, { drawing: d }); saver(); },
    backHref: `#/case/${caseId}`,
    familyHref: `#/family/${caseId}/${versionId}`,
    renderAside: (el) => remindersAside(el, ctx, {
      getVersion,
      update: (patch) => { c = updateVersion(c, versionId, patch); saver(); },
    }),
    flush: () => saver.flush(),
  });
}
