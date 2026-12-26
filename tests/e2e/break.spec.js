// Tries to break the user flow. BRK-01 to 05, 07, 09 and 10 are faults 0.1.2 had; the rest guard paths that held up.
import { readFile } from "node:fs/promises";
import { expect } from "@playwright/test";
import { create, openUnfinished, sample, watch, test } from "./helpers.js";

const summary = (page) => page.locator("#calendar-summary");
const overflow = (page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
async function approveOne(page) {
  await page.locator(".tile:not(:has(.mark))").first().click();
  await page.locator("#approve").click(); await expect(summary(page)).toContainText("1 approved");
}

test("BRK-01 a saved calendar is still there after its month begins", async ({ page }) => {
  await create(page); const title = await page.locator("#calendar-title").innerText();
  await approveOne(page); const month = await page.evaluate(() => JSON.parse(localStorage["campaign-crafter.v1"]).campaign.month);
  await page.clock.setFixedTime(new Date(`${month}-03T10:00:00Z`)); await page.reload();
  await expect(page.locator("#calendar-title")).toHaveText(title); await expect(summary(page)).toContainText("1 approved");
  if (await page.locator("#panel").isVisible() && await page.locator("#edit-brief").evaluate((e) => Boolean(e.closest("[inert]")))) await page.keyboard.press("Escape");
  await page.locator("#edit-brief").click(); await expect(page.locator("#month")).not.toHaveValue(""); await expect(page.locator("#reading")).toContainText("9 posts");
});
test("BRK-02 damaged saved data opens the form instead of a broken page", async ({ page }) => {
  const problems = watch(page); await create(page);
  const good = await page.evaluate(() => localStorage["campaign-crafter.v1"]);
  for (const bad of ["{", "null", "[]", '{"campaign":{"posts":[{}],"month":"2027-01"}}', good.replace(/"colors":\[[^\]]*\]/, '"colors":["\\"/><script>"]'), good.replace(/"steps":\[.*?\]/, '"steps":null'), good.replace(/"hashtags":\[[^\]]*\]/, '"hashtags":null')]) {
    await page.evaluate((v) => localStorage.setItem("campaign-crafter.v1", v), bad); await page.reload();
    await expect(page.locator("#view-brief"), bad.slice(0, 40)).toBeVisible(); await expect(page.locator("#view-calendar")).toBeHidden(); await expect(page.locator("#reading")).toContainText("Posts");
  }
  expect(problems).toEqual([]);
});
test("BRK-03 Edit brief isn’t a dead end, and a new calendar can be undone", async ({ page }) => {
  await create(page); await approveOne(page); if (await page.getByRole("dialog").isVisible()) await page.keyboard.press("Escape");
  await page.locator("#edit-brief").click(); await page.getByRole("button", { name: "Back to your calendar" }).click(); await expect(summary(page)).toContainText("1 approved");
  if (await page.getByRole("dialog").isVisible()) await page.keyboard.press("Escape");
  await page.locator("#edit-brief").click(); await page.locator("#cadence").fill("5 posts"); await page.getByRole("button", { name: "Create calendar" }).click();
  await expect(summary(page)).toContainText("5 posts, 0 approved"); await page.getByRole("button", { name: "Undo" }).click(); await expect(summary(page)).toContainText("9 posts, 1 approved");
});
test("BRK-04 a sample or a file never wipes out a typed brief for good", async ({ page }) => {
  await page.goto("/"); await page.locator("#description").fill("Harbour Books is a small bookshop by the sea."); await page.locator("#palette").fill("teal"); await page.locator("#brand").fill("Harbour & Co");
  await sample(page, "coffee roaster"); await expect(page.locator("#brand")).toHaveValue("Monsoon Lane Coffee");
  await page.getByRole("button", { name: "Undo" }).click(); await expect(page.locator("#description")).toHaveValue(/Harbour Books/); await expect(page.locator("#brand")).toHaveValue("Harbour & Co"); await expect(page.locator("#palette")).toHaveValue("teal"); await expect(page.locator("#goals")).toHaveValue("");
  await page.locator("#file").setInputFiles({ name: "new.txt", mimeType: "text/plain", buffer: Buffer.from("Quay Tea is a tea shop.") }); await expect(page.locator("#brand")).toHaveValue("Quay Tea");
  await page.getByRole("button", { name: "Undo" }).click(); await expect(page.locator("#brand")).toHaveValue("Harbour & Co");
});
test("BRK-05 files: Windows text, empty, wrong type and too big", async ({ page }) => {
  await page.goto("/"); const put = (name, buffer) => page.locator("#file").setInputFiles({ name, mimeType: "text/plain", buffer });
  await put("notepad.txt", Buffer.concat([Buffer.from([0xff, 0xfe]), Buffer.from("Café Noir is a coffee bar.", "utf16le")])); await expect(page.locator("#description")).toHaveValue("Café Noir is a coffee bar."); await expect(page.locator("#brand")).toHaveValue("Café Noir");
  for (const [name, size, says] of [["empty.txt", 0, "no text"], ["photo.png", 9, "Only .txt"], ["big.txt", 30000, "over 20 KB"]]) { await put(name, Buffer.alloc(size, 97)); await expect(page.locator("#file-status")).toContainText(says); await expect(page.locator("#description")).toHaveValue("Café Noir is a coffee bar."); }
});
test("BRK-06 server trouble gives a plain message and keeps the brief", async ({ page }) => {
  await page.goto("/"); await sample(page, "cricket club"); const go = () => page.getByRole("button", { name: "Create calendar" }).click();
  for (const [reply, says] of [[{ status: 502, contentType: "text/html", body: "<h1>Bad gateway</h1>" }, "Something went wrong"], [{ status: 200, contentType: "text/html", body: "<p>hotel wifi</p>" }, "Something went wrong"], [{ status: 429, json: { error: { message: "That’s a lot of requests. Wait a minute, then try again." } } }, "Wait a minute"], [null, "couldn’t reach the server"]]) {
    await page.route("**/api/campaigns", (r) => (reply ? r.fulfill(reply) : r.abort())); await go(); await expect(page.locator("#form-error")).toContainText(says); await expect(page.locator("#submit")).toBeEnabled(); await expect(page.locator("#submit")).toHaveText("Create calendar"); await expect(page.locator("#brand")).toHaveValue("Aravalli Strikers"); await page.unroute("**/api/campaigns");
  }
  await go(); await expect(page.locator(".tile")).toHaveCount(9);
});
test("BRK-07 impatient clicks: one request, and starting over during a rewrite is safe", async ({ page }) => {
  const problems = watch(page); let calls = 0; await page.route("**/api/campaigns", async (r) => { calls++; await new Promise((ok) => setTimeout(ok, 300)); await r.continue(); });
  await page.goto("/"); await sample(page, "cricket club"); await page.locator("#submit").evaluate((b) => { b.click(); b.click(); b.click(); }); await expect(page.locator(".tile")).toHaveCount(9); expect(calls).toBe(1);
  let release; const held = new Promise((ok) => { release = ok; }); await page.route("**/api/posts/redraft", async (r) => { await held; await r.continue(); });
  await openUnfinished(page); await page.locator("#redraft").click(); if (await page.getByRole("dialog").isVisible()) await page.getByRole("button", { name: "Close post" }).click();
  await page.locator("#restart").click(); await expect(page.locator("#view-brief")).toBeVisible(); const answered = page.waitForResponse("**/api/posts/redraft"); release(); await answered;
  await expect(page.locator("#toast")).toContainText("Cleared."); await page.getByRole("button", { name: "Undo" }).click(); await expect(page.locator(".tile")).toHaveCount(9); expect(problems).toEqual([]);
});
test("BRK-08 writing every version of a post never makes a duplicate", async ({ page }) => {
  await create(page); await openUnfinished(page); const seen = new Set([await page.locator("#edit-theme").inputValue()]);
  for (let i = 0; i < 4; i++) { const old = await page.locator("#edit-theme").inputValue(); await page.locator("#redraft").click(); await expect(page.locator("#edit-theme")).not.toHaveValue(old); await expect(page.locator("#checks")).not.toContainText("same thing"); seen.add(await page.locator("#edit-theme").inputValue()); }
  expect(seen.size).toBeGreaterThanOrEqual(3);
});
test("BRK-09 long words, Hindi and emoji fit at every width and download", async ({ page }) => {
  test.setTimeout(60_000);
  for (const brand of ["W".repeat(60), "कैफ़े मुंबई 👨‍👩‍👧"]) {
    await page.goto("/"); await page.evaluate(() => localStorage.clear()); await page.reload(); await sample(page, "cricket club"); await page.locator("#brand").fill(brand); await page.locator("#audience").fill("x".repeat(80)); await page.locator("#goals").fill("y".repeat(200));
    for (const width of [320, 1280]) { await page.setViewportSize({ width, height: 800 }); expect(await overflow(page), `brief ${width}`).toBeLessThanOrEqual(0); }
    await page.getByRole("button", { name: "Create calendar" }).click(); await expect(page.locator(".tile")).toHaveCount(9);
    for (const width of [320, 1280]) { await page.setViewportSize({ width, height: 800 }); if (await page.locator("#panel").isHidden()) await page.locator(".tile").first().click(); expect(await overflow(page), `calendar ${width}`).toBeLessThanOrEqual(0); expect(await page.locator("#panel").evaluate((e) => e.scrollWidth - e.clientWidth), `panel ${width}`).toBeLessThanOrEqual(0); }
    await page.locator("#edit-headline").fill("😀".repeat(30)); const [file] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Download poster" }).click()]);
    expect((await readFile(await file.path())).subarray(1, 4).toString()).toBe("PNG");
  }
});
test("BRK-10 two tabs show the same calendar", async ({ page, context }) => {
  await create(page); const other = await context.newPage(); await other.goto("/"); await expect(other.locator(".tile")).toHaveCount(9);
  await approveOne(other); await expect(summary(page)).toContainText("1 approved"); await expect(page.locator("#toast")).toContainText("another tab");
  if (await other.getByRole("dialog").isVisible()) await other.keyboard.press("Escape");
  await other.locator("#restart").click(); await expect(page.locator("#view-brief")).toBeVisible();
});
test("BRK-11 turning a phone or resizing with a post open leaves nothing stuck", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 }); await create(page); await openUnfinished(page);
  await page.setViewportSize({ width: 1280, height: 800 }); expect(await page.locator(".cal-head").evaluate((e) => e.inert)).toBe(false); expect(await page.evaluate(() => getComputedStyle(document.body).overflow)).not.toBe("hidden");
  await page.setViewportSize({ width: 390, height: 800 }); await expect(page.getByRole("dialog")).toBeVisible(); await page.keyboard.press("Escape"); await expect(page.locator("#panel")).toBeHidden(); await expect(page.locator("#export")).toBeEnabled();
});
test("BRK-12 blocked storage: the whole journey still works", async ({ page }) => {
  await page.addInitScript(() => { Object.defineProperty(window, "localStorage", { get() { throw new DOMException("blocked", "SecurityError"); } }); });
  const problems = watch(page); await create(page); await approveOne(page); expect(problems).toEqual([]);
});
test("BRK-13 a typed brand name survives a slow server answer after coming back", async ({ page }) => {
  await page.route("**/api/config", async (r) => { await new Promise((ok) => setTimeout(ok, 150)); await r.continue(); });
  await page.goto("/"); await page.locator("#description").fill("Harbour Books is a small bookshop by the sea."); await page.locator("#brand").fill("Harbour & Co");
  for (let i = 0; i < 3; i++) { await page.getByRole("contentinfo").getByRole("link", { name: "Privacy" }).click(); await expect(page).toHaveURL(/\/privacy$/); await page.goBack(); await expect(page.locator("#version")).not.toBeEmpty(); await page.waitForTimeout(200); await expect(page.locator("#brand")).toHaveValue("Harbour & Co"); }
  await page.locator("#brand").fill(""); await page.locator("#description").fill("Quay Tea is a tea shop."); await expect(page.locator("#brand")).toHaveValue("Quay Tea");
});
test("BRK-14 posters that can’t load give a plain message and lose nothing", async ({ page }) => {
  await page.route("**/js/shared/art.js", (r) => r.abort()); await page.goto("/"); await sample(page, "cricket club"); await page.getByRole("button", { name: "Create calendar" }).click();
  await expect(page.locator("#form-error")).toContainText("couldn’t load the posters"); await expect(page.locator("#submit")).toBeEnabled(); await expect(page.locator("#brand")).toHaveValue("Aravalli Strikers");
});
