// The checker. Independent of whoever wrote the post (built-in writer, AI model or a person), and
// plain code, so it can't be talked out of a rule. Levels:
//   fix      must not reach the calendar; the writer has to try again
//   confirm  a claim the brief doesn't support; a person must confirm it
//   note     worth knowing
import { ordinal } from "./text.js";

const STRONG = /\b(guarantee[ds]?|award[- ]winning|world[- ]class|number one|no\. ?1|cheapest|lowest price|best[- ]selling|the best|official|certified|clinically|proven|risk[- ]free)\b/gi;
/** Claims that advertising rules often restrict. Asked about even when the brief makes them. */
const RESTRICTED = /\b(?:cures?|cured|curing|heals?|(?:no|without(?: any)?|zero) side[- ]effects?|permanent(?:ly)? (?:cure|relief|results?|removal)|miracle|reverses? (?:diabetes|ageing|aging|cancer)|100% (?:safe|natural|effective)|risk[- ]free|(?:guarantee[ds]?|assured) (?:returns?|ranks?|results?|income|profits?|selection|admissions?|jobs?|placements?|weight loss))\b/gi;
const OFFER = /\b(giveaway|discount|free|prizes?|% off|limited edition|limited time|stand a chance|win (?:an?|exclusive|tickets|prizes)|on sale|sale ends|last chance|today only)\b/gi;
const norm = (s) => String(s).toLowerCase().replace(/\s+/g, " ");
const uniq = (list) => [...new Set(list)];
const amount = (n) => n.replace(/[₹$£€,\s]/g, "").replace(/\.$/, "");
const NUMBER = /(?:[₹$£€]\s?)?\d[\d,.]*\d?\s?%?/g;
/** True if the brief uses this word or phrase itself, not just a longer word that contains it ("free" in "freedom"). */
const says = (brief, phrase) => new RegExp(`${/^[\p{L}\p{N}]/u.test(phrase) ? "(?<![\\p{L}\\p{N}])" : ""}${norm(phrase).trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\p{L}\\p{N}])`, "u").test(brief);
const quote = (list) => uniq(list).slice(0, 3).map((x) => `“${x.trim()}”`).join(", ");

// A full month checks the same brief and posts hundreds of times, so the prepared forms are kept.
let last = { corpus: null };
const prepared = (corpus) => { if (last.corpus !== corpus) { const brief = norm(corpus); last = { corpus, brief, known: new Set((brief.match(NUMBER) ?? []).map(amount)) }; } return last; };
const keys = new WeakMap();
const keyOf = (p) => { let k = keys.get(p); if (!k || k.a !== p.theme || k.b !== p.caption) keys.set(p, (k = { a: p.theme, b: p.caption, theme: norm(p.theme), caption: norm(p.caption) })); return k; };

