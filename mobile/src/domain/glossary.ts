/**
 * The table-tennis glossary: every term the drills use, explained in plain words.
 * Free for everyone and bundled with the app, so a word in a drill can always be opened.
 *
 * `words` are the forms that src/domain/terms.ts looks for inside texts (Hebrew prefix
 * letters are handled there). `also` are other names players use; they are searchable but
 * not linked, because some of them mean something else in a normal sentence.
 */
import { B, F, M, WF, footwork, me, oB, oE, oF, oM, op, point, rally, type AnimSpec } from './drills/anim';
import type { Bilingual, BilingualList } from './types';

export type TermGroup = 'basics' | 'strokes' | 'spin' | 'serve' | 'move' | 'gear';
export const TERM_GROUPS: TermGroup[] = ['basics', 'strokes', 'spin', 'serve', 'move', 'gear'];

export interface Term {
  id: string;
  group: TermGroup;
  name: Bilingual;
  also?: BilingualList;
  words: BilingualList;
  /** What it is, in one or two plain sentences. */
  short: Bilingual;
  /** How to do it, step by step. */
  how?: BilingualList;
  when?: Bilingual;
  mistake?: Bilingual;
  demo?: AnimSpec;
  related: string[];
}

export const TERMS: Term[] = [
  // --- Basics --------------------------------------------------------------------
  {
    id: 'forehand', group: 'basics',
    name: { he: 'פורהנד', en: 'Forehand' },
    also: { he: ['FH', 'כף יד'], en: ['FH'] },
    words: { he: ['פורהנד'], en: ['forehand', 'forehands'] },
    short: {
      he: 'מכה בצד של יד המחבט, כשכף היד פונה אל הכדור. אצל מי שמחזיק את המחבט ביד ימין זה הצד הימני.',
      en: 'A stroke on the side of your playing hand, with the palm facing the ball. For a right-hander that is the right side.',
    },
    how: {
      he: ['עומדים עם רגל המחבט מעט מאחור, ברכיים כפופות.', 'מסובבים את המותניים והכתפיים לאחור, והמחבט הולך איתם.', 'פוגשים את הכדור לפני הגוף ומסיימים עם המחבט מול המצח.'],
      en: ['Stand with the playing-side foot slightly back and the knees bent.', 'Turn hips and shoulders back and let the bat go with them.', 'Meet the ball in front of the body and finish with the bat in front of the forehead.'],
    },
    when: { he: 'כשהכדור מגיע לצד של יד המחבט, או כשיש זמן לזוז ולתקוף בכוח.', en: 'When the ball comes to your playing-hand side, or when there is time to move and attack with power.' },
    mistake: { he: 'מכה רק עם היד, בלי סיבוב של הגוף.', en: 'Hitting with the arm only, without turning the body.' },
    demo: rally([me(oF, 'drive'), op(F, 'drive')]),
    related: ['backhand', 'drive', 'topspin', 'cross'],
  },
  {
    id: 'backhand', group: 'basics',
    name: { he: 'בקהנד', en: 'Backhand' },
    also: { he: ['BH', 'גב היד'], en: ['BH'] },
    words: { he: ['בקהנד'], en: ['backhand', 'backhands'] },
    short: {
      he: 'מכה בצד ההפוך ליד המחבט, כשגב היד פונה אל הכדור. פוגעים מול הבטן.',
      en: 'A stroke on the side opposite your playing hand, with the back of the hand facing the ball. Contact is in front of the stomach.',
    },
    how: {
      he: ['עומדים מול השולחן, רגליים כמעט מקבילות.', 'המרפק מעט קדימה, והמחבט מתחיל ליד הבטן.', 'האמה נפתחת קדימה, והמחבט מסיים בכיוון המטרה.'],
      en: ['Stand square to the table with the feet almost parallel.', 'Elbow slightly forward, bat starting near the stomach.', 'The forearm opens forward and the bat finishes toward the target.'],
    },
    when: { he: 'כשהכדור מגיע לצד השני, לאמצע הגוף, או מהר מדי בשביל פורהנד.', en: 'When the ball comes to the other side, to the middle of the body, or too fast for a forehand.' },
    mistake: { he: 'פגיעה בצד הגוף במקום מולו.', en: 'Hitting beside the body instead of in front of it.' },
    demo: rally([me(oB, 'drive'), op(B, 'drive')]),
    related: ['forehand', 'drive', 'punch', 'wrist'],
  },
  {
    id: 'ready', group: 'basics',
    name: { he: 'עמדת מוכנות', en: 'Ready position' },
    also: { he: ['עמידת מוצא', 'עמידת משחק'], en: ['stance'] },
    words: { he: ['עמדת מוכנות', 'עמדת המוכנות', 'עמידת משחק'], en: ['ready position', 'ready stance'] },
    short: {
      he: 'העמידה שממנה מתחילים כל מכה ואליה חוזרים אחרי כל מכה.',
      en: 'The stance every stroke starts from and returns to.',
    },
    how: {
      he: ['רגליים רחבות מעט מהכתפיים, ברכיים כפופות.', 'המשקל על כריות כפות הרגליים, לא על העקבים.', 'המחבט מול הגוף, מעל גובה השולחן, במרחק חצי מטר מהשולחן בערך.'],
      en: ['Feet slightly wider than the shoulders, knees bent.', 'Weight on the balls of the feet, not on the heels.', 'Bat in front of the body, above table height, about half a metre from the table.'],
    },
    when: { he: 'לפני כל כדור.', en: 'Before every ball.' },
    mistake: { he: 'להזדקף ולהוריד את היד בין מכה למכה.', en: 'Standing up and dropping the hand between strokes.' },
    related: ['split', 'recovery', 'footwork'],
  },
  {
    id: 'recovery', group: 'basics',
    name: { he: 'חזרה לעמדה', en: 'Recovery' },
    words: { he: ['חזרה לעמדה', 'חוזרים לעמדה'], en: ['recovery', 'recover'] },
    short: {
      he: 'התנועה מיד אחרי המכה, בחזרה למקום שממנו מגיעים לכל השולחן.',
      en: 'The move right after a stroke, back to the place from which you can reach the whole table.',
    },
    how: {
      he: ['מסיימים את המכה ומחזירים את המחבט מול הגוף.', 'דוחפים מהרגל הרחוקה, שני צעדים קטנים.', 'עומדים שוב מוכנים לפני שהשותף פוגע בכדור.'],
      en: ['Finish the stroke and bring the bat back in front of the body.', 'Push off the far foot, two small steps.', 'Be ready again before your partner hits the ball.'],
    },
    mistake: { he: 'להישאר במקום ולהסתכל על המכה.', en: 'Staying put and watching your own shot.' },
    demo: rally([op([WF, B], 'block'), me(oB, 'drive')], { recover: true }),
    related: ['ready', 'split', 'sidestep'],
  },
  {
    id: 'cross', group: 'basics',
    name: { he: 'אלכסון', en: 'Cross-court' },
    also: { he: ['קרוס'], en: ['diagonal'] },
    words: { he: ['באלכסון', 'אלכסון'], en: ['cross-court'] },
    short: {
      he: 'כדור מפינה לפינה הנגדית: מהפורהנד לפורהנד של השותף, או מהבקהנד לבקהנד שלו. זה הכיוון הארוך והבטוח ביותר.',
      en: 'A ball from corner to opposite corner: your forehand to their forehand, or backhand to backhand. It is the longest and safest direction.',
    },
    demo: rally([me(oF, 'drive'), op(F, 'drive')]),
    related: ['line', 'forehand', 'backhand'],
  },
  {
    id: 'line', group: 'basics',
    name: { he: 'קו ישר', en: 'Down the line' },
    also: { he: ['לאורך הקו', 'פאראלל'], en: ['parallel'] },
    words: { he: ['קו ישר', 'לאורך הקו'], en: ['down the line', 'down-the-line'] },
    short: {
      he: 'כדור ישר קדימה, במקביל לקו הצד: מהפורהנד שלך לבקהנד של השותף, או להפך. הדרך קצרה יותר, ולכן זה מהיר ומפתיע וגם קשה יותר.',
      en: 'A ball straight ahead, parallel to the sideline: your forehand to their backhand, or the other way round. The path is shorter, so it is faster and surprising, and also harder.',
    },
    demo: rally([me(oB, 'drive'), op(F, 'block')]),
    related: ['cross', 'forehand', 'backhand'],
  },
  {
    id: 'elbow', group: 'basics',
    name: { he: 'נקודת המעבר (המרפק)', en: 'Crossover point (elbow)' },
    also: { he: ['כדור לגוף', 'המרפק'], en: ['body shot', 'playing elbow'] },
    words: { he: ['נקודת המעבר', 'כדור לגוף'], en: ['crossover point', 'ball to the body'] },
    short: {
      he: 'המקום שבין הפורהנד לבקהנד, ליד המרפק של יד המחבט. שם קשה להחליט באיזו מכה להשתמש, ולכן זו מטרה מצוינת.',
      en: 'The spot between forehand and backhand, next to the elbow of the playing arm. It is hard to choose a stroke there, so it is an excellent target.',
    },
    when: { he: 'מול מי שחזק בשני הצדדים, ובכל הגשה ארוכה.', en: 'Against someone strong on both sides, and on any long serve.' },
    demo: rally([me(oE, 'top'), op(F, 'block')]),
    related: ['forehand', 'backhand', 'long'],
  },
  {
    id: 'rally', group: 'basics',
    name: { he: 'ראלי', en: 'Rally' },
    also: { he: ['חילופי מכות'], en: ['exchange'] },
    words: { he: ['ראלי'], en: ['rally', 'rallies'] },
    short: { he: 'רצף של כדורים הלוך וחזור, עד שמישהו טועה.', en: 'A sequence of balls back and forth until someone misses.' },
    demo: rally([me(oF, 'drive'), op(F, 'drive')]),
    related: ['drive', 'counter'],
  },
  {
    id: 'peak', group: 'basics',
    name: { he: 'שיא הקפיצה', en: 'Top of the bounce' },
    also: { he: ['פגיעה בעלייה', 'פגיעה בירידה'], en: ['on the rise', 'falling ball'] },
    words: { he: ['שיא הקפיצה', 'שיא הקפיצה של הכדור', 'הנקודה הגבוהה של הקפיצה', 'נקודה הגבוהה של הקפיצה'], en: ['top of the bounce'] },
    short: {
      he: 'הרגע שבו הכדור הכי גבוה אחרי שקפץ על השולחן. לפניו פוגעים "בעלייה", מוקדם ומהר. אחריו "בירידה", עם יותר זמן ופחות מהירות.',
      en: 'The moment the ball is highest after bouncing on the table. Before it you hit "on the rise", early and fast. After it you hit "falling", with more time and less speed.',
    },
    related: ['block', 'counter', 'loop'],
  },
  {
    id: 'foot', group: 'basics',
    name: { he: 'רגל המחבט', en: 'Playing-side foot' },
    words: { he: ['רגל המחבט'], en: ['playing-side foot'] },
    short: {
      he: 'הרגל שבצד של יד המחבט. מי שמחזיק את המחבט ביד ימין: רגל ימין. ביד שמאל: רגל שמאל. היא נכנסת מתחת לשולחן בכדורים קצרים, ונמצאת מעט מאחור בפורהנד.',
      en: 'The foot on the side of your playing hand. Bat in the right hand: the right foot. In the left hand: the left foot. It goes under the table for short balls and stays slightly back for the forehand.',
    },
    related: ['footwork', 'ready', 'flick'],
  },

  // --- Strokes -------------------------------------------------------------------
  {
    id: 'drive', group: 'strokes',
    name: { he: 'דרייב', en: 'Drive' },
    also: { he: ['מכת בסיס'], en: ['basic stroke'] },
    words: { he: ['דרייב', 'דרייבים'], en: ['drive', 'drives'] },
    short: {
      he: 'מכת הבסיס של טניס השולחן: תנועה קדימה ומעט למעלה, במגע מלא. הכדור עף ישר ומהיר עם מעט טופספין.',
      en: 'The basic stroke of table tennis: forward and slightly up with full contact. The ball flies straight and fast with a little topspin.',
    },
    how: {
      he: ['הכתפיים מסתובבות מעט לאחור, והמחבט בגובה הכדור.', 'המחבט סגור מעט ונע קדימה ומעט למעלה.', 'פוגשים את הכדור בשיא הקפיצה, מול הגוף.', 'מסיימים בגובה העיניים וחוזרים לעמדת מוכנות.'],
      en: ['The shoulders turn back a little with the bat at ball height.', 'The bat is slightly closed and moves forward and slightly up.', 'Meet the ball at the top of the bounce, in front of the body.', 'Finish at eye level and return to the ready position.'],
    },
    when: { he: 'בחימום, בראלי, ועל כל כדור בגובה נוח בלי הרבה ספין.', en: 'In the warm-up, in rallies, and on any comfortable ball without much spin.' },
    mistake: { he: 'תנועה ארוכה מדי, שגורמת לאיחור לכדור הבא.', en: 'A swing so long that you are late for the next ball.' },
    demo: rally([me(oF, 'drive'), op(F, 'drive')]),
    related: ['forehand', 'backhand', 'counter', 'topspin'],
  },
  {
    id: 'counter', group: 'strokes',
    name: { he: 'קאונטר', en: 'Counter' },
    also: { he: ['התקפת נגד', 'קאונטר טופספין'], en: ['counter-hit', 'counterattack'] },
    words: { he: ['קאונטר', 'קאונטרים'], en: ['counter', 'counters', 'counter-topspin'] },
    short: {
      he: 'התקפה על התקפה. במקום לחסום כדור מהיר, מחזירים אותו בתנועה קצרה ומשתמשים במהירות שלו.',
      en: 'An attack against an attack. Instead of blocking a fast ball you send it back with a short stroke and use its own speed.',
    },
    how: {
      he: ['עומדים קרוב לשולחן, מחבט סגור ומוכן מול הגוף.', 'פוגשים את הכדור מוקדם, בעלייה.', 'תנועה קצרה קדימה, בלי תנופה גדולה.', 'חוזרים מיד, כי הכדור הבא מגיע מהר.'],
      en: ['Stand close to the table with a closed bat ready in front of the body.', 'Meet the ball early, on the rise.', 'A short forward motion without a big swing.', 'Return at once, because the next ball comes fast.'],
    },
    when: { he: 'כשהיריב תוקף ולא רוצים לוותר לו על היוזמה.', en: 'When the opponent attacks and you do not want to give up the initiative.' },
    mistake: { he: 'תנופה ארוכה, שמגיעה אחרי הכדור.', en: 'A long backswing that arrives after the ball.' },
    demo: rally([me(oF, 'counter'), op(F, 'counter')], { tempo: 1.2 }),
    related: ['drive', 'block', 'topspin'],
  },
  {
    id: 'topspin', group: 'strokes',
    name: { he: 'טופספין', en: 'Topspin' },
    also: { he: ['ספין עליון', 'ספין קדמי', 'טופ'], en: ['forward spin'] },
    words: { he: ['טופספין', 'טופספינים'], en: ['topspin', 'topspins'] },
    short: {
      he: 'מכה שמברישה את הכדור מלמטה למעלה וקדימה, וגם שם הספין שהיא יוצרת. הכדור מסתובב קדימה, צולל אל השולחן וקופץ ממנו קדימה מהר.',
      en: 'A stroke that brushes the ball from low to high and forward, and also the name of the spin it makes. The ball rotates forward, dips onto the table and kicks forward off it.',
    },
    how: {
      he: ['יורדים בברכיים, והגוף מסתובב לאחור.', 'המחבט מתחיל מתחת לגובה הכדור, סגור מעט.', 'מברישים את הכדור למעלה וקדימה. התנועה מתחילה מהרגליים ומהמותניים.', 'מסיימים עם המחבט מול המצח, והמשקל על הרגל הקדמית.'],
      en: ['Bend the knees while the body turns back.', 'The bat starts below ball height, slightly closed.', 'Brush the ball up and forward. The motion starts from legs and hips.', 'Finish with the bat in front of the forehead and the weight on the front foot.'],
    },
    when: { he: 'על כל כדור ארוך. מול בקספין מברישים יותר למעלה, ומול בלוק יותר קדימה.', en: 'On any long ball. Against backspin brush more upward, against a block more forward.' },
    mistake: { he: 'תנועה רק קדימה. מול בקספין הכדור נופל ברשת.', en: 'Moving only forward. Against backspin the ball drops into the net.' },
    demo: rally([me(oB, 'top'), op(F, 'block')]),
    related: ['loop', 'brush', 'spin', 'block'],
  },
  {
    id: 'loop', group: 'strokes',
    name: { he: 'לופ', en: 'Loop' },
    also: { he: ['טופספין איטי', 'ספין איטי'], en: ['slow topspin'] },
    words: { he: ['לופ', 'לופים'], en: ['loop', 'loops'] },
    short: {
      he: 'טופספין איטי עם הרבה מאוד ספין. הכדור עובר גבוה מעט מעל הרשת, וקופץ בפתאומיות כשהוא נוגע במחבט של היריב.',
      en: 'A slow topspin with a great deal of spin. The ball passes a little high over the net and jumps suddenly off the opponent’s bat.',
    },
    how: {
      he: ['יורדים נמוך, והמחבט מתחיל מתחת לגובה השולחן.', 'נותנים לכדור לרדת מעט אחרי שיא הקפיצה.', 'מברישים כמעט ישר למעלה, במגע דק ויד מהירה.', 'מכוונים עמוק, ליד קו הסוף.'],
      en: ['Get low and start with the bat below table height.', 'Let the ball drop slightly after the top of the bounce.', 'Brush almost straight up with a thin contact and a fast hand.', 'Aim deep, near the end line.'],
    },
    when: { he: 'מול בקספין כבד, כשקשה להכות חזק.', en: 'Against heavy backspin, when it is hard to hit with power.' },
    mistake: { he: 'מגע מלא במקום מגע דק. הכדור עף ארוך בלי ספין.', en: 'Full contact instead of thin. The ball flies long without spin.' },
    demo: point([op(F, 'chop', { d: 'long' }), me(oB, 'loop')], { oppBack: 0.1 }),
    related: ['topspin', 'brush', 'backspin', 'chop'],
  },
  {
    id: 'block', group: 'strokes',
    name: { he: 'בלוק', en: 'Block' },
    also: { he: ['חסימה'], en: [] },
    words: { he: ['בלוק', 'בלוקים'], en: ['block', 'blocks'] },
    short: {
      he: 'מכת הגנה קרוב לשולחן. המחבט עומד מול טופספין כמעט בלי תנועה, והכדור חוזר מהמהירות של היריב.',
      en: 'A defensive stroke close to the table. The bat stands in front of a topspin with almost no motion, and the ball goes back with the opponent’s own speed.',
    },
    how: {
      he: ['עומדים קרוב לשולחן, מחבט מול הגוף וסגור מעט.', 'פוגשים את הכדור מיד אחרי הקפיצה.', 'האחיזה רפויה, בלי לדחוף ובלי למשוך.', 'הכדור עף ארוך? סוגרים עוד. נופל ברשת? פותחים מעט.'],
      en: ['Stand close to the table with the bat in front of the body, slightly closed.', 'Meet the ball right after the bounce.', 'Keep a loose grip, without pushing and without pulling.', 'Ball flying long? Close more. Dropping into the net? Open a little.'],
    },
    when: { he: 'כשהיריב תוקף בטופספין ואין זמן לתנופה.', en: 'When the opponent attacks with topspin and there is no time to swing.' },
    mistake: { he: 'להכות את הכדור במקום לספוג אותו.', en: 'Hitting the ball instead of absorbing it.' },
    demo: rally([op(B, 'top'), me(oB, 'block')]),
    related: ['activeblock', 'chopblock', 'punch', 'topspin'],
  },
  {
    id: 'activeblock', group: 'strokes',
    name: { he: 'בלוק אקטיבי', en: 'Active block' },
    words: { he: ['בלוק אקטיבי'], en: ['active block', 'active blocks'] },
    short: {
      he: 'בלוק עם תנועה קטנה קדימה ברגע המגע. הכדור חוזר מהר יותר, ואפשר לכוון אותו לפינות.',
      en: 'A block with a small forward motion at contact. The ball goes back faster and can be aimed at the corners.',
    },
    how: {
      he: ['מתחילים כמו בלוק רגיל: קרוב לשולחן, מחבט סגור מעט.', 'ברגע המגע דוחפים את המחבט 10 עד 20 ס״מ קדימה.', 'הכיוון נקבע בפרק כף היד, לא בגוף.'],
      en: ['Start like a normal block: close to the table, bat slightly closed.', 'At contact push the bat 10 to 20 cm forward.', 'The wrist sets the direction, not the body.'],
    },
    when: { he: 'מול טופספין לא חזק מדי, כדי להזיז את התוקף.', en: 'Against a topspin that is not too strong, to move the attacker.' },
    mistake: { he: 'תנופה לאחור לפני המגע.', en: 'A backswing before contact.' },
    demo: rally([op(B, 'top'), me([oF, oB], 'block')]),
    related: ['block', 'punch', 'counter'],
  },
  {
    id: 'chopblock', group: 'strokes',
    name: { he: 'צ׳ופ בלוק', en: 'Chop block' },
    also: { he: ['בלוק חתוך'], en: ['cut block'] },
    words: { he: ['צ׳ופ בלוק'], en: ['chop block', 'chop blocks'] },
    short: {
      he: 'בלוק עם תנועה קצרה למטה. הכדור חוזר נמוך, איטי ועם בקספין, ושובר לתוקף את הקצב.',
      en: 'A block with a short downward motion. The ball goes back low, slow and with backspin, and breaks the attacker’s rhythm.',
    },
    how: {
      he: ['עומדים קרוב לשולחן, והמחבט פתוח מעט יותר מבלוק רגיל.', 'פוגשים את הכדור מיד אחרי הקפיצה.', 'חותכים 5 עד 10 ס״מ למטה, ביד רכה.'],
      en: ['Stand close to the table with the bat slightly more open than in a normal block.', 'Meet the ball right after the bounce.', 'Cut 5 to 10 cm down with a soft hand.'],
    },
    when: { he: 'אחרי כמה בלוקים רגילים, כהפתעה.', en: 'After a few normal blocks, as a surprise.' },
    mistake: { he: 'תנועה ארוכה מדי, שמפילה את הכדור ברשת.', en: 'Too long a motion, which drops the ball into the net.' },
    demo: rally([op(B, 'top'), me(oB, 'block', { d: 'short' })]),
    related: ['block', 'chop', 'backspin'],
  },
  {
    id: 'punch', group: 'strokes',
    name: { he: 'פאנץ׳', en: 'Punch' },
    also: { he: ['מכה שטוחה', 'בקהנד מהיר'], en: ['flat hit'] },
    words: { he: ['פאנץ׳', 'פאנץ׳ בלוק'], en: ['punch', 'punch block'] },
    short: {
      he: 'מכה קצרה, שטוחה ומהירה בבקהנד, כמו אגרוף קצר קדימה. כמעט בלי ספין.',
      en: 'A short, flat, fast backhand, like a short jab forward. Almost no spin.',
    },
    how: {
      he: ['המחבט מול הגוף, סגור מעט, והמרפק קדימה.', 'פוגשים את הכדור מוקדם או בשיא הקפיצה.', 'האמה נפתחת קדימה בחדות, 20 ס״מ בערך.', 'המחבט חוזר מיד מול הגוף.'],
      en: ['Bat in front of the body, slightly closed, elbow forward.', 'Meet the ball early or at the top of the bounce.', 'The forearm opens sharply forward, about 20 cm.', 'The bat comes straight back in front of the body.'],
    },
    when: { he: 'מול כדור איטי לבקהנד, או מול בלוק חלש.', en: 'Against a slow ball to the backhand or a weak block.' },
    mistake: { he: 'להוסיף הברשה. הפאנץ׳ שטוח.', en: 'Adding a brush. A punch is flat.' },
    demo: rally([me(oB, 'punch'), op(B, 'block')]),
    related: ['block', 'backhand', 'drive'],
  },
  {
    id: 'push', group: 'strokes',
    name: { he: 'פוש', en: 'Push' },
    also: { he: ['דחיפה', 'חיתוך קצר', 'צ׳יפ', 'צ׳ופ קרוב לשולחן'], en: ['short cut'] },
    words: {
      he: ['פוש', 'פושים'],
      en: ['pushes', 'pushing', 'a push', 'short push', 'long push', 'fast push', 'low push', 'heavy backspin push', 'angled push', 'push rally', 'push receive', 'push to', 'push long', 'push short', 'push motion', 'push again'],
    },
    short: {
      he: 'מכה קצרה ורכה מעל השולחן, מתחת לכדור, שמחזירה בקספין עם בקספין. יש שחקנים שקוראים גם לזה צ׳ופ. בצ׳ופ עומדים רחוק והתנועה ארוכה, ובפוש עומדים קרוב והתנועה קצרה.',
      en: 'A short, soft stroke over the table and under the ball that returns backspin with backspin. Some players call this a chop too. A chop is long and played far from the table, a push is short and close to it.',
    },
    how: {
      he: ['נכנסים קרוב לכדור. בכדור קצר, רגל המחבט מתחת לשולחן.', 'פותחים את המחבט, כך שהצד הפוגע פונה מעט למעלה.', 'תנועה קצרה קדימה ומעט למטה, מתחת לכדור.', 'פוגשים מוקדם ושומרים את הכדור נמוך מעל הרשת.'],
      en: ['Get close to the ball. On a short ball the playing-side foot goes under the table.', 'Open the bat so the hitting side faces slightly up.', 'A short motion forward and slightly down, under the ball.', 'Take it early and keep the ball low over the net.'],
    },
    when: { he: 'על כדור עם בקספין שקשה לתקוף: הגשה קצרה או פוש של היריב.', en: 'On a backspin ball that is hard to attack: a short serve or the opponent’s push.' },
    mistake: { he: 'להרים את המחבט בסוף. הכדור עולה וקל לתקוף אותו.', en: 'Lifting the bat at the end. The ball rises and is easy to attack.' },
    demo: rally([me(oB, 'push'), op(B, 'push')]),
    related: ['chop', 'drop', 'backspin', 'openbat'],
  },
  {
    id: 'drop', group: 'strokes',
    name: { he: 'דרופ שוט', en: 'Drop shot' },
    also: { he: ['סטופ', 'דרופ', 'עצירה'], en: ['stop', 'touch'] },
    words: { he: ['דרופ שוט'], en: ['drop shot', 'drop shots'] },
    short: {
      he: 'פוש קצר ורך מאוד, שנופל קרוב לרשת וקופץ פעמיים בצד השני. היריב לא יכול לתקוף אותו בכוח.',
      en: 'A very short, soft push that falls near the net and bounces twice on the other side. The opponent cannot attack it hard.',
    },
    how: {
      he: ['נכנסים עם רגל המחבט מתחת לשולחן.', 'נוגעים בכדור מיד אחרי הקפיצה, כמה שיותר מוקדם.', 'היד רפויה והמחבט סופג את הכדור, כאילו תופסים אותו.'],
      en: ['Step under the table with the playing-side foot.', 'Touch the ball right after the bounce, as early as possible.', 'A loose hand and a bat that absorbs the ball, as if catching it.'],
    },
    when: { he: 'על הגשה קצרה, או מול שחקן שעומד רחוק מהשולחן.', en: 'On a short serve, or against a player standing far from the table.' },
    mistake: { he: 'פגיעה מאוחרת. הכדור יוצא ארוך וגבוה.', en: 'Late contact. The ball goes long and high.' },
    demo: point([op(M, 'serve', { d: 'short' }), me(oM, 'drop')]),
    related: ['push', 'doublebounce', 'short'],
  },
  {
    id: 'chop', group: 'strokes',
    name: { he: 'צ׳ופ', en: 'Chop' },
    also: { he: ['חיתוך', 'חיתוך הגנתי', 'קאט'], en: ['cut', 'defensive chop'] },
    words: { he: ['צ׳ופ', 'צ׳ופים'], en: ['chop', 'chops', 'chopping'] },
    short: {
      he: 'מכת הגנה רחוק מהשולחן. חותכים את הכדור מלמעלה למטה, והוא חוזר נמוך עם הרבה בקספין. מי שזה הסגנון שלו נקרא צ׳ופר.',
      en: 'A defensive stroke far from the table. You cut the ball from high to low and it goes back low with heavy backspin. A player who plays this way is called a chopper.',
    },
    how: {
      he: ['עומדים מטר וחצי עד שלושה מטרים מהשולחן.', 'המחבט עולה לגובה הכתף, פתוח מעט.', 'מחכים שהכדור ירד לגובה המותניים.', 'חותכים למטה וקדימה, מתחת לכדור, והברכיים יורדות עם היד.', 'חוזרים למרכז באותו מרחק.'],
      en: ['Stand one and a half to three metres from the table.', 'The bat rises to shoulder height, slightly open.', 'Wait until the ball drops to hip height.', 'Cut down and forward, under the ball, with the knees going down with the arm.', 'Return to the centre at the same distance.'],
    },
    when: { he: 'מול טופספין, כשנמצאים רחוק מהשולחן.', en: 'Against topspin, when you are away from the table.' },
    mistake: { he: 'חיתוך רק למטה, בלי קדימה. הכדור לא מגיע לרשת.', en: 'Cutting only down and not forward. The ball does not reach the net.' },
    demo: rally([op(F, 'top'), me(oB, 'chop')], { meBack: 0.15 }),
    related: ['push', 'backspin', 'loop', 'chopblock'],
  },
  {
    id: 'flick', group: 'strokes',
    name: { he: 'פליק', en: 'Flick' },
    also: { he: ['פליפ'], en: ['flip'] },
    words: { he: ['פליק', 'פליקים'], en: ['flick', 'flicks'] },
    short: {
      he: 'התקפה קצרה ומהירה על כדור קצר, מעל השולחן, בעיקר עם פרק כף היד.',
      en: 'A short, fast attack on a short ball, over the table, mostly with the wrist.',
    },
    how: {
      he: ['רגל המחבט נכנסת עמוק מתחת לשולחן.', 'המחבט מגיע אל מאחורי הכדור, ופרק כף היד רפוי.', 'מחכים לשיא הקפיצה.', 'האמה ופרק כף היד מסתובבים קדימה ולמעלה, תנועה קצרה וחדה.'],
      en: ['The playing-side foot goes deep under the table.', 'The bat gets behind the ball with a loose wrist.', 'Wait for the top of the bounce.', 'Forearm and wrist rotate forward and up in a short, sharp motion.'],
    },
    when: { he: 'על הגשה קצרה או פוש קצר בלי הרבה בקספין.', en: 'On a short serve or short push without much backspin.' },
    mistake: { he: 'פליק על כדור נמוך עם בקספין כבד. עדיף פוש.', en: 'Flicking a low ball with heavy backspin. A push is better.' },
    demo: point([op(F, 'serve', { d: 'short' }), me(oB, 'flick')]),
    related: ['banana', 'receive', 'wrist', 'push'],
  },
  {
    id: 'banana', group: 'strokes',
    name: { he: 'בננה', en: 'Banana flick' },
    also: { he: ['צ׳יקיטה', 'פליק בננה'], en: ['chiquita'] },
    words: { he: ['בננה', 'פליק בננה', 'צ׳יקיטה'], en: ['banana flick', 'banana'] },
    short: {
      he: 'פליק בבקהנד שמקיף את הכדור מהצד. הכדור עף בקשת כמו בננה, עם סיידספין וטופספין.',
      en: 'A backhand flick that goes around the side of the ball. The ball flies in a curve like a banana, with sidespin and topspin.',
    },
    how: {
      he: ['נכנסים עם רגל המחבט ומרימים את המרפק.', 'פרק כף היד מתקפל, וקצה המחבט פונה למטה.', 'פוגשים את הכדור בשיא הקפיצה, מהצד שלו.', 'פרק כף היד נפתח מסביב לכדור, למעלה וקדימה.'],
      en: ['Step in with the playing-side foot and raise the elbow.', 'The wrist folds and the tip of the bat points down.', 'Meet the ball at the top of the bounce, on its side.', 'The wrist opens around the ball, up and forward.'],
    },
    when: { he: 'על הגשה קצרה, גם אם יש בה בקספין.', en: 'On a short serve, even one with backspin.' },
    mistake: { he: 'מרפק נמוך. אין מקום לפרק כף היד לעבוד.', en: 'A low elbow, which leaves no room for the wrist.' },
    demo: point([op(M, 'serve', { d: 'short' }), me(oF, 'flick', { s: 'bh' })]),
    related: ['flick', 'sidespin', 'wrist'],
  },
  {
    id: 'smash', group: 'strokes',
    name: { he: 'סמאש', en: 'Smash' },
    also: { he: ['הנחתה', 'הנחתת כדור'], en: ['kill'] },
    words: { he: ['סמאש', 'סמאשים'], en: ['smash', 'smashes'] },
    short: { he: 'מכה שטוחה בכל הכוח על כדור גבוה, מלמעלה למטה, כדי לסיים את הנקודה.', en: 'A flat, full-power hit on a high ball, from high to low, to finish the point.' },
    how: {
      he: ['זזים אל מאחורי הכדור בצעדים קטנים.', 'המחבט גבוה, מעל גובה הכדור, והגוף מסובב לאחור.', 'מכים קדימה ולמטה קרוב לשיא הקפיצה.', 'המשקל עובר לרגל הקדמית.'],
      en: ['Move behind the ball with small steps.', 'Bat high, above ball height, body turned back.', 'Hit forward and down close to the top of the bounce.', 'Weight moves to the front foot.'],
    },
    when: { he: 'על כל כדור שקופץ גבוה מהרשת בהרבה.', en: 'On any ball that bounces well above the net.' },
    mistake: { he: 'למהר ולהכות לפני שהרגליים במקום.', en: 'Rushing and hitting before the feet are in place.' },
    demo: rally([op(F, 'lob'), me([oF, oB], 'smash')], { oppBack: 0.12 }),
    related: ['lob', 'drive', 'forehand'],
  },
  {
    id: 'lob', group: 'strokes',
    name: { he: 'לוב', en: 'Lob' },
    also: { he: ['כדור גבוה'], en: [] },
    words: { he: ['לוב', 'לובים'], en: ['lob', 'lobs'] },
    short: { he: 'כדור הגנה גבוה מאוד עם טופספין, שמשחקים רחוק מהשולחן כדי להרוויח זמן.', en: 'A very high defensive ball with topspin, played far from the table to gain time.' },
    how: {
      he: ['מתרחקים שניים עד ארבעה מטרים מהשולחן.', 'נותנים לכדור לרדת מתחת למותניים.', 'מרימים אותו בתנועה ארוכה מלמטה למעלה, עם הברשה.', 'מכוונים קרוב לקו הסוף של היריב.'],
      en: ['Move two to four metres away from the table.', 'Let the ball drop below the hips.', 'Lift it with a long motion from low to high, brushing it.', 'Aim close to the opponent’s end line.'],
    },
    when: { he: 'כשהיריב מכה סמאשים ואין דרך אחרת להישאר בנקודה.', en: 'When the opponent is smashing and there is no other way to stay in the point.' },
    mistake: { he: 'לוב קצר. הוא קופץ גבוה ליד הרשת וקל לסיים אותו.', en: 'A short lob. It bounces high near the net and is easy to finish.' },
    demo: rally([op([F, B], 'smash'), me(oM, 'lob')], { meBack: 0.15 }),
    related: ['smash', 'topspin'],
  },

  // --- Spin and bat --------------------------------------------------------------
  {
    id: 'spin', group: 'spin',
    name: { he: 'ספין', en: 'Spin' },
    also: { he: ['סיבוב הכדור'], en: ['rotation'] },
    words: { he: ['ספין'], en: ['spin'] },
    short: {
      he: 'הסיבוב של הכדור סביב עצמו. הספין קובע איך הכדור עף, איך הוא קופץ מהשולחן, ולאן הוא יוצא מהמחבט של היריב.',
      en: 'The rotation of the ball around itself. Spin decides how the ball flies, how it bounces off the table and where it goes off the opponent’s bat.',
    },
    how: {
      he: ['מסתכלים על המחבט של היריב ברגע הפגיעה.', 'תנועה למטה: בקספין. תנועה למעלה: טופספין. תנועה הצידה: סיידספין.', 'תנועה מהירה ומגע דק: הרבה ספין. מגע מלא: מעט ספין.'],
      en: ['Watch the opponent’s bat at contact.', 'Moving down: backspin. Moving up: topspin. Moving sideways: sidespin.', 'Fast motion and thin contact: a lot of spin. Full contact: little spin.'],
    },
    related: ['topspin', 'backspin', 'sidespin', 'nospin', 'brush'],
  },
  {
    id: 'backspin', group: 'spin',
    name: { he: 'בקספין', en: 'Backspin' },
    also: { he: ['חיתוך', 'ספין אחורי', 'אנדרספין', 'כדור חתוך'], en: ['underspin', 'cut'] },
    words: { he: ['בקספין'], en: ['backspin'] },
    short: {
      he: 'ספין לאחור, שנוצר כשהמחבט עובר מתחת לכדור. הכדור מאט אחרי הקפיצה, וכשנוגעים בו במחבט ישר הוא צונח לרשת.',
      en: 'Backward spin, made when the bat passes under the ball. The ball slows down after the bounce, and off a straight bat it drops into the net.',
    },
    how: {
      he: ['פותחים את המחבט.', 'עוברים מתחת לכדור במגע דק, קדימה ולמטה.', 'כדי להחזיר בקספין: מחבט פתוח ופוש, או טופספין שמרים את הכדור.'],
      en: ['Open the bat.', 'Pass under the ball with a thin contact, forward and down.', 'To return backspin: an open bat and a push, or a topspin that lifts the ball.'],
    },
    mistake: { he: 'להחזיר עם מחבט סגור. הכדור נופל ברשת.', en: 'Returning it with a closed bat. The ball drops into the net.' },
    demo: point([me(oM, 'serve', { d: 'short' })]),
    related: ['push', 'chop', 'openbat', 'loop'],
  },
  {
    id: 'sidespin', group: 'spin',
    name: { he: 'סיידספין', en: 'Sidespin' },
    also: { he: ['ספין צד', 'סיבוב צד'], en: [] },
    words: { he: ['סיידספין'], en: ['sidespin'] },
    short: {
      he: 'ספין הצידה, שנוצר כשהמחבט עובר על הצד של הכדור. הכדור מתעקם באוויר ובורח הצידה מהמחבט של היריב.',
      en: 'Sideways spin, made when the bat travels along the side of the ball. The ball curves in the air and runs off sideways from the opponent’s bat.',
    },
    how: {
      he: ['פוגעים בצד של הכדור, לא מאחוריו.', 'פרק כף היד רפוי ומאיץ ברגע המגע.', 'כדי להחזיר סיידספין: מכוונים את המחבט אל הצד שממנו התחילה התנועה של היריב.'],
      en: ['Touch the side of the ball, not its back.', 'A loose wrist accelerates at contact.', 'To return sidespin: point the bat toward the side where the opponent’s motion started.'],
    },
    demo: point([me([oF, oB], 'serve', { d: 'short', cycle: true })]),
    related: ['pendulum', 'banana', 'spin'],
  },
  {
    id: 'nospin', group: 'spin',
    name: { he: 'בלי ספין (כדור צף)', en: 'No spin (float)' },
    also: { he: ['כדור צף', 'פלואט', 'כדור ריק'], en: ['dead ball'] },
    words: { he: ['בלי ספין', 'צ׳ופ צף'], en: ['no spin', 'no-spin', 'almost no spin'] },
    short: {
      he: 'כדור כמעט בלי סיבוב. משתמשים בו כדי להטעות: היריב מתכונן לבקספין, מרים, והכדור עף לו גבוה.',
      en: 'A ball with almost no rotation. It is used to deceive: the opponent expects backspin, lifts, and the ball pops up.',
    },
    how: {
      he: ['עושים את אותה תנועה כמו בבקספין.', 'פוגעים בחלק של המחבט שקרוב לידית, או מאטים את היד ברגע המגע.', 'דוחפים את הכדור במקום לגרד אותו.'],
      en: ['Do the same motion as for backspin.', 'Hit with the part of the bat close to the handle, or slow the hand at contact.', 'Push the ball instead of scraping it.'],
    },
    demo: point([me(oM, 'serve', { d: 'short' })]),
    related: ['backspin', 'spin', 'brush'],
  },
  {
    id: 'brush', group: 'spin',
    name: { he: 'מגע דק (הברשה)', en: 'Thin contact (brush)' },
    also: { he: ['הברשה', 'גירוד', 'מגע מלא'], en: ['graze'] },
    words: { he: ['מגע דק', 'מברישים', 'הברשה', 'המגע דק'], en: ['thin contact', 'brush', 'brushing', 'brushes'] },
    short: {
      he: 'המחבט כמעט מחליק על הכדור במקום לפגוע בו. ככל שהמגע דק והיד מהירה, כך יש יותר ספין. ההפך הוא מגע מלא: הכדור שוקע בגומי, ויש יותר מהירות.',
      en: 'The bat almost slides over the ball instead of hitting it. The thinner the contact and the faster the hand, the more spin. The opposite is full contact: the ball sinks into the rubber and gets more speed.',
    },
    how: {
      he: ['מכוונים לשפת הכדור, לא למרכז שלו.', 'מאיצים את היד ברגע המגע.', 'מקשיבים: מגע דק נשמע רך, מגע מלא נשמע כמו "טוק".'],
      en: ['Aim at the edge of the ball, not its centre.', 'Accelerate the hand at contact.', 'Listen: a thin contact sounds soft, a full contact sounds like a knock.'],
    },
    related: ['spin', 'topspin', 'loop', 'rubber'],
  },
  {
    id: 'openbat', group: 'spin',
    name: { he: 'מחבט פתוח', en: 'Open bat' },
    words: { he: ['מחבט פתוח', 'פותחים את המחבט', 'לפתוח מחבט', 'לפתוח את המחבט'], en: ['open bat', 'open the bat'] },
    short: {
      he: 'הצד הפוגע פונה מעט למעלה, כאילו מניחים עליו צלחת. הכדור יוצא גבוה יותר. מתאים לבקספין.',
      en: 'The hitting side faces slightly up, as if you were resting a plate on it. The ball goes out higher. Right for backspin.',
    },
    when: { he: 'בפוש, בצ׳ופ, ובכל פעם שהכדור נופל ברשת.', en: 'In a push, in a chop, and whenever the ball drops into the net.' },
    related: ['closedbat', 'push', 'chop', 'backspin'],
  },
  {
    id: 'closedbat', group: 'spin',
    name: { he: 'מחבט סגור', en: 'Closed bat' },
    words: { he: ['מחבט סגור', 'סוגרים את המחבט'], en: ['closed bat', 'close the bat'] },
    short: {
      he: 'הצד הפוגע פונה מעט למטה, אל השולחן. הכדור יוצא נמוך יותר. מתאים לטופספין.',
      en: 'The hitting side faces slightly down, toward the table. The ball goes out lower. Right for topspin.',
    },
    when: { he: 'בבלוק, בקאונטר, בטופספין, ובכל פעם שהכדור עף ארוך.', en: 'In a block, a counter, a topspin, and whenever the ball flies long.' },
    related: ['openbat', 'block', 'counter', 'topspin'],
  },

  // --- Serve and receive -----------------------------------------------------------
  {
    id: 'serve', group: 'serve',
    name: { he: 'הגשה', en: 'Serve' },
    also: { he: ['סרב', 'סרביס'], en: ['service'] },
    words: { he: ['הגשה', 'הגשות'], en: ['serve', 'serves'] },
    short: {
      he: 'המכה שפותחת את הנקודה. הכדור קופץ פעם אחת בצד שלך, עובר את הרשת וקופץ בצד השני. זו המכה היחידה שתלויה רק בך.',
      en: 'The stroke that starts the point. The ball bounces once on your side, crosses the net and bounces on the other side. It is the only stroke that depends on you alone.',
    },
    how: {
      he: ['הכדור על כף יד פתוחה, מאחורי קו הסוף ומעל גובה השולחן.', 'מקפיצים ישר למעלה, 16 ס״מ לפחות.', 'פוגעים בכדור כשהוא יורד, בלי להסתיר אותו.', 'הכדור קופץ בצד שלך ואז בצד השני.'],
      en: ['The ball on an open palm, behind the end line and above table height.', 'Toss it straight up at least 16 cm.', 'Hit the ball on its way down without hiding it.', 'The ball bounces on your side and then on the other side.'],
    },
    mistake: { he: 'הגשה מתוך כף היד בלי הקפצה. זו הגשה לא חוקית.', en: 'Serving out of the hand without a toss. That is an illegal serve.' },
    demo: point([me(oM, 'serve', { d: 'short' })]),
    related: ['toss', 'short', 'long', 'pendulum', 'thirdball'],
  },
  {
    id: 'toss', group: 'serve',
    name: { he: 'הקפצה', en: 'Toss' },
    also: { he: ['זריקת הכדור'], en: ['ball toss'] },
    words: { he: ['הקפצה', 'מקפיצים'], en: ['toss', 'tosses'] },
    short: {
      he: 'הרמת הכדור לאוויר לפני ההגשה. לפי החוק היא כמעט אנכית, בגובה 16 ס״מ לפחות, מכף יד פתוחה ובלי לסובב את הכדור.',
      en: 'Throwing the ball up before the serve. By the rules it is nearly vertical, at least 16 cm high, from an open palm and without spinning the ball.',
    },
    how: {
      he: ['הכדור שוכב על כף היד, אצבעות ישרות.', 'מרימים את כל היד, לא רק את האצבעות.', 'הכדור עולה ויורד באותו מקום.'],
      en: ['The ball rests on the palm with straight fingers.', 'Lift the whole hand, not only the fingers.', 'The ball goes up and comes down in the same place.'],
    },
    mistake: { he: 'הקפצה באלכסון אל המחבט.', en: 'Tossing the ball diagonally into the bat.' },
    related: ['serve', 'short'],
  },
  {
    id: 'short', group: 'serve',
    name: { he: 'הגשה קצרה', en: 'Short serve' },
    also: { he: ['כדור קצר'], en: ['short ball'] },
    words: { he: ['הגשה קצרה', 'הגשות קצרות', 'כדור קצר'], en: ['short serve', 'short serves', 'serve short', 'serves short', 'short ball'] },
    short: {
      he: 'הגשה שקופצת פעמיים בצד היריב אם לא נוגעים בה. קשה לתקוף אותה בכוח, כי השולחן מפריע לתנופה.',
      en: 'A serve that would bounce twice on the opponent’s side if left alone. It is hard to attack with power because the table gets in the way of the swing.',
    },
    how: {
      he: ['הקפיצה הראשונה קרובה לרשת, בצד שלך.', 'מגע דק ותנועה קטנה, בלי מכה.', 'הכדור נמוך מעל הרשת ונוחת קרוב אליה.'],
      en: ['The first bounce is close to the net on your side.', 'Thin contact and a small motion, no hitting.', 'The ball is low over the net and lands close to it.'],
    },
    mistake: { he: 'קפיצה ראשונה רחוקה מהרשת. ההגשה יוצאת ארוכה.', en: 'A first bounce far from the net. The serve goes long.' },
    demo: point([me(oM, 'serve', { d: 'short' })]),
    related: ['doublebounce', 'long', 'halflong', 'backspin'],
  },
  {
    id: 'halflong', group: 'serve',
    name: { he: 'חצי ארוך', en: 'Half-long' },
    also: { he: ['האף לונג'], en: ['tweeny'] },
    words: { he: ['חצי ארוך', 'חצי ארוכה'], en: ['half-long'] },
    short: {
      he: 'כדור שהקפיצה השנייה שלו נופלת בערך על קו הסוף. היריב לא יודע אם לתקוף אותו או לשחק פוש.',
      en: 'A ball whose second bounce falls roughly on the end line. The opponent cannot tell whether to attack it or push it.',
    },
    how: {
      he: ['הקפיצה הראשונה באמצע החצי שלך.', 'אותה תנועה כמו בהגשה קצרה, מעט יותר קדימה.', 'בודקים: הקפיצה השנייה בצד השני על קו הסוף או צמוד אליו.'],
      en: ['The first bounce is in the middle of your half.', 'The same motion as a short serve, a little more forward.', 'Check: the second bounce on the other side is on or next to the end line.'],
    },
    demo: point([me(oB, 'serve', { d: 'half' })]),
    related: ['short', 'long', 'serve'],
  },
  {
    id: 'long', group: 'serve',
    name: { he: 'הגשה ארוכה', en: 'Long serve' },
    also: { he: ['כדור ארוך', 'כדור עמוק'], en: ['deep ball'] },
    words: { he: ['הגשה ארוכה', 'הגשות ארוכות', 'כדור ארוך'], en: ['long serve', 'long serves', 'serve long', 'serves long', 'long ball'] },
    short: {
      he: 'הגשה שנוחתת קרוב לקו הסוף ויוצאת מהשולחן אחרי קפיצה אחת. טובה כשהיא מהירה ומפתיעה.',
      en: 'A serve that lands near the end line and leaves the table after one bounce. It is good when it is fast and surprising.',
    },
    how: {
      he: ['מחכים שהכדור ירד כמעט עד גובה הרשת.', 'הקפיצה הראשונה צמודה לקו הסוף שלך.', 'תנועה מהירה ושטוחה קדימה, נמוך מעל הרשת.'],
      en: ['Wait until the ball drops almost to net height.', 'The first bounce is right next to your own end line.', 'A fast, flat forward motion, low over the net.'],
    },
    when: { he: 'פעם בכמה הגשות קצרות, לפינה או לנקודת המעבר.', en: 'Once in a few short serves, to a corner or to the crossover point.' },
    mistake: { he: 'הגשה ארוכה ואיטית. היריב תוקף אותה בקלות.', en: 'A long, slow serve. The opponent attacks it easily.' },
    demo: point([me([oF, oB], 'serve', { d: 'long', cycle: true })], { tempo: 1.2 }),
    related: ['short', 'elbow', 'endline'],
  },
  {
    id: 'doublebounce', group: 'serve',
    name: { he: 'קפיצה כפולה', en: 'Double bounce' },
    also: { he: ['דאבל באונס'], en: ['two bounces'] },
    words: { he: ['קפיצה כפולה', 'קופץ פעמיים', 'קפץ פעמיים', 'לקפוץ פעמיים'], en: ['bounce twice', 'bounced twice', 'bounces twice', 'double bounce'] },
    short: {
      he: 'המבחן של כדור קצר: אם אף אחד לא היה נוגע בו, הוא היה קופץ פעמיים בצד השני לפני שיוצא מהשולחן.',
      en: 'The test of a short ball: if nobody touched it, it would bounce twice on the other side before leaving the table.',
    },
    demo: point([me(oM, 'serve', { d: 'short' })]),
    related: ['short', 'drop', 'halflong'],
  },
  {
    id: 'pendulum', group: 'serve',
    name: { he: 'הגשת מטוטלת', en: 'Pendulum serve' },
    also: { he: ['פנדולום'], en: [] },
    words: { he: ['הגשת מטוטלת', 'מטוטלת'], en: ['pendulum serve', 'pendulum'] },
    short: {
      he: 'ההגשה הנפוצה ביותר בפורהנד. האמה מתנדנדת כמו מטוטלת של שעון, והמחבט חותך את הכדור מהצד. הכדור מקבל סיידספין.',
      en: 'The most common forehand serve. The forearm swings like the pendulum of a clock and the bat cuts the ball on its side. The ball gets sidespin.',
    },
    how: {
      he: ['עומדים בפינת הבקהנד, הגוף באלכסון לשולחן.', 'מחזיקים את המחבט רפוי, בין האגודל לאצבע המורה.', 'המרפק גבוה, והאמה נעה אל הגוף כשקצה המחבט פונה למטה.', 'פוגעים בצד הכדור ומעט מתחתיו.'],
      en: ['Stand in the backhand corner, body diagonal to the table.', 'Hold the bat loosely between thumb and index finger.', 'Elbow high, forearm swinging toward the body, tip of the bat down.', 'Touch the side of the ball and slightly under it.'],
    },
    mistake: { he: 'אחיזה חזקה, שלא נותנת לפרק כף היד לזוז.', en: 'A tight grip that stops the wrist from moving.' },
    demo: point([me([oF, oB], 'serve', { d: 'short', cycle: true })]),
    related: ['reverse', 'sidespin', 'wrist'],
  },
  {
    id: 'reverse', group: 'serve',
    name: { he: 'מטוטלת הפוכה', en: 'Reverse pendulum' },
    words: { he: ['מטוטלת הפוכה'], en: ['reverse pendulum', 'reverse pendulum serve'] },
    short: {
      he: 'כמו מטוטלת, אבל המחבט נע מהגוף החוצה. הסיידספין יוצא לצד ההפוך, אף שההכנה נראית אותו דבר.',
      en: 'Like the pendulum, but the bat moves from the body outward. The sidespin goes the other way although the preparation looks the same.',
    },
    how: {
      he: ['מתחילים כמו במטוטלת רגילה.', 'מקרבים את המחבט לגוף ומרימים את המרפק.', 'פותחים החוצה ונוגעים בצד הרחוק של הכדור.'],
      en: ['Start like a normal pendulum.', 'Bring the bat close to the body and raise the elbow.', 'Open outward and touch the far side of the ball.'],
    },
    demo: point([me([oB, oF], 'serve', { d: 'short', cycle: true })]),
    related: ['pendulum', 'sidespin'],
  },
  {
    id: 'tomahawk', group: 'serve',
    name: { he: 'הגשת טומהוק', en: 'Tomahawk serve' },
    words: { he: ['הגשת טומהוק', 'טומהוק'], en: ['tomahawk serve', 'tomahawk'] },
    short: {
      he: 'הגשה בפורהנד כשקצה המחבט פונה למעלה, כמו גרזן. המחבט יורד לצד הכדור ונותן סיידספין.',
      en: 'A forehand serve with the tip of the bat pointing up, like an axe. The bat comes down along the side of the ball and gives sidespin.',
    },
    how: {
      he: ['מרימים את המחבט לגובה הכתף, קצה למעלה.', 'מקפיצים קרוב לגוף.', 'המחבט יורד ונוגע בצד הכדור, והתנועה ממשיכה הצידה.'],
      en: ['Raise the bat to shoulder height, tip up.', 'Toss close to the body.', 'The bat comes down and touches the side of the ball, and the motion carries on sideways.'],
    },
    demo: point([me([oF, oB], 'serve', { d: 'short', cycle: true })]),
    related: ['pendulum', 'sidespin'],
  },
  {
    id: 'bhserve', group: 'serve',
    name: { he: 'הגשת בקהנד', en: 'Backhand serve' },
    words: { he: ['הגשת בקהנד'], en: ['backhand serve', 'backhand serves'] },
    short: {
      he: 'הגשה מול הגוף, כשהמחבט נפתח מבית השחי החוצה. קל לחזור ממנה לעמדת מוכנות.',
      en: 'A serve in front of the body, with the bat opening outward from the armpit. It is easy to get ready again after it.',
    },
    how: {
      he: ['עומדים מול השולחן, רגליים מקבילות.', 'המחבט מתחיל מתחת לבית השחי של היד השנייה.', 'המרפק ופרק כף היד נפתחים החוצה.', 'פוגעים מתחת לכדור או מהצד שלו, לפי הספין הרצוי.'],
      en: ['Stand square to the table, feet parallel.', 'The bat starts under the opposite armpit.', 'Elbow and wrist open outward.', 'Touch the ball underneath or on its side, depending on the spin you want.'],
    },
    demo: point([me(oM, 'serve', { d: 'short', s: 'bh' })]),
    related: ['serve', 'backhand', 'wrist'],
  },
  {
    id: 'ghost', group: 'serve',
    name: { he: 'הגשת רפאים', en: 'Ghost serve' },
    words: { he: ['הגשת רפאים'], en: ['ghost serve'] },
    short: {
      he: 'הגשה קצרה עם כל כך הרבה בקספין, שהכדור נעצר על השולחן או חוזר לכיוון הרשת.',
      en: 'A short serve with so much backspin that the ball stops on the table or comes back toward the net.',
    },
    how: {
      he: ['המחבט כמעט אופקי.', 'מגע דק מאוד, קרוב לקצה המחבט.', 'יד מהירה מאוד, והקפיצה הראשונה קרובה לרשת.'],
      en: ['The bat is almost horizontal.', 'A very thin contact, close to the tip of the bat.', 'A very fast hand, with the first bounce close to the net.'],
    },
    demo: point([me(oM, 'serve', { d: 'short' })], { tempo: 0.85 }),
    related: ['backspin', 'brush', 'short'],
  },
  {
    id: 'receive', group: 'serve',
    name: { he: 'החזרת הגשה (קבלה)', en: 'Receive' },
    also: { he: ['קבלה', 'רסיב'], en: ['service return'] },
    words: { he: ['החזרת הגשה', 'קבלה'], en: ['receive', 'return of serve'] },
    short: {
      he: 'המכה הראשונה של מי שמקבל את ההגשה. קודם קוראים את האורך ואת הספין, ורק אז בוחרים מכה.',
      en: 'The first stroke of the player who receives the serve. First read the length and the spin, then choose a stroke.',
    },
    how: {
      he: ['מסתכלים על הקפיצה הראשונה: ליד הרשת זו הגשה קצרה, ליד קו הסוף זו הגשה ארוכה.', 'מסתכלים על המחבט של המגיש, כדי לדעת איזה ספין יש.', 'קצרה עם בקספין: פוש או דרופ שוט. קצרה בלי ספין: פליק. ארוכה: טופספין.'],
      en: ['Watch the first bounce: near the net it is a short serve, near the end line a long one.', 'Watch the server’s bat to know which spin it has.', 'Short with backspin: push or drop shot. Short with no spin: flick. Long: topspin.'],
    },
    demo: point([op(M, 'serve', { d: 'short' }), me(oB, 'push')]),
    related: ['serve', 'push', 'flick', 'drop', 'spin'],
  },
  {
    id: 'thirdball', group: 'serve',
    name: { he: 'הכדור השלישי', en: 'Third ball' },
    also: { he: ['מכה שלישית', 'התקפת כדור שלישי'], en: ['third-ball attack'] },
    words: { he: ['הכדור השלישי', 'כדור שלישי'], en: ['third ball', 'third-ball attack', 'third-ball'] },
    short: {
      he: 'המכה השנייה של המגיש. ההגשה היא הכדור הראשון, ההחזרה היא השני, וההתקפה שאחריה היא השלישי. הרבה נקודות נגמרות כאן.',
      en: 'The server’s second stroke. The serve is ball one, the return is ball two and the attack after it is ball three. Many points end here.',
    },
    how: {
      he: ['מגישים הגשה שמזמינה החזרה ידועה מראש, למשל קצרה עם בקספין.', 'מיד צעד קטן אחורה לעמדת מוכנות.', 'תוקפים את הכדור הארוך הראשון בטופספין.'],
      en: ['Serve in a way that invites a return you can predict, such as short with backspin.', 'Take a small step back into the ready position at once.', 'Attack the first long ball with topspin.'],
    },
    demo: point([me(oM, 'serve'), op(F, 'push', { d: 'long' }), me(oB, 'top')]),
    related: ['serve', 'topspin', 'push'],
  },

  // --- Movement --------------------------------------------------------------------
  {
    id: 'footwork', group: 'move',
    name: { he: 'עבודת רגליים', en: 'Footwork' },
    words: { he: ['עבודת רגליים'], en: ['footwork'] },
    short: {
      he: 'כל הצעדים שמביאים את הגוף לכדור. המטרה: להגיע לכדור עם הרגליים, ולא להושיט אליו את היד.',
      en: 'All the steps that bring the body to the ball. The aim is to reach the ball with your feet, not by stretching the arm.',
    },
    how: {
      he: ['ברכיים כפופות, ומשקל על כריות כפות הרגליים.', 'צעד ראשון קטן ומהיר לכיוון הכדור.', 'מגיעים, עוצרים, ואז מכים.', 'חוזרים מיד למרכז.'],
      en: ['Knees bent and weight on the balls of the feet.', 'A small, quick first step toward the ball.', 'Arrive, stop, then hit.', 'Return to the centre at once.'],
    },
    mistake: { he: 'לעמוד על העקבים ולהישען אל הכדור.', en: 'Standing on the heels and leaning toward the ball.' },
    demo: footwork([{ x: 0.75, stroke: 'fh' }, { x: 0.3, stroke: 'bh' }]),
    related: ['sidestep', 'crossover', 'pivot', 'split'],
  },
  {
    id: 'split', group: 'move',
    name: { he: 'ספליט סטפ', en: 'Split step' },
    also: { he: ['קפיצת מוכנות'], en: ['ready hop'] },
    words: { he: ['ספליט סטפ'], en: ['split step'] },
    short: { he: 'קפיצה קטנטנה בדיוק כשהיריב פוגע בכדור. היא מעירה את הרגליים ומאפשרת לצאת מהר לכל כיוון.', en: 'A tiny jump exactly when the opponent hits the ball. It wakes up the legs and lets you start fast in any direction.' },
    how: {
      he: ['קופצים 2 עד 3 ס״מ כשהיריב עומד לפגוע.', 'נוחתים על שתי הרגליים ברגע הפגיעה שלו.', 'דוחפים מהנחיתה לכיוון הכדור.'],
      en: ['Jump 2 to 3 cm when the opponent is about to hit.', 'Land on both feet at the moment they hit.', 'Push off from the landing toward the ball.'],
    },
    mistake: { he: 'קפיצה גבוהה או מאוחרת.', en: 'A jump that is too high or too late.' },
    demo: rally([me(oF, 'drive'), op(F, 'drive')], { splitStep: true }),
    related: ['ready', 'footwork'],
  },
  {
    id: 'sidestep', group: 'move',
    name: { he: 'צעד צדדי', en: 'Side step' },
    also: { he: ['שאפל'], en: ['shuffle'] },
    words: { he: ['צעד צדדי', 'צעדים צדדיים'], en: ['side step', 'side steps', 'side-step', 'side-steps', 'side shuffle'] },
    short: { he: 'צעד הצידה שבו הרגליים מתקרבות אבל לא נחצות. זה הצעד הנפוץ ביותר בטניס שולחן.', en: 'A sideways step in which the feet come close but never cross. It is the most common step in table tennis.' },
    how: {
      he: ['דוחפים מהרגל הרחוקה מהכדור.', 'שתי הרגליים זזות יחד, נמוך וקרוב לרצפה.', 'נוחתים מוכנים למכה, באותו רוחב עמידה.'],
      en: ['Push off the foot far from the ball.', 'Both feet move together, low and close to the floor.', 'Land ready to hit, with the same stance width.'],
    },
    mistake: { he: 'להצמיד את הרגליים או להזדקף.', en: 'Bringing the feet together or standing up.' },
    demo: footwork([{ x: 0.75 }, { x: 0.25 }]),
    related: ['crossover', 'footwork', 'recovery'],
  },
  {
    id: 'crossover', group: 'move',
    name: { he: 'צעד הצלבה', en: 'Crossover step' },
    words: { he: ['צעד הצלבה', 'הצלבה'], en: ['crossover step', 'crossover'] },
    short: { he: 'צעד גדול לכדור רחוק, שבו רגל אחת חוצה לפני השנייה.', en: 'A big step to a wide ball in which one foot crosses in front of the other.' },
    how: {
      he: ['צעד קטן עם הרגל הקרובה לכדור.', 'הרגל הרחוקה חוצה לפניה בצעד גדול.', 'מכים בזמן הנחיתה, בולמים, וחוזרים בצעדים צדדיים.'],
      en: ['A small step with the foot near the ball.', 'The far foot crosses in front of it in a big step.', 'Hit as you land, brake, and come back with side steps.'],
    },
    when: { he: 'רק כשצעד צדדי לא מספיק.', en: 'Only when a side step is not enough.' },
    demo: rally([op(WF, 'block'), me(oF, 'drive'), op(B, 'block'), me(oB, 'drive')]),
    related: ['sidestep', 'footwork'],
  },
  {
    id: 'pivot', group: 'move',
    name: { he: 'פיבוט', en: 'Pivot' },
    also: { he: ['צעד סביב', 'סטפ אראונד'], en: ['step around'] },
    words: { he: ['פיבוט'], en: ['pivot'] },
    short: { he: 'צעד מסביב לכדור שהגיע לפינת הבקהנד, כדי להכות אותו בפורהנד.', en: 'A step around a ball that came to the backhand corner, so you can hit it with the forehand.' },
    how: {
      he: ['הרגל שבצד הבקהנד יוצאת הצידה.', 'רגל המחבט נעה אחורה, והגוף מסתובב לאלכסון.', 'משאירים רווח של חצי זרוע בין הגוף לכדור.', 'מכים בפורהנד וחוזרים מהר, כי צד הפורהנד נשאר פתוח.'],
      en: ['The foot on the backhand side steps out sideways.', 'The playing-side foot moves back and the body turns diagonal.', 'Leave half an arm of space between the body and the ball.', 'Hit the forehand and recover fast, because the forehand side is open.'],
    },
    mistake: { he: 'להישאר קרוב מדי לכדור, בלי מקום ליד.', en: 'Staying too close to the ball with no room for the arm.' },
    demo: rally([op(B, 'block'), me(oF, 'drive', { s: 'fh' })]),
    related: ['forehand', 'falkenberg', 'footwork'],
  },
  {
    id: 'falkenberg', group: 'move',
    name: { he: 'פלקנברג', en: 'Falkenberg' },
    also: { he: ['2-1'], en: ['2-1 drill'] },
    words: { he: ['פלקנברג'], en: ['falkenberg'] },
    short: {
      he: 'תרגיל עבודת רגליים מפורסם משוודיה: בקהנד מפינת הבקהנד, פורהנד בפיבוט מאותה פינה, ופורהנד מהצד השני.',
      en: 'A famous Swedish footwork drill: a backhand from the backhand corner, a pivot forehand from the same corner, and a forehand from the other side.',
    },
    how: {
      he: ['כדור ראשון: בקהנד.', 'כדור שני: פיבוט ופורהנד מאותה פינה.', 'כדור שלישי: צעד גדול ופורהנד מצד הפורהנד.', 'חוזרים לפינת הבקהנד ומתחילים שוב.'],
      en: ['Ball one: a backhand.', 'Ball two: a pivot and a forehand from the same corner.', 'Ball three: a big step and a forehand from the forehand side.', 'Return to the backhand corner and start again.'],
    },
    demo: rally([op(B, 'block'), me(oF, 'drive'), op(B, 'block'), me(oF, 'drive', { s: 'fh' }), op(F, 'block'), me(oF, 'drive')]),
    related: ['pivot', 'footwork'],
  },
  {
    id: 'shadow', group: 'move',
    name: { he: 'אימון צל', en: 'Shadow play' },
    also: { he: ['תרגול יבש'], en: ['dry practice'] },
    words: { he: ['אימון צל', 'צל', 'בצל'], en: ['shadow'] },
    short: { he: 'תרגול של צעדים ומכות באוויר, בלי כדור. כך לומדים תנועה נכונה בלי לחץ, גם בבית.', en: 'Practising steps and strokes in the air, without a ball. It is how you learn a correct motion without pressure, even at home.' },
    how: {
      he: ['עומדים בעמדת מוכנות עם מחבט ביד ומקום פנוי מסביב.', 'עושים צעד ומכה מלאה, כאילו יש כדור.', 'חוזרים לעמדה לפני התנועה הבאה.', 'מראה או סרטון עוזרים לבדוק את התנועה.'],
      en: ['Stand in the ready position with a bat in hand and free space around you.', 'Take a step and play a full stroke as if there were a ball.', 'Return to position before the next motion.', 'A mirror or a video helps you check the movement.'],
    },
    demo: footwork([{ x: 0.62, stroke: 'fh' }, { x: 0.38, stroke: 'bh' }]),
    related: ['footwork', 'ready'],
  },

  // --- Table and gear ----------------------------------------------------------------
  {
    id: 'endline', group: 'gear',
    name: { he: 'קו הסוף', en: 'End line' },
    also: { he: ['קו הבסיס'], en: ['baseline'] },
    words: { he: ['קו הסוף'], en: ['end line'] },
    short: { he: 'הקצה הקצר של השולחן, הקרוב אליך או אל היריב. כדור "עמוק" הוא כדור שנוחת קרוב אליו.', en: 'The short edge of the table, nearest to you or to the opponent. A "deep" ball lands close to it.' },
    related: ['sideline', 'long'],
  },
  {
    id: 'sideline', group: 'gear',
    name: { he: 'קו הצד', en: 'Sideline' },
    words: { he: ['קו הצד', 'קווי הצד'], en: ['sideline', 'sidelines'] },
    short: { he: 'הקצה הארוך של השולחן. כדור שיוצא דרך קו הצד מכריח את היריב לזוז הרבה.', en: 'The long edge of the table. A ball that leaves over the sideline makes the opponent move a lot.' },
    related: ['endline', 'cross'],
  },
  {
    id: 'grip', group: 'gear',
    name: { he: 'אחיזה', en: 'Grip' },
    also: { he: ['שייקהנד', 'פנהולד'], en: ['shakehand', 'penhold'] },
    words: { he: ['אחיזה', 'האחיזה רפויה'], en: ['grip'] },
    short: {
      he: 'איך מחזיקים את המחבט. הנפוצה ביותר היא שייקהנד: כמו לחיצת יד, כשהאצבע המורה פרושה על הגומי.',
      en: 'How you hold the bat. The most common is the shakehand grip: like shaking hands, with the index finger along the rubber.',
    },
    how: {
      he: ['לוחצים יד לידית: שלוש אצבעות סביבה.', 'האצבע המורה ישרה, לאורך שולי הגומי.', 'האגודל נח על הצד השני.', 'מחזיקים רפוי, ומהדקים מעט רק ברגע המגע.'],
      en: ['Shake hands with the handle: three fingers around it.', 'The index finger is straight along the edge of the rubber.', 'The thumb rests on the other side.', 'Hold it loosely and tighten a little only at contact.'],
    },
    mistake: { he: 'אחיזה חזקה כל הזמן. היד מתעייפת ואין תחושה.', en: 'Squeezing all the time. The arm tires and you lose touch.' },
    related: ['wrist', 'rubber'],
  },
  {
    id: 'wrist', group: 'gear',
    name: { he: 'פרק כף היד', en: 'Wrist' },
    also: { he: ['שורש כף היד'], en: [] },
    words: { he: ['פרק כף היד', 'פרק כף יד'], en: ['wrist'] },
    short: { he: 'המפרק שבין האמה לכף היד. הוא מוסיף ספין ומהירות ברגע האחרון, ורק אם הוא רפוי.', en: 'The joint between forearm and hand. It adds spin and speed at the last moment, but only when it is loose.' },
    related: ['flick', 'banana', 'pendulum', 'grip'],
  },
  {
    id: 'rubber', group: 'gear',
    name: { he: 'גומי וספוג', en: 'Rubber and sponge' },
    also: { he: ['גומיות'], en: [] },
    words: { he: ['גומי', 'הגומי', 'גומיות'], en: ['rubber', 'rubbers'] },
    short: {
      he: 'הציפוי של המחבט: צד אחד שחור והשני בצבע אחר, בדרך כלל אדום. גומי דביק ונקי נותן יותר ספין.',
      en: 'The covering of the bat: one side black and the other a different colour, usually red. A clean, grippy rubber gives more spin.',
    },
    how: {
      he: ['אחרי אימון מנקים את הגומי במטלית לחה ונותנים לו להתייבש.', 'שומרים את המחבט בנרתיק, רחוק מחום ומשמש.', 'כשהכדור מתחיל להחליק והגומי מבריק, הגיע הזמן להחליף.'],
      en: ['After training wipe the rubber with a damp cloth and let it dry.', 'Keep the bat in a case, away from heat and sun.', 'When the ball starts to slip and the rubber looks shiny, it is time for a new one.'],
    },
    related: ['brush', 'grip', 'spin'],
  },
  {
    id: 'multiball', group: 'gear',
    name: { he: 'מולטיבול', en: 'Multiball' },
    also: { he: ['סל כדורים'], en: ['ball basket'] },
    words: { he: ['מולטיבול', 'סל כדורים'], en: ['multiball', 'basket of balls'] },
    short: { he: 'אימון עם סל כדורים: השותף או המאמן שולח כדור אחרי כדור, בלי לעצור ולאסוף.', en: 'Training with a basket of balls: the partner or coach feeds ball after ball without stopping to collect them.' },
    when: { he: 'כשרוצים הרבה חזרות של אותה מכה בזמן קצר.', en: 'When you want many repetitions of one stroke in a short time.' },
    related: ['robot', 'rally'],
  },
  {
    id: 'robot', group: 'gear',
    name: { he: 'רובוט', en: 'Robot' },
    also: { he: ['מכונת כדורים'], en: ['ball machine'] },
    words: { he: ['רובוט'], en: ['robot'] },
    short: { he: 'מכונה שיורה כדורים בקצב, בכיוון ובספין שקובעים מראש. מחליפה שותף בתרגילים של מכה אחת.', en: 'A machine that shoots balls at a set pace, direction and spin. It replaces a partner in single-stroke drills.' },
    related: ['multiball'],
  },
];

const BY_ID = new Map(TERMS.map((x) => [x.id, x]));
export const termById = (id: string): Term | undefined => BY_ID.get(id);
