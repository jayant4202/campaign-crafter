// Reads "how many posts" in plain English, e.g. the original demo's
// "I want 2 post per week for first two weeks and 3 post in next week and 2 post in last week" → 2, 2, 3, 2.
// Code, not a model, so the count is exact. Returns a clear error instead of guessing.
import { daysIn, weekdayOf, weekOf, weekRange, WEEKDAYS } from "./dates.js";

const NUMBERS = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, fifteen: 15, twenty: 20 };
const ORDINALS = { first: 0, "1st": 0, second: 1, "2nd": 1, third: 2, "3rd": 2, fourth: 3, "4th": 3, last: 3, final: 3 };
const COUNT = /(?<![\d.]|weeks?\s)(\d{1,3})(?!\s*(?:weeks?|days?|months?|%)|\d)\s*(?:(?:[a-z-]+\s+){0,2}?(?:posts?|times|reels?|stories|carousels?|pieces)\b|(?=(?:in|on|for|during|per|a|each|every)\b))/g;
const DAY = /\b(mon|tue|tues|wed|weds|thu|thur|thurs|fri|sat|sun)(?:day|nesday|sday|rsday|urday)?s?\b/g;

const range = (a, b) => Array.from({ length: Math.max(0, b - a + 1) }, (_, i) => a + i);
const weekdaysIn = (s) => {
  const out = new Set([...s.matchAll(DAY)].map((m) => WEEKDAYS.findIndex((d) => d.toLowerCase().startsWith(m[1].slice(0, 3)))));
  if (/\bweekends?\b/.test(s)) out.add(5).add(6);
  if (/\bweekdays?\b/.test(s)) range(0, 4).forEach((d) => out.add(d));
  return out;
};
const spread = (total, slots) => slots.map((_, i) => Math.floor(((i + 1) * total) / slots.length) - Math.floor((i * total) / slots.length)).reverse();

function weeksIn(s, next) {
  let m;
  const valid = (list) => [...new Set(list)].filter((w) => w >= 0 && w < 4);
  if ((m = /\b(?:first|initial)\s+(\d)\s+weeks\b/.exec(s))) return valid(range(0, m[1] - 1));
  if ((m = /\b(?:last|final)\s+(\d)\s+weeks\b/.exec(s))) return valid(range(4 - m[1], 3));
  if ((m = /\b(?:next|following|subsequent)\s+(\d)\s+weeks\b/.exec(s))) return valid(range(next, next + Number(m[1]) - 1));
  if (/\b(?:next|following|subsequent)\s+week\b/.test(s)) return valid([next]);
  if (/\b(?:remaining|rest|other)\b/.test(s)) return valid(range(next, 3));
  if ((m = /\bweeks?\s*(\d)\s*(?:-|–|to)\s*(?:week\s*)?(\d)/.exec(s))) return valid(range(m[1] - 1, m[2] - 1));
  if ((m = /\bweeks?\s*(\d(?:\s*(?:,|and|&)\s*(?:week\s*)?\d)*)/.exec(s))) return valid([...m[1].matchAll(/\d/g)].map((d) => d[0] - 1));
  if (/\bweeks?\b/.test(s)) return valid([...s.matchAll(/\b(first|second|third|fourth|last|final|1st|2nd|3rd|4th)\b/g)].map((o) => ORDINALS[o[1]]));
  return [];
}

