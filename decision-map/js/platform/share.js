// Share the exported PNG with the Web Share API (including the file), or download it.
// Before anything leaves the device the clinician sees a privacy reminder.
import { h } from '../ui/dom.js';
import { openDialog } from '../ui/dialogs.js';

export function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = h('a', { href: url, download: filename, style: { display: 'none' } });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 15000);
}

function canShareFile(file) {
  try {
    return !!(navigator.share && navigator.canShare && navigator.canShare({ files: [file] }));
  } catch {
    return false;
  }
}

/**
 * opts: { buildBlob: () => Promise<Blob>, filename, title }
 * The image is prepared while the reminder is shown, so that navigator.share can be called directly
 * inside the button click (Safari requires that).
 */
export async function shareFlow(ctx, { buildBlob, filename, title }) {
  const { t } = ctx;
  let file = null;
  const status = h('p', { class: 'hint', 'aria-live': 'polite' }, t('preparingImage'));
  const actions = [
    { label: t('cancel'), value: null },
    { label: t('saveImage'), value: 'download', disabled: true },
  ];
  const wantsShare = typeof navigator.share === 'function';
  if (wantsShare) actions.push({ label: t('share'), value: 'share', kind: 'primary', disabled: true, onClick: () => doShare() });

  const dlg = openDialog({
    title: t('shareCheckTitle'),
    body: [h('p', { class: 'share-check' }, t('shareCheckText')), status],
    actions,
  });

  function doShare() {
    if (!file) return false;
    if (!canShareFile(file)) {
      downloadBlob(file, filename);
      ctx.toast(t('shareFallback'));
      return true;
    }
    navigator.share({ files: [file], title }).catch((err) => {
      if (err && err.name === 'AbortError') return;
      downloadBlob(file, filename);
      ctx.toast(t('shareFallback'));
    });
    return true;
  }

  buildBlob().then((blob) => {
    file = new File([blob], filename, { type: 'image/png' });
    status.textContent = '';
    for (const b of dlg.buttons) b.disabled = false;
  }).catch(() => { status.textContent = t('saveFailed'); });

  const choice = await dlg;
  if (choice === 'download' && file) {
    downloadBlob(file, filename);
    ctx.toast(t('imageSaved'));
  }
}
