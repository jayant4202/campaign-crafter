// The checker. Independent of whoever wrote the post (built-in writer, AI model or a person), and
// plain code, so it can't be talked out of a rule. Levels:
//   fix      must not reach the calendar; the writer has to try again
//   confirm  a claim the brief doesn't support; a person must confirm it
//   note     worth knowing
import { hash, ordinal } from "./text.js";

const STRONG = /\b(guarantee[ds]?|award[- ]winning|world[- ]class|number one|no\. ?1|cheapest|lowest price|best[- ]selling|the best|official|certified|clinically|proven|risk[- ]free)\b/gi;
const OFFER = /\b(giveaway|discount|free|prizes?|% off|limited edition|limited time|stand a chance|win (?:an?|exclusive|tickets|prizes)|on sale|sale ends|last chance|today only)\b/gi;
const norm = (s) => String(s).toLowerCase().replace(/\s+/g, " ");
const uniq = (list) => [...new Set(list)];
const quote = (list) => uniq(list).slice(0, 3).map((x) => `“${x.trim()}”`).join(", ");

export function checkPost(post, { brand, corpus, year }, others = []) {
  const text = `${post.theme}\n${post.caption}`;
  const all = `${text}\n${(post.hashtags ?? []).join(" ")}`;
  const brief = norm(corpus);
  const out = [];
  const add = (level, code, message) => out.push({ level, code, message });

  if (post.caption.trim().length < 40) add("fix", "too_short", "The caption is too short to publish.");
  if (post.caption.length > 2200) add("fix", "too_long", "The caption is over Instagram’s 2,200 character limit.");
  if (!norm(all).includes(norm(brand)) && !norm(all).replace(/\s/g, "").includes(norm(brand).replace(/[^\p{L}\p{N}]/gu, ""))) add("fix", "no_brand", `The post never mentions ${brand}.`);
  if (/<\/?[a-z][^>]*>|\bas an ai\b|\blorem ipsum\b/i.test(text)) add("fix", "artefact", "The text contains leftover markup or filler.");
  const twin = others.find((p) => p.id !== post.id && (norm(p.theme) === norm(post.theme) || hash(norm(p.caption)) === hash(norm(post.caption))));
  if (twin) add("fix", "duplicate", "Another post this month says the same thing.");

  const blanks = text.match(/\[[^\]\n]{2,60}\]/g);
  if (blanks) add("confirm", "blank", `Fill in ${quote(blanks)} before publishing.`);
  const numbers = (text.match(/(?:[₹$£€]\s?)?\d[\d,.]*\d?\s?%?/g) ?? []).map((n) => n.trim().replace(/[.,]$/, "")).filter((n) => n !== String(year) && !brief.includes(norm(n)));
  if (numbers.length) add("confirm", "number", `Check ${quote(numbers)}. ${uniq(numbers).length > 1 ? "They aren’t" : "It isn’t"} in your brief.`);
  const strong = (text.match(STRONG) ?? []).filter((w) => !brief.includes(norm(w)));
  if (strong.length) add("confirm", "claim", `Can you back up ${quote(strong)}? The brief doesn’t say it.`);
  const offers = (text.match(OFFER) ?? []).filter((w) => !brief.includes(norm(w)));
  if (offers.length) add("confirm", "offer", `Is ${quote(offers)} a real offer? It isn’t in your brief.`);
  const links = (text.match(/\bhttps?:\/\/\S+|\bwww\.\S+|(?<![\w.])@[a-z0-9_.]{2,30}/gi) ?? []).filter((l) => !brief.includes(norm(l)));
  if (links.length) add("confirm", "link", `Check the link or handle ${quote(links)}.`);
  if (post.occasion?.day && post.occasion.day !== post.day) add("confirm", "moved", `This post is for ${post.occasion.name}, on the ${ordinal(post.occasion.day)}. Move it back, or change the words.`);
  if ((post.hashtags ?? []).length > 6) add("note", "hashtags", "More than six hashtags can look like spam.");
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
