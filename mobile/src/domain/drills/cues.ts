/**
 * Footwork drills whose beep also says where to go. The workout screen shows the direction
 * as an arrow, so the player reacts to it instead of choosing a side alone.
 */
export interface Cue {
  /** -1 = left, 1 = right, 0 = back to the centre. */
  dir: -1 | 0 | 1;
  /** A longer step (shown as a double arrow). */
  far: boolean;
}

const near: Cue[] = [{ dir: -1, far: false }, { dir: 1, far: false }];
const far: Cue[] = [{ dir: -1, far: true }, { dir: 1, far: true }];

const CUES: Record<string, Cue[]> = {
  fw_shadow: near,
  fw_react: [...near, ...far],
  fw_shadow_random_long: [...near, ...far, { dir: 0, far: false }],
};

/** The next direction for a drill, or null when its beep carries no direction. */
export function nextCue(drillId: string, random: () => number = Math.random): Cue | null {
  const list = CUES[drillId];
  return list ? list[Math.min(list.length - 1, Math.floor(random() * list.length))] : null;
}
