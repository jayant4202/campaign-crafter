import test from "node:test";
import assert from "node:assert/strict";
import { parseCadence } from "../../public/js/shared/cadence.js";
import { daysIn, longDate, upcomingMonths, weekdayOf, weekOf, weekRange } from "../../public/js/shared/dates.js";
import { linesFor } from "../../src/agents/occasionlines.js";
import { easter, missingMoving, OCCASIONS, occasionsIn } from "../../public/js/shared/occasions.js";
import { contrast, parsePalette, readableOn, safeHex } from "../../public/js/shared/palette.js";
import { analyseBrief, detectBrand, validateBrief } from "../../public/js/shared/brief.js";
import { checkPlan, checkPost } from "../../public/js/shared/checker.js";
import { drawPoster, LAYOUTS, MOTIFS, posterInk, posterText, wrap } from "../../public/js/shared/art.js";
import { csvCell, joinList, ordinal } from "../../public/js/shared/text.js";
import { SAMPLES } from "../../public/js/samples.js";
import { brief } from "../helpers/app.mjs";

const SEP = { year: 2027, month: 9 };
const cad = (t, m = SEP, max = 31) => parseCadence(t, m, { maxPosts: max });

test("UT-01 the demo's own sentence gives 2 + 2 + 3 + 2, not the 10 the original made", () => {
  const c = cad("I want 2 post per week for first two weeks and 3 post in next week and 2 post in last week");
  assert.deepEqual(c.weeks, [2, 2, 3, 2]); assert.equal(c.total, 9);
});
test("UT-02 other ways of saying how many", () => {
  for (const [text, total] of [["3 posts per week", 12], ["2 a week, then 3 in the last week", 9], ["twice a week", 8], ["12 posts", 12], ["one post every week", 4], ["2 reels and 3 carousels per week", 20]]) assert.equal(cad(text).total, total, text);
  assert.equal(cad("every Monday and Thursday").total, 9); // September 2027 has 4 Mondays and 5 Thursdays
  assert.equal(cad("daily").total, 30);
});
test("UT-03 avoided weekdays are read, and unreadable or impossible requests are refused with a message", () => {
  assert.deepEqual(cad("3 posts per week, no posts on Sundays").avoid, [6]);
  for (const text of ["lots please", "0 posts", "90 posts", "8 posts per day"]) { const c = cad(text); assert.equal(c.ok, false, text); assert.ok(c.error.length > 10); }
  assert.equal(cad("12 posts", SEP, 10).ok, false);
});
test("UT-04 calendar arithmetic", () => {
  assert.equal(weekdayOf(2027, 9, 1), 2); assert.equal(daysIn(2028, 2), 29); assert.equal(longDate("2027-01-26"), "Tuesday 26 January");
  assert.deepEqual([1, 7, 8, 21, 22, 31].map(weekOf), [0, 0, 1, 2, 3, 3]); assert.deepEqual(weekRange(3, 30), [22, 30]);
  assert.deepEqual(upcomingMonths(new Date("2026-12-24T00:00:00Z"), 2).map((m) => m.value), ["2027-01", "2027-02"]);
});
test("UT-05 occasions: rules, movable dates and markets", () => {
  assert.deepEqual([2027, 2028, 2030].map((y) => easter()(y)), [[3, 28], [4, 16], [4, 21]]);
  const names = (y, m, k) => occasionsIn({ year: y, month: m }, k).map((o) => `${o.day} ${o.name}`);
  assert.ok(names(2027, 9, "IN").includes("4 Ganesh Chaturthi")); assert.ok(names(2027, 9, "IN").includes("5 Teachers’ Day"));
  assert.ok(!names(2027, 9, "GB").some((n) => /Ganesh|Onam/.test(n)));
  assert.ok(names(2027, 11, "GLOBAL").includes("26 Black Friday"));
  assert.ok(missingMoving(2029, "IN").includes("Diwali"), "a year with no published date is reported, not guessed");
  assert.equal(occasionsIn({ year: 2029, month: 10 }, "IN").some((o) => o.name === "Diwali"), false);
});
test("UT-06 every occasion is complete, valid and drawable", () => {
  assert.equal(new Set(OCCASIONS.map((o) => o.id)).size, OCCASIONS.length);
  for (const o of OCCASIONS.map((x) => ({ ...x, ...linesFor(x.id) }))) { assert.ok(MOTIFS[o.motif], `${o.name} motif`); assert.ok(o.line && o.ask && o.headline.length <= 40, o.name); }
  for (let m = 1; m <= 12; m++) for (const k of ["IN", "GB", "GLOBAL"]) for (const o of occasionsIn({ year: 2027, month: m }, k)) assert.ok(o.day >= 1 && o.day <= daysIn(2027, m), o.name);
});
test("UT-07 palettes: names, hex, defaults, readable text", () => {
  assert.deepEqual(parsePalette("Royal blue and pink").colors.slice(0, 2), ["#2546c8", "#ec4c94"]);
  assert.equal(parsePalette("#0af").colors[0], "#00aaff"); assert.equal(parsePalette("something nice").matched, false);
  for (const t of ["yellow and white", "white", "black", "navy, gold", "grey", "", "mint and cream"]) for (const c of parsePalette(t, 3).colors) { assert.match(c, /^#[0-9a-f]{6}$/); assert.ok(contrast(c, readableOn(c)) >= 4.5, `${t} ${c}`); }
});
test("UT-08 the brief reader uses the visitor's own words", () => {
  const p = analyseBrief(validateBrief(brief()).brief);
  assert.equal(p.brand, "Aravalli Strikers"); assert.deepEqual(p.offers, ["team merchandise", "academy places"]);
  assert.deepEqual(p.audiences, ["cricket fans", "young cricketers", "parents"]);
  assert.equal(detectBrand("Spoke & Mortar is a bicycle repair shop in Leeds."), "Spoke & Mortar");
  assert.equal(detectBrand("We are a shop."), "");
});
test("UT-09 audiences don't keep a stray capital mid-sentence", () => {
  for (const s of SAMPLES) for (const a of analyseBrief(validateBrief({ ...s, month: "2027-01" }).brief).audiences) assert.match(a, /^\p{Ll}/u, a);
});
test("UT-10 validation: missing fields, unknown market, oversized and control characters", () => {
  const bad = validateBrief({}); assert.equal(bad.ok, false);
  assert.deepEqual(Object.keys(bad.errors).sort(), ["brand", "description", "month"]);
  assert.equal(validateBrief(brief({ market: "__proto__" })).brief.market, "GLOBAL");
  assert.ok(validateBrief(brief({ description: "x".repeat(9000) })).brief.description.length <= 4000);
  assert.equal(validateBrief(brief({ brand: "Bad\u0000\u0007 Name" })).brief.brand.includes("\u0000"), false);
});

const CTX = { brand: "Acme Tea", corpus: "Acme Tea sells tea. Free samples on Fridays.", year: 2027 };
const post = (over = {}) => ({ id: "p1", day: 5, theme: "Hello from Acme Tea", caption: "Acme Tea is here, and we would love to hear from you this week.", hashtags: ["AcmeTea"], ...over });
const codes = (p, others) => checkPost(p, CTX, others).map((f) => f.code);
test("UT-11 checker passes a clean post", () => assert.deepEqual(codes(post()), []));
test("UT-12 checker flags invented facts, offers, claims, links and blanks", () => {
  for (const [text, code] of [["Get 40% today.", "number"], ["Win tickets in our giveaway!", "offer"], ["We are the best in town, guaranteed.", "claim"], ["Go to https://x.example now.", "link"], ["Start here: [add link]", "blank"]]) assert.ok(codes(post({ caption: `${post().caption} ${text}` })).includes(code), text);
  assert.equal(codes(post({ caption: `${post().caption} Free samples.` })).includes("offer"), false, "the brief says free");
});
test("UT-13 checker rejects short, brandless, duplicate and marked-up posts", () => {
  assert.ok(codes(post({ caption: "Acme Tea" })).includes("too_short"));
  assert.ok(codes(post({ theme: "Hi", caption: "x".repeat(60), hashtags: [] })).includes("no_brand"));
  assert.ok(codes(post({ caption: `${post().caption} <b>bold</b>` })).includes("artefact"));
  assert.ok(codes(post(), [post({ id: "p2" })]).includes("duplicate"));
});
test("UT-14 checker flags an occasion post moved off its day", () => {
  const occasion = { id: "x", name: "Republic Day", day: 26, evidence: "fixed" };
  assert.equal(codes(post({ occasion, day: 26 })).includes("moved"), false);
  assert.match(checkPost(post({ occasion, day: 27 }), CTX).find((f) => f.code === "moved").message, /26th/);
});
test("UT-15 plan checker catches a wrong count, a wrong week, a clash and an impossible day", () => {
  const cadence = { total: 2, weeks: [1, 1, 0, 0] };
  assert.deepEqual(checkPlan([{ day: 1, week: 0 }, { day: 9, week: 1 }], cadence, 30), []);
  assert.ok(checkPlan([{ day: 1, week: 0 }], cadence, 30).length >= 2);
  assert.ok(checkPlan([{ day: 1, week: 0 }, { day: 1, week: 0 }], cadence, 30).some((i) => /share a day/.test(i)));
  assert.ok(checkPlan([{ day: 1, week: 0 }, { day: 32, week: 1 }], cadence, 31).some((i) => /outside/.test(i)));
});
test("UT-16 posters: no user text or odd values in the artwork, readable, every motif and layout", () => {
  const { colors } = parsePalette("navy and gold");
  for (const motif of Object.keys(MOTIFS)) for (const layout of LAYOUTS) {
    const p = { headline: `<script>alert("x")</script> & co`, art: { motif, layout, tone: 1, seed: 7 } };
    assert.ok(!/<text|alert|NaN|undefined/.test(drawPoster(p, colors)), `${motif}/${layout}`);
  }
  const bad = '"/><script>alert(1)</script>', odd = drawPoster({ headline: bad, art: { motif: "constructor", layout: bad, tone: bad, seed: bad } }, [bad, "#0f5f6b", "#111111", "#eeeeee"]);
  assert.ok(!/script|alert|NaN|undefined/.test(odd), odd.slice(0, 200)); assert.equal(safeHex("#ABCDEF"), "#abcdef"); for (const c of [bad, null, "", "#-1-1-1", "red"]) assert.match(safeHex(c), /^#[0-9a-f]{6}$/);
  for (let tone = 0; tone < 4; tone++) assert.match(posterInk({ art: { tone } }, colors), /^#/);
});
test("UT-17 poster words always land inside the poster (real font widths are checked in E2E-13)", () => {
  for (const h of ["Hi", "", "A headline that is quite a bit longer than usual for this", "Donaudampfschifffahrtsgesellschaft", "W".repeat(60), "नया साल मुबारक हो सबको"]) for (const t of posterText({ headline: h }, "Brand")) { assert.ok(t.y > 100 && t.y <= 960, h); assert.ok(t.size >= 40); }
  assert.ok(posterText({ headline: "W".repeat(60) }, "Brand").length > 3, "an endless word is split");
  assert.deepEqual(wrap("aaa bbb ccc", 4.2), ["aaa bbb", "ccc"]);
});
test("UT-18 text helpers", () => {
  assert.equal(joinList(["a", "b", "c"]), "a, b and c");
  assert.deepEqual([1, 2, 3, 4, 11, 12, 13, 21, 22, 30, 31].map(ordinal), ["1st", "2nd", "3rd", "4th", "11th", "12th", "13th", "21st", "22nd", "30th", "31st"]);
});
test("UT-19 CSV cells can't run as formulas", () => {
  for (const v of ["=1+1", "+1", "-1", "@SUM(A1)"]) assert.equal(csvCell(v), `"'${v}"`);
  assert.equal(csvCell('say "hi"'), '"say ""hi"""'); assert.equal(csvCell(null), '""');
});
