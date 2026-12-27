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
    steps: {
      he: [
        'עומדים בצד הפורהנד, צעד אחד מהשולחן, מול שותף שעומד באלכסון.',
        'אחד מתחיל בהגשה פשוטה, ומשם שניכם משחקים דרייב פורהנד באלכסון, מפינה לפינה.',
        'פוגשים את הכדור מול הגוף, מחבט סגור מעט, תנועה קדימה ומעט למעלה.',
        'אחרי כל מכה מחזירים את המחבט לעמדת מוכנות ומחכים לכדור הבא.',
        'כשמגיעים ל-20 כדורים ברצף, מגבירים קצת את הקצב.',
      ],
      en: [
        'Stand on your forehand side, one step from the table, with your partner diagonally opposite.',
        'One of you starts with a simple serve, then both play forehand drives cross-court, corner to corner.',
        'Meet the ball in front of the body, bat slightly closed, moving forward and a little up.',
        'After every stroke bring the bat back to the ready position and wait for the next ball.',
        'Once you reach 20 balls in a row, raise the pace a little.',
      ],
    },
    success: {
      he: 'הכדור עבר את הרשת ונחת בחצי הפורהנד של השותף.',
      en: 'The ball cleared the net and landed in your partner’s forehand half.',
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
    steps: {
      he: [
        'עומדים בצד הבקהנד, צעד אחד מהשולחן, מול שותף שעומד באלכסון.',
        'משחקים דרייב בקהנד באלכסון, מפינת הבקהנד שלך לפינת הבקהנד של השותף.',
        'המחבט מתחיל מול הבטן, המרפק מעט קדימה, והאמה נפתחת לכיוון המטרה.',
        'מחזירים את המחבט למרכז הגוף אחרי כל מכה.',
        'כשמגיעים ל-20 כדורים ברצף, מגבירים קצת את הקצב.',
      ],
      en: [
        'Stand on your backhand side, one step from the table, with your partner diagonally opposite.',
        'Play backhand drives cross-court, from your backhand corner to your partner’s.',
        'The bat starts in front of the stomach, elbow slightly forward, and the forearm opens toward the target.',
        'Bring the bat back to the middle of the body after every stroke.',
        'Once you reach 20 balls in a row, raise the pace a little.',
      ],
    },
    success: {
      he: 'הכדור עבר את הרשת ונחת בחצי הבקהנד של השותף.',
      en: 'The ball cleared the net and landed in your partner’s backhand half.',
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
      he: 'בלי כדור: בכל צפצוף זזים צעד צדדי לכיוון החץ שעל המסך ומבצעים תנועת מכה באוויר.',
      en: 'No ball: on every beep side-step the way the arrow on the screen points and shadow a stroke.',
    },
    steps: {
      he: [
        'עומדים צעד מהשולחן בעמדת מוכנות, או בחדר פנוי עם שני סימונים על הרצפה.',
        'מחכים לצפצוף ומסתכלים על החץ במסך: צעד צדדי לכיוון שהוא מראה.',
        'נוחתים, ומבצעים תנועת פורהנד או בקהנד באוויר, לפי הצד.',
        'חוזרים מיד לאמצע, לעמדת מוכנות.',
        'בין הצפצופים נשארים על כריות כפות הרגליים, מוכנים לזוז.',
      ],
      en: [
        'Stand one step from the table in the ready position, or in a free room with two marks on the floor.',
        'Wait for the beep and look at the arrow on the screen: side step the way it points.',
        'Land and play a forehand or backhand motion in the air, depending on the side.',
        'Return to the middle at once, in the ready position.',
        'Between beeps stay on the balls of your feet, ready to move.',
      ],
    },
    success: {
      he: 'צעד, תנועה מלאה וחזרה לאמצע לפני הצפצוף הבא.',
      en: 'Step, full stroke and back to the middle before the next beep.',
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
    steps: {
      he: [
        'עומדים צעד מהשולחן בעמדת מוכנות.',
        'בצפצוף ראשון: רגל המחבט נכנסת מתחת לשולחן, והיד עושה תנועת פוש כאילו הגיע כדור קצר.',
        'בצפצוף שני: דוחפים מאותה רגל ויוצאים צעד גדול אחורה, כאילו הגיע כדור ארוך.',
        'נשארים נמוכים בכניסה וביציאה. הראש לא עולה ויורד.',
        'עם שותף: הוא שולח כדור קצר אחד ואז כדור ארוך אחד.',
      ],
      en: [
        'Stand one step from the table in the ready position.',
        'First beep: the playing-side foot goes under the table and the hand plays a push motion, as if a short ball came.',
        'Second beep: push off that foot and take a big step back, as if a long ball came.',
        'Stay low going in and coming out. Your head does not bob up and down.',
        'With a partner: they send one short ball, then one long ball.',
      ],
    },
    success: {
      he: 'כניסה ויציאה מלאות, בלי לאבד שיווי משקל.',
      en: 'A full step in and out without losing balance.',
    },
    tips: {
      he: ['רגל המחבט נכנסת מתחת לשולחן', 'צעד יציאה מהיר אחרי כל כדור קצר', 'תנועות מתפרצות, מנוחה בין צפצופים'],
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
    name: { he: 'הגשה קצרה עם בקספין', en: 'Short backspin serve' },
    description: {
      he: 'הגשה קצרה עם בקספין שאמורה לקפוץ פעמיים בצד היריב. מסמנים הצלחה רק אם קפצה פעמיים.',
      en: 'A short backspin serve that should bounce twice on the opponent’s side. Count it as a success only if it bounces twice.',
    },
    steps: {
      he: [
        'עומדים מאחורי קו הסוף, ליד פינת הבקהנד, עם כדור על כף יד פתוחה.',
        'מקפיצים את הכדור ישר למעלה, 16 ס״מ לפחות, ופוגעים בו כשהוא יורד.',
        'המחבט פתוח ועובר מתחת לכדור במגע דק, כמו גירוד. כך נוצר בקספין.',
        'הקפיצה הראשונה קרובה לרשת בצד שלך, והשנייה והשלישית כבר בצד השני.',
        'אם אין שותף, נותנים לכדור להמשיך וסופרים כמה פעמים הוא קפץ.',
      ],
      en: [
        'Stand behind the end line near your backhand corner with the ball on an open palm.',
        'Toss the ball straight up, at least 16 cm, and hit it on the way down.',
        'The open bat passes under the ball with a thin contact, like a scrape. That makes the backspin.',
        'The first bounce is close to the net on your side, the second and third are already on the other side.',
        'Without a partner, let the ball run and count how many times it bounced.',
      ],
    },
    success: {
      he: 'הכדור קפץ פעמיים בצד השני לפני שיצא מהשולחן.',
      en: 'The ball bounced twice on the other side before leaving the table.',
    },
    tips: {
      he: ['קפיצה ראשונה קרוב לרשת בצד שלך', 'מגע עדין מתחת לכדור: "גירוד", לא מכה', 'הקפצה של 16 ס״מ לפחות מכף יד פתוחה'],
      en: ['First bounce close to the net on your side', 'Brush under the ball: don’t hit it', 'Toss at least 16 cm from an open palm'],
    },
    mistakes: {
      he: ['קפיצה ראשונה רחוקה מדי', 'מכה חזקה שמבטלת את הספין', 'הקפצה לא חוקית'],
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
    steps: {
      he: [
        'מניחים שלוש מטרות ליד קו הסוף בצד השני: בפורהנד, באמצע ובבקהנד.',
        'בוחרים מטרה לפני שמקפיצים את הכדור, לא אחרי.',
        'מגישים 5 הגשות למטרה הראשונה, 5 לשנייה ו-5 לשלישית, ואז חוזרים על הסבב.',
        'אותה תנועה בכל הגשה. רק הכיוון של המחבט ברגע המגע משתנה.',
        'קל מדי? מקטינים את המטרות.',
      ],
      en: [
        'Place three targets near the far end line: forehand, middle and backhand.',
        'Choose the target before you toss the ball, not after.',
        'Serve 5 at the first target, 5 at the second and 5 at the third, then repeat the round.',
        'Same motion on every serve. Only the bat’s direction at contact changes.',
        'Too easy? Shrink the targets.',
      ],
    },
    success: {
      he: 'הכדור פגע במטרה שנבחרה מראש או נחת צמוד אליה.',
      en: 'The ball hit the target you chose in advance or landed right next to it.',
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
    name: { he: 'קבלה בפוש קצר', en: 'Short push receive' },
    description: {
      he: 'החזרת הגשה קצרה בפוש קצר ונמוך, כך שליריב קשה לפתוח בהתקפה.',
      en: 'Return a short serve with a short, low push so your opponent cannot open the attack.',
    },
    steps: {
      he: [
        'השותף מגיש הגשה קצרה עם בקספין לאמצע.',
        'רגל המחבט נכנסת צעד אחד מתחת לשולחן, והגוף מתקרב לכדור.',
        'פותחים את המחבט, פוגשים את הכדור מוקדם ומשחקים פוש קצר מתחתיו.',
        'מכוונים לבקהנד של השותף, נמוך מעל הרשת.',
        'יוצאים צעד אחורה לעמדת מוכנות, והשותף מגיש שוב.',
      ],
      en: [
        'Your partner serves short with backspin to the middle.',
        'The playing-side foot steps under the table and the body gets close to the ball.',
        'Open the bat, take the ball early and play a short push under it.',
        'Aim at your partner’s backhand, low over the net.',
        'Step back out to the ready position and your partner serves again.',
      ],
    },
    success: {
      he: 'הפוש עבר נמוך מעל הרשת, והשותף לא יכול היה לתקוף אותו בקלות.',
      en: 'The push passed low over the net and your partner could not attack it easily.',
    },
    tips: {
      he: ['רגל המחבט נכנסת מתחת לשולחן', 'מחבט פתוח, פגיעה מוקדמת', 'תנועה קצרה: שליטה, לא כוח'],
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
    name: { he: 'ראלי פושים באלכסון', en: 'Cross-court push rally' },
    description: {
      he: 'החלפת פושים רציפה באלכסון. המטרה: כדור נמוך עם בקספין.',
      en: 'Continuous cross-court push rally. Aim for a low ball with heavy backspin.',
    },
    steps: {
      he: [
        'עומדים קרוב לשולחן, בקהנד מול בקהנד באלכסון.',
        'אחד מתחיל בהגשה פשוטה עם בקספין, ומשם שניכם משחקים פוש.',
        'המחבט פתוח ועובר מתחת לכדור, בתנועה קצרה קדימה ומעט למטה.',
        'פוגשים את הכדור מוקדם, ושומרים אותו נמוך מעל הרשת.',
        'לא מרימים את המחבט בסוף. המטרה היא רצף של 20 פושים.',
      ],
      en: [
        'Stand close to the table, backhand to backhand on the diagonal.',
        'One of you starts with a simple backspin serve, then both play pushes.',
        'The open bat passes under the ball in a short motion forward and slightly down.',
        'Take the ball early and keep it low over the net.',
        'Do not lift the bat at the end. The goal is a run of 20 pushes.',
      ],
    },
    success: {
      he: 'הפוש עבר נמוך מעל הרשת ונחת בצד הבקהנד של השותף.',
      en: 'The push passed low over the net and landed on your partner’s backhand side.',
    },
    tips: {
      he: ['מחבט פתוח, תנועה קדימה ומטה', 'פגיעה מוקדמת אחרי הקפיצה', 'כדור נמוך מעל הרשת'],
      en: ['Open bat, move forward and down', 'Take the ball early after the bounce', 'Keep it low over the net'],
    },
    mistakes: {
      he: ['פוש גבוה שקל לתקוף', 'תנועה לאחור במקום קדימה'],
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
    steps: {
      he: [
        'השותף משחק טופספין לבקהנד שלך, באלכסון ובקצב קבוע.',
        'עומדים קרוב לשולחן, מחבט מול הבטן וסגור מעט.',
        'פוגשים את הכדור מיד אחרי הקפיצה. המחבט עוצר מולו כמעט בלי תנועה.',
        'היד רפויה: הכדור חוזר מהמהירות שלו.',
        'מכוונים לבקהנד של השותף, תמיד לאותה נקודה, כדי שיוכל להמשיך.',
      ],
      en: [
        'Your partner plays topspin to your backhand, cross-court and at a steady pace.',
        'Stand close to the table with the bat in front of the stomach, slightly closed.',
        'Meet the ball right after the bounce. The bat stops in front of it with almost no motion.',
        'Relaxed hand: the ball goes back with its own speed.',
        'Aim at your partner’s backhand, always the same spot, so they can continue.',
      ],
    },
    success: {
      he: 'הבלוק נחת בנקודה הקבועה, והשותף יכול היה להמשיך לתקוף.',
      en: 'The block landed on the fixed spot and your partner could keep attacking.',
    },
    tips: {
      he: ['זווית מחבט סגורה מעט', 'פגיעה מיד אחרי הקפיצה', 'סופגים את הכוח: תנועה קצרה מאוד'],
      en: ['Slightly closed bat angle', 'Contact right after the bounce', 'Absorb the pace: tiny movement'],
    },
    mistakes: {
      he: ['זווית פתוחה: הכדור עף', '"מכה" במקום בלוק'],
      en: ['Open angle sends the ball long', 'Hitting instead of blocking'],
    },
  },
  {
    id: 'ts_basic', category: 'ts', level: 1, durationSec: 300, modes: ['partner', 'robot'], premium: false,
    harderId: 'ts_vs_block',
    name: { he: 'טופספין על בקספין', en: 'Topspin against backspin' },
    description: {
      he: 'השותף שולח פוש ארוך עם בקספין, ופותחים בטופספין עם הרבה ספין.',
      en: 'Your partner feeds a long backspin ball and you open with a spinny topspin.',
    },
    steps: {
      he: [
        'השותף שולח פוש ארוך עם בקספין לפורהנד שלך, תמיד לאותו מקום.',
        'מתחילים נמוך: ברכיים כפופות, הגוף מסתובב לאחור, והמחבט מתחת לגובה הכדור.',
        'מברישים את הכדור מלמטה למעלה וקדימה. המותניים מתחילים את התנועה והיד מסיימת.',
        'מכוונים לבקהנד של השותף, בערך ב-60% כוח.',
        'הנקודה נגמרת. חוזרים לעמדת מוכנות, והשותף שולח כדור חדש. הכדור נופל ברשת? מרימים יותר.',
      ],
      en: [
        'Your partner sends a long push with backspin to your forehand, always to the same place.',
        'Start low: knees bent, body turned back, bat below the height of the ball.',
        'Brush the ball from low to high and forward. The hips start the motion and the arm finishes it.',
        'Aim at your partner’s backhand at about 60% power.',
        'The point ends. Return to the ready position and your partner feeds a new ball. Ball in the net? Lift more.',
      ],
    },
    success: {
      he: 'הכדור עבר בקשת מעל הרשת, נחת וקפץ קדימה.',
      en: 'The ball cleared the net in an arc, landed and kicked forward.',
    },
    tips: {
      he: ['מורידים את המחבט מתחת לכדור', 'תנועה מלמטה למעלה, "מברשת" על הכדור', 'המשקל עובר מהרגל האחורית לקדמית'],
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
