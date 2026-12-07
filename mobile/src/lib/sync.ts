import { useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import type { Session } from '@/domain/types';
import { useApp } from '@/providers/AppState';
import { useAuth } from '@/providers/Auth';
import { useSubscription } from '@/providers/Subscription';
import { supabase } from './supabase';
import { currentStreak } from '@/domain/gamification';
import { rescheduleAll } from './notifications';

/**
 * Background cloud sync + reminder re-planning. Mounted once in the root layout.
 *
 * Sync runs for premium users and athletes linked to a coach (the database enforces the
 * same rule with can_sync()). Local data always wins for sessions created on this
 * device; sessions from other devices are merged in by id.
 */
function toRow(s: Session, userId: string) {
  return {
    id: s.id,
    user_id: userId,
    started_at: s.startedAt,
    duration_sec: s.durationSec,
    plan_id: s.planId,
    plan_name: s.planName,
    source: s.source,
    program_id: s.programId ?? null,
    week: s.week ?? null,
    day: s.day ?? null,
    feeling: s.feeling,
    notes: s.notes ?? null,
    results: s.results,
  };
}

function fromRow(r: Record<string, any>): Session {
  return {
    id: r.id,
    startedAt: r.started_at,
    durationSec: r.duration_sec,
    planId: r.plan_id,
    planName: r.plan_name,
    source: r.source,
    programId: r.program_id ?? undefined,
    week: r.week ?? undefined,
    day: r.day ?? undefined,
    feeling: r.feeling ?? 0,
    notes: r.notes ?? undefined,
    results: r.results ?? [],
    synced: true,
  };
}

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

  async function sync() {
    if (!canSync || running.current || !supabase || !user) return;
    running.current = true;
    try {
      const pending = data.sessions.filter((s) => !s.synced);
      if (pending.length) {
        const { error } = await supabase.from('sessions').upsert(pending.map((s) => toRow(s, user.id)));
        if (!error) markSynced(pending.map((s) => s.id));
      }
      const pulledAt = new Date().toISOString();
      let q = supabase.from('sessions').select('*').eq('user_id', user.id).order('started_at');
      if (data.lastPullAt) q = q.gte('created_at', data.lastPullAt);
      const { data: rows } = await q;
      if (rows) mergeRemoteSessions(rows.map(fromRow), pulledAt);
    } finally {
      running.current = false;
    }
  }

  // After every change to sessions and when returning to the app.
  useEffect(() => {
    if (ready) sync();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, canSync, data.sessions.length]);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active') sync();
    });
    return () => sub.remove();
  });

  // Re-plan reminders whenever training data or reminder settings change.
  useEffect(() => {
    if (!ready || !settings.onboarded) return;
    rescheduleAll(data.sessions, settings.reminders, currentStreak(data.sessions, new Date()));
  }, [ready, settings.onboarded, data.sessions, settings.reminders, settings.locale]);
}
