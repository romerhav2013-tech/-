import type { PlanItem, Plan, Program, ProgramPhase, ProgramProgress } from './types';

/** Shorthand for a plan item. */
const i = (drillId: string, sec: number, reps = 0, restSec = 30): PlanItem => ({ drillId, sec, reps, restSec });

/**
 * Structured multi-week programs (premium). Each phase covers a range of weeks and
 * lists one template per weekly session. Within a phase the work time grows by 10%
 * per week (see expandSession), so week 3 of a phase is harder than week 1.
 */
export const PROGRAMS: Program[] = [
  {
    id: 'first_steps', goal: 'basics', level: 1, weeks: 4, sessionsPerWeek: 2,
    cover: 'fh_counter', group: 'start',
    name: { he: 'צעדים ראשונים', en: 'First Steps' },
    tagline: {
      he: '4 שבועות, פעמיים בשבוע: אחיזה, מכות בסיס והגשה חוקית, בקצב רגוע.',
      en: '4 weeks, twice a week: grip, the basic strokes and a legal serve, at an easy pace.',
    },
    phases: [
      {
        fromWeek: 1, toWeek: 2, focus: { he: 'מכות בסיס', en: 'Basic strokes' },
        sessions: [
          [i('fw_shadow_fh_bh', 120, 0, 20), i('fh_cross', 240), i('bh_cross', 240), i('sv_legal', 240, 20, 0)],
          [i('fw_shadow', 120, 0, 20), i('fh_counter', 240), i('ch_push', 240), i('sv_short', 240, 20, 0)],
        ],
      },
      {
        fromWeek: 3, toWeek: 4, focus: { he: 'ראלי ראשון', en: 'A first rally' },
        sessions: [
          [i('fw_inout', 120, 0, 20), i('bh_counter', 240), i('bl_basic', 240), i('ts_basic', 240), i('sv_short_back', 240, 20, 0)],
          [i('fw_shadow_fh_bh', 120, 0, 20), i('ch_backspin_serve_push', 240), i('rc_push', 240), i('fh_drive_serve', 240, 0, 0)],
        ],
      },
    ],
  },
  {
    id: 'zero_to_league', goal: 'league', level: 1, weeks: 12, sessionsPerWeek: 3,
    cover: 'fw_falkenberg', group: 'start',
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
    cover: 'sv_tomahawk', group: 'skills',
    name: { he: 'הגשות מנצחות', en: 'Winning Serves' },
    tagline: {
      he: '4 שבועות של דיוק, סיבוב והסתרה, והגשה שמביאה נקודות.',
      en: '4 weeks of placement, spin and disguise, and serves that win points.',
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
    id: 'topspin_attack', goal: 'attack', level: 2, weeks: 8, sessionsPerWeek: 3,
    cover: 'ts_power', group: 'skills',
    name: { he: 'התקפת טופספין', en: 'Topspin Attack' },
    tagline: {
      he: '8 שבועות: טופספין יציב, אחריו תנועה וכוח, ובסוף טופספין מול טופספין.',
      en: '8 weeks: a steady topspin, then movement and power, and finally topspin against topspin.',
    },
    phases: [
      {
        fromWeek: 1, toWeek: 3, focus: { he: 'טופספין יציב', en: 'A steady topspin' },
        sessions: [
          [i('fw_shadow_fh_bh', 120, 0, 20), i('ts_consistency', 300), i('ts_vs_block', 300), i('sv_third', 300, 20, 0)],
          [i('fw_inout', 120, 0, 20), i('ts_loop', 300), i('ts_bh', 300), i('rc_long', 300, 0, 0)],
          [i('fw_split_step', 180), i('ts_fh_first', 300), i('ts_after_push', 360), i('bl_active', 240, 0, 0)],
        ],
      },
      {
        fromWeek: 4, toWeek: 6, focus: { he: 'תנועה וכוח', en: 'Movement & power' },
        sessions: [
          [i('fw_shadow_falkenberg', 180), i('ts_fh_bh_switch', 300), i('fw_falkenberg', 300, 0, 45), i('ts_power', 240, 0, 0)],
          [i('fw_react', 180), i('ts_vs_chop', 300), i('ts_bh_vs_chop', 300), i('sv_3rd_fh', 360, 20, 0)],
          [i('fw_shadow_2_1', 180), i('ts_wide_angle', 300), i('ts_body', 300), i('sv_3rd_bh', 360, 20, 0)],
        ],
      },
      {
        fromWeek: 7, toWeek: 8, focus: { he: 'טופספין מול טופספין', en: 'Topspin against topspin' },
        sessions: [
          [i('fw_shadow_random_long', 240), i('ts_loop_loop', 300), i('ts_counter_far', 300), i('fw_random_long', 300, 0, 0)],
          [i('fw_split_step', 180), i('ts_spin_vary', 300), i('rc_flick', 300), i('sv_third', 300, 20, 0)],
          [i('fw_react', 180), i('ts_fh_bh_switch', 300), i('fh_random', 300), i('bl_to_counter', 300, 0, 0)],
        ],
      },
    ],
  },
  {
    id: 'block_defense', goal: 'defense', level: 2, weeks: 4, sessionsPerWeek: 3,
    cover: 'bl_vs_power', group: 'skills',
    name: { he: 'בלוק והגנה', en: 'Block & Defence' },
    tagline: {
      he: '4 שבועות של חסימות וחיתוך הגנתי, ואיך עוברים מהגנה להתקפה.',
      en: '4 weeks of blocks and defensive chops, and how to turn defence into attack.',
    },
    phases: [
      {
        fromWeek: 1, toWeek: 2, focus: { he: 'בלוק יציב', en: 'A steady block' },
        sessions: [
          [i('fw_split_step', 180), i('bl_consistency', 300), i('bl_fh', 240), i('bl_2pt', 300, 0, 0)],
          [i('fw_side_shuffle', 180), i('bl_short_block', 240), i('bl_active', 300), i('bl_middle', 240, 0, 0)],
          [i('fw_shadow_chop', 180), i('ch_chop_basic', 300), i('ch_chop_bh', 300), i('ch_push_long_short', 240, 0, 0)],
        ],
      },
      {
        fromWeek: 3, toWeek: 4, focus: { he: 'מהגנה להתקפה', en: 'From defence to attack' },
        sessions: [
          [i('fw_react', 180), i('bl_random', 300), i('bl_vs_power', 240), i('bl_to_counter', 300, 0, 0)],
          [i('fw_shadow_chop', 180), i('ch_defend', 300), i('ch_chop_float', 300), i('ch_chop_attack', 360, 0, 0)],
          [i('fw_star', 180), i('bl_change_dir', 240), i('bl_soft_hard', 240), i('ch_lob', 240, 0, 0)],
        ],
      },
    ],
  },
  {
    id: 'return_master', goal: 'receive', level: 2, weeks: 4, sessionsPerWeek: 3,
    cover: 'rc_banana', group: 'skills',
    name: { he: 'קבלה שמנצחת', en: 'Winning Returns' },
    tagline: {
      he: '4 שבועות של קריאת סיבוב, דחיפה קצרה ופליק, עד החזרה שמכתיבה את הנקודה.',
      en: '4 weeks of reading spin, short pushes and flicks, up to a return that sets up the point.',
    },
    phases: [
      {
        fromWeek: 1, toWeek: 2, focus: { he: 'קריאה ושליטה', en: 'Reading & control' },
        sessions: [
          [i('fw_split_step', 120, 0, 20), i('rc_read_spin', 300), i('rc_short_push', 300), i('rc_long_push', 240, 0, 0)],
          [i('fw_lunge', 120, 0, 20), i('rc_vs_side', 300), i('rc_vs_top', 300), i('rc_target', 240, 0, 0)],
          [i('fw_split_step', 120, 0, 20), i('rc_vs_fast', 300), i('rc_long', 300), i('ch_angle_push', 240, 0, 0)],
        ],
      },
      {
        fromWeek: 3, toWeek: 4, focus: { he: 'החזרה תוקפנית', en: 'Attacking returns' },
        sessions: [
          [i('fw_lunge', 120, 0, 20), i('rc_flick', 300), i('rc_banana', 300), i('rc_drop_short', 240, 0, 0)],
          [i('fw_split_step', 120, 0, 20), i('rc_vs_half_long', 300), i('rc_flick_bh', 300), i('rc_aggressive', 240, 0, 0)],
          [i('fw_react', 120, 0, 20), i('rc_mixed', 300), i('rc_mix_patterns', 300), i('rc_vs_serve_3rd', 300, 0, 0)],
        ],
      },
    ],
  },
  {
    id: 'backhand_boost', goal: 'backhand', level: 2, weeks: 6, sessionsPerWeek: 3,
    cover: 'ts_bh', group: 'skills',
    name: { he: 'בקהנד חזק', en: 'Backhand Boost' },
    tagline: {
      he: '6 שבועות שהופכים את הבקהנד ממכה שמחזירה למכה שתוקפת.',
      en: '6 weeks that turn the backhand from a stroke that returns into one that attacks.',
    },
    phases: [
      {
        fromWeek: 1, toWeek: 2, focus: { he: 'בקהנד יציב', en: 'A steady backhand' },
        sessions: [
          [i('fw_shadow_fh_bh', 120, 0, 20), i('bh_cross', 300), i('bh_counter', 300), i('bh_line', 240, 0, 0)],
          [i('fw_side_shuffle', 120, 0, 20), i('bh_target', 300), i('bh_drive_serve', 300), i('bh_punch', 240, 0, 0)],
          [i('fw_split_step', 120, 0, 20), i('bh_2pt', 300), i('bh_middle', 300), i('sv_backhand', 240, 20, 0)],
        ],
      },
      {
        fromWeek: 3, toWeek: 4, focus: { he: 'טופספין בקהנד', en: 'Backhand topspin' },
        sessions: [
          [i('fw_split_step', 120, 0, 20), i('ts_bh', 300), i('ts_bh_vs_chop', 300), i('bh_flick_long', 240, 0, 0)],
          [i('fw_shadow_fh_bh', 120, 0, 20), i('rc_flick_bh', 300), i('sv_3rd_bh', 300, 20), i('bh_wide', 240, 0, 0)],
          [i('fw_side_shuffle', 120, 0, 20), i('bh_fh_switch', 300), i('bh_change_dir', 300), i('bh_slow_fast', 240, 0, 0)],
        ],
      },
      {
        fromWeek: 5, toWeek: 6, focus: { he: 'בקהנד במשחק', en: 'Backhand in play' },
        sessions: [
          [i('fw_react', 120, 0, 20), i('bh_banana_pr', 300), i('bh_random', 300), i('bh_match_play', 300, 0, 0)],
          [i('fw_split_step', 120, 0, 20), i('ts_fh_bh_switch', 300), i('rc_banana', 300), i('bh_random', 240, 0, 0)],
          [i('fw_shadow_2_1', 120, 0, 20), i('sv_3rd_bh', 300, 20), i('bh_change_dir', 300), i('bh_match_play', 300, 0, 0)],
        ],
      },
    ],
  },
  {
    id: 'short_game', goal: 'shortGame', level: 2, weeks: 4, sessionsPerWeek: 3,
    cover: 'rc_drop_short', group: 'skills',
    name: { he: 'משחק קצר', en: 'The Short Game' },
    tagline: {
      he: '4 שבועות מעל השולחן: הגשה קצרה, דחיפה קצרה, עצירה ופליק.',
      en: '4 weeks over the table: short serves, short pushes, drop shots and flicks.',
    },
    phases: [
      {
        fromWeek: 1, toWeek: 2, focus: { he: 'נגיעה ואורך', en: 'Touch & length' },
        sessions: [
          [i('fw_lunge', 120, 0, 20), i('sv_short_back', 240, 30), i('rc_short_push', 300), i('ch_two_bounce', 240, 0, 0)],
          [i('fw_inout', 120, 0, 20), i('ch_push_long_short', 300), i('ch_heavy_push', 300), i('sv_short_fh', 240, 30, 0)],
          [i('fw_lunge', 120, 0, 20), i('ch_short', 300), i('ch_angle_push', 300), i('ch_short_serve_game', 300, 0, 0)],
        ],
      },
      {
        fromWeek: 3, toWeek: 4, focus: { he: 'פליק ועצירה', en: 'Flicks & drops' },
        sessions: [
          [i('fw_inout', 120, 0, 20), i('ch_touch_short', 300), i('rc_drop_short', 300), i('sv_top_short', 240, 30, 0)],
          [i('fw_lunge', 120, 0, 20), i('rc_flick_fh', 300), i('rc_flick_bh', 300), i('ch_push_to_flick', 300, 0, 0)],
          [i('fw_split_step', 120, 0, 20), i('ch_pressure_push', 300), i('rc_banana', 300), i('ch_short_serve_game', 300, 0, 0)],
        ],
      },
    ],
  },
  {
    id: 'competition_prep', goal: 'competition', level: 2, weeks: 6, sessionsPerWeek: 4,
    cover: 'fw_random', group: 'game',
    name: { he: 'הכנה לתחרות', en: 'Competition Prep' },
    tagline: {
      he: '6 שבועות: בניית נפח, עצימות, חידוד, ושבוע הורדת עומס לפני התחרות.',
      en: '6 weeks: volume, intensity, sharpening, and a taper week before the event.',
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
  {
    id: 'fast_feet', goal: 'footwork', level: 2, weeks: 6, sessionsPerWeek: 3,
    cover: 'fw_shadow_falkenberg', group: 'game',
    name: { he: 'רגליים מהירות', en: 'Fast Feet' },
    tagline: {
      he: '6 שבועות של עבודת רגליים: מצעדים יציבים, דרך דפוסי תנועה ועד כדורים אקראיים.',
      en: '6 weeks of footwork: from steady steps, through movement patterns, to random balls.',
    },
    phases: [
      {
        fromWeek: 1, toWeek: 2, focus: { he: 'צעדים ויציבות', en: 'Steps & balance' },
        sessions: [
          [i('fw_calf_ready', 120, 0, 20), i('fw_side_shuffle', 180), i('fh_2pt', 300), i('bh_fh_mix', 300, 0, 0)],
          [i('fw_skater', 180), i('fw_shadow_pivot', 240), i('fw_pivot', 300), i('bl_2pt', 240, 0, 0)],
          [i('fw_star', 240), i('fw_box', 240), i('fw_2_1', 300), i('sv_ready_recover', 240, 20, 0)],
        ],
      },
      {
        fromWeek: 3, toWeek: 4, focus: { he: 'דפוסי תנועה', en: 'Movement patterns' },
        sessions: [
          [i('fw_split_step', 180), i('fw_shadow_falkenberg', 240), i('fw_falkenberg', 300, 0, 45), i('fh_3pt', 300, 0, 0)],
          [i('fw_crossover', 240), i('fw_shadow_2_1', 240), i('fw_2_1', 300), i('fw_recovery', 240, 0, 0)],
          [i('fw_lunge', 180), i('fw_in_out_bh', 300), i('ch_push_long_short', 300), i('fw_shadow_serve_attack', 240, 0, 0)],
        ],
      },
      {
        fromWeek: 5, toWeek: 6, focus: { he: 'תנועה אקראית', en: 'Random movement' },
        sessions: [
          [i('fw_react', 240), i('fw_random', 300, 0, 45), i('fh_random', 300), i('bl_random', 240, 0, 0)],
          [i('fw_shadow_random_long', 300), i('fw_random_long', 300, 0, 45), i('bh_random', 300, 0, 0)],
          [i('fw_star', 240), i('fw_reaction_point', 240), i('fw_random', 300, 0, 45), i('sv_ready_recover', 240, 20, 0)],
        ],
      },
    ],
  },
  {
    id: 'match_ready', goal: 'matchPlay', level: 3, weeks: 6, sessionsPerWeek: 3,
    cover: 'sv_3rd_fh', group: 'game',
    name: { he: 'מוכנים למשחק', en: 'Match Ready' },
    tagline: {
      he: '6 שבועות של דפוסי נקודה: הגשה ומכה שלישית, החזרה ומכה רביעית, וראלי חופשי.',
      en: '6 weeks of point patterns: serve and third ball, return and fourth ball, and free rallies.',
    },
    phases: [
      {
        fromWeek: 1, toWeek: 2, focus: { he: 'מכה שלישית', en: 'Third ball' },
        sessions: [
          [i('fw_shadow_serve_attack', 120, 0, 20), i('sv_3rd_fh', 300, 20), i('ts_fh_first', 300), i('fh_to_bh_corner', 240, 0, 0)],
          [i('fw_split_step', 120, 0, 20), i('sv_3rd_bh', 300, 20), i('ts_after_push', 300), i('fh_one_two', 240, 0, 0)],
          [i('fw_shadow_serve_attack', 120, 0, 20), i('sv_vary_length', 240, 20), i('ts_third_ball_pattern', 300), i('fh_match_play', 300, 0, 0)],
        ],
      },
      {
        fromWeek: 3, toWeek: 4, focus: { he: 'מכה רביעית', en: 'Fourth ball' },
        sessions: [
          [i('fw_split_step', 120, 0, 20), i('rc_vs_serve_3rd', 300), i('bl_to_counter', 300), i('ts_counter', 240, 0, 0)],
          [i('fw_react', 120, 0, 20), i('rc_mix_patterns', 300), i('ts_counter_far', 300), i('bh_match_play', 300, 0, 0)],
          [i('fw_split_step', 120, 0, 20), i('rc_aggressive', 300), i('bl_change_dir', 300), i('fh_slow_fast', 240, 0, 0)],
        ],
      },
      {
        fromWeek: 5, toWeek: 6, focus: { he: 'נקודות בלחץ', en: 'Points under pressure' },
        sessions: [
          [i('fw_react', 120, 0, 20), i('sv_pressure', 240, 20), i('ts_third_ball_pattern', 300), i('fh_match_play', 300, 0, 0)],
          [i('fw_split_step', 120, 0, 20), i('rc_mixed', 300), i('ts_loop_loop', 300), i('bh_match_play', 300, 0, 0)],
          [i('fw_shadow_random_long', 120, 0, 20), i('sv_disguise', 240, 20), i('fh_random', 300), i('fw_random_long', 300, 0, 0)],
        ],
      },
    ],
  },
  {
    id: 'solo_month', goal: 'solo', level: 1, weeks: 4, sessionsPerWeek: 3,
    cover: 'sv_spin_ladder', group: 'alone',
    name: { he: 'חודש של אימון לבד', en: 'A Month of Solo Training' },
    tagline: {
      he: '4 שבועות בלי שותף: רגליים ומכות צל בבית, והגשות ליד שולחן עם סל כדורים.',
      en: '4 weeks without a partner: footwork and shadow strokes at home, serves at a table with a basket of balls.',
    },
    phases: [
      {
        fromWeek: 1, toWeek: 2, focus: { he: 'רגליים ושגרת הגשה', en: 'Footwork & serve routine' },
        sessions: [
          [i('fw_calf_ready', 120, 0, 20), i('fw_shadow_fh_bh', 180), i('sv_routine', 240, 20), i('sv_spin_ladder', 300, 40, 0)],
          [i('fw_squat_jump', 120, 0, 20), i('fw_side_shuffle', 180), i('sv_legal', 240, 20), i('sv_short_back', 300, 30, 0)],
          [i('fw_jump_rope', 180), i('fw_shadow_pivot', 180), i('sv_ready_recover', 240, 20), i('sv_target', 300, 30, 0)],
        ],
      },
      {
        fromWeek: 3, toWeek: 4, focus: { he: 'סיבוב, דיוק ותנועה', en: 'Spin, accuracy & movement' },
        sessions: [
          [i('fw_skater', 180), i('fw_shadow_falkenberg', 240), i('sv_pendulum', 300, 30), i('sv_game_seven', 300, 30, 0)],
          [i('fw_star', 240), i('fw_shadow_2_1', 240), i('sv_long_top', 300, 20), i('sv_short_fh', 300, 30, 0)],
          [i('fw_calf_ready', 120, 0, 20), i('fw_shadow_serve_attack', 240), i('sv_fh_bh_alt', 300, 30), i('sv_bh_short_side', 300, 30, 0)],
        ],
      },
    ],
  },
  {
    id: 'robot_month', goal: 'robot', level: 1, weeks: 4, sessionsPerWeek: 3,
    cover: 'bh_fh_mix', group: 'alone',
    name: { he: 'חודש עם רובוט', en: 'A Month with a Robot' },
    tagline: {
      he: '4 שבועות מול רובוט או מכונת כדורים: חזרות רבות, ואז תנועה וכדורים אקראיים.',
      en: '4 weeks against a robot or ball machine: lots of repetitions, then movement and random balls.',
    },
    phases: [
      {
        fromWeek: 1, toWeek: 2, focus: { he: 'חזרות ויציבות', en: 'Repetition & consistency' },
        sessions: [
          [i('fw_split_step', 120, 0, 20), i('fh_cross', 300), i('bh_cross', 300), i('fh_counter', 240, 0, 0)],
          [i('fw_split_step', 120, 0, 20), i('ts_basic', 300), i('ch_push', 300), i('bl_basic', 240, 0, 0)],
          [i('fw_crossover', 120, 0, 20), i('bh_counter', 300), i('fh_2pt', 300), i('rc_read_spin', 240, 0, 0)],
        ],
      },
      {
        fromWeek: 3, toWeek: 4, focus: { he: 'תנועה ואקראיות', en: 'Movement & randomness' },
        sessions: [
          [i('fw_split_step', 120, 0, 20), i('bh_fh_mix', 300), i('fw_falkenberg', 300, 0, 45), i('ts_vs_block', 240, 0, 0)],
          [i('fw_crossover', 120, 0, 20), i('fw_pivot', 300), i('ts_loop', 300), i('rc_vs_top', 240, 0, 0)],
          [i('fw_split_step', 120, 0, 20), i('fh_random', 300), i('bh_random', 300), i('fw_random', 300, 0, 0)],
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

/** All the sessions of a program. */
export const programSessions = (program: Program) => program.weeks * program.sessionsPerWeek;

/** Sessions of this program that are done (keys outside its weeks and days are ignored). */
export function sessionsDone(program: Program, progress: ProgramProgress | undefined): number {
  return Math.round(programCompletion(program, progress ?? { programId: program.id, startedAt: '', completed: [] }) * programSessions(program));
}

/** A phase is done when every session in it is done, current when it holds the next session. */
export function phaseStatus(program: Program, phase: ProgramPhase, progress: ProgramProgress | undefined): 'done' | 'current' | 'upcoming' {
  const completed = progress?.completed ?? [];
  let all = true;
  for (let w = phase.fromWeek; w <= phase.toWeek; w++) {
    for (let d = 1; d <= program.sessionsPerWeek; d++) if (!completed.includes(sessionKey(w, d))) all = false;
  }
  if (all) return 'done';
  const next = nextSession(program, progress ?? { programId: program.id, startedAt: '', completed: [] });
  return next && next.week >= phase.fromWeek && next.week <= phase.toWeek ? 'current' : 'upcoming';
}

/** A typical session in minutes: the first week's sessions, averaged (untimed items at 3 s a repetition). */
export function typicalMinutes(program: Program): number {
  const week = phaseForWeek(program, 1).sessions;
  const sec = week.reduce((t, s) => t + s.reduce((u, it) => u + (it.sec || it.reps * 3) + it.restSec, 0), 0) / week.length;
  return Math.round(sec / 60);
}

/** The drills of a phase, each once, strokes before footwork (for the phase's pictures). */
export function phaseDrillIds(phase: ProgramPhase): string[] {
  const ids = [...new Set(phase.sessions.flat().map((it) => it.drillId))];
  return [...ids.filter((id) => !id.startsWith('fw_')), ...ids.filter((id) => id.startsWith('fw_'))];
}

/** Every drill id a program references (used to validate the catalog in tests). */
export function programDrillIds(program: Program): string[] {
  return [...new Set(program.phases.flatMap((ph) => ph.sessions.flat().map((it) => it.drillId)))];
}
