import { expect, test, type Browser, type BrowserContext, type Page } from "@playwright/test";
import type { CreateInviteAnswer } from "../../src/shared/api.ts";
import { settled, SETUP_SECRET } from "./app.ts";

// The owner page, "You" and the confirms under Persona 4, and the CRT channel-switch wipe
// that plays as a surface opens, an owner section changes, or a room comes in. The wipe
// is a picture over the app and nothing more: it never takes a click, a key or the focus,
// and it is gone a moment later. Everything opens and closes as in every appearance.
// Journeys share one instance; these name their members Lupe, Dora, Tito, Nino and Yara,
// whom no other journey uses. The owner and Lupe have Persona 4 stored on this device.

const opened: BrowserContext[] = [];

test.afterEach(async () => {
  await Promise.all(opened.flatMap((context) => context.pages().map((page) => page.close())));
  await Promise.all(opened.splice(0).map((context) => context.close()));
});

// Every wipe the page mounts, as it mounts and goes: when (on the page's clock), whether
// it lets clicks through, and whether the middle of the window still hit-tests to the app
// under it. In-page code is a string, as these files have no DOM types.
const WATCH_WIPES = `
  globalThis.wipes = [];
  new MutationObserver((records) => {
    for (const record of records) {
      for (const node of record.addedNodes) {
        if (!(node instanceof HTMLElement) || node.dataset.slot !== "crt-wipe") continue;
        const hit = document.elementFromPoint(innerWidth / 2, innerHeight / 2);
        globalThis.wipes.push({
          added: performance.now(),
          removed: null,
          pointerEvents: getComputedStyle(node).pointerEvents,
          hitsWipe: !!hit?.closest("[data-slot=crt-wipe]"),
          node,
        });
      }
      for (const node of record.removedNodes) {
        const wipe = globalThis.wipes.find((wipe) => wipe.node === node);
        if (wipe) wipe.removed = performance.now();
      }
    }
  }).observe(document, { childList: true, subtree: true });
`;

interface Wipe {
  added: number;
  removed: number | null;
  pointerEvents: string;
  hitsWipe: boolean;
}

const wipes = (page: Page) =>
  page.evaluate(
    `globalThis.wipes.map(({ added, removed, pointerEvents, hitsWipe }) => ({ added, removed, pointerEvents, hitsWipe }))`,
  ) as Promise<Wipe[]>;

/** Every wipe so far went as the Bible says: clicks through it, gone within 260ms (and a little slack for a busy machine). */
async function expectWipesClean(page: Page, count: number) {
  await expect.poll(async () => (await wipes(page)).filter((wipe) => wipe.removed !== null).length).toBe(count);
  for (const wipe of await wipes(page)) {
    expect(wipe.pointerEvents).toBe("none");
    expect(wipe.hitsWipe).toBe(false);
    expect(wipe.removed! - wipe.added).toBeLessThan(600);
  }
}

async function newBrowser(
  browser: Browser,
  baseURL: string | undefined,
  options: { persona4?: boolean; reducedMotion?: "reduce"; locale?: string } = {},
): Promise<BrowserContext> {
  const context = await browser.newContext({ baseURL, reducedMotion: options.reducedMotion, locale: options.locale });
  if (options.persona4) await context.addInitScript(`localStorage.setItem("graeae:theme", "persona4")`);
  await context.addInitScript(WATCH_WIPES);
  opened.push(context);
  return context;
}

/** The owner, under Persona 4, in the first room. */
async function ownerInRoom(browser: Browser, baseURL: string | undefined, options: { reducedMotion?: "reduce" } = {}) {
  const context = await newBrowser(browser, baseURL, { persona4: true, ...options });
  const owner = await context.newPage();
  await owner.goto(`/setup#${SETUP_SECRET}`);
  await expect(owner.getByRole("heading", { name: "First room" })).toBeVisible();
  await expect(owner.locator("html")).toHaveAttribute("data-theme", "persona4");
  return owner;
}

/** A member, invited by the owner, joined from their own browser. */
async function join(owner: Page, browser: Browser, baseURL: string | undefined, name: string, options: { persona4?: boolean } = {}) {
  const made = await owner.request.post("/api/owner/invites", { data: { name } });
  expect(made.status(), "the invite was refused").toBe(200);
  const { invite } = (await made.json()) as CreateInviteAnswer;
  const page = await (await newBrowser(browser, baseURL, options)).newPage();
  await page.goto(`/invite/${invite.code}`);
  await page.getByRole("button", { name: `Join as ${name}` }).click();
  await expect(page.getByRole("link", { name: `${name} · you` })).toBeVisible();
  return page;
}

