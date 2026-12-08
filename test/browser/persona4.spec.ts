import { expect, test, type Browser, type BrowserContext, type Page } from "@playwright/test";
import type { CreateInviteAnswer } from "../../src/shared/api.ts";
import { SETUP_SECRET } from "./app.ts";

// The Persona 4 appearance: a fourth choice beside Dark, Light and Match system, kept on
// this device and drawn from the first frame. Journeys share one instance. Its members
// are Nina and Otto, whom no other journey uses.

const opened: BrowserContext[] = [];

test.afterEach(async () => {
  await Promise.all(opened.splice(0).map((context) => context.close()));
});

async function newBrowser(
  browser: Browser,
  baseURL: string | undefined,
  options: { locale?: string; colorScheme?: "light" | "dark" } = {},
): Promise<Page> {
  const context = await browser.newContext({ baseURL, ...options });
  opened.push(context);
  // What the page looks like on the frame before its first paint: the boot script has run
  // and the stylesheet has loaded (both block rendering), the app has not. In-page code
  // is a string here, as these files have no DOM types.
  await context.addInitScript(`
    requestAnimationFrame(() => {
      const root = document.documentElement;
      globalThis.firstFrame = {
        theme: root.dataset.theme ?? null,
        dark: root.classList.contains("dark"),
        background: getComputedStyle(root).backgroundColor,
      };
      globalThis.firstIcon = document.querySelector("link[rel=icon]")?.href ?? null;
    });
  `);
  return context.newPage();
}

async function joinAs(owner: Page, browser: Browser, baseURL: string | undefined, name: string, locale?: string) {
  const made = await owner.request.post("/api/owner/invites", { data: { name } });
  expect(made.status(), "the invite was refused").toBe(200);
  const { invite } = (await made.json()) as CreateInviteAnswer;
  const page = await newBrowser(browser, baseURL, { locale });
  await page.goto(`/invite/${invite.code}`);
  // "Join as Nina", or "Entrar como Nina" in pt-BR.
  await page.getByRole("button", { name: new RegExp(` ${name}$`) }).click();
  await expect(page).toHaveURL(owner.url());
  return page;
}

interface Looks {
  background: string;
  colour: string;
  font: string;
  buttonRadius: string | null;
  buttonBackground: string | null;
  buttonFont: string | null;
}

/** What a theme leaves on the page, read where a member would see it, once its colours have settled. */
const looks = (page: Page) =>
  page.evaluate(`(async () => {
    const settling = document
      .getAnimations()
      .filter((animation) => animation.effect?.getComputedTiming().endTime !== Infinity);
    await Promise.all(settling.map((animation) => animation.finished.catch(() => {})));
    const root = getComputedStyle(document.documentElement);
    const body = getComputedStyle(document.body);
    const button = document.querySelector("[data-slot=button]");
    const shown = button ? getComputedStyle(button) : null;
    return {
      background: root.backgroundColor,
      colour: root.color,
      font: body.fontFamily,
      buttonRadius: shown?.borderTopLeftRadius ?? null,
      buttonBackground: shown?.backgroundColor ?? null,
      buttonFont: shown?.fontFamily ?? null,
    };
  })()`) as Promise<Looks>;

const firstFrame = (page: Page) =>
  page.evaluate("globalThis.firstFrame") as Promise<{ theme: string | null; dark: boolean; background: string } | undefined>;

/** Whether any of the Persona 4 typefaces has been fetched or is loaded in this page. */
const persona4Fonts = (page: Page) =>
  page.evaluate(`({
    fetched: performance.getEntriesByType("resource").some((entry) => /m-plus|barlow|chakra/i.test(entry.name)),
    loaded: [...document.fonts].filter((face) => face.status === "loaded").map((face) => face.family.replaceAll('"', "")),
  })`) as Promise<{ fetched: boolean; loaded: string[] }>;

