// Faults found by trying to break the app. RG-01 to 14 fail on 0.1.2, RG-15 on 0.2.0, RG-16 on 0.2.1, RG-17 to 31 on 0.2.2.
import test from "node:test";
import assert from "node:assert/strict";
import { redraft, runCampaign } from "../../src/agents/orchestrator.js";
import { SECTORS, sectorOf } from "../../src/agents/sectors.js";
import { loadConfig } from "../../src/config.js";
import { overBurst } from "../../src/lib/burst.js";
import { network } from "../../src/lib/identity.js";
import { analyseBrief, contactIn, DEFAULT_CADENCE, detectBrand, sentencesIn, validateBrief } from "../../public/js/shared/brief.js";
import { parseCadence } from "../../public/js/shared/cadence.js";
import { checkPost } from "../../public/js/shared/checker.js";
import { missingMoving, occasionsIn } from "../../public/js/shared/occasions.js";
import { clean, cut, toTag } from "../../public/js/shared/text.js";
import { SAMPLES } from "../../public/js/samples.js";
import { brief, captureLogs, makeApp } from "../helpers/app.mjs";

const cfg = loadConfig({}), MARCH = { year: 2027, month: 3 }; // 31 days, starts on a Monday
const quiet = (f) => async () => { await captureLogs(f); };
const thisMonth = () => new Date().toISOString().slice(0, 7);

