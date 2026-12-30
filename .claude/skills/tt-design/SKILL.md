---
name: tt-design
description: Design skill for TT Coach, the Hebrew-first table-tennis training app in mobile/ (Expo, React Native, Expo Router). Use before building or changing any screen, component, color, font, icon, animation or user-facing string in the app, and whenever the user says a screen looks crowded, generic, cheap or "made by AI" (עמוס, נראה כמו AI, לא מקצועי). Sets the product read and design direction for this specific app, lists the AI tells already found in it, gives per-screen rules for the workout, home, library, progress, paywall, coach and onboarding screens, Hebrew/RTL copy and type rules, and a runnable audit script plus pre-flight checklist.
---

# TT Coach design

This skill is for one app, so it is concrete. Generic advice ("clean, modern, minimal")
is what made the app look generated in the first place. Every rule here is tied to what
the app does, who holds the phone and where they are standing.

Read `mobile/docs/DESIGN-HE.md` first: it is the design history (research, the "Arena"
redesign, the reduction pass after "זה עמוס ונראה כמו AI") and the current tokens.
This skill wins where they disagree, and any decision you settle goes back into that file.

## 0. The product read (do not skip)

**What it is.** A training app for table-tennis players. It plans a session (warm-up,
drills, cool-down), runs it with a timer, rep counter and spoken cues, then adapts the
next session from the success rate of each drill. 150+ drills, each with an animated
demo; multi-week programs; streaks and medals; a weekly summary; an AI stroke check from a
short video; a coach mode where a coach assigns plans to up to 30 athletes. Free tier,
Premium, Coach. Hebrew first (RTL), English second. Kids 13+ use it with parental consent.

**Who and where.** Club players aged 13 to 50, and their coaches. The phone sits on the
table edge, a bench or a stand one to three meters away, or is held between drills with a
sweaty hand and a paddle in the other. Halls are bright and loud. A session is 15 to 45
minutes. Coaches look at it standing up in a busy club.

**What follows from that.**
- The workout screen is read from across the table: one huge number, one label, one
  action. Spoken cues and haptics carry the rest.
- Every action that matters is reachable with one thumb, in the bottom half.
- The app is a tool between rallies, not a feed. Fewer screens, fewer words, faster.
- Coaches and parents must trust it: honest numbers, honest paywall, no dark patterns,
  no guilt (minors use it).

Emit this before designing anything:

```
APP READ: table-tennis training tool for club players and coaches, used at the table.
screen: <name>  job: <the one thing this screen is for>  read distance: <hand | 1-3 m>
bold move on this screen: <the one expressive element, or "none">
```

## 1. Direction

