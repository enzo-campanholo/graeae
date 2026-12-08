import { expect, test, type Browser, type BrowserContext } from "@playwright/test";
import type { CreateInviteAnswer } from "../../src/shared/api.ts";
/** The appearances, as `graeae:theme` stores them (src/app/lib/theme.svelte.ts). */
type Theme = "dark" | "light" | "system" | "persona4";
import { SETUP_SECRET } from "./app.ts";

// The pages outside a room under Persona 4: Nothing here, the invite and setup, each on its
// night backdrop, which only Persona 4 mounts (Design Bible §7, Pages and marks), and each
// working exactly as in every other appearance. The list of rooms needs a second room, so
// its journey is rooms-persona4.spec.ts. These name their member Pia, whom no other
// journey uses.

const opened: BrowserContext[] = [];

test.afterEach(async () => {
  await Promise.all(opened.splice(0).map((context) => context.close()));
});

async function newBrowser(browser: Browser, baseURL: string | undefined, theme?: Theme): Promise<BrowserContext> {
  const context = await browser.newContext({ baseURL });
  if (theme) await context.addInitScript(`localStorage.setItem("graeae:theme", ${JSON.stringify(theme)})`);
  opened.push(context);
  return context;
}

const BACKDROP = '[data-slot="p4-backdrop"]';

test("Nothing here stands on the night backdrop under Persona 4, and no other appearance has it in the page at all", async ({
  browser,
  baseURL,
}) => {
  for (const theme of ["dark", "light", "system"] as const) {
    const page = await (await newBrowser(browser, baseURL, theme)).newPage();
    await page.goto("/somewhere-else");
    await expect(page.getByRole("heading", { name: "Nothing here" })).toBeVisible();
    await expect(page.locator(BACKDROP), `${theme} mounts no backdrop`).toHaveCount(0);
  }

  const page = await (await newBrowser(browser, baseURL, "persona4")).newPage();
  await page.goto("/somewhere-else");
  await expect(page.getByRole("heading", { name: "Nothing here" })).toBeVisible();
  await expect(page.getByText("If someone sent you a link, ask them for a new one.")).toBeVisible();
  await expect(page.locator(BACKDROP)).toHaveCount(1);
  // Decoration only: nothing in it is read out or takes the pointer.
  await expect(page.locator(BACKDROP)).toHaveAttribute("aria-hidden", "true");
  await expect(page.locator(BACKDROP)).toHaveCSS("pointer-events", "none");

  // Leaving Persona 4 takes it out of the page at once, with no reload.
  await page.evaluate(`delete document.documentElement.dataset.theme`);
  await expect(page.locator(BACKDROP)).toHaveCount(0);
});

test("under Persona 4 setup with secrets missing stands on the night, lists them, and its button goes on into the room", async ({
  browser,
  baseURL,
}) => {
  for (const theme of ["persona4", "dark"] as const) {
    const page = await (await newBrowser(browser, baseURL, theme)).newPage();
    // This instance has every secret, so the answer gains two missing ones, as a deploy without them would say.
    await page.route("**/api/setup", async (route) => {
      const response = await route.fetch();
      await route.fulfill({ response, json: { ...(await response.json()), missing: ["TURN_KEY_ID", "TURN_KEY_TOKEN"] } });
    });
    await page.goto(`/setup#${SETUP_SECRET}`);
    await expect(page.getByRole("heading", { name: "This browser is yours, but secrets are missing" })).toBeVisible();
    await expect(page.getByRole("list", { name: "Missing secrets" }).getByRole("listitem")).toHaveText(["TURN_KEY_ID", "TURN_KEY_TOKEN"]);
    await expect(page.locator(BACKDROP)).toHaveCount(theme === "persona4" ? 1 : 0);
    await page.getByRole("button", { name: "Go to the room" }).click();
    await expect(page.getByRole("heading", { name: "First room" })).toBeVisible();
    await expect(page.locator(BACKDROP)).toHaveCount(0);
  }
});

test("under Persona 4 the invite stands on the night, names the member as they wrote it, and joining goes into the room", async ({
  browser,
  baseURL,
}) => {
  const ownerContext = await newBrowser(browser, baseURL);
  const owner = await ownerContext.newPage();
  await owner.goto(`/setup#${SETUP_SECRET}`);
  await expect(owner.getByRole("heading", { name: "First room" })).toBeVisible();
  const room = owner.url();
  const made = await ownerContext.request.post("/api/owner/invites", { data: { name: "Pia" } });
  expect(made.status(), "the invite was refused").toBe(200);
  const { invite } = (await made.json()) as CreateInviteAnswer;

  // In Dark, the plain column, with nothing of the night in the page.
  const glance = await (await newBrowser(browser, baseURL, "dark")).newPage();
  await glance.goto(`/invite/${invite.code}`);
  await expect(glance.getByRole("button", { name: "Join as Pia" })).toBeVisible();
  await expect(glance.locator(BACKDROP)).toHaveCount(0);
  await glance.context().close();

  const page = await (await newBrowser(browser, baseURL, "persona4")).newPage();
  await page.goto(`/invite/${invite.code}`);
  const join = page.getByRole("button", { name: "Join as Pia" });
  await expect(join).toBeVisible();
  await expect(page.locator(BACKDROP)).toHaveCount(1);
  // The name keeps its own case on the slab, as everywhere in Persona 4 (Bible §3).
  await expect(join).toHaveCSS("text-transform", "none");
  await expect(page.getByText("graeae will remember this browser as yours.")).toBeVisible();
  await join.click();
  await expect(page).toHaveURL(room);
  await expect(page.getByRole("link", { name: "Pia · you" })).toBeVisible();
  await expect(page.locator(BACKDROP)).toHaveCount(0);
});
