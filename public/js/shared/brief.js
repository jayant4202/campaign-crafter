// Brief analyst: pulls the brand, goals, audiences and things to promote out of plain text.
// It only reuses the visitor's own words. The brief screen shows the result live, so a wrong
// reading is caught before anything is written.
import { clean, toTag } from "./text.js";
import { parseMonth } from "./dates.js";

export const MARKETS = { IN: "India", GB: "United Kingdom", GLOBAL: "Worldwide" };
const LIMITS = { brand: 60, description: 4000, goals: 1000, audience: 1000, outcomes: 1000, cadence: 300, palette: 200 };

const lines = (s) => String(s).split("\n").map((l) => l.trim().replace(/^(?:[*•–\s-]|\d{1,2}[.)]\s)+(?=\S)/, "")).filter(Boolean);
// Runs of spaces are joined first, so the patterns below never retry them: the time taken grows evenly with the text.
const oneLine = (s) => String(s).split(/\s+/).filter(Boolean).join(" ");
const splitList = (s) => oneLine(s).split(/,|;|&|\band\b|\bor\b|\bplus\b/i).map((x) => x.trim()).filter(Boolean);
const KINDS = [
  ["sales", /\b(sales?|sell|revenue|merch\w*|shop|bookings?|orders?|leads?|sign[- ]?ups?|subscri\w+|enrol\w*|registr\w+|conver\w+|purchase\w*|customers?)\b/i],
  ["engagement", /\b(engag\w+|communit\w+|followers?|fans?|loyal\w*|connect\w*|interact\w*|comments?|shares?|retention)\b/i],
  ["awareness", /\b(aware\w*|visib\w+|reach|brand|position\w*|recogni\w+|trust|educat\w+|known)\b/i],
];
const kindOf = (s) => KINDS.find(([, re]) => re.test(s))?.[0] ?? "awareness";

export function detectBrand(description, fileName = "") {
  const first = lines(description)[0] ?? "";
  const named = /^(?:brand|company|name|about)\s*:\s*(.{2,60}?)\.?$/i.exec(first);
  if (named) return named[1];
  const m = /^(?:the\s+(?=[A-Z]))?((?:[\p{Lu}\p{Lo}\d][\p{L}\p{M}\p{N}'’&.\-]*)(?:\s+(?:&\s+)?[\p{Lu}\p{Lo}\d][\p{L}\p{M}\p{N}'’&.\-]*){0,4}?)(?:\s*\([^)]*\))?,?\s+(?:is|are|was|makes?|sells?|offers?|provides?|helps?|runs?|builds?|creates?|has|brings?|a|an|the)\b/u.exec(first);
  if (m && !/^(we|our|it|they|this|i)$/i.test(m[1])) return m[1];
  if (first.length <= 40 && /^[\p{Lu}\d]/u.test(first) && !/[.!?]$/.test(first)) return first;
  return clean(fileName.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " "), LIMITS.brand);
}

function goalsFrom(text) {
  const rows = lines(text);
  const parts = rows.length === 1 && !rows[0].includes(":") && rows[0].length < 160 ? rows[0].split(/\s*[,;]\s*/) : rows;
  return parts.map((r) => r.replace(/^and\s+/i, "").replace(/\.$/, "")).filter(Boolean).slice(0, 6).map((r) => {
    const i = r.indexOf(":");
    const title = (i > 2 && i < 60 ? r.slice(0, i) : r).trim();
    return { title: title.length > 70 ? `${title.slice(0, 67).replace(/\s+\S*$/, "")}…` : title, kind: kindOf(r) };
  });
}

/** Lower-cases a leading capital unless the word is a proper noun elsewhere in the brief. */
function naturalCase(phrase, corpus) {
  const [w] = phrase.split(/\s/);
  if (!/^\p{Lu}\p{Ll}+/u.test(w) || new RegExp(`[a-z,][ \\t]+${w.replace(/[^\p{L}]/gu, "")}\\b`, "u").test(corpus)) return phrase;
  return phrase[0].toLowerCase() + phrase.slice(1);
}

function audiencesFrom(text, corpus) {
  const out = lines(text).flatMap((l) => splitList(l.replace(/^(?:primary|secondary|tertiary|main|also)(?:\s+audience)?\s*:\s*/i, "").replace(/\.$/, "")));
  return [...new Set(out.map((a) => naturalCase(a.replace(/^(?:potential|the|our)\s+/i, ""), corpus)))].filter((a) => a.length > 2 && a.split(/\s+/).length <= 6).slice(0, 6);
}

