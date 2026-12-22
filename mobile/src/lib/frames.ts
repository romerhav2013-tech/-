import { File } from 'expo-file-system';
import * as VideoThumbnails from 'expo-video-thumbnails';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';

/**
 * Extract evenly spaced still frames from a local video for the AI coach.
 * Only these JPEG frames are uploaded; the video itself stays on the device.
 *
 * Frames are shrunk so the long side is at most FRAME_MAX_SIDE: a 4K clip would otherwise
 * give frames over the server's size limit, and the model gains nothing above this size.
 */
export const FRAME_COUNT = 6;
export const FRAME_MAX_SIDE = 1280;
/** Must stay below MAX_FRAME_CHARS in supabase/functions/ai-coach. */
export const FRAME_MAX_CHARS = 650_000;

/** The size to shrink a frame to, or null when it is small enough already (never enlarges). */
export function fitWithin(width: number, height: number, max = FRAME_MAX_SIDE): { width: number; height: number } | null {
  if (!width || !height || Math.max(width, height) <= max) return null;
  const k = max / Math.max(width, height);
  return { width: Math.round(width * k), height: Math.round(height * k) };
}

async function toJpegBase64(uri: string, width: number, height: number): Promise<string> {
  const size = fitWithin(width, height);
  if (!size) {
    const data = await new File(uri).base64();
    if (data.length <= FRAME_MAX_CHARS) return data;
  }
  const ctx = ImageManipulator.manipulate(uri).resize({ width: size?.width ?? Math.min(width, FRAME_MAX_SIDE) });
  const img = await ctx.renderAsync();
  try {
    let out = await img.saveAsync({ compress: 0.7, format: SaveFormat.JPEG, base64: true });
    if ((out.base64?.length ?? 0) > FRAME_MAX_CHARS) out = await img.saveAsync({ compress: 0.4, format: SaveFormat.JPEG, base64: true });
    if (!out.base64) throw new Error('frame_encode_failed');
    return out.base64;
  } finally {
    img.release();
    ctx.release();
  }
}

export async function extractFrames(uri: string, durationMs: number | null | undefined, count = FRAME_COUNT) {
  const dur = durationMs && durationMs > 0 ? durationMs : 3000;
  // Skip the very start and end, where clips usually show setup / stopping the recording.
  const start = dur * 0.1;
  const span = dur * 0.8;
  const frames: string[] = [];
  const previews: string[] = [];
  for (let i = 0; i < count; i++) {
    const time = Math.round(start + (span * i) / Math.max(1, count - 1));
    const thumb = await VideoThumbnails.getThumbnailAsync(uri, { time, quality: 0.7 });
    previews.push(thumb.uri);
    frames.push(await toJpegBase64(thumb.uri, thumb.width, thumb.height));
  }
  return { frames, previews };
}
