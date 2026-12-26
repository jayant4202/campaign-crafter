// Small text helpers used by the Worker and the browser.
export function clean(value, max = 4000) {
  if (typeof value !== "string" && typeof value !== "number") return ""; // lists and objects are never text
  // Drops control, zero-width and direction-changing characters. Joiners (U+200C, U+200D) stay: Indian scripts and emoji need them.
  // eslint-disable-next-line no-control-regex
  return cut(String(value).replace(/\r\n?/g, "\n").replace(/[\u0000-\u0008\u000b-\u001f\u007f\u200b\u200e\u200f\u202a-\u202e\u2066-\u2069\ufeff]/g, "").trim(), max);
}
/** Shortens without leaving half an emoji at the end. */
export const cut = (s, max) => s.slice(0, max).replace(/[\ud800-\udbff]$/, "").replace(/(?<![\ud800-\udbff])[\udc00-\udfff]/g, "");
/** Stable 32-bit hash, so the same brief always gives the same first draft. */
export function hash(text) {
  let h = 2166136261;
  for (const c of String(text)) h = Math.imul(h ^ c.codePointAt(0), 16777619);
  return h >>> 0;
}
export const pick = (list, seed) => list[((seed % list.length) + list.length) % list.length];
export const upperFirst = (s) => (s ? s[0].toUpperCase() + s.slice(1) : s);
/** "Aravalli Strikers" → "AravalliStrikers". Keeps vowel signs, so Hindi and other Indian scripts survive. */
export const toTag = (s) => cut(String(s).normalize("NFC").replace(/[^\p{L}\p{M}\p{N}\s]/gu, "").split(/\s+/).filter(Boolean).map(upperFirst).join(""), 40);
export const escapeXml = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
export const joinList = (items) => (items.length < 2 ? items.join("") : `${items.slice(0, -1).join(", ")} and ${items.at(-1)}`);
export const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;
/** Quotes a CSV cell, and stops a spreadsheet from running text that starts like a formula. */
export const csvCell = (v) => { const s = String(v ?? ""); return `"${(/^[=+\-@\t\r]/.test(s) ? `'${s}` : s).replace(/"/g, '""')}"`; };
export const ordinal = (n) => `${n}${n % 100 > 10 && n % 100 < 14 ? "th" : ["th", "st", "nd", "rd"][n % 10] ?? "th"}`;
