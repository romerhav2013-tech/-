/**
 * MediaPipe reads its models from one ".task" bundle: the model files stored one after the
 * other, uncompressed, with a zip index at the end. Many web hosts do not serve such a file, so
 * the web build ships each model as a plain JSON data file (scripts/web-pose.mjs) and the
 * bundle is put together here, in the browser's memory.
 */
export interface ModelFile {
  name: string;
  data: Uint8Array;
}

const DOS_TIME = 0x05a8;
const DOS_DATE = 0x569c;

let table: Uint32Array | null = null;
function crc32(data: Uint8Array): number {
  if (!table) {
    table = new Uint32Array(256);
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      table[n] = c >>> 0;
    }
  }
  let c = 0xffffffff;
  for (let i = 0; i < data.length; i++) c = table[(c ^ data[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

export function bundleModels(files: ModelFile[]): Uint8Array {
  const names = files.map((f) => Uint8Array.from(f.name, (ch) => ch.charCodeAt(0)));
  // The models are read in place, so each one starts on a multiple of four bytes.
  const starts: number[] = [];
  let at = 0;
  files.forEach((f, i) => {
    at += (4 - ((at + 30 + names[i].length) % 4)) % 4;
    starts.push(at);
    at += 30 + names[i].length + f.data.length;
  });
  const index = at;
  const out = new Uint8Array(index + names.reduce((sum, n) => sum + 46 + n.length, 0) + 22);
  const view = new DataView(out.buffer);
  const put = (pos: number, fields: [size: 2 | 4, value: number][]) => {
    for (const [size, value] of fields) {
      if (size === 2) view.setUint16(pos, value, true);
      else view.setUint32(pos, value, true);
      pos += size;
    }
  };
  at = index;
  files.forEach((f, i) => {
    const about: [2 | 4, number][] = [
      [2, 20],
      [2, 0],
      [2, 0],
      [2, DOS_TIME],
      [2, DOS_DATE],
      [4, crc32(f.data)],
      [4, f.data.length],
      [4, f.data.length],
      [2, names[i].length],
      [2, 0],
    ];
    put(starts[i], [[4, 0x04034b50], ...about]);
    out.set(names[i], starts[i] + 30);
    out.set(f.data, starts[i] + 30 + names[i].length);
    put(at, [[4, 0x02014b50], [2, 0x0314], ...about, [2, 0], [2, 0], [2, 0], [4, 0x01800000], [4, starts[i]]]);
    out.set(names[i], at + 46);
    at += 46 + names[i].length;
  });
  put(at, [[4, 0x06054b50], [2, 0], [2, 0], [2, files.length], [2, files.length], [4, at - index], [4, index], [2, 0]]);
  return out;
}

export function fromBase64(text: string): Uint8Array {
  const raw = atob(text);
  const out = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}
