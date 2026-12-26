// Runs the real Worker in-process with real migrations. Pass `vars` to change configuration.
import worker from "../../src/index.js";
import { upcomingMonths } from "../../public/js/shared/dates.js";
import { makeD1 } from "./d1.mjs";

export const nextMonth = () => upcomingMonths(new Date(), 1)[0].value;
export const brief = (over = {}) => ({
  brand: "Aravalli Strikers", description: "Aravalli Strikers is a cricket club based in Jaipur. We run an academy for young players.",
  goals: "* Increase brand awareness: Be known across Jaipur.\n* Drive fan engagement: Get closer to fans.", audience: "* Primary: Cricket fans, young cricketers.\n* Secondary: Parents.",
  outcomes: "* Boost merchandise sales: Promote team merchandise and academy places.", cadence: "I want 2 post per week for first two weeks and 3 post in next week and 2 post in last week",
  month: nextMonth(), market: "IN", palette: "Royal blue and pink", ...over,
});
const KEY = crypto.randomUUID(); // made up for each run
export function makeApp(vars = {}) {
  const DB = "DB" in vars ? vars.DB : makeD1();
  const env = { ENVIRONMENT: "test", VISITOR_HASH_KEY: KEY, ASSETS: { fetch: async () => new Response("<h1>page</h1>", { headers: { "content-type": "text/html" } }) }, ...vars, DB };
  const pending = [];
  const call = async (method, path, body, headers = {}) => {
    const init = { method, headers: { "cf-connecting-ip": "203.0.113.7", ...(body === undefined ? {} : { "content-type": "application/json" }), ...headers }, body: body === undefined ? undefined : typeof body === "string" ? body : JSON.stringify(body) };
    const res = await worker.fetch(new Request(`https://app.test${path}`, init), env, { waitUntil: (p) => pending.push(p) });
    await Promise.all(pending.splice(0));
    const text = await res.text();
    let data = null; try { data = JSON.parse(text); } catch { /* not JSON */ }
    return { status: res.status, headers: res.headers, data, text };
  };
  return { env, call, worker, rows: (sql) => DB.raw.prepare(sql).all(), get: (p, h) => call("GET", p, undefined, h), post: (p, b, h) => call("POST", p, b, h) };
}
/** Captures log lines while `work` runs. */
export async function captureLogs(work) {
  const lines = [], saved = {};
  for (const k of ["log", "warn", "error"]) { saved[k] = console[k]; console[k] = (l) => lines.push(l); }
  try { return { result: await work(), lines }; } finally { Object.assign(console, saved); }
}
