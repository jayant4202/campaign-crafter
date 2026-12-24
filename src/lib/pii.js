// Personal-data protection: redaction for logs and one-way pseudonyms for rate limits.
// Trimmed from the portfolio's lib/edge/pii.js. The encryption half is left out because this app stores
// no brief, caption or contact detail on the server (SECURITY.md → Personal data).
const enc = new TextEncoder();


// ---------- Redaction ----------
// Indian identifiers first, so their digits are not half-matched by the phone pattern.
const PAN = /\b[A-Za-z]{5}\d{4}[A-Za-z]\b/g;
const AADHAAR = /(?<![\w])\d{4}[\s-]?\d{4}[\s-]?\d{4}(?![\w])/g;
// Card numbers: 13–19 digits, optionally grouped by spaces or dashes.
const CARD = /(?<![\w])(?:\d[\s-]?){12,18}\d(?![\w])/g;
// Bank account numbers following an explicit label ("a/c", "account no").
const ACCOUNT = /\b(a\/c|acct|account)(\s*(?:no\.?|number|#)?\s*[:\-]?\s*)\d{6,18}\b/gi;
const UPI_ID = /\b[A-Za-z0-9._-]{2,64}@(?:ok)?[A-Za-z]{2,32}\b/g;
// Emails are found by a linear scan from each "@" (see redactEmails), not by one free-floating regex:
// /[A-Za-z0-9._%+-]+@…/g retries the unbounded local part from every start position, which is
// quadratic on a long run of local-part characters with no "@" (CodeQL js/polynomial-redos, CWE-1333).
const EMAIL_LOCAL_CHAR = /^[A-Za-z0-9._%+-]$/;
const EMAIL_DOMAIN = /^[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}/; // anchored: tried once per "@"
const EMAIL_DOMAIN_MAX = 255; // RFC 5321 limit; also bounds the work per "@"

/** Same matches as the former EMAIL regex (leftmost, non-overlapping, greedy), in linear time. */
function redactEmails(text) {
  let at = text.indexOf("@");
  if (at < 0) return text;
  let out = "";
  let last = 0; // end of the previous match: a new local part cannot start before it
  for (; at >= 0; at = text.indexOf("@", at + 1)) {
    let start = at;
    while (start > last && EMAIL_LOCAL_CHAR.test(text[start - 1])) start--;
    if (start === at) continue; // no local part
    const domain = EMAIL_DOMAIN.exec(text.slice(at + 1, at + 1 + EMAIL_DOMAIN_MAX));
    if (!domain) continue;
    out += `${text.slice(last, start)}[email]`;
    last = at + 1 + domain[0].length;
    at = last - 1;
  }
  return out + text.slice(last);
}
// Phone numbers: optional country code, then 10 digits, allowing spaces/dashes in common spots.
// Not followed by a letter/digit or by ".<digit>" (a decimal), but a full stop ending a sentence is fine.
const PHONE = /(?<![\w/.])(?:\+\d{1,3}[\s-]?)?(?:\d[\s-]?){9}\d(?!\w)(?!\.\d)/g;
// IPv4 not preceded by "/" or "." (so browser versions such as "Chrome/131.0.0.0" are kept).
const IPV4 = /(?<![\w/.])(?:(?:25[0-5]|2[0-4]\d|1?\d?\d)\.){3}(?:25[0-5]|2[0-4]\d|1?\d?\d)(?![\w.])/g;
// IPv6 candidates (full or "::"-compressed). Only redacted if they contain "::" or a hex letter, so
// clock times such as "10:15:03" are left alone.
const IPV6 = /(?<![\w:])(?:[0-9a-fA-F]{0,4}:){2,7}[0-9a-fA-F]{0,4}(?![\w:])/g;
const ipv6OrKeep = (m) => ((m.includes("::") || /[a-f]/i.test(m)) && /[0-9a-f]/i.test(m) ? "[ip]" : m);

/** Replaces emails, UPI IDs, account, PAN, card, Aadhaar and phone numbers, and IP addresses with placeholders. */
export function redactPII(text) {
  if (typeof text !== "string" || text.length === 0) return text;
  return redactEmails(text)
    .replace(UPI_ID, "[upi-id]")
    .replace(ACCOUNT, "$1$2[account]")
    .replace(PAN, "[pan]")
    .replace(CARD, "[card]")
    .replace(AADHAAR, "[aadhaar]")
    .replace(IPV6, ipv6OrKeep)
    .replace(IPV4, "[ip]")
    .replace(PHONE, "[phone]");
}

/** Deep-redacts every string inside a plain object or array (numbers, booleans and null pass through). */
export function redactDeep(value) {
  if (typeof value === "string") return redactPII(value);
  if (Array.isArray(value)) return value.map(redactDeep);
  if (value && typeof value === "object") {
    const out = {};
    for (const [k, v] of Object.entries(value)) out[k] = redactDeep(v);
    return out;
  }
  return value;
}

// ---------- Pseudonymisation ----------
let isolateKey = null;

/**
 * A random HMAC key that lives only in this isolate's memory. It is never logged or stored, and
 * rotates whenever Cloudflare recycles the isolate. That is right for short-lived uses such as rate
 * limiting, where pseudonyms only need to match within a few minutes.
 */
async function ephemeralKey() {
  if (!isolateKey) {
    const raw = crypto.getRandomValues(new Uint8Array(32));
    isolateKey = await crypto.subtle.importKey("raw", raw, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  }
  return isolateKey;
}

/** One-way keyed hash of a value: same input → same 32-hex pseudonym (per key); not reversible. */
export async function pseudonymize(value, key) {
  const k = key || (await ephemeralKey());
  const mac = new Uint8Array(await crypto.subtle.sign("HMAC", k, enc.encode(String(value))));
  let hex = "";
  for (const b of mac.subarray(0, 16)) hex += b.toString(16).padStart(2, "0");
  return hex;
}
