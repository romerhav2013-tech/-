/** Where to look in a picture of the clip: a crop around the player and the lines of the body. */
import { LM_SIZE, type PoseFrame } from './analyze';

export const BONES: [number, number][] = [
  [11, 12], [23, 24], [11, 23], [12, 24],
  [23, 25], [25, 27], [24, 26], [26, 28],
];
export const ARMS: Record<'left' | 'right', [number, number][]> = {
  left: [[11, 13], [13, 15]],
  right: [[12, 14], [14, 16]],
};

/** The followed body closest in time to `t`. */
export function frameAt(frames: PoseFrame[], t: number): PoseFrame | null {
  let best: PoseFrame | null = null;
  for (const f of frames) if (f.lm && (!best || Math.abs(f.t - t) < Math.abs(best.t - t))) best = f;
  return best;
}

export interface Crop {
  x: number;
  y: number;
  w: number;
  h: number;
}
/** One crop, in pixels, that holds the player in all the given pictures. `ratio` is width / height. */
export function cropAround(frames: PoseFrame[], width: number, height: number, ratio: number): Crop {
  let [x0, y0, x1, y1] = [1, 1, 0, 0];
  for (const f of frames) {
    if (!f.lm) continue;
    for (let i = 0; i < f.lm.length; i += LM_SIZE) {
      x0 = Math.min(x0, f.lm[i]);
      x1 = Math.max(x1, f.lm[i]);
      y0 = Math.min(y0, f.lm[i + 1]);
      y1 = Math.max(y1, f.lm[i + 1]);
    }
  }
  if (x1 <= x0 || y1 <= y0) [x0, y0, x1, y1] = [0, 0, 1, 1];
  // Room for the racket and the top of the head, which the model does not mark.
  let h = Math.max((y1 - y0) * height * 1.25, ((x1 - x0) * width * 1.25) / ratio);
  h = Math.min(h, height, width / ratio);
  const w = h * ratio;
  const place = (mid: number, size: number, max: number) => Math.min(Math.max(0, mid - size / 2), max - size);
  return { x: place(((x0 + x1) / 2) * width, w, width), y: place(((y0 + y1) / 2) * height, h, height), w, h };
}
