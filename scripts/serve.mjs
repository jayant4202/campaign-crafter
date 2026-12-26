// Local server with no dependencies: runs the real Worker (src/index.js) on Node, with files from
// public/ and an in-memory SQLite database built from migrations/. Used for development and tests.
// `npx wrangler dev` runs the same code on Cloudflare's own runtime.
import "./build.mjs";
import { randomUUID } from "node:crypto";
import { createServer } from "node:http";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { extname, join, sep } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { makeD1 } from "../tests/helpers/d1.mjs";

const { default: worker } = await import("../src/index.js");
const root = fileURLToPath(new URL("../public", import.meta.url));
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".txt": "text/plain; charset=utf-8" };
// The files that may be served, listed before any request arrives. A request picks from this list and never
// names a path on disk. Like Cloudflare, privacy.html is at /privacy.
const files = new Map(readdirSync(root, { recursive: true }).filter((f) => statSync(join(root, f)).isFile()).map((f) => [`/${f.split(sep).join("/").replace(/(?:^index)?\.html$/, "")}`, join(root, f)]));
export const ASSETS = {
  async fetch(request) {
    const file = files.get(new URL(request.url).pathname);
    if (!file) return new Response("Not found", { status: 404, headers: { "content-type": "text/plain" } });
    return new Response(readFileSync(file), { headers: { "content-type": TYPES[extname(file)] || "application/octet-stream" } });
  },
};
export function serve(port, vars = {}) {
  const env = { ENVIRONMENT: "development", ...process.env, ASSETS, DB: makeD1(), VISITOR_HASH_KEY: randomUUID(), ...vars };
  const server = createServer(async (req, res) => {
    if (!URL.canParse(`http://${req.headers.host}${req.url}`)) return void res.writeHead(400).end();
    const chunks = [];
    try { for await (const c of req) chunks.push(c); } catch { return; } // the browser went away mid-request
    const request = new Request(`http://${req.headers.host}${req.url}`, { method: req.method, headers: Object.entries(req.headers).filter(([, v]) => typeof v === "string"), body: chunks.length ? Buffer.concat(chunks) : undefined });
    const response = await worker.fetch(request, env, { waitUntil: (p) => p });
    res.writeHead(response.status, Object.fromEntries(response.headers)).end(Buffer.from(await response.arrayBuffer()));
  });
  return new Promise((resolve) => server.listen(port, "127.0.0.1", () => resolve(server)));
}
if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const port = Number(process.env.PORT) || 8815;
  await serve(port);
  console.log(`Ready on http://localhost:${port}`);
}
