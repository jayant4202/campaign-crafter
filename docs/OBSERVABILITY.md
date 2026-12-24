# Observability

- **Logs and traces:** Cloudflare Workers Logs and traces, 100% sampled and persisted. Each line is JSON with `ts`, `level`, `event`, `trace_id` and `span_id`.
- **Trace ID:** every response carries `x-trace-id` and `traceparent`. A valid incoming `traceparent` is continued. Visitors see it as "Reference" under "How this calendar was made".
- **Audit log:** D1 `request_log` and `campaign_run`, kept 30 days.
- **Privacy:** no brief text, IP address, query string or body is logged. Remaining text is masked.

| Event | Means |
|---|---|
| `request` | One per request, with status and time |
| `agent_step` | One agent finished |
| `ai_not_used`, `ai_writer_failed`, `image_failed` | AI refused by a cap, or failed; the built-in writer took over |
| `plan_rejected`, `canary_failed`, `unhandled` | A bug. Investigate |
| `pruned`, `prune_failed`, `background_failed` | Housekeeping |

## Useful queries
Follow one visitor's reference:

```bash
npx wrangler d1 execute campaign-crafter --remote --command "SELECT ts, route, status, duration_ms, error_code FROM request_log WHERE trace_id = 'PASTE_ID'"
```

Calendars per day, and any that missed the requested count (should be 0):

```bash
npx wrangler d1 execute campaign-crafter --remote --command "SELECT substr(ts,1,10) AS day, COUNT(*) AS calendars, SUM(posts_requested <> posts_planned) AS wrong_count FROM campaign_run GROUP BY day ORDER BY day DESC LIMIT 14"
```

**Daily check:** the smoke workflow runs at 03:53 UTC. GitHub emails you if it fails.
