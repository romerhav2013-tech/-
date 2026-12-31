# TT Coach — table-tennis training app (iOS / Android)

A freemium training app for table-tennis players aged 12–60 and their coaches.
Hebrew (RTL) and English, dark and light themes.

**Stack:** React Native + Expo (Expo Router) · Supabase (auth, Postgres + RLS, Edge Functions,
storage) · RevenueCat (App Store / Google Play subscriptions) · Claude for the AI coach.

> **מדריך הקמה בעברית, צעד-צעד:** [docs/SETUP-HE.md](docs/SETUP-HE.md)
> **חיבור המנויים (Google Play + RevenueCat):** [docs/SUBSCRIPTIONS-HE.md](docs/SUBSCRIPTIONS-HE.md)
> Quick backend setup: `bash scripts/setup-backend.sh` (asks for your keys, then does §3 for you).

| Free | Premium (29.90 ₪/mo · 199 ₪/yr, 7-day trial) | Coach (79.90 ₪/mo) |
| --- | --- | --- |
| 10 basic drills with animated demos | Full drill library (172) with animated demos | Everything in Premium |
| Workout timer with voice cues, beeps, haptics | 4–12 week programs (Zero to League, Winning Serves, Competition Prep) | Up to 30 athletes |
| History for the last 7 days | AI technique feedback from a clip | Send personal plans, track each athlete |
| Streak, badges, reminders, weekly summary | Adaptive next workout · advanced stats · cloud sync & backup | |

The app works **with no account and no backend**: everything is stored on the device first.
Supabase and RevenueCat add accounts, sync, purchases and the AI coach when configured.

---

## 1. Run it

Requirements: Node 20+, npm, and for devices Xcode (iOS) / Android Studio, or an Expo dev build.

```bash
cd mobile
npm install
cp .env.example .env        # fill in later; the app runs without it
npm run typecheck && npm test
npx expo start              # press i / a, or scan with a development build
npm run web                 # quick look in a browser (no purchases there)
```

`react-native-purchases`, notifications and camera need a **development build**
(`npx expo run:ios` / `npx expo run:android`, or EAS — see §5). Expo Go can't run purchases.

