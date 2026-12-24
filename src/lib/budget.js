// Spend control for the optional AI mode. Counts before calling, and fails closed: if usage can't be
// counted, the model isn't called.
import { AppError } from "./http.js";

const NOUN = { campaign: "AI-written calendars", rewrite: "AI rewrites", image: "AI images" };
export async function reserve(repo, cfg, kind, visitor, now = new Date()) {
  const day = now.toISOString().slice(0, 10);
  const { visitor: mine, site } = cfg.limits[kind];
  let a, b;
  try {
    a = await repo.increment(`${kind}:${day}:v:${visitor}`, 172800);
    if (a <= mine) b = await repo.increment(`${kind}:${day}:site`, 172800);
  } catch { throw new AppError(503, "budget_unavailable", "AI usage can’t be checked right now."); }
  if (a > mine) throw new AppError(429, "visitor_limit", `You’ve used today’s ${NOUN[kind]}.`);
  if (b > site) throw new AppError(429, "daily_limit", `Today’s ${NOUN[kind]} have all been used. Come back tomorrow.`);
}
