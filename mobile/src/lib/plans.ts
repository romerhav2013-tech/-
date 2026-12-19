import { useCallback, useEffect, useState } from 'react';
import { router } from 'expo-router';
import type { Plan, Program } from '@/domain/types';
import { adaptPlan, type Adjustment } from '@/domain/adaptive';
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

/** Plans the athlete's coach sent them. */
export function useAssignedPlans() {
  const { user } = useAuth();
  const [plans, setPlans] = useState<AssignedPlan[]>([]);
  const load = useCallback(async () => {
    if (!supabase || !user) return setPlans([]);
    const { data } = await supabase
      .from('assigned_plans')
      .select('id, plan, note, created_at, completed_at')
      .eq('athlete_id', user.id)
      .is('completed_at', null)
      .order('created_at', { ascending: false })
      .limit(5);
    setPlans(
      ((data ?? []) as AssignedPlan[]).map((p) => ({
        ...p,
        plan: { ...p.plan, id: `coach:${p.id}`, source: 'coach', note: p.note ?? undefined },
      })),
    );
  }, [user]);
  useEffect(() => {
    load();
  }, [load]);
  return { plans, reload: load };
}

export async function markAssignedDone(planId: string) {
  if (!supabase || !planId.startsWith('coach:')) return;
  await supabase.from('assigned_plans').update({ completed_at: new Date().toISOString() }).eq('id', planId.slice(6));
}
