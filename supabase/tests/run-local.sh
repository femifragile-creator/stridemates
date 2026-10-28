#!/usr/bin/env bash
# Runs the database checks against a local Postgres. Usage: PGHOST=... PGPORT=... supabase/tests/run-local.sh
set -euo pipefail
cd "$(dirname "$0")/../.."
P="psql -U ${PGUSER:-postgres} -v ON_ERROR_STOP=1 -q"
$P -c "drop database if exists stridemates_test" -c "create database stridemates_test"
for f in supabase/tests/local_stub.sql supabase/migrations/0001_stridemates.sql supabase/seed.sql supabase/tests/scenarios.sql; do
  $P -d stridemates_test -f "$f"
done