test("a member picks Persona 4 from the avatar menu, and the room is Persona 4 at once and from the first frame on reload", async ({
  browser,
  baseURL,
}) => {
  const owner = await newBrowser(browser, baseURL);
  await owner.goto(`/setup#${SETUP_SECRET}`);
  await expect(owner.getByRole("heading", { name: "First room" })).toBeVisible();
  const nina = await joinAs(owner, browser, baseURL, "Nina");
  const html = nina.locator("html");

  // Dark first, as ever, with none of Persona 4's typefaces fetched.
  const bar = nina.getByRole("complementary", { name: "People" });
  await expect(bar.getByRole("button", { name: "Share screen" })).toBeVisible(); // base-copy: this page is on the baseline copy
  await expect(html).toHaveClass(/\bdark\b/);
  const dark = await looks(nina);
  expect((await persona4Fonts(nina)).fetched).toBe(false);

  // The avatar menu offers it fourth, and picking it turns the room at once.
  await bar.getByRole("button", { name: "You", exact: true }).click();
  const menu = nina.getByRole("menu");
  await expect(menu.getByRole("menuitemradio")).toHaveText(["Dark", "Light", "Match system", "Persona 4"]);
  await menu.getByRole("menuitemradio", { name: "Persona 4" }).click();
  await expect(menu.getByRole("menuitemradio", { name: "Persona 4" })).toBeChecked();
  await expect(html).toHaveAttribute("data-theme", "persona4");
  await expect(html).not.toHaveClass(/\bdark\b/);
  const persona4 = await looks(nina);
  expect(persona4.background).not.toBe(dark.background);
  expect(persona4.font).toContain("M PLUS 1p");
  expect(persona4.font).not.toContain("Geist");
  expect(persona4.buttonRadius).not.toBe(dark.buttonRadius);
  await expect.poll(async () => (await persona4Fonts(nina)).loaded).toContain("M PLUS 1p");
  // The menu still works as a menu: Escape closes it and gives the avatar back its focus.
  await nina.keyboard.press("Escape");
  await expect(menu).toHaveCount(0);
  await expect(bar.getByRole("button", { name: "You", exact: true })).toBeFocused();

  // Reloaded, the very first frame is already Persona 4: no flash of Dark or Light.
  await nina.reload();
  // Persona 4's own copy (persona4-copy.spec.ts) names the button.
  await expect(bar.getByRole("button", { name: "Broadcast screen" })).toBeVisible();
  expect(await firstFrame(nina)).toEqual({ theme: "persona4", dark: false, background: persona4.background });
  expect(await looks(nina)).toEqual(persona4);
  await bar.getByRole("button", { name: "You", exact: true }).click();
  await expect(nina.getByRole("menu").getByRole("menuitemradio", { name: "Persona 4" })).toBeChecked();

  // Back to Dark from the same menu: everything Persona 4 changed is as it was.
  await nina.getByRole("menu").getByRole("menuitemradio", { name: "Dark" }).click();
  await expect(html).not.toHaveAttribute("data-theme");
  await expect(html).toHaveClass(/\bdark\b/);
  expect(await looks(nina)).toEqual(dark);
});

test("on the You page Persona 4 is the fourth appearance, reached by the keyboard, and Light and Match system come back as they were", async ({
  browser,
  baseURL,
}) => {
  const owner = await newBrowser(browser, baseURL);
  await owner.goto(`/setup#${SETUP_SECRET}`);
  await expect(owner.getByRole("heading", { name: "First room" })).toBeVisible();
  const made = await owner.request.post("/api/owner/invites", { data: { name: "Otto" } });
  expect(made.status(), "the invite was refused").toBe(200);
  const { invite } = (await made.json()) as CreateInviteAnswer;
  // A system set to light, so Match system draws Light.
  const otto = await newBrowser(browser, baseURL, { colorScheme: "light" });
  await otto.goto(`/invite/${invite.code}`);
  await otto.getByRole("button", { name: "Join as Otto" }).click();
  await expect(otto).toHaveURL(owner.url());
  const html = otto.locator("html");

  const bar = otto.getByRole("complementary", { name: "People" });
  await bar.getByRole("button", { name: "You", exact: true }).click();
  await otto.getByRole("menu").getByRole("menuitem", { name: "You" }).click();
  const you = otto.getByRole("dialog", { name: "You" });
  const appearance = you.getByRole("radiogroup", { name: "Appearance" });
  await expect(appearance.getByRole("radio")).toHaveText(["Dark", "Light", "Match system", "Persona 4"]);

  // How Light and Match system look before Persona 4 has ever been on.
  await appearance.getByRole("radio", { name: "Light" }).click();
  await expect(html).not.toHaveClass(/\bdark\b/);
  const light = await looks(otto);
  await appearance.getByRole("radio", { name: "Match system" }).click();
  await expect(appearance.getByRole("radio", { name: "Match system" })).toHaveAttribute("aria-checked", "true");
  const system = await looks(otto);
  expect((await persona4Fonts(otto)).fetched).toBe(false);

  // The arrow key moves the choice on from Match system to Persona 4, and it takes at once.
  await appearance.getByRole("radio", { name: "Match system" }).focus();
  await otto.keyboard.press("ArrowRight");
  const persona4Radio = appearance.getByRole("radio", { name: "Persona 4" });
  await expect(persona4Radio).toHaveAttribute("aria-checked", "true");
  await expect(persona4Radio).toBeFocused();
  await expect(html).toHaveAttribute("data-theme", "persona4");
  const persona4 = await looks(otto);
  expect(persona4.background).not.toBe(light.background);
  expect(persona4.font).toContain("M PLUS 1p");

  // Light, then Persona 4 again, then Match system: each is as it was before.
  await appearance.getByRole("radio", { name: "Light" }).click();
  await expect(html).not.toHaveAttribute("data-theme");
  await expect(html).not.toHaveClass(/\bdark\b/);
  expect(await looks(otto)).toEqual(light);
  await persona4Radio.click();
  expect(await looks(otto)).toEqual(persona4);
  await appearance.getByRole("radio", { name: "Match system" }).click();
  await expect(html).not.toHaveAttribute("data-theme");
  expect(await looks(otto)).toEqual(system);
});

