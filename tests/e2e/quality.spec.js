import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { create, openUnfinished, watch } from "./helpers.js";

const axe = async (page) => (await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"]).analyze()).violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`);
test("E2E-20 accessibility: brief, brief with errors, calendar, open post and editing", async ({ page, browserName }) => {
  await page.goto("/"); await expect(page.locator("#version")).not.toBeEmpty(); expect(await axe(page)).toEqual([]);
  await page.getByRole("button", { name: "Create calendar" }).click(); expect(await axe(page)).toEqual([]);
  await create(page); await openUnfinished(page); expect(await axe(page)).toEqual([]);
  await page.keyboard.press("Escape"); await page.getByText("How this calendar was made").click(); expect(await axe(page)).toEqual([]);
  // The Firefox test build crashes (signal 11) when axe scans this screen: ISSUES, CC-14. The other four browsers check it.
  await page.locator("#edit-brief").click(); await expect(page.locator("#back")).toBeVisible(); if (browserName !== "firefox") expect(await axe(page)).toEqual([]);
});
test("E2E-21 keyboard: open a post, close it, and land back on the same day", async ({ page }) => {
  await create(page); await page.keyboard.press("Escape");
  const tile = page.locator(".tile").nth(2); await tile.focus(); await page.keyboard.press("Enter");
  await expect(page.locator("#panel h2")).toBeFocused();
  await page.keyboard.press("Escape"); await expect(page.locator("#panel")).toBeHidden(); await expect(tile).toBeFocused();
});
test("E2E-22 nothing scrolls sideways, at any size from 320 px", async ({ page }) => {
  test.setTimeout(60_000); // ten page states; one took over 20 s on a busy CI runner
  for (const width of [320, 390, 768, 1080, 1440]) {
    await page.setViewportSize({ width, height: 800 }); await page.goto("/");
    const over = () => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(await over(), `brief ${width}`).toBeLessThanOrEqual(0);
    await create(page); expect(await over(), `calendar ${width}`).toBeLessThanOrEqual(0);
    await page.keyboard.press("Escape"); await page.evaluate(() => localStorage.clear());
  }
});
test("E2E-23 the phone sheet is a real dialog: the page behind can't be reached", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 }); await create(page);
  await expect(page.locator("#panel")).toBeHidden(); await openUnfinished(page);
  await expect(page.getByRole("dialog")).toBeVisible(); expect(await page.locator(".cal-head").evaluate((e) => e.inert)).toBe(true);
  await page.getByRole("button", { name: "Close post" }).click(); expect(await page.locator(".cal-head").evaluate((e) => e.inert)).toBe(false);
});
test("E2E-24 security headers and 404s on the real runtime", async ({ request }) => {
  const home = await request.get("/"); const h = home.headers();
  expect(h["content-security-policy"]).toContain("script-src 'self';"); expect(h["x-frame-options"]).toBe("DENY"); expect(h["x-trace-id"]).toMatch(/^[0-9a-f]{32}$/);
  for (const p of ["/.env", "/.git/HEAD", "/src/index.js", "/api/nope"]) expect((await request.get(p)).status(), p).toBe(404);
  expect((await request.post("/api/campaigns", { data: {}, headers: { origin: "https://evil.example" } })).status()).toBe(403);
  expect((await (await request.get("/api/health")).json()).checks).toMatchObject({ database: "ok", agents: "ok", ai: "off" });
});
test("E2E-25 no request leaves the site, and no cookie is set", async ({ page, baseURL, context }) => {
  const outside = []; page.on("request", (r) => { if (!r.url().startsWith(baseURL) && !/^(data|blob):/.test(r.url())) outside.push(r.url()); });
  await create(page); expect(outside).toEqual([]); expect(await context.cookies()).toEqual([]);
});
test("E2E-26 every poster fills its tile, so it can be seen", async ({ page }) => {
  await create(page);
  const sizes = await page.locator(".tile").evaluateAll((tiles) => tiles.map((t) => { const a = t.getBoundingClientRect(), b = t.querySelector("svg, img").getBoundingClientRect(); return Math.max(Math.abs(a.width - b.width), Math.abs(a.height - b.height), Math.abs(a.top - b.top)); }));
  expect(sizes).toHaveLength(9); expect(Math.max(...sizes)).toBeLessThanOrEqual(1);
});
test("E2E-27 Privacy and Licence open from the footer, are accessible and fit every width", async ({ page, request }) => {
  const problems = watch(page);
  for (const [name, text] of [["Privacy", "deleted after 30 days"], ["Licence", "proprietary software"]]) {
    await page.goto("/"); await page.getByRole("contentinfo").getByRole("link", { name }).click();
    await expect(page).toHaveURL(new RegExp(`/${name.toLowerCase()}$`)); await expect(page.getByRole("heading", { level: 1, name })).toBeVisible();
    await expect(page.locator("main")).toContainText(text);
    expect(await axe(page)).toEqual([]);
    for (const width of [320, 768, 1440]) { await page.setViewportSize({ width, height: 800 }); expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), `${name} ${width}`).toBeLessThanOrEqual(0); }
    const response = await request.get(`/${name.toLowerCase()}`); expect(response.status()).toBe(200); expect(response.headers()["content-security-policy"]).toContain("script-src 'self';");
    for (const link of await page.locator("a[href^='/']").evaluateAll((a) => a.map((x) => x.getAttribute("href")))) expect((await request.get(link)).status(), link).toBe(200);
  }
  expect(problems).toEqual([]);
});
test("E2E-28 a half-written brief is still there after visiting Privacy", async ({ page }) => {
  await page.goto("/"); await page.locator("#description").fill("Harbour Books is a small bookshop by the sea."); await page.locator("#cadence").fill("3 posts a week"); await page.locator("#brand").fill("Harbour & Co");
  const reading = await page.locator("#reading").innerText();
  await page.getByRole("contentinfo").getByRole("link", { name: "Privacy" }).click(); await expect(page).toHaveURL(/\/privacy$/); await page.goBack();
  await expect(page.locator("#description")).toHaveValue("Harbour Books is a small bookshop by the sea."); await expect(page.locator("#cadence")).toHaveValue("3 posts a week"); await expect(page.locator("#brand")).toHaveValue("Harbour & Co");
  await expect.poll(() => page.locator("#reading").innerText()).toBe(reading);
});
