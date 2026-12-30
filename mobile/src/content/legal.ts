import type { Bilingual } from '@/domain/types';

/**
 * Terms of Use and Privacy Policy.
 * TEMPLATE — must be reviewed by a lawyer before publishing (Israeli Privacy Protection
 * Law, GDPR if serving EU users, COPPA if serving US children, App Store / Google Play
 * rules). Replace every [bracketed] placeholder.
 */
export const LEGAL_UPDATED = '2026-12-06';

interface Doc {
  title: Bilingual;
  sections: { h: Bilingual; p: Bilingual }[];
}

export const TERMS: Doc = {
  title: { he: 'תנאי שימוש', en: 'Terms of Use' },
  sections: [
    {
      h: { he: '1. כללי', en: '1. About' },
      p: {
        he: 'האפליקציה TT Coach ("השירות") מופעלת על ידי [שם החברה], [כתובת] ("אנחנו"). השימוש בשירות מהווה הסכמה לתנאים אלה. אם אינך מסכים/ה — אין להשתמש בשירות.',
        en: 'TT Coach (the "Service") is operated by [Company name], [address] ("we"). By using the Service you agree to these terms. If you do not agree, do not use the Service.',
      },
    },
    {
      h: { he: '2. גיל', en: '2. Age' },
      p: {
        he: 'השירות מיועד לגילאי 12 ומעלה. משתמשים מתחת לגיל 16 רשאים להשתמש בתכונות המקוונות (גיבוי בענן, ניתוח AI, קישור למאמן ורכישות) רק לאחר אישור הורה או אפוטרופוס.',
        en: 'The Service is for people aged 12 and over. Users under 16 may use the online features (cloud backup, AI analysis, coach linking and purchases) only after a parent or guardian approves.',
      },
    },
    {
      h: { he: '3. בריאות ובטיחות', en: '3. Health and safety' },
      p: {
        he: 'התרגילים והמשוב באפליקציה אינם ייעוץ רפואי. התייעץ/י עם רופא לפני תחילת פעילות גופנית, הקשב/י לגופך והפסק/י אם את/ה חש/ה כאב. השימוש באחריותך בלבד.',
        en: 'Drills and feedback in the app are not medical advice. Consult a doctor before starting an exercise program, listen to your body and stop if you feel pain. You train at your own risk.',
      },
    },
    {
      h: { he: '4. מנויים, תקופת ניסיון וביטול', en: '4. Subscriptions, trials and cancellation' },
      p: {
        he: 'מנוי פרימיום (חודשי או שנתי) ומנוי מאמן נרכשים דרך App Store או Google Play ומחויבים בחשבון החנות. תקופת ניסיון חינם של 7 ימים, אם מוצעת, הופכת למנוי בתשלום בסופה אלא אם בוטלה לפחות 24 שעות לפני סיומה. המנוי מתחדש אוטומטית באותו מחיר ולאותה תקופה עד לביטול. ביטול וניהול המנוי נעשים בהגדרות החשבון בחנות; הביטול נכנס לתוקף בסוף התקופה ששולמה. החזרים כספיים כפופים למדיניות החנות ולדין החל, לרבות חוק הגנת הצרכן.',
        en: 'Premium (monthly or annual) and Coach subscriptions are bought through the App Store or Google Play and charged to your store account. A 7-day free trial, when offered, converts to a paid subscription at its end unless cancelled at least 24 hours before it ends. Subscriptions renew automatically at the same price and period until cancelled. You manage and cancel subscriptions in your store account settings; cancellation takes effect at the end of the paid period. Refunds follow the store’s policy and applicable consumer protection law.',
      },
    },
    {
      h: { he: '5. מאמן AI', en: '5. AI coach' },
      p: {
        he: 'המשוב של מאמן ה-AI נוצר אוטומטית בתוך הטלפון, ממדידה משוערת של תנוחת הגוף בסרטון, ועלול להיות שגוי או חלקי. אין לראות בו תחליף למאמן מוסמך. יש לנתח רק סרטונים שלך או של מי שנתנו לכך רשות.',
        en: 'AI coach feedback is generated automatically on your phone from an approximate measurement of the body position in your clip, and may be wrong or incomplete. It does not replace a qualified coach. Only analyze clips of yourself or of people who gave you permission.',
      },
    },
    {
      h: { he: '6. מצב מאמן', en: '6. Coach mode' },
      p: {
        he: 'מאמן רשאי לנהל עד 30 מתאמנים שהצטרפו בקוד הזמנה. מתאמן שמצטרף מסכים שהמאמן יראה את האימונים, התוצאות וההערות שלו. כל צד יכול לנתק את הקישור בכל עת.',
        en: 'A coach may manage up to 30 athletes who joined with an invite code. By joining, an athlete agrees that the coach can see their workouts, results and notes. Either side can end the link at any time.',
      },
    },
    {
      h: { he: '7. שימוש מותר', en: '7. Acceptable use' },
      p: {
        he: 'אין לעשות שימוש לרעה בשירות, לנסות לעקוף את מנגנוני האבטחה או התשלום, להעתיק את התוכן או למכור אותו, או להעלות תוכן פוגעני או של אחרים ללא רשות.',
        en: 'Do not misuse the Service, try to bypass its security or payment systems, copy or resell its content, or upload offensive content or content of others without permission.',
      },
    },
    {
      h: { he: '8. קניין רוחני', en: '8. Intellectual property' },
      p: {
        he: 'כל התכנים באפליקציה — תרגילים, סרטונים, תוכניות ועיצוב — שייכים לנו או למעניקי הרישיון שלנו. נתוני האימון שלך שייכים לך.',
        en: 'All content in the app — drills, videos, programs and design — belongs to us or our licensors. Your training data belongs to you.',
      },
    },
    {
      h: { he: '9. אחריות', en: '9. Liability' },
      p: {
        he: 'השירות ניתן "כמות שהוא". במידה המרבית המותרת בדין, לא נישא באחריות לנזק עקיף או תוצאתי הנובע מהשימוש בשירות.',
        en: 'The Service is provided "as is". To the extent permitted by law, we are not liable for indirect or consequential damages arising from its use.',
      },
    },
    {
      h: { he: '10. סיום, שינויים ודין', en: '10. Termination, changes and law' },
      p: {
        he: 'ניתן למחוק את החשבון בכל עת מתוך האפליקציה (פרופיל ← מחיקת חשבון). אנו רשאים לעדכן תנאים אלה ונודיע על שינויים מהותיים. על התנאים חל הדין הישראלי, וסמכות השיפוט לבתי המשפט ב[עיר]. יצירת קשר: [support@example.com].',
        en: 'You can delete your account at any time in the app (Profile → Delete account). We may update these terms and will notify you of material changes. These terms are governed by the laws of Israel, with jurisdiction in the courts of [city]. Contact: [support@example.com].',
      },
    },
  ],
};