export function checkPost(post, { brand, corpus, year, banned = [] }, others = []) {
  const text = `${post.theme}\n${post.caption}`;
  const all = `${text}\n${(post.hashtags ?? []).join(" ")}`;
  const { brief, known } = prepared(corpus), mine = keyOf(post), whole = norm(all);
  const out = [];
  const add = (level, code, message) => out.push({ level, code, message });

  if (post.caption.trim().length < 10) add("fix", "too_short", "The caption is too short to publish.");
  else if (post.caption.trim().length < 40) add("note", "short", "This caption is very short. That’s fine if you meant it.");
  const used = banned.filter((w) => new RegExp(`(?<![\\p{L}\\p{N}])${w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/s$/, "")}\\p{L}{0,2}(?![\\p{L}\\p{N}])`, "iu").test(`${all}\n${post.headline ?? ""}`));
  if (used.length) add("fix", "banned", `You asked us not to use ${quote(used)}.`);
  const length = post.caption.length + (post.hashtags ?? []).reduce((n, t) => n + t.length + 2, 0);
  if (length > 2200) add("fix", "too_long", "The caption and hashtags are over Instagram’s 2,200 character limit.");
  if (!post.theme.trim()) add("fix", "no_theme", "Give the post a theme.");
  if (!whole.includes(norm(brand)) && !whole.replace(/\s/g, "").includes(norm(brand).replace(/[^\p{L}\p{N}]/gu, ""))) add("fix", "no_brand", `The post never mentions ${brand}.`);
  if (/<\/?[a-z][^>]*>|\bas an ai\b|\blorem ipsum\b/i.test(text)) add("fix", "artefact", "The text contains leftover markup or filler.");
  const twin = others.find((p) => p.id !== post.id && (keyOf(p).theme === mine.theme || keyOf(p).caption === mine.caption));
  if (twin) add("fix", "duplicate", "Another post this month says the same thing.");

  const blanks = text.match(/\[[^\]\n]{2,60}\]/g);
  if (blanks) add("confirm", "blank", `Fill in ${quote(blanks)} before publishing.`);
  const numbers = (text.match(NUMBER) ?? []).map((n) => n.trim().replace(/[.,]$/, "")).filter((n) => n !== String(year) && !known.has(amount(n)));
  if (numbers.length) add("confirm", "number", `Check ${quote(numbers)}. ${uniq(numbers).length > 1 ? "They aren’t" : "It isn’t"} in your brief.`);
  const restricted = text.match(RESTRICTED) ?? [];
  if (restricted.length) add("confirm", "restricted", `Advertising rules often restrict claims like ${quote(restricted)}. Only keep it if you can prove it.`);
  const strong = (text.match(STRONG) ?? []).filter((w) => !says(brief, w) && !restricted.some((r) => norm(r).includes(norm(w))));
  if (strong.length) add("confirm", "claim", `Can you back up ${quote(strong)}? The brief doesn’t say it.`);
  const rival = /\bbetter than (?:the |Dr\.? )?\p{Lu}[\p{L}’']+/u.exec(text)?.[0];
  if (rival) add("confirm", "rival", `“${rival}” compares you with someone by name. Only keep it if you can prove it.`);
  const offers = (text.match(OFFER) ?? []).filter((w) => !says(brief, w));
  if (offers.length) add("confirm", "offer", `Is ${quote(offers)} a real offer? It isn’t in your brief.`);
  const links = (text.match(/\bhttps?:\/\/\S+|\bwww\.\S+|(?<![\w.])@[a-z0-9_.]{2,30}/gi) ?? []).filter((l) => !brief.includes(norm(l)));
  if (links.length) add("confirm", "link", `Check the link or handle ${quote(links)}.`);
  if (post.occasion?.day && post.occasion.day !== post.day) add("confirm", "moved", `This post is for ${post.occasion.name}, on the ${ordinal(post.occasion.day)}. Move it back, or change the words.`);
  if ((post.hashtags ?? []).length > 6) add("note", "hashtags", "More than six hashtags can look like spam.");
  if (post.general === "tip") add("note", "general", "This tip is general advice, not from your brief. Check that it suits you.");
  if (post.general === "behind") add("note", "general", "This describes how businesses like yours often work. Check that it’s true for you.");
  if (post.occasion?.evidence === "moves") add("note", "date", `${post.occasion.name} moves each year, and calendars can differ by a day. Check the date where your audience is.`);
  return out;
}

/** Checks the plan against what was asked for: the count, the split by week, and the dates. */
export function checkPlan(slots, cadence, daysInMonth) {
  const issues = [];
  if (slots.length !== cadence.total) issues.push(`Asked for ${cadence.total} posts, planned ${slots.length}.`);
  cadence.weeks.forEach((n, w) => { const got = slots.filter((s) => s.week === w).length; if (got !== n) issues.push(`Week ${w + 1}: asked for ${n}, planned ${got}.`); });
  if (new Set(slots.map((s) => s.day)).size !== slots.length) issues.push("Two posts share a day.");
  if (slots.some((s) => s.day < 1 || s.day > daysInMonth)) issues.push("A post falls outside the month.");
  return issues;
}
export const needsRewrite = (findings) => findings.some((f) => f.level === "fix");
export const needsPerson = (findings) => findings.some((f) => f.level === "confirm");
