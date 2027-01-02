// Reads "how many posts" in plain English, e.g. the original demo's
// "I want 2 post per week for first two weeks and 3 post in next week and 2 post in last week" → 2, 2, 3, 2.
// Code, not a model, so the count is exact. Returns a clear error instead of guessing.
import { daysIn, MONTHS, weekdayOf, weekOf, weekRange, WEEKDAYS } from "./dates.js";

const NUMBERS = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19, twenty: 20, thirty: 30 };
const ORDINALS = { first: 0, "1st": 0, second: 1, "2nd": 1, third: 2, "3rd": 2, fourth: 3, "4th": 3, last: 3, final: 3 };
const COUNT = /(?<![\d.]|weeks?\s)(\d{1,3})(?!\s*(?:weeks?|days?|months?|%)|\d)\s*(?:(?:[a-z-]+\s+){0,2}?(?:posts?|times|reels?|story|stories|carousels?|pieces)\b|(?=(?:in|on|for|during|per|a|each|every|more|extra|additional|after|over)\b))/g;
const DAY_NAME = "(mon|tue|wed|thu|fri|sat|sun)(?:s|rs?|day|nesday|sday|rsday|urday)?s?";
const DAY = new RegExp(`\\b${DAY_NAME}\\b`, "g");
const DAY_SPAN = new RegExp(`\\b${DAY_NAME}\\s*(?:-|–|to|through|till|until)\\s*${DAY_NAME}\\b`, "g");
const DAYS_SAID = `(?:${DAY_NAME.replace("(mon", "(?:mon")}|weekends?|weekdays?)`;
const DAY_LIST = `${DAYS_SAID}(?:\\s*(?:,|and|or|&|-|–|to)\\s*${DAYS_SAID})*`;
/** “no Sunday”, “not Mondays”, “without weekends”, “closed on Friday”, “Sunday off”. Read first, or the day looks like the only one wanted. */
const DAY_OFF = new RegExp(`\\b(?:no|not|without|minus|closed|leave out)\\s+(?:posts?\\s+)?(?:on\\s+|any\\s+)?(${DAY_LIST})\\b|\\b(${DAY_LIST})\\s+(?:off|closed|holiday)\\b`, "g");
const NOUN = /\b(post|time|reel|stor|carousel|piece)/;
const MONTH_NAMES = MONTHS.map((m) => m.slice(0, 3).toLowerCase());

