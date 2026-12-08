// ⚠️ CLINICAL CONTENT – needs review by a surgeon and by a palliative-care or geriatrics physician
// before launch, and by a native speaker for each language.
//
// Everything clinical lives in this one file: the legend for families, the surgeon's reminders,
// the "describe life" helper words, the calculator note, the practice cases and the "About" text.
// The app never gives treatment recommendations and never calculates risk: all drawing content
// comes from the clinician. All practice cases are fictional.
//
// To add a language: copy the "en" block, translate it, keep the same ids and the same number of
// items in every list. The tests check this.

/** The only sources cited by the app. Do not add others without review. */
export const REFERENCES = [
  { text: 'Taylor LJ, et al. JAMA Surgery. 2017.', doi: '10.1001/jamasurg.2016.5674' },
  { text: 'Kruser JM, et al. Journal of Pain and Symptom Management. 2017.', doi: '10.1016/j.jpainsymman.2016.11.014' },
  { text: 'Best Case/Worst Case: ICU. Palliative Medicine Reports. 2020.', doi: '10.1089/pmr.2020.0038' },
];

export const CLINICAL = {
  he: {
    familyIntro: 'הציור הזה נעשה יחד איתכם בשיחה עם הרופא/ה, כדי להשוות בין האפשרויות. אפשר לשמור אותו, לחזור אליו ולשאול שאלות.',
    legendIntro: 'כל קו מייצג אפשרות אחת. ככל שסימן נמצא גבוה יותר – התוצאה טובה יותר. אורך הקו מראה כמה רחב טווח התוצאות האפשריות.',
    legend: {
      best: { label: 'המקרה הטוב ביותר', text: 'מה יכול לקרות אם הדברים ילכו הכי טוב שאפשר, באופן מציאותי.' },
      likely: { label: 'המקרה הסביר ביותר', text: 'מה אנחנו מצפים שיקרה לרוב האנשים במצב כזה.' },
      worst: { label: 'המקרה הגרוע ביותר', text: 'מה יכול לקרות אם הדברים ילכו רע.' },
    },
    disclaimer: 'זה כלי לשיחה, לא טופס הסכמה.',
    checklist: [
      { id: 'choice', text: 'הצגתי בחירה בין שתי אפשרויות לפחות.' },
      { id: 'scenarios', text: 'תיארתי מקרה טוב, גרוע וסביר לכל אפשרות.' },
      { id: 'life', text: 'תיארתי איך ייראו החיים בכל תרחיש (טיפול נמרץ, אשפוז, שיקום, חזרה הביתה, אכילה, הליכה, עצמאות) – ולא רק את הסיכונים של הניתוח.' },
      { id: 'values', text: 'שאלתי מה חשוב למטופל/ת ולמשפחה.' },
    ],
    tips: [
      'המליצו רק אחרי ששמעתם מה חשוב להם.',
      'השאירו את הציור אצל המטופל/ת והמשפחה.',
    ],
    lifeChips: ['טיפול נמרץ', 'אשפוז', 'שיקום', 'חזרה הביתה', 'אכילה', 'הליכה', 'עצמאות'],
    calc: {
      title: 'מספר ממחשבון סיכון מתוקף (לא חובה)',
      value: 'תוצאה',
      valuePlaceholder: 'למשל 23%',
      source: 'שם המקור',
      sourcePlaceholder: 'למשל ACS NSQIP Surgical Risk Calculator',
      note: 'האפליקציה לא מחשבת סיכון. הזינו רק תוצאה שקיבלתם ממחשבון מתוקף, וציינו את המקור. מוצג רק לכם.',
    },
    defaultTitles: ['ניתוח', 'בלי ניתוח'],
    practiceTip: 'ספרו את הסיפור בקול, כמו ליד המיטה: "במקרה הטוב ביותר…", "במקרה הגרוע ביותר…", "מה שאני מצפה שיקרה…".',
    practice: [
      {
        id: 'perforation',
        title: 'אישה בת 89 – ניקוב מעי',
        summary: 'ניתוח מול טיפול שמתמקד בנוחות',
        vignette: [
          'גברת א׳ (דמות בדויה) בת 89. היא גרה לבד בדירה בקומה שנייה והולכת עם הליכון. הבת שלה עוזרת לה בקניות. יש לה אי-ספיקת לב והיא נוטלת תרופות לדילול דם.',
          'הבוקר היא הגיעה עם כאבי בטן קשים. בבדיקת CT נמצא ניקוב במעי הגס. היא ערה ויכולה לדבר איתך; הבת בדרך.',
        ],
        options: ['ניתוח', 'טיפול לנוחות'],
        prompts: [
          'אם תשרוד את הניתוח – איפה היא כנראה תהיה בעוד שבוע? ובעוד שלושה חודשים?',
          'האם ייתכן שתהיה לה סטומה (פתח של המעי בבטן)? מה זה אומר על היכולת שלה לגור לבד?',
          'איך עשויים להיראות הימים האחרונים עם טיפול שמתמקד בנוחות, ואיפה היא תוכל להיות?',
          'מה תשאל/י אותה כדי להבין מה הכי חשוב לה?',
        ],
      },
      {
        id: 'obstruction',
        title: 'גבר בן 92 – חסימת מעי',
        summary: 'שלוש אפשרויות: ניתוח, צינור והמתנה, או טיפול לנוחות',
        vignette: [
          'מר ב׳ (דמות בדויה) בן 92 וגר עם אשתו בדיור מוגן. הוא צריך עזרה ברחצה, אבל נהנה מהארוחות בחדר האוכל ומהליכה יומית בגינה. לפני שנים עבר ניתוח בטן.',
          'כבר יומיים הוא מקיא והבטן נפוחה. בדימות נראית חסימה של המעי הדק. תפקודי הכליות שלו גרועים מהרגיל.',
        ],
        options: ['ניתוח', 'צינור והמתנה', 'טיפול לנוחות'],
        prompts: [
          'איך תתאר/י צינור דרך האף לקיבה ואת ימי ההמתנה?',
          'מה עלול לקרות אם ההמתנה לא תעזור?',
          'איך ייראו האכילה וההליכה אחרי כל אחת מהאפשרויות?',
          'מי עוד צריך להיות שותף לשיחה הזאת?',
        ],
      },
      {
        id: 'cholecystitis',
        title: 'גבר בן 85 – דלקת בכיס המרה ומחלת ריאות קשה',
        summary: 'ניתוח מול נקז דרך העור',
        vignette: [
          'מר ג׳ (דמות בדויה) בן 85, עם מחלת ריאות חסימתית (COPD) קשה. הוא משתמש בחמצן בבית, ובחורף שעבר היה מאושפז בטיפול נמרץ. הוא גר עם בנו ומבלה את רוב היום בכורסה.',
          'יש לו דלקת חריפה בכיס המרה, ומצבו מחמיר למרות אנטיביוטיקה.',
        ],
        options: ['ניתוח', 'נקז דרך העור'],
        prompts: [
          'מה עלולים להיות עבורו הנשמה ואשפוז בטיפול נמרץ אחרי ניתוח?',
          'איך תתאר/י חיים עם נקז?',
          'איך נראה עבורו יום טוב היום?',
          'איך המקרה הסביר יכול לעזור לתאם ציפיות?',
        ],
      },
      {
        id: 'icu',
        title: 'אישה בת 78 – טיפול נמרץ, יום אחרי יום',
        summary: 'עדכון התמונה לאורך האשפוז',
        vignette: [
          'גברת ד׳ (דמות בדויה) בת 78. לפני חמישה ימים עברה ניתוח דחוף בגלל חסימה של כלי דם שמזין את המעי. היא מונשמת, הכליות שלה כושלות והיא זקוקה לתרופות לתמיכה בלחץ הדם. בעלה ושני בניה מגיעים כל יום.',
          'צייר/י את התמונה כפי שהיא היום (יום 5). אחר כך חשוב/י: במה הציור של יום 1 היה שונה?',
        ],
        options: ['המשך טיפול נמרץ', 'מעבר לטיפול לנוחות'],
        prompts: [
          'איך השתנה טווח התוצאות מאז היום הראשון?',
          'איך ייראה המקרה הטוב ביותר, באופן מציאותי, בעוד שלושה חודשים?',
          'איך תסביר/י מה השתנה, בלי מונחים רפואיים?',
          'מה למדת מהמשפחה על מה שהיא הייתה רוצה?',
        ],
      },
    ],
    about: {
      sections: [
        {
          title: 'מה זה?',
          paragraphs: [
            'מפת החלטה היא כלי עזר לשיחה בין מנתחים לבין מטופלים מבוגרים ושבריריים ובני משפחותיהם, לפני החלטה על ניתוח בסיכון גבוה. במקום רשימה של סיבוכים ואחוזים, המנתח משרטט את האפשרויות זו לצד זו ומספר, לכל אחת מהן, איך עשויים להיראות המקרה הטוב, המקרה הגרוע והמקרה הסביר – בחיי היום-יום.',
          ],
        },
        {
          title: 'איך משרטטים',
          paragraphs: [
            'לכל אפשרות (למשל ניתוח, או טיפול בלי ניתוח) מותחים קו אנכי. אורך הקו מבטא את טווח התוצאות האפשריות. כוכב בראש הקו מסמן את המקרה הטוב ביותר, ריבוע בתחתיתו את המקרה הגרוע ביותר, ואליפסה את המקרה הסביר ביותר.',
            'ליד כל סימן כותבים כמה מילים, ומספרים במילים פשוטות מה יקרה: האם יהיה צורך בטיפול נמרץ, כמה זמן יימשך האשפוז, האם יהיה שיקום, האם אפשר יהיה לחזור הביתה, לאכול, ללכת ולהיות עצמאיים.',
            'אחרי התיאור מזמינים את המטופל והמשפחה לחשוב יחד מה הכי חשוב להם, ורק אז המנתח נותן המלצה. הציור נשאר אצל המטופל.',
          ],
        },
        {
          title: 'למה לצייר ביד?',
          paragraphs: [
            'השרטוט מול המטופל מאט את השיחה, הופך את חוסר הוודאות לגלוי ונותן למשפחה משהו מוחשי לחזור אליו. לכן האפליקציה שומרת על תחושה של דף ועט – היא לא טופס למילוי.',
          ],
        },
        {
          title: 'מעקב מיום ליום',
          paragraphs: [
            'בגרסה של השיטה לטיפול נמרץ מעדכנים את הציור לאורך האשפוז. כאן אפשר לשמור גרסה לכל יום ולדפדף ביניהן, כדי שהמשפחה תראה איך התמונה משתנה.',
          ],
        },
        {
          title: 'פרטיות',
          paragraphs: [
            'אין שמות ואין פרטים מזהים – רק כינוי חופשי למקרה. כל המידע נשמר רק במכשיר הזה. אין שרת, אין מעקב ואין cookies. בהגדרות יש כפתור "מחק הכול".',
          ],
        },
      ],
      credit: {
        title: 'מי פיתח את השיטה',
        text: 'שיטת Best Case/Worst Case פותחה ונחקרה בידי מנתחים וחוקרים מאוניברסיטת ויסקונסין–מדיסון (University of Wisconsin–Madison), ביניהם Lauren J. Taylor, Jacqueline M. Kruser ו-Margaret L. Schwarze. האפליקציה הזאת היא פרויקט עצמאי: היא אינה קשורה אליהם או לאוניברסיטה, והם לא אישרו אותה.',
      },
      honesty: {
        title: 'הבהרה כנה',
        text: 'השיטה נחקרה כשהיא נעשית על דף ועט. הגרסה הדיגיטלית הזאת עוד לא נבדקה במחקר. האפליקציה לא נותנת המלצות טיפול ולא מחשבת סיכונים – כל התוכן מגיע מהמנתח.',
      },
    },
  },

  ar: {
    familyIntro: 'رُسم هذا الرسم معكم خلال الحديث مع الطبيب/ة، للمقارنة بين الخيارات. يمكنكم الاحتفاظ به والرجوع إليه وطرح الأسئلة.',
    legendIntro: 'كل خط يمثّل خيارًا واحدًا. كلما كانت العلامة أعلى كانت النتيجة أفضل. طول الخط يبيّن مدى اتساع النتائج الممكنة.',
    legend: {
      best: { label: 'أفضل حالة', text: 'ما يمكن أن يحدث إذا سارت الأمور على أفضل نحو ممكن بشكل واقعي.' },
      likely: { label: 'الحالة الأرجح', text: 'ما نتوقع أن يحدث لمعظم الناس في وضع كهذا.' },
      worst: { label: 'أسوأ حالة', text: 'ما يمكن أن يحدث إذا سارت الأمور بشكل سيئ.' },
    },
    disclaimer: 'هذه أداة للحوار، وليست نموذج موافقة.',
    checklist: [
      { id: 'choice', text: 'عرضتُ الاختيار بين خيارين على الأقل.' },
      { id: 'scenarios', text: 'وصفتُ أفضل حالة وأسوأ حالة والحالة الأرجح لكل خيار.' },
      { id: 'life', text: 'وصفتُ كيف ستبدو الحياة في كل سيناريو (العناية المركزة، المكوث في المستشفى، التأهيل، العودة إلى البيت، الأكل، المشي، الاستقلالية) – وليس مخاطر الجراحة فقط.' },
      { id: 'values', text: 'سألتُ ما هو المهم للمريض/ة وللعائلة.' },
    ],
    tips: [
      'قدّم توصيتك فقط بعد أن تسمع ما هو مهم لهم.',
      'اترك الرسم مع المريض/ة والعائلة.',
    ],
    lifeChips: ['العناية المركزة', 'المكوث في المستشفى', 'التأهيل', 'العودة إلى البيت', 'الأكل', 'المشي', 'الاستقلالية'],
    calc: {
      title: 'رقم من حاسبة مخاطر موثّقة (اختياري)',
      value: 'النتيجة',
      valuePlaceholder: 'مثلًا 23%',
      source: 'اسم المصدر',
      sourcePlaceholder: 'مثلًا ACS NSQIP Surgical Risk Calculator',
      note: 'التطبيق لا يحسب المخاطر. أدخل فقط نتيجة حصلت عليها من حاسبة موثّقة، واذكر مصدرها. تظهر لك وحدك.',
    },
    defaultTitles: ['جراحة', 'بدون جراحة'],
    practiceTip: 'اروِ القصة بصوت عالٍ كما لو كنت بجانب السرير: "في أفضل حالة…"، "في أسوأ حالة…"، "ما أتوقع أن يحدث…".',
    practice: [
      {
        id: 'perforation',
        title: 'امرأة عمرها 89 عامًا – ثقب في الأمعاء',
        summary: 'جراحة مقابل رعاية تركّز على الراحة',
        vignette: [
          'السيدة أ (شخصية خيالية) عمرها 89 عامًا. تعيش وحدها في شقة في الطابق الثاني وتمشي بمساعدة مشّاية. ابنتها تساعدها في التسوّق. لديها قصور في القلب وتتناول أدوية مميّعة للدم.',
          'وصلت هذا الصباح مع آلام شديدة في البطن. أظهر التصوير المقطعي (CT) ثقبًا في القولون. هي واعية ويمكنها التحدث معك؛ ابنتها في الطريق.',
        ],
        options: ['جراحة', 'رعاية للراحة'],
        prompts: [
          'إذا نجت من الجراحة – أين ستكون على الأرجح بعد أسبوع؟ وبعد ثلاثة أشهر؟',
          'هل من الممكن أن تحتاج إلى فغرة (فتحة للأمعاء في البطن)؟ ماذا يعني ذلك لقدرتها على العيش وحدها؟',
          'كيف قد تبدو الأيام الأخيرة مع رعاية تركّز على الراحة، وأين يمكن أن تكون؟',
          'ماذا ستسألها لتفهم ما هو الأهم بالنسبة لها؟',
        ],
      },
      {
        id: 'obstruction',
        title: 'رجل عمره 92 عامًا – انسداد في الأمعاء',
        summary: 'ثلاثة خيارات: جراحة، أنبوب وانتظار، أو رعاية للراحة',
        vignette: [
          'السيد ب (شخصية خيالية) عمره 92 عامًا ويعيش مع زوجته في سكن محمي. يحتاج إلى مساعدة في الاستحمام، لكنه يستمتع بالوجبات في غرفة الطعام وبالمشي اليومي في الحديقة. خضع لجراحة في البطن قبل سنوات.',
          'منذ يومين وهو يتقيأ وبطنه منتفخ. يُظهر التصوير انسدادًا في الأمعاء الدقيقة. وظائف الكلى لديه أسوأ من المعتاد.',
        ],
        options: ['جراحة', 'أنبوب وانتظار', 'رعاية للراحة'],
        prompts: [
          'كيف ستصف أنبوبًا عبر الأنف إلى المعدة وأيام الانتظار؟',
          'ماذا قد يحدث إذا لم ينجح الانتظار؟',
          'كيف سيبدو الأكل والمشي بعد كل خيار؟',
          'من أيضًا يجب أن يشارك في هذا الحديث؟',
        ],
      },
      {
        id: 'cholecystitis',
        title: 'رجل عمره 85 عامًا – التهاب المرارة ومرض رئوي شديد',
        summary: 'جراحة مقابل أنبوب تصريف عبر الجلد',
        vignette: [
          'السيد ج (شخصية خيالية) عمره 85 عامًا ولديه مرض انسداد رئوي مزمن (COPD) شديد. يستخدم الأكسجين في البيت، وفي الشتاء الماضي مكث في العناية المركزة. يعيش مع ابنه ويقضي معظم اليوم في الكرسي.',
          'لديه التهاب حاد في المرارة، وحالته تزداد سوءًا رغم المضادات الحيوية.',
        ],
        options: ['جراحة', 'أنبوب تصريف عبر الجلد'],
        prompts: [
          'ماذا قد يعني له التنفس الاصطناعي والمكوث في العناية المركزة بعد الجراحة؟',
          'كيف ستصف الحياة مع أنبوب تصريف؟',
          'كيف يبدو اليوم الجيد بالنسبة له الآن؟',
          'كيف يمكن أن تساعد الحالة الأرجح في ضبط التوقعات؟',
        ],
      },
      {
        id: 'icu',
        title: 'امرأة عمرها 78 عامًا – العناية المركزة، يومًا بعد يوم',
        summary: 'تحديث الصورة خلال فترة المكوث في المستشفى',
        vignette: [
          'السيدة د (شخصية خيالية) عمرها 78 عامًا. قبل خمسة أيام خضعت لجراحة طارئة بسبب انسداد وعاء دموي يغذّي الأمعاء. هي على جهاز التنفس، وكليتاها تفشلان وتحتاج إلى أدوية لدعم ضغط الدم. زوجها وابناها يزورونها كل يوم.',
          'ارسم الصورة كما هي اليوم (اليوم 5). ثم فكّر: كيف كان رسم اليوم 1 سيختلف؟',
        ],
        options: ['مواصلة العلاج المكثّف', 'الانتقال إلى رعاية للراحة'],
        prompts: [
          'كيف تغيّر نطاق النتائج منذ اليوم الأول؟',
          'كيف ستبدو أفضل حالة، بشكل واقعي، بعد ثلاثة أشهر؟',
          'كيف ستشرح ما الذي تغيّر بدون مصطلحات طبية؟',
          'ماذا تعلّمت من العائلة عمّا كانت سترغب فيه؟',
        ],
      },
    ],
    about: {
      sections: [
        {
          title: 'ما هذا؟',
          paragraphs: [
            'خريطة القرار أداة مساعدة للحوار بين الجرّاحين والمرضى المسنّين والضعفاء وعائلاتهم، قبل اتخاذ قرار بشأن جراحة عالية الخطورة. بدلًا من قائمة مضاعفات ونِسَب مئوية، يرسم الجرّاح الخيارات جنبًا إلى جنب ويروي، لكل خيار، كيف قد تبدو أفضل حالة وأسوأ حالة والحالة الأرجح في الحياة اليومية.',
          ],
        },
        {
          title: 'كيف نرسم',
          paragraphs: [
            'لكل خيار (مثل الجراحة، أو العلاج بدون جراحة) يُرسم خط عمودي. طول الخط يعبّر عن نطاق النتائج الممكنة. نجمة في أعلى الخط تشير إلى أفضل حالة، ومربّع في أسفله إلى أسوأ حالة، وشكل بيضاوي إلى الحالة الأرجح.',
            'بجانب كل علامة تُكتب بضع كلمات، ويُروى بكلمات بسيطة ما الذي سيحدث: هل ستكون هناك حاجة إلى العناية المركزة، كم سيطول المكوث في المستشفى، هل سيكون هناك تأهيل، وهل سيكون ممكنًا العودة إلى البيت والأكل والمشي والاستقلالية.',
            'بعد الوصف، يُدعى المريض والعائلة إلى التفكير معًا فيما هو الأهم بالنسبة لهم، وعندها فقط يقدّم الجرّاح توصيته. يبقى الرسم مع المريض.',
          ],
        },
        {
          title: 'لماذا الرسم باليد؟',
          paragraphs: [
            'الرسم أمام المريض يبطّئ الحديث، ويجعل عدم اليقين واضحًا، ويعطي العائلة شيئًا ملموسًا ترجع إليه. لذلك يحافظ التطبيق على إحساس الورقة والقلم – إنه ليس نموذجًا للتعبئة.',
          ],
        },
        {
          title: 'متابعة يومًا بعد يوم',
          paragraphs: [
            'في نسخة الطريقة الخاصة بالعناية المركزة يُحدَّث الرسم خلال فترة المكوث. هنا يمكن حفظ نسخة لكل يوم والتنقّل بينها، لكي ترى العائلة كيف تتغيّر الصورة.',
          ],
        },
        {
          title: 'الخصوصية',
          paragraphs: [
            'لا أسماء ولا تفاصيل تكشف الهوية – فقط اسم مستعار حر للحالة. كل المعلومات تُحفظ على هذا الجهاز فقط. لا يوجد خادم ولا تتبّع ولا ملفات تعريف ارتباط. في الإعدادات يوجد زر "حذف كل شيء".',
          ],
        },
      ],
      credit: {
        title: 'من طوّر الطريقة',
        text: 'طُوّرت طريقة Best Case/Worst Case (أفضل حالة/أسوأ حالة) ودُرست على يد جرّاحين وباحثين من جامعة ويسكونسن–ماديسون (University of Wisconsin–Madison)، من بينهم Lauren J. Taylor وJacqueline M. Kruser وMargaret L. Schwarze. هذا التطبيق مشروع مستقل: لا علاقة له بهم أو بالجامعة، ولم يوافقوا عليه.',
      },
      honesty: {
        title: 'توضيح صادق',
        text: 'دُرست الطريقة وهي تُنفَّذ بالورقة والقلم. هذه النسخة الرقمية لم تُفحص بعد في أي بحث. التطبيق لا يقدّم توصيات علاجية ولا يحسب المخاطر – كل المحتوى يأتي من الجرّاح.',
      },
    },
  },

  ru: {
    familyIntro: 'Этот рисунок сделан вместе с вами во время разговора с врачом, чтобы сравнить варианты. Его можно сохранить, вернуться к нему и задать вопросы.',
    legendIntro: 'Каждая линия – это один вариант. Чем выше знак, тем лучше исход. Длина линии показывает, насколько широк диапазон возможных исходов.',
    legend: {
      best: { label: 'Лучший сценарий', text: 'Что может произойти, если всё пойдёт настолько хорошо, насколько это реально возможно.' },
      likely: { label: 'Наиболее вероятный сценарий', text: 'Чего мы ожидаем для большинства людей в такой ситуации.' },
      worst: { label: 'Худший сценарий', text: 'Что может произойти, если всё пойдёт плохо.' },
    },
    disclaimer: 'Это инструмент для разговора, а не форма согласия.',
    checklist: [
      { id: 'choice', text: 'Я представил(а) выбор как минимум из двух вариантов.' },
      { id: 'scenarios', text: 'Я описал(а) лучший, худший и наиболее вероятный сценарий для каждого варианта.' },
      { id: 'life', text: 'Я описал(а), какой будет жизнь в каждом сценарии (реанимация, госпитализация, реабилитация, возвращение домой, еда, ходьба, самостоятельность), а не только риски операции.' },
      { id: 'values', text: 'Я спросил(а), что важно для пациента и семьи.' },
    ],
    tips: [
      'Давайте рекомендацию только после того, как услышите, что для них важно.',
      'Оставьте рисунок пациенту и семье.',
    ],
    lifeChips: ['Реанимация', 'Госпитализация', 'Реабилитация', 'Домой', 'Еда', 'Ходьба', 'Самостоятельность'],
    calc: {
      title: 'Число из валидированного калькулятора риска (необязательно)',
      value: 'Результат',
      valuePlaceholder: 'например, 23%',
      source: 'Источник',
      sourcePlaceholder: 'например, ACS NSQIP Surgical Risk Calculator',
      note: 'Приложение не рассчитывает риск. Вводите только результат, полученный в валидированном калькуляторе, и указывайте источник. Видно только вам.',
    },
    defaultTitles: ['Операция', 'Без операции'],
    practiceTip: 'Расскажите историю вслух, как у постели больного: «В лучшем случае…», «В худшем случае…», «Чего я ожидаю…».',
    practice: [
      {
        id: 'perforation',
        title: 'Женщина, 89 лет – перфорация кишки',
        summary: 'Операция или помощь, направленная на комфорт',
        vignette: [
          'Г-жа А. (вымышленный персонаж), 89 лет. Живёт одна в квартире на третьем этаже и ходит с ходунками. Дочь помогает ей с покупками. У неё сердечная недостаточность, она принимает антикоагулянты.',
          'Сегодня утром она поступила с сильной болью в животе. КТ показала перфорацию толстой кишки. Она в сознании и может с вами разговаривать; дочь едет в больницу.',
        ],
        options: ['Операция', 'Помощь для комфорта'],
        prompts: [
          'Если она переживёт операцию – где она, скорее всего, будет через неделю? Через три месяца?',
          'Возможна ли у неё стома (вывод кишки на живот)? Что это значит для её возможности жить одной?',
          'Как могут выглядеть последние дни при помощи, направленной на комфорт, и где она сможет их провести?',
          'Что вы спросите у неё, чтобы понять, что для неё важнее всего?',
        ],
      },
      {
        id: 'obstruction',
        title: 'Мужчина, 92 года – кишечная непроходимость',
        summary: 'Три варианта: операция, зонд и ожидание или помощь для комфорта',
        vignette: [
          'Г-н Б. (вымышленный персонаж), 92 года, живёт с женой в доме с уходом. Ему нужна помощь при мытье, но он любит обеды в общей столовой и ежедневные прогулки в саду. Много лет назад перенёс операцию на животе.',
          'Уже два дня у него рвота и вздутие живота. Обследование показывает непроходимость тонкой кишки. Функция почек хуже обычного.',
        ],
        options: ['Операция', 'Зонд и ожидание', 'Помощь для комфорта'],
        prompts: [
          'Как вы опишете назогастральный зонд и дни ожидания?',
          'Что может произойти, если ожидание не поможет?',
          'Как будут выглядеть еда и ходьба после каждого из вариантов?',
          'Кто ещё должен участвовать в этом разговоре?',
        ],
      },
      {
        id: 'cholecystitis',
        title: 'Мужчина, 85 лет – воспаление желчного пузыря и тяжёлая болезнь лёгких',
        summary: 'Операция или дренаж через кожу',
        vignette: [
          'Г-н В. (вымышленный персонаж), 85 лет, тяжёлая ХОБЛ. Дома пользуется кислородом, прошлой зимой лежал в реанимации. Живёт с сыном и большую часть дня проводит в кресле.',
          'У него острое воспаление желчного пузыря, и состояние ухудшается, несмотря на антибиотики.',
        ],
        options: ['Операция', 'Дренаж через кожу'],
        prompts: [
          'Что для него могут означать ИВЛ и реанимация после операции?',
          'Как вы опишете жизнь с дренажем?',
          'Как сейчас выглядит для него хороший день?',
          'Как наиболее вероятный сценарий может помочь согласовать ожидания?',
        ],
      },
      {
        id: 'icu',
        title: 'Женщина, 78 лет – реанимация, день за днём',
        summary: 'Обновление картины во время госпитализации',
        vignette: [
          'Г-жа Г. (вымышленный персонаж), 78 лет. Пять дней назад перенесла экстренную операцию из-за закупорки сосуда, питающего кишку. Она на ИВЛ, у неё почечная недостаточность, нужны препараты для поддержки давления. Муж и два сына приходят каждый день.',
          'Нарисуйте картину такой, какая она сегодня (день 5). Потом подумайте: чем отличался бы рисунок первого дня?',
        ],
        options: ['Продолжать интенсивное лечение', 'Перейти к помощи для комфорта'],
        prompts: [
          'Как изменился диапазон исходов с первого дня?',
          'Как реально будет выглядеть лучший сценарий через три месяца?',
          'Как вы объясните, что изменилось, без медицинских терминов?',
          'Что вы узнали от семьи о том, чего хотела бы она сама?',
        ],
      },
    ],
    about: {
      sections: [
        {
          title: 'Что это?',
          paragraphs: [
            '«Карта решения» – вспомогательный инструмент для разговора хирурга с пожилыми, ослабленными пациентами и их семьями перед решением об операции высокого риска. Вместо списка осложнений и процентов хирург рисует варианты рядом друг с другом и рассказывает, как для каждого из них могут выглядеть лучший, худший и наиболее вероятный сценарий в повседневной жизни.',
          ],
        },
        {
          title: 'Как рисовать',
          paragraphs: [
            'Для каждого варианта (например, операция или лечение без операции) рисуется вертикальная линия. Её длина показывает диапазон возможных исходов. Звезда вверху линии обозначает лучший сценарий, квадрат внизу – худший, овал – наиболее вероятный.',
            'Рядом с каждым знаком пишут несколько слов и простыми словами рассказывают, что произойдёт: понадобится ли реанимация, сколько продлится госпитализация, будет ли реабилитация, можно ли будет вернуться домой, есть, ходить и обходиться без посторонней помощи.',
            'После этого пациента и семью приглашают вместе подумать, что для них важнее всего, и только тогда хирург даёт рекомендацию. Рисунок остаётся у пациента.',
          ],
        },
        {
          title: 'Почему от руки?',
          paragraphs: [
            'Рисунок перед пациентом замедляет разговор, делает неопределённость видимой и даёт семье что-то осязаемое, к чему можно вернуться. Поэтому приложение сохраняет ощущение бумаги и ручки – это не анкета для заполнения.',
          ],
        },
        {
          title: 'День за днём',
          paragraphs: [
            'В версии метода для реанимации рисунок обновляют в течение госпитализации. Здесь можно сохранять версию на каждый день и листать их, чтобы семья видела, как меняется картина.',
          ],
        },
        {
          title: 'Конфиденциальность',
          paragraphs: [
            'Никаких имён и данных, позволяющих установить личность, – только условное название случая. Все данные хранятся только на этом устройстве. Нет сервера, отслеживания и cookies. В настройках есть кнопка «Удалить всё».',
          ],
        },
      ],
      credit: {
        title: 'Кто разработал метод',
        text: 'Метод Best Case/Worst Case («лучший/худший сценарий») разработали и исследовали хирурги и учёные Висконсинского университета в Мадисоне (University of Wisconsin–Madison), среди них Lauren J. Taylor, Jacqueline M. Kruser и Margaret L. Schwarze. Это приложение – независимый проект: оно не связано с ними или с университетом и не одобрено ими.',
      },
      honesty: {
        title: 'Честное уточнение',
        text: 'Метод изучался в варианте с бумагой и ручкой. Эта цифровая версия в исследованиях ещё не проверялась. Приложение не даёт рекомендаций по лечению и не рассчитывает риски – всё содержание исходит от хирурга.',
      },
    },
  },

  en: {
    familyIntro: 'This drawing was made with you during the conversation with your doctor, to compare the options. You can keep it, look at it again and bring your questions.',
    legendIntro: 'Each line is one option. The higher a mark, the better the outcome. The length of the line shows how wide the range of possible outcomes is.',
    legend: {
      best: { label: 'Best case', text: 'What could happen if things go as well as is realistically possible.' },
      likely: { label: 'Most likely case', text: 'What we expect to happen for most people in this situation.' },
      worst: { label: 'Worst case', text: 'What could happen if things go badly.' },
    },
    disclaimer: 'This is a tool for conversation, not a consent form.',
    checklist: [
      { id: 'choice', text: 'I presented a choice between at least two options.' },
      { id: 'scenarios', text: 'I described a best, worst and most likely case for each option.' },
      { id: 'life', text: 'I described what life would look like in each scenario (ICU, hospital stay, rehab, going home, eating, walking, independence) – not only the risks of surgery.' },
      { id: 'values', text: 'I asked what matters to the patient and family.' },
    ],
    tips: [
      'Recommend only after you have heard what matters to them.',
      'Leave the drawing with the patient and family.',
    ],
    lifeChips: ['ICU', 'Hospital stay', 'Rehab', 'Going home', 'Eating', 'Walking', 'Independence'],
    calc: {
      title: 'Number from a validated risk calculator (optional)',
      value: 'Result',
      valuePlaceholder: 'e.g. 23%',
      source: 'Source',
      sourcePlaceholder: 'e.g. ACS NSQIP Surgical Risk Calculator',
      note: 'The app does not calculate risk. Enter only a result you obtained from a validated calculator, and name its source. Shown only to you.',
    },
    defaultTitles: ['Surgery', 'No surgery'],
    practiceTip: 'Tell the story out loud, as you would at the bedside: “In the best case…”, “In the worst case…”, “What I expect to happen…”.',
    practice: [
      {
        id: 'perforation',
        title: 'Woman, 89 – bowel perforation',
        summary: 'Surgery versus comfort-focused care',
        vignette: [
          'Mrs. A (a fictional character) is 89. She lives alone in a second-floor apartment and walks with a walker. Her daughter helps with shopping. She has heart failure and takes blood thinners.',
          'This morning she arrived with severe abdominal pain. A CT scan shows a perforated colon. She is awake and can talk with you; her daughter is on the way.',
        ],
        options: ['Surgery', 'Comfort care'],
        prompts: [
          'If she survives surgery – where will she probably be in a week? In three months?',
          'Might she have a stoma (an opening of the bowel on the belly)? What would that mean for living alone?',
          'What might the last days look like with comfort-focused care, and where could she spend them?',
          'What would you ask her to understand what matters most to her?',
        ],
      },
      {
        id: 'obstruction',
        title: 'Man, 92 – bowel obstruction',
        summary: 'Three options: surgery, tube and wait, or comfort care',
        vignette: [
          'Mr. B (a fictional character) is 92 and lives with his wife in assisted living. He needs help with bathing, but enjoys meals in the dining room and a daily walk in the garden. He had abdominal surgery years ago.',
          'For two days he has been vomiting and his belly is swollen. Imaging shows a small-bowel obstruction. His kidney function is worse than usual.',
        ],
        options: ['Surgery', 'Tube and wait', 'Comfort care'],
        prompts: [
          'How would you describe a tube through the nose into the stomach, and the days of waiting?',
          'What might happen if waiting does not work?',
          'What would eating and walking look like after each option?',
          'Who else should be part of this conversation?',
        ],
      },
      {
        id: 'cholecystitis',
        title: 'Man, 85 – gallbladder infection and severe lung disease',
        summary: 'Surgery versus a drain through the skin',
        vignette: [
          'Mr. C (a fictional character) is 85 and has severe COPD. He uses oxygen at home and was in the ICU last winter. He lives with his son and spends most of the day in his armchair.',
          'He has acute inflammation of the gallbladder and is getting worse despite antibiotics.',
        ],
        options: ['Surgery', 'Drain through the skin'],
        prompts: [
          'What could a breathing machine and an ICU stay after surgery mean for him?',
          'How would you describe living with a drain?',
          'What does a good day look like for him now?',
          'How can the most likely case help set expectations?',
        ],
      },
      {
        id: 'icu',
        title: 'Woman, 78 – ICU, day by day',
        summary: 'Updating the picture during the hospital stay',
        vignette: [
          'Mrs. D (a fictional character) is 78. Five days ago she had emergency surgery for a blocked blood vessel to the bowel. She is on a breathing machine, her kidneys are failing and she needs medication to support her blood pressure. Her husband and two sons visit every day.',
          'Draw the picture as it is today (Day 5). Then think: how would the Day 1 drawing have been different?',
        ],
        options: ['Continue intensive care', 'Move to comfort care'],
        prompts: [
          'How has the range of outcomes changed since the first day?',
          'What would the best case realistically look like in three months?',
          'How would you explain what has changed, without medical jargon?',
          'What have you learned from the family about what she would want?',
        ],
      },
    ],
    about: {
      sections: [
        {
          title: 'What is this?',
          paragraphs: [
            'Decision Map supports the conversation between surgeons and older, frail patients and their families before a decision about high-risk surgery. Instead of a list of complications and percentages, the surgeon draws the options side by side and tells, for each one, what the best case, the worst case and the most likely case could look like in everyday life.',
          ],
        },
        {
          title: 'How the drawing works',
          paragraphs: [
            'Each option (for example surgery, or treatment without surgery) gets a vertical line. The length of the line stands for the range of possible outcomes. A star at the top marks the best case, a square at the bottom the worst case, and an oval the most likely case.',
            'Next to each mark the surgeon writes a few words and explains in plain language what would happen: whether intensive care would be needed, how long the hospital stay might be, whether there would be rehab, and whether the patient could go home, eat, walk and be independent.',
            'After describing the options, the surgeon invites the patient and family to think together about what matters most to them, and only then makes a recommendation. The drawing stays with the patient.',
          ],
        },
        {
          title: 'Why draw by hand?',
          paragraphs: [
            'Drawing in front of the patient slows the conversation down, makes uncertainty visible and gives the family something tangible to come back to. That is why this app keeps a pen-and-paper feel – it is not a form to fill in.',
          ],
        },
        {
          title: 'Day by day',
          paragraphs: [
            'In the ICU version of the method the drawing is updated during the hospital stay. Here you can keep a version for each day and page through them, so the family can see how the picture changes.',
          ],
        },
        {
          title: 'Privacy',
          paragraphs: [
            'No names and no identifying details – only a free nickname for each case. Everything is stored only on this device. There is no server, no tracking and no cookies. Settings has a “Delete everything” button.',
          ],
        },
      ],
      credit: {
        title: 'Who developed the method',
        text: 'Best Case/Worst Case was developed and studied by surgeons and researchers at the University of Wisconsin–Madison, among them Lauren J. Taylor, Jacqueline M. Kruser and Margaret L. Schwarze. This app is an independent project: it is not affiliated with them or with the University, and they have not endorsed it.',
      },
      honesty: {
        title: 'An honest note',
        text: 'The method was studied with paper and pen. This digital version has not been evaluated in research. The app gives no treatment recommendations and does not calculate risk – all content comes from the surgeon.',
      },
    },
  },
};