test("in Portuguese the appearances read Escuro, Claro, Seguir sistema and Persona 4, on the You page and in the avatar menu", async ({
  browser,
  baseURL,
}) => {
  const owner = await newBrowser(browser, baseURL);
  await owner.goto(`/setup#${SETUP_SECRET}`);
  await expect(owner.getByRole("heading", { name: "First room" })).toBeVisible();
  const nina = await joinAs(owner, browser, baseURL, "Nina", "pt-BR");
  await expect(nina.locator("html")).toHaveAttribute("lang", "pt-BR");

  const avatar = nina.getByRole("button", { name: "Você", exact: true }).first();
  await avatar.click();
  const menu = nina.getByRole("menu");
  await expect(menu.getByRole("menuitemradio")).toHaveText(["Escuro", "Claro", "Seguir sistema", "Persona 4"]);
  await menu.getByRole("menuitemradio", { name: "Persona 4" }).click();
  await expect(nina.locator("html")).toHaveAttribute("data-theme", "persona4");
  await menu.getByRole("menuitem", { name: "Você" }).click();

  const you = nina.getByRole("dialog", { name: "Você" });
  const appearance = you.getByRole("radiogroup", { name: "Aparência" });
  await expect(appearance.getByRole("radio")).toHaveText(["Escuro", "Claro", "Seguir sistema", "Persona 4"]);
  await expect(appearance.getByRole("radio", { name: "Persona 4" })).toHaveAttribute("aria-checked", "true");
});

test("under Persona 4 the browser tab shows the TV mark, from the first load on, and outside it the three sisters again", async ({
  browser,
  baseURL,
}) => {
  const owner = await newBrowser(browser, baseURL);
  await owner.goto(`/setup#${SETUP_SECRET}`);
  await expect(owner.getByRole("heading", { name: "First room" })).toBeVisible();
  const nina = await joinAs(owner, browser, baseURL, "Nina");
  const tabIcon = () => nina.evaluate(`document.querySelector("link[rel=icon]")?.href ?? null`) as Promise<string | null>;
  const iconSays = (href: string) => nina.evaluate(`fetch(${JSON.stringify(href)}).then((answer) => answer.text())`) as Promise<string>;

  const bar = nina.getByRole("complementary", { name: "People" });
  await expect(bar.getByRole("button", { name: "Share screen" })).toBeVisible(); // base-copy: this page is on the baseline copy
  const sisters = await tabIcon();
  expect(sisters).not.toBeNull();

  // Picked from the avatar menu, the tab's icon changes with the room.
  await bar.getByRole("button", { name: "You", exact: true }).click();
  await nina.getByRole("menu").getByRole("menuitemradio", { name: "Persona 4" }).click();
  await expect.poll(tabIcon).not.toBe(sisters);
  const tv = (await tabIcon())!;
  expect(await iconSays(tv)).toContain("<svg");
  expect(await iconSays(tv)).not.toBe(await iconSays(sisters!));

  // Reloaded, it is the TV mark before the app has run.
  await nina.reload();
  expect(await nina.evaluate(`globalThis.firstIcon`)).toBe(tv);
  await expect(bar.getByRole("button", { name: "Broadcast screen" })).toBeVisible();
  expect(await tabIcon()).toBe(tv);

  // Back to Dark: the three sisters, as before.
  await bar.getByRole("button", { name: "You", exact: true }).click();
  await nina.getByRole("menu").getByRole("menuitemradio", { name: "Dark" }).click();
  await expect.poll(tabIcon).toBe(sisters);
});
