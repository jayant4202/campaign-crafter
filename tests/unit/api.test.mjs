import test from "node:test";
import assert from "node:assert/strict";
import { brief, captureLogs, makeApp } from "../helpers/app.mjs";
import { redactPII } from "../../src/lib/pii.js";
import { verifyTurnstile, visitorHash } from "../../src/lib/identity.js";
import { log } from "../../src/lib/trace.js";

const quiet = (f) => async () => { await captureLogs(f); };
const aiPosts = (input) => ({ response: { posts: JSON.parse(input.messages[1].content).POSTS.map((p) => ({ id: p.id, headline: "Hi", theme: `Aravalli Strikers ${p.id}`, caption: `Aravalli Strikers says hello to everyone who follows along, today and every day (${p.date}).`, hashtags: ["x"], scene: "ball" })) } });
const aiEnv = (over = {}) => { const calls = []; return { calls, vars: { GENERATION_MODE: "workers-ai", REQUIRE_TURNSTILE: "false", AI: { run: async (m, i) => { calls.push(m); return i.messages ? aiPosts(i) : { image: "aGVsbG8=" }; } }, ...over } }; };

test("API-01 health: ok, with the canary, commit and database", quiet(async () => {
  const r = await makeApp().get("/api/health"); assert.equal(r.status, 200); assert.equal(r.data.status, "ok"); assert.deepEqual(r.data.checks, { database: "ok", agents: "ok", ai: "off", visitorKey: "set" }); assert.ok(r.data.commit);
  assert.equal((await makeApp({ VISITOR_HASH_KEY: "" }).get("/api/health")).data.checks.visitorKey, "missing");
}));
test("API-02 health reports a broken database, and AI asked for but not ready", quiet(async () => {
  const broken = { prepare: () => { throw new Error("d1 down"); } };
  assert.equal((await makeApp({ DB: broken }).get("/api/health")).data.status, "degraded");
  const r = await makeApp({ GENERATION_MODE: "workers-ai" }).get("/api/health"); assert.equal(r.data.checks.ai, "blocked"); assert.ok(r.data.aiMissing.includes("AI binding"));
}));
test("API-03 a calendar is created, traced and counted", quiet(async () => {
  const app = makeApp(); const r = await app.post("/api/campaigns", { brief: brief() });
  assert.equal(r.status, 200); assert.equal(r.data.campaign.posts.length, 9); assert.equal(r.data.traceId, r.headers.get("x-trace-id"));
  const [run] = app.rows("SELECT * FROM campaign_run"); assert.equal(run.posts_requested, 9); assert.equal(run.posts_planned, 9); assert.equal(run.writer, "built-in"); assert.equal(run.trace_id, r.data.traceId);
}));
test("API-04 nothing from the brief, and no IP address, reaches the database or the logs", async () => {
  const app = makeApp(); const secret = "Zanzibar Quokka Ltd";
  const { lines } = await captureLogs(() => app.post("/api/campaigns", { brief: brief({ brand: secret, description: `${secret} is a shop. Mail owner@quokka.example or call +91 98765 43210.` }) }));
  const stored = JSON.stringify([app.rows("SELECT * FROM request_log"), app.rows("SELECT * FROM campaign_run"), app.rows("SELECT * FROM usage_counter")]);
  for (const text of [stored, lines.join("\n")]) for (const x of ["Quokka", "quokka", "98765", "203.0.113.7"]) assert.equal(text.includes(x), false, x);
  assert.equal(app.rows("SELECT visitor_hash FROM request_log")[0].visitor_hash.length, 32);
});
test("API-05 a bad brief gets field messages; months outside the window are refused", quiet(async () => {
  const app = makeApp(); let r = await app.post("/api/campaigns", { brief: {} }); assert.equal(r.status, 422); assert.ok(r.data.error.fields.description); assert.ok(r.data.error.traceId);
  r = await app.post("/api/campaigns", { brief: brief({ month: "2019-01" }) }); assert.equal(r.status, 422);
  r = await app.post("/api/campaigns", { brief: brief({ month: "2050-01" }) }); assert.ok(r.data.error.fields.month);
  r = await app.post("/api/campaigns", { brief: brief({ cadence: "loads" }) }); assert.ok(r.data.error.fields.cadence);
}));
test("API-06 cross-site, wrong type, malformed, oversized, unknown path and wrong method are refused", quiet(async () => {
  const app = makeApp({ MAX_BODY_BYTES: "4096" });
  assert.equal((await app.post("/api/campaigns", {}, { origin: "https://evil.example" })).status, 403);
  assert.equal((await app.post("/api/campaigns", "x", { "content-type": "text/plain" })).status, 415);
  assert.equal((await app.post("/api/campaigns", "{nope")).status, 400); assert.equal((await app.post("/api/campaigns", "[1]")).status, 400);
  assert.equal((await app.post("/api/campaigns", { brief: { description: "é".repeat(3000) } })).status, 413);
  assert.equal((await app.get("/api/nope")).status, 404); assert.equal((await app.get("/api/campaigns")).status, 405);
  assert.equal((await app.post("/api/campaigns", { brief: brief({ description: "Aravalli Strikers is a cricket club in Jaipur." }) }, { origin: "https://app.test" })).status, 200);
}));
test("API-07 security headers are on pages, API answers and errors", quiet(async () => {
  const app = makeApp({ ENVIRONMENT: "production" });
  for (const path of ["/", "/api/config", "/api/nope"]) {
    const { headers: h } = await app.get(path); const csp = h.get("content-security-policy");
    assert.match(csp, /script-src 'self';/); assert.ok(!/unsafe/.test(csp)); assert.match(csp, /frame-ancestors 'none'/); assert.match(csp, /upgrade-insecure-requests/);
    assert.equal(h.get("x-content-type-options"), "nosniff"); assert.match(h.get("strict-transport-security"), /63072000/); assert.match(h.get("x-trace-id"), /^[0-9a-f]{32}$/);
  }
}));
test("API-08 a valid incoming trace is continued; a bad one is replaced", quiet(async () => {
  const id = "4bf92f3577b34da6a3ce929d0e0e4736"; const app = makeApp();
  assert.equal((await app.get("/api/config", { traceparent: `00-${id}-00f067aa0ba902b7-01` })).headers.get("x-trace-id"), id);
  assert.notEqual((await app.get("/api/config", { traceparent: "junk" })).headers.get("x-trace-id"), "junk");
}));
test("API-09 rate limit per visitor per minute; the free writer survives a database outage", quiet(async () => {
  const app = makeApp({ API_REQUESTS_PER_VISITOR_PER_MINUTE: "2" }); const statuses = [];
  for (let i = 0; i < 4; i++) statuses.push((await app.post("/api/campaigns", { brief: brief() })).status);
  assert.ok(statuses.includes(429), statuses.join()); // a minute boundary may split the four
  assert.equal((await makeApp({ DB: { prepare: () => ({ bind: () => ({ first: async () => { throw new Error("down"); }, run: async () => { throw new Error("down"); } }) }) } }).post("/api/campaigns", { brief: brief() })).status, 200);
}));
test("API-10 AI spend: visitor cap, then the built-in writer takes over with a notice", quiet(async () => {
  const { vars, calls } = aiEnv(); const app = makeApp(vars);
  assert.equal((await app.post("/api/campaigns", { brief: brief() })).data.campaign.writer, "ai"); const used = calls.length;
  const second = await app.post("/api/campaigns", { brief: brief() }); assert.equal(second.data.campaign.writer, "built-in"); assert.match(second.data.notice, /today’s AI-written calendars/); assert.equal(calls.length, used);
}));
test("API-11 AI spend: site-wide cap holds across visitors, and 0 means none", quiet(async () => {
  const { vars, calls } = aiEnv({ AI_CAMPAIGNS_PER_DAY: "1" }); const app = makeApp(vars);
  await app.post("/api/campaigns", { brief: brief() }, { "cf-connecting-ip": "198.51.100.1" }); const used = calls.length;
  await app.post("/api/campaigns", { brief: brief() }, { "cf-connecting-ip": "198.51.100.2" }); assert.equal(calls.length, used);
  const off = aiEnv({ AI_CAMPAIGNS_PER_DAY: "0" }); await makeApp(off.vars).post("/api/campaigns", { brief: brief() }); assert.equal(off.calls.length, 0);
}));
test("API-12 AI spend fails closed when usage can't be counted", quiet(async () => {
  const { vars, calls } = aiEnv(); const app = makeApp({ ...vars, DB: { prepare: () => ({ bind: () => ({ first: async () => { throw new Error("down"); }, run: async () => { throw new Error("down"); } }) }) } });
  assert.equal((await app.post("/api/campaigns", { brief: brief() })).data.campaign.writer, "built-in"); assert.equal(calls.length, 0);
  assert.equal((await app.post("/api/images", { brief: brief(), headline: "x" })).status, 503); assert.equal(calls.length, 0);
}));
test("API-13 AI needs a passed bot check when it's required", quiet(async () => {
  const { vars, calls } = aiEnv({ REQUIRE_TURNSTILE: "true", TURNSTILE_SECRET: "s", TURNSTILE_SITE_KEY: "k" });
  assert.equal((await makeApp(vars).post("/api/campaigns", { brief: brief() })).status, 403); assert.equal(calls.length, 0);
  const cfg = { requireTurnstile: true }, reply = (success) => async () => new Response(JSON.stringify({ success }));
  assert.equal(await verifyTurnstile({ TURNSTILE_SECRET: "s" }, cfg, "t", null, reply(true)), true); assert.equal(await verifyTurnstile({ TURNSTILE_SECRET: "s" }, cfg, "t", null, reply(false)), false);
  assert.equal(await verifyTurnstile({}, cfg, "t", null, async () => { throw new Error("net"); }), false);
}));
test("API-14 AI images: off by default, returned as data, capped, and only image data is accepted", quiet(async () => {
  assert.equal((await makeApp().post("/api/images", { brief: brief() })).status, 404);
  const { vars } = aiEnv({ AI_IMAGES_PER_VISITOR_PER_DAY: "1" }); const app = makeApp(vars);
  assert.match((await app.post("/api/images", { brief: brief(), headline: "x" })).data.image, /^data:image\/jpeg;base64,/); assert.equal((await app.post("/api/images", { brief: brief(), headline: "x" })).status, 429);
  const bad = aiEnv(); bad.vars.AI = { run: async () => ({ image: "<svg onload=x>" }) }; assert.equal((await makeApp(bad.vars).post("/api/images", { brief: brief() })).status, 502);
}));
test("API-15 a new version comes from the server's own plan", quiet(async () => {
  const app = makeApp(); const { data } = await app.post("/api/campaigns", { brief: brief() }); const p = data.campaign.posts[1];
  const r = await app.post("/api/posts/redraft", { brief: brief(), postId: p.id, variant: 1 }); assert.equal(r.status, 200); assert.notEqual(r.data.post.caption, p.caption);
  assert.equal((await app.post("/api/posts/redraft", { brief: brief(), postId: "p77" })).status, 404);
}));
test("API-16 an unexpected fault gives a plain message, never the details", async () => {
  const { result, lines } = await captureLogs(() => makeApp({ ASSETS: { fetch: async () => { throw new Error("secret-internal-detail"); } } }).get("/"));
  assert.equal(result.status, 500); assert.equal(result.text.includes("secret-internal-detail"), false); assert.ok(lines.some((l) => l.includes("unhandled")));
});
test("API-17 old rows are pruned, recent ones kept", async () => {
  const app = makeApp({ LOG_RETENTION_DAYS: "30" }); const add = (id, days) => app.env.DB.raw.prepare("INSERT INTO request_log (span_id,trace_id,ts,method,route,status,duration_ms,version) VALUES (?,?,?,?,?,?,?,?)").run(id, "t", new Date(Date.now() - days * 864e5).toISOString(), "GET", "/", 200, 1, "0");
  add("old", 40); add("new", 2); const work = [];
  await captureLogs(async () => { await app.worker.scheduled({}, app.env, { waitUntil: (p) => work.push(p) }); await Promise.all(work); });
  assert.deepEqual(app.rows("SELECT span_id FROM request_log").map((r) => r.span_id), ["new"]);
});
test("API-18 personal data is masked in logs; trace ids are not", async () => {
  const t = redactPII("a@b.com +91 98765 43210 ABCDE1234F 4111 1111 1111 1111 10.0.0.1"); for (const x of ["a@b", "98765", "ABCDE", "4111", "10.0.0.1"]) assert.equal(t.includes(x), false, x);
  const { lines } = await captureLogs(() => log("info", "x", { span_id: "1234567890123456", note: "4111 1111 1111 1111" })); const line = JSON.parse(lines[0]); assert.equal(line.span_id, "1234567890123456"); assert.equal(line.note, "[card]");
});
test("API-19 visitor pseudonyms change daily", async () => {
  const req = new Request("https://app.test/", { headers: { "cf-connecting-ip": "203.0.113.7" } }), env = { VISITOR_HASH_KEY: "k" }, at = (d) => visitorHash(req, env, new Date(d));
  assert.equal(await at("2027-01-01T01:00Z"), await at("2027-01-01T23:00Z")); assert.notEqual(await at("2027-01-01T01:00Z"), await at("2027-01-02T01:00Z"));
});
