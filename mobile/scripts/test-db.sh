#!/usr/bin/env bash
# Runs the SQL tests (RLS rules, limits, triggers) on a throwaway local Postgres.
#
#   PGHOST=/tmp PGPORT=5432 PGUSER=postgres bash scripts/test-db.sh
#
# Needs psql and a Postgres 15+ server where you can create databases (not your Supabase
# project). Each suite gets a fresh database "tt_rules_test" with a stand-in for what
# Supabase provides (supabase/tests/supabase_stub.sql) and every migration in order:
#   1. rls_test.sql, after the seed: who can read and write what
#   2. behaviour.sql: the limits and checks added in 0003_hardening
# Every check raises on failure, so the script stops at the first one that fails.
set -euo pipefail
cd "$(dirname "$0")/.."
DB=tt_rules_test
PSQL=(psql -v ON_ERROR_STOP=1 -q -X)
export PGOPTIONS='--client-min-messages=warning' # setup notices are noise
trap '"${PSQL[@]}" -d postgres -c "drop database if exists $DB" >/dev/null 2>&1 || true' EXIT

fresh() {
  "${PSQL[@]}" -d postgres -c "drop database if exists $DB" -c "create database $DB"
  "${PSQL[@]}" -d "$DB" -f supabase/tests/supabase_stub.sql
  for f in supabase/migrations/*.sql; do "${PSQL[@]}" -d "$DB" -f "$f"; done
}

echo "== RLS rules (supabase/tests/rls_test.sql)"
fresh
"${PSQL[@]}" -d "$DB" -f supabase/seed.sql >/dev/null
"${PSQL[@]}" -d "$DB" -t -A -f supabase/tests/rls_test.sql | grep -v '^$'

echo "== Limits and checks (supabase/tests/behaviour.sql)"
fresh
PGOPTIONS='--client-min-messages=notice' "${PSQL[@]}" -d "$DB" -f supabase/tests/behaviour.sql 2>&1 >/dev/null | sed -n 's/.*NOTICE:  //p'

echo "All database checks passed."
