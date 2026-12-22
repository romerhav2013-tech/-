// Renders each drill's demo to an MP4 (720 x 900), or its still picture to a JPG. See README.md.
//   node scripts/drill-videos/render.js <outDir> [id,id,...]               videos
//   node scripts/drill-videos/render.js --posters <outDir>                 drill pictures (640 x 400), all of them
//   node scripts/drill-videos/render.js --still <file.jpg> <id> <view> <w> <h> [zoom] [lift]
//   node scripts/drill-videos/render.js --check <outDir> [id,id,...]       3 small frames of each video (first place, glide, second place)
/* global TT, Buffer, __dirname */
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

const args = process.argv.slice(2);
const mode = args[0] === '--posters' ? 'posters' : args[0] === '--still' ? 'still' : args[0] === '--check' ? 'check' : 'video';
if (mode !== 'video') args.shift();
const FONTS = path.join(__dirname, '../../node_modules/@expo-google-fonts/assistant');
const face = (name, file) => `@font-face{font-family:${name};src:url(data:font/ttf;base64,${fs.readFileSync(path.join(FONTS, file)).toString('base64')})}`;
const W = 720, H = 900;
const POSTER = { w: 640, h: 400, q: 0.8 };
// Video quality (x264 CRF): lower is sharper and larger.
const CRF = process.env.CRF || '29';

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

  if (mode === 'check') {
    for (const d of list) {
      const n = await p.evaluate((id) => TT.videoPlan(id), d.id);
      const shots = await p.evaluate(({ id, n }) => {
        const o = document.getElementById('o');
        const c = document.createElement('canvas'); c.width = 240; c.height = 300;
        const x = c.getContext('2d');
        return [Math.round(n * 0.2), Math.round(n * 0.42), Math.round(n * 0.8)].map((k) => {
          TT.videoFrame(o, id, k);
          x.drawImage(o, 0, 0, 240, 300);
          return c.toDataURL('image/jpeg', 0.85).split(',')[1];
        });
      }, { id: d.id, n });
      shots.forEach((j, k) => fs.writeFileSync(path.join(OUT, `${d.id}-${k}.jpg`), Buffer.from(j, 'base64')));
    }
    console.log('checked', list.length);
    await b.close();
    return;
  }

  if (mode === 'posters') {
    // Drills of a category stand together in the library, so their pictures take turns between
    // the category's shots (TT.candidates, best first): the least used shot comes first, the
    // category's own wide shot counts half, and the shot of the drill just before is not used
    // again. A picture must also be far enough from every picture so far: its fingerprint is the
    // picture at 40 x 25, far enough = a mean difference of MIN_DIFF. Other moments of the drill
    // (just after the hit, the partner's hit) are tried only when no shot at the hit is.
    const MIN_DIFF = 2.5;
    const kept = [], used = {}, last = {};
    const diff = (a, b) => { let s = 0, n = 0; for (let i = 0; i < a.length; i += 4) { s += Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]); n += 3; } return s / n; };
    for (const d of list) {
      const file = path.join(OUT, d.id + '.jpg');
      const tries = (await p.evaluate((id) => TT.candidates(id), d.id)).map(([shot, zoom, moment], i) => {
        const key = `${shot}${zoom !== 1 ? '-close' : ''}${moment !== 'hit' ? '-' + moment : ''}`;
        const ckey = `${d.cat}:${key}`;
        const own = i === 0 ? 2 : 1;
        return { shot, zoom, moment, key, ckey, rank: [moment === 'hit' ? 0 : 1, ckey === last[d.cat] ? 1 : 0, (used[ckey] ?? 0) / own, i] };
      });
      tries.sort((a, b) => { for (let k = 0; k < 4; k++) if (a.rank[k] !== b.rank[k]) return a.rank[k] - b.rank[k]; return 0; });
      let best = null;
      for (const c of tries) {
        const r = await p.evaluate(({ id, c, P }) => {
          const cv = document.createElement('canvas'); cv.width = P.w; cv.height = P.h;
          TT.card(cv, id, c.shot, c.zoom, c.moment);
          const s = document.createElement('canvas'); s.width = 40; s.height = 25;
          const x = s.getContext('2d'); x.drawImage(cv, 0, 0, 40, 25);
          return { jpg: cv.toDataURL('image/jpeg', P.q).split(',')[1], fp: Array.from(x.getImageData(0, 0, 40, 25).data) };
        }, { id: d.id, c, P: POSTER });
        r.away = kept.length ? Math.min(...kept.map((k) => diff(k, r.fp))) : Infinity;
        r.c = c;
        if (!best || r.away > best.away) best = r;
        if (r.away >= MIN_DIFF) { best = r; break; }
      }
      kept.push(best.fp);
      used[best.c.ckey] = (used[best.c.ckey] ?? 0) + 1;
      last[d.cat] = best.c.ckey;
      fs.writeFileSync(file, Buffer.from(best.jpg, 'base64'));
      console.log(d.id, best.c.key, best.away === Infinity ? '' : best.away.toFixed(1), (fs.statSync(file).size / 1024).toFixed(0) + 'KB');
    }
    await b.close();
    return;
  }

  for (const d of list) {
    const file = path.join(OUT, d.id + '.mp4');
    if (fs.existsSync(file)) continue;
    const n = await p.evaluate((id) => TT.videoPlan(id), d.id);
    const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', '30', '-c:v', 'mjpeg', '-i', '-',
      '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', CRF, '-preset', 'slow', '-tune', 'animation', '-g', '60', '-movflags', '+faststart', file + '.tmp.mp4']);
    let err = '';
    ff.stderr.on('data', (x) => (err += x));
    const done = new Promise((r) => ff.on('close', r));
    for (let i = 0; i < n; i += 24) {
      const out = await p.evaluate(({ id, i0, i1 }) => {
        const o = document.getElementById('o');
        const r = [];
        for (let k = i0; k < i1; k++) {
          TT.videoFrame(o, id, k);
          r.push(o.toDataURL('image/jpeg', 0.93).split(',')[1]);
        }
        return r;
      }, { id: d.id, i0: i, i1: Math.min(n, i + 24) });
      for (const j of out) {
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
    console.log(d.id, n, (n / 30).toFixed(1) + 's', (fs.statSync(file).size / 1024).toFixed(0) + 'KB');
  }
  await b.close();
})();
