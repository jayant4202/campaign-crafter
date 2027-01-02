// Orchestrator: runs the agents in order, keeps the maker–checker loop honest, and records every step.
//
//   analyst → planner → checker(plan) → copywriter → checker(copy) ⟲ → art director → person
//
// Makers never approve their own work. A post that still breaks a hard rule after MAX_REWRITES is
// replaced by the built-in writer's version. Claims the brief doesn't support go to a person.
import { analyseBrief } from "../../public/js/shared/brief.js";
import { parseCadence } from "../../public/js/shared/cadence.js";
import { checkPlan, checkPost, needsPerson, needsRewrite } from "../../public/js/shared/checker.js";
import { daysIn, parseMonth } from "../../public/js/shared/dates.js";
import { joinList, plural } from "../../public/js/shared/text.js";
import { AppError } from "../lib/http.js";
import { writeWithAi } from "./aiwriter.js";
import { direct } from "./artdirector.js";
import { writePost } from "./copywriter.js";
import { plan } from "./planner.js";
import { sectorOf } from "./sectors.js";

function recorder(log) {
  const steps = [];
  return {
    steps,
    async run(agent, role, work, describe) {
      const t = performance.now();
      const result = await work();
      const step = { agent, role, ms: Math.round((performance.now() - t) * 10) / 10, summary: describe(result) };
      steps.push(step);
      log("info", "agent_step", { agent, role, ms: step.ms });
      return result;
    },
  };
}

function prepare(brief, cfg) {
  const month = parseMonth(brief.month);
  const cadence = parseCadence(brief.cadence, month, { maxPosts: cfg.maxPosts });
  if (!cadence.ok) throw new AppError(422, "invalid_brief", cadence.error, { fields: { cadence: cadence.error } });
  return { month, cadence, profile: { ...analyseBrief(brief), sector: sectorOf(brief) } };
}
const context = (profile, month) => ({ brand: profile.brand, corpus: profile.corpus, year: month.year, banned: profile.banned });

/** Uses the first version that passes the hard rules. If a busy month has used them all, tries another kind of post. */
const SPARE_ANGLES = ["question", "audience", "story", "behind", "value", "challenge", "tip"], QUIET_ANGLES = ["value", "ask", "offer"];
function writeBuiltIn(slot, profile, ctx, others, from = 0) {
  let first;
  for (const angle of slot.occasion ? [slot.angle] : [slot.angle, ...(profile.quiet ? QUIET_ANGLES : SPARE_ANGLES).filter((a) => a !== slot.angle)]) {
    for (let v = from; v < from + 6; v++) {
      const post = writePost({ ...slot, angle }, profile, v);
      first ??= post;
      if (!needsRewrite(checkPost(post, ctx, others))) return post;
    }
  }
  return first;
}