const ownerDialog = (page: Page) => page.getByRole("dialog", { name: "Owner" });
const ownerNav = (page: Page) => ownerDialog(page).getByRole("navigation", { name: "Owner page" });

test("under Persona 4 a CRT wipe plays as a room comes in, the owner page opens and its section changes, and never stands in the way", async ({
  browser,
  baseURL,
}) => {
  const owner = await ownerInRoom(browser, baseURL);
  // Entering the room played one.
  await expectWipesClean(owner, 1);

  // Opening the owner page plays one, and the page is in reach at once: the focus is in
  // it and its links answer while the wipe is still crossing.
  await owner.getByRole("link", { name: "Owner page" }).click();
  await expect(ownerDialog(owner)).toBeFocused();
  await ownerNav(owner).getByRole("link", { name: "Invites" }).click();
  await expect(ownerDialog(owner).getByRole("heading", { name: "Invites", level: 1 })).toBeVisible();
  // Opening, then the section changing: two more.
  await expectWipesClean(owner, 3);

  // Each section change plays one; closing plays none.
  await ownerNav(owner).getByRole("link", { name: "People" }).click();
  await expectWipesClean(owner, 4);
  await owner.keyboard.press("Escape");
  await expect(ownerDialog(owner)).toHaveCount(0);
  await expectWipesClean(owner, 4);
});

test("under Persona 4 with reduced motion no wipe ever mounts and the owner page, its sections and the room arrive still", async ({
  browser,
  baseURL,
}) => {
  const owner = await ownerInRoom(browser, baseURL, { reducedMotion: "reduce" });
  await owner.getByRole("link", { name: "Owner page" }).click();
  await expect(ownerDialog(owner).getByRole("heading", { name: "People", level: 1 })).toBeVisible();
  // Nothing in the owner page moves as it arrives.
  expect(await owner.evaluate(`document.getAnimations().filter((a) => a.effect?.target?.closest?.("[role=dialog]")).length`)).toBe(0);
  // A row's hover band is there whole at once, with no wipe in.
  await ownerDialog(owner).getByRole("region", { name: "Members" }).getByRole("button").first().hover();
  expect(
    await owner.evaluate(
      `document.getAnimations().filter((a) => a instanceof CSSTransition).map((a) => a.transitionProperty + " on " + a.effect?.target?.dataset?.slot + a.effect?.pseudoElement)`,
    ),
  ).toEqual([]);
  // So is the usage meter's hover at the band's foot.
  await ownerDialog(owner).locator('[data-slot="usage-meter"]').hover();
  expect(
    await owner.evaluate(
      `document.getAnimations().filter((a) => a instanceof CSSTransition && a.effect?.target?.dataset?.slot === "usage-meter").map((a) => a.transitionProperty)`,
    ),
  ).toEqual([]);
  await ownerNav(owner).getByRole("link", { name: "Usage" }).click();
  await expect(ownerDialog(owner).getByRole("heading", { name: "Usage", level: 1 })).toBeVisible();
  // A confirm arrives still too: its box and the band behind it (colours may still fade).
  const form = ownerDialog(owner).getByRole("form", { name: "Usage budget" });
  await form.getByRole("spinbutton", { name: "GB a month" }).fill("9999");
  await form.getByRole("button", { name: "Save" }).click();
  await expect(owner.getByRole("alertdialog")).toBeVisible();
  expect(
    await owner.evaluate(
      `document.getAnimations().filter((a) => a instanceof CSSAnimation).map((a) => a.animationName + " on " + (a.effect?.target?.dataset?.slot ?? a.effect?.target?.className))`,
    ),
  ).toEqual([]);
  await owner.keyboard.press("Escape");
  await expect(owner.getByRole("alertdialog")).toHaveCount(0);
  await owner.keyboard.press("Escape");
  await owner.reload();
  await expect(owner.getByRole("heading", { name: "First room" })).toBeVisible();
  expect(await wipes(owner)).toHaveLength(0);
});

