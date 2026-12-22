import type { Session } from '@/domain/types';

/** A session as stored in the sessions table, and back. */
export function toRow(s: Session, userId: string) {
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

export function fromRow(r: Record<string, any>): Session {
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
