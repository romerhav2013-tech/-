/**
 * Finding the player's body in a clip, on the device itself. Nothing is sent anywhere.
 *
 * This file is what platforms without the pose model get (iOS for now). Android uses
 * pose.android.ts with the module in modules/stroke-pose, the web uses pose.web.ts.
 */
import type { PoseFrame } from '@/domain/stroke/analyze';
import { PoseFailed, type Still } from './poseTypes';

export { PoseFailed, type Still };
export const poseAvailable: boolean = false;

/** The body in every picture of the clip, about 15 a second. `onProgress` gets 0 to 1. */
export async function trackPose(_uri: string, _onProgress: (part: number) => void): Promise<PoseFrame[]> {
  throw new PoseFailed('unsupported');
}

/** Pictures from exact moments of the clip. */
export async function poseStills(_uri: string, _times: number[]): Promise<Still[]> {
  return [];
}

export function cancelPose(): void {}