test("under Persona 4 the owner page and You fill the window and close as ever: Close, Escape, Back and a click on their bare ground, the focus back where it was", async ({
  browser,
  baseURL,
}) => {
  const owner = await ownerInRoom(browser, baseURL);
  const size = owner.viewportSize()!;
  const gear = owner.getByRole("link", { name: "Owner page" });

  // It fills the window: nothing of the room shows round it.
  await gear.click();
  const panel = ownerDialog(owner);
  await expect(panel.getByRole("heading", { name: "People", level: 1 })).toBeVisible();
  expect(await panel.boundingBox()).toEqual({ x: 0, y: 0, width: size.width, height: size.height });

  // The prompt at its foot closes it, and the focus goes back to the gear.
  await panel.getByRole("button", { name: "Close" }).click();
  await expect(panel).toHaveCount(0);
  await expect(gear).toBeFocused();

  // Escape.
  await gear.click();
  await expect(panel).toBeFocused();
  await owner.keyboard.press("Escape");
  await expect(panel).toHaveCount(0);
  await expect(gear).toBeFocused();

  // A click on the band of sections or a section's sheet keeps it open; one on the bare
  // ground beside the inspector, at the window's top right, closes it. (Until the wipe has
  // revealed all of it, the part still to come shows the room, out of reach.)
  await gear.click();
  await expect(panel.getByRole("heading", { name: "People", level: 1 })).toBeVisible();
  await settled(owner);
  await owner.mouse.click(4, 4);
  await owner.mouse.click(size.width / 2, size.height / 2);
  await expect(panel).toBeVisible();
  await owner.mouse.click(size.width - 4, 4);
  await expect(panel).toHaveCount(0);
  await expect(gear).toBeFocused();

  // Back.
  await gear.click();
  await expect(panel.getByRole("heading", { name: "People", level: 1 })).toBeVisible();
  await owner.goBack();
  await expect(panel).toHaveCount(0);
  await expect(owner.getByRole("heading", { name: "First room" })).toBeVisible();

  // You, for a member: its own name opens it; a click on the field at its left edge
  // closes it, as Escape does, the focus back on the name.
  const lupe = await join(owner, browser, baseURL, "Lupe", { persona4: true });
  const name = lupe.getByRole("link", { name: "Lupe · you" });
  await name.click();
  const you = lupe.getByRole("dialog", { name: "You" });
  await expect(you.getByRole("heading", { name: "You", level: 1 })).toBeVisible();
  const lupeWindow = lupe.viewportSize()!;
  expect(await you.boundingBox()).toEqual({ x: 0, y: 0, width: lupeWindow.width, height: lupeWindow.height });
  await settled(lupe);
  await lupe.mouse.click(4, lupeWindow.height / 2);
  await expect(you).toHaveCount(0);
  await expect(name).toBeFocused();
  await name.click();
  await expect(you).toBeFocused();
  await lupe.keyboard.press("Escape");
  await expect(you).toHaveCount(0);
  await expect(name).toBeFocused();
});

test("under Persona 4 a confirm is a dialogue box: Cancel holds the cursor, the arrows move it, Escape cancels, and the owner page waits behind it", async ({
  browser,
  baseURL,
}) => {
  const owner = await ownerInRoom(browser, baseURL);
  await join(owner, browser, baseURL, "Tito");
  await owner.getByRole("link", { name: "Owner page" }).click();
  const panel = ownerDialog(owner);
  await panel.getByRole("region", { name: "Members" }).getByRole("button", { name: /^Tito\b/ }).click();
  const remove = panel.getByRole("complementary", { name: "Tito" }).getByRole("button", { name: "Remove from graeae" });
  await expect(remove).toBeVisible();
  const wipesBefore = (await wipes(owner)).length;

  // It opens with the cursor on Cancel, so Enter alone never removes anyone; the owner
  // page's Close prompt is out of sight meanwhile, so one Esc is in sight, the confirm's.
  await remove.click();
  const confirm = owner.getByRole("alertdialog", { name: "Remove Tito from graeae?" });
  const cancel = confirm.getByRole("button", { name: "Cancel" });
  const confirmRemove = confirm.getByRole("button", { name: "Remove", exact: true });
  await expect(cancel).toBeFocused();
  await expect(panel.getByRole("button", { name: "Close" })).toBeHidden();

  // ←/→ move between the choices, and stop at the ends.
  await owner.keyboard.press("ArrowRight");
  await expect(confirmRemove).toBeFocused();
  await owner.keyboard.press("ArrowRight");
  await expect(confirmRemove).toBeFocused();
  await expect.poll(() => cursor(owner)).toEqual(["Remove"]);
  await owner.keyboard.press("ArrowLeft");
  await expect(cancel).toBeFocused();

  // Escape cancels it alone: the owner page stays, Tito with it, the focus back on the
  // button that asked, and the prompt back.
  await owner.keyboard.press("Escape");
  await expect(confirm).toHaveCount(0);
  await expect(panel).toBeVisible();
  await expect(remove).toBeFocused();
  await expect(panel.getByRole("button", { name: "Close" })).toBeVisible();

  // Cancel does the same; Remove removes.
  await remove.click();
  await cancel.click();
  await expect(confirm).toHaveCount(0);
  await expect(remove).toBeFocused();
  await remove.click();
  await confirmRemove.click();
  await expect(panel.getByRole("region", { name: "Members" }).getByRole("button", { name: /^Tito\b/ })).toHaveCount(0);
  await expect(panel).toBeVisible();

  // A confirm plays no wipe.
  expect(await wipes(owner)).toHaveLength(wipesBefore);
});

