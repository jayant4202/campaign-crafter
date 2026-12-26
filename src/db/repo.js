// The only module that talks to D1. Every statement uses bound parameters.
export function makeRepo(db) {
  const insert = (table, row) => {
    const cols = Object.keys(row); // fixed by the callers in this repository, never by a request
    return db.prepare(`INSERT INTO ${table} (${cols.join(", ")}) VALUES (${cols.map(() => "?").join(", ")})`).bind(...Object.values(row).map((v) => v ?? null)).run();
  };
  return {
    logRequest: (row) => insert("request_log", row),
    logRun: (row) => insert("campaign_run", row),
    /** Adds one and returns the new total, in a single atomic statement. */
    async increment(key, ttlSeconds) {
      const row = await db.prepare("INSERT INTO usage_counter (counter_key, used, expires_at) VALUES (?1, 1, ?2) ON CONFLICT (counter_key) DO UPDATE SET used = used + 1 RETURNING used")
        .bind(key, Math.floor(Date.now() / 1000) + ttlSeconds).first();
      return row.used;
    },
    /** Touches one row at most: counting them all would use up the daily read allowance. */
    ping: async () => db.prepare("SELECT counter_key FROM usage_counter LIMIT 1").first(),
    async prune(retentionDays) {
      const cutoff = new Date(Date.now() - retentionDays * 86400000).toISOString();
      await db.batch([
        db.prepare("DELETE FROM request_log WHERE ts < ?1").bind(cutoff),
        db.prepare("DELETE FROM campaign_run WHERE ts < ?1").bind(cutoff),
        db.prepare("DELETE FROM usage_counter WHERE expires_at < ?1").bind(Math.floor(Date.now() / 1000)),
      ]);
    },
  };
}
