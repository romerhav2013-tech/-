# Drill demo videos and pictures

Renders every drill's animation to a 720 x 900 MP4 (H.264, CRF 29). The whole frame is the hall: the
drill's name, its category and level sit on a dark fade at the top, and at the bottom a dot in the colour
of the player on the ball (orange for me, light grey for the partner) and what they play. The players'
names show over their heads for the first two seconds.

Each category has two camera places (`VIDEO_ANGLES` in `entry.ts`), on the side of the table where
the drill is mostly played. The first shows the drill at almost real speed; then the camera circles the
table to the second, where the strokes play in slow motion. The picture is tall, so most places look
along the table (from behind the player, or from the far end in solo serves); the side places come
close to the player for the stroke. Each place is framed so the table, both players, their steps, the
marks on the floor and the ball (up to 90 cm over the table) stay clear of the text, over the whole
video. The scene is drawn at twice the size and scaled down, so thin lines stay smooth while the camera
moves. The video fades out to the dark of the hall at the end and back in at the start, so the loop
dips to dark instead of jumping.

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
node scripts/drill-videos/render.js --check /tmp/check              # 3 small frames of every video, to check the framing
node scripts/drill-videos/render.js --posters assets/drill-thumbs  # all pictures, always all of them
node scripts/drill-videos/render.js --still assets/images/hall-hero.jpg fh_cross side 1200 800 1.3 10
node scripts/drill-videos/make-maps.mjs                            # the require maps in src/content
```

`tt.js` is a build product: do not commit it. Delete a drill's MP4 to render it again; pictures are
always rendered together, since each one depends on the ones before it.
