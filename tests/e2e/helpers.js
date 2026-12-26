import { expect } from "@playwright/test";
export const sample = (page, name) => page.getByRole("button", { name: `Try the ${name}` }).click();
export async function create(page, name = "cricket club") {
  await page.goto("/");
  await sample(page, name);
  await page.getByRole("button", { name: "Create calendar" }).click();
  await expect(page.locator("#calendar-title")).toBeVisible();
}
/** Opens a post that still has a blank to fill. Works on the desktop side panel and the phone sheet. */
export const openUnfinished = async (page) => { await page.locator(".tile:has(.mark:not(.ok))").first().click(); await expect(page.locator("#panel")).toBeVisible(); };
// Warnings the test browsers print about themselves or the tools driving them, not about the page.
const TOOLING = /debugger eval code|not cross-origin isolated/;
/** Fails the test on any console error, page error or blocked resource. */
export function watch(page) {
  const problems = [];
  page.on("console", (m) => { if (["error", "warning"].includes(m.type()) && !TOOLING.test(m.text())) problems.push(m.text()); });
  page.on("pageerror", (e) => problems.push(e.message));
  return problems;
}
