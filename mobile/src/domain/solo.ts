import type { Bilingual, Plan, PlanItem } from './types';

/**
 * Workouts for training alone, grouped by what is at hand: nothing (at home), a table and
 * a basket of balls, or a ball robot. They are a Premium feature (`soloPlans`); the free
 * solo plan (`free_solo` in drills/free.ts) stays free and is listed with them.
 *
 * Every drill used here can be done in the group's setup: the home and table groups use
 * drills whose modes include 'solo', the robot group drills whose modes include 'robot'
 * (checked in __tests__/solo.test.ts).
 */
export type SoloGroup = 'home' | 'table' | 'robot';

export interface SoloPlan extends Plan {
  group: SoloGroup;
  level: 1 | 2 | 3;
  /** One line on what the workout trains. */
  about: Bilingual;
}

export const SOLO_GROUPS: SoloGroup[] = ['home', 'table', 'robot'];

/** Timed drill. */
const T = (drillId: string, sec: number, restSec = 30): PlanItem => ({ drillId, sec, reps: 0, restSec });
/** Serve drill: a time box with a target number of serves. */
const S = (drillId: string, sec: number, reps: number, restSec = 30): PlanItem => ({ drillId, sec, reps, restSec });

function plan(id: string, group: SoloGroup, level: 1 | 2 | 3, name: Bilingual, about: Bilingual, items: PlanItem[]): SoloPlan {
  return { id, source: 'custom', group, level, name, about, items };
}

