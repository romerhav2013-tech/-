import { CURSOR_MARGIN_MS, markSyncedIn, mergeRemoteIn, nextCursor, pendingSignature, pullFrom } from '../syncRules';
import { result, session } from './helpers';

describe('sync rules', () => {
  it('an edit made during an upload stays pending (no lost notes)', () => {
    const a = session('2026-12-01T10:00:00Z', [result('fh_cross', 5, 1)]);
    const b = { ...session('2026-12-02T10:00:00Z', [result('bh_cross', 5, 1)]), synced: true };
    const sent = [a];
    // While the upload runs, the summary screen saves a rating and notes: a new object.
    const edited = { ...a, feeling: 4, notes: { good: 'g', improve: 'i' } };
    const after = markSyncedIn([edited, b], sent);
    expect(after[0].synced).toBeFalsy();
    expect(after[0].notes).toEqual({ good: 'g', improve: 'i' });
    // Unchanged sessions that were sent are marked.
    expect(markSyncedIn([a, b], sent)[0].synced).toBe(true);
  });

  it('the pending signature changes when a pending session is edited, not otherwise', () => {
    const a = session('2026-12-01T10:00:00Z', [result('fh_cross', 5, 1)]);
    const synced = { ...session('2026-12-02T10:00:00Z', []), synced: true };
    const sig = pendingSignature([a, synced]);
    expect(pendingSignature([{ ...a, feeling: 3 }, synced])).not.toBe(sig);
    expect(pendingSignature([{ ...a, notes: { good: 'x', improve: '' } }, synced])).not.toBe(sig);
    expect(pendingSignature([a, { ...synced, feeling: 5 }])).toBe(sig);
    expect(pendingSignature([{ ...a, synced: true }, synced])).toBe('');
  });

  it('merging adds new sessions, takes remote edits, and keeps unsent local edits', () => {
    const mine = { ...session('2026-12-01T10:00:00Z', []), id: 'mine', synced: true, feeling: 2 };
    const pending = { ...session('2026-12-03T10:00:00Z', []), id: 'pending', feeling: 5 };
    const remote = [
      { ...mine, feeling: 4, notes: { good: 'from the tablet', improve: '' }, synced: true },
      { ...pending, feeling: 1, synced: true },
      { ...session('2026-12-02T10:00:00Z', []), id: 'other' },
    ];
    const merged = mergeRemoteIn([mine, pending], remote);
    expect(merged.map((s) => s.id)).toEqual(['mine', 'other', 'pending']); // by start time
    expect(merged[0]).toMatchObject({ feeling: 4, notes: { good: 'from the tablet' } });
    expect(merged[2]).toMatchObject({ feeling: 5 }); // local, unsent edit wins
    expect(merged[1].synced).toBe(true);
    // Merging the same rows again changes nothing.
    expect(mergeRemoteIn(merged, remote)).toEqual(merged);
  });

  it('the pull cursor is the newest server time seen, read with a margin', () => {
    expect(nextCursor([], null)).toBeNull();
    expect(nextCursor([], '2026-12-01T00:00:00.000Z')).toBe('2026-12-01T00:00:00.000Z');
    expect(nextCursor([{ updated_at: '2026-12-02T00:00:00Z' }, { updated_at: '2026-12-03T00:00:00Z' }, { updated_at: null }], '2026-12-01T00:00:00Z')).toBe(
      '2026-12-03T00:00:00Z',
    );
    // An older row never moves the cursor back.
    expect(nextCursor([{ updated_at: '2026-11-01T00:00:00Z' }], '2026-12-01T00:00:00Z')).toBe('2026-12-01T00:00:00Z');
    expect(pullFrom(null)).toBeNull();
    expect(pullFrom('garbage')).toBeNull();
    expect(Date.parse(pullFrom('2026-12-01T00:01:00Z')!)).toBe(Date.parse('2026-12-01T00:01:00Z') - CURSOR_MARGIN_MS);
  });
});