/** @returns {{ok:true,total:number,weeks:number[],dates:number[]|null,avoid:number[],notes:string[]}|{ok:false,error:string}} */
export function parseCadence(text, { year, month }, { maxPosts = 31 } = {}) {
  const days = daysIn(year, month);
  const notes = [];
  let s = ` ${String(text ?? "").toLowerCase()} `
    .replace(/\bonce\b/g, "1 times").replace(/\btwice\b/g, "2 times").replace(/\bthrice\b/g, "3 times")
    .replace(/\ba couple of\b/g, "2")
    .replace(new RegExp(`\\b(${Object.keys(NUMBERS).join("|")})\\b`, "g"), (w) => NUMBERS[w]);
  if (!s.trim()) return { ok: false, error: "Say how many posts you want, for example “2 posts per week”." };

  const avoid = new Set();
  s = s.replace(/\b(?:no posts? on|not on|nothing on|avoid(?:ing)?|except(?: on)?|excluding|skip(?:ping)?)\s+([^.;\n]*)/g, (_, rest) => { weekdaysIn(rest).forEach((d) => avoid.add(d)); return " "; });
  const usable = (day) => !avoid.has(weekdayOf(year, month, day));
  const fromDates = (dates) => finish([0, 1, 2, 3].map((w) => dates.filter((d) => weekOf(d) === w).length), dates);

  function finish(weeks, dates = null) {
    const total = weeks.reduce((a, b) => a + b, 0);
    if (total < 1) return { ok: false, error: "That adds up to no posts. Try “2 posts per week”." };
    if (total > maxPosts) return { ok: false, error: `That adds up to ${total} posts. The most you can plan in one month is ${maxPosts}.` };
    for (let w = 0; w < 4; w++) {
      const [a, b] = weekRange(w, days);
      const room = range(a, b).filter(usable).length;
      if (weeks[w] > room) return { ok: false, error: `Week ${w + 1} has ${weeks[w]} posts but only ${room} free day${room === 1 ? "" : "s"}. This version plans one post a day.` };
    }
    return { ok: true, total, weeks, dates, avoid: [...avoid], notes };
  }

  const named = weekdaysIn(s);
  if (named.size) return fromDates(range(1, days).filter((d) => named.has(weekdayOf(year, month, d)) && usable(d)));
  if (/\b(?:daily|every ?day|each day|per day|a day)\b/.test(s)) {
    const n = [...s.matchAll(COUNT)][0]?.[1] ?? 1;
    if (Number(n) > 1) return { ok: false, error: "This version plans one post a day. Try “daily” or “5 posts per week”." };
    return fromDates(range(1, days).filter(usable));
  }
  if (/\b(?:alternate days?|every other day)\b/.test(s)) return fromDates(range(1, days).filter((d) => d % 2 === 1 && usable(d)));

  const counts = [...s.matchAll(COUNT)];
  if (!counts.length) {
    if (/\bweekly\b|\bevery week\b/.test(s)) return finish([1, 1, 1, 1]);
    const bare = /^\s*(\d{1,3})\s*$/.exec(s);
    if (bare) return finish(spread(Number(bare[1]), [0, 1, 2, 3]));
    return { ok: false, error: "I couldn’t find a number of posts. Try “2 posts per week” or “12 posts this month”." };
  }

  // Each count owns the words around it, up to the last separator before the next count.
  const clauses = [];
  let start = 0;
  counts.forEach((c, i) => {
    const following = counts[i + 1];
    let end = s.length;
    if (following) {
      const between = s.slice(c.index + c[0].length, following.index);
      const cuts = [...between.matchAll(/,|;|\n|\.|\band\b|\bthen\b|\bplus\b/g)];
      end = c.index + c[0].length + (cuts.length ? cuts.at(-1).index : between.length);
    }
    clauses.push({ n: Number(c[1]), s: s.slice(start, end) });
    start = end;
  });

  // “2 reels and 3 carousels per week”: a count with no scope of its own takes the next one’s.
  for (let i = clauses.length - 2; i >= 0; i--) {
    const own = /\bweek|\bmonth|\btotal|\boverall|\bextra|\badditional|\bmore\b/;
    if (!own.test(clauses[i].s)) clauses[i].s += ` ${clauses[i + 1].s.replace(/^.*?\d+\s*[a-z]*/, "")}`;
  }

  const weeks = [null, null, null, null];
  const extras = [];
  const loose = [];
  let next = 0;
  for (const c of clauses) {
    const each = /\b(?:per|a|each|every)\s+week\b|\/\s*week|\bweekly\b/.test(c.s);
    const target = weeksIn(c.s, next);
    if (target.length && /\b(?:extra|additional|more)\b/.test(c.s)) { extras.push({ n: c.n, target }); continue; }
    if (!target.length) { loose.push({ n: c.n, each }); continue; }
    const share = each || target.length === 1 ? target.map(() => c.n) : spread(c.n, target);
    target.forEach((w, i) => { weeks[w] = (weeks[w] ?? 0) + share[i]; });
    next = Math.max(...target) + 1;
  }
  for (const c of loose) {
    let open = [0, 1, 2, 3].filter((w) => weeks[w] === null);
    if (!open.length) open = [0, 1, 2, 3];
    const share = c.each ? open.map(() => c.n) : spread(c.n, open);
    open.forEach((w, i) => { weeks[w] = (weeks[w] ?? 0) + share[i]; });
  }
  for (const { n, target } of extras) spread(n, target).forEach((share, i) => { weeks[target[i]] = (weeks[target[i]] ?? 0) + share; });
  const empty = [0, 1, 2, 3].filter((w) => weeks[w] === null);
  if (empty.length) notes.push(`Nothing planned for week ${empty.map((w) => w + 1).join(", ")}, because the brief doesn’t mention ${empty.length > 1 ? "them" : "it"}.`);
  return finish(weeks.map((n) => n ?? 0));
}
