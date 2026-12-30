import type { Analysis } from '@/domain/stroke/analyze';
import { KEYS, loadJSON, saveJSON } from './storage';

/** Earlier stroke checks: the measurements only, kept on the phone. The clips are not saved. */
export interface SavedCheck {
  /** One per clip: checking the same clip as another stroke replaces it. */
  id: string;
  date: string;
  analysis: Analysis;
}
const KEEP = 20;

export async function loadChecks(): Promise<SavedCheck[]> {
  return (await loadJSON<SavedCheck[]>(KEYS.strokeChecks)) ?? [];
}

export async function saveCheck(item: SavedCheck): Promise<SavedCheck[]> {
  const all = [item, ...(await loadChecks()).filter((x) => x.id !== item.id)].slice(0, KEEP);
  await saveJSON(KEYS.strokeChecks, all).catch(() => {});
  return all;
}