export const PRIVACY: Doc = {
  title: { he: 'מדיניות פרטיות', en: 'Privacy Policy' },
  sections: [
    {
      h: { he: 'בקצרה', en: 'In short' },
      p: {
        he: 'האפליקציה עובדת גם בלי חשבון, והנתונים נשמרים במכשיר שלך. מידע עולה לשרתים שלנו רק כשאת/ה משתמש/ת בתכונה מקוונת. אנחנו לא מוכרים מידע ולא משתמשים בפרסומות.',
        en: 'The app works without an account and keeps your data on your device. Data reaches our servers only when you use an online feature. We do not sell data and there are no ads.',
      },
    },
    {
      h: { he: 'איזה מידע אנחנו אוספים', en: 'What we collect' },
      p: {
        he: '• תאריך לידה — לבדיקת גיל ולצורך אישור הורה.\n• שם, אימייל ותשובות שאלון ההרשמה (רמה, סגנון, מטרות) — נשמרים במכשיר, לצורך התאמת האימונים.\n• כתובת אימייל וסיסמה (מוצפנת) — אם יצרת חשבון.\n• נתוני אימון — אימונים, תוצאות, הערות, הישגים — במכשיר, ובענן רק אם יש לך מנוי או מאמן מקושר.\n• מאמן AI: הסרטון מנותח בתוך הטלפון. הסרטון, התמונות ומדידות הגוף לא נשלחים לאף אחד. רק תוצאות המדידה נשמרות, במכשיר בלבד, ונמחקות עם שאר הנתונים.\n• אימייל של הורה — למשתמשים מתחת לגיל 16, לשליחת בקשת האישור.\n• רכישות — מצב המנוי (לא פרטי תשלום; התשלום מתבצע אצל Apple או Google).',
        en: '• Birth date — to check age and for parental consent.\n• Name, email and your sign-up answers (level, style, goals) — kept on your device, to fit your training.\n• Email and password (hashed) — if you create an account.\n• Training data — workouts, results, notes, badges — on your device, and in the cloud only if you subscribe or are linked to a coach.\n• AI coach: the clip is analyzed on your phone. The video, its pictures and the body measurements are not sent to anyone. Only the measurement results are kept, on the device only, and are deleted with the rest of your data.\n• Parent’s email — for users under 16, to send the consent request.\n• Purchases — your subscription status (no payment details; payment is handled by Apple or Google).',
      },
    },
    {
      h: { he: 'למה', en: 'Why' },
      p: {
        he: 'כדי לספק את השירות (גיבוי, סנכרון, מצב מאמן), לאמת מנויים, לשלוח תזכורות שביקשת (מקומיות במכשיר), ולעמוד בדרישות חוק.',
        en: 'To provide the Service (backup, sync, coach mode), verify subscriptions, send the reminders you asked for (local, on your device), and comply with the law.',
      },
    },
    {
      h: { he: 'עם מי אנחנו משתפים', en: 'Who we share with' },
      p: {
        he: 'ספקי שירות שמעבדים מידע עבורנו בלבד: Supabase (אחסון ומסד נתונים), RevenueCat ו-Apple/Google (מנויים), ו-[ספק אימייל] (אימייל לאישור הורה). המאמן שלך רואה את נתוני האימון שלך רק אם הצטרפת אליו.',
        en: 'Service providers that process data on our behalf only: Supabase (storage and database), RevenueCat and Apple/Google (subscriptions), and [email provider] (parental consent email). Your coach sees your training data only if you joined them.',
      },
    },
    {
      h: { he: 'ילדים', en: 'Children' },
      p: {
        he: 'השירות אינו מיועד לילדים מתחת לגיל 12. למשתמשים בני 12–15 התכונות המקוונות נפתחות רק לאחר שהורה אישר באימייל; ההורה יכול לבטל את האישור ולבקש מחיקה בכל עת.',
        en: 'The Service is not meant for children under 12. For users aged 12–15, online features open only after a parent approves by email; the parent can withdraw consent and request deletion at any time.',
      },
    },
    {
      h: { he: 'שמירה ומחיקה', en: 'Retention and deletion' },
      p: {
        he: 'אנו שומרים מידע כל עוד החשבון פעיל. מחיקת החשבון מתוך האפליקציה מוחקת את כל המידע בשרתים שלנו ובמכשיר. גיבויים טכניים נמחקים תוך [30] ימים.',
        en: 'We keep data while your account is active. Deleting your account in the app removes all your data from our servers and the device. Technical backups are purged within [30] days.',
      },
    },
    {
      h: { he: 'הזכויות שלך', en: 'Your rights' },
      p: {
        he: 'את/ה רשאי/ת לעיין במידע, לתקן אותו, למחוק אותו ולבקש עותק. לפניות: [privacy@example.com]. ניתן גם להגיש תלונה לרשות להגנת הפרטיות.',
        en: 'You may access, correct, delete and request a copy of your data. Contact: [privacy@example.com]. You may also complain to your data protection authority.',
      },
    },
    {
      h: { he: 'אבטחה', en: 'Security' },
      p: {
        he: 'התקשורת מוצפנת (HTTPS), הגישה למידע מוגבלת בהרשאות ברמת השורה (RLS), ומפתחות סודיים נשמרים רק בשרת.',
        en: 'Traffic is encrypted (HTTPS), data access is restricted with row-level security, and secret keys are kept only on the server.',
      },
    },
  ],
};
