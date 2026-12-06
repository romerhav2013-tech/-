import { File } from 'expo-file-system';
import * as VideoThumbnails from 'expo-video-thumbnails';

/**
 * Extract evenly spaced still frames from a local video for the AI coach.
 * Only these JPEG frames are uploaded; the video itself stays on the device.
 */
export const FRAME_COUNT = 6;

export async function extractFrames(uri: string, durationMs: number | null | undefined, count = FRAME_COUNT) {
  const dur = durationMs && durationMs > 0 ? durationMs : 3000;
  // Skip the very start and end, where clips usually show setup / stopping the recording.
  const start = dur * 0.1;
  const span = dur * 0.8;
  const frames: string[] = [];
  const previews: string[] = [];
  for (let i = 0; i < count; i++) {
    const time = Math.round(start + (span * i) / Math.max(1, count - 1));
    const thumb = await VideoThumbnails.getThumbnailAsync(uri, { time, quality: 0.5 });
    previews.push(thumb.uri);
    frames.push(await new File(thumb.uri).base64());
  }
  return { frames, previews };
}
