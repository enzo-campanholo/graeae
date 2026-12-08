import { expect, test, type Browser, type Locator, type Page } from "@playwright/test";
import { SETUP_SECRET } from "./app.ts";
import { browsers, joinAs as join, type NewBrowserOptions } from "./persona4.ts";

// The Persona 4 appearance: a fourth choice beside Dark, Light and Match system, kept on
// this device and drawn from the first frame. Journeys share one instance. Its members
// are Nina and Hedda, whom no other journey uses.

const newBrowser = browsers();

// What the page looks like on the frame before its first paint: the boot script has run
// and the stylesheet has loaded (both block rendering), the app has not.
const FIRST_FRAME = `
  requestAnimationFrame(() => {
    const root = document.documentElement;
    globalThis.firstFrame = {
      theme: root.dataset.theme ?? null,
      dark: root.classList.contains("dark"),
      background: getComputedStyle(root).backgroundColor,
    };
    globalThis.firstIcon = document.querySelector("link[rel=icon]")?.href ?? null;
  });
`;

const newPage = async (browser: Browser, baseURL: string | undefined, options: NewBrowserOptions = {}) =>
  (await newBrowser(browser, baseURL, { ...options, init: [FIRST_FRAME, ...(options.init ?? [])] })).newPage();

const joinAs = async (owner: Page, browser: Browser, baseURL: string | undefined, name: string, locale?: string) =>
  join(owner, await newBrowser(browser, baseURL, { locale, init: [FIRST_FRAME] }), name);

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
  const owner = await newPage(browser, baseURL);
  await owner.goto(`/setup#${SETUP_SECRET}`);
  await expect(owner.getByRole("heading", { name: "First room" })).toBeVisible();
  const nina = await joinAs(owner, browser, baseURL, "Nina");
  const html = nina.locator("html");

  // Dark first, as ever, with none of Persona 4's typefaces fetched.
  const bar = nina.getByRole("complementary", { name: "People" });
  await expect(bar.getByRole("button", { name: "Share screen" })).toBeVisible(); // base-copy: Dark, before Persona 4 is picked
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
  const owner = await newPage(browser, baseURL);
  await owner.goto(`/setup#${SETUP_SECRET}`);
  await expect(owner.getByRole("heading", { name: "First room" })).toBeVisible();
  // A system set to light, so Match system draws Light.
  const hedda = await join(owner, await newBrowser(browser, baseURL, { colorScheme: "light", init: [FIRST_FRAME] }), "Hedda");
  const html = hedda.locator("html");

  const bar = hedda.getByRole("complementary", { name: "People" });
  await bar.getByRole("button", { name: "You", exact: true }).click();
  await hedda.getByRole("menu").getByRole("menuitem", { name: "You" }).click();
  const you = hedda.getByRole("dialog", { name: "You" });
  const appearance = you.getByRole("radiogroup", { name: "Appearance" });
  await expect(appearance.getByRole("radio")).toHaveText(["Dark", "Light", "Match system", "Persona 4"]);

  // How Light and Match system look before Persona 4 has ever been on.
  await appearance.getByRole("radio", { name: "Light" }).click();
  await expect(html).not.toHaveClass(/\bdark\b/);
  const light = await looks(hedda);
  await appearance.getByRole("radio", { name: "Match system" }).click();
  await expect(appearance.getByRole("radio", { name: "Match system" })).toHaveAttribute("aria-checked", "true");
  const system = await looks(hedda);
  expect((await persona4Fonts(hedda)).fetched).toBe(false);

  // The arrow key moves the choice on from Match system to Persona 4, and it takes at once.
  await appearance.getByRole("radio", { name: "Match system" }).focus();
  await hedda.keyboard.press("ArrowRight");
  const persona4Radio = appearance.getByRole("radio", { name: "Persona 4" });
  await expect(persona4Radio).toHaveAttribute("aria-checked", "true");
  await expect(persona4Radio).toBeFocused();
  await expect(html).toHaveAttribute("data-theme", "persona4");
  const persona4 = await looks(hedda);
  expect(persona4.background).not.toBe(light.background);
  expect(persona4.font).toContain("M PLUS 1p");

  // Light, then Persona 4 again, then Match system: each is as it was before.
  await appearance.getByRole("radio", { name: "Light" }).click();
  await expect(html).not.toHaveAttribute("data-theme");
  await expect(html).not.toHaveClass(/\bdark\b/);
  expect(await looks(hedda)).toEqual(light);
  await persona4Radio.click();
  expect(await looks(hedda)).toEqual(persona4);
  await appearance.getByRole("radio", { name: "Match system" }).click();
  await expect(html).not.toHaveAttribute("data-theme");
  expect(await looks(hedda)).toEqual(system);
});

