import type { PlanItem, Plan, Program, ProgramProgress } from './types';

/** Shorthand for a plan item. */
const i = (drillId: string, sec: number, reps = 0, restSec = 30): PlanItem => ({ drillId, sec, reps, restSec });

/**
 * Structured multi-week programs (premium). Each phase covers a range of weeks and
 * lists one template per weekly session. Within a phase the work time grows by 10%
 * per week (see expandSession), so week 3 of a phase is harder than week 1.
 */
export const PROGRAMS: Program[] = [
  {
    id: 'zero_to_league', goal: 'league', level: 1, weeks: 12, sessionsPerWeek: 3,
    name: { he: 'מאפס לליגה', en: 'Zero to League' },
    tagline: {
      he: '12 שבועות שלוקחים אותך מהיסודות לרמת משחק ליגה.',
      en: '12 weeks from the fundamentals to league-ready match play.',
    },
    phases: [
      {
        fromWeek: 1, toWeek: 3, focus: { he: 'יסודות ויציבות', en: 'Fundamentals & consistency' },
        sessions: [
          [i('fw_shadow', 120, 0, 20), i('fh_cross', 300), i('bh_cross', 300), i('sv_short', 300, 30, 0)],
          [i('fw_inout', 120, 0, 20), i('ch_push', 240), i('bl_basic', 240), i('rc_push', 240), i('sv_target', 240, 30, 0)],
          [i('fw_shadow', 120, 0, 20), i('fh_cross', 240), i('bh_cross', 240), i('ts_basic', 240), i('sv_short', 240, 30, 0)],
        ],
      },
      {
        fromWeek: 4, toWeek: 6, focus: { he: 'תנועה ומעברים', en: 'Movement & transitions' },
        sessions: [
          [i('fw_inout', 120, 0, 20), i('fh_2pt', 300), i('bh_fh_mix', 300), i('sv_pendulum', 300, 30, 0)],
          [i('fw_react', 180, 0, 30), i('ts_basic', 300), i('bl_basic', 240), i('rc_push', 240), i('ch_short', 240, 0, 0)],
          [i('fw_shadow', 120, 0, 20), i('fh_line', 240), i('bh_line', 240), i('fw_pivot', 240), i('sv_long', 240, 20, 0)],
        ],
      },
      {
        fromWeek: 7, toWeek: 9, focus: { he: 'בניית התקפה', en: 'Building the attack' },
        sessions: [
          [i('fw_inout', 120, 0, 20), i('ts_vs_block', 300), i('fw_falkenberg', 300, 0, 45), i('sv_third', 300, 20, 0)],
          [i('fw_react', 180, 0, 30), i('rc_flick', 300), i('ts_bh', 300), i('bl_active', 240), i('sv_pendulum', 240, 30, 0)],
          [i('fw_shadow', 120, 0, 20), i('ts_loop', 240), i('fh_smash', 240), i('rc_long', 240), i('sv_third', 300, 20, 0)],
        ],
      },
      {
        fromWeek: 10, toWeek: 12, focus: { he: 'מצבי משחק', en: 'Match situations' },
        sessions: [
          [i('fw_react', 180, 0, 30), i('sv_third', 360, 20), i('rc_long', 300), i('fh_random', 300, 0, 45), i('bl_active', 240, 0, 0)],
          [i('fw_inout', 120, 0, 20), i('rc_flick', 300), i('ts_vs_block', 300), i('fw_falkenberg', 300, 0, 45), i('sv_long', 240, 20, 0)],
          [i('fw_shadow', 120, 0, 20), i('sv_pendulum', 300, 30), i('sv_third', 300, 20), i('bh_random', 300), i('ch_vary', 240, 0, 0)],
        ],
      },
    ],
  },
  {
    id: 'winning_serves', goal: 'serves', level: 2, weeks: 4, sessionsPerWeek: 3,
    name: { he: 'הגשות מנצחות', en: 'Winning Serves' },
    tagline: {
      he: '4 שבועות של דיוק, סיבוב והסתרה — והגשה שמביאה נקודות.',
      en: '4 weeks of placement, spin and disguise — serves that win points.',
    },
    phases: [
      {
        fromWeek: 1, toWeek: 2, focus: { he: 'דיוק ואורך', en: 'Placement & length' },
        sessions: [
          [i('sv_target', 300, 30, 20), i('sv_short', 360, 30, 30), i('sv_long', 300, 20, 0)],
          [i('sv_short', 300, 30, 20), i('sv_pendulum', 360, 30, 30), i('sv_target', 240, 30, 0)],
          [i('sv_pendulum', 300, 30, 20), i('sv_long', 300, 20, 30), i('sv_third', 300, 20, 0)],
        ],
      },
      {
        fromWeek: 3, toWeek: 4, focus: { he: 'סיבוב והסתרה', en: 'Spin & disguise' },
        sessions: [
          [i('sv_pendulum', 300, 30, 20), i('sv_reverse', 300, 20, 30), i('sv_third', 300, 20, 0)],
          [i('sv_tomahawk', 300, 20, 20), i('sv_reverse', 300, 20, 30), i('sv_short', 240, 30, 0)],
          [i('sv_target', 240, 30, 20), i('sv_tomahawk', 300, 20, 30), i('sv_pendulum', 300, 30, 30), i('sv_third', 300, 20, 0)],
        ],
      },
    ],
  },
  {
    id: 'competition_prep', goal: 'competition', level: 2, weeks: 6, sessionsPerWeek: 4,
    name: { he: 'הכנה לתחרות', en: 'Competition Prep' },
    tagline: {
      he: '6 שבועות: בניית נפח, עצימות, חידוד — ושבוע הורדת עומס לפני התחרות.',
      en: '6 weeks: volume, intensity, sharpening — and a taper week before the event.',
    },
    phases: [
      {
        fromWeek: 1, toWeek: 2, focus: { he: 'בניית נפח', en: 'Build volume' },
        sessions: [
          [i('fh_cross', 240, 0, 20), i('bh_cross', 240, 0, 20), i('ts_vs_block', 300), i('fw_falkenberg', 300, 0, 45), i('sv_short', 240, 30, 0)],
          [i('fw_react', 180, 0, 30), i('rc_push', 240), i('rc_flick', 240), i('bl_active', 240), i('sv_pendulum', 300, 30, 0)],
          [i('fw_inout', 120, 0, 20), i('ts_bh', 300), i('bh_fh_mix', 300), i('ch_vary', 240), i('sv_long', 240, 20, 0)],
          [i('fw_shadow', 120, 0, 20), i('sv_third', 360, 20), i('rc_long', 300), i('fh_2pt', 300, 0, 0)],
        ],
      },
      {
        fromWeek: 3, toWeek: 4, focus: { he: 'עצימות', en: 'Intensity' },
        sessions: [
          [i('fw_react', 180, 0, 30), i('fh_random', 300, 0, 45), i('ts_counter', 300, 0, 45), i('sv_third', 300, 20, 0)],
          [i('fw_inout', 120, 0, 20), i('rc_mixed', 360), i('rc_banana', 300), i('bl_chop', 240, 0, 0)],
          [i('fw_shadow', 120, 0, 20), i('fw_random', 300, 0, 45), i('bh_random', 300), i('sv_reverse', 240, 20, 0)],
          [i('fw_react', 180, 0, 30), i('sv_third', 300, 20), i('rc_long', 300), i('ts_vs_block', 300, 0, 0)],
        ],
      },
      {
        fromWeek: 5, toWeek: 5, focus: { he: 'חידוד', en: 'Sharpen' },
        sessions: [
          [i('fw_inout', 120, 0, 20), i('sv_pendulum', 240, 30), i('sv_third', 300, 20), i('rc_mixed', 300, 0, 0)],
          [i('fw_shadow', 120, 0, 20), i('ts_vs_block', 240), i('bl_active', 240), i('fh_random', 240, 0, 0)],
          [i('fw_react', 120, 0, 30), i('rc_flick', 240), i('sv_long', 240, 20), i('sv_tomahawk', 240, 20, 0)],
          [i('fw_inout', 120, 0, 20), i('sv_third', 300, 20), i('rc_long', 240, 0, 0)],
        ],
      },
      {
        fromWeek: 6, toWeek: 6, focus: { he: 'הורדת עומס', en: 'Taper' },
        sessions: [
          [i('fh_cross', 180, 0, 30), i('bh_cross', 180, 0, 30), i('sv_short', 180, 20, 0)],
          [i('fw_shadow', 90, 0, 30), i('rc_push', 180), i('sv_pendulum', 180, 20, 0)],
          [i('fh_cross', 150, 0, 30), i('ts_vs_block', 180), i('sv_third', 180, 10, 0)],
          [i('fw_shadow', 90, 0, 30), i('sv_short', 150, 15), i('rc_flick', 150, 0, 0)],
        ],
      },
    ],
  },
];

