// Tries to break the user flow. BRK-01 to 05, 07, 09 and 10 are faults 0.1.2 had; BRK-15 to 28 are faults the testers playing personas found in 0.2.2. The rest guard paths that held up.
import { readFile } from "node:fs/promises";
import { expect } from "@playwright/test";
import { create, follow, openUnfinished, sample, watch, test } from "./helpers.js";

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
  test.slow(); // eight page loads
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
  await page.locator("#restart").click(); await expect(page.locator("#view-brief")).toBeVisible(); await page.waitForTimeout(1200); /* the slow-server message must not replace Undo */ const answered = page.waitForResponse("**/api/posts/redraft"); release(); await answered;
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
  await page.setViewportSize({ width: 1280, height: 800 }); await expect(page.locator(".cal-head")).toHaveJSProperty("inert", false); await expect(page.locator("body")).not.toHaveCSS("overflow", "hidden");
  await page.setViewportSize({ width: 390, height: 800 }); await expect(page.getByRole("dialog")).toBeVisible(); await page.keyboard.press("Escape"); await expect(page.locator("#panel")).toBeHidden(); await expect(page.locator("#export")).toBeEnabled();
});
test("BRK-12 blocked storage: the whole journey still works", async ({ page }) => {
  await page.addInitScript(() => { Object.defineProperty(window, "localStorage", { get() { throw new DOMException("blocked", "SecurityError"); } }); });
  const problems = watch(page); await create(page); await approveOne(page); expect(problems).toEqual([]);
});
test("BRK-13 a typed brand name survives a slow server answer after coming back", async ({ page }) => {
  test.slow(); // seven page loads
  await page.route("**/api/config", async (r) => { await new Promise((ok) => setTimeout(ok, 150)); await r.continue(); });
  await page.goto("/"); await page.locator("#description").fill("Harbour Books is a small bookshop by the sea."); await page.locator("#brand").fill("Harbour & Co");
  for (let i = 0; i < 3; i++) { await follow(page, "Privacy"); await page.goBack(); await expect(page.locator("#version")).not.toBeEmpty(); await page.waitForTimeout(200); await expect(page.locator("#brand")).toHaveValue("Harbour & Co"); }
  await page.locator("#brand").fill(""); await page.locator("#description").fill("Quay Tea is a tea shop."); await expect(page.locator("#brand")).toHaveValue("Quay Tea");
});
test("BRK-14 posters that can’t load give a plain message and lose nothing", async ({ page }) => {
  await page.route("**/js/shared/art.js", (r) => r.abort()); await page.goto("/"); await sample(page, "cricket club"); await page.getByRole("button", { name: "Create calendar" }).click();
  await expect(page.locator("#form-error")).toContainText("couldn’t load the posters"); await expect(page.locator("#submit")).toBeEnabled(); await expect(page.locator("#brand")).toHaveValue("Aravalli Strikers");
});
const DRAFT = "I make mango pickle and papad at home, call 9823012345";
test("BRK-15 a second tab on its brief takes in edits made elsewhere, and can't bring old work back", async ({ page, context }) => {
  await create(page); const other = await context.newPage(); await other.goto("/"); await expect(other.locator(".tile")).toHaveCount(9); await other.keyboard.press("Escape"); await other.locator("#edit-brief").click();
  await page.locator(".tile").first().click(); await page.locator("#edit-theme").fill("Changed in the first tab"); await expect(other.locator("#back")).toBeVisible();
  await other.locator("#back").click(); await other.locator(".tile").first().click(); await expect(other.locator("#edit-theme")).toHaveValue("Changed in the first tab"); await other.keyboard.press("Escape"); await other.locator("#edit-brief").click();
  if (await page.getByRole("dialog").isVisible()) await page.keyboard.press("Escape");
  await page.locator("#restart").click(); await expect(other.locator("#back")).toBeHidden();
});
test("BRK-16 a damaged saved calendar gives a message and a working brief page", async ({ page }) => {
  await create(page); const good = await page.evaluate(() => localStorage["campaign-crafter.v1"]);
  for (const harm of ["c.posts[0].findings=[null]", "c.steps=[null]"]) {
    await page.evaluate(([text, how]) => { const s = JSON.parse(text), c = s.campaign; if (how.includes("findings")) c.posts[0].findings = [null]; else c.steps = [null]; localStorage["campaign-crafter.v1"] = JSON.stringify(s); }, [good, harm]);
    await page.reload(); await expect(page.locator("#toast")).toContainText("damaged"); await expect(page.locator("#view-brief")).toBeVisible();
  }
});
test("BRK-17 typing is kept through a reload before there is a calendar, and Start over clears it", async ({ page }) => {
  await page.goto("/"); await page.locator("#description").fill(DRAFT); await page.locator("#brand").fill("Asha Pickles"); await page.goto("about:blank"); await page.goto("/");
  await expect(page.locator("#description")).toHaveValue(DRAFT); await expect(page.locator("#brand")).toHaveValue("Asha Pickles");
  await page.locator("#submit").click(); await expect(page.locator(".tile")).toHaveCount(8); if (await page.getByRole("dialog").isVisible()) await page.keyboard.press("Escape");
  await page.locator("#restart").click(); await page.goto("about:blank"); await page.goto("/"); await expect(page.locator("#description")).toHaveValue("");
});
test("BRK-18 a double tap on Approve approves once, and taking it back says so", async ({ page }) => {
  await create(page); await page.locator(".tile:not(:has(.mark))").first().click(); await page.locator("#approve").dblclick(); await expect(summary(page)).toContainText("1 approved");
  await page.waitForTimeout(800); await page.locator("#approve").click(); await expect(summary(page)).toContainText("0 approved"); await expect(page.locator("#toast")).toContainText("Approval removed");
});
test("BRK-19 on a phone, Back closes the open post instead of leaving", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 }); await create(page);
  for (let i = 0; i < 2; i++) { await page.locator(".tile").first().click(); await expect(page.getByRole("dialog")).toBeVisible(); await page.goBack(); await expect(page.locator("#panel")).toBeHidden(); await expect(page.locator("#calendar-title")).toBeVisible(); }
  await page.locator(".tile").first().click(); await page.getByRole("button", { name: "Close post" }).click(); await page.locator(".tile").nth(1).click(); await page.waitForTimeout(300); await expect(page.getByRole("dialog")).toBeVisible(); await page.goBack(); await expect(page.locator("#panel")).toBeHidden();
});
test("BRK-20 weeks without posts keep their height, and Undo stays on one line on a small phone", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 }); await page.goto("/"); await page.locator("#description").fill(DRAFT); await page.locator("#brand").fill("Asha"); await page.locator("#cadence").fill("one");
  await page.locator("#submit").click(); await expect(page.locator(".tile")).toHaveCount(1);
  for (const height of await page.locator(".month tbody tr").evaluateAll((rows) => rows.map((r) => r.getBoundingClientRect().height))) expect(height).toBeGreaterThan(30);
  await page.locator("#restart").click(); expect((await page.getByRole("button", { name: "Undo" }).boundingBox()).width).toBeGreaterThan(38);
  expect(await page.getByRole("button", { name: "Undo" }).evaluate((e) => { const r = document.createRange(); r.selectNodeContents(e); return r.getClientRects().length; })).toBe(1);
});
test("BRK-21 nothing can be sent before the page's code has loaded", async ({ page }) => {
  await page.route("**/js/app.js", async (r) => { await new Promise((ok) => setTimeout(ok, 1500)); await r.continue(); });
  await page.goto("/", { waitUntil: "commit" }); await page.locator("#description").fill(DRAFT); await expect(page.locator("#submit")).toBeDisabled(); await page.locator("#brand").press("Enter"); await expect(page.locator("#submit")).toBeEnabled(); expect(new URL(page.url()).search).toBe("");
});
test("BRK-22 text that is too long to fit says so", async ({ page }) => {
  await page.goto("/"); await expect(page.locator("#submit")).toBeEnabled(); await page.locator("#description").focus();
  await page.evaluate(() => { const e = new Event("paste", { bubbles: true }); Object.defineProperty(e, "clipboardData", { value: { getData: () => "x".repeat(4100) } }); document.querySelector("#description").dispatchEvent(e); });
  await expect(page.locator("#toast")).toContainText("100 characters were left out");
});
test("BRK-23 a slow server shows that the page is still working", async ({ page }) => {
  await page.route("**/api/campaigns", async (r) => { await new Promise((ok) => setTimeout(ok, 9000)); await r.continue(); });
  await page.goto("/"); await sample(page, "cricket club"); await page.locator("#submit").click(); await expect(page.locator("#submit")).toContainText("Still working", { timeout: 9500 }); await expect(page.locator(".tile")).toHaveCount(9);
});
const focused = (page) => page.evaluate(() => document.activeElement.id || document.activeElement.tagName);
test("BRK-24 the keyboard never loses its place after a rewrite, its undo, a failure or Start over", async ({ page }) => {
  await create(page); await page.locator(".tile").first().click(); await page.locator("#redraft").focus(); await page.keyboard.press("Enter"); await expect(page.locator("#toast")).toContainText("New version"); await expect.poll(() => focused(page)).toBe("redraft");
  await page.getByRole("button", { name: "Undo" }).focus(); await page.keyboard.press("Enter"); await expect.poll(() => focused(page)).toBe("redraft");
  await page.keyboard.press("Escape"); await page.locator("#restart").focus(); await page.keyboard.press("Enter"); await expect.poll(() => focused(page)).toBe("brief-title");
  await page.route("**/api/campaigns", (r) => r.fulfill({ status: 500, contentType: "application/json", body: '{"error":{"message":"Sorry, try again."}}' })); await sample(page, "cricket club"); await page.locator("#submit").focus(); await page.keyboard.press("Enter"); await expect.poll(() => focused(page)).toBe("form-error");
});
test("BRK-25 a field being edited is never hidden behind the Approve bar, even when zoomed in", async ({ page }) => {
  await page.setViewportSize({ width: 683, height: 384 }); await create(page); await page.locator(".tile").first().click();
  for (const size of [{ width: 683, height: 384 }, { width: 390, height: 600 }]) {
    await page.setViewportSize(size);
    for (const id of ["edit-theme", "edit-tags", "edit-headline", "edit-day"]) {
      await page.locator("#panel").evaluate((e) => { e.scrollTop = 0; }); await page.locator(`#${id}`).focus();
      // Safari's engine scrolls to a focused field a frame or two later, so wait for the result.
      await expect.poll(() => page.locator(`#${id}`).evaluate((e) => { const r = e.getBoundingClientRect(), at = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return at === e || e.contains(at); }), { message: `${id} at ${size.width}` }).toBe(true);
    }
  }
});
test("BRK-26 Undo stays while the keyboard is on it, and waiting is announced", async ({ page }) => {
  await page.clock.install(); await create(page); if (await page.getByRole("dialog").isVisible()) await page.keyboard.press("Escape"); await page.locator("#restart").click(); const undo = page.getByRole("button", { name: "Undo" });
  await undo.focus(); await page.clock.runFor(70000); await expect(undo).toBeFocused(); await page.locator("#description").focus(); await page.clock.runFor(31000); await expect(undo).toHaveCount(0);
  let release; await page.route("**/api/campaigns", async (r) => { await new Promise((ok) => { release = ok; }); await r.continue(); });
  await sample(page, "cricket club"); await page.locator("#submit").click(); await page.clock.runFor(1500); await expect(page.locator("#toast")).toContainText("Creating your calendar"); await expect.poll(() => typeof release).toBe("function"); release(); await expect(page.locator(".tile")).toHaveCount(9);
});
test("BRK-27 errors clear as they are fixed, and editing an approved post says it needs approving again", async ({ page }) => {
  await page.goto("/"); await page.locator("#submit").click(); await expect(page.locator("#description")).toHaveAttribute("aria-invalid", "true"); await page.locator("#description").fill("Tidal Books is an independent bookshop by the sea.");
  for (const f of ["description", "brand"]) { await expect(page.locator(`#${f}-error`)).toBeEmpty(); await expect(page.locator(`#${f}`)).not.toHaveAttribute("aria-invalid"); }
  await page.locator("#submit").click(); await approveOne(page); await page.locator("#edit-headline").fill("New words"); await expect(page.locator("#toast")).toContainText("needs approving again"); await expect(summary(page)).toContainText("0 approved");
});
test("BRK-28 replacing approved posts is said first, and a Word file renamed .txt is refused", async ({ page }) => {
  await create(page); await approveOne(page); if (await page.getByRole("dialog").isVisible()) await page.keyboard.press("Escape"); await page.locator("#edit-brief").click(); await expect(page.locator("#replacing")).toContainText("1 approved post");
  await page.locator("#file").setInputFiles({ name: "brief.txt", mimeType: "text/plain", buffer: Buffer.from("PK\u0003\u0004\u0000\u0000word/document.xml") }); await expect(page.locator("#file-status")).toContainText("isn’t a plain text file"); await expect(page.locator("#brand")).toHaveValue("Aravalli Strikers");
});