export const SOLO_PLANS: SoloPlan[] = [
  // At home: no table, no balls. Shadow strokes and footwork.
  plan('solo_home_feet', 'home', 1,
    { he: 'רגליים זריזות', en: 'Quick feet' },
    { he: 'צעדים צדדיים, סולם, חבל ומכרעים. מחזק את הרגליים ואת הקצב.', en: 'Side steps, ladder, rope and lunges for leg strength and rhythm.' },
    [T('fw_side_shuffle', 180), T('fw_ladder', 180), T('fw_jump_rope', 180), T('fw_lunge', 180), T('fw_split_step', 240, 0)]),
  plan('solo_home_shadow', 'home', 1,
    { he: 'מכות צל פורהנד ובקהנד', en: 'Shadow forehand and backhand' },
    { he: 'מכות באוויר עם תזוזת מותניים ורגליים, בלי כדור.', en: 'Strokes in the air with hips and feet, no ball.' },
    [T('fw_shadow', 180, 20), T('fw_shadow_fh_bh', 180), T('fw_crossover', 240), T('fw_shadow_fh_bh', 180), T('fw_box', 240, 0)]),
  plan('solo_home_react', 'home', 2,
    { he: 'תגובה וקצב', en: 'Reaction and rhythm' },
    { he: 'צפצופים בקצב אקראי: זזים לכיוון, מכת צל וחזרה למרכז.', en: 'Random beeps: move, shadow stroke, back to the centre.' },
    [T('fw_jump_rope', 180), T('fw_react', 240), T('fw_box', 240), T('fw_split_step', 240), T('fw_react', 240, 0)]),

  plan('solo_home_power', 'home', 1,
    { he: 'כוח ורגליים', en: 'Leg power' },
    { he: 'עליות על בהונות, כריעות, קפיצות מחליק וכוכב. בונה את הרגליים שמחזיקות את המשחק.', en: 'Calf raises, squat jumps, skater jumps and the star drill to build the legs your game stands on.' },
    [T('fw_calf_ready', 180), T('fw_squat_jump', 180), T('fw_skater', 180), T('fw_star', 240), T('fw_lunge', 180, 0)]),
  plan('solo_home_patterns', 'home', 2,
    { he: 'צל של דפוסי משחק', en: 'Shadow match patterns' },
    { he: 'פיבוט, פלקנברג, 2-1 והגשה ומכה שלישית, באוויר ובלי כדור.', en: 'Pivot, Falkenberg, 2-1 and serve plus third ball, in the air without a ball.' },
    [T('fw_shadow_pivot', 240), T('fw_shadow_falkenberg', 240), T('fw_shadow_2_1', 240), T('fw_shadow_serve_attack', 240), T('fw_shadow_random_long', 300, 0)]),

  // At the table with a basket of balls: serves.
  plan('solo_sv_basics', 'table', 1,
    { he: 'שגרת הגשה וחוקיות', en: 'Serve routine and legal serves' },
    { he: 'אותה שגרה לפני כל הגשה, הקפצה חוקית, והגשה קצרה עם בקספין.', en: 'One routine before every serve, a legal toss and a short backspin serve.' },
    [S('sv_routine', 240, 20), S('sv_legal', 240, 20), S('sv_short', 300, 30), S('sv_short_back', 300, 30, 0)]),
  plan('solo_sv_spin', 'table', 2,
    { he: 'סיידספין ובקספין', en: 'Sidespin and backspin' },
    { he: 'מטוטלת, סיידספין, הגשת בקהנד והגשה בלי ספין שנראית כמו בקספין.', en: 'Pendulum, sidespin, backhand serve and a no-spin serve that looks like backspin.' },
    [S('sv_pendulum', 360, 30), S('sv_side', 300, 30), S('sv_backhand', 300, 20), S('sv_no_spin', 300, 30, 0)]),
  plan('solo_sv_long', 'table', 2,
    { he: 'הגשות ארוכות לפינות', en: 'Long serves to the corners' },
    { he: 'הגשות מהירות ועמוקות לפינות, לצד הבקהנד ולמרפק.', en: 'Fast, deep serves to the corners, wide to the backhand and to the elbow.' },
    [S('sv_long', 300, 20), S('sv_fast_long', 300, 20), S('sv_wide_bh', 300, 20), S('sv_elbow', 300, 20, 0)]),
  plan('solo_sv_targets', 'table', 2,
    { he: 'מטרות על השולחן', en: 'Targets on the table' },
    { he: 'מגישים למטרה ולשישה אזורים לפי הסדר. דיוק לפני מהירות.', en: 'Serve to a target and to six zones in order. Accuracy before speed.' },
    [S('sv_target', 300, 30), S('sv_target_zones', 300, 40), S('sv_short_back', 300, 30), S('sv_target_zones', 300, 40, 0)]),
  plan('solo_sv_advanced', 'table', 3,
    { he: 'הגשות מתקדמות', en: 'Advanced serves' },
    { he: 'מטוטלת הפוכה, טומהוק, קצרה עם טופספין והגשה בכריעה.', en: 'Reverse pendulum, tomahawk, short topspin and the squat serve.' },
    [S('sv_reverse', 300, 20), S('sv_tomahawk', 300, 20), S('sv_top_short', 300, 20), S('sv_squat', 300, 20, 0)]),
  plan('solo_sv_disguise', 'table', 3,
    { he: 'הסוואה, אורך ולחץ', en: 'Disguise, length and pressure' },
    { he: 'אותה תנועה עם ספין ואורך שונים, ובסוף 10 הגשות ברצף בלי פספוס.', en: 'One motion, different spin and length, then 10 in a row without a miss.' },
    [S('sv_disguise', 300, 30), S('sv_vary_length', 360, 30), S('sv_no_spin', 300, 30), S('sv_pressure', 300, 20, 0)]),
  plan('solo_full', 'table', 2,
    { he: 'אימון סולו מלא', en: 'Full solo session' },
    { he: 'חימום רגליים, מכות צל, ואז הגשות מהשגרה ועד הגשות בלחץ.', en: 'Footwork warm-up, shadow strokes, then serves from routine to pressure.' },
    [T('fw_split_step', 240), T('fw_shadow_fh_bh', 180), S('sv_routine', 240, 20), S('sv_pendulum', 360, 30), S('sv_long', 300, 20), S('sv_target_zones', 300, 40), S('sv_pressure', 300, 20, 0)]),

  plan('solo_sv_spin_all', 'table', 3,
    { he: 'ספין לכל הכיוונים', en: 'Spin in every direction' },
    { he: 'סולם ספין, הגשת רפאים, בקהנד קצר עם סיידספין ובקהנד הפוכה.', en: 'Spin ladder, the ghost serve, short backhand sidespin and the reverse backhand.' },
    [S('sv_spin_ladder', 300, 40), S('sv_ghost', 300, 20), S('sv_bh_short_side', 300, 30), S('sv_reverse_bh', 300, 20, 0)]),
  plan('solo_sv_match', 'table', 2,
    { he: 'הגשות כמו במשחק', en: 'Serves like in a match' },
    { he: 'הגשה וחזרה לעמדה, קצרה לפורהנד, ארוכה עם טופ, שני הצדדים, ומשחק עד 7.', en: 'Serve and recover, short to the forehand, long topspin, both sides, and a game to 7.' },
    [S('sv_ready_recover', 240, 20), S('sv_short_fh', 300, 30), S('sv_long_top', 300, 20), S('sv_fh_bh_alt', 300, 30), S('sv_game_seven', 300, 30, 0)]),

  // With a ball robot.
  plan('solo_robot_basics', 'robot', 1,
    { he: 'יסודות מול מכונה', en: 'Robot fundamentals' },
    { he: 'פורהנד ובקהנד באלכסון, קאונטר בקצב ו-100 בלוקים.', en: 'Cross-court forehand and backhand, counters and 100 blocks.' },
    [T('fh_cross', 300), T('bh_cross', 300), T('fh_counter', 240), T('bh_counter', 240), T('bl_consistency', 300, 0)]),
  plan('solo_robot_topspin', 'robot', 2,
    { he: 'טופספין ותנועה', en: 'Topspin and movement' },
    { he: '100 טופספינים, בקהנד טופספין, שתי נקודות ופלקנברג.', en: '100 topspins, backhand topspin, two points and the Falkenberg.' },
    [T('ts_consistency', 300), T('ts_bh', 300), T('fh_2pt', 300), T('fw_falkenberg', 300), T('bh_fh_mix', 360, 0)]),
  plan('solo_robot_receive', 'robot', 2,
    { he: 'בלוקים וקבלה', en: 'Blocks and receive' },
    { he: 'בלוקים משתי נקודות, פוש ארוך והחזרה של כדור מהיר.', en: 'Two-point blocks, long pushes and returning fast balls.' },
    [T('bl_fh', 240), T('bl_2pt', 300), T('rc_long_push', 300), T('rc_vs_fast', 300), T('ch_heavy_push', 300, 0)]),
  plan('solo_robot_random', 'robot', 3,
    { he: 'כדורים אקראיים', en: 'Random balls' },
    { he: 'המכונה משנה מיקום, ואתם בוחרים מכה ותנועה לכל כדור.', en: 'The robot changes placement; pick the stroke and the steps for each ball.' },
    [T('fw_random', 300), T('fh_random', 300), T('bh_random', 300), T('bl_random', 300), T('fh_3pt', 360, 0)]),
];

export function getSoloPlan(id: string): SoloPlan | undefined {
  return SOLO_PLANS.find((p) => p.id === id);
}