export async function runCampaign({ brief, cfg, ai = null, log = () => {} }) {
  const r = recorder(log);
  const { month, cadence, profile } = await r.run("Brief analyst", "reader", () => prepare(brief, cfg),
    (x) => `Read ${plural(x.profile.goals.length, "goal or outcome")}, ${plural(x.profile.audiences.length, "audience")} and ${plural(x.profile.offers.length, "thing")} to promote. Counted ${plural(x.cadence.total, "post")}.`);
  const slots = await r.run("Planner", "maker", () => plan(profile, cadence, month, cfg), (s) => `Placed ${plural(s.length, "post")}, ${s.filter((x) => x.occasion).length} on occasions.`);
  await r.run("Checker", "checker", () => {
    const issues = checkPlan(slots, cadence, daysIn(month.year, month.month));
    if (issues.length) { log("error", "plan_rejected", { issues }); throw new AppError(500, "plan_rejected", "The plan didn’t match your request, so we stopped. Please try again."); }
  }, () => `Plan matches the brief: ${cadence.weeks.join(" + ")} = ${cadence.total}.`);

  const ctx = context(profile, month);
  const stats = { rewrites: 0, fallbacks: 0 };
  let posts = [];
  const add = (post) => posts.push(post);

  if (ai) {
    const mine = slots.slice(0, cfg.aiPostsPerCampaign);
    let todo = mine, feedback = {}, done = new Map();
    for (let round = 0; round <= cfg.maxRewrites && todo.length; round++) {
      const batch = await r.run("Copywriter (AI)", "maker", () => writeWithAi(ai, cfg, { brief, profile, slots: todo, feedback }).catch((e) => { log("warn", "ai_writer_failed", { reason: e.message }); return new Map(); }),
        (m) => `${round ? "Rewrote" : "Wrote"} ${plural(m.size, "post")}.`);
      if (round) stats.rewrites += batch.size;
      feedback = {};
      await r.run("Checker", "checker", () => {
        const retry = [];
        for (const slot of todo) {
          const draft = batch.get(slot.id);
          if (!draft) { if (!done.has(slot.id)) retry.push(slot); continue; }
          const post = { ...slot, ...draft, writer: "ai", variant: round };
          const found = checkPost(post, ctx, [...done.values()]).filter((f) => f.level !== "note");
          if (!needsRewrite(found)) done.set(slot.id, post); // usable; may still improve
          if (found.length) { feedback[slot.id] = found.map((f) => f.message); retry.push(slot); }
        }
        todo = retry;
      }, () => (todo.length ? `Sent back ${plural(todo.length, "post")}.` : "Every post passed."));
      if (!batch.size) break; // the model is unavailable; don't spend another call
    }
    mine.forEach((slot) => { if (done.has(slot.id)) add(done.get(slot.id)); });
    stats.fallbacks = mine.length - posts.length;
  }

  const missing = slots.filter((s) => !posts.some((p) => p.id === s.id));
  if (missing.length) {
    await r.run("Copywriter (built-in)", "maker", () => missing.forEach((s) => add(writeBuiltIn(s, profile, ctx, posts))), () => `Wrote ${plural(missing.length, "post")} from the brief’s own words.`);
  }
  posts.sort((a, b) => a.day - b.day);
  const { posts: withArt, palette } = await r.run("Art director", "maker", () => direct(posts, profile, brief.palette), (x) => `Designed ${plural(x.posts.length, "poster")} ${x.palette.matched ? "in your colours" : "in a suggested palette"}.`);
  posts = await r.run("Checker", "checker", () => withArt.map((p) => ({ ...p, findings: checkPost(p, ctx, withArt) })), (list) => {
    const n = list.filter((p) => needsPerson(p.findings)).length;
    return n ? `${plural(n, "post")} ${n === 1 ? "needs" : "need"} a person to confirm something.` : "Nothing left to confirm.";
  });

  const said = posts.map((p) => `${p.theme}\n${p.caption}`.toLowerCase()).join("\n"), missed = profile.offers.filter((x) => !said.includes(x.toLowerCase()));
  const advice = [profile.quiet && "This brief is about loss, so we kept to a few quiet lines and left festivals out. Read every post with care.", profile.tradeNote,
    missed.length && `No post mentions ${joinList(missed)}. Add ${missed.length > 1 ? "them" : "it"} to a caption, or plan more posts.`].filter(Boolean);

  const writers = new Set(posts.map((p) => p.writer));
  return {
    brand: profile.brand, month: brief.month, market: profile.market, cadence: { total: cadence.total, weeks: cadence.weeks, notes: cadence.notes },
    advice, colors: palette.colors, posts, steps: r.steps,
    writer: writers.size > 1 ? "mixed" : [...writers][0], stats: { ...stats, toConfirm: posts.filter((p) => needsPerson(p.findings)).length },
  };
}

/** Writes another version of one post. The plan is recomputed, so the server never trusts a slot from the browser. */
export async function redraft({ brief, postId, variant, cfg, avoid = [], ai = null, log = () => {} }) {
  const { month, cadence, profile } = prepare(brief, cfg);
  const slots = plan(profile, cadence, month, cfg);
  const slot = slots.find((s) => s.id === postId);
  if (!slot) throw new AppError(404, "post_not_found", "That post isn’t part of this plan any more. Create the calendar again.");
  const ctx = context(profile, month);
  const others = avoid.map((theme, i) => ({ id: `other-${i}`, theme, caption: `other-${i}` }));
  let post = null;
  if (ai) {
    const draft = (await writeWithAi(ai, { ...cfg, maxOutputTokens: Math.min(cfg.maxOutputTokens, 500) }, { brief, profile, slots: [slot] }).catch((e) => { log("warn", "ai_writer_failed", { reason: e.message }); return new Map(); })).get(postId);
    if (draft) { post = { ...slot, ...draft, writer: "ai", variant }; if (needsRewrite(checkPost(post, ctx, others))) post = null; }
  }
  post ??= writeBuiltIn(slot, profile, ctx, others, variant);
  return { ...post, findings: checkPost(post, ctx) };
}
export { prepare };
