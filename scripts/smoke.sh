#!/usr/bin/env bash
# Live checks against a deployed Campaign Crafter. Usage: bash scripts/smoke.sh <base-url>
# Makes one calendar with the free built-in writer and a few requests the server must refuse. Safe to
# run against production at any time. SITE_HOST (optional) adds a TLS certificate check.
# If AI has been switched on, the calendar check is skipped, because it would spend the AI allowance.
set -uo pipefail
BASE="${1:?usage: smoke.sh <base-url>}"; BASE="${BASE%/}"
SITE_HOST="${SITE_HOST:-}"
pass=0; fail=0
tmp=$(mktemp -d); trap 'rm -rf "$tmp"' EXIT

ok() { pass=$((pass + 1)); echo "  ✓ $1"; }
bad() { fail=$((fail + 1)); echo "  ✗ $1"; [[ -n "${GITHUB_ACTIONS:-}" ]] && echo "::error title=Smoke test::$1"; }
fetch() { local name=$1; shift; curl -sS --max-time 30 -D "$tmp/$name.h" -o "$tmp/$name.b" -w '%{http_code}' "$@" 2>/dev/null || echo 000; }
header() { grep -i "^$2:" "$tmp/$1.h" | head -1 | cut -d' ' -f2- | tr -d '\r'; }
expect() { [[ "$2" == "$3" ]] && ok "$1 → $3" || bad "$1: expected $3, got $2"; }
expect_header() { local v; v=$(header "$1" "$2"); [[ "$v" == *"$3"* ]] && ok "$2 contains '$3'" || bad "$2: expected '$3', got '${v:-missing}'"; }

echo "Smoke test: $BASE"
echo "Health"
expect "GET /api/health" "$(fetch health "$BASE/api/health")" 200
grep -q '"status":"ok"' "$tmp/health.b" && ok "status ok" || bad "health: $(head -c 300 "$tmp/health.b")"
grep -q '"agents":"ok"' "$tmp/health.b" && ok "agent canary gave 2 + 2 + 3 + 2" || bad "agent canary failed"
if [[ -n "${GITHUB_ACTIONS:-}" ]]; then grep -qE '"commit":"[0-9a-f]{7,40}"' "$tmp/health.b" && ok "commit reported" || bad "health has no build commit"; fi
grep -q '"visitorKey":"set"' "$tmp/health.b" && ok "visitor key set" || bad "VISITOR_HASH_KEY is missing: add it as a runtime secret (docs/engineering/SETUP.md)"
[[ "$(header health x-trace-id)" =~ ^[0-9a-f]{32}$ ]] && ok "trace id present" || bad "trace id missing"

echo "Page and headers"
expect "GET /" "$(fetch home "$BASE/")" 200
grep -q "Campaign Crafter" "$tmp/home.b" && ok "home page renders" || bad "home page has no title"
expect_header home content-security-policy "script-src 'self'"
expect_header home content-security-policy "frame-ancestors 'none'"
expect_header home strict-transport-security "max-age=63072000"
expect_header home x-content-type-options "nosniff"
for a in privacy licence styles.css js/app.js js/shared/art.js fonts/gabarito.woff2 favicon.svg; do expect "GET /$a" "$(fetch a "$BASE/$a")" 200; done

echo "Scanner probes (plain 404, never the home page)"
for p in /.env /.git/HEAD /wp-login.php /api/nope; do expect "GET $p" "$(fetch p "$BASE$p")" 404; done

echo "Refusals"
expect "cross-site POST" "$(fetch x -X POST -H 'content-type: application/json' -H 'origin: https://evil.example' --data '{}' "$BASE/api/campaigns")" 403
expect "wrong content type" "$(fetch x -X POST -H 'content-type: text/plain' --data 'x' "$BASE/api/campaigns")" 415
expect "empty brief" "$(fetch x -X POST -H 'content-type: application/json' --data '{"brief":{}}' "$BASE/api/campaigns")" 422

echo "Main journey"
fetch cfg "$BASE/api/config" >/dev/null
if grep -q '"ai":true' "$tmp/cfg.b"; then echo "  ! AI is on, so the calendar check was skipped. Confirm the spend controls (SECURITY.md)."
else
  month=$(date -u -d "$(date -u +%Y-%m-15) +1 month" +%Y-%m 2>/dev/null || date -u -v15d -v+1m +%Y-%m)
  body='{"brief":{"brand":"Smoke Test Club","description":"Smoke Test Club is a cricket team for everyone.","goals":"Grow awareness","audience":"Cricket fans","outcomes":"Promote team shirts","cadence":"2 post per week for first two weeks and 3 post in next week and 2 post in last week","market":"IN","month":"'"$month"'"}}'
  expect "POST /api/campaigns" "$(fetch run -X POST -H 'content-type: application/json' --data "$body" "$BASE/api/campaigns")" 200
  n=$(grep -o '"date":"' "$tmp/run.b" | wc -l | tr -d ' ')
  expect "posts in the calendar" "$n" 9
fi

if [[ -n "$SITE_HOST" ]]; then
  echo "TLS ($SITE_HOST)"
  if echo | openssl s_client -servername "$SITE_HOST" -connect "$SITE_HOST:443" 2>/dev/null | openssl x509 -noout -checkend 1209600 >/dev/null 2>&1; then ok "certificate valid for 14 more days"; else bad "certificate missing or expiring within 14 days"; fi
fi
echo; echo "$pass passed, $fail failed"
[[ "$fail" -eq 0 ]]