// How far the current section's label runs past the warm centre of the owner page's band,
// in px (0 or less: it ends inside), as drawn.
const LABEL_OVERRUN = `(() => {
  const nav = document.querySelector("[data-slot=owner-nav]");
  const warmEnd = nav.getBoundingClientRect().right - parseFloat(getComputedStyle(nav, "::before").right);
  return nav.querySelector("a[aria-current=page] [data-slot=owner-nav-label]").getBoundingClientRect().right - warmEnd;
})()`;

for (const [locale, size] of [
  ["pt-BR", { width: 1366, height: 768 }],
  ["pt-BR", { width: 1920, height: 953 }],
  ["en", { width: 1366, height: 768 }],
] as const) {
  test(`under Persona 4 in ${locale} at ${size.width}x${size.height} each current section's name stays inside the band's warm centre`, async ({
    browser,
    baseURL,
  }) => {
    const context = await newBrowser(browser, baseURL, { persona4: true, locale });
    const owner = await context.newPage();
    await owner.setViewportSize(size);
    await owner.goto(`/setup#${SETUP_SECRET}`);
    await expect(owner.locator("html")).toHaveAttribute("lang", locale === "en" ? "en" : "pt-BR");
    for (const section of ["people", "invites", "rooms", "usage"]) {
      await owner.goto(`/owner/${section}`);
      const current = owner.locator(`[data-slot=owner-nav] a[href="/owner/${section}"][aria-current=page]`);
      await expect(current).toBeVisible();
      await expect.poll(() => owner.evaluate(LABEL_OVERRUN) as Promise<number>, { message: section }).toBeLessThanOrEqual(-6);
      // And it stays the largest name in the band, by a clear step.
      const sizes = (await owner.evaluate(
        `[...document.querySelectorAll("[data-slot=owner-nav] [data-slot=owner-nav-label]")].map((label) => label.getBoundingClientRect().height)`,
      )) as number[];
      const currentHeight = (await current.locator("[data-slot=owner-nav-label]").boundingBox())!.height;
      for (const height of sizes.filter((height) => height !== currentHeight)) expect(currentHeight).toBeGreaterThan(height * 1.3);
    }
  });
}

// The choices of the open confirm that show the cursor (its ▶), by their words.
const CURSOR = `[...document.querySelectorAll("[role=alertdialog] [data-slot=confirm-choice]")]
  .filter((choice) => getComputedStyle(choice, "::before").opacity === "1")
  .map((choice) => choice.textContent.trim())`;
const cursor = (page: Page) => page.evaluate(CURSOR) as Promise<string[]>;

