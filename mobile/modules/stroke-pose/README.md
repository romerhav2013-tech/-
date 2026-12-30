# stroke-pose

Finds the player's body in a clip, on the phone, for the AI coach (`src/lib/pose.android.ts`).

- `track(uri)`: 33 body points for 12 to 15 pictures a second, with `onProgress` events.
- `stills(uri, times)`: pictures from exact moments, saved in the app's cache.
- `cancel()`: stops a running `track`.

`model/pose_landmarker_full.task` is Google's MediaPipe Pose Landmarker (full, float16), Apache
License 2.0, from
`https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_full/float16/latest/`.
The web build uses the same file (`scripts/web-pose.mjs`).

`src/main/AndroidManifest.xml` takes out MediaPipe's usage reporting to Google. Check it again
when the library version changes.
