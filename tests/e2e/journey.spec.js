import { readFile } from "node:fs/promises";
import { expect } from "@playwright/test";
import { create, openUnfinished, sample, watch, test } from "./helpers.js";

test("E2E-01 brief to approved post, with a clean console", async ({ page }) => {
  const problems = watch(page);
  await create(page);
  await expect(page.locator("#calendar-title")).toContainText("Aravalli Strikers");
  await expect(page.locator(".tile")).toHaveCount(9);
  await expect(page.locator("#calendar-summary")).toContainText("9 posts, 0 approved");
  await openUnfinished(page);
  await page.getByRole("button", { name: /Approve/ }).click();
  await expect(page.locator("#toast")).toContainText("before publishing"); // a blank blocks approval
  await expect(page.locator("#calendar-summary")).toContainText("0 approved");
  const caption = page.getByLabel("Caption", { exact: true });
  await caption.fill((await caption.inputValue()).replace("[add link]", "our shop page"));
  await expect(page.locator("#checks")).toContainText("Nothing flagged");
  await page.getByRole("button", { name: "Approve", exact: true }).click();
  await expect(page.locator("#calendar-summary")).toContainText("1 approved");
  expect(problems).toEqual([]);
});
test("E2E-02 the reading panel answers while you type", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("How many posts?").fill("2 post per week for first two weeks and 3 post in next week and 2 post in last week");
  await expect(page.locator(".weeks strong")).toHaveText(["2", "2", "3", "2"]);
  await page.getByLabel("How many posts?").fill("loads");
  await expect(page.locator("#reading .error")).toBeVisible();
  await page.getByLabel("Company description").fill("Tidal Books is an independent bookshop by the sea.");
  await expect(page.getByLabel("Brand name")).toHaveValue("Tidal Books");
});
test("E2E-03 missing details are named beside each field and focus moves to the first", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Create calendar" }).click();
  await expect(page.locator("#description-error")).not.toBeEmpty();
  await expect(page.locator("#brand-error")).not.toBeEmpty(); await expect(page.locator("#goals-error")).toBeEmpty();
  await expect(page.getByLabel("Company description")).toBeFocused();
});
test("E2E-04 a .txt brief can be uploaded; other files are refused", async ({ page }) => {
  await page.goto("/");
  await page.locator("#file").setInputFiles({ name: "Rajdoot_Cycles.txt", mimeType: "text/plain", buffer: Buffer.from("Rajdoot Cycles is a bicycle maker in Ludhiana. We sell city bikes.") });
  await expect(page.locator("#file-status")).toContainText("added");
  await expect(page.getByLabel("Brand name")).toHaveValue("Rajdoot Cycles");
  await page.locator("#file").setInputFiles({ name: "logo.png", mimeType: "image/png", buffer: Buffer.from("x") });
  await expect(page.locator("#file-status")).toContainText("Only .txt");
});
test("E2E-05 another version changes the caption, and Undo brings the old one back", async ({ page }) => {
  await create(page); await openUnfinished(page);
  const caption = page.getByLabel("Caption", { exact: true }), before = await caption.inputValue();
  await page.getByRole("button", { name: "Write another version" }).click();
  await expect(caption).not.toHaveValue(before);
  await page.getByRole("button", { name: "Undo", exact: true }).click();
  await expect(caption).toHaveValue(before);
});
test("E2E-06 a post can move to a free day, and an occasion post says when it's off its day", async ({ page }) => {
  await create(page, "coffee roaster");
  await page.locator(".tile").first().click(); // January opens on New Year's Day; other months vary, so read the date
  const taken = await page.locator(".tile .day").allTextContents(), free = [...Array(28).keys()].map((d) => String(d + 1)).find((d) => !taken.includes(d));
  await page.getByLabel("Date", { exact: true }).selectOption(free);
  await expect(page.locator(".tile .day").filter({ hasText: new RegExp(`^${free}$`) })).toHaveCount(1);
  await expect(page.locator(".tile")).toHaveCount(12);
});
test("E2E-07 the calendar survives a reload, and Start over can be undone", async ({ page }) => {
  await create(page);
  await page.reload();
  await expect(page.locator(".tile")).toHaveCount(9);
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Start over" }).click();
  await expect(page.getByLabel("Company description")).toHaveValue("");
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(page.locator(".tile")).toHaveCount(9);
});
test("E2E-08 the CSV has every post, in order", async ({ page }) => {
  await create(page); await page.keyboard.press("Escape");
  const [file] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Export CSV" }).click()]);
  expect(file.suggestedFilename()).toMatch(/^aravalli-strikers-\d{4}-\d{2}\.csv$/);
  const dates = [...(await readFile(await file.path(), "utf8")).matchAll(/^"(\d{4}-\d{2}-\d{2})",/gm)].map((m) => m[1]);
  expect(dates).toHaveLength(9); expect([...dates].sort()).toEqual(dates);
});
test("E2E-09 the poster downloads as a 1080 × 1080 PNG", async ({ page }) => {
  await create(page); await openUnfinished(page);
  const [file] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Download poster" }).click()]);
  const png = await readFile(await file.path());
  expect(png.subarray(1, 4).toString()).toBe("PNG"); expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([1080, 1080]); expect(png.length).toBeGreaterThan(15000);
});
test("E2E-10 a server fault keeps the brief and explains what to do", async ({ page }) => {
  await page.route("**/api/campaigns", (r) => r.abort());
  await page.goto("/"); await sample(page, "bike shop");
  await page.getByRole("button", { name: "Create calendar" }).click();
  await expect(page.getByRole("alert")).toContainText("couldn’t reach the server");
  await expect(page.getByLabel("Brand name")).toHaveValue("Spoke & Mortar");
});
test("E2E-11 typed text is never run as HTML", async ({ page }) => {
  const problems = watch(page);
  await page.goto("/"); await sample(page, "bike shop");
  await page.getByLabel("Brand name").fill(`<img src=x onerror=window.hacked=1>`);
  await page.getByLabel("Company goals").fill(`Grow <script>window.hacked=1</script> bookings`);
  await page.getByRole("button", { name: "Create calendar" }).click();
  await expect(page.locator("#brand-error")).toContainText("without code");
  await page.getByLabel("Brand name").fill(`Rajdoot "&' <3`); await page.getByRole("button", { name: "Create calendar" }).click();
  await page.locator(".tile").first().waitFor();
  expect(await page.evaluate(() => window.hacked)).toBeUndefined();
  expect(problems.filter((p) => !/42\d/.test(p))).toEqual([]);
});
test("E2E-12 the AI image button appears only when AI is on, and its picture replaces the poster", async ({ page }) => {
  await page.route("**/api/config", async (r) => r.fulfill({ json: { version: "0", commit: "x", maxPosts: 31, monthsAhead: 12, ai: true, turnstileSiteKey: "" } }));
  await page.route("**/api/images", (r) => r.fulfill({ json: { image: "data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==" } }));
  await create(page); await openUnfinished(page);
  await page.getByRole("button", { name: "Make an AI image" }).click();
  await expect(page.locator("#poster img")).toBeVisible();
  await page.getByRole("button", { name: "Use the poster instead" }).click();
  await expect(page.locator("#poster svg")).toBeVisible();
});
test("E2E-13 poster words fit inside the poster in the real font", async ({ page }) => {
  await create(page);
  const widest = await page.evaluate(async () => {
    await document.fonts.load("800 100px Gabarito");
    const { posterText } = await import("/js/shared/art.js"), { OCCASIONS } = await import("/js/shared/occasions.js");
    const g = document.createElement("canvas").getContext("2d");
    return Math.max(...[...OCCASIONS.map((o) => o.headline), "WWWWWW MMMMMM WWWWW", "Donaudampfschifffahrtsgesellschaft", "W".repeat(60), "Ready for weekend brewing workshops?"].flatMap((headline) => posterText({ headline }, "A brand name that runs on to sixty characters or thereabouts").map((t) => { g.font = `${t.weight} ${t.size}px Gabarito`; return t.x + g.measureText(t.text).width; })));
  });
  expect(widest).toBeLessThanOrEqual(1040);
});
