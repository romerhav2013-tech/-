import type { MatchAction, MatchConfig } from '@/domain/match';
import { KEYS, loadJSON, saveJSON } from './storage';

/** A match as it is kept on this device: who played, what happened, and when. */
export interface SavedMatch {
  id: string;
  config: MatchConfig;
  actions: MatchAction[];
  startedAt: string;
  endedAt: string | null;
}

/** How many finished matches the setup screen keeps. */
const KEEP = 20;

/** The match being played, so it survives the app being closed between points. */
export async function loadLiveMatch(): Promise<SavedMatch | null> {
  return loadJSON<SavedMatch>(KEYS.matchLive);
}

export async function saveLiveMatch(m: SavedMatch | null) {
  await saveJSON(KEYS.matchLive, m).catch(() => {});
}

export async function loadMatches(): Promise<SavedMatch[]> {
  return (await loadJSON<SavedMatch[]>(KEYS.matches)) ?? [];
}

/** Add or replace a finished match (newest first). */
export async function keepMatch(m: SavedMatch) {
  const all = (await loadMatches()).filter((x) => x.id !== m.id);
  await saveJSON(KEYS.matches, [m, ...all].slice(0, KEEP)).catch(() => {});
}

/** Forget a match (a finish that was taken back with undo). */
export async function forgetMatch(id: string) {
  const all = await loadMatches();
  await saveJSON(KEYS.matches, all.filter((x) => x.id !== id)).catch(() => {});
}