> **Current decision (16 Dec 2026): "clean cards".** The user sent a screenshot of another
> training app's drill library and asked for that style (generic style only: never its name,
> logo, photos or screen names). Light grey page `#F3F5F9`, white cards with a 1 px border
> `#E2E7EF` and radius 18; dark mode is deep navy `#0B1120`. One blue from the table,
> `#1F66E0`, for the primary button, selection, links, the active tab and progress; the ball
> orange only for the live workout phase and the player in pictures. One family, Assistant:
> 800 for screen titles, the wordmark and key numbers, 700 for card titles and buttons (the
> user's choice overrides the old "headings max 700" rule). Every drill has a picture
> (`assets/drill-thumbs`, rendered from its demo in the dark hall) and no two look alike:
> each category has its own camera, the drill's shots are drawn over the table, and drills
> of a category take turns between angles (`SHOTS` in `scripts/drill-videos/entry.ts`).
> Never go back to one angle for all pictures: the list read as the same picture 152 times.
> Drill videos (section 20 of `DESIGN-HE.md`, 22 December 2026): the whole frame is the hall, no white
> bars; the title and the caption sit on dark fades. Two camera places per category (`VIDEO_ANGLES`),
> mostly looking along the table because the frame is tall; the camera circles from the first (near
> real speed) to the second (slow motion) instead of cutting. Check framing with `render.js --check`
> before any full render. The racket (section 21, 23 December 2026) is a slab: rubber, wood, rubber,
> a thin wood rim on the face that is seen, a throat and a brown handle under the hand. Never go back
> to a flat disc with a light outline: edge-on it read as a white hoop. Library: a filter card
> (search, "filter by" with technique/level and clear all) and picture cards with a PRO badge,
> a level dot (green, orange, red) and an outlined "view" pill. Main tabs open with an app bar:
> our mark (the app icon's table and ball) and "TT Coach", a round settings button.
> Details in `mobile/docs/DESIGN-HE.md` section 15. Where the notes below disagree
> (paper, ink, Frank Ruhl, hairline rules, Barlow, tactile button), this decision wins.

- **Character:** fast, exact, a little fierce. Like a coach's whistle, not a gym ad.
  Banned as character words: clean, modern, sleek, minimal, premium, energetic.
- **World:** the playing hall. The table's deep blue or green top and its 2 mm white
  lines, the orange or white 40 mm celluloid ball, red and black rubber, the net post
  clamp, a flip scoreboard, the floor's dark rubber mat. Colors, shapes and the
  signature come from here, never from fitness-app templates.
- **Moments (where richness is allowed):** the live workout timer, the post-session
  result, and the drill animation. Everything else is quiet.
- **Signature:** the table's white line. A 2 px white (or ink) rule used as the one
  divider and progress language: the lines of the blue session card, the progress bar as a
  side line filling from the right, the segment ticks on the timer. Scoreboard numerals
  (Barlow Condensed) for every number that matters. Two details, used the same way
  everywhere, nothing else decorative.

**Palette (settled December 2026).** The most popular design skill on GitHub
(ui-ux-pro-max) hands every "Fitness/Gym app" orange `#F97316` on dark navy with green
for success, and the old "Arena" palette was one step from it. The app now uses:
charcoal `#1A1C21` or paper `#F4F3EF` surfaces (following the phone's setting; the user
found `#0F1012` too black); the primary button in table blue (`cta`); table blue (`accent`) for
selection, rest and the first chart series; ball orange (`live`) only for live moments
(work phase, the ball, the session ring). Any new color must name what in the hall it
comes from.

**Two colours (14 December 2026, supersedes the palette above).** After a multi-colour
pass the user said it looked even more like AI, and named what bothered them: coloured
icon tiles in rows, the condensed poster titles, the violet card. They chose two colours:
table blue (`accent`, `table`) and red rubber (`live`) on navy or pale surfaces. No
per-category colours, no coloured tiles behind icons, no third accent. Titles are Rubik
700 at 30 with no underline rule (Karantina and the white title line are gone). The
session card stays the blue table with white lines and a white ball. DESIGN-HE.md section 10.

**Type (settled December 2026).** Rubik for the interface and titles (700, 30), Barlow
Condensed for numbers. No weights above 700 in Hebrew.

## 2. Dials

`EXPRESSION 6 · MOTION 4 · DENSITY 3`. Branded content on quiet chrome. The custom tab
bar is already past "chrome lags content": it must keep 44 pt targets, safe-area insets,
press feedback and accessibility roles, and it must not get any more decoration.

Each screen gets at most one bold move. If you add a second, remove one.

## 3. Rules specific to this codebase

- Tokens live in `mobile/src/lib/theme.ts` (`colors`, `space`, `radius`, `fonts`, `type`).
  Color roles: `cta`/`onCta` primary button, `accent` table blue, `live` ball orange,
  `line` the table line, `success`/`danger` hit and miss, `gold` medals only.
  Zero hex literals in `src/app/**`. New token: add it to both themes.
- Text goes through `Txt` / `Num` from `src/components/ui.tsx`. On Android set
  `fontFamily` (`fonts.bold`, ...), never `fontWeight`: the weight is in the file.
- Icons come only from `src/components/Icon.tsx`: one stroke, one size per role
  (20 in rows, 24 in the tab bar). Icon color = its text role. No tinted icon chips.
- Strings: `t()` only. `src/lib/i18n/he.ts` is the source of truth; `en.ts` must define
  every key. Change both files in the same edit.
- RTL: rows mirror by structure, not by `left/right`. `Txt` sets `writingDirection` from
  `isRTL()`. Progress fills from the start side (right in Hebrew). Mirror only directional
  icons (chevrons, back, next); never the paddle, ball, clock, play or check.
- Premium/coach gating copy must stay true to `src/domain/entitlements.ts`. The paywall
  shows a trial line only when the store product really has a free intro price.

## 4. The tells already found in this app (baseline, fix before adding new UI)

Audit of December 2026, from `scripts/audit.sh` and a read-through:

1. **Em and en dashes in Hebrew copy.** 31 strings in `he.ts` (`adapt.*`, `pw.feature.*`,
   `week.msgSame`, `ai.step2` and more). Use a colon, a period or two sentences; ranges
   as `3 עד 10`.
2. **Gender in Hebrew copy is mixed three ways.** 12 masculine imperative labels
   (`התחל אימון`, `שמור`, `בחר סרטון`, `הירשם`), 27 strings with slash forms
   (`את/ה מחזיק/ה`, `צלם/י`, `אל תשבור/י`) and 21 plural (`בחרו`, `נסו שוב`). Pick one system (section 6) and apply it to every string.
3. **Exclamation marks** in UI strings (`pw.thanksBody`, `prog.noHistory`,
   `week.msgUp`, `week.msgSame`). Spoken cues (`wo.say*`) may keep one: they are a coach's
   voice, not interface text.
4. **Guilt and emoji in notifications.** `notif.streakBody` "אל תשבור/י את הרצף" is
   streak guilt aimed partly at minors. `🏓` and `🔥` in notification titles.
5. **`Alert.alert` for everything.** 29 calls, most of them success or error messages
   (paywall, auth, join-coach, account, AI coach). Native alerts are for destructive
   confirmations only (stop program, leave coach, remove athlete, withdraw consent, exit
   workout). Success = state change on the screen plus a success haptic. Errors = inline
   text under the control that failed, with a retry.
6. **Heebo everywhere at 800/900.** Heebo is to Hebrew what Inter is to Latin: the font
   nobody chose. Headings at 800/900 are a template tell. Hebrew headings max 700;
   hierarchy from size and color. Heavy weights only for scoreboard numerals.
   A typeface change is a brand decision: propose it with two rendered options
   (for example Rubik for the interface, or Karantina for short display titles, after
   checking an `@expo-google-fonts/*` package exists), never swap silently.
7. **Letter spacing on Hebrew labels** (`workout.tsx` phase label, button titles). Hebrew
   has no capitals; tracking adds nothing. Set 0 on Hebrew text. Codes and digits may keep it.
8. **The fitness-template palette** (section 1).
9. **7 hex literals in `src/app`** and **5 files with `ScrollView` + `.map(`** (triage:
   bounded lists like the 7-day strip are fine; the drill library and history must virtualize).

**Status after the end-to-end pass (14 December 2026):** items 1 to 8 are fixed.
Copy: 0 dashes, 0 `!` outside spoken cues, 0 slash forms, 0 masculine labels, 0 emoji
(the 19 plural hits are long sentences, which the rules allow). `Alert.alert`: 5, all
destructive confirmations. Type: Rubik, Barlow. Palette as in section 1.
Hex in `src/app`: 0. `letterSpacing`: 3, all on invite and consent codes (allowed).
Still open: the drill content in `src/domain/drills` uses masculine singular in some tips
(`ספוג את הכוח`), the legal texts keep em dashes (they wait for a lawyer's review), and
the progress history renders with `.map` (fine for the free 7 days, should virtualize if
premium users build long histories).

**Status after the "make it the best" pass (19 December 2026):** audit unchanged except
`ScrollView` + `.map(`: 6 (the new program rail on Home, a bounded list of 13). New finding:
on the web build, absolute `start`/`end` resolve as left/right (react-native-web has no RTL
context; only flex rows follow the document `dir`), so a badge placed at `start` shows
top-left in web screenshots and top-right on Android in Hebrew. Do not "fix" it with
`left`/`right`: on native, RTL swaps those too. Check badges on a device, not in the browser.
Also new: locked premium drills must show their names in store builds without a server;
they come from `src/domain/drills/teasers.json` (public columns only, written by
`npm run seed:build`).


**Status after the defects pass (22 December 2026):** copy counters all 0 (dashes, `!`
outside spoken cues, slash forms, masculine labels). The drill content is fixed: 244 tips and
descriptions moved from masculine singular commands (`שמור`, `חזור`, `ואתה משחק`) to the plural
present the descriptions already used (`שומרים`, `חוזרים`, `ומשחקים`), and em dashes left the
drill texts in both languages. Words that only look like commands stay (`מחבט סגור`, `לחץ`,
`תנועת המשך`). `Alert.alert`: 6, all destructive confirmations (sign-out now asks first,
because it clears the account's data from the device). New rules found:
- A toggle row is one control: the whole row is a `switch` for touch and screen readers;
  the switch inside is drawn only (`pointerEvents: 'none'`, hidden from accessibility). On
  the web it is drawn with two views, because a real `<input>` would be a nameless keyboard stop.
- On the web, `hitSlop` does nothing and `Alert.alert` does nothing: "small target" flags in
  web sweeps under 44 pt are expected when the control has `hitSlop`, and dialogs can only
  be checked on a device. The web build is a dev tool, not a product.
- The web build gets `src/lib/notifications.web.ts` (no-ops), so expo-notifications is not
  loaded there.
- A summary title must not say "complete" when the plan was not: "האימון נשמר" when fewer
  than 60% of the items were done (`planDone`).
Re-run the audit after every pass. Update this list when an item is fixed or a new one
is found, with the date.

## 5. Screen by screen

**Workout (`app/workout.tsx`): the most important screen.** Read at 1 to 3 m.
- One ring timer, numerals at least 88 pt (Barlow Condensed), drill name at most two
  lines, the phase as a color change (work = ball orange, rest = table blue), not as
  more text.
- One primary action (pause/resume) and the rep counter in the thumb zone, both at least
  64 pt tall. Skip and exit are secondary and away from the primary.
- Keep-awake stays on. No decorative motion: the only moving things are the timer and
  the drill animation. Haptic on phase change and on rep target reached, nothing else.
- Must work in bright light: contrast at least 7:1 for the numerals in both themes.

**Home (`app/(tabs)/index.tsx`).** Its one job: start today's session. A title that names
the day or the session (no greeting with the user's name and an emoji), the 7-day line,
one session card with one Start button, then short workouts as a plain list. No upsell
block, no tools grid, no stat triplet.

**Library.** Search, category chips, a list. Rows: name, then `category · level` in
muted text, a lock or a chevron. No icon chip at the start of rows, no badges.
Chevron only on rows that push a screen.

**Drill detail.** The animation is the moment: give it the width. Then the facts strip
(time or reps, level), then tips and common mistakes as plain lists. One Start button at
the bottom.

**Progress and weekly.** One hero number per screen (sessions this week, or minutes), with
what it compares to ("3 more than last week"). One chart, one accent, muted grid, the
current week highlighted. Medals as a quiet grid. No guilt, no red as a progress color.

**Paywall.** Honest and detailed (the user asked for more detail in December 2026): the plans first, then "what Premium includes" as seven items, each an icon, a title with its number and one or two lines, every number read from the code that does the work (catalog, `SOLO_PLANS`, `PROGRAMS`, `ADAPTIVE`, `FREE_HISTORY_DAYS`), a note under server features when no server is configured, then the free vs premium table; plan options with the real store price
and period, a trial line only when real, restore and terms as quiet links. No countdowns,
no fake discounts, no crossed-out prices, no "most popular" unless measured.

**Coach mode and AI coach.** Coaches scan many athletes: dense list, one line per athlete,
last session date and adherence as numbers. AI coach: show the result, never a robot,
sparkle or "AI-powered" label. It runs on the phone (section 23 of `DESIGN-HE.md`): no overall
grade, only "n of m measurements in range", the one thing to fix first, and a plain line about
what the camera did not see. Never claim it checks the grip, the racket or the ball.

**Match with umpire (`app/match/`).** Read at 1 to 3 m, like the workout. The scoreboard is
the table seen from the umpire's chair (`components/ScoreTable.tsx`: blue top, white edge and
centre line, the net with its posts); a tap on a half gives that player the point. That table
is the screen's one bold move. Rules live only in `domain/match.ts` (state worked out from the
list of points, so undo always works). Halves swap when the players change ends. Every call is
spoken (its own `umpireVoice` setting) and written under the table. Landscape puts the controls
beside the table. Free for everyone.

**Onboarding.** At most three steps, each asks one question that changes the plan (level,
hand, goal). No illustrated slides, no "בוא נתחיל!" voice.

**Settings, profile, legal.** Grouped lists, destructive actions last and in the danger
color, every control wired to a real setting (search for its read site before adding one).

## 6. Hebrew copy and type

- Gender: buttons and labels use a noun or infinitive (`התחלת אימון` or `להתחלה`,
  `שמירה`, `בחירת סרטון`, `הרשמה`). Longer sentences use the plural (`בחרו קטע של עד 10
  שניות`) or are phrased without addressing the reader. No slash forms.
- No exclamation marks, no em dashes, no trailing period on labels and buttons.
- No hype: מהפכני, חוויה חלקה, בלחיצת כפתור, משנה את כללי המשחק, מבוסס בינה מלאכותית.
  Say what happens: "המערכת מעלה את הקושי כשמצליחים ב-80% מהחזרות".
- One-letter prefix before a number or Latin word takes a hyphen: `ב-20 דקות`, `ה-AI`.
- Numbers: Western digits, one format per screen, units after the number with a space
  (`12 דק׳` or `12 דקות`, chosen once). Signed changes in an LTR span so the sign stays put.
- Hebrew headings line height 1.15 to 1.25 (final letters drop below the line); body 1.5.
- Table-tennis words players actually use: פורהנד, בקהנד, ספין, טופספין, בקספין, סיידספין,
  פוש (short, over the table), צ׳ופ (defensive, from a distance), בלוק, לופ, פליק, דרופ שוט,
  פאנץ׳, לוב, קאונטר, סמאש, פיבוט, הגשה, קבלה, מולטיבול, עבודת רגליים. Not דחיפה, חסימה or
  חיתוך: those are kept only as other names in the glossary, for search.
- A term used in a drill must exist in `src/domain/glossary.ts` with an explanation. Drill pages
  link each term once per screen (`linkTexts`), never every occurrence.
- Every drill has 4 or 5 `steps` (stance, incoming ball, movement, target, recovery) and one
  `success` sentence that says exactly when to press the success button.
- English strings follow the same rules in sentence case.

## 7. Motion and feedback

Press feedback on every touchable (the tactile Button's 4 px press is the house style; do
not add a second style). Native screen transitions. No entrance animation on lists, no
pulsing, no glow, no parallax. Reduced motion: drill animations show a still key frame
with a play button. Haptics: selection for chips and segmented controls, success for a
finished session, warning for a destructive confirm. Never on plain navigation.

## 8. How to run a design task with this skill

1. Product read (section 0) for the screen or screens in scope.
2. Run `bash .claude/skills/tt-design/scripts/audit.sh` from the repo root and read the
   section 4 baseline. List what applies to the screens in scope.
3. Screenshot before: the web build (`npx expo export -p web` or the dev server) in
   Playwright at 390x844, Hebrew dark and English light, `deviceScaleFactor: 1`.
4. Decide size. Many tells: fix spacing, then color, icons, copy, type, layout, details,
   motion, in that order across the whole screen. Few tells: fix only those. None: say so
   and suggest at most three refinements with exact values.
5. Brand-level changes (palette, typeface, navigation structure, tab order) are proposed
   with before and after screenshots and wait for the user's answer. Everything else is
   just done.
6. Verify: `npx tsc --noEmit`, `npx eslint src`, `npx jest`, the web flow
   (onboarding to workout to summary) with zero console errors, screenshots after.
   Say plainly which checks need a real Android device (font scale 1.3, keyboard,
   edge-to-edge insets, bright-light contrast) and were not verified.
7. Write what changed and any new decision into `mobile/docs/DESIGN-HE.md` (Hebrew), and
   update section 4 here.

## 9. Pre-flight (every box, before calling a design change done)

- [ ] `audit.sh` shows no new hits in the files you touched
- [ ] One job and at most one bold move per screen; nothing decorative left without a job
- [ ] Primary action in `cta` (table blue); ball orange only for live moments; table blue for selection and rest
- [ ] Hebrew copy: one gender system, no `!`, no em dash, no hype, prefixes with hyphen
- [ ] No new `Alert.alert` except destructive confirmations
- [ ] Touch targets at least 44 pt; workout controls at least 64 pt; thumb zone respected
- [ ] RTL checked in Hebrew and LTR in English; progress fills from the start side
- [ ] Both themes reviewed; contrast at least 4.5:1 text, 7:1 workout numerals
- [ ] Every number says what it compares to, in one format
- [ ] Paywall and marketing text true to entitlements and store data
- [ ] tsc, eslint, jest, web flow clean; device-only checks listed as not verified

## Sources and credits

Built in December 2026 from a GitHub search of design skills, adapted to this app:
- `draftbit/mobile-taste-skill` (MIT, Draftbit, Inc.): App Read, three dials, "chrome lags
  content", one bold move per screen, the mobile tell catalog, `Alert.alert` and
  permission rules.
- `heydamir/unslop` by Damir Sokolovsky (CC BY 4.0): the direction lines (character,
  world, moments, signature), the pass order, and the Hebrew rules (Heebo as the
  default nobody chose, gender-neutral labels, prefix hyphen, line heights).
- `janschaer-art/antislop-design` (MIT): thumb reach, pressed states, system settings.
- `blopa/musclog-app`'s deslop skill: the idea of a skill written for one fitness app,
  with fitness-specific information architecture (ideas only, no text copied).
- `nextlevelbuilder/ui-ux-pro-max-skill` (MIT): used as the counter-example; its fitness
  palette is the template this app must move away from.
