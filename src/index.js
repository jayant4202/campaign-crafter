// Campaign Crafter gateway: routing, tracing, security headers, origin checks, rate limits, AI spend
// control and logging. The work itself is in src/agents.
import { validateBrief } from "../public/js/shared/brief.js";
import { clean } from "../public/js/shared/text.js";
import { upcomingMonths } from "../public/js/shared/dates.js";
import { imagePrompt } from "./agents/artdirector.js";
import { prepare, redraft, runCampaign } from "./agents/orchestrator.js";
import { parsePalette } from "../public/js/shared/palette.js";
import { loadConfig, publicConfig } from "./config.js";
import { makeRepo } from "./db/repo.js";
import { reserve } from "./lib/budget.js";
import { overBurst } from "./lib/burst.js";
import { AppError, isSameOrigin, json, readJson, securityHeaders, withHeaders } from "./lib/http.js";
import { verifyTurnstile, visitorHash } from "./lib/identity.js";
import { log, requestFields, startTrace } from "./lib/trace.js";

const ROUTES = {
  "GET /api/health": health,
  "GET /api/config": ({ cfg }) => json(publicConfig(cfg)),
  "POST /api/campaigns": createCampaign,
  "POST /api/posts/redraft": redraftPost,
  "POST /api/images": createImage,
};

/** `made` is for a calendar that already exists: its month may have started since. */
function requireBrief(raw, cfg, { made = false } = {}) {
  const { brief, errors, ok } = validateBrief(raw);
  const now = new Date();
  const months = upcomingMonths(now, cfg.monthsAhead).map((m) => m.value);
  if (made) months.push(now.toISOString().slice(0, 7));
  if (brief.month && !months.includes(brief.month)) errors.month = made ? "This calendar’s month is over, so its posts can’t be rewritten. You can still edit them." : "Choose a month from the list.";
  if (!ok || errors.month) throw new AppError(422, "invalid_brief", made && errors.month ? errors.month : "Some parts of the brief need another look.", { fields: errors });
  return brief;
}

/** Decides whether this request may use AI. A used-up allowance falls back to the built-in writer. */
async function allowAi(ctx, kind, body) {
  const { env, cfg, repo, visitor, request } = ctx;
  if (!cfg.ai.enabled) return { ai: null, notice: null };
  if (kind === "campaign" && !(await verifyTurnstile(env, cfg, body.turnstileToken, request.headers.get("cf-connecting-ip")))) throw new AppError(403, "bot_check", "We couldn’t confirm you’re a person. Refresh the page and try again.");
  try { await reserve(repo, cfg, kind, visitor); return { ai: env.AI, notice: null }; } catch (e) {
    ctx.log("warn", "ai_not_used", { kind, reason: e.code });
    return { ai: null, notice: `${e.message} The built-in writer drafted this instead.` };
  }
}

async function createCampaign(ctx) {
  const body = await readJson(ctx.request, ctx.cfg.maxBodyBytes);
  const brief = requireBrief(body.brief, ctx.cfg);
  prepare(brief, ctx.cfg); // reject an unreadable brief before spending any AI allowance
  const { ai, notice } = await allowAi(ctx, "campaign", body);
  const t = Date.now();
  const campaign = await runCampaign({ brief, cfg: ctx.cfg, ai, log: ctx.log });
  const s = campaign.stats;
  ctx.later(() => ctx.repo?.logRun({ span_id: ctx.trace.spanId, trace_id: ctx.trace.traceId, ts: new Date().toISOString(), writer: campaign.writer, campaign_month: campaign.month, market: campaign.market, posts_requested: campaign.cadence.total, posts_planned: campaign.posts.length, rewrites: s.rewrites, fallbacks: s.fallbacks, to_confirm: s.toConfirm, duration_ms: Date.now() - t }));
  return json({ campaign, notice: [notice, ...campaign.advice].filter(Boolean).join(" ") || null, traceId: ctx.trace.traceId });
}

async function redraftPost(ctx) {
  const body = await readJson(ctx.request, ctx.cfg.maxBodyBytes);
  const brief = requireBrief(body.brief, ctx.cfg, { made: true });
  const avoid = (Array.isArray(body.avoid) ? body.avoid : []).slice(0, 31).map((x) => clean(x, 160)).filter(Boolean);
  const variant = Math.min(50, Math.max(1, Number.parseInt(body.variant, 10) || 1));
  const { ai, notice } = await allowAi(ctx, "rewrite", body);
  return json({ post: await redraft({ brief, postId: clean(body.postId, 8), variant, avoid, cfg: ctx.cfg, ai, log: ctx.log }), notice });
}

async function createImage(ctx) {
  const { cfg, env, repo, visitor } = ctx;
  if (!cfg.ai.enabled) throw new AppError(404, "ai_off", "AI images are switched off.");
  const body = await readJson(ctx.request, cfg.maxBodyBytes);
  const brief = requireBrief(body.brief, cfg, { made: true });
  const { profile } = prepare(brief, cfg);
  await reserve(repo, cfg, "image", visitor);
  const post = { headline: clean(body.headline, 80), scene: clean(body.scene, 240) };
  try {
    const out = await env.AI.run(cfg.imageModel, { prompt: imagePrompt(post, profile, parsePalette(brief.palette).colors), steps: cfg.imageSteps });
    if (typeof out?.image !== "string" || !/^[A-Za-z0-9+/=]+$/.test(out.image)) throw new Error("no_image");
    return json({ image: `data:image/jpeg;base64,${out.image}` });
  } catch (e) {
    ctx.log("error", "image_failed", { reason: e.message });
    throw new AppError(502, "image_failed", "The image couldn’t be made. Your illustrated poster is still here.");
  }
}

