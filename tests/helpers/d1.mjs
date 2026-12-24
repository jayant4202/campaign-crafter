// The part of Cloudflare D1's interface the app uses, backed by Node's built-in SQLite and the real migrations.
import { DatabaseSync } from "node:sqlite";
import { readdirSync, readFileSync } from "node:fs";
const dir = new URL("../../migrations/", import.meta.url);
export function makeD1() {
  const db = new DatabaseSync(":memory:");
  for (const f of readdirSync(dir).sort()) db.exec(readFileSync(new URL(f, dir), "utf8"));
  const prepare = (sql, args = []) => ({
    bind: (...a) => prepare(sql, a),
    run: async () => db.prepare(sql).run(...args),
    first: async () => db.prepare(sql).get(...args) ?? null,
    all: async () => ({ results: db.prepare(sql).all(...args) }),
  });
  return { prepare, batch: (list) => Promise.all(list.map((s) => s.run())), raw: db };
}
