# חיבור המנויים: Google Play + RevenueCat, צעד אחרי צעד

המדריך הזה מסביר איך לגרום לכפתור "התחל ניסיון חינם" לגבות כסף אמיתי.
זה לוקח בערך שעתיים עבודה, ועוד כמה ימים של המתנה לאישורים של Google.

**למה אי אפשר לקנות ב-APK שנשלח בצ'אט?**
Google מאפשרת לשלם רק באפליקציה שהותקנה מ-Google Play. ב-APK שמותקן ישירות, כפתור הקנייה פשוט לא יכול לעבוד.
ב-APK "TT Coach (חנות)" רואים את מסך המנוי בדיוק כמו בחנות, עם המחירים, אבל במקום כפתור הקנייה כתוב שהקנייה עוד לא מחוברת.

**מה צריך לפני שמתחילים**
- שלב 2 במדריך הראשי (`docs/SETUP-HE.md`): השרת ב-Supabase. בלעדיו האפליקציה לא יודעת מי קנה.
- חשבון Google (Gmail).
- כרטיס אשראי ל-25$ (תשלום אחד בלבד), ופרטי בנק לקבלת הכסף מהמכירות.

---

## שלב א: חשבון מפתח ב-Google Play (פעם אחת)

1. נכנסים ל-https://play.google.com/console ונרשמים כמפתח.
   משלמים 25$ ומאמתים זהות (תעודה מזהה). האימות לוקח לפעמים כמה ימים.
2. **Setup ← Payments profile:** ממלאים פרטי עסק ופרטי בנק. בלי זה אי אפשר למכור מנויים.
3. חשוב לדעת: בחשבון פרטי חדש, Google דורשת **בדיקה סגורה** לפני שמותר לפרסם לכולם.
   כרגע הדרישה היא 12 בודקים שמותקנת אצלם האפליקציה במשך 14 ימים, ו-Play Console מציג את הדרישה המעודכנת.
   אפשר להתחיל לבדוק קניות עוד לפני זה (שלב ו).

## שלב ב: שם ייחודי לאפליקציה והעלאה ראשונה

1. ב-`app.json` מחליפים את `com.example.ttcoach` בשם משלך, למשל `com.yourname.ttcoach`.
   אחרי ההעלאה הראשונה לחנות **אי אפשר לשנות אותו**.
2. ב-Play Console: **Create app**. שם: TT Coach. סוג: App. בחינם (המנויים הם בתוך האפליקציה).
3. בונים גרסה לחנות (בלי `EXPO_PUBLIC_DEMO`):
   ```bash
   npm install -g eas-cli
   eas login
   eas build --profile production --platform android
   ```
   בסוף מקבלים קובץ `.aab`.
4. ב-Play Console: **Testing ← Internal testing ← Create new release**, ומעלים את קובץ ה-`.aab`.
   ההעלאה הזו נדרשת כדי ש-Google תאפשר ליצור מנויים.

## שלב ג: יצירת המנויים ב-Google Play

ב-Play Console: **Monetize with Play ← Products ← Subscriptions ← Create subscription**.

| מנוי (Product ID) | תוכנית בסיס (Base plan ID) | חידוש | מחיר בישראל | הצעה |
|---|---|---|---|---|
| `ttcoach_premium` | `monthly` | כל חודש | 29.90 ₪ | ניסיון חינם 7 ימים |
| `ttcoach_premium` | `annual` | כל שנה | 199 ₪ | ניסיון חינם 7 ימים |
| `ttcoach_coach` | `monthly` | כל חודש | 79.90 ₪ | אין |

איך עושים את זה:
1. יוצרים מנוי עם ה-Product ID `ttcoach_premium` ושם "TT Coach Premium".
2. בתוכו: **Add base plan**, מזהה `monthly`, סוג Auto-renewing, תקופה חודש אחד, ומחיר.
   כשמזינים מחיר לישראל, Google מציעה מחירים לשאר המדינות. אפשר לאשר.
3. באותה תוכנית: **Add offer**, סוג Free trial, 7 ימים, למשתמשים חדשים בלבד (New customer acquisition).
4. **Activate** לתוכנית ולהצעה.
5. חוזרים על 2–4 עבור `annual`.
6. יוצרים מנוי שני, `ttcoach_coach`, עם תוכנית `monthly` ב-79.90 ₪ ובלי ניסיון חינם.

## שלב ד: חיבור Google ל-RevenueCat

RevenueCat צריך הרשאה לבדוק מול Google מי קנה. לשם כך יוצרים "חשבון שירות" (Service account):

