#!/usr/bin/env bash
# One-time backend setup for TT Coach.
#
# Run from the mobile/ folder on your own computer:   bash scripts/setup-backend.sh
#
# It asks for your keys (secret ones are typed hidden and never written to disk, except the
# public ones that go into .env), then:
#   1. links the Supabase project and applies the database schema + drill catalog
#   2. stores the server secrets (Anthropic, RevenueCat, optional email)
#   3. deploys the four Edge Functions
#   4. writes .env with the public keys the app needs
#
# Requirements: Node 20+, a Supabase account + project, and psql (PostgreSQL client) for the seed.
set -euo pipefail
cd "$(dirname "$0")/.."

say() { printf '\n\033[1;33m▶ %s\033[0m\n' "$*"; }
ask() { local v; read -r -p "$1: " v; printf '%s' "$v"; }
ask_secret() { local v; read -r -s -p "$1 (hidden): " v; echo >&2; printf '%s' "$v"; }
SB="npx --yes supabase@latest"

say "Supabase project"
echo "Dashboard → Project Settings → General → Project ID (e.g. abcdefghijklmnop)"
REF=$(ask "Project ID")
echo "Dashboard → Project Settings → API → Project API keys → anon / public"
ANON=$(ask "anon public key")
echo "Dashboard → Connect → Connection string (URI, Session pooler), with your DB password filled in"
DB_URL=$(ask_secret "Database connection string")

say "Server secrets"
echo "Anthropic Console → API keys (for the AI coach). Leave empty to skip the AI coach for now."
ANTHROPIC=$(ask_secret "ANTHROPIC_API_KEY")
echo "RevenueCat → Project settings → API keys → Secret API key (v1). Leave empty if not set up yet."
RC_SECRET=$(ask_secret "REVENUECAT_SECRET_API_KEY")
RC_HOOK=$(openssl rand -hex 24)
echo "Optional: Resend (resend.com) API key for parental-consent emails. Leave empty to skip."
RESEND=$(ask_secret "RESEND_API_KEY")
FROM=""
[ -n "$RESEND" ] && FROM=$(ask "Sender, e.g. TT Coach <consent@yourdomain.com>")

say "Public app keys (RevenueCat → API keys → public SDK keys). Leave empty if not set up yet."
RC_IOS=$(ask "RevenueCat iOS public key (appl_...)")
RC_ANDROID=$(ask "RevenueCat Android public key (goog_...)")

say "1/4 Linking project and applying the schema"
$SB login
$SB link --project-ref "$REF"
$SB db push
node scripts/build-seed.mjs
psql "$DB_URL" -v ON_ERROR_STOP=1 -q -f supabase/seed.sql
echo "Schema and drill catalog applied."

say "2/4 Storing server secrets"
args=("REVENUECAT_WEBHOOK_SECRET=$RC_HOOK" "AI_DAILY_LIMIT=10")
[ -n "$ANTHROPIC" ] && args+=("ANTHROPIC_API_KEY=$ANTHROPIC")
[ -n "$RC_SECRET" ] && args+=("REVENUECAT_SECRET_API_KEY=$RC_SECRET")
[ -n "$RESEND" ] && args+=("RESEND_API_KEY=$RESEND" "CONSENT_FROM_EMAIL=$FROM")
$SB secrets set "${args[@]}"

say "3/4 Deploying Edge Functions"
$SB functions deploy ai-coach
$SB functions deploy delete-account
$SB functions deploy revenuecat-webhook --no-verify-jwt
$SB functions deploy parental-consent --no-verify-jwt

say "4/4 Writing .env"
cat > .env <<ENV
EXPO_PUBLIC_SUPABASE_URL=https://$REF.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=$ANON
EXPO_PUBLIC_REVENUECAT_IOS_KEY=$RC_IOS
EXPO_PUBLIC_REVENUECAT_ANDROID_KEY=$RC_ANDROID
ENV

say "Done. Three things left in the dashboards:"
cat <<MSG
  • Supabase → Authentication → Sign In / Providers: turn ON "Allow anonymous sign-ins".
  • Supabase → Authentication → URL Configuration → Redirect URLs: add ttcoach://auth-callback
    (password-reset and address-confirmation links open the app there).
  • RevenueCat → Integrations → Webhooks: URL
      https://$REF.supabase.co/functions/v1/revenuecat-webhook
    Authorization header value:
      Bearer $RC_HOOK
    (Copy it now — it is not saved anywhere else.)
MSG