test("RG-01 post counts are exact in 45 ways of asking", () => {
  const cases = { "10 posts, only on weekdays": 10, "5 posts on Mondays and Thursdays": 5, "2 posts per week on Monday and Thursday": 9, "Monday to Friday": 23, "3 posts a week, not on Sundays": 12, "every Monday and Thursday": 9, "1 post every Monday": 5, "weekends only": 8, "daily": 31, "every day except Sunday": 27, "every other day": 16, "5 days a week": 20,
    "thirteen posts": 13, "a dozen posts": 12, "half a dozen posts": 6, "two dozen posts": 24, "3x per week": 12, "3 / week": 12, "2 posts/week": 8, "2 posts weekly": 8, "twice a week": 8, "1 post every 2 weeks": 2, "one post a fortnight": 2, "every other week": 2, "3 posts every two weeks": 6, "4 posts a month, on Fridays": 4,
    "week 1: 3 posts, week 2: 4 posts": 7, "3 posts in week 1 and 4 in week 3": 7, "5 posts in first week, none in second week and 2 posts in last week": 7, "2 posts per week except the last week": 6, "no posts in week 2, 3 per week": 9, "3 posts per week, no posts on Sundays, and 2 more in the last week": 14, "3 times a week for 2 weeks": 6, "12 posts over 3 weeks": 12, "4 posts in the first week and 6 after that": 10, "2 posts in the first week, 3 posts per week after that": 11,
    "8 posts, 2 per week": 8, "I want 8 posts in total, 2 posts per week": 8, "10 posts, 4 in the first week": 10, "I want 9 posts: 2 per week for first two weeks, 3 in the third week and 2 in the last week": 9, "12 posts this month plus 1 per week": 16, "2 reels and 3 carousels per week": 20, "2 posts and 1 story each week": 12, "post on the 1st and 15th": 2, "Post on 5, 12 and 19 March": 3 };
  assert.equal(Object.keys(cases).length, 45);
  for (const [text, total] of Object.entries(cases)) { const c = parseCadence(text, MARCH); assert.equal(c.total, total, `${text}: ${c.error ?? c.weeks}`); }
  assert.deepEqual(parseCadence("post on the 1st and 15th", MARCH).dates, [1, 15]);
});
test("RG-02 a request that contradicts itself is questioned, not guessed", () => {
  for (const [text, says] of [["2-3 posts per week", /Choose one number/], ["10 posts, 3 per week", /add up to 12/], ["3 posts every Monday", /one post a day/], ["on 5 April", /aren’t in March/], ["5 posts on the 1st and 15th", /gave 2 dates/], ["post on the 32nd", /31 days/]]) { const c = parseCadence(text, MARCH); assert.equal(c.ok, false, text); assert.match(c.error, says, text); }
});
test("RG-03 posts stay on the days and weeks asked for", async () => {
  const run = (cadence) => runCampaign({ brief: validateBrief(brief({ cadence, month: "2027-03" })).brief, cfg });
  const days = async (c) => (await run(c)).posts.map((p) => new Date(p.date).getUTCDay());
  assert.ok((await days("10 posts, only on weekdays")).every((d) => d > 0 && d < 6)); assert.ok((await days("4 posts a month, on Fridays")).every((d) => d === 5));
  assert.equal((await run("2 posts per week except the last week")).posts.some((p) => p.day > 21), false);
});
test("RG-04 brand names that start with a number or aren’t in Latin letters", () => {
  for (const [text, name] of [["24 Seven Fitness is a gym in Pune.", "24 Seven Fitness"], ["3M makes tape.", "3M"], ["7-Eleven is a shop.", "7-Eleven"], ["कैफ़े मुंबई is a cafe in Mumbai.", "कैफ़े मुंबई"]]) assert.equal(detectBrand(text), name);
  assert.equal(toTag("कैफ़े मुंबई"), "कैफ़ेमुंबई".normalize("NFC")); assert.equal(toTag("Café Noir"), "CaféNoir");
  assert.equal(analyseBrief(validateBrief(brief({ goals: "30% more bookings" })).brief).goals[0].title, "30% more bookings");
});
test("RG-05 the line about the brand is a whole sentence", () => {
  assert.deepEqual(sentencesIn("Smile is run by Dr. Asha Rao. It opened as Smile Pvt. Ltd. We charge Rs. 99 at smile.in! Come in"), ["Smile is run by Dr. Asha Rao.", "It opened as Smile Pvt. Ltd.", "We charge Rs. 99 at smile.in!", "Come in."]);
  assert.equal(analyseBrief(validateBrief(brief({ brand: "Smile Dental", description: "Smile Dental is a friendly clinic run by Dr. Asha Rao in Pune." })).brief).about, "Smile Dental is a friendly clinic run by Dr. Asha Rao in Pune.");
});
test("RG-06 the checker compares whole words and whole numbers with the brief", () => {
  const codes = (caption, corpus, extra = {}) => checkPost({ id: "a", theme: "Acme news", caption, hashtags: [], ...extra }, { brand: "Acme", corpus, year: 2027 }).map((f) => f.code);
  assert.deepEqual(codes("Save 5 today with Acme, and come and see us at the shop soon.", "Acme since 1950"), ["number"]);
  assert.deepEqual(codes("Get a free drink from Acme when you come and visit us.", "Acme loves freedom"), ["offer"]);
  assert.deepEqual(codes("Lunch at Acme is ₹1,500 for two people, every day this week.", "Lunch costs 1500 at Acme"), []);
  assert.ok(codes(`Acme ${"a".repeat(2150)}`, "Acme", { hashtags: ["b".repeat(60)] }).includes("too_long")); assert.ok(codes("Acme has news for everybody who follows us.", "Acme", { theme: " " }).includes("no_theme"));
});
test("RG-07 another version never repeats a post in the calendar, even in a full month", async () => {
  const b = validateBrief(brief({ cadence: "daily", month: "2027-03" })).brief, c = await runCampaign({ brief: b, cfg });
  assert.equal(new Set(c.posts.map((p) => p.theme)).size, 31);
  for (const post of c.posts.filter((p) => !p.occasion)) { const next = await redraft({ brief: b, postId: post.id, variant: post.variant + 1, cfg, avoid: c.posts.map((p) => p.theme) }); assert.ok(!c.posts.some((p) => p.theme === next.theme), next.theme); }
});
test("RG-08 text is never cut through an emoji, and lists or objects are not text", () => {
  assert.equal(cut("ab😀", 3), "ab"); assert.equal(clean("👨‍👩‍👧"), "👨‍👩‍👧"); assert.equal(clean("a\u2066b\ufeff"), "ab"); assert.equal(clean({ a: 1 }), ""); assert.equal(clean(JSON.parse("[".repeat(9000) + "]".repeat(9000))), "");
  assert.equal(validateBrief(brief({ market: ["IN"] })).brief.market, "GLOBAL");
});
test("RG-09 festival dates for 2027 and 2028 are complete, and Makar Sankranti is the 15th", () => {
  assert.deepEqual([2027, 2028].map((year) => occasionsIn({ year, month: 1 }, "IN").find((o) => o.name === "Makar Sankranti").day), [15, 15]);
  for (const m of ["IN", "GB", "GLOBAL"]) assert.deepEqual([missingMoving(2027, m), missingMoving(2028, m)], [[], []]);
});
test("RG-10 sector lines: right sector, no invented numbers, offers or claims, and labelled as general", async () => {
  assert.deepEqual(SAMPLES.map(sectorOf), ["sport", "coffee", "bikes"]); assert.equal(sectorOf({ brand: "Ledger & Co", description: "Our team of accountants helps small firms." }), null);
  const c = { brand: "Acme", audience: "people", offers: "things" };
  for (const [id, sector] of Object.entries(SECTORS)) for (const angle of ["tip", "question", "behind"]) for (const line of sector[angle]) {
    const [headline, theme, body, cta] = line(c), post = { id, theme, caption: `${body}\n\n${cta}`, hashtags: ["Acme"], general: angle === "question" ? null : angle };
    assert.ok(headline.length <= 40, headline); assert.deepEqual(checkPost(post, { brand: "Acme", corpus: "Acme", year: 2027 }).map((f) => f.code), angle === "question" ? [] : ["general"], theme);
  }
});
test("RG-11 a body with no length header is cut off at the limit", quiet(async () => {
  const { default: worker } = await import("../../src/index.js"); let sent = 0;
  const body = new ReadableStream({ pull(c) { sent += 65536; if (sent > 20_000_000) c.close(); else c.enqueue(new Uint8Array(65536).fill(97)); } });
  const r = await worker.fetch(new Request("http://x.test/api/campaigns", { method: "POST", body, duplex: "half", headers: { "content-type": "application/json" } }), {}, { waitUntil() {} });
  assert.equal(r.status, 413); assert.ok(sent < 500_000, `read ${sent} bytes`);
}));
test("RG-12 a flood is refused before it reaches the database", quiet(async () => {
  const app = makeApp({ API_BURST_PER_VISITOR_PER_MINUTE: "10" }); const statuses = [];
  const flood = { "cf-connecting-ip": "198.51.100.77" };
  for (let i = 0; i < 14; i++) statuses.push((await app.get("/api/config", flood)).status);
  assert.equal(statuses.filter((s) => s === 429).length >= 3, true, statuses.join()); assert.ok(app.rows("SELECT * FROM request_log").length <= 11);
  assert.equal(overBurst("v", 2, 6e7), false); assert.equal(overBurst("v", 2, 6e7), false); assert.equal(overBurst("v", 2, 6e7), true); assert.equal(overBurst("v", 2, 6e7 + 60000), false);
}));
test("RG-13 a calendar whose month has begun can be rewritten, but not created", quiet(async () => {
  const app = makeApp(), b = brief({ month: thisMonth(), cadence: "daily" });
  assert.equal((await app.post("/api/campaigns", { brief: b })).status, 422); assert.equal((await app.post("/api/posts/redraft", { brief: b, postId: "p2", variant: 1 })).status, 200);
  const old = await app.post("/api/posts/redraft", { brief: brief({ month: "2025-01" }), postId: "p2", variant: 1 }); assert.equal(old.status, 422); assert.match(old.data.error.message, /month is over/);
}));
test("RG-14 hostile and odd requests never cause a server error", quiet(async () => {
  const app = makeApp({ API_REQUESTS_PER_VISITOR_PER_MINUTE: "10000", API_BURST_PER_VISITOR_PER_MINUTE: "100000" });
  const odd = [null, 1, "x", [], {}, [[]], { a: 1 }, true, "\u0000", "😀".repeat(500), "[".repeat(900), "${7*7}", "<script>alert(1)</script>", "'; DROP TABLE request_log;--", "__proto__", -1, 1e308];
  // Sent as text: Node 24 can't write a list this deep, though a visitor can.
  const deep = `${"[".repeat(9000)}${"]".repeat(9000)}`, withDeep = (body) => JSON.stringify(body).replace('"DEEP"', deep);
  for (const field of ["brand", "description", "goals", "audience", "outcomes", "cadence", "palette", "market", "month"]) for (const value of odd) { const r = await app.post("/api/campaigns", { brief: { ...brief(), [field]: value } }); assert.ok([200, 422].includes(r.status), `${field} → ${r.status}`); }
  for (const field of ["brand", "description", "month"]) assert.equal((await app.post("/api/campaigns", withDeep({ brief: { ...brief(), [field]: "DEEP" } }))).status, 422, `${field}, deeply nested`);
  assert.ok((await app.post("/api/posts/redraft", withDeep({ brief: brief(), postId: "DEEP" }))).status < 500);
  for (const value of odd) { for (const body of [value, { brief: value }, { brief: brief(), postId: value, variant: value, avoid: value }]) { const r = await app.post("/api/posts/redraft", body ?? {}); assert.ok(r.status < 500, `redraft → ${r.status}`); } }
}));
test("RG-15 the local server serves only its listed files, and survives a malformed address", async () => {
  const { serve } = await import("../../scripts/serve.mjs"); const { request } = await import("node:http");
  const server = await serve(0), { port } = server.address();
  const get = (path, host = "localhost") => new Promise((ok, no) => request({ port, host: "127.0.0.1", path, timeout: 3000, headers: { host } }, (r) => { r.resume(); r.on("end", () => ok(r.statusCode)); }).on("error", no).on("timeout", function () { this.destroy(new Error(`no answer: ${path}`)); }).end());
  try {
    for (const path of ["/", "/privacy", "/licence", "/js/app.js", "/styles.css"]) assert.equal(await get(path), 200, path);
    for (const path of ["/../package.json", "/%2e%2e/package.json", "/..%2fpackage.json", "/js/../../src/config.js", "/js", "/%00", "/%E0%A4%A"]) assert.equal(await get(path), 404, path);
    assert.equal(await get("/", "["), 400); assert.equal(await get("/"), 200, "still running");
  } finally { server.close(); server.closeAllConnections(); }
});
test("RG-16 reading a brief takes time in step with its length, whatever it holds", () => {
  const work = (s) => { const t = performance.now(); analyseBrief({ brand: "", description: s, goals: s, audience: s, outcomes: `promote ${s}`, fileName: "" }); return performance.now() - t; };
  const quickest = (s) => Math.min(...Array.from({ length: 5 }, () => work(s)));
  for (const part of [".", "\t", "\n", "\n ", " ", "-", "- ", "1. ", "a ", ", ", "A ", "/"]) {
    const small = quickest(part.repeat(20_000 / part.length)), big = quickest(part.repeat(80_000 / part.length)); // 4 times the text; quadratic work would take 16 times as long
    assert.ok(big < 15 || big / small < 9, `${JSON.stringify(part)}: ${small.toFixed(1)} ms, then ${big.toFixed(1)} ms`);
  }
});
test("RG-17 a day to leave out is never read as the only day wanted", () => {
  const cases = { "every day no sunday": [27, 6], "20 posts no sunday": [20, 6], "3 posts a week, no sunday": [12, 6], "daily, sunday off": [27, 6], "20 posts, not on sunday": [20, 6], "5 per week without saturday and sunday": [20, 5, 6], "2 posts a week, closed on monday": [8, 0], "roz ek post": [31], "hafte mein 3": [12] };
  for (const [text, [total, ...avoid]] of Object.entries(cases)) { const c = parseCadence(text, MARCH); assert.equal(c.total, total, `${text}: ${c.error}`); assert.deepEqual(c.avoid.sort(), avoid, text); }
  assert.equal(parseCadence("every sunday", MARCH).total, 4);
});
test("RG-18 a description and a name are enough for a calendar", quiet(async () => {
  const b = validateBrief({ brand: "Asha Pickles", description: "I make mango pickle and papad at home, call 9823012345", month: "2027-03", market: "IN" }); assert.deepEqual(b.errors, {}); assert.equal(b.brief.cadence, DEFAULT_CADENCE);
  const c = await runCampaign({ brief: b.brief, cfg }); assert.equal(c.posts.length, 8); assert.equal(c.stats.toConfirm, 0, "nothing for the person to fill in");
  assert.ok(c.posts.some((p) => p.caption.includes("Call or message 9823012345")), "the phone number is used");
}));
test("RG-19 a discount in the brief reaches the posts and isn't questioned", quiet(async () => {
  const b = validateBrief({ brand: "Iron House", description: "Iron House is a gym. New year offer 50% off annual membership, call 9823012345", cadence: "daily", month: "2027-03", market: "IN" }).brief;
  assert.ok(analyseBrief(b).offers.includes("50% off annual membership")); const c = await runCampaign({ brief: b, cfg }), with50 = c.posts.filter((p) => p.caption.includes("50% off annual membership"));
  assert.ok(with50.length); assert.ok(with50.every((p) => !p.findings.some((f) => ["offer", "number"].includes(f.code))));
}));
test("RG-20 contact details are found as written, quickly", () => {
  for (const [text, want] of [["Shop at acme.in. Thanks", "Visit acme.in"], ["Mail hello@acme.in now", "Write to hello@acme.in"], ["call +91 98230 12345", "Call or message +91 98230 12345"], ["founded 2019, 40 staff", null]]) assert.equal(contactIn(text), want);
  const t = performance.now(); for (const s of ["a-".repeat(2000), "1 ".repeat(2000), "a.".repeat(2000), "a@".repeat(2000)]) contactIn(s); assert.ok(performance.now() - t < 200);
});
test("RG-21 markup and filler are refused as a brand name", () => { for (const brand of ["<b>x</b>", "Lorem Ipsum"]) assert.ok(validateBrief(brief({ brand })).errors.brand, brand); assert.equal(validateBrief(brief({ brand: "A < B & Co" })).errors.brand, undefined); });
test("RG-22 one IPv6 network counts as one visitor, and IPv4 addresses stay apart", quiet(async () => {
  assert.equal(network("2001:db8:1:2:3:4:5:6"), network("2001:0db8:1:2::9")); assert.equal(network("2001:db8::1"), "2001:db8:0:0::/64"); assert.notEqual(network("2001:db8:1:2::1"), network("2001:db8:1:3::1")); assert.equal(network("203.0.113.7"), "203.0.113.7"); assert.equal(network("unknown"), "unknown");
  const app = makeApp({ API_REQUESTS_PER_VISITOR_PER_MINUTE: "3" }), codes = [];
  for (let i = 0; i < 5; i++) codes.push((await app.post("/api/campaigns", { brief: brief() }, { "cf-connecting-ip": `2001:db8:1:2::${i + 1}` })).status); assert.deepEqual(codes, [200, 200, 200, 429, 429]);
}));
test("RG-23 monitors can ask with HEAD, a wrong method names the right one, and look-alike JSON types are refused", quiet(async () => {
  const app = makeApp({ API_BURST_PER_VISITOR_PER_MINUTE: "100000" }); assert.equal((await app.call("HEAD", "/api/health")).status, 200);
  const r = await app.get("/api/campaigns"); assert.equal(r.status, 405); assert.equal(r.headers.get("allow"), "POST"); assert.equal((await app.post("/api/health", {})).headers.get("allow"), "GET, HEAD");
  assert.equal((await app.post("/api/campaigns", { brief: brief() }, { "content-type": "application/jsonx" })).status, 415); assert.equal((await app.post("/api/campaigns", { brief: brief() }, { "content-type": "application/json; charset=utf-8" })).status, 200);
}));
test("RG-24 serious health days are left to health and fitness brands", quiet(async () => {
  const feb = { cadence: "daily", month: "2027-02" }, names = async (over) => (await runCampaign({ brief: validateBrief(brief({ ...feb, ...over })).brief, cfg })).posts.map((p) => p.occasion?.name);
  assert.ok(!(await names({})).includes("World Cancer Day"));
}));
test("RG-25 schedules with several weekdays, several dates or a full month are read", () => {
  const APRIL = { year: 2027, month: 4 }, read = (t) => parseCadence(t, APRIL);
  assert.deepEqual([read("12 posts every Tuesday, Thursday and Saturday").total, read("12 posts every Tuesday, Thursday and Saturday").avoid.sort()], [12, [0, 2, 4, 6]]);
  assert.deepEqual(read("7 April, 14 April and 22 April").dates, [7, 14, 22]); assert.match(read("7 April and 3 May").error, /aren’t in April/);
  assert.deepEqual(read("30 posts").weeks, [7, 7, 7, 9]); assert.equal(parseCadence("31 posts", MARCH).total, 31); assert.match(read("31 posts").error, /April has 30 days/);
});
test("RG-26 audiences keep their full wording, and things to promote may hold a number", () => {
  const of = (over) => analyseBrief(validateBrief(brief(over)).brief), audiences = (audience) => of({ audience }).audiences;
  assert.deepEqual(audiences("Parents of kids under 8 in Bengaluru"), ["parents of kids under 8 in Bengaluru"]); assert.deepEqual(audiences("HR and finance heads"), ["HR and finance heads"]); assert.deepEqual(audiences("Class 11 and 12 students"), ["class 11 and 12 students"]);
  assert.ok(of({ outcomes: "Promote the free payroll audit and the Form 16 generator" }).offers.includes("Form 16 generator")); assert.deepEqual(of({ goals: "", description: "Glen Hill is a shop.", outcomes: "Promote single malt whisky and whisky" }).offers, ["single malt whisky"]);
});
test("RG-27 everything to promote appears in a post, or the person is told", quiet(async () => {
  const outcomes = "Promote gift boxes, summer kurtas and cotton bags", run = async (cadence) => runCampaign({ brief: validateBrief(brief({ goals: "", outcomes, cadence, description: "Little Banyan is a shop in Pune.", brand: "Little Banyan", month: "2027-03" })).brief, cfg });
  const many = await run("daily"); for (const thing of ["gift boxes", "summer kurtas", "cotton bags"]) assert.ok(many.posts.some((p) => p.caption.includes(thing)), thing);
  assert.match((await run("1 post")).advice.join(" "), /No post mentions .*cotton bags/); assert.ok(!many.posts.some((p) => /the the/.test(p.caption)));
  assert.ok(many.posts.every((p) => p.day <= 7 || p.angle !== "intro"), "introductions open the month");
}));
test("RG-28 cures, guarantees and named rivals are questioned even when the brief says them", () => {
  const codes = (caption, corpus = "") => checkPost({ id: "a", theme: "News", caption: `Acme: ${caption}`, hashtags: [] }, { brand: "Acme", corpus, year: 2027 }).map((f) => f.code);
  for (const claim of ["our treatment cures diabetes in weeks", "it has no side effects at all for anyone", "join our guaranteed rank batch this month"]) assert.ok(codes(claim, claim).includes("restricted"), claim);
  assert.ok(codes("we are much better than Dr Batra’s and everyone knows").includes("rival")); assert.ok(!codes("fresh bread is better than stale bread, we think").includes("rival")); assert.deepEqual(codes("a secure, curated box for everyone who asks"), []);
  assert.deepEqual(codes("It’s staying."), ["short"]);
});
test("RG-29 what the brief says to leave out is left out, or flagged", quiet(async () => {
  const paint = validateBrief(brief({ brand: "Chroma Paints", description: "Chroma Paints sells wall paint. Do not use the word colour. Never mention discounts. Only Republic Day and no other festivals.", cadence: "daily", month: "2027-01" })).brief, p = analyseBrief(paint);
  assert.deepEqual([p.banned, p.noDates], [["colour", "discounts"], true]); const c = await runCampaign({ brief: paint, cfg });
  assert.deepEqual(c.posts.map((x) => x.occasion?.name).filter(Boolean), ["Republic Day"]); assert.ok(!c.posts.some((x) => /colour|discount/i.test(`${x.theme} ${x.caption}`)));
  assert.ok(checkPost({ id: "a", theme: "x", caption: "Chroma Paints has a discount on every tin this week.", hashtags: [] }, { brand: "Chroma Paints", corpus: p.corpus, year: 2027, banned: p.banned }).some((f) => f.code === "banned"));
  assert.deepEqual(analyseBrief(validateBrief(brief()).brief).banned, []);
}));
test("RG-30 a brand that speaks to people in grief gets quiet posts only", quiet(async () => {
  const c = await runCampaign({ brief: validateBrief(brief({ brand: "Shanti Services", description: "Shanti Services arranges funerals in Pune. We provide hearse vans and prayer halls.", goals: "", outcomes: "", audience: "Grieving families", cadence: "12 posts", month: "2027-12" })).brief, cfg });
  assert.equal(c.posts.length, 12); assert.ok(c.posts.every((p) => !p.occasion && ["value", "ask", "offer"].includes(p.angle) && !/[?!]|Tag |celebrat/.test(p.caption))); assert.match(c.advice[0], /about loss/);
}));
test("RG-31 trades with advertising rules come with advice, and alcohol skips Gandhi Jayanti", quiet(async () => {
  const whisky = validateBrief(brief({ brand: "Glen Hill", description: "Glen Hill sells single malt whisky.", month: "2027-10", cadence: "daily" })).brief, c = await runCampaign({ brief: whisky, cfg });
  assert.match(c.advice.join(" "), /Alcohol advertising/); assert.ok(!c.posts.some((p) => p.occasion?.name === "Gandhi Jayanti")); assert.equal(analyseBrief(validateBrief(brief()).brief).tradeNote, null);
}));