async function health({ cfg, env, repo, log: write }) {
  const checks = { database: "off", agents: "failing", ai: cfg.ai.enabled ? "on" : cfg.ai.wanted ? "blocked" : "off", visitorKey: env.VISITOR_HASH_KEY ? "set" : "missing" };
  if (repo) checks.database = await repo.ping().then(() => "ok", () => "failing");
  try {
    // Canary: the original demo's request must still give exactly 2 + 2 + 3 + 2.
    const c = await runCampaign({ brief: CANARY(), cfg });
    if (c.posts.length === 9 && c.cadence.weeks.join() === "2,2,3,2") checks.agents = "ok";
  } catch (e) { write("error", "canary_failed", { reason: e.message }); }
  const status = checks.agents !== "ok" ? "down" : checks.database === "failing" || checks.ai === "blocked" ? "degraded" : "ok";
  return json({ status, version: cfg.version, commit: cfg.commit, checks, ...(cfg.ai.missing.length ? { aiMissing: cfg.ai.missing } : {}) }, status === "down" ? 503 : 200);
}
const CANARY = () => ({ brand: "Canary Club", description: "Canary Club is a cricket team for everyone.", goals: "Grow awareness", audience: "Cricket fans", outcomes: "Promote team shirts", cadence: "2 post per week for first two weeks and 3 post in next week and 2 post in last week", palette: "", market: "IN", month: upcomingMonths(new Date(), 1)[0].value });

async function handleApi(ctx) {
  const { request, url, cfg, repo } = ctx;
  if (overBurst(ctx.visitor, cfg.burstPerMinute)) throw new AppError(429, "burst", "That’s a lot of requests. Wait a minute, then try again.");
  const method = request.method === "HEAD" ? "GET" : request.method; // the runtime leaves the body out of a HEAD reply
  const handler = ROUTES[`${method} ${url.pathname}`];
  if (!handler) {
    const known = Object.keys(ROUTES).find((r) => r.endsWith(` ${url.pathname}`))?.split(" ")[0];
    ctx.allow = known === "GET" ? "GET, HEAD" : known;
    throw known ? new AppError(405, "method_not_allowed", "That method isn’t allowed here.") : new AppError(404, "not_found", "There’s nothing at this address.");
  }
  if (request.method === "POST") {
    if (!isSameOrigin(request, url, cfg.allowedOrigins)) throw new AppError(403, "cross_origin", "Requests from other sites aren’t allowed.");
    // The built-in writer is free, so it stays up if the counter store is down. AI fails closed in budget.js.
    const n = await repo?.increment(`rate:${new Date().toISOString().slice(0, 16)}:${ctx.visitor}`, 120).catch(() => 0);
    if (n > cfg.requestsPerMinute) throw new AppError(429, "rate_limited", "That’s a lot of requests. Wait a minute, then try again.");
  }
  return handler(ctx);
}

export default {
  async fetch(request, env, execution) {
    const started = Date.now();
    const url = new URL(request.url);
    const trace = startTrace(request);
    const cfg = loadConfig(env);
    const repo = env.DB ? makeRepo(env.DB) : null;
    const isApi = url.pathname.startsWith("/api/");
    const ctx = {
      request, url, env, cfg, repo, trace,
      visitor: isApi ? await visitorHash(request, env) : null,
      log: (level, event, fields = {}) => log(level, event, { trace_id: trace.traceId, span_id: trace.spanId, ...fields }),
      later: (work) => execution.waitUntil(Promise.resolve().then(work).catch((e) => log("error", "background_failed", { trace_id: trace.traceId, reason: e.message }))),
    };
    let response, code = null;
    try {
      response = isApi ? await handleApi(ctx) : await env.ASSETS.fetch(request);
    } catch (e) {
      const known = e instanceof AppError;
      code = known ? e.code : "internal";
      if (!known) ctx.log("error", "unhandled", { reason: e.message, stack: e.stack });
      response = json({ error: { code, message: known ? e.message : "Something went wrong on our side. Please try again.", ...(known ? e.extra : {}), traceId: trace.traceId } }, known ? e.status : 500, ctx.allow ? { allow: ctx.allow } : {});
    }
    response = withHeaders(response, { ...securityHeaders({ turnstile: Boolean(publicConfig(cfg).turnstileSiteKey), webAnalytics: cfg.webAnalytics, upgrade: cfg.environment === "production" }), "X-Trace-Id": trace.traceId, traceparent: trace.traceparent });
    const fields = requestFields(request, url, trace);
    const ms = Date.now() - started;
    log(response.status >= 500 ? "error" : "info", "request", { ...fields, status: response.status, duration_ms: ms, error_code: code, version: cfg.version });
    if (isApi && repo && !["not_found", "burst"].includes(code) && url.pathname !== "/api/health") {
      ctx.later(() => repo.logRequest({ span_id: trace.spanId, trace_id: trace.traceId, ts: new Date(started).toISOString(), method: request.method, route: url.pathname, status: response.status, duration_ms: ms, visitor_hash: ctx.visitor, client: fields.client, country: fields.country, error_code: code, version: cfg.version }));
    }
    return response;
  },
  async scheduled(_event, env, execution) {
    if (env.DB) execution.waitUntil(makeRepo(env.DB).prune(loadConfig(env).logRetentionDays).then(() => log("info", "pruned"), (e) => log("error", "prune_failed", { reason: e.message })));
  },
};
