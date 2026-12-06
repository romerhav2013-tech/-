# מדריך הקמה: מאפליקציה מוכנה לאפליקציה בחנויות

המדריך הזה מסביר מה צריך לעשות כדי ש-TT Coach תעבוד במלואה: חשבונות משתמש, סנכרון,
מאמן AI, מנויים בתשלום, והעלאה ל-Google Play ול-App Store.
הקוד כבר מוכן. מה שנשאר הוא לפתוח חשבונות על שמך ולהדביק מפתחות.

## מה צריך ומה זה עולה

| שירות | בשביל מה | עלות |
| --- | --- | --- |
| [Supabase](https://supabase.com) | חשבונות, סנכרון, מסד נתונים, השרת של מאמן ה-AI | חינם בהתחלה |
| [Expo](https://expo.dev) | בניית האפליקציה לאנדרואיד ול-iPhone בענן | חינם (מכסה חודשית) |
| [Anthropic Console](https://console.anthropic.com) | מאמן ה-AI | תשלום לפי שימוש |
| [RevenueCat](https://www.revenuecat.com) | ניהול המנויים | חינם עד הכנסה מסוימת |
| [Google Play Console](https://play.google.com/console) | פרסום בחנות של אנדרואיד | ‎25$ פעם אחת |
| [Apple Developer](https://developer.apple.com/programs/) | פרסום ב-App Store | ‎99$ לשנה |

אפשר להתחיל רק עם אנדרואיד ולהוסיף את Apple אחר כך.
מתחת לגיל 18 צריך שהורה יפתח את חשבונות התשלום (Google, Apple) על שמו.

## שלב 1: התקנה על המחשב

1. מתקינים [Node.js](https://nodejs.org) (גרסה 20 ומעלה) ו-[Git](https://git-scm.com).
2. מורידים את הקוד מ-GitHub ונכנסים לתיקייה:
   ```bash
   git clone https://github.com/romerhav2013-tech/-.git tt-coach
   cd tt-coach/mobile
   git checkout claude/table-tennis-training-app-mbr3oc
   npm install
   ```
3. מתקינים את לקוח PostgreSQL (psql): ב-Mac `brew install libpq`, ב-Windows מתקינים
   PostgreSQL מהאתר הרשמי ומסמנים רק "Command Line Tools".

## שלב 2: השרת (Supabase)

1. נרשמים ל-Supabase ויוצרים פרויקט חדש. בוחרים אזור קרוב (למשל Frankfurt) ושומרים את סיסמת מסד הנתונים.
2. מריצים בתיקייה `mobile`:
   ```bash
   bash scripts/setup-backend.sh
   ```
   הסקריפט שואל על המפתחות, אחד אחד, ואומר בדיוק איפה למצוא כל אחד בלוח הבקרה.
   מפתח שעוד אין לך (למשל RevenueCat) אפשר להשאיר ריק ולהריץ שוב אחר כך.
3. בסוף הוא מבקש שני דברים בלוחות הבקרה:
   - ב-Supabase: Authentication ← Sign In / Providers ← להפעיל **Allow anonymous sign-ins**.
   - ב-RevenueCat: להגדיר Webhook עם הכתובת והסיסמה שהסקריפט מציג.

אחרי השלב הזה עובדים: חשבונות, סנכרון וגיבוי, מאמן AI, מצב מאמן עם מתאמנים, ואישור הורים.

## שלב 3: מנויים (RevenueCat + חנויות)

1. ב-Google Play Console יוצרים אפליקציה חדשה, ובתוכה שלושה מנויים:
   - חודשי ‎29.90 ₪ עם תקופת ניסיון חינם של 7 ימים
   - שנתי ‎199 ₪ עם תקופת ניסיון חינם של 7 ימים
   - מאמן ‎79.90 ₪ לחודש
2. אותו דבר ב-App Store Connect (אם יש חשבון Apple).
3. ב-RevenueCat:
   - מחברים את שתי החנויות.
   - יוצרים שתי Entitlements: `premium` (כל שלושת המנויים) ו-`coach` (רק מנוי המאמן).
   - יוצרים Offering בשם `default` עם החבילות החודשית והשנתית, ו-Offering בשם `coach` עם מנוי המאמן.
4. מעתיקים את המפתחות הציבוריים (appl_..., goog_...) ומריצים שוב את הסקריפט, או מוסיפים אותם ידנית לקובץ `.env`.

## שלב 4: בנייה והעלאה לחנויות

```bash
npm install -g eas-cli
eas login
eas init
eas env:create --environment production --name EXPO_PUBLIC_SUPABASE_URL --value "https://XXXX.supabase.co"
# חוזרים על השורה הזו לכל משתנה בקובץ .env
eas build --profile production --platform android
eas submit --platform android
```

לפני הבנייה הראשונה משנים ב-`app.json` את `com.example.ttcoach` לשם ייחודי משלך,
למשל `com.yourname.ttcoach`. אחרי ההעלאה לחנות אי אפשר לשנות אותו.

מה עוד החנויות מבקשות:
- **מדיניות פרטיות בכתובת אינטרנט:** את הטקסט מ-`src/content/legal.ts` מעלים לאתר.
  ממלאים את השדות בסוגריים מרובעים (שם העסק, כתובת, מייל) ומבקשים מעורך דין לעבור עליו.
- **צילומי מסך, תיאור ואייקון:** האייקון הנוכחי זמני.
- **שאלון גילאים ופרטיות:** האפליקציה מיועדת מגיל 12, יש בה רכישות ואין בה פרסומות.

## בדיקה בלי שרת: התקנת ה-APK על אנדרואיד

קובץ `TT-Coach-demo.apk` הוא גרסת הדגמה: כל תכונות הפרימיום והמאמן פתוחות בה, הכול נשמר בטלפון, ובלי חשבונות ובלי מאמן AI.

1. מעבירים את הקובץ לטלפון (מייל לעצמך, Google Drive, או ישירות מהשיחה).
2. פותחים אותו. אנדרואיד ישאל אם לאפשר התקנה ממקור לא מוכר: מאשרים לאפליקציה שממנה פתחת את הקובץ.
3. אם מופיעה אזהרה של Play Protect: "פרטים נוספים" ← "להתקין בכל זאת".
   זה קורה כי הקובץ לא הגיע מהחנות.

## הבנייה של גרסת ההדגמה

```bash
EXPO_PUBLIC_DEMO=1 npx expo export --platform web   # אתר הדגמה
eas build --profile demo --platform android          # APK הדגמה
```

אסור לבנות עם `EXPO_PUBLIC_DEMO=1` גרסה לחנות: היא פותחת את כל התכונות בלי תשלום.
