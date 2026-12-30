/**
 * What the coach says about each measurement: what was seen, how it compares, and one thing to
 * try. Nothing is written by a model: each line follows from a number in analyze.ts, and the
 * numbers themselves are approximate, so the texts say "about".
 */
import type { Locale } from '../types';
import type { Check, CheckId, Stroke } from './analyze';

type L10n = Record<Locale, string>;

interface Lines {
  name: L10n;
  /** `{{v}}` is the measured value. */
  good: L10n;
  low?: { saw: L10n; fix: L10n };
  high?: { saw: L10n; fix: L10n };
  /** Glossary term that explains it. */
  term?: string;
  /** A drill that works on it. */
  drill?: string;
}

export const CHECKS: Record<CheckId, Lines> = {
  knees: {
    name: { he: 'כיפוף ברכיים', en: 'Knee bend' },
    good: { he: 'הברכיים כפופות, בערך {{v}} מעלות. זה מאפשר לזוז מהר לכל צד.', en: 'The knees are bent, about {{v}} degrees. That lets you move fast to either side.' },
    low: { saw: { he: 'הברכיים כפופות מאוד, בערך {{v}} מעלות.', en: 'The knees are bent very deep, about {{v}} degrees.' }, fix: { he: 'לעלות מעט. כיפוף עמוק מדי מעייף ומאט את הצעד הבא.', en: 'Come up a little. Too deep a bend tires the legs and slows the next step.' } },
    high: { saw: { he: 'הרגליים כמעט ישרות: בערך {{v}} מעלות, ורגל ישרה היא 180.', en: 'The legs are almost straight: about {{v}} degrees, and a straight leg is 180.' }, fix: { he: 'לכופף ברכיים כאילו עומדים לשבת על כיסא גבוה, ולהישאר נמוך לאורך כל המכה.', en: 'Bend the knees as if about to sit on a high stool, and stay low through the whole stroke.' } },
    term: 'ready', drill: 'fw_shadow',
  },
  width: {
    name: { he: 'רוחב העמידה', en: 'Stance width' },
    good: { he: 'הרגליים פתוחות מספיק: המרחק ביניהן הוא בערך {{v}}% מאורך הרגל.', en: 'The feet are wide enough: about {{v}}% of a leg’s length apart.' },
    low: { saw: { he: 'הרגליים צמודות: המרחק ביניהן הוא רק בערך {{v}}% מאורך הרגל.', en: 'The feet are close together: only about {{v}}% of a leg’s length apart.' }, fix: { he: 'לפתוח את הרגליים מעט יותר מרוחב הכתפיים, עם המשקל על כריות כפות הרגליים.', en: 'Open the feet a little wider than the shoulders, with the weight on the balls of the feet.' } },
    high: { saw: { he: 'הרגליים רחוקות מאוד זו מזו: בערך {{v}}% מאורך הרגל.', en: 'The feet are very far apart: about {{v}}% of a leg’s length.' }, fix: { he: 'לצמצם מעט. מעמידה רחבה מדי קשה לצאת לצעד הבא.', en: 'Bring them in a little. From too wide a stance the next step is slow.' } },
    term: 'ready', drill: 'fw_shadow',
  },
  lean: {
    name: { he: 'הטיית הגוף קדימה', en: 'Leaning forward' },
    good: { he: 'הגוף נוטה קדימה, בערך {{v}} מעלות. המשקל במקום הנכון.', en: 'The body leans forward, about {{v}} degrees. The weight is in the right place.' },
    low: { saw: { he: 'הגוף זקוף או נשען אחורה (בערך {{v}} מעלות קדימה).', en: 'The body is upright or leaning back (about {{v}} degrees forward).' }, fix: { he: 'להטות את החזה קדימה מהמותניים, עד שהמשקל עובר מהעקבים לקדמת כף הרגל.', en: 'Tip the chest forward from the hips until the weight moves off the heels.' } },
    high: { saw: { he: 'הגוף כפוף מאוד קדימה, בערך {{v}} מעלות.', en: 'The body is bent far forward, about {{v}} degrees.' }, fix: { he: 'להרים את החזה ולרדת מהברכיים במקום מהגב.', en: 'Lift the chest and get low with the knees instead of the back.' } },
    term: 'ready', drill: 'fw_shadow',
  },
  rotation: {
    name: { he: 'סיבוב הגוף', en: 'Body rotation' },
    good: { he: 'הכתפיים מסתובבות עם המכה, בערך {{v}} מעלות. הכוח מגיע מהגוף ולא רק מהיד.', en: 'The shoulders turn with the stroke, about {{v}} degrees. The power comes from the body, not just the arm.' },
    low: { saw: { he: 'הכתפיים כמעט לא מסתובבות: בערך {{v}} מעלות. היד עושה את כל העבודה.', en: 'The shoulders hardly turn: about {{v}} degrees. The arm does all the work.' }, fix: { he: 'בהכנה לסובב את המותניים והכתף של המחבט אחורה, ובמכה לסובב אותן קדימה יחד עם היד.', en: 'On the backswing turn the hips and the racket shoulder back, then turn them forward together with the arm.' } },
    drill: 'fw_shadow_fh_bh',
  },
  freeHand: {
    name: { he: 'היד החופשית', en: 'Free hand' },
    good: { he: 'היד בלי המחבט מורמת ועוזרת לשמור על שיווי משקל.', en: 'The hand without the racket is up and helps your balance.' },
    low: { saw: { he: 'היד בלי המחבט תלויה למטה.', en: 'The hand without the racket hangs down.' }, fix: { he: 'להחזיק אותה כפופה מול הגוף, בערך בגובה המחבט.', en: 'Keep it bent in front of the body, about as high as the racket.' } },
    drill: 'fw_shadow',
  },
  elbow: {
    name: { he: 'המרפק ברגע הפגיעה', en: 'Elbow at contact' },
    good: { he: 'המרפק כפוף בערך {{v}} מעלות ברגע הפגיעה. מרחק טוב מהכדור.', en: 'The elbow is at about {{v}} degrees at contact. A good distance from the ball.' },
    low: { saw: { he: 'המרפק סגור מאוד ברגע הפגיעה: בערך {{v}} מעלות. הכדור קרוב מדי לגוף.', en: 'The elbow is very closed at contact: about {{v}} degrees. The ball is too close to the body.' }, fix: { he: 'לזוז צעד קטן כדי לפגוש את הכדור רחוק יותר מהגוף, עם מרווח בין המרפק לצלעות.', en: 'Take a small step so you meet the ball further from the body, with space between elbow and ribs.' } },
    high: { saw: { he: 'היד כמעט ישרה ברגע הפגיעה: בערך {{v}} מעלות.', en: 'The arm is almost straight at contact: about {{v}} degrees.' }, fix: { he: 'להתקרב לכדור עם הרגליים ולפגוע בו ביד כפופה. יד ישרה מאבדת שליטה.', en: 'Get closer with the feet and hit with a bent arm. A straight arm loses control.' } },
    term: 'contact', drill: 'fw_shadow_fh_bh',
  },
  forearm: {
    name: { he: 'פתיחת האמה', en: 'Forearm opening' },
    good: { he: 'האמה נפתחת קדימה בערך {{v}} מעלות. משם מגיעה המהירות בבקהנד.', en: 'The forearm opens forward by about {{v}} degrees. That is where backhand speed comes from.' },
    low: { saw: { he: 'האמה כמעט לא נפתחת: בערך {{v}} מעלות. המכה מגיעה מהכתף.', en: 'The forearm hardly opens: about {{v}} degrees. The stroke comes from the shoulder.' }, fix: { he: 'להשאיר את המרפק מול הגוף, כמעט במקום, ולפתוח את האמה סביבו.', en: 'Keep the elbow in front of the body, almost still, and open the forearm around it.' } },
    drill: 'bh_cross',
  },
  lift: {
    name: { he: 'כיוון התנועה', en: 'Swing direction' },
    good: { he: 'היד נעה בכיוון הנכון למכה הזאת (זווית של בערך {{v}} מעלות מהאופק).', en: 'The hand travels the right way for this stroke (about {{v}} degrees from level).' },
    low: { saw: { he: 'היד נעה שטוח מדי או כלפי מטה (בערך {{v}} מעלות מהאופק).', en: 'The hand travels too flat or downwards (about {{v}} degrees from level).' }, fix: { he: 'להתחיל נמוך יותר ולסיים גבוה יותר, כדי שהמחבט יבריש את הכדור כלפי מעלה.', en: 'Start lower and finish higher, so the racket brushes up the ball.' } },
    high: { saw: { he: 'היד נעה חזק כלפי מעלה (בערך {{v}} מעלות מהאופק).', en: 'The hand travels steeply upwards (about {{v}} degrees from level).' }, fix: { he: 'להוסיף תנועה קדימה, אל השולחן, ולא רק למעלה.', en: 'Add movement forward, towards the table, not just up.' } },
    term: 'brush', drill: 'ts_basic',
  },
  size: {
    name: { he: 'גודל התנועה', en: 'Swing size' },
    good: { he: 'גודל התנועה מתאים: היד עוברת בערך {{v}} ס״מ.', en: 'The swing is the right size: the hand travels about {{v}} cm.' },
    low: { saw: { he: 'התנועה קטנה: היד עוברת רק בערך {{v}} ס״מ.', en: 'The swing is small: the hand travels only about {{v}} cm.' }, fix: { he: 'להתחיל את היד מוקדם יותר, ליד הירך, ולהמשיך אותה קדימה אחרי הפגיעה.', en: 'Start the hand earlier, by the hip, and let it carry on forward after contact.' } },
    high: { saw: { he: 'התנועה גדולה מדי למכה הזאת: בערך {{v}} ס״מ.', en: 'The swing is too big for this stroke: about {{v}} cm.' }, fix: { he: 'לוותר על ההכנה אחורה. המחבט כבר מול הגוף, ורק מלווה את הכדור קדימה.', en: 'Drop the backswing. The racket is already in front of the body and only guides the ball forward.' } },
    drill: 'fw_shadow_fh_bh',
  },
  finish: {
    name: { he: 'סיום המכה', en: 'Finish' },
    good: { he: 'המכה מסתיימת גבוה, ליד הכתף או מעליה.', en: 'The stroke finishes high, by the shoulder or above it.' },
    low: { saw: { he: 'היד עוצרת נמוך, רחוק מתחת לכתף.', en: 'The hand stops low, well below the shoulder.' }, fix: { he: 'להמשיך את היד אחרי הפגיעה עד שהמחבט מול המצח, ורק אז לחזור לעמדה.', en: 'Carry the hand on after contact until the racket is in front of the forehead, then go back to ready.' } },
    drill: 'fw_shadow_fh_bh',
  },
  toss: {
    name: { he: 'הרמת הכדור', en: 'Ball toss' },
    good: { he: 'היד עם הכדור עולה בערך {{v}} ס״מ ומרימה אותו היטב.', en: 'The ball hand rises about {{v}} cm and lifts the ball well.' },
    low: { saw: { he: 'היד עם הכדור כמעט לא עולה: בערך {{v}} ס״מ.', en: 'The ball hand hardly rises: about {{v}} cm.' }, fix: { he: 'להרים את הכדור מכף יד פתוחה. לפי החוקים הוא צריך לעלות לפחות 16 ס״מ מעל היד.', en: 'Throw the ball up from an open palm. By the rules it must rise at least 16 cm above the hand.' } },
    term: 'toss', drill: 'sv_short',
  },
  contactHeight: {
    name: { he: 'גובה הפגיעה בהגשה', en: 'Serve contact height' },
    good: { he: 'פוגעים בכדור נמוך, הרבה מתחת לכתף. כך ההגשה נשארת נמוכה.', en: 'You hit the ball low, well below the shoulder. That keeps the serve low.' },
    high: { saw: { he: 'פוגעים בכדור גבוה, קרוב לגובה הכתף.', en: 'You hit the ball high, close to shoulder height.' }, fix: { he: 'לחכות שהכדור ירד כמעט לגובה הרשת, ורק אז לפגוע.', en: 'Wait until the ball drops almost to net height, then hit.' } },
    drill: 'sv_short',
  },
  consistency: {
    name: { he: 'אותה תנועה בכל פעם', en: 'Same stroke every time' },
    good: { he: 'המכות דומות מאוד זו לזו: הפרש של בערך {{v}} ס״מ בנקודת הפגיעה.', en: 'The strokes are very alike: about {{v}} cm apart at contact.' },
    high: { saw: { he: 'כל מכה יוצאת אחרת: הפרש של בערך {{v}} ס״מ בנקודת הפגיעה.', en: 'Every stroke comes out differently: about {{v}} cm apart at contact.' }, fix: { he: 'להאט, ולחזור על אותה תנועה בדיוק 20 פעם לפני שמגבירים קצב.', en: 'Slow down and repeat exactly the same swing 20 times before speeding up.' } },
    drill: 'fw_shadow_fh_bh',
  },
};

