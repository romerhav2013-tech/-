import { useCallback, useState } from 'react';
import { router, useFocusEffect } from 'expo-router';
import type { Plan, Program } from '@/domain/types';
import { adaptPlan, type Adjustment } from '@/domain/adaptive';
import { parseAssignedPlan } from '@/domain/assigned';
import { expandSession, getProgram, nextSession } from '@/domain/programs';
import { useApp } from '@/providers/AppState';
import { useAuth } from '@/providers/Auth';
import { useSubscription } from '@/providers/Subscription';
import { supabase } from './supabase';

/** Hand a plan to the workout screen and open it. */
export function useStartWorkout() {
  const { setPendingPlan } = useApp();
  return useCallback(
    (plan: Plan) => {
      setPendingPlan(plan);
      router.push('/workout');
    },
    [setPendingPlan],
  );
}

/** Open a drill's page; a locked drill opens the paywall instead. */
export function useOpenDrill() {
  const { getDrill, requireFeature } = useSubscription();
  return useCallback(
    (id: string) => {
      if (getDrill(id)) router.push({ pathname: '/drill/[id]', params: { id } });
      else requireFeature('fullLibrary');
    },
    [getDrill, requireFeature],
  );
}

/** Apply the adaptive engine when the user has it; otherwise return the plan unchanged. */
export function useAdaptive() {
  const { data } = useApp();
  const { has, catalog } = useSubscription();
  return useCallback(
    (plan: Plan): { plan: Plan; adjustments: Adjustment[] } =>
      has('adaptive') ? adaptPlan(plan, data.sessions, catalog) : { plan, adjustments: [] },
    [has, data.sessions, catalog],
  );
}

/** The next session of the active program (null when none or finished). */
export function useNextProgramPlan(): Plan | null {
  const { data } = useApp();
  const id = data.activeProgramId;
  if (!id) return null;
  const program = getProgram(id);
  const progress = data.programs[id];
  if (!program || !progress) return null;
  const next = nextSession(program, progress);
  return next ? expandSession(program, next.week, next.day) : null;
}

/**
 * Start (or continue) a program at its next session: Premium check first, then the program
 * becomes the active one and its next session opens in the workout screen.
 */
export function useContinueProgram() {
  const { data, startProgram } = useApp();
  const { requireFeature } = useSubscription();
  const start = useStartWorkout();
  const adapt = useAdaptive();
  return useCallback(
    (program: Program) => {
      if (!requireFeature('programs')) return;
      const next = nextSession(program, data.programs[program.id] ?? { programId: program.id, startedAt: '', completed: [] });
      if (!next) return;
      startProgram(program.id);
      start(adapt(expandSession(program, next.week, next.day)).plan);
    },
    [requireFeature, data.programs, startProgram, start, adapt],
  );
}

export interface AssignedPlan {
  id: string;
  plan: Plan;
  note: string | null;
  created_at: string;
  completed_at: string | null;
}

/** Plans the athlete's coach sent them. Reloaded every time the screen comes into view. */
export function useAssignedPlans() {
  const { user } = useAuth();
  const [plans, setPlans] = useState<AssignedPlan[]>([]);
  const load = useCallback(async () => {
    if (!supabase || !user) return setPlans([]);
    const { data, error } = await supabase
      .from('assigned_plans')
      .select('id, plan, note, created_at, completed_at')
      .eq('athlete_id', user.id)
      .is('completed_at', null)
      .order('created_at', { ascending: false })
      .limit(5);
    if (error) return; // offline: keep what is on screen
    const list: AssignedPlan[] = [];
    for (const row of (data ?? []) as { id: string; plan: unknown; note: string | null; created_at: string; completed_at: string | null }[]) {
      const clean = parseAssignedPlan(row.plan);
      if (!clean) continue; // a broken row must not break Home
      list.push({ ...row, plan: { ...clean, id: `coach:${row.id}`, source: 'coach', note: row.note ?? undefined } });
    }
    setPlans(list);
  }, [user]);
  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );
  return { plans, reload: load };
}

const timeout = (ms: number) => new Promise<never>((_, reject) => setTimeout(() => reject(new Error('timeout')), ms));

/** Mark a coach plan done. Tries twice, a few seconds each, so a weak signal does not hold the screen. */
export async function markAssignedDone(planId: string) {
  if (!supabase || !planId.startsWith('coach:')) return;
  const id = planId.slice(6);
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const { error } = await Promise.race([
        supabase.from('assigned_plans').update({ completed_at: new Date().toISOString() }).eq('id', id),
        timeout(4000),
      ]);
      if (!error) return;
    } catch {
      /* try once more */
    }
  }
}
