/** Shared by the pose tracking of every platform (pose.ts, pose.android.ts, pose.web.ts). */
export type PoseError = 'unsupported' | 'video' | 'model' | 'cancelled';
export class PoseFailed extends Error {
  constructor(readonly code: PoseError) {
    super(code);
  }
}

export interface Still {
  /** Seconds from the start of the clip. */
  t: number;
  uri: string;
  width: number;
  height: number;
}
