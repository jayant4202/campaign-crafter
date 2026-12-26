// One source of configuration. Every value comes from a Worker variable (wrangler.jsonc or the
// dashboard), is clamped to a safe range, and is documented in docs/engineering/SETUP.md.
import { BUILD } from "./generated/build.js";

const int = (v, fallback, min, max) => { const n = Number.parseInt(v, 10); return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback; };
const flag = (v, fallback) => (v === undefined || v === "" ? fallback : /^(1|true|on|yes)$/i.test(String(v)));

export function loadConfig(env = {}) {
  const environment = env.ENVIRONMENT || "production";
  const wantsAi = env.GENERATION_MODE === "workers-ai";
  const turnstileReady = Boolean(env.TURNSTILE_SECRET && env.TURNSTILE_SITE_KEY);
  const requireTurnstile = flag(env.REQUIRE_TURNSTILE, true);
  // AI needs the binding, the usage database and the visitor key; in production also bot protection.
  const missing = [!env.AI && "AI binding", !env.DB && "DB binding", !env.VISITOR_HASH_KEY && "VISITOR_HASH_KEY", requireTurnstile && !turnstileReady && "Turnstile keys"].filter(Boolean);
  return {
    environment, version: BUILD.version, commit: BUILD.commit,
    ai: { wanted: wantsAi, enabled: wantsAi && !missing.length, missing: wantsAi ? missing : [] },
    textModel: env.TEXT_MODEL || "@cf/meta/llama-3.3-70b-instruct-fp8-fast",
    imageModel: env.IMAGE_MODEL || "@cf/black-forest-labs/flux-1-schnell",
    maxOutputTokens: int(env.AI_MAX_OUTPUT_TOKENS, 3500, 256, 6000),
    imageSteps: int(env.AI_IMAGE_STEPS, 4, 1, 8),
    aiPostsPerCampaign: int(env.AI_POSTS_PER_CAMPAIGN, 16, 1, 31),
    aiTimeoutMs: int(env.AI_TIMEOUT_MS, 45000, 1000, 120000),
    maxRewrites: int(env.MAX_REWRITES, 1, 0, 3),
    limits: {
      campaign: { visitor: int(env.AI_CAMPAIGNS_PER_VISITOR_PER_DAY, 1, 0, 20), site: int(env.AI_CAMPAIGNS_PER_DAY, 3, 0, 500) },
      rewrite: { visitor: int(env.AI_REWRITES_PER_VISITOR_PER_DAY, 4, 0, 100), site: int(env.AI_REWRITES_PER_DAY, 10, 0, 2000) },
      image: { visitor: int(env.AI_IMAGES_PER_VISITOR_PER_DAY, 12, 0, 200), site: int(env.AI_IMAGES_PER_DAY, 45, 0, 5000) },
    },
    maxPosts: int(env.MAX_POSTS_PER_MONTH, 31, 1, 31),
    monthsAhead: int(env.MONTHS_AHEAD, 12, 1, 12),
    occasionShare: int(env.OCCASION_SHARE_PERCENT, 50, 0, 100) / 100,
    maxBodyBytes: int(env.MAX_BODY_BYTES, 32768, 4096, 131072),
    requestsPerMinute: int(env.API_REQUESTS_PER_VISITOR_PER_MINUTE, 40, 1, 10000),
    burstPerMinute: int(env.API_BURST_PER_VISITOR_PER_MINUTE, 120, 10, 100000),
    logRetentionDays: int(env.LOG_RETENTION_DAYS, 30, 1, 365),
    allowedOrigins: String(env.ALLOWED_ORIGINS || "").split(",").map((s) => s.trim()).filter(Boolean),
    requireTurnstile, turnstileSiteKey: env.TURNSTILE_SITE_KEY || "",
    webAnalytics: flag(env.WEB_ANALYTICS, false),
  };
}

/** What the browser may know. No secrets, no internal limits beyond what it needs to explain itself. */
export const publicConfig = (cfg) => ({
  version: cfg.version, commit: cfg.commit, maxPosts: cfg.maxPosts, monthsAhead: cfg.monthsAhead,
  ai: cfg.ai.enabled, turnstileSiteKey: cfg.ai.enabled && cfg.requireTurnstile ? cfg.turnstileSiteKey : "",
});
