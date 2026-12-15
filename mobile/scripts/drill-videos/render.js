const { chromium } = require('playwright');
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');
const OUT = process.argv[2]; const only = process.argv[3] ? process.argv[3].split(',') : null;
const RB = path.join(__dirname, '../../node_modules/@expo-google-fonts/rubik/700Bold/Rubik_700Bold.ttf');
const RM = path.join(__dirname, '../../node_modules/@expo-google-fonts/rubik/500Medium/Rubik_500Medium.ttf');
const W = 720, HEAD = 120, TOP = 800, SIDE = 500, H = HEAD + TOP + SIDE;
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch();
  const p = await b.newPage();
  const b64 = (f) => fs.readFileSync(f).toString('base64');
  await p.setContent(`<html><head><style>
    @font-face{font-family:RB;src:url(data:font/ttf;base64,${b64(RB)})}
    @font-face{font-family:RM;src:url(data:font/ttf;base64,${b64(RM)})}
    body{margin:0;background:#111829}</style></head><body>
    <canvas id=o width=${W} height=${H}></canvas><canvas id=a width=${W} height=${TOP}></canvas><canvas id=s width=${W} height=${SIDE}></canvas>
    <div style="font-family:RB">א</div><div style="font-family:RM">א</div></body></html>`);
  await p.addScriptTag({ path: path.join(__dirname, 'tt.js') });
  await p.evaluate(() => document.fonts.ready);
  const list = (await p.evaluate(() => TT.list())).filter((d) => !only || only.includes(d.id));
  for (const d of list) {
    const file = path.join(OUT, d.id + '.mp4');
    if (fs.existsSync(file)) continue;
    const times = await p.evaluate((id) => TT.times(id, 2), d.id);
    const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', '30', '-c:v', 'mjpeg', '-i', '-',
      '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '30', '-preset', 'slow', '-tune', 'animation', '-movflags', '+faststart', file + '.tmp.mp4']);
    let err = ''; ff.stderr.on('data', (x) => (err += x));
    const done = new Promise((r) => ff.on('close', r));
    for (let i = 0; i < times.length; i += 30) {
      const batch = await p.evaluate(({ id, ts, name, W, HEAD, TOP, SIDE }) => {
        const o = document.getElementById('o'), a = document.getElementById('a'), s = document.getElementById('s');
        const ctx = o.getContext('2d');
        return ts.map((t) => {
          const slow = TT.render(a, id, 'top', t, 2);
          TT.render(s, id, 'side', t, 2);
          ctx.fillStyle = '#111829'; ctx.fillRect(0, 0, W, HEAD);
          ctx.direction = 'rtl'; ctx.textAlign = 'right'; ctx.fillStyle = '#F4F6FB';
          let fs = 40; ctx.font = `${fs}px RB`;
          while (ctx.measureText(name).width > W - 60 && fs > 24) { fs -= 2; ctx.font = `${fs}px RB`; }
          ctx.fillText(name, W - 30, 62);
          ctx.font = '22px RM'; ctx.fillStyle = '#A3ADC4'; ctx.fillText('TT Coach · הדגמה', W - 30, 100);
          ctx.drawImage(a, 0, HEAD); ctx.drawImage(s, 0, HEAD + TOP);
          ctx.fillStyle = '#2A3552'; ctx.fillRect(0, HEAD + TOP - 2, W, 4);
          const tag = (txt, y) => { ctx.font = '22px RM'; const w = ctx.measureText(txt).width + 24; ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(W - 16 - w, y, w, 36); ctx.fillStyle = '#FFFFFF'; ctx.textAlign = 'right'; ctx.fillText(txt, W - 28, y + 26); };
          tag('מבט מלמעלה', HEAD + 14); tag('מבט מהצד', HEAD + TOP + 14);
          if (slow) { ctx.font = '24px RB'; const txt = 'הילוך איטי בפגיעה'; const w = ctx.measureText(txt).width + 32; ctx.fillStyle = '#E5383B'; ctx.fillRect(16, HEAD + 14, w, 40); ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.fillText(txt, 16 + w / 2, HEAD + 43); }
          return o.toDataURL('image/jpeg', 0.92).split(',')[1];
        });
      }, { id: d.id, ts: times.slice(i, i + 30), name: d.he, W, HEAD, TOP, SIDE });
      for (const j of batch) { if (!ff.stdin.write(Buffer.from(j, 'base64'))) await new Promise((r) => ff.stdin.once('drain', r)); }
    }
    ff.stdin.end(); const code = await done;
    if (code !== 0) { console.log('FAIL', d.id, err); continue; }
    fs.renameSync(file + '.tmp.mp4', file);
    console.log(d.id, times.length, (fs.statSync(file).size / 1024).toFixed(0) + 'KB');
  }
  await b.close();
})();
