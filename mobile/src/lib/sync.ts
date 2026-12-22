import { useEffect, useMemo, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { useApp } from '@/providers/AppState';
import { useAuth } from '@/providers/Auth';
import { useSubscription } from '@/providers/Subscription';
import { supabase } from './supabase';
import { currentStreak } from '@/domain/gamification';
import { rescheduleAll } from './notifications';
import { fromRow, toRow } from './sessionRows';
import { nextCursor, pendingSignature, pullFrom } from '@/domain/syncRules';

/**
 * Background cloud sync + reminder re-planning. Mounted once in the root layout.
 *
 * Sync runs for premium users and athletes linked to a coach (the database enforces the
 * same rule with can_sync()). Local data always wins for sessions created on this
 * device; sessions from other devices are merged in by id.
 *
 * Uploads run whenever a session is added or edited. An edit made while an upload is in
 * flight stays pending and goes in the next round. Downloads use the server's updated_at
 * as the cursor, so a wrong clock on the phone cannot skip rows, and edits made on another
 * device (rating, notes) come through too.
 */

export function useBackgroundServices() {
  const { ready, data, settings, markSynced, mergeRemoteSessions } = useApp();
  const { user, cloudOk } = useAuth();
  const { isPremium } = useSubscription();
  const running = useRef(false);
  const [linked, setLinked] = useState(false);

  // Is this athlete linked to a coach? (coached athletes sync even without premium)
  useEffect(() => {
    if (!supabase || !user) return;
    let alive = true;
    supabase
      .from('coach_links')
      .select('coach_id', { count: 'exact', head: true })
      .eq('athlete_id', user.id)
      .then(({ count }) => {
        if (alive) setLinked((count ?? 0) > 0);
      });
    return () => {
      alive = false;
    };
  }, [user]);

  const canSync = Boolean(supabase && user && cloudOk && (isPremium || linked));

  // The latest data, for rounds that start after an await. Declared before the effects that
  // call sync(), so it is up to date when they run.
  const dataRef = useRef(data);
  useEffect(() => {
    dataRef.current = data;
  }, [data]);
  const again = useRef<{ pull: boolean } | null>(null);

  async function sync(pull: boolean) {
    if (!canSync || !supabase || !user) return;
    if (running.current) {
      // Run once more when the current round ends.
      again.current = { pull: pull || Boolean(again.current?.pull) };
      return;
    }
    running.current = true;
    try {
      let round: { pull: boolean } | null = { pull };
      while (round) {
        again.current = null;
        const pending = dataRef.current.sessions.filter((s) => !s.synced);
        if (pending.length) {
          const { error } = await supabase.from('sessions').upsert(pending.map((s) => toRow(s, user.id)));
          if (!error) markSynced(pending);
        }
        if (round.pull) {
          const cursor = dataRef.current.lastPullAt;
          let q = supabase.from('sessions').select('*').eq('user_id', user.id).order('updated_at');
          const from = pullFrom(cursor);
          if (from) q = q.gte('updated_at', from);
          const { data: rows, error } = await q;
          if (!error && rows) mergeRemoteSessions(rows.map(fromRow), nextCursor(rows, cursor));
        }
        round = again.current;
      }
    } catch {
      /* offline: the next round retries */
    } finally {
      running.current = false;
    }
  }

  const pendingSig = useMemo(() => pendingSignature(data.sessions), [data.sessions]);

  // On start, when sync becomes possible, and when returning to the app: upload and download.
  useEffect(() => {
    if (ready) sync(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, canSync]);

  // After a session is added or edited (rating, notes): upload.
  useEffect(() => {
    if (ready && pendingSig) sync(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingSig]);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active') sync(true);
    });
    return () => sub.remove();
  });

  // Re-plan reminders whenever training data or reminder settings change.
  useEffect(() => {
    if (!ready || !settings.onboarded) return;
    rescheduleAll(data.sessions, settings.reminders, currentStreak(data.sessions, new Date()));
  }, [ready, settings.onboarded, data.sessions, settings.reminders, settings.locale]);
}