test("in Portuguese the appearances read Escuro, Claro, Seguir sistema and Persona 4, on the You page and in the avatar menu", async ({
  browser,
  baseURL,
}) => {
  const owner = await newPage(browser, baseURL);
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
  const owner = await newPage(browser, baseURL);
  await owner.goto(`/setup#${SETUP_SECRET}`);
  await expect(owner.getByRole("heading", { name: "First room" })).toBeVisible();
  const nina = await joinAs(owner, browser, baseURL, "Nina");
  const tabIcon = () => nina.evaluate(`document.querySelector("link[rel=icon]")?.href ?? null`) as Promise<string | null>;
  const iconSays = (href: string) => nina.evaluate(`fetch(${JSON.stringify(href)}).then((answer) => answer.text())`) as Promise<string>;

  const bar = nina.getByRole("complementary", { name: "People" });
  await expect(bar.getByRole("button", { name: "Share screen" })).toBeVisible(); // base-copy: Dark, before Persona 4 is picked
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

// Every observer the page has watching an element, and every listener on an element, as
// they are made and until they are taken down, so a journey can see what an appearance
// leaves running where.
const WATCH_HOOKS = `
  const live = new Set();
  globalThis.hooks = live;
  for (const Kind of [ResizeObserver, MutationObserver]) {
    const { observe, disconnect } = Kind.prototype;
    Kind.prototype.observe = function (target, options) {
      live.add({ kind: Kind.name, by: this, target });
      return observe.call(this, target, options);
    };
    Kind.prototype.disconnect = function () {
      for (const hook of live) if (hook.by === this) live.delete(hook);
      return disconnect.call(this);
    };
  }
  const { unobserve } = ResizeObserver.prototype;
  ResizeObserver.prototype.unobserve = function (target) {
    for (const hook of live) if (hook.by === this && hook.target === target) live.delete(hook);
    return unobserve.call(this, target);
  };
  const { addEventListener, removeEventListener } = EventTarget.prototype;
  EventTarget.prototype.addEventListener = function (type, listener, options) {
    if (this instanceof Element) live.add({ kind: type, by: listener, target: this });
    return addEventListener.call(this, type, listener, options);
  };
  EventTarget.prototype.removeEventListener = function (type, listener, options) {
    for (const hook of live) if (hook.kind === type && hook.by === listener && hook.target === this) live.delete(hook);
    return removeEventListener.call(this, type, listener, options);
  };
`;

/**
 * The observers and listeners of `kinds` live on `scope` or anything in it, by kind. A popup's
 * trigger is left out: once its menu or tooltip has opened, Bits' positioning keeps a
 * ResizeObserver on the trigger in every theme, Dark too, so it is none of Persona 4's.
 */
const hooksIn = (scope: Locator, kinds: string[]) =>
  scope.evaluate((element, kinds) => {
    type Node = { contains(node: unknown): boolean; matches?(selector: string): boolean };
    const hooks = (globalThis as unknown as { hooks: Set<{ kind: string; target: Node }> }).hooks;
    const node = element as unknown as Node;
    const popupTrigger = (target: Node) => target.matches?.("[data-tooltip-trigger], [aria-haspopup]") ?? false;
    return [...hooks]
      .filter((hook) => kinds.includes(hook.kind) && node.contains(hook.target) && !popupTrigger(hook.target))
      .map((hook) => hook.kind)
      .sort();
  }, kinds);

const MEASURES = ["MutationObserver", "ResizeObserver", "scroll", "transitionend"];

test("outside Persona 4 the bar, the stage, the owner page and You run nothing of its measuring and take no focus stops for it, and leaving it leaves none behind", async ({
  browser,
  baseURL,
}) => {
  const page = await (await newBrowser(browser, baseURL, { init: [WATCH_HOOKS] })).newPage();
  await page.goto(`/setup#${SETUP_SECRET}`);
  await expect(page.getByRole("heading", { name: "First room" })).toBeVisible();
  const html = page.locator("html");
  await expect(html).toHaveClass(/\bdark\b/);
  const bar = page.getByRole("complementary", { name: "People" });
  const stage = page.getByRole("main", { name: "Stage" });
  const ownerPage = page.getByRole("dialog", { name: "Owner" });
  const you = page.getByRole("dialog", { name: "You" });
  /** What Persona 4's measuring leaves on the elements it measures: edges, counts, a fit. */
  const marks = (scope: Locator) => scope.locator("[data-more], [data-notice], [style*='--people-cut'], [style*='--p4-note'], [style*='--fit']");

  /** In Dark: nothing measures the bar's list, the stage's panel, the owner page's band or You's sections. */
  async function expectNothingRunning() {
    expect(await hooksIn(bar, MEASURES)).toEqual([]);
    await expect(marks(bar)).toHaveCount(0);
    // A share button's panel hangs on the empty stage, which Persona 4 makes room for.
    await stage.getByRole("button", { name: "Share screen" }).click(); // base-copy: Dark
    await expect(page.getByRole("dialog", { name: "Before you pick" })).toBeVisible();
    expect(await hooksIn(stage, MEASURES)).toEqual([]);
    await expect(marks(stage)).toHaveCount(0);
    await page.getByRole("dialog", { name: "Before you pick" }).getByRole("button", { name: "Cancel" }).click();
    await page.getByRole("link", { name: "Owner page" }).click();
    await expect(ownerPage.getByRole("heading", { name: "People", level: 1 })).toBeVisible();
    expect(await hooksIn(ownerPage, MEASURES)).toEqual([]);
    await expect(marks(ownerPage)).toHaveCount(0);
    await page.keyboard.press("Escape");
    await page.getByRole("link", { name: "Owner · you" }).click();
    await expect(you.getByRole("radiogroup", { name: "Appearance" })).toBeVisible();
    // Its sections are no stops of their own, and nothing follows the focus through them.
    await expect(you.locator("section[tabindex]")).toHaveCount(0);
    expect(await hooksIn(you, ["focusin"])).toEqual([]);
  }

  // The avatar menu opened and closed in Dark: its positioning stays on the trigger (see hooksIn).
  await bar.getByRole("button", { name: "You", exact: true }).click();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("menu")).toHaveCount(0);
  await expectNothingRunning();

  // Persona 4 picked here: You's sections take the focus its tabs jump to, and the bar,
  // the owner page's band and the stage's panel are measured.
  await you.getByRole("radiogroup", { name: "Appearance" }).getByRole("radio", { name: "Persona 4" }).click();
  await expect(html).toHaveAttribute("data-theme", "persona4");
  await expect(you.locator("section[tabindex]")).toHaveCount(4);
  expect(await hooksIn(you, ["focusin"])).toEqual(["focusin"]);
  await page.keyboard.press("Escape");
  await expect(you).toHaveCount(0);
  expect(await hooksIn(bar, MEASURES)).toEqual(expect.arrayContaining(["MutationObserver", "ResizeObserver", "scroll"]));
  await page.getByRole("link", { name: "Owner page" }).click();
  await expect(ownerPage.getByRole("heading", { name: "People", level: 1 })).toBeVisible();
  expect(await hooksIn(ownerPage, MEASURES)).toEqual(expect.arrayContaining(["ResizeObserver", "transitionend"]));
  await page.keyboard.press("Escape");

  // Back to Dark from the avatar menu: every one of them is taken down, and its marks with it.
  await bar.getByRole("button", { name: "You", exact: true }).click();
  await page.getByRole("menu").getByRole("menuitemradio", { name: "Dark" }).click();
  await expect(html).toHaveClass(/\bdark\b/);
  await page.keyboard.press("Escape");
  await expect(page.getByRole("menu")).toHaveCount(0);
  await expectNothingRunning();
});
