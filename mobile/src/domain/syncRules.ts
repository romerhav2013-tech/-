import type { Session } from './types';

/**
 * The rules of cloud sync, kept free of React and the network so they can be tested.
 *
 * - Uploads: a session stays "pending" until the exact version that was sent is confirmed.
 *   An edit made while the upload was in flight (rating, notes) is a new object, so it stays
 *   pending and goes in the next round.
 * - Downloads: the cursor is the server's updated_at of the newest row seen (not the phone's
 *   clock), read from a little before it; merging the same row twice changes nothing.
 */

/** Rows are fetched from a little before the cursor; merging is idempotent. */
export const CURSOR_MARGIN_MS = 60_000;

export function pullFrom(cursor: string | null): string | null {
  if (!cursor) return null;
  const t = Date.parse(cursor);
  return Number.isFinite(t) ? new Date(t - CURSOR_MARGIN_MS).toISOString() : null;
}

/** The newest server time among the rows, or the old cursor when there are none. */
export function nextCursor(rows: { updated_at?: string | null }[], cursor: string | null): string | null {
  let best = cursor && Number.isFinite(Date.parse(cursor)) ? cursor : null;
  for (const r of rows) {
    const t = r.updated_at ? Date.parse(r.updated_at) : NaN;
    if (Number.isFinite(t) && (!best || t > Date.parse(best))) best = r.updated_at!;
  }
  return best;
}

/** Changes whenever a session waiting for upload is added or edited. */
export function pendingSignature(sessions: Session[]): string {
  return sessions
    .filter((s) => !s.synced)
    .map((s) => `${s.id}|${s.feeling}|${JSON.stringify(s.notes ?? null)}`)
    .join('§');
}

/** Mark the uploaded sessions synced; any that changed since (a new object) stay pending. */
export function markSyncedIn(sessions: Session[], uploaded: Session[]): Session[] {
  const sent = new Set(uploaded);
  return sessions.map((x) => (sent.has(x) ? { ...x, synced: true } : x));
}

/**
 * Add sessions from other devices. A session this device already has takes the remote
 * rating and notes (edited elsewhere), unless it has an unsent edit of its own.
 */
export function mergeRemoteIn(sessions: Session[], remote: Session[]): Session[] {
  const byId = new Map(sessions.map((x) => [x.id, x]));
  for (const r of remote) {
    const local = byId.get(r.id);
    if (!local) byId.set(r.id, { ...r, synced: true });
    else if (local.synced) byId.set(r.id, { ...local, feeling: r.feeling, notes: r.notes, synced: true });
  }
  return [...byId.values()].sort((a, b) => Date.parse(a.startedAt) - Date.parse(b.startedAt));
}
