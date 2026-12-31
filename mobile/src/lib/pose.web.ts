/**
 * The web version of the pose tracking: the same model, run by the browser. The model and
 * MediaPipe's own files are copied to public/pose by scripts/web-pose.mjs before a web build
 * and loaded only when someone analyses a clip.
 */
import type { PoseLandmarker } from '@mediapipe/tasks-vision';
import { LM_COUNT, type PoseFrame } from '@/domain/stroke/analyze';
import { bundleModels, fromBase64 } from './poseBundle';
import { PoseFailed, type Still } from './poseTypes';

export { PoseFailed, type Still };
export const poseAvailable = typeof WebAssembly === 'object';

const FPS = 15;
const MIN_FPS = 12;
const MAX_FRAMES = 110;
const FRAME_SIDE = 640;
const STILL_SIDE = 720;

let turn = 0;
let model: Promise<PoseLandmarker> | null = null;

type Vision = typeof import('@mediapipe/tasks-vision');
/** Loaded from public/pose at run time: Metro cannot bundle a library that imports by a computed name. */
function loadVision(base: string): Promise<Vision> {
  return new Promise((resolve, reject) => {
    const el = document.createElement('script');
    el.type = 'module';
    const name = '__ttVision';
    const w = window as unknown as Record<string, unknown>;
    w[name] = (v: Vision) => {
      delete w[name];
      resolve(v);
    };
    el.src = `${base}load.mjs`;
    el.onerror = () => reject(new Error('load'));
    document.head.appendChild(el);
  });
}
async function modelFile(url: string) {
  const res = await fetch(url);
  if (!res.ok) throw new Error('load');
  const file = (await res.json()) as { name: string; base64: string };
  return { name: file.name, data: fromBase64(file.base64) };
}
/** The part of the progress bar that belongs to loading the model, the first time only. */
const LOAD_PART = 0.25;
function loadModel(onProgress: (part: number) => void): Promise<PoseLandmarker> {
  model ??= (async () => {
    const base = new URL('pose/', document.baseURI).href;
    let parts = 0;
    const step = <T>(v: T): T => {
      onProgress((++parts / 4) * LOAD_PART);
      return v;
    };
    const [{ FilesetResolver, PoseLandmarker }, ...models] = await Promise.all([
      loadVision(base).then(step),
      modelFile(`${base}pose_detector.json`).then(step),
      modelFile(`${base}pose_landmarks_detector.json`).then(step),
    ]);
    const files = await FilesetResolver.forVisionTasks(base.replace(/\/$/, ''));
    return PoseLandmarker.createFromOptions(files, {
      baseOptions: { modelAssetBuffer: bundleModels(models), delegate: 'CPU' },
      runningMode: 'IMAGE',
      numPoses: 1,
    });
  })();
  model.catch(() => (model = null));
  return model;
}

async function open(uri: string): Promise<HTMLVideoElement> {
  const v = document.createElement('video');
  v.muted = true;
  v.playsInline = true;
  v.preload = 'auto';
  await new Promise<void>((resolve, reject) => {
    v.onloadeddata = () => resolve();
    v.onerror = () => reject(new PoseFailed('video'));
    v.src = uri;
  });
  // Clips recorded in the browser do not say how long they are until the end is reached.
  if (!Number.isFinite(v.duration)) {
    await seek(v, 1e6);
    if (!Number.isFinite(v.duration)) throw new PoseFailed('video');
  }
  return v;
}
function seek(v: HTMLVideoElement, t: number): Promise<void> {
  return new Promise((resolve, reject) => {
    v.onseeked = () => resolve();
    v.onerror = () => reject(new PoseFailed('video'));
    v.currentTime = t;
  });
}
function draw(v: HTMLVideoElement, side: number): HTMLCanvasElement {
  const k = Math.min(1, side / Math.max(v.videoWidth, v.videoHeight));
  const c = document.createElement('canvas');
  c.width = Math.round(v.videoWidth * k);
  c.height = Math.round(v.videoHeight * k);
  c.getContext('2d')!.drawImage(v, 0, 0, c.width, c.height);
  return c;
}

export async function trackPose(uri: string, onProgress: (part: number) => void): Promise<PoseFrame[]> {
  const mine = ++turn;
  const v = await open(uri);
  if (!v.videoWidth) throw new PoseFailed('video');
  const loaded = model ? 0 : LOAD_PART;
  let landmarker: PoseLandmarker;
  try {
    landmarker = await loadModel((part) => turn === mine && onProgress(part));
  } catch {
    throw new PoseFailed('model');
  }
  const fps = Math.max(MIN_FPS, Math.min(FPS, MAX_FRAMES / v.duration));
  const count = Math.min(MAX_FRAMES, Math.max(1, Math.floor(v.duration * fps)));
  const from = Math.max(0, (v.duration - count / fps) / 2);
  const out: PoseFrame[] = [];
  for (let i = 0; i < count; i++) {
    if (turn !== mine) throw new PoseFailed('cancelled');
    const t = from + i / fps;
    await seek(v, t);
    const r = landmarker.detect(draw(v, FRAME_SIDE));
    const flat = r.landmarks[0];
    const body = r.worldLandmarks[0];
    out.push({ t, lm: flat && body && flat.length === LM_COUNT ? flat.flatMap((p, k) => [p.x, p.y, body[k].x, body[k].y, body[k].z, p.visibility]) : null });
    onProgress(loaded + ((1 - loaded) * (i + 1)) / count);
    // Lets the progress bar draw between pictures.
    await new Promise((done) => setTimeout(done));
  }
  return out;
}

export async function poseStills(uri: string, times: number[]): Promise<Still[]> {
  try {
    const v = await open(uri);
    const out: Still[] = [];
    for (const t of times) {
      await seek(v, t);
      const c = draw(v, STILL_SIDE);
      out.push({ t, uri: c.toDataURL('image/jpeg', 0.82), width: c.width, height: c.height });
    }
    return out;
  } catch {
    return [];
  }
}

export function cancelPose(): void {
  turn++;
}
