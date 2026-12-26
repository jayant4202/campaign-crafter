// Keeps the documentation usable: links work, every document is indexed, records run newest first.
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../..", import.meta.url));
const read = (f) => readFileSync(join(root, f), "utf8");
const list = (dir) => readdirSync(join(root, dir)).filter((f) => f.endsWith(".md")).map((f) => join(dir, f));
const docs = [...list("."), ...list("docs"), ...list("docs/product"), ...list("docs/engineering")];
const slug = (h) => h.toLowerCase().replace(/[^\p{L}\p{N}\s_-]/gu, "").trim().replace(/\s/g, "-");
const anchors = (text) => [...text.matchAll(/^#+ (.+)$/gm)].map((m) => slug(m[1]));
const versions = (file, pattern) => [...read(file).matchAll(pattern)].map((m) => m[1]);
const weight = (v) => v.split(".").reduce((n, x) => n * 1000 + Number(x), 0);

test("DOC-01 every link between documents works", () => {
  const broken = [];
  for (const doc of docs) for (const [, link] of read(doc).matchAll(/\]\(([^)\s]+)\)/g)) {
    if (/^(https?|mailto):/.test(link)) continue;
    const [path, hash] = link.split("#"); const target = path ? join(root, dirname(doc), path) : join(root, doc);
    if (!existsSync(target)) broken.push(`${doc} → ${link}`);
    else if (hash && !anchors(readFileSync(target, "utf8")).includes(hash)) broken.push(`${doc} → ${link} (no such heading)`);
  }
  assert.deepEqual(broken, []);
});
test("DOC-02 every document is listed in its section's index", () => {
  for (const dir of ["docs/product", "docs/engineering"]) {
    const index = read(`${dir}/README.md`);
    for (const f of list(dir)) if (!f.endsWith("README.md")) assert.ok(index.includes(`](${relative(dir, f)})`), `${f} is missing from ${dir}/README.md`);
  }
  for (const f of list(".")) assert.ok(read("docs/README.md").includes(`](../${f})`), `${f} is missing from docs/README.md`);
  assert.deepEqual(list("docs"), [join("docs", "README.md")], "documents belong in docs/product or docs/engineering");
});
test("DOC-03 records run newest first and start with the current version", () => {
  const current = JSON.parse(read("package.json")).version;
  const records = { "CHANGELOG.md": /^## \[(\d+\.\d+\.\d+)\]/gm, "docs/engineering/VERSION-HISTORY.md": /^## (\d+\.\d+\.\d+)/gm, "docs/engineering/TESTING.md": /^### (\d+\.\d+\.\d+)/gm };
  for (const [file, pattern] of Object.entries(records)) {
    const found = versions(file, pattern); assert.equal(found[0], current, `${file} should start with ${current}`);
    assert.deepEqual(found, [...found].sort((a, b) => weight(b) - weight(a)), file);
  }
  const dates = [...read("docs/product/DECISIONS.md").matchAll(/^\| (\d+ \w+ \d{4}) \|/gm)].map((m) => Date.parse(`${m[1]} UTC`));
  assert.ok(dates.length > 1 && dates.every((d) => d > 0)); assert.deepEqual(dates, [...dates].sort((a, b) => b - a), "DECISIONS");
});
test("DOC-04 every release has a rollback plan, and README and the lock file name the current version", () => {
  for (const entry of read("docs/engineering/VERSION-HISTORY.md").split(/^## (?=\d)/m).slice(1)) assert.match(entry, /^### Rollback$/m, entry.slice(0, 40));
  const { version } = JSON.parse(read("package.json"));
  assert.ok(read("README.md").includes(`**Version:** ${version}`)); assert.equal(JSON.parse(read("package-lock.json")).version, version);
});
test("DOC-05 every page has the same header and footer, with Privacy and Licence", () => {
  const part = (f, tag) => read(`public/${f}`).match(new RegExp(`<${tag}[ >].*?</${tag}>`, "s"))[0].replace('<span id="version"></span>', "");
  for (const f of ["privacy.html", "licence.html"]) for (const tag of ["header", "footer"]) assert.equal(part(f, tag), part("index.html", tag), `${f} ${tag}`);
  for (const path of ["/privacy", "/licence"]) assert.ok(part("index.html", "footer").includes(`href="${path}"`), path);
});