const OFFER = /\b(?:promot(?:e|es|ing)|sell(?:s|ing)?|launch(?:es|ing)?|showcas(?:e|es|ing)|offer(?:s|ing)?|provid(?:e|es|ing)|mak(?:es|ing)|roast(?:s|ing)?|serv(?:es|ing)|stock(?:s|ing)?|products?\s*:|services?\s*:)\s+([^.;:\n!?]{3,140})/gi;
const NOT_A_THING = /\b(it|to|that|which|you|we|they|their|them|sure|more|increase|grow|build|drive|better|by|from|with)\b|\d|%/i;
function offersFrom(texts, corpus) {
  const out = [];
  for (const t of texts) for (const m of String(t).matchAll(OFFER)) {
    // Stop at a clause that describes the offer rather than naming it.
    const list = oneLine(m[1]).split(/ (?:for|to|that|which|with|from|in|at|across|through|by|as) /i)[0];
    for (const part of splitList(list)) {
      const p = naturalCase(part.replace(/^(?:our|the|a|an|its|some|new|also)\s+/i, "").trim(), corpus);
      if (p.length > 2 && p.split(/\s+/).length <= 5 && !NOT_A_THING.test(p)) out.push(p);
    }
  }
  return [...new Map(out.map((x) => [x.toLowerCase(), x])).values()].slice(0, 4);
}

/** Splits prose into whole sentences. “Dr. Rao”, “J. Smith”, “Rs. 99” and “acme.com” don't end one. */
export function sentencesIn(text) {
  const out = [];
  let start = 0;
  const s = oneLine(text);
  for (const m of s.matchAll(/(?<![.!?])[.!?]+["”’)]?(?=\s|$)/g)) {
    const end = m.index + m[0].length, before = s.slice(Math.max(start, m.index - 20), m.index).split(" ").at(-1);
    if (m[0] === "." && end < s.length && /^(?:\(?(?:Dr|Mr|Mrs|Ms|Prof|St|Sr|Jr|Smt|Shri|Rs|No|vs|etc|approx|est|e\.g|i\.e|Pvt|Ltd|Co|Inc)|\p{Lu}(?:\.\p{Lu})*)$/iu.test(before) && !(/^(?:Ltd|Inc|Co|etc)$/i.test(before) && /^\s\p{Lu}/u.test(s.slice(end)))) continue;
    out.push(s.slice(start, end).trim());
    start = end;
  }
  const rest = s.slice(start).trim();
  return rest ? [...out, `${rest}.`] : out;
}

export function analyseBrief(brief) {
  const corpus = [brief.description, brief.goals, brief.audience, brief.outcomes].join("\n");
  const brand = clean(brief.brand || detectBrand(brief.description, brief.fileName), LIMITS.brand);
  const sentences = sentencesIn(brief.description);
  const about = sentences.find((s) => s.length >= 30 && s.length <= 220 && (!brand || s.includes(brand))) ?? null;
  const outcomes = goalsFrom(brief.outcomes);
  return {
    brand, tag: toTag(brand), about, goals: [...goalsFrom(brief.goals), ...outcomes].slice(0, 6),
    audiences: audiencesFrom(brief.audience, corpus),
    offers: offersFrom([brief.outcomes, brief.goals, brief.description], corpus),
    market: brief.market, corpus: `${brand}\n${corpus}\n${brief.palette}`,
  };
}

/** Normalises and validates what a visitor sent. Used on both sides; the server's answer is final. */
export function validateBrief(raw) {
  const b = Object.fromEntries(Object.entries(LIMITS).map(([k, max]) => [k, clean(raw?.[k], max)]));
  b.market = typeof raw?.market === "string" && Object.hasOwn(MARKETS, raw.market) ? raw.market : "GLOBAL";
  b.month = typeof raw?.month === "string" && parseMonth(raw.month) ? raw.month : "";
  const errors = {};
  if (b.description.length < 20) errors.description = "Add a sentence or two about the company.";
  if (!b.brand) errors.brand = "Add the brand name to use in posts.";
  if (!b.goals) errors.goals = "Add at least one goal.";
  if (!b.audience) errors.audience = "Say who the posts are for.";
  if (!b.outcomes) errors.outcomes = "Say what you want the month to achieve.";
  if (!b.cadence) errors.cadence = "Say how many posts you want.";
  if (!b.month) errors.month = "Choose a month.";
  return { brief: b, errors, ok: !Object.keys(errors).length };
}
