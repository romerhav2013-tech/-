import { requireOptionalNativeModule, type EventSubscription } from 'expo';
import type { PoseFrame } from '@/domain/stroke/analyze';
import { PoseFailed, type Still } from './poseTypes';

interface StrokePose {
  track(uri: string): Promise<PoseFrame[]>;
  stills(uri: string, times: number[]): Promise<Still[]>;
  cancel(): void;
  addListener(event: 'onProgress', fn: (e: { done: number; total: number }) => void): EventSubscription;
}
/** Missing only in a client built without the module, such as Expo Go. */
const native = requireOptionalNativeModule<StrokePose>('StrokePose');

export { PoseFailed, type Still };
export const poseAvailable = native !== null;

export async function trackPose(uri: string, onProgress: (part: number) => void): Promise<PoseFrame[]> {
  if (!native) throw new PoseFailed('unsupported');
  const sub = native.addListener('onProgress', (e) => onProgress(e.done / e.total));
  try {
    return await native.track(uri);
  } catch (e) {
    const code = (e as { code?: string }).code;
    throw new PoseFailed(code === 'ERR_VIDEO' ? 'video' : code === 'ERR_CANCELLED' ? 'cancelled' : 'model');
  } finally {
    sub.remove();
  }
}

export async function poseStills(uri: string, times: number[]): Promise<Still[]> {
  return native ? native.stills(uri, times).catch(() => []) : [];
}

export function cancelPose(): void {
  native?.cancel();
}
