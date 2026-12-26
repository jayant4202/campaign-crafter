// Local server with no dependencies: runs the real Worker (src/index.js) on Node, with files from
// public/ and an in-memory SQLite database built from migrations/. Used for development and tests.
// `npx wrangler dev` runs the same code on Cloudflare's own runtime.
import "./build.mjs";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize, sep } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { makeD1 } from "../tests/helpers/d1.mjs";

const { default: worker } = await import("../src/index.js");
const root = fileURLToPath(new URL("../public", import.meta.url));
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".txt": "text/plain; charset=utf-8" };
export const ASSETS = {
  async fetch(request) {
    try {
      const path = normalize(decodeURIComponent(new URL(request.url).pathname));
      // Like Cloudflare, serves privacy.html at /privacy.
      const file = join(root, path === sep ? "index.html" : extname(path) ? path : `${path}.html`);
      if (!file.startsWith(root + sep)) throw new Error("outside");
      return new Response(await readFile(file), { headers: { "content-type": TYPES[extname(file)] || "application/octet-stream" } });
    } catch { return new Response("Not found", { status: 404, headers: { "content-type": "text/plain" } }); }
  },
};
export function serve(port, vars = {}) {
  const env = { ENVIRONMENT: "development", ...process.env, ASSETS, DB: makeD1(), VISITOR_HASH_KEY: "local-development-only", ...vars };
  const server = createServer(async (req, res) => {
    const chunks = [];
    for await (const c of req) chunks.push(c);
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