1. ב-https://console.cloud.google.com יוצרים פרויקט, או משתמשים בקיים.
2. **APIs & Services ← Library:** מפעילים את **Google Play Android Developer API** ואת **Google Play Developer Reporting API**.
3. **IAM & Admin ← Service accounts ← Create service account.** אחרי היצירה: **Keys ← Add key ← JSON**. נשמר קובץ JSON.
4. ב-Play Console: **Users and permissions ← Invite new users**. מזינים את כתובת המייל של חשבון השירות (נגמרת ב-`iam.gserviceaccount.com`) ונותנים לו את ההרשאות:
   - View app information and download bulk reports
   - View financial data
   - Manage orders and subscriptions
5. שימו לב: לפעמים עוברות עד 36 שעות עד ש-Google מפעילה את ההרשאות. אם RevenueCat אומר שהמפתח לא תקין, מחכים ומנסים שוב.

## שלב ה: הגדרת RevenueCat

1. נרשמים ב-https://app.revenuecat.com (חינם עד הכנסה חודשית של 2,500$).
2. יוצרים Project, ובתוכו **Add app ← Google Play**: מזינים את שם החבילה משלב ב ומעלים את קובץ ה-JSON משלב ד.
3. **Products ← Import:** מייבאים את שלוש התוכניות. הן יופיעו כך:
   `ttcoach_premium:monthly`, `ttcoach_premium:annual`, `ttcoach_coach:monthly`.
4. **Entitlements** (בדיוק בשמות האלה, האפליקציה מחפשת אותם):
   - `premium`: מצרפים את **שלושת** המוצרים (מנוי המאמן כולל גם פרימיום).
   - `coach`: מצרפים רק את `ttcoach_coach:monthly`.
5. **Offerings:**
   - `default`: מסמנים אותו כ-Current. מוסיפים חבילה מסוג **Monthly** עם `ttcoach_premium:monthly`, וחבילה מסוג **Annual** עם `ttcoach_premium:annual`.
   - `coach`: חבילה מסוג **Monthly** עם `ttcoach_coach:monthly`.
6. **API keys:** מעתיקים את המפתח הציבורי של Google, שמתחיל ב-`goog_`.
   זה מפתח שמותר לשים באפליקציה. **לא** את המפתח הסודי (`sk_`).
7. **Integrations ← Webhooks:** מוסיפים את הכתובת ואת ה-Authorization שהסקריפט `scripts/setup-backend.sh` הציג בסוף.
   ככה השרת יודע מי מנוי גם באתר ובמכשירים אחרים.

## שלב ו: בנייה עם המפתח ובדיקת קנייה

1. שומרים את המפתח:
   ```bash
   eas env:create --environment production --name EXPO_PUBLIC_REVENUECAT_ANDROID_KEY --value "goog_XXXX"
   ```
   (או מריצים שוב את `scripts/setup-backend.sh`, שכותב אותו לקובץ `.env`).
2. בונים שוב (`eas build --profile production --platform android`) ומעלים ל-Internal testing.
3. **Setup ← License testing** ב-Play Console: מוסיפים את כתובות ה-Gmail של הבודקים.
   בודקים האלה קונים בלי לשלם באמת, והמנוי מתחדש מהר כדי שאפשר יהיה לבדוק (חודש = כמה דקות).
4. ב-**Internal testing ← Testers** מוסיפים את אותן כתובות, ופותחים את קישור ההצטרפות מהטלפון.
5. מתקינים מ-Google Play (לא מקובץ APK), נכנסים למסך המנוי ולוחצים "התחל ניסיון חינם".
   הקנייה תופיע ב-RevenueCat תוך דקה, והאפליקציה תיפתח לפרימיום.

## בדיקה מהירה כשמשהו לא עובד

| מה רואים | מה בודקים |
|---|---|
| "הקנייה עוד לא מחוברת בגרסה הזו" | המפתח `goog_` לא נכנס לבנייה, או שהשרת (Supabase) לא מוגדר |
| המחירים מופיעים אבל הקנייה נכשלת | האפליקציה הותקנה מקובץ APK ולא מ-Google Play, או שהחשבון לא ב-License testing |
| אין מחירים בכלל | ה-Offering `default` לא מסומן כ-Current, או שהתוכניות ב-Play לא ב-Active |
| קנו, אבל האפליקציה לא נפתחה | שמות ה-Entitlements לא בדיוק `premium` ו-`coach` |
| עובד בטלפון אבל לא באתר | ה-Webhook ב-RevenueCat לא מוגדר |

## אייפון (אם יש חשבון Apple)

אותו רעיון: חשבון Apple Developer עולה 99$ לשנה. ב-App Store Connect יוצרים קבוצת מנויים עם אותם שלושה מנויים,
מחברים ל-RevenueCat עם מפתח In-App Purchase, מוסיפים את המוצרים לאותם Entitlements ו-Offerings,
ושומרים את המפתח הציבורי (`appl_`) ב-`EXPO_PUBLIC_REVENUECAT_IOS_KEY`.
