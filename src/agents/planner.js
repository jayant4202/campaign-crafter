// Planner: decides which day each post goes out and what job it does. Exact counts come from the
// cadence reader; dates balance occasions with even spacing.
import { daysIn, iso, weekOf, weekRange, weekdayOf } from "../../public/js/shared/dates.js";
import { occasionsIn } from "../../public/js/shared/occasions.js";

// The jobs a post can do, and the kind of goal each one serves.
const ANGLES = { intro: "awareness", offer: "sales", question: "engagement", audience: "engagement", behind: "awareness", story: "engagement", tip: "awareness", nudge: "sales", challenge: "engagement", value: "awareness", thanks: "engagement", ask: "sales" };
const WEEKDAY_WEIGHT = [0, 0.6, 0.2, 0.6, 0.2, 0.4, 0.4]; // Tuesday and Thursday first; a tie-breaker only

export function plan(profile, cadence, { year, month }, { occasionShare = 0.5 } = {}) {
  const days = daysIn(year, month);
  const occasions = occasionsIn({ year, month }, profile.market);
  const chosen = new Map(); // day → occasion or null
  const free = (d) => !chosen.has(d) && !cadence.avoid.includes(weekdayOf(year, month, d));

  if (cadence.dates) {
    cadence.dates.forEach((d) => chosen.set(d, occasions.find((x) => x.day === d) ?? null));
  } else {
    // Occasions first, strongest first, up to a share of each week so the brand still leads.
    cadence.weeks.forEach((n, w) => {
      const limit = n === 1 ? 1 : Math.floor(n * occasionShare) || 1;
      occasions.filter((x) => weekOf(x.day) === w && (n > 1 || x.weight === 3)).sort((a, b) => b.weight - a.weight || a.day - b.day)
        .filter((x, i, list) => list.findIndex((y) => y.day === x.day) === i && free(x.day)).slice(0, n ? limit : 0)
        .forEach((x) => chosen.set(x.day, x));
    });
    cadence.weeks.forEach((n, w) => {
      const [a, b] = weekRange(w, days);
      let have = [...chosen.keys()].filter((d) => weekOf(d) === w).length;
      for (; have < n; have++) {
        const best = Array.from({ length: b - a + 1 }, (_, i) => a + i).filter(free).map((d) => {
          const gap = Math.min(4, ...[...chosen.keys()].map((c) => Math.abs(c - d)));
          return { d, score: gap + WEEKDAY_WEIGHT[weekdayOf(year, month, d)] };
        }).sort((x, y) => y.score - x.score || x.d - y.d)[0];
        if (!best) break; // the checker reports the shortfall
        chosen.set(best.d, null);
      }
    });
  }

  // Rotate angles across the kinds of goal in the brief, so every goal gets posts.
  const kinds = [...new Set([...profile.goals.map((g) => g.kind), "awareness", "engagement"])];
  const pools = kinds.map((k) => Object.keys(ANGLES).filter((a) => ANGLES[a] === k && a !== "thanks" && (profile.offers.length || !["offer", "nudge"].includes(a))));
  const order = [];
  for (let i = 0; pools.some((p) => p[i]); i++) for (const p of pools) if (p[i]) order.push(p[i]);
  if (order.includes("intro")) order.unshift(...order.splice(order.indexOf("intro"), 1));

  const sorted = [...chosen.keys()].sort((a, b) => a - b);
  const regular = sorted.filter((d) => !chosen.get(d));
  let k = 0;
  return sorted.map((day, index) => {
    const occasion = chosen.get(day);
    // The thank-you looks back on the month, so it only ever closes it.
    const closing = day === regular.at(-1) && regular.length > 4;
    const angle = occasion ? "occasion" : closing ? "thanks" : order[k % order.length];
    const round = Math.floor(k / order.length);
    if (!occasion) k++;
    const kind = occasion ? "engagement" : ANGLES[angle];
    const matching = profile.goals.filter((g) => g.kind === kind);
    const goal = (matching.length ? matching[(round + index) % matching.length] : profile.goals[0])?.title ?? null;
    return {
      id: `p${day}`, date: iso(year, month, day), day, week: weekOf(day), angle, round, goal,
      occasion: occasion ? { id: occasion.id, name: occasion.name, day, evidence: occasion.evidence } : null,
      voice: index,
      subject: angle === "offer" || angle === "nudge" ? round + (angle === "nudge" ? 1 : 0) : round,
    };
  });
}
