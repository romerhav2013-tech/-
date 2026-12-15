// Renders each drill's demo to an MP4 (720 x 900). Usage: see README.md.
// node scripts/drill-videos/render.js <outDir> [id,id,...]
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

const OUT = process.argv[2];
const only = process.argv[3] ? process.argv[3].split(',') : null;
const FONTS = path.join(__dirname, '../../node_modules/@expo-google-fonts');
const RB = path.join(FONTS, 'rubik/700Bold/Rubik_700Bold.ttf');
const RM = path.join(FONTS, 'rubik/500Medium/Rubik_500Medium.ttf');
const BC = path.join(FONTS, 'barlow-condensed/700Bold/BarlowCondensed_700Bold.ttf');
const W = 720, H = 900;

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch();
  const p = await b.newPage();
  p.on('pageerror', (e) => console.log('PAGEERROR', e.message));
  const b64 = (f) => fs.readFileSync(f).toString('base64');
  await p.setContent(`<html><head><style>
    @font-face{font-family:RB;src:url(data:font/ttf;base64,${b64(RB)})}
    @font-face{font-family:RM;src:url(data:font/ttf;base64,${b64(RM)})}
    @font-face{font-family:BC;src:url(data:font/ttf;base64,${b64(BC)})}
    body{margin:0}</style></head><body>
    <canvas id=o width=${W} height=${H}></canvas>
    <div style="font-family:RB">א</div><div style="font-family:RM">א</div><div style="font-family:BC">0</div></body></html>`);
  await p.addScriptTag({ path: path.join(__dirname, 'tt.js') });
  await p.evaluate(() => document.fonts.ready);
  const list = (await p.evaluate(() => TT.list())).filter((d) => !only || only.includes(d.id));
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