In development builds, the Developer section at the bottom of the Profile tab has a switch that unlocks Premium without a
store (`__DEV__` only; it isn't in release builds).

## 2. Project layout

```
src/
  app/            Expo Router screens: (tabs)/ home, library, AI coach, progress, profile;
                  workout, summary, paywall, auth, consent, onboarding, settings, weekly,
                  drill/[id], programs/, session/[id], coach-mode/, legal/
  domain/         Pure TypeScript logic, no React: workout engine, adaptive plan, stats,
                  streaks & badges, reminders, paywall rules, age rules, programs, drills.
                  Fully unit-tested (src/domain/__tests__).
  providers/      AppState (local-first data), Auth (Supabase), Subscription (RevenueCat)
  lib/            i18n (he.ts is the source; en.ts must have every key), theme, storage,
                  speech, sounds, notifications, sync, Supabase & RevenueCat clients
  components/     UI kit (ui.tsx), icons, charts, legal document renderer
  content/        Terms & Privacy texts (templates, see §7)
supabase/
  migrations/     Schema, RLS policies, RPCs, triggers, storage bucket
  seed/           Premium drill catalog (JSON) → `npm run seed:build` → seed.sql
  functions/      revenuecat-webhook, delete-account, parental-consent
  tests/          SQL tests for the RLS rules
```

Key design choices:

- **Premium content is enforced on the server.** Premium drills are only in the database,
  readable through RLS when the user has an active entitlement. Locked drills come from a
  `drill_teasers` view (name and level only). Demo videos live in a private bucket.
- **Entitlements** come from RevenueCat on the device and from the `entitlements` table on the
  server (written only by the `revenuecat-webhook` function). The app uses both.
- **Guests can buy.** The app signs in anonymously to Supabase before a purchase, so the
  RevenueCat app user id is the Supabase user id. Later the user can attach email + password
  (Profile → Account) to keep the purchase on other devices.
- **Workout engine** (`domain/workoutEngine.ts`) is a pure, timestamp-based state machine, so
  the timer stays right after the app is backgrounded or the phone is locked.

## 3. Supabase

1. Create a project at supabase.com and install the CLI.
2. Link the project and push the schema and seed:
   ```bash
   cd mobile
   supabase link --project-ref YOUR-REF
   supabase db push                      # runs supabase/migrations
   npm run seed:build                    # regenerates supabase/seed.sql from the JSON
   psql "$DATABASE_URL" -f supabase/seed.sql
   ```
3. In the dashboard: **Authentication → Sign In / Providers → allow anonymous sign-ins**, and
   keep Email enabled. Under **Authentication → URL Configuration → Redirect URLs**, add
   `ttcoach://auth-callback`: password-reset and confirmation links open the app on that
   screen (`src/app/auth-callback.tsx`).
4. Set the Edge Function secrets and deploy:
   ```bash
   supabase secrets set \
     REVENUECAT_SECRET_API_KEY=...        # RevenueCat v1 secret key
     REVENUECAT_WEBHOOK_SECRET=...        # any long random string, also set in RevenueCat
   # optional
   supabase secrets set \
     RESEND_API_KEY=... CONSENT_FROM_EMAIL="TT Coach <consent@yourdomain>" \
     CONSENT_PAGE_URL=https://yourdomain/consent PRIVACY_URL=https://yourdomain/privacy
   supabase functions deploy delete-account
   supabase functions deploy revenuecat-webhook --no-verify-jwt
   supabase functions deploy parental-consent --no-verify-jwt
   ```
5. Put the project URL and **anon** key into `.env` (`EXPO_PUBLIC_SUPABASE_URL`,
   `EXPO_PUBLIC_SUPABASE_ANON_KEY`). Never put a service-role or secret key in the app.
6. Upload demo videos to the private `drill-videos` bucket, using the paths in each drill's
   `video_path`.

**Testing the database rules on a local Postgres** (no Supabase needed):

```bash
PGHOST=/tmp PGUSER=postgres bash scripts/test-db.sh    # prints "All database checks passed."
```

It loads a stand-in for Supabase's auth and storage schemas (`supabase/tests/supabase_stub.sql`)
and every migration into a fresh database, then runs `rls_test.sql` (who can read and write
what) and `behaviour.sql` (the 16+ age gate, the AI coach daily limit, consent attempts, size
limits, server-set `updated_at`, coach invite codes and the limit on guessing them).

### Edge Functions

| Function | What it does |
| --- | --- |
| `revenuecat-webhook` | Called by RevenueCat webhooks and by the app after a purchase/restore. Always re-reads the subscriber from the RevenueCat API before writing `entitlements`. |
| `delete-account` | In-app account deletion: deletes the RevenueCat subscriber, then the auth user (all rows cascade). |
| `parental-consent` | Emails the parent of a user under 16 a 6-digit code (stored only as a salted hash, 5 attempts). The child types it in the app (`verify_code`) and the profile is marked as approved. If `CONSENT_PAGE_URL` is set, the email also links to an approve/decline page; the `*.supabase.co` domain serves HTML as plain text, so host that page on your own domain. Without Resend configured nothing is sent: the app says so and the code is only logged. Builds without a server use an on-device parent approval instead (adult check + name + guardian confirmation), which can be withdrawn from the consent screen. |

### AI coach (no server)

The stroke check runs on the device, so it needs no key and no account:

| Part | Where |
| --- | --- |
| Finding the body in a clip | Android: `modules/stroke-pose` (Kotlin, MediaPipe Pose Landmarker). Web: `src/lib/pose.web.ts`, same model. iOS: not built yet, the screen says so and the paywall leaves the feature out. |
| Finding strokes and measuring them | `src/domain/stroke/analyze.ts`, plain functions with tests |
| What the coach says | `src/domain/stroke/feedback.ts`, one text per measurement and side |

MediaPipe reports usage statistics to Google by default. The module's `AndroidManifest.xml`
removes the sender, because the app promises that nothing about a clip leaves the phone. Keep
that when updating the library.

`npm run build:web` copies the model and MediaPipe's browser files to `public/pose` and exports
the web build. If the web host refuses `.task` files (the public demo page does, with a 415), build
with `EXPO_PUBLIC_NO_POSE=1` and leave `pose/` out: the AI coach screen then says that it is not
available there. The `ai_feedback` table from the first version of the feature is unused.

## 4. RevenueCat & store products

1. Create products in App Store Connect and Google Play:
   - Monthly 29.90 ₪ with a **7-day free trial** (introductory offer / free-trial phase)
   - Annual 199 ₪ with a **7-day free trial**
   - Coach monthly 79.90 ₪
2. In RevenueCat:
   - Entitlements: `premium` (monthly + annual + coach) and `coach` (coach only).
   - Offering `default` (set as current): packages `$rc_monthly` and `$rc_annual`.
   - Offering `coach`: package `$rc_monthly` → coach product.
   - Webhook: URL `https://YOUR-REF.supabase.co/functions/v1/revenuecat-webhook`,
     Authorization header `Bearer <REVENUECAT_WEBHOOK_SECRET>`.
3. Put the public SDK keys in `.env`: `EXPO_PUBLIC_REVENUECAT_IOS_KEY`,
   `EXPO_PUBLIC_REVENUECAT_ANDROID_KEY`.

Prices on the paywall come from the store (localized). The values in `domain/paywall.ts` are
only shown when the store can't be reached. The paywall has a close button, restore purchases,
a free vs. premium comparison and links to the terms. It opens after the 3rd completed workout
(once) and whenever a locked feature is tapped.

## 5. Builds (EAS)

```bash
npm i -g eas-cli
eas login
eas init
eas build --profile preview --platform android     # installable APK for testers
eas build --profile production --platform all      # store builds
eas submit --platform ios   # / android
```

Profiles are in `eas.json`. The `demo` profile sets `EXPO_PUBLIC_DEMO=1` (everything unlocked,
premium catalog bundled, no server needed) — for showing the app only, never for the stores.
Normal builds don't contain the premium catalog: the demo check is inlined at build time and
the `require` is removed.

Before release, set a real `ios.bundleIdentifier` / `android.package` in `app.json`
(they are `com.example.ttcoach` now) and replace the placeholder icon and splash in
`assets/images`. For `EXPO_PUBLIC_*` values in EAS, add them as EAS environment variables.

## 6. Privacy, age and accounts

- Age is asked at onboarding. Under 12: the app can't be used. 12–15: local use only until a
  parent approves by email; then sync, account and the AI coach turn on. The server enforces
  this too (`cloud_allowed()` in RLS; the birth date can be set only once).
- Account deletion: Profile → Account → Delete account (also deletes server data).
- Reminders are local notifications at the user's usual training time. They can be turned off
  in Settings. The weekly summary arrives on Sundays at 19:00.

## 7. What is still needed before launch

This is a complete codebase, not a finished product. Still to do:

- **Content:** 172 drills are included (10 free + 162 premium) with text, tips and common
  mistakes in both languages, and every drill has an animated top-down demo
  (`src/domain/drills/animSpecs.ts`, drawn by `src/components/DrillAnimation.tsx`). Filmed videos
  are optional: upload one to the `drill-videos` bucket at the drill's `videoPath` and premium
  users get a Video / Demo toggle on that drill.
- **Legal:** `src/content/legal.ts` holds Terms and Privacy **templates** with `[placeholders]`
  (company name, address, contact). Have a lawyer review them before release, and publish the
  same texts on a website (the stores require a privacy-policy URL).
- **Testing on devices:** typecheck, unit tests, the SQL tests (`scripts/test-db.sh`) and web
  walkthroughs were run.
  Native builds, real purchases, notifications and camera have not been tested on phones yet.
- **Store setup:** products, trial, screenshots and review notes (explain the free tier and
  the anonymous purchase flow).
- **Branding:** the app icon and splash are simple placeholders.

## Scripts

| Command | Purpose |
| --- | --- |
| `npm start` | Expo dev server |
| `npm run ios` / `npm run android` | Native development build |
| `npm run web` | Web preview |
| `npm run typecheck` | TypeScript |
| `npm test` | Unit tests (domain logic, i18n completeness) |
| `npm run seed:build` | Build `supabase/seed.sql` from `supabase/seed/drills.premium.json` |
| `bash scripts/test-db.sh` | SQL tests for the RLS rules and limits on a local Postgres |
