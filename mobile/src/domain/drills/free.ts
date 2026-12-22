import type { Drill, Plan } from '../types';

/**
 * The 10 free drills. These ship inside the app bundle so the free tier works
 * fully offline and without an account. Premium drills live in Supabase
 * (see supabase/seed/drills.premium.json) and are protected by row-level security.
 */
export const FREE_DRILLS: Drill[] = [
  {
    id: 'fh_cross', category: 'fh', level: 1, durationSec: 300, modes: ['partner', 'robot'], premium: false,
    harderId: 'fh_line',
    name: { he: 'פורהנד באלכסון', en: 'Cross-court forehand' },
    description: {
      he: 'החלפת פורהנד רציפה באלכסון בקצב בינוני. המטרה: יציבות ושליטה, לא מהירות.',
      en: 'Continuous cross-court forehand rally at a medium pace. The goal is consistency and control, not speed.',
    },
    tips: {
      he: ['סיבוב מותניים וכתפיים: הכוח מגיע מהגוף', 'פגיעה מול הגוף, בנקודה הגבוהה של הקפיצה', 'סיום התנועה עם המחבט מול המצח', 'חזרה מיידית לעמדת מוכנות'],
      en: ['Rotate hips and shoulders: power comes from the body', 'Contact in front of the body at the top of the bounce', 'Finish with the bat in front of your forehead', 'Return to the ready position immediately'],
    },
    mistakes: {
      he: ['מרפק צמוד מדי לגוף', 'משקל על העקבים', 'תנועה ארוכה מדי שגורמת לאיחור'],
      en: ['Elbow glued to the body', 'Weight on the heels', 'Swing too long, so you are late for the next ball'],
    },
  },
  {
    id: 'bh_cross', category: 'bh', level: 1, durationSec: 300, modes: ['partner', 'robot'], premium: false,
    harderId: 'bh_line',
    name: { he: 'בקהנד באלכסון', en: 'Cross-court backhand' },
    description: {
      he: 'החלפת בקהנד רציפה באלכסון בקצב קבוע. הבסיס לכל משחק הבקהנד.',
      en: 'Steady cross-court backhand rally. The foundation of your whole backhand game.',
    },
    tips: {
      he: ['מרפק מעט קדימה מהגוף', 'פגיעה מול מרכז הגוף', 'תנועה קצרה מהאמה, סיום לכיוון המטרה'],
      en: ['Elbow slightly in front of the body', 'Contact in front of your centre line', 'Short forearm stroke, finish toward the target'],
    },
    mistakes: {
      he: ['מרפק נעול שמגביל תנועה', 'פגיעה בצד הגוף', 'זווית מחבט פתוחה מדי'],
      en: ['Locked elbow limits the stroke', 'Contact beside the body', 'Bat angle too open'],
    },
  },
  {
    id: 'fw_shadow', category: 'fw', level: 1, durationSec: 180, modes: ['solo'], rhythm: true, premium: false,
    harderId: 'fw_react',
    name: { he: 'צל: צעדים צדדיים לצפצוף', en: 'Shadow side-steps to the beep' },
    description: {
      he: 'בלי כדור: בכל צפצוף זזים צעד צדדי לכיוון החץ (צפצוף גבוה = ימינה, נמוך = שמאלה) ומבצעים תנועת מכה.',
      en: 'No ball: on every beep side-step toward the arrow (high beep = right, low beep = left) and shadow a stroke.',
    },
    tips: {
      he: ['ברכיים כפופות, משקל על כריות כף הרגל', 'צעדים קטנים בלי להצליב רגליים', 'שומרים על גובה גוף קבוע'],
      en: ['Knees bent, weight on the balls of your feet', 'Small steps, never cross your feet', 'Keep your body height constant'],
    },
    mistakes: {
      he: ['עמידה זקופה', 'רגליים צמודות מדי', 'תנועת יד בלי רגליים'],
      en: ['Standing upright', 'Feet too close together', 'Arm moves, feet do not'],
    },
  },
  {
    id: 'fw_inout', category: 'fw', level: 1, durationSec: 180, modes: ['solo', 'partner'], rhythm: true, premium: false,
    harderId: 'fw_falkenberg',
    name: { he: 'כניסה ויציאה מהשולחן', en: 'In and out of the table' },
    description: {
      he: 'בכל צפצוף: צעד פנימה לכדור קצר, ובצפצוף הבא צעד החוצה לכדור ארוך. אפשר בצל או עם שותף.',
      en: 'On each beep step in for a short ball, on the next beep step out for a long ball. Shadow it or play with a partner.',
    },
    tips: {
      he: ['רגל המכה נכנסת מתחת לשולחן', 'צעד יציאה מהיר אחרי כל כדור קצר', 'תנועות מתפרצות, מנוחה בין צפצופים'],
      en: ['Your playing-side foot goes under the table', 'Step back out fast after every short ball', 'Explode on the beep, relax between beeps'],
    },
    mistakes: {
      he: ['נשארים קרוב לשולחן', 'נכנסים בשתי הרגליים', 'איבוד איזון קדימה'],
      en: ['Staying close to the table', 'Stepping in with both feet', 'Losing balance forward'],
    },
  },
  {
    id: 'sv_short', category: 'sv', level: 1, durationSec: 360, reps: 30, modes: ['solo', 'partner', 'robot'], premium: false,
    harderId: 'sv_pendulum',
    name: { he: 'הגשה קצרה עם חיתוך', en: 'Short backspin serve' },
    description: {
      he: 'הגשה קצרה עם סיבוב אחורי שאמורה לקפוץ פעמיים בצד היריב. מסמנים הצלחה רק אם קפצה פעמיים.',
      en: 'A short backspin serve that should bounce twice on the opponent’s side. Count it as a success only if it bounces twice.',
    },
    tips: {
      he: ['קפיצה ראשונה קרוב לרשת בצד שלך', 'מגע עדין מתחת לכדור: "גירוד", לא מכה', 'זריקה של 16 ס״מ לפחות מכף יד פתוחה'],
      en: ['First bounce close to the net on your side', 'Brush under the ball: don’t hit it', 'Toss at least 16 cm from an open palm'],
    },
    mistakes: {
      he: ['קפיצה ראשונה רחוקה מדי', 'מכה חזקה שמבטלת את הסיבוב', 'זריקה לא חוקית'],
      en: ['First bounce too deep', 'Hitting too hard kills the spin', 'Illegal toss'],
    },
  },
  {
    id: 'sv_target', category: 'sv', level: 1, durationSec: 300, reps: 30, modes: ['solo'], premium: false,
    harderId: 'sv_long',
    name: { he: 'הגשה למטרות', en: 'Target serving' },
    description: {
      he: 'מניחים מטרות על השולחן (כוס, מגבת, דף) ומגישים אליהן. הצלחה = פגיעה במטרה.',
      en: 'Place targets on the table (a cup, a towel, a sheet of paper) and serve at them. Success = hitting the target.',
    },
    tips: {
      he: ['מתחילים עם מטרה גדולה ומקטינים בהדרגה', 'מחליפים אזור כל 5 הגשות', 'משנים רק את המגע, לא את כל התנועה'],
      en: ['Start with a big target and shrink it', 'Change zone every 5 serves', 'Change only the contact, not the whole motion'],
    },
    mistakes: {
      he: ['מהירות על חשבון דיוק', 'תנועה שונה לכל מטרה'],
      en: ['Speed at the expense of accuracy', 'A different motion for every target'],
    },
  },
  {
    id: 'rc_push', category: 'rc', level: 1, durationSec: 300, modes: ['partner', 'robot'], premium: false,
    harderId: 'rc_flick',
    name: { he: 'קבלה בחיתוך קצר', en: 'Short push receive' },
    description: {
      he: 'החזרת הגשה קצרה בדחיפה קצרה ונמוכה, כך שליריב קשה לפתוח בהתקפה.',
      en: 'Return a short serve with a short, low push so your opponent cannot open the attack.',
    },
    tips: {
      he: ['רגל המכה נכנסת מתחת לשולחן', 'מחבט פתוח, פגיעה מוקדמת', 'תנועה קצרה: שליטה, לא כוח'],
      en: ['Playing-side foot under the table', 'Open bat, take the ball early', 'Short motion: control, not power'],
    },
    mistakes: {
      he: ['קבלה גבוהה מדי', 'פגיעה מאוחרת: הכדור יוצא ארוך', 'לא חוזרים לעמדה'],
      en: ['Return too high', 'Late contact makes the ball go long', 'Not recovering to the ready position'],
    },
  },
  {
    id: 'ch_push', category: 'ch', level: 1, durationSec: 240, modes: ['partner', 'robot'], premium: false,
    harderId: 'ch_short',
    name: { he: 'חיתוך רציף באלכסון', en: 'Cross-court push rally' },
    description: {
      he: 'החלפת חיתוך רציפה באלכסון. המטרה: כדור נמוך עם סיבוב אחורי.',
      en: 'Continuous cross-court push rally. Aim for a low ball with heavy backspin.',
    },
    tips: {
      he: ['מחבט פתוח, תנועה קדימה ומטה', 'פגיעה מוקדמת אחרי הקפיצה', 'כדור נמוך מעל הרשת'],
      en: ['Open bat, move forward and down', 'Take the ball early after the bounce', 'Keep it low over the net'],
    },
    mistakes: {
      he: ['חיתוך גבוה שקל להתקיף', 'תנועה לאחור במקום קדימה'],
      en: ['High push that is easy to attack', 'Pulling back instead of moving forward'],
    },
  },
  {
    id: 'bl_basic', category: 'bl', level: 1, durationSec: 240, modes: ['partner', 'robot'], premium: false,
    harderId: 'bl_active',
    name: { he: 'בלוק מול טופספין', en: 'Block against topspin' },
    description: {
      he: 'בלוק קרוב לשולחן מול טופספין של השותף או המכונה. העיקר: יציבות וזווית נכונה.',
      en: 'Close-to-table block against your partner’s or robot’s topspin. Stability and the right bat angle are everything.',
    },
    tips: {
      he: ['זווית מחבט סגורה מעט', 'פגיעה מיד אחרי הקפיצה', 'סופגים את הכוח: תנועה קצרה מאוד'],
      en: ['Slightly closed bat angle', 'Contact right after the bounce', 'Absorb the pace: tiny movement'],
    },
    mistakes: {
      he: ['זווית פתוחה: הכדור עף', '"מכה" במקום חסימה'],
      en: ['Open angle sends the ball long', 'Hitting instead of blocking'],
    },
  },
  {
    id: 'ts_basic', category: 'ts', level: 1, durationSec: 300, modes: ['partner', 'robot'], premium: false,
    harderId: 'ts_vs_block',
    name: { he: 'טופספין על חיתוך', en: 'Topspin against backspin' },
    description: {
      he: 'השותף שולח כדור ארוך עם חיתוך, ופותחים בטופספין עם הרבה סיבוב.',
      en: 'Your partner feeds a long backspin ball and you open with a spinny topspin.',
    },
    tips: {
      he: ['מורידים את המחבט מתחת לכדור', 'תנועה מלמטה למעלה, "מברשת" על הכדור', 'העבר משקל מהרגל האחורית לקדמית'],
      en: ['Drop the bat below the ball', 'Brush up and forward', 'Transfer weight from back foot to front foot'],
    },
    mistakes: {
      he: ['תנועה קדימה בלבד: כדור לרשת', 'פגיעה מאוחרת מדי'],
      en: ['Only moving forward puts the ball in the net', 'Contact too late'],
    },
  },
];

/** Ready-made plans available on the free tier (built only from free drills). */
export const FREE_PLANS: Plan[] = [
  {
    id: 'free_basics20', source: 'free',
    name: { he: 'יסודות ב-20 דקות', en: '20-minute fundamentals' },
    items: [
      { drillId: 'fw_shadow', sec: 120, reps: 0, restSec: 20 },
      { drillId: 'fh_cross', sec: 240, reps: 0, restSec: 30 },
      { drillId: 'bh_cross', sec: 240, reps: 0, restSec: 30 },
      { drillId: 'ch_push', sec: 180, reps: 0, restSec: 30 },
      { drillId: 'sv_short', sec: 240, reps: 30, restSec: 0 },
    ],
  },
  {
    id: 'free_solo', source: 'free',
    name: { he: 'אימון לבד: רגליים והגשות', en: 'Solo: footwork & serves' },
    items: [
      { drillId: 'fw_shadow', sec: 180, reps: 0, restSec: 30 },
      { drillId: 'fw_inout', sec: 180, reps: 0, restSec: 30 },
      { drillId: 'sv_target', sec: 300, reps: 30, restSec: 30 },
      { drillId: 'sv_short', sec: 300, reps: 30, restSec: 0 },
    ],
  },
];
