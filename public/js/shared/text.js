// Small text helpers used by the Worker and the browser.
export function clean(value, max = 4000) {
  // eslint-disable-next-line no-control-regex
  return String(value ?? "").replace(/\r\n?/g, "\n").replace(/[\u0000-\u0008\u000b-\u001f\u007f\u200b-\u200f\u202a-\u202e]/g, "").trim().slice(0, max);
}
/** Stable 32-bit hash, so the same brief always gives the same first draft. */
export function hash(text) {
  let h = 2166136261;
  for (const c of String(text)) h = Math.imul(h ^ c.codePointAt(0), 16777619);
  return h >>> 0;
}
export const pick = (list, seed) => list[((seed % list.length) + list.length) % list.length];
export const upperFirst = (s) => (s ? s[0].toUpperCase() + s.slice(1) : s);
/** "Aravalli Strikers" → "AravalliStrikers" */
export const toTag = (s) => String(s).normalize("NFKD").replace(/[^\p{L}\p{N}\s]/gu, "").split(/\s+/).filter(Boolean).map(upperFirst).join("").slice(0, 40);
export const escapeXml = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
export const joinList = (items) => (items.length < 2 ? items.join("") : `${items.slice(0, -1).join(", ")} and ${items.at(-1)}`);
export const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;
/** Quotes a CSV cell, and stops a spreadsheet from running text that starts like a formula. */
export const csvCell = (v) => { const s = String(v ?? ""); return `"${(/^[=+\-@\t\r]/.test(s) ? `'${s}` : s).replace(/"/g, '""')}"`; };
export const ordinal = (n) => `${n}${n % 100 > 10 && n % 100 < 14 ? "th" : ["th", "st", "nd", "rd"][n % 10] ?? "th"}`;
