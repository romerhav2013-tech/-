// Rendered demo videos shipped with the app (assets/drill-videos, made by scripts/drill-videos).
// The premium map is required only in demo and friends builds: the env checks are inlined at
// build time, so store builds never bundle premium videos.
import { FREE_DRILL_VIDEOS } from './drillVideos.free';

const PREMIUM: Record<string, number> =
  process.env.EXPO_PUBLIC_DEMO === '1' || process.env.EXPO_PUBLIC_FRIENDS === '1'
    ? // eslint-disable-next-line @typescript-eslint/no-require-imports
      (require('./drillVideos.premium') as { PREMIUM_DRILL_VIDEOS: Record<string, number> }).PREMIUM_DRILL_VIDEOS
    : {};

export function drillVideoFor(id: string): number | null {
  return FREE_DRILL_VIDEOS[id] ?? PREMIUM[id] ?? null;
}