export function getProgram(id: string): Program | undefined {
  return PROGRAMS.find((p) => p.id === id);
}

export function phaseForWeek(program: Program, week: number) {
  const phase = program.phases.find((ph) => week >= ph.fromWeek && week <= ph.toWeek);
  if (!phase) throw new Error(`Program ${program.id} has no phase for week ${week}`);
  return phase;
}

/** Work time grows 10% per week inside a phase (rounded to 15 s), capped at 10 minutes. */
export function progressionFactor(program: Program, week: number): number {
  const phase = phaseForWeek(program, week);
  return 1 + 0.1 * (week - phase.fromWeek);
}

/** Build the concrete plan for one program session (1-based week and day). */
export function expandSession(program: Program, week: number, day: number): Plan {
  if (week < 1 || week > program.weeks) throw new Error(`Week ${week} out of range`);
  if (day < 1 || day > program.sessionsPerWeek) throw new Error(`Day ${day} out of range`);
  const phase = phaseForWeek(program, week);
  const factor = progressionFactor(program, week);
  const template = phase.sessions[day - 1];
  return {
    id: `${program.id}:w${week}d${day}`,
    source: 'program',
    programId: program.id,
    week,
    day,
    name: {
      he: `${program.name.he} · שבוע ${week} · אימון ${day}`,
      en: `${program.name.en} · Week ${week} · Session ${day}`,
    },
    items: template.map((it) => ({
      ...it,
      sec: it.sec ? Math.min(600, Math.round((it.sec * factor) / 15) * 15) : 0,
      reps: it.reps ? Math.round(it.reps * factor) : 0,
    })),
  };
}

export const sessionKey = (week: number, day: number) => `${week}-${day}`;

/** The next uncompleted session of a program, or null when the program is finished. */
export function nextSession(program: Program, progress: ProgramProgress): { week: number; day: number } | null {
  for (let w = 1; w <= program.weeks; w++) {
    for (let d = 1; d <= program.sessionsPerWeek; d++) {
      if (!progress.completed.includes(sessionKey(w, d))) return { week: w, day: d };
    }
  }
  return null;
}

export function programCompletion(program: Program, progress: ProgramProgress): number {
  const total = program.weeks * program.sessionsPerWeek;
  const done = progress.completed.filter((k) => {
    const [w, d] = k.split('-').map(Number);
    return w >= 1 && w <= program.weeks && d >= 1 && d <= program.sessionsPerWeek;
  }).length;
  return total ? done / total : 0;
}

/** Every drill id a program references (used to validate the catalog in tests). */
export function programDrillIds(program: Program): string[] {
  return [...new Set(program.phases.flatMap((ph) => ph.sessions.flat().map((it) => it.drillId)))];
}
