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
// name, when, markets, weight (3 = headline moment), hashtag, motif, poster line, opening line, question
const o = (name, when, markets, weight, tag, motif, headline, line, ask) => ({ id: `${tag}-${markets.join("-")}`.toLowerCase(), name, when, markets, weight, tag, motif, headline, line, ask });

export const OCCASIONS = [
  o("New Year’s Day", [1, 1], ALL, 3, "NewYear", "spark", "Hello, new year", "A new year, a clean page and plenty to look forward to.", "What’s the one thing you want to do more of this year?"),
  o("National Youth Day", [1, 12], IN, 1, "NationalYouthDay", "star", "To the ones just starting", "Today is for young people with big plans and the nerve to begin.", "Who is a young person you’re cheering for? Tag them."),
  o("Makar Sankranti", { 2027: [1, 15], 2028: [1, 15] }, IN, 3, "MakarSankranti", "kite", "Look up. Kites are out", "The sun turns north, the sky fills with colour and the sweets come out.", "Kites, til laddoos or both? Tell us how you celebrate."),
  o("Republic Day", [1, 26], IN, 3, "RepublicDay", "wheel", "Proud today, and every day", "Today we celebrate the Constitution and the people who live by it.", "Where will you be watching the parade from?"),
  o("Burns Night", [1, 25], GB, 1, "BurnsNight", "book", "Here’s to a good verse", "Tonight calls for poetry, good food and better company.", "What’s your favourite line of poetry?"),
  o("World Cancer Day", [2, 4], ALL, 1, "WorldCancerDay", "heart", "A message can mean a lot", "Today is a reminder to check in on the people we love.", "Who will you check in on today?"),
  o("Valentine’s Day", [2, 14], ALL, 2, "ValentinesDay", "heart", "For the ones you love", "Here’s to partners, best friends, parents and anyone who makes your day better.", "Who are you celebrating today? Tag them."),
  o("National Science Day", [2, 28], IN, 1, "NationalScienceDay", "bulb", "Stay curious", "Every useful thing around us started with somebody asking why.", "What’s a question you’ve always wanted answered?"),
  o("International Women’s Day", [3, 8], ALL, 3, "WomensDay", "flower", "To the women who lead the way", "Today we celebrate the women who build, lead, teach and win.", "Tag a woman whose work deserves more attention."),
  o("Mother’s Day", easter(-21), GB, 3, "MothersDay", "flower", "For mums, in every form", "To mums, grandmas, step-mums and everyone who mothers: thank you.", "Which piece of her advice do you still use?"),
  o("Eid al-Fitr", { 2027: [3, 10], 2028: [2, 27] }, ALL, 3, "EidMubarak", "moon", "Eid Mubarak", "Wishing you a day of good food, open doors and time with family.", "What’s on your Eid table this year?"),
  o("World Water Day", [3, 22], ALL, 1, "WorldWaterDay", "drop", "Every drop counts", "Clean water is easy to take for granted, so today we don’t.", "What’s one small way you save water?"),
  o("Holi", { 2027: [3, 22], 2028: [3, 11] }, IN, 3, "Holi", "splash", "Bring all the colours", "Colour on every face, music in every lane and no one spared.", "Which colour are you reaching for first?"),
  o("Easter Sunday", easter(0), GB, 2, "Easter", "flower", "A long weekend, well spent", "Longer days, good food and a proper break with the people you like most.", "How are you spending the long weekend?"),
  o("World Health Day", [4, 7], ALL, 2, "WorldHealthDay", "heart", "Look after yourself today", "A walk, a glass of water, an early night. Small things add up.", "What’s one healthy habit you’ve actually kept?"),
  o("Ambedkar Jayanti", [4, 14], IN, 2, "AmbedkarJayanti", "book", "Educate. Agitate. Organise.", "We remember Dr B. R. Ambedkar and his work for equality and justice.", "Which of his ideas matters most to you?"),
  o("Earth Day", [4, 22], ALL, 2, "EarthDay", "leaf", "One planet. Be kind to it", "Good habits repeated by many people make a real difference.", "What’s one thing you’ve stopped throwing away?"),
  o("World Book Day", [4, 23], ["IN", "GLOBAL"], 1, "WorldBookDay", "book", "One more chapter", "The best conversations often start with a good book.", "What are you reading right now?"),
  o("International Workers’ Day", [5, 1], ["IN", "GLOBAL"], 2, "LabourDay", "hands", "Thank you for the work", "Today is for the people whose effort keeps everything running.", "Who makes your working day easier? Say thanks below."),
  o("Mother’s Day", { month: 5, rule: nth(6, 2) }, ["IN", "GLOBAL"], 3, "MothersDay", "flower", "For everything she does", "To mothers, grandmothers and everyone who cares like one: thank you.", "Which piece of her advice do you still use?"),
  o("World Environment Day", [6, 5], ALL, 2, "WorldEnvironmentDay", "leaf", "Leave it better", "Looking after the places we love starts with small, regular choices.", "What’s one change you’ve made that stuck?"),
  o("Father’s Day", { month: 6, rule: nth(6, 3) }, ALL, 3, "FathersDay", "star", "For the ones who showed up", "To dads, granddads and father figures who showed up every time: thank you.", "What did he teach you that you still use?"),
  o("International Day of Yoga", [6, 21], ["IN", "GLOBAL"], 2, "YogaDay", "sun", "Breathe in. Begin", "A few quiet minutes can change the shape of a whole day.", "Morning stretch or evening wind-down?"),
  o("World Emoji Day", [7, 17], ALL, 1, "WorldEmojiDay", "speech", "Say it without words", "Sometimes one small picture says the whole thing.", "Describe your week in three emojis."),
  o("Friendship Day", { month: 8, rule: nth(6, 1) }, IN, 2, "FriendshipDay", "hands", "You know who you are", "To the friends who show up early, stay late and tell the truth.", "Tag the friend you’ve known the longest."),
  o("Independence Day", [8, 15], IN, 3, "IndependenceDay", "kite", "Freedom, in full colour", "Today we celebrate the freedom that others worked and fought for.", "What does freedom mean to you today?"),
  o("Raksha Bandhan", { 2027: [8, 17], 2028: [8, 5] }, IN, 3, "RakshaBandhan", "thread", "One thread. A lifetime", "To brothers, sisters and the bond that survives every argument.", "What’s your best sibling story?"),
  o("Janmashtami", { 2027: [8, 25], 2028: [8, 13] }, IN, 2, "Janmashtami", "feather", "Happy Janmashtami", "Wishing you a night of music, sweets and joy.", "How does your family celebrate?"),
  o("National Sports Day", [8, 29], IN, 1, "NationalSportsDay", "ball", "Get out and play", "Sport teaches us to show up, lose well and try again.", "Which sport did you grow up playing?"),
  o("Teachers’ Day", [9, 5], IN, 3, "TeachersDay", "book", "Thank you, teacher", "Behind most good days is someone who once took the time to teach us.", "Who taught you the thing you’re best at? Tag them."),
  o("Ganesh Chaturthi", { 2027: [9, 4], 2028: [8, 23] }, IN, 3, "GaneshChaturthi", "flower", "New beginnings", "Wishing you a joyful start, a clear path and plenty of modaks.", "Are you bringing Bappa home this year?"),
  o("Onam", { 2027: [9, 12], 2028: [9, 1] }, IN, 3, "Onam", "flower", "Happy Onam", "Flowers at the door, a full sadhya and everyone home for lunch.", "Which dish do you reach for first at the sadhya?"),
  o("Navratri", { 2027: [9, 30], 2028: [9, 19] }, IN, 2, "Navratri", "rangoli", "Nine nights begin", "Nine nights of music, colour and very sore feet.", "Garba, dandiya or cheering from the side?"),
  o("World Tourism Day", [9, 27], ALL, 1, "WorldTourismDay", "globe", "Go somewhere new", "New places have a way of changing how we see home.", "Where would you go tomorrow if you could?"),
  o("Gandhi Jayanti", [10, 2], IN, 2, "GandhiJayanti", "wheel", "Be the change", "We remember Mahatma Gandhi and a life built on truth and simplicity.", "What’s one simple change you’d like to make?"),
  o("World Mental Health Day", [10, 10], ALL, 2, "WorldMentalHealthDay", "heart", "It’s okay to ask", "Checking in on someone takes a minute, and it can matter a lot.", "How are you, really?"),
  o("Dussehra", { 2027: [10, 9], 2028: [9, 27] }, IN, 3, "Dussehra", "spark", "Good wins", "A day to celebrate courage, and good finding its way through.", "What’s one thing you want to leave behind this year?"),
  o("Diwali", { 2027: [10, 29], 2028: [10, 17] }, ALL, 3, "Diwali", "diya", "Light it up", "Lamps in the window, sweets on the table and the people you love close by.", "What’s the first thing you light on Diwali night?"),
  o("Halloween", [10, 31], ["GB", "GLOBAL"], 2, "Halloween", "moon", "Something in the dark", "Costumes ready, lights low, sweets by the door.", "Which costume are you proudest of?"),
  o("Children’s Day", [11, 14], IN, 2, "ChildrensDay", "kite", "Stay a little silly", "Today is for curiosity, big questions and games with made-up rules.", "What did you want to be when you grew up?"),
  o("Bonfire Night", [11, 5], GB, 2, "BonfireNight", "spark", "Wrap up. Look up", "Cold hands, warm drinks and a sky full of colour.", "Sparklers or big fireworks?"),
  o("Black Friday", { month: 11, rule: (y, m) => nth(3, 4)(y, m) + 1 }, ALL, 2, "BlackFriday", "tag", "Buy what you’ll use", "It’s a loud day for shopping, so here’s a calm reminder: choose the thing you’ll really use.", "What’s the most useful thing you bought this year?"),
  o("Small Business Saturday", { month: 12, rule: nth(5, 1) }, GB, 2, "SmallBizSatUK", "tag", "Shop close to home", "Today is for the independent businesses that make a high street worth visiting.", "Which local business deserves more love? Tag it."),
  o("Christmas Day", [12, 25], ALL, 3, "MerryChristmas", "snow", "Merry Christmas", "Wishing you a warm house, good company and nowhere you need to be.", "What’s the one tradition you’d never skip?"),
  o("New Year’s Eve", [12, 31], ALL, 2, "NewYearsEve", "spark", "One last look back", "Twelve months, a lot of learning and a few very good days.", "What was your best moment of the year?"),
];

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
