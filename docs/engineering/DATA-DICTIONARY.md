# Data dictionary

Cloudflare D1 (SQLite), strict tables, created by `migrations/`. No brief, caption, name, email or IP address is stored.

**Conventions:** snake_case; singular table names; `ts` is ISO 8601 UTC text; names ending `_at` are epoch seconds; `_ms` is milliseconds. Change the schema only by adding a numbered migration. Prefer adding nullable columns, so the previous version keeps working after a rollback.

## request_log: one row per API request (health checks and unknown paths excluded)
| Column | Type | Meaning |
|---|---|---|
| span_id | TEXT, key | This request |
| trace_id | TEXT, indexed | W3C trace; shown to the visitor as "Reference" |
| ts | TEXT, indexed | Start time |
| method, route | TEXT | For example `POST`, `/api/campaigns` |
| status | INTEGER | HTTP status |
| duration_ms | INTEGER | Time taken |
| visitor_hash | TEXT | Keyed hash of the IP address (its /64 network for IPv6); changes daily |
| client | TEXT | `browser`, `bot`, `other` or `unknown` |
| country | TEXT | Two letters, from Cloudflare |
| error_code | TEXT | For example `rate_limited`; empty on success |
| version | TEXT | App version |

## campaign_run: one row per calendar created
| Column | Type | Meaning |
|---|---|---|
| span_id, trace_id, ts | TEXT | As above |
| writer | TEXT | `built-in`, `ai` or `mixed` |
| campaign_month | TEXT | `YYYY-MM` |
| market | TEXT | `IN`, `GB` or `GLOBAL` |
| posts_requested, posts_planned | INTEGER | Should always match |
| rewrites, fallbacks | INTEGER | AI drafts sent back; AI drafts replaced |
| to_confirm | INTEGER | Posts needing a person's detail |
| duration_ms | INTEGER | Time taken |

## usage_counter: rate and spend limits
| Column | Type | Meaning |
|---|---|---|
| counter_key | TEXT, key | `rate:<minute>:<hash>`, `<kind>:<day>:v:<hash>` or `<kind>:<day>:site` |
| used | INTEGER | Count so far |
| expires_at | INTEGER, indexed | Purged after this |

**Retention:** logs 30 days (`LOG_RETENTION_DAYS`), counters until they expire. The purge runs daily at 03:37 UTC.

## In the browser
`localStorage["campaign-crafter.v1"]` holds the brief, calendar and approvals until "Start over". `localStorage["campaign-crafter.draft.v1"]` holds a brief still being written; it goes when a calendar is made or on "Start over".