test("under Persona 4 a confirm opened by pointer shows one cursor, on Cancel, whatever the pointer then clicks in the box", async ({
  browser,
  baseURL,
}) => {
  const owner = await ownerInRoom(browser, baseURL);
  await join(owner, browser, baseURL, "Nino");
  await owner.getByRole("link", { name: "Owner page" }).click();
  const panel = ownerDialog(owner);
  await panel.getByRole("region", { name: "Members" }).getByRole("button", { name: /^Nino\b/ }).click();
  const inspector = panel.getByRole("complementary", { name: "Nino" });

  // An untick asks first, and its confirm opens with the cursor on Cancel.
  await inspector.getByRole("checkbox", { name: /^First room/ }).click();
  const untick = owner.getByRole("alertdialog", { name: "Remove Nino from First room?" });
  await expect(untick).toBeVisible();
  await expect.poll(() => cursor(owner)).toEqual(["Cancel"]);

  // A click on the box's words leaves it there, as the game's choice box never loses its cursor.
  await untick.getByRole("heading").click();
  await expect.poll(() => cursor(owner)).toEqual(["Cancel"]);
  await untick.getByRole("button", { name: "Cancel" }).click();
  await expect(untick).toHaveCount(0);

  // The raise, from Usage's Save.
  await ownerNav(owner).getByRole("link", { name: "Usage" }).click();
  const budget = panel.getByRole("form", { name: "Usage budget" });
  await budget.getByRole("spinbutton").fill("2000");
  await budget.getByRole("button", { name: "Save" }).click();
  await expect(owner.getByRole("alertdialog")).toBeVisible();
  await expect.poll(() => cursor(owner)).toEqual(["Cancel"]);
});

test("a confirm open as the appearance turns to Persona 4 shows its cursor on Cancel", async ({ browser, baseURL }) => {
  const context = await newBrowser(browser, baseURL);
  const owner = await context.newPage();
  await owner.goto(`/setup#${SETUP_SECRET}`);
  await join(owner, browser, baseURL, "Yara");
  await owner.getByRole("link", { name: "Owner page" }).click();
  const panel = owner.getByRole("dialog", { name: "Owner" });
  await panel.getByRole("region", { name: "Members" }).getByRole("button", { name: /^Yara\b/ }).click();
  await panel.getByRole("complementary", { name: "Yara" }).getByRole("button", { name: "Remove from graeae" }).click();
  await expect(owner.getByRole("alertdialog", { name: "Remove Yara from graeae?" })).toBeVisible();

  await owner.evaluate(`document.documentElement.classList.remove("dark"); document.documentElement.dataset.theme = "persona4"`);
  await expect.poll(() => cursor(owner)).toEqual(["Cancel"]);
});

test("under Persona 4 You is a config screen: its tabs jump to a section and follow the keyboard, and the help line says what the current one does", async ({
  browser,
  baseURL,
}) => {
  const owner = await ownerInRoom(browser, baseURL);
  const dora = await join(owner, browser, baseURL, "Dora", { persona4: true });
  await dora.getByRole("link", { name: "Dora · you" }).click();
  const you = dora.getByRole("dialog", { name: "You" });
  const tabs = you.getByRole("navigation", { name: "Sections" });
  const current = tabs.locator("[aria-current=true]");

  // It opens on the first, with nothing in it focused.
  await expect(you).toBeFocused();
  await expect(current).toHaveText("Name");
  await expect(you.getByText("Type a new name, then save it.")).toBeVisible();

  // Tabbing into a section makes it the current one.
  for (let step = 0; step < 12 && (await current.textContent()) !== "Appearance"; step++) await dora.keyboard.press("Tab");
  await expect(current).toHaveText("Appearance");
  await expect(you.getByRole("radiogroup", { name: "Appearance" }).getByRole("radio", { checked: true })).toBeFocused();
  await expect(you.getByText("Pick how graeae looks in this browser.")).toBeVisible();

  // A tab jumps to its section, and the section is current.
  await tabs.getByRole("link", { name: "Language" }).click();
  await expect(current).toHaveText("Language");
  await expect(you.getByText("Pick the language graeae uses here.")).toBeVisible();
  await expect(you.getByRole("radiogroup", { name: "Language" })).toBeInViewport();
  await expect(dora).toHaveURL(/\/you$/);

  // In Portuguese, the same.
  await you.getByRole("radiogroup", { name: "Language" }).getByRole("radio", { name: "Português (Brasil)" }).click();
  const voce = dora.getByRole("dialog", { name: "Você" });
  await expect(voce.getByRole("navigation", { name: "Seções" }).getByRole("link", { name: "Idioma" })).toHaveAttribute("aria-current", "true");
  await expect(voce.getByText("Escolha o idioma que o graeae usa aqui.")).toBeVisible();
});
