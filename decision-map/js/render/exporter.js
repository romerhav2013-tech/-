// Builds the PNG that is given to the patient and family: the drawing, the legend, the date and
// the note "this is a conversation tool, not a consent form". No case nickname is included.

import { layout } from '../core/model.js';
import { wrapText } from '../core/layout.js';
import { makeTranslator, clinical, formatDate } from '../core/i18n.js';
import { drawScene, drawMark, THEMES, FONT_STACK } from './renderer.js';

const W = 1600;
const M = 72;

/**
 * Compose the export canvas.
 * opts: { drawing, lang, day, date (timestamp) }
 */
export function composeExport({ drawing, lang, day, date }) {
  const t = makeTranslator(lang);
  const c = clinical(lang);
  const dir = t.dir;
  const th = THEMES.light;
  const L = layout(drawing);
  const scale = (W - 2 * M) / L.width;
  const drawH = L.height * scale;

  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  const font = (size, weight = 400) => `${weight} ${size}px ${FONT_STACK}`;
  const measureWith = (f) => (s) => { ctx.font = f; return ctx.measureText(s).width; };

  const textW = W - 2 * M;
  const iconBox = 84;
  const intro = wrapText(c.familyIntro, textW, measureWith(font(30)));
  const legendIntro = wrapText(c.legendIntro, textW, measureWith(font(30)));
  const items = ['best', 'likely', 'worst'].map((k) => ({
    key: k,
    label: c.legend[k].label,
    lines: wrapText(c.legend[k].text, textW - iconBox - 20, measureWith(font(30))),
  }));
  const disclaimer = wrapText(c.disclaimer, textW - 60, measureWith(font(34, 700)));

  // ---- Measure ----
  let y = M;
  const H_TITLE = 60;
  const H_SUB = 46;
  y += H_TITLE + H_SUB + 24;
  const drawTop = y;
  y += drawH + 40;
  const legendTop = y;
  y += intro.length * 44 + 18;
  y += 50; // legend heading
  y += legendIntro.length * 44 + 20;
  const itemTops = [];
  for (const it of items) {
    itemTops.push(y);
    y += Math.max(iconBox, 46 + it.lines.length * 42) + 16;
  }
  y += 16;
  const discTop = y;
  const discH = disclaimer.length * 48 + 44;
  y += discH + 36;
  const footTop = y;
  y += 30 + M / 2;
  const H = Math.ceil(y);

  canvas.width = W;
  canvas.height = H;

  // ---- Draw ----
  ctx.fillStyle = th.paper;
  ctx.fillRect(0, 0, W, H);
  const startX = dir === 'rtl' ? W - M : M;
  const text = (s, x, yy, f, color = th.note, align = 'start') => {
    ctx.font = f;
    ctx.fillStyle = color;
    ctx.direction = dir;
    ctx.textAlign = align;
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(s, x, yy);
  };

  text(t('appName'), startX, M + 46, font(50, 700), th.ink);
  text(`${t('day', { n: day })} · ${formatDate(date, t.locale)}`, startX, M + H_TITLE + 34, font(32, 400), th.note);

  ctx.save();
  ctx.translate(M, drawTop);
  ctx.scale(scale, scale);
  drawScene(ctx, drawing, { theme: 'light' });
  ctx.restore();
  // Frame around the drawing.
  ctx.strokeStyle = 'rgba(40,40,40,0.18)';
  ctx.lineWidth = 2;
  ctx.strokeRect(M, drawTop, W - 2 * M, drawH);

  let ly = legendTop;
  intro.forEach((ln) => { text(ln, startX, ly + 32, font(30)); ly += 44; });
  ly += 18;
  text(t('legendTitle'), startX, ly + 36, font(36, 700), th.ink);
  ly += 50;
  legendIntro.forEach((ln) => { text(ln, startX, ly + 32, font(30)); ly += 44; });

  items.forEach((it, i) => {
    const top = itemTops[i];
    const iconCx = dir === 'rtl' ? W - M - iconBox / 2 : M + iconBox / 2;
    drawMark(ctx, it.key, iconCx, top + iconBox / 2, 1.25, th, `legend:${it.key}`);
    const tx = dir === 'rtl' ? W - M - iconBox - 20 : M + iconBox + 20;
    text(it.label, tx, top + 36, font(34, 700), th.ink);
    it.lines.forEach((ln, j) => text(ln, tx, top + 80 + j * 42, font(30)));
  });

  // Disclaimer box.
  ctx.strokeStyle = th.ink;
  ctx.lineWidth = 3;
  roundRect(ctx, M, discTop, W - 2 * M, discH, 18);
  ctx.stroke();
  disclaimer.forEach((ln, j) => text(ln, W / 2, discTop + 22 + 36 + j * 48, font(34, 700), th.ink, 'center'));

  text('Best Case / Worst Case', W / 2, footTop + 24, font(22), 'rgba(28,39,55,0.6)', 'center');
  return canvas;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function exportPngBlob(opts) {
  const canvas = composeExport(opts);
  return new Promise((resolve, reject) => {
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('toBlob failed'))), 'image/png');
  });
}

export function exportFilename(day, date) {
  const d = new Date(date);
  const pad = (n) => String(n).padStart(2, '0');
  return `decision-map-day-${day}-${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}.png`;
}
