import { expect, test, type Browser, type BrowserContext, type BrowserContextOptions, type Page } from "@playwright/test";
import type { CreateInviteAnswer } from "../../src/shared/api.ts";

// What the Persona 4 journeys share: a browser of its own for each member, and joining
// from it by an invite.

export interface NewBrowserOptions extends BrowserContextOptions {
  /** The appearance stored on this device before the first load, as "You" would keep it. */
  theme?: "dark" | "light" | "system" | "persona4";
  /** In-page code to run before each page's own, in order. A string, as these files have no DOM types. */
  init?: string[];
}

/**
 * Gives the calling spec file its `newBrowser`: a new browser context on the app, closed
 * after each test (its pages first, so a member leaves cleanly and their shares end before
 * the next journey). Call it once, at the top of the file.
 */
export function browsers() {
  const opened: BrowserContext[] = [];
  test.afterEach(async () => {
    await Promise.all(opened.flatMap((context) => context.pages().map((page) => page.close())));
    await Promise.all(opened.splice(0).map((context) => context.close()));
  });
  return async function newBrowser(
    browser: Browser,
    baseURL: string | undefined,
    { theme, init = [], ...options }: NewBrowserOptions = {},
  ): Promise<BrowserContext> {
    const context = await browser.newContext({ baseURL, ...options });
    opened.push(context);
    if (theme) await context.addInitScript(`localStorage.setItem("graeae:theme", ${JSON.stringify(theme)})`);
    for (const script of init) await context.addInitScript(script);
    return context;
  };
}

/**
 * `name` joins from `context` by an invite the owner makes, and lands in `room`: by default
 * where the owner is. "Join as Nina", or "Entrar como Nina" in pt-BR.
 */
export async function joinAs(owner: Page, context: BrowserContext, name: string, room: string | RegExp = owner.url()): Promise<Page> {
  const made = await owner.request.post("/api/owner/invites", { data: { name } });
  expect(made.status(), "the invite was refused").toBe(200);
  const { invite } = (await made.json()) as CreateInviteAnswer;
  const page = await context.newPage();
  await page.goto(`/invite/${invite.code}`);
  await page.getByRole("button", { name: new RegExp(` ${name}$`) }).click();
  await expect(page).toHaveURL(room);
  return page;
}
