# Drill demo videos and pictures

Renders every drill's animation to a 720 x 900 MP4 in the app's "clean cards" style: a white header
with our mark and the drill's name, the dark hall with the blue table, then a white caption band with a
dot in the colour of the player on the ball (orange for me, grey for the partner) and the hit count in
blue. One rally from the side, then one from above, slowed at each hit.

The same scene gives each drill's picture (`assets/drill-thumbs`, 640 x 400, the moment the player
meets the ball, from the side and close to the player) and the welcome picture.
Needs Playwright with Chromium, ffmpeg and esbuild (`npm i -g esbuild` or `npx esbuild`).

```
cd mobile
npx esbuild scripts/drill-videos/entry.ts --bundle --format=iife --alias:@=./src --outfile=scripts/drill-videos/tt.js
node scripts/drill-videos/render.js assets/drill-videos            # all videos; existing files are kept
node scripts/drill-videos/render.js assets/drill-videos fh_cross   # one drill
node scripts/drill-videos/render.js --posters assets/drill-thumbs  # all pictures; existing files are kept
node scripts/drill-videos/render.js --still assets/images/hall-hero.jpg fh_cross side 1200 800 1.3 10
node scripts/drill-videos/make-maps.mjs                            # the require maps in src/content
```

`tt.js` is a build product: do not commit it. Delete a drill's MP4 or JPG to render it again.
