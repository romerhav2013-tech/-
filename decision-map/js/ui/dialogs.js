// Accessible modal dialogs built on <dialog>. Each returns a Promise with the chosen value.
import { h, nextId } from './dom.js';

/**
 * openDialog({ title, body, actions: [{ label, value, kind, onClick, disabled }], className, lang, dir })
 * Resolves with the value of the button pressed, or null on Escape / backdrop.
 * An action's onClick runs synchronously inside the click (needed for navigator.share on Safari);
 * return false from it to keep the dialog open.
 */
export function openDialog({ title, body = [], actions = [], className = '', lang, dir } = {}) {
  const titleId = nextId('dlg');
  const buttons = actions.map((a) => h('button', {
    type: 'button',
    class: `btn ${a.kind || ''}`,
    disabled: a.disabled || null,
    'data-value': a.value ?? '',
  }, a.label));
  const dialog = h('dialog', { class: `dialog ${className}`, 'aria-labelledby': titleId, lang, dir },
    h('h2', { id: titleId, class: 'dialog-title' }, title),
    h('div', { class: 'dialog-body' }, body),
    h('div', { class: 'dialog-actions' }, buttons));
  document.body.append(dialog);

  const promise = new Promise((resolve) => {
    let result = null;
    buttons.forEach((btn, i) => btn.addEventListener('click', () => {
      const a = actions[i];
      if (a.onClick && a.onClick() === false) return;
      result = a.value ?? null;
      dialog.close();
    }));
    dialog.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(); });
    dialog.addEventListener('close', () => { dialog.remove(); resolve(result); });
  });
  dialog.showModal();
  const focusTarget = dialog.querySelector('[autofocus], input, textarea, select') || buttons[buttons.length - 1];
  if (focusTarget) focusTarget.focus();
  return Object.assign(promise, { dialog, buttons });
}

export function confirmDialog(t, { title, text, ok, danger = false }) {
  return openDialog({
    title,
    body: [h('p', {}, text)],
    actions: [
      { label: t('cancel'), value: false },
      { label: ok || t('delete'), value: true, kind: danger ? 'danger' : 'primary' },
    ],
  }).then((v) => v === true);
}
