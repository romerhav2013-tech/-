// Pure text-layout helpers used by the renderer. The text measuring function is injected,
// so these can be tested without a canvas.

/** Wrap text into lines no wider than maxWidth. Explicit newlines are kept. Long words are broken. */
export function wrapText(text, maxWidth, measure) {
  const out = [];
  for (const para of String(text ?? '').split(/\r?\n/u)) {
    const words = para.split(/\s+/u).filter(Boolean);
    if (words.length === 0) { out.push(''); continue; }
    let line = '';
    for (const w of words) {
      const cand = line ? `${line} ${w}` : w;
      if (measure(cand) <= maxWidth) { line = cand; continue; }
      if (line) out.push(line);
      if (measure(w) <= maxWidth) { line = w; continue; }
      let chunk = '';
      for (const ch of Array.from(w)) {
        if (chunk && measure(chunk + ch) > maxWidth) { out.push(chunk); chunk = ch; } else chunk += ch;
      }
      line = chunk;
    }
    out.push(line);
  }
  while (out.length && out[out.length - 1] === '') out.pop();
  return out;
}

/**
 * Stack boxes vertically so they do not overlap.
 * items: [{ y: desired top, h: height }] → array of tops in input order.
 */
export function stackBoxes(items, { gap = 8, minY = -Infinity, maxY = Infinity } = {}) {
  const order = items.map((it, i) => ({ y: it.y, h: it.h, i })).sort((a, b) => a.y - b.y);
  const tops = new Array(items.length);
  let prevBottom = -Infinity;
  for (const it of order) {
    const top = Math.max(it.y, minY, prevBottom + gap);
    tops[it.i] = top;
    prevBottom = top + it.h;
  }
  // If the last box runs off the page, push the stack up (never above minY).
  let overflow = prevBottom - maxY;
  for (let k = order.length - 1; k >= 0 && overflow > 0; k--) {
    const it = order[k];
    const room = k === 0 ? tops[it.i] - minY : tops[it.i] - (tops[order[k - 1].i] + order[k - 1].h + gap);
    const shift = Math.min(overflow, Math.max(0, room));
    for (let j = k; j < order.length; j++) tops[order[j].i] -= shift;
    overflow -= shift;
  }
  return tops;
}

/** Notes go on the side of the line that has more room. Returns the physical side. */
export function noteSide(lineX, colWidth) {
  return colWidth - lineX >= lineX ? 'right' : 'left';
}
