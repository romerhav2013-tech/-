/**
 * Copies what the web build needs to track a body into public/pose: MediaPipe's browser files
 * from node_modules and the model that the Android module already holds. Run before `expo
 * export -p web` (npm run build:web does both). The folder is generated, so git ignores it.
 */
import { copyFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const from = join(root, 'node_modules/@mediapipe/tasks-vision');
const to = join(root, 'public/pose');
mkdirSync(to, { recursive: true });
copyFileSync(join(from, 'vision_bundle.mjs'), join(to, 'vision_bundle.mjs'));
for (const f of ['vision_wasm_internal', 'vision_wasm_module_internal', 'vision_wasm_nosimd_internal']) {
  for (const ext of ['js', 'wasm']) copyFileSync(join(from, 'wasm', `${f}.${ext}`), join(to, `${f}.${ext}`));
}
copyFileSync(join(root, 'modules/stroke-pose/model/pose_landmarker_full.task'), join(to, 'pose_landmarker_full.task'));
writeFileSync(join(to, 'load.mjs'), "import * as vision from './vision_bundle.mjs';\nwindow.__ttVision?.(vision);\n");
console.log('public/pose is ready');
