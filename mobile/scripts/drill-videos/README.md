# Drill demo videos

Renders every drill's animation (top view over side view, slowed at each hit) to an MP4.
Needs Playwright with Chromium, ffmpeg and esbuild (`npm i -g esbuild` or `npx esbuild`).

```
cd mobile
npx esbuild scripts/drill-videos/entry.ts --bundle --format=iife --alias:@=./src --outfile=scripts/drill-videos/tt.js
node scripts/drill-videos/render.js assets/drill-videos        # all drills; existing files are kept
node scripts/drill-videos/render.js assets/drill-videos fh_cross   # one drill
node scripts/drill-videos/make-maps.mjs
```

`tt.js` is a build product: do not commit it. Delete a drill's MP4 to render it again.
