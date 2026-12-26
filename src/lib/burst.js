// First line of defence against floods. Counts requests in this instance's memory, so refusing one
// costs no database read or write. Each Cloudflare instance counts alone, so this is a ceiling on
// waste, not an exact limit; the exact per-visitor limit for POST requests is in the database.
const MAX_VISITORS = 5000; // bounds memory
let minute = 0, seen = new Map();

export function overBurst(visitor, limit, now = Date.now()) {
  const m = Math.floor(now / 60000);
  if (m !== minute || seen.size >= MAX_VISITORS) { minute = m; seen = new Map(); }
  const n = (seen.get(visitor) ?? 0) + 1;
  seen.set(visitor, n);
  return n > limit;
}
