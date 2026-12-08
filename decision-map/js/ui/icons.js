// Inline SVG icons (stroke = currentColor). Icons with class "flip" are mirrored in RTL.
import { h } from './dom.js';

const P = {
  back: '<path d="M15 5l-7 7 7 7"/>',
  next: '<path d="M9 5l7 7-7 7"/>',
  undo: '<path d="M9 14L4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>',
  redo: '<path d="M15 14l5-5-5-5"/><path d="M20 9H9.5a5.5 5.5 0 0 0 0 11H13"/>',
  line: '<path d="M12.2 3c-.7 3.2.6 6.3-.2 9.4-.6 2.6.5 5.6 0 8.6"/>',
  best: '<path d="M12 3.2l2.6 5.5 6 .8-4.4 4.2 1.1 6-5.3-2.9-5.3 2.9 1.1-6-4.4-4.2 6-.8z"/>',
  likely: '<path d="M4.2 11.2c.6-3.3 4.4-5.2 8.6-4.9 4.3.3 7.4 2.8 7 5.9-.4 3.1-4.3 5.3-8.6 4.9-4-.4-7.4-2.8-7-5.9.1-.7.4-1.4.9-2"/>',
  worst: '<path d="M5 5.4l14.2-.6M18.8 4.6l.6 14.6M19.6 18.9l-14.5.4M5.3 19.5L4.8 5"/>',
  pen: '<path d="M4 20l3.8-.9L19 7.9 16.1 5 4.9 16.2z"/><path d="M14 7l3 3"/>',
  red: '<path d="M4 20l3.8-.9L19 7.9 16.1 5 4.9 16.2z"/><path d="M14 7l3 3"/>',
  highlight: '<path d="M8 14l-3 6h6l1.5-3"/><path d="M8.5 13.5l4 4L21 9l-4-4z"/>',
  eraser: '<path d="M8 20h12"/><path d="M4.5 15.5L14 6l5 5-8.5 8.5H8.5z"/><path d="M9 11l5 5"/>',
  family: '<circle cx="8.5" cy="8" r="3"/><circle cx="17" cy="9" r="2.4"/><path d="M3 20c0-3.2 2.5-5.6 5.5-5.6S14 16.8 14 20"/><path d="M15 14.6c3 .1 6 1.6 6 5.4"/>',
  share: '<path d="M12 3v12"/><path d="M7.5 7.5L12 3l4.5 4.5"/><path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7"/>',
  download: '<path d="M12 3v12"/><path d="M7.5 10.5L12 15l4.5-4.5"/><path d="M5 21h14"/>',
  settings: '<circle cx="12" cy="12" r="3.2"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1"/>',
  book: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z"/><path d="M4 20.5A2.5 2.5 0 0 0 6.5 23H20v-5"/>',
  practice: '<path d="M2 9l10-5 10 5-10 5z"/><path d="M6 11.2v5c3.3 2.4 8.7 2.4 12 0v-5"/><path d="M22 9v6"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  trash: '<path d="M4 7h16"/><path d="M9 7V4h6v3"/><path d="M6.5 7l1 13h9l1-13"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
  list: '<path d="M10 6h10M10 12h10M10 18h10"/><path d="M3.5 6l1.3 1.3L7.3 4.8M3.5 12l1.3 1.3 2.5-2.5M3.5 18l1.3 1.3 2.5-2.5"/>',
  columns: '<rect x="3" y="4" width="7.5" height="16" rx="1.5"/><rect x="13.5" y="4" width="7.5" height="16" rx="1.5"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/>',
  logo: '<path d="M8 3.5c-.4 3 .5 6-.1 9-.4 2.3.3 5 .1 7.5"/><path d="M16 8c-.3 2.4.4 4.6 0 7"/><path d="M8 2.2l.9 1.8 2 .3-1.4 1.4.3 2-1.8-1-1.8 1 .3-2L5.1 4.3l2-.3z"/><path d="M6.3 12.3c.3-.9 1.3-1.4 2.2-1.3 1 .1 1.7.8 1.6 1.6-.1.9-1.1 1.5-2.1 1.4-1-.1-1.8-.8-1.7-1.7z"/><rect x="6.6" y="18.6" width="2.9" height="2.9"/><rect x="14.6" y="13.6" width="2.9" height="2.9"/>',
};

const FLIP = new Set(['back', 'next', 'undo', 'redo']);

export function icon(name, { size = 24, label } = {}) {
  const span = h('span', { class: `icon${FLIP.has(name) ? ' flip' : ''}`, 'aria-hidden': label ? null : 'true' });
  span.innerHTML = `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" focusable="false">${P[name] || ''}</svg>`;
  return span;
}
