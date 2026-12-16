// Renders each drill's demo to an MP4 (720 x 900), or its still picture to a JPG. See README.md.
//   node scripts/drill-videos/render.js <outDir> [id,id,...]               videos
//   node scripts/drill-videos/render.js --posters <outDir> [id,id,...]     drill pictures (640 x 400)
//   node scripts/drill-videos/render.js --still <file.jpg> <id> <view> <w> <h> [zoom] [lift]
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

const args = process.argv.slice(2);
const mode = args[0] === '--posters' ? 'posters' : args[0] === '--still' ? 'still' : 'video';
if (mode !== 'video') args.shift();
const FONTS = path.join(__dirname, '../../node_modules/@expo-google-fonts/assistant');
const face = (name, file) => `@font-face{font-family:${name};src:url(data:font/ttf;base64,${fs.readFileSync(path.join(FONTS, file)).toString('base64')})}`;
const W = 720, H = 900;
const POSTER = { w: 640, h: 400, q: 0.8 };

(async () => {
  const b = await chromium.launch();
  const p = await b.newPage();
  p.on('pageerror', (e) => console.log('PAGEERROR', e.message));
  await p.setContent(`<html><head><style>
    ${face('AX', '800ExtraBold/Assistant_800ExtraBold.ttf')}
    ${face('AB', '700Bold/Assistant_700Bold.ttf')}
    ${face('AS', '600SemiBold/Assistant_600SemiBold.ttf')}
    ${face('AR', '400Regular/Assistant_400Regular.ttf')}
    body{margin:0}</style></head><body>
    <canvas id=o width=${W} height=${H}></canvas>
    <div style="font-family:AX">א0</div><div style="font-family:AB">א0</div><div style="font-family:AS">א</div><div style="font-family:AR">א</div></body></html>`);
  await p.addScriptTag({ path: path.join(__dirname, 'tt.js') });
  await p.evaluate(() => document.fonts.ready);

  if (mode === 'still') {
    const [file, id, view, w, h, zoom, lift] = args;
    const jpg = await p.evaluate(({ id, view, w, h, zoom, lift }) => {
      const c = document.createElement('canvas'); c.width = w; c.height = h;
      TT.poster(c, id, view, zoom, lift);
      return c.toDataURL('image/jpeg', 0.86).split(',')[1];
    }, { id, view, w: +w, h: +h, zoom: zoom ? +zoom : 1, lift: lift ? +lift : 0 });
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, Buffer.from(jpg, 'base64'));
    console.log(file, (fs.statSync(file).size / 1024).toFixed(0) + 'KB');
    await b.close();
    return;
  }

  const OUT = args[0];
  const only = args[1] ? args[1].split(',') : null;
  fs.mkdirSync(OUT, { recursive: true });
  const list = (await p.evaluate(() => TT.list())).filter((d) => !only || only.includes(d.id));

  if (mode === 'posters') {
    for (const d of list) {
      const file = path.join(OUT, d.id + '.jpg');
      if (fs.existsSync(file)) continue;
      const jpg = await p.evaluate(({ id, P }) => {
        const c = document.createElement('canvas'); c.width = P.w; c.height = P.h;
        TT.poster(c, id, 'side', 1.55, 2, 58);
        return c.toDataURL('image/jpeg', P.q).split(',')[1];
      }, { id: d.id, P: POSTER });
      fs.writeFileSync(file, Buffer.from(jpg, 'base64'));
      console.log(d.id, (fs.statSync(file).size / 1024).toFixed(0) + 'KB');
    }
    await b.close();
    return;
  }

  for (const d of list) {
    const file = path.join(OUT, d.id + '.mp4');
    if (fs.existsSync(file)) continue;
    const times = await p.evaluate((id) => TT.times(id), d.id);
    const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', '30', '-c:v', 'mjpeg', '-i', '-',
      '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '28', '-preset', 'slow', '-tune', 'animation', '-movflags', '+faststart', file + '.tmp.mp4']);
    let err = '';
    ff.stderr.on('data', (x) => (err += x));
    const done = new Promise((r) => ff.on('close', r));
    // Frame-by-frame state that lives across batches: time since the last cut, and hits so far.
    let state = { lastView: null, cutAt: 0, hits: 0, inHit: false, n: 0 };
    for (let i = 0; i < times.length; i += 30) {
      const res = await p.evaluate(({ id, ts, state }) => {
        const o = document.getElementById('o');
        const out = [];
        for (const { t, view } of ts) {
          if (view !== state.lastView) { state.lastView = view; state.cutAt = state.n; }
          const r = TT.render(o, id, view, t, (state.n - state.cutAt) / 30, state.hits);
          // Count a hit once, when the contact peak passes.
          if (r.contact > 0.9 && !state.inHit) { state.inHit = true; state.hits++; }
          if (r.contact < 0.5) state.inHit = false;
          state.n++;
          out.push(o.toDataURL('image/jpeg', 0.92).split(',')[1]);
        }
        return { out, state };
      }, { id: d.id, ts: times.slice(i, i + 30), state });
      state = res.state;
      for (const j of res.out) {
        if (!ff.stdin.write(Buffer.from(j, 'base64'))) await new Promise((r) => ff.stdin.once('drain', r));
      }
    }
    ff.stdin.end();
    const code = await done;
    if (code !== 0) {
      console.log('FAIL', d.id, err);
      continue;
    }
    fs.renameSync(file + '.tmp.mp4', file);
    console.log(d.id, times.length, (fs.statSync(file).size / 1024).toFixed(0) + 'KB');
  }
  await b.close();
})();