/** Strokes where going down or flat is right, so the usual advice would be wrong. */
const PUSH_LIFT: Pick<Lines, 'low' | 'high'> = {
  low: { saw: { he: 'היד יורדת כמעט ישר למטה (בערך {{v}} מעלות מהאופק).', en: 'The hand goes almost straight down (about {{v}} degrees from level).' }, fix: { he: 'לשלוח את המחבט קדימה, מתחת לכדור, ולא רק למטה.', en: 'Send the racket forward under the ball, not just down.' } },
  high: { saw: { he: 'היד עולה בפוש (בערך {{v}} מעלות מהאופק), והכדור יוצא גבוה.', en: 'The hand rises in the push (about {{v}} degrees from level), so the ball comes out high.' }, fix: { he: 'לפתוח את המחבט ולהחליק אותו קדימה ומעט למטה, מתחת לכדור.', en: 'Open the racket and slide it forward and slightly down, under the ball.' } },
};

export interface Said {
  name: L10n;
  saw: L10n;
  fix: L10n | null;
}
const fill = (x: L10n, v: number): L10n => ({ he: x.he.replace('{{v}}', String(v)), en: x.en.replace('{{v}}', String(v)) });

/** The words for one check; null when the camera did not see it. */
export function say(check: Check, stroke: Stroke): Said | null {
  if (check.value === null || !check.rating) return null;
  const c = check.id === 'lift' && stroke === 'push' ? { ...CHECKS.lift, ...PUSH_LIFT } : CHECKS[check.id];
  const off = check.side ? c[check.side] : null;
  if (!off) return { name: c.name, saw: fill(c.good, check.value), fix: null };
  return { name: c.name, saw: fill(off.saw, check.value), fix: off.fix };
}

/** Drills for each stroke, from basic to harder. */
const STROKE_DRILLS: Record<Stroke, string[]> = {
  fh_drive: ['fh_cross', 'fw_shadow', 'fh_line'],
  bh_drive: ['bh_cross', 'fw_shadow', 'bh_line'],
  fh_loop: ['ts_basic', 'ts_vs_block', 'ts_loop'],
  bh_loop: ['ts_bh', 'bh_cross', 'bh_fh_mix'],
  serve: ['sv_short', 'sv_target', 'sv_pendulum'],
  push: ['ch_push', 'rc_push', 'ch_short'],
  flick: ['rc_flick', 'rc_push', 'rc_banana'],
  block: ['bl_basic', 'bl_active', 'bl_chop'],
};

/** Up to three drills: the one for the weakest point first, then the stroke's own. */
export function drillsFor(stroke: Stroke, priority: CheckId | null): string[] {
  const own = STROKE_DRILLS[stroke];
  // A drill about topspin does not help someone whose push goes up.
  const first = priority && !(priority === 'lift' && !stroke.endsWith('loop')) ? CHECKS[priority].drill : undefined;
  return [...new Set([...(first ? [first] : []), ...own])].slice(0, 3);
}
