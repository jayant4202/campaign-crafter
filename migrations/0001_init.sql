-- Campaign Crafter: usage and audit data only. Briefs, captions and contact details are never stored.
-- Columns are documented in docs/engineering/DATA-DICTIONARY.md. Times are ISO 8601 UTC text, or epoch seconds
-- where the name ends in _at.
CREATE TABLE IF NOT EXISTS request_log (
  span_id      TEXT PRIMARY KEY,
  trace_id     TEXT NOT NULL,
  ts           TEXT NOT NULL,
  method       TEXT NOT NULL,
  route        TEXT NOT NULL,
  status       INTEGER NOT NULL,
  duration_ms  INTEGER NOT NULL,
  visitor_hash TEXT,
  client       TEXT,
  country      TEXT,
  error_code   TEXT,
  version      TEXT NOT NULL
) STRICT;
CREATE INDEX IF NOT EXISTS idx_request_log_trace ON request_log (trace_id);
CREATE INDEX IF NOT EXISTS idx_request_log_ts ON request_log (ts);

CREATE TABLE IF NOT EXISTS campaign_run (
  span_id         TEXT PRIMARY KEY,
  trace_id        TEXT NOT NULL,
  ts              TEXT NOT NULL,
  writer          TEXT NOT NULL CHECK (writer IN ('built-in', 'ai', 'mixed')),
  campaign_month  TEXT NOT NULL,
  market          TEXT NOT NULL,
  posts_requested INTEGER NOT NULL,
  posts_planned   INTEGER NOT NULL,
  rewrites        INTEGER NOT NULL DEFAULT 0,
  fallbacks       INTEGER NOT NULL DEFAULT 0,
  to_confirm      INTEGER NOT NULL DEFAULT 0,
  duration_ms     INTEGER NOT NULL
) STRICT;
CREATE INDEX IF NOT EXISTS idx_campaign_run_ts ON campaign_run (ts);

CREATE TABLE IF NOT EXISTS usage_counter (
  counter_key TEXT PRIMARY KEY,
  used        INTEGER NOT NULL DEFAULT 0,
  expires_at  INTEGER NOT NULL
) STRICT;
CREATE INDEX IF NOT EXISTS idx_usage_counter_expires ON usage_counter (expires_at);
