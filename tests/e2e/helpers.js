import { test as base } from "@playwright/test";

// WebKit now and then never finishes loading a page from Cloudflare's local dev server (about 1 load in 400; none
// from a plain Node server: ISSUES, CC-15). One stalled load is tried again and noted in the report; two in a row fail.
const LOAD = 10_000;
/** Follows a footer link. If the browser never sets off, tries once more, as for a stalled load. */
export async function follow(page, name) {
  const link = page.getByRole("contentinfo").getByRole("link", { name }), there = new RegExp(`/${name.toLowerCase()}$`);
  await link.click();
  try { await page.waitForURL(there, { timeout: 5000 }); } catch {
    base.info().annotations.push({ type: "stalled load", description: name });
    console.log(`Stalled link, trying again: ${base.info().title}`);
    await link.click(); await page.waitForURL(there);
  }
}
export const test = base.extend({
  page: async ({ page, browserName }, use, info) => {
    if (browserName === "webkit") for (const name of ["goto", "reload"]) {
      const load = page[name].bind(page);
      page[name] = async (...args) => {
        try { return await load(...args, ...(args.length || name === "reload" ? [{ timeout: LOAD }] : [])); } catch (e) {
          if (e.name !== "TimeoutError") throw e;
          info.annotations.push({ type: "stalled load", description: `${name} ${args[0] ?? ""}` });
          console.log(`Stalled load, trying again: ${info.title}`);
          return load(...args);
        }
      };
    }
    await use(page);
  },
});
import { expect } from "@playwright/test";
export const sample = (page, name) => page.getByRole("button", { name: `Try the ${name}` }).click();
export async function create(page, name = "cricket club") {
  await page.goto("/");
  await sample(page, name);
  await page.getByRole("button", { name: "Create calendar" }).click();
  await expect(page.locator("#calendar-title")).toBeVisible();
}
/** Opens a post and leaves a blank in its caption. Works on the desktop side panel and the phone sheet. */
export const openUnfinished = async (page) => {
  await page.locator(".tile").first().click(); await expect(page.locator("#panel")).toBeVisible();
  const caption = page.locator("#edit-caption"); await caption.fill(`${await caption.inputValue()} [add link]`); await expect(page.locator("#checks")).toContainText("before publishing");
  await page.locator("#panel").evaluate((e) => { e.scrollTop = 0; }); // as a person would find it, not wherever typing left it
};
// Warnings the test browsers print about themselves or the tools driving them, not about the page.
const TOOLING = /debugger eval code|not cross-origin isolated/;
/** Fails the test on any console error, page error or blocked resource. */
export function watch(page) {
  const problems = [];
  page.on("console", (m) => { if (["error", "warning"].includes(m.type()) && !TOOLING.test(m.text())) problems.push(m.text()); });
  page.on("pageerror", (e) => problems.push(e.message));
  return problems;
}
