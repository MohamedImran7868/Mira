#!/usr/bin/env bash
# Starts the server functions for tests. Needs the local Supabase: npx supabase start
set -euo pipefail
cd "$(dirname "$0")/../.."
status=$(npx supabase status -o env 2>/dev/null)
value() { sed -n "s/^$1=\"\(.*\)\"$/\1/p" <<<"$status"; }
export SUPABASE_URL=$(value API_URL)
export SUPABASE_ANON_KEY=$(value PUBLISHABLE_KEY)
export SUPABASE_SERVICE_ROLE_KEY=$(value SECRET_KEY)
export SITE_URL=${SITE_URL:-http://localhost:5173}
export CLOUDFLARE_ACCOUNT_ID=test CLOUDFLARE_API_TOKEN=test JOBS_SECRET=test-jobs-secret
export EMAIL_ADDRESS=mira@example.com EMAIL_PASSWORD="test pass"
exec npx deno run --quiet --config supabase/functions/deno.json -A tests/server/local-server.ts
