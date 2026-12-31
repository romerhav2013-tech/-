import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { bundleModels, fromBase64, type ModelFile } from '../poseBundle';

const original = readFileSync(join(__dirname, '../../../modules/stroke-pose/model/pose_landmarker_full.task'));

/** The files inside a stored bundle, read from its local headers. */
function filesOf(b: Buffer): ModelFile[] {
  const files: ModelFile[] = [];
  for (let at = b.indexOf('PK\x03\x04'); at >= 0 && b.readUInt32LE(at) === 0x04034b50; ) {
    const size = b.readUInt32LE(at + 18);
    const nameEnd = at + 30 + b.readUInt16LE(at + 26);
    files.push({ name: b.toString('latin1', at + 30, nameEnd), data: b.subarray(nameEnd, nameEnd + size) });
    at = b.indexOf('PK', nameEnd + size);
  }
  return files;
}

test('the bundle built in the browser is the original model file, byte for byte', () => {
  const files = filesOf(original);
  expect(files.map((f) => f.name)).toEqual(['pose_detector.tflite', 'pose_landmarks_detector.tflite']);
  expect(Buffer.compare(Buffer.from(bundleModels(files)), original)).toBe(0);
});

test('base64 text turns back into the same bytes', () => {
  const bytes = Buffer.from([0, 1, 127, 128, 254, 255, 10]);
  expect(Buffer.from(fromBase64(bytes.toString('base64')))).toEqual(bytes);
});
