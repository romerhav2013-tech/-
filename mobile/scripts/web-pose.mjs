/**
 * Copies what the web build needs to track a body into public/pose: MediaPipe's browser files
 * from node_modules and the model that the Android module already holds. Run before `expo
 * export -p web` (npm run build:web does both). The folder is generated, so git ignores it.
 *
 * The model is a ".task" bundle, a type that many web hosts do not serve. Its two model files go
 * out unpacked instead, each as a JSON data file; src/lib/poseBundle.ts joins them in the browser.
 */
import { copyFileSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const from = join(root, 'node_modules/@mediapipe/tasks-vision');
const to = join(root, 'public/pose');
rmSync(to, { recursive: true, force: true });
mkdirSync(to, { recursive: true });
copyFileSync(join(from, 'vision_bundle.mjs'), join(to, 'vision_bundle.mjs'));
for (const f of ['vision_wasm_internal', 'vision_wasm_module_internal', 'vision_wasm_nosimd_internal']) {
  for (const ext of ['js', 'wasm']) copyFileSync(join(from, 'wasm', `${f}.${ext}`), join(to, `${f}.${ext}`));
}
const bundle = readFileSync(join(root, 'modules/stroke-pose/model/pose_landmarker_full.task'));
for (let at = bundle.indexOf('PK\x03\x04'); at >= 0 && bundle.readUInt32LE(at) === 0x04034b50; ) {
  if (bundle.readUInt16LE(at + 8) !== 0) throw new Error('The model bundle is compressed; expected stored files.');
  const size = bundle.readUInt32LE(at + 18);
  const start = at + 30 + bundle.readUInt16LE(at + 26) + bundle.readUInt16LE(at + 28);
  const name = bundle.toString('latin1', at + 30, at + 30 + bundle.readUInt16LE(at + 26));
  const about = 'Neural network weights (TensorFlow Lite) from MediaPipe Pose Landmarker (full), by Google. Finds a body in a picture, in the browser.';
  const file = { name, about, license: 'Apache-2.0', base64: bundle.toString('base64', start, start + size) };
  writeFileSync(join(to, name.replace(/\.tflite$/, '.json')), JSON.stringify(file, null, 1));
  at = bundle.indexOf('PK', start + size);
}
writeFileSync(join(to, 'load.mjs'), "import * as vision from './vision_bundle.mjs';\nwindow.__ttVision?.(vision);\n");
console.log('public/pose is ready');
