// Dates worth a post, by market. Evidence is part of the data:
//   fixed   same calendar date every year, or computed by rule (e.g. second Sunday of May)
//   moves   lunar or regional date, listed per year from published calendars (SOURCES.md);
//           the interface always asks for a check, because calendars can differ by a day.
// Years without a published entry are left out rather than guessed.
import { daysIn, weekdayOf } from "./dates.js";

const nth = (weekday, n) => (y, m) => 1 + ((weekday - weekdayOf(y, m, 1) + 7) % 7) + (n - 1) * 7;
const last = (weekday) => (y, m) => { const d = daysIn(y, m); return d - ((weekdayOf(y, m, d) - weekday + 7) % 7); };
/** Gregorian Easter Sunday (Meeus/Jones/Butcher), plus an offset in days. */
export const easter = (offset = 0) => (y) => {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451), n = h + l - 7 * m + 114;
  const date = new Date(Date.UTC(y, Math.floor(n / 31) - 1, (n % 31) + 1 + offset));
  return [date.getUTCMonth() + 1, date.getUTCDate()];
};
const IN = ["IN"], GB = ["GB"], ALL = ["IN", "GB", "GLOBAL"];
// name, when, markets, weight (3 = headline moment), hashtag. The words for each are in src/agents/occasionlines.js, so the page doesn't download them.
const o = (name, when, markets, weight, tag) => ({ id: `${tag}-${markets.join("-")}`.toLowerCase(), name, when, markets, weight, tag });

export const OCCASIONS = [
  o("New Year’s Day", [1, 1], ALL, 3, "NewYear"),
  o("National Youth Day", [1, 12], IN, 1, "NationalYouthDay"),
  o("Makar Sankranti", { 2027: [1, 15], 2028: [1, 15] }, IN, 3, "MakarSankranti"),
  o("Republic Day", [1, 26], IN, 3, "RepublicDay"),
  o("Burns Night", [1, 25], GB, 1, "BurnsNight"),
  o("World Cancer Day", [2, 4], ALL, 1, "WorldCancerDay"),
  o("Valentine’s Day", [2, 14], ALL, 2, "ValentinesDay"),
  o("National Science Day", [2, 28], IN, 1, "NationalScienceDay"),
  o("International Women’s Day", [3, 8], ALL, 3, "WomensDay"),
  o("Mother’s Day", easter(-21), GB, 3, "MothersDay"),
  o("Eid al-Fitr", { 2027: [3, 10], 2028: [2, 27] }, ALL, 3, "EidMubarak"),
  o("World Water Day", [3, 22], ALL, 1, "WorldWaterDay"),
  o("Holi", { 2027: [3, 22], 2028: [3, 11] }, IN, 3, "Holi"),
  o("Easter Sunday", easter(0), GB, 2, "Easter"),
  o("World Health Day", [4, 7], ALL, 2, "WorldHealthDay"),
  o("Ambedkar Jayanti", [4, 14], IN, 2, "AmbedkarJayanti"),
  o("Earth Day", [4, 22], ALL, 2, "EarthDay"),
  o("World Book Day", [4, 23], ["IN", "GLOBAL"], 1, "WorldBookDay"),
  o("International Workers’ Day", [5, 1], ["IN", "GLOBAL"], 2, "LabourDay"),
  o("Mother’s Day", { month: 5, rule: nth(6, 2) }, ["IN", "GLOBAL"], 3, "MothersDay"),
  o("World Environment Day", [6, 5], ALL, 2, "WorldEnvironmentDay"),
  o("Father’s Day", { month: 6, rule: nth(6, 3) }, ALL, 3, "FathersDay"),
  o("International Day of Yoga", [6, 21], ["IN", "GLOBAL"], 2, "YogaDay"),
  o("World Emoji Day", [7, 17], ALL, 1, "WorldEmojiDay"),
  o("Friendship Day", { month: 8, rule: nth(6, 1) }, IN, 2, "FriendshipDay"),
  o("Independence Day", [8, 15], IN, 3, "IndependenceDay"),
  o("Raksha Bandhan", { 2027: [8, 17], 2028: [8, 5] }, IN, 3, "RakshaBandhan"),
  o("Janmashtami", { 2027: [8, 25], 2028: [8, 13] }, IN, 2, "Janmashtami"),
  o("National Sports Day", [8, 29], IN, 1, "NationalSportsDay"),
  o("Teachers’ Day", [9, 5], IN, 3, "TeachersDay"),
  o("Ganesh Chaturthi", { 2027: [9, 4], 2028: [8, 23] }, IN, 3, "GaneshChaturthi"),
  o("Onam", { 2027: [9, 12], 2028: [9, 1] }, IN, 3, "Onam"),
  o("Navratri", { 2027: [9, 30], 2028: [9, 19] }, IN, 2, "Navratri"),
  o("World Tourism Day", [9, 27], ALL, 1, "WorldTourismDay"),
  o("Gandhi Jayanti", [10, 2], IN, 2, "GandhiJayanti"),
  o("World Mental Health Day", [10, 10], ALL, 2, "WorldMentalHealthDay"),
  o("Dussehra", { 2027: [10, 9], 2028: [9, 27] }, IN, 3, "Dussehra"),
  o("Diwali", { 2027: [10, 29], 2028: [10, 17] }, ALL, 3, "Diwali"),
  o("Halloween", [10, 31], ["GB", "GLOBAL"], 2, "Halloween"),
  o("Children’s Day", [11, 14], IN, 2, "ChildrensDay"),
  o("Bonfire Night", [11, 5], GB, 2, "BonfireNight"),
  o("Black Friday", { month: 11, rule: (y, m) => nth(3, 4)(y, m) + 1 }, ALL, 2, "BlackFriday"),
  o("Small Business Saturday", { month: 12, rule: nth(5, 1) }, GB, 2, "SmallBizSatUK"),
  o("Christmas Day", [12, 25], ALL, 3, "MerryChristmas"),
  o("New Year’s Eve", [12, 31], ALL, 2, "NewYearsEve"),
];

/** Serious health days sit badly next to a sales message, so they're listed but only planned for health and fitness brands. */
export const SERIOUS = new Set(["World Cancer Day", "World Mental Health Day"]);
export function occasionsIn({ year, month }, market = "GLOBAL") {
  const out = [];
  for (const { when, ...rest } of OCCASIONS) {
    if (!rest.markets.includes(market)) continue;
    let md, evidence = "fixed";
    if (Array.isArray(when)) md = when;
    else if (typeof when === "function") md = when(year);
    else if (when.rule) md = [when.month, when.rule(year, when.month)];
    else { md = when[year]; evidence = "moves"; }
    if (md && md[0] === month) out.push({ ...rest, day: md[1], evidence });
  }
  return out.sort((a, b) => a.day - b.day || b.weight - a.weight);
}
/** Festivals that move and have no published date for this year in the list above. */
export const missingMoving = (year, market) => OCCASIONS.filter((x) => x.markets.includes(market) && !Array.isArray(x.when) && typeof x.when === "object" && !x.when.rule && !x.when[year]).map((x) => x.name);
