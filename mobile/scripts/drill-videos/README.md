# Drill demo videos and pictures

Renders every drill's animation to a 720 x 900 MP4 in the app's "clean cards" style: a white header
with our mark and the drill's name, the dark hall with the blue table, then a white caption band with a
dot in the colour of the player on the ball (orange for me, grey for the partner) and the hit count in
blue. One rally from the side, then one from above, slowed at each hit.

The same scene gives each drill's picture (`assets/drill-thumbs`, 640 x 400) and the welcome picture.
A picture shows the moment the player meets the ball, with every shot of one round of the drill drawn
over the table (orange for the player, grey-blue for the partner) and, for drills that move, the
player's steps on the floor. Each category has its own place in the hall (`SHOTS` in `entry.ts`), and
the drills of a category take turns between the shots that suit it, wide and closer, so pictures next
to each other in the library never look the same. A picture also has to differ from every picture made
before it (a check at 40 x 25 pixels in `render.js`); only when no shot passes does it try the moment
just after the hit, then the partner's hit. The result does not change between runs.
Needs Playwright with Chromium, ffmpeg and esbuild (`npm i -g esbuild` or `npx esbuild`).

```
cd mobile
npx esbuild scripts/drill-videos/entry.ts --bundle --format=iife --alias:@=./src --outfile=scripts/drill-videos/tt.js
node scripts/drill-videos/render.js assets/drill-videos            # all videos; existing files are kept
node scripts/drill-videos/render.js assets/drill-videos fh_cross   # one drill
node scripts/drill-videos/render.js --posters assets/drill-thumbs  # all pictures, always all of them
node scripts/drill-videos/render.js --still assets/images/hall-hero.jpg fh_cross side 1200 800 1.3 10
node scripts/drill-videos/make-maps.mjs                            # the require maps in src/content
```

`tt.js` is a build product: do not commit it. Delete a drill's MP4 to render it again; pictures are
always rendered together, since each one depends on the ones before it.