const range = (a, b) => Array.from({ length: Math.max(0, b - a + 1) }, (_, i) => a + i);
const dayIndex = (d) => WEEKDAYS.findIndex((w) => w.toLowerCase().startsWith(d.slice(0, 3)));
const weekdaysIn = (s) => {
  const out = new Set([...s.matchAll(DAY)].map((m) => dayIndex(m[1])));
  for (const [, a, b] of s.matchAll(DAY_SPAN)) for (let d = dayIndex(a); ; d = (d + 1) % 7) { out.add(d); if (d === dayIndex(b)) break; }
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
  if ((m = /\b(?:for|over|in)\s+(?:the\s+)?(\d)\s+weeks\b/.exec(s))) return valid(range(next, next + Number(m[1]) - 1));
  if (/\b(?:next|following|subsequent)\s+week\b/.test(s)) return valid([next]);
  if (/\b(?:remaining|rest|other|after that|thereafter|afterwards)\b/.test(s)) return valid(range(next, 3));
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
    .replace(/\bhaft[ea] (?:mein|me) (\d{1,2}|ek|do|teen|char|paanch)\b/g, "$1 per week").replace(/\broz(?:ana|aana)?(?: ek post)?\b/g, "every day")
    .replace(/\b(ek|do|teen|char|paanch) per week\b/g, (_, w) => `${["ek", "do", "teen", "char", "paanch"].indexOf(w) + 1} per week`)
    .replace(/\bonce\b/g, "1 times").replace(/\btwice\b/g, "2 times").replace(/\bthrice\b/g, "3 times")
    .replace(/\ba couple of\b/g, "2").replace(/\bhalf a dozen\b/g, "6")
    .replace(new RegExp(`\\b(${Object.keys(NUMBERS).join("|")})\\b`, "g"), (w) => NUMBERS[w])
    .replace(/(?<!\d)(\d{1,3})\s+dozen\b/g, (_, n) => n * 12).replace(/\b(?:a )?dozen\b/g, "12")
    .replace(/(\d)\s*[x×](?=[\s/]|$)/g, "$1 times").replace(/\s*\/\s*(?=(?:week|wk|month|day)\b)/g, " per ").replace(/\bwk\b/g, "week")
    .replace(/(\d)\s+per\b/g, "$1 times per").replace(/\b(\d) days? (?=(?:a|per|each|every) week\b)/g, "$1 times ")
    .replace(/\b(?:(?:a|per|every|each)\s+)?fortnight(?:ly)?\b|\bevery (?:other|alternate|second) week\b/g, "every 2 weeks");
  if (!s.trim()) return { ok: false, error: "Say how many posts you want, for example “2 posts per week”." };

  const span = /(?<!weeks?\s)\b(\d{1,2})\s*(?:-|–|to|or)\s*(\d{1,2})\s*(?:[a-z-]+\s+)?(?:posts?|times|reels?|stories|carousels?|pieces)\b/.exec(s);
  if (span) return { ok: false, error: `Choose one number, ${span[1]} or ${span[2]}, so the count is exact.` };

  const avoid = new Set(), skip = new Set();
  s = s.replace(DAY_OFF, (_, a, b) => { weekdaysIn(a ?? b).forEach((d) => avoid.add(d)); return " "; });
  s = s.replace(/\b(?:(?:no posts?|none|nothing|not) (?:on|in|for|during)|avoid(?:ing)?|except(?: (?:on|in|for))?|excluding|skip(?:ping)?|but not(?: on| in)?)\s+([^.;\n]*?)(?=[.;\n]|$|,?\s*(?:and|then|but|plus)?\s*\d+\s+(?:posts?|times|more|extra|in|on)\b)/g, (_, rest) => {
    weekdaysIn(rest).forEach((d) => avoid.add(d));
    if (/\bweeks?\b/.test(rest)) weeksIn(rest, 0).forEach((w) => skip.add(w));
    return " ";
  });
  const usable = (day) => !skip.has(weekOf(day)) && !avoid.has(weekdayOf(year, month, day));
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

  // “on the 1st and 15th”, “on 5, 12 and 19 March”
  const listed = new RegExp(`\\bon\\s+(?:the\\s+)?((?:\\d{1,2}\\s*(?:,|and|&)\\s*(?:and\\s+)?)*\\d{1,2})\\s+(?:of\\s+)?(${MONTH_NAMES.join("|")})[a-z]*\\b`).exec(s);
  const ordinals = /\bweeks?\b/.test(s) ? [] : [...s.matchAll(/\b(\d{1,2})(?:st|nd|rd|th)\b/g)].map((m) => Number(m[1]));
  if (listed && MONTH_NAMES.indexOf(listed[2]) !== month - 1) return { ok: false, error: `Those dates aren’t in ${MONTHS[month - 1]}. Change the dates or the month.` };
  const pairs = [...s.matchAll(new RegExp(`\\b(\\d{1,2})(?:st|nd|rd|th)?\\s+(?:of\\s+)?(${MONTH_NAMES.join("|")})[a-z]*\\b`, "g"))]; // “7 April, 14 April and 22 April”
  if (pairs.length > 1 && pairs.some((p) => MONTH_NAMES.indexOf(p[2]) !== month - 1)) return { ok: false, error: `Some of those dates aren’t in ${MONTHS[month - 1]}. Change the dates or the month.` };
  const exact = [...new Set(pairs.length > 1 ? pairs.map((p) => Number(p[1])) : listed ? listed[1].match(/\d+/g).map(Number) : ordinals)].sort((a, b) => a - b);
  if (exact.length) {
    if (exact.some((d) => d < 1 || d > days)) return { ok: false, error: `${MONTHS[month - 1]} has ${days} days. Check the dates.` };
    const said = [...s.matchAll(COUNT)].map((c) => Number(c[1])).find((n) => n !== 1 && n !== exact.length);
    if (said) return { ok: false, error: `You asked for ${said} posts but gave ${exact.length} date${exact.length === 1 ? "" : "s"}. Make them match.` };
    return fromDates(exact.filter(usable));
  }

  const named = weekdaysIn(s);
  if (named.size) {
    const said = [...s.matchAll(COUNT)].map((c) => Number(c[1]));
    if (!said.length || (said.length === 1 && [1, named.size].includes(said[0]))) return fromDates(range(1, days).filter((d) => named.has(weekdayOf(year, month, d)) && usable(d)));
    if (named.size === 1 && said.length === 1 && /\b(?:every|each) (?:mon|tue|wed|thu|fri|sat|sun)/.test(s)) return { ok: false, error: `That’s ${said[0]} posts on the same day. This version plans one post a day.` };
    // “10 posts on weekdays”: the days limit where posts can go; the count still decides how many.
    range(0, 6).filter((d) => !named.has(d)).forEach((d) => avoid.add(d));
  }
  if (/\b(?:daily|every ?day|each day|per day|a day)\b/.test(s)) {
    const n = [...s.matchAll(COUNT)][0]?.[1] ?? 1;
    if (Number(n) > 1) return { ok: false, error: "This version plans one post a day. Try “daily” or “5 posts per week”." };
    return fromDates(range(1, days).filter(usable));
  }
  if (/\b(?:alternate days?|every other day)\b/.test(s)) return fromDates(range(1, days).filter((d) => d % 2 === 1 && usable(d)));

  const allowed = [0, 1, 2, 3].filter((w) => !skip.has(w));
  /** Splits a total by week. The last week is longer, so a full month puts the posts that don't fit there. */
  const share = (n) => {
    if (n > days) return { ok: false, error: `${MONTHS[month - 1]} has ${days} days, and this version plans one post a day.` };
    const out = [0, 0, 0, 0], room = [0, 1, 2, 3].map((w) => { const [a, b] = weekRange(w, days); return range(a, b).filter(usable).length; });
    spread(n, allowed).forEach((x, i) => { out[allowed[i]] = x; });
    for (const from of allowed) for (const to of allowed) { const move = Math.min(out[from] - room[from], room[to] - out[to]); if (move > 0) { out[from] -= move; out[to] += move; } }
    return finish(out);
  };
  const counts = [...s.matchAll(COUNT)];
  if (!counts.length) {
    if (/\bevery 2 weeks\b/.test(s)) return finish([0, 1, 2, 3].map((w) => (w % 2 || skip.has(w) ? 0 : 1)));
    if (/\bweekly\b|\bevery week\b/.test(s)) return finish([0, 1, 2, 3].map((w) => (skip.has(w) ? 0 : 1)));
    const bare = /^\s*(\d{1,3})\s*$/.exec(s);
    if (bare) return share(Number(bare[1]));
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
    clauses.push({ n: Number(c[1]), noun: NOUN.exec(c[0])?.[1], s: s.slice(start, end) });
    start = end;
  });

  // “2 reels and 3 carousels per week”: a count with no scope of its own takes the next one’s.
  // “8 posts, 2 per week” counts the same thing twice, so there the first number is a total.
  for (let i = clauses.length - 2; i >= 0; i--) {
    const own = /\bweek|\bmonth|\btotal|\boverall|\bextra|\badditional|\bmore\b/;
    if (!own.test(clauses[i].s) && clauses[i].noun && clauses[i + 1].noun && clauses[i + 1].noun !== clauses[i].noun && clauses[i + 1].noun !== "time") clauses[i].s += ` ${clauses[i + 1].s.replace(/^.*?\d+\s*[a-z]*/, "")}`;
  }

  const weeks = [null, null, null, null];
  const extras = [];
  const loose = [];
  const adding = clauses.some((c) => /\b(?:extra|additional|more|plus)\b/.test(c.s));
  let next = 0, total = null;
  clauses.forEach((c, i) => {
    const pair = /\bevery\s+2\s+weeks\b/.test(c.s);
    const each = /\b(?:per|a|each|every)\s+week\b|\bweekly\b/.test(c.s);
    const target = pair ? [] : weeksIn(c.s, next).filter((w) => !skip.has(w));
    const adds = /\b(?:extra|additional|more|plus)\b/.test(c.s);
    if (pair) { [0, 1, 2, 3].forEach((w) => { if (!skip.has(w)) weeks[w] = (weeks[w] ?? 0) + (w % 2 ? Math.floor(c.n / 2) : Math.ceil(c.n / 2)); }); return; }
    if (target.length && adds) { extras.push({ n: c.n, target }); return; }
    if (!target.length) {
      if (clauses.length > 1 && !each && !adding && total === null && (i === 0 || /\b(?:total|overall|altogether|month)\b/.test(c.s))) total = c.n;
      else loose.push({ n: c.n, each });
      return;
    }
    const part = each || target.length === 1 ? target.map(() => c.n) : spread(c.n, target);
    target.forEach((w, k) => { weeks[w] = (weeks[w] ?? 0) + part[k]; });
    next = Math.max(...target) + 1;
  });
  if (clauses.length === 1 && loose.length === 1 && !loose[0].each) return share(loose[0].n);
  for (const c of loose) {
    let open = allowed.filter((w) => weeks[w] === null);
    if (!open.length) open = allowed;
    const part = c.each ? open.map(() => c.n) : spread(c.n, open);
    open.forEach((w, i) => { weeks[w] = (weeks[w] ?? 0) + part[i]; });
  }
  for (const { n, target } of extras) spread(n, target).forEach((part, i) => { weeks[target[i]] = (weeks[target[i]] ?? 0) + part; });
  if (total !== null) {
    const sum = weeks.reduce((a, b) => a + (b ?? 0), 0), open = allowed.filter((w) => weeks[w] === null);
    if (sum < total && open.length) spread(total - sum, open).forEach((part, i) => { weeks[open[i]] = part; });
    else if (sum !== total) return { ok: false, error: `You asked for ${total} posts, but the details add up to ${sum}. Make them match.` };
  }
  skip.forEach((w) => { weeks[w] = 0; });
  const empty = [0, 1, 2, 3].filter((w) => weeks[w] === null);
  if (empty.length) notes.push(`Nothing planned for week ${empty.map((w) => w + 1).join(", ")}, because the brief doesn’t mention ${empty.length > 1 ? "them" : "it"}.`);
  return finish(weeks.map((n) => n ?? 0));
}
