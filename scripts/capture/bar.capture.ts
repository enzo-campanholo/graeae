// The room's bar and folded rail with the made-up data of `?sample`, whose own shares draw
// pictures, under `vite dev --mode fake-media` (see capture.config.ts): busy, a followed
// member, a reconnecting one, members not here, your own screen and webcam side by side
// (the compact pair under 800px of height), hover and keyboard focus, Portuguese, and the
// rail. The panels that ask before a share starts are in bar-journeys.capture.ts. The
// first theme listed is stored, as a member's choice, so Persona 4's copy shows with it:
//
//   GRAEAE_CAPTURE_THEMES=persona4 GRAEAE_CAPTURE_DIR=<folder> \
//     pnpm capture --project bar --project bar-journeys

import { join } from "node:path";
import { expect, test, type Browser, type Locator, type Page } from "@playwright/test";
import { applyTheme, DIR, fontsLoaded, shoot, SIZES, THEMES } from "./shoot.ts";

/**
 * The page in Persona 4 at each size with every animation held at `at` of its first cycle
 * (0 to 1): shoot() freezes an animation at its start, which shows one phase of a blink
 * only. Skipped when Persona 4 is not among the themes being shot.
 */
async function shootPhase(page: Page, name: string, at: number) {
  if (!THEMES.includes("persona4")) return;
  for (const size of SIZES) {
    await page.setViewportSize(size);
    await applyTheme(page, "persona4");
    await fontsLoaded(page);
    await page.waitForTimeout(350);
    // As strings: the capture scripts are typed without the DOM's library.
    await page.evaluate(`for (const animation of document.getAnimations()) {
      animation.pause();
      animation.currentTime = (Number(animation.effect?.getTiming().duration) || 0) * ${at};
    }`);
    await page.screenshot({ path: join(DIR, `${name}.persona4.${size.width}x${size.height}.png`), animations: "allow", caret: "hide" });
    await page.evaluate(`document.getAnimations().forEach((animation) => animation.play())`);
  }
  await page.setViewportSize(SIZES[0]);
  await applyTheme(page, THEMES[0]!);
}

/**
 * Two frames of the page in Persona 4 at each size, `gap` ms apart in real time, the
 * animations running: what a blink does over half its period, or, under reduced motion,
 * that nothing moves. Skipped when Persona 4 is not among the themes being shot.
 */
async function shootTimed(page: Page, first: string, second: string, gap: number) {
  if (!THEMES.includes("persona4")) return;
  for (const size of SIZES) {
    await page.setViewportSize(size);
    await applyTheme(page, "persona4");
    await fontsLoaded(page);
    await page.waitForTimeout(350);
    await page.screenshot({ path: join(DIR, `${first}.persona4.${size.width}x${size.height}.png`), animations: "allow", caret: "hide" });
    await page.waitForTimeout(gap);
    await page.screenshot({ path: join(DIR, `${second}.persona4.${size.width}x${size.height}.png`), animations: "allow", caret: "hide" });
  }
  await page.setViewportSize(SIZES[0]);
  await applyTheme(page, THEMES[0]!);
}

/** The bar's list of people scrolled to its end. */
async function toTheEnd(page: Page) {
  await page.mouse.move(1200, 900);
  await page.evaluate(`(() => { const list = document.querySelector('[data-slot="bar-people"]'); list.scrollTop = list.scrollHeight; })()`);
}
/**
 * Opens your avatar's menu and picks, under Appearance, the theme the page is being shot
 * in, as a person would: shoot() only puts the theme on the page, so the menu would tick
 * the stored choice (the first theme listed) instead. The menu stays open on a pick.
 */
async function openMenuInItsTheme(page: Page) {
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "You", exact: true }).click();
  await expect(page.getByRole("menu")).toBeVisible();
  const shown: string = await page.evaluate(
    `document.documentElement.dataset.theme === "persona4" ? "Persona 4" : document.documentElement.classList.contains("dark") ? "Dark" : "Light"`,
  );
  await page.getByRole("menuitemradio", { name: shown, exact: true }).click();
  await expect(page.getByRole("menuitemradio", { name: shown, exact: true })).toBeChecked();
  await page.mouse.move(1200, 900);
}
const party = /^(Here|Party|Aqui|Equipe)$/;
/** The bar, so a row is never confused with a stage control of the same name. */
const people = (page: Page) => page.getByRole("complementary", { name: /^(People|Pessoas)$/ });

async function openRoom(browser: Browser, baseURL: string | undefined, variant: string, locale = "en-US"): Promise<Page> {
  const context = await browser.newContext({ baseURL, locale, viewport: { width: 1920, height: 953 } });
  await context.addInitScript((theme) => localStorage.setItem("graeae:theme", theme), THEMES[0]!);
  const page = await context.newPage();
  await page.goto(`/r/den?sample${variant ? `=${variant}` : ""}`);
  await page.waitForLoadState("networkidle");
  await expect(page.getByRole("region", { name: party })).toBeVisible();
  await page.mouse.move(1200, 900);
  return page;
}

test("the bar and the rail, with pictures", async ({ browser, baseURL }) => {
  const busy = await openRoom(browser, baseURL, "busy");
  // At rest it is samples.capture.ts's room--sample-busy; this script shoots its hovers and focus.

  // Under the pointer: a present member's row, a share toggle, the filled share button.
  const bar = busy.getByRole("complementary", { name: "People" });
  await shoot(busy, "bar--hover-row", { redo: () => bar.getByRole("button", { name: /Bia/ }).first().hover() });
  // The filled share button under the pointer and pressed (the pointer leaves before it is
  // let go, so nothing is clicked). Pressed is Persona 4's alone: in Dark and Light the
  // filled button looks the same pressed as hovered.
  const shareScreen = (page: Page) => people(page).getByRole("button", { name: /^(Share|Broadcast) screen$/ });
  await shoot(busy, "bar--hover-share", { redo: (page) => shareScreen(page).hover() });
  await shoot(busy, "bar--pressed-share", {
    themes: ["persona4"],
    redo: async (page) => {
      await page.mouse.move(1200, 900);
      await page.mouse.up();
      await shareScreen(page).hover();
      await page.mouse.down();
    },
  });
  await busy.mouse.move(1200, 900);
  await busy.mouse.up();
  // The keyboard on the filled share button and on a watch shortcut.
  await shoot(busy, "bar--focus-share", {
    redo: async (page) => {
      await page.mouse.move(1200, 900);
      await page.keyboard.press("Shift");
      await bar.getByRole("button", { name: /^(Share|Broadcast) screen$/ }).focus();
    },
  });
  await shoot(busy, "bar--focus-shortcut", {
    redo: async (page) => {
      await page.keyboard.press("Shift");
      await page.getByRole("group", { name: "Watch" }).getByRole("button").first().focus();
    },
  });
  // Each control family under the pointer and the keyboard: the header's tiles, a shortcut,
  // a row, a share toggle, your share's Stop.
  const focus = (target: (page: Page) => Locator) => async (page: Page) => {
    await page.mouse.move(1200, 900);
    await page.keyboard.press("Shift");
    await target(page).focus();
  };
  const hide = (page: Page) => page.getByRole("button", { name: "Hide the bar" });
  const stop = (page: Page) => page.getByRole("button", { name: "Stop sharing your webcam" });
  await shoot(busy, "bar--hover-tile", { redo: (page) => hide(page).hover() });
  await shoot(busy, "bar--focus-tile", { redo: focus(hide) });
  await shoot(busy, "bar--hover-shortcut", {
    redo: (page) => page.getByRole("group", { name: "Watch" }).getByRole("button").first().hover(),
  });
  await shoot(busy, "bar--focus-row", { redo: focus((page) => people(page).getByRole("button", { name: "Bia", exact: true })) });
  await shoot(busy, "bar--focus-toggle", { redo: focus((page) => page.getByRole("complementary", { name: "People" }).getByRole("button", { name: /^(Stop watching|Watch) Bia's webcam$/ })) });
  await shoot(busy, "bar--hover-stop", { redo: (page) => stop(page).hover() });
  await shoot(busy, "bar--focus-stop", { redo: focus(stop) });
  // Your avatar's menu open: the channel stamp steps out from under it.
  await shoot(busy, "bar--avatar-open", {
    redo: async (page) => {
      await openMenuInItsTheme(page);
    },
  });
  await busy.keyboard.press("Escape");
  await busy.context().close();

  // Following Caio: the slash selection on his row, and a share toggle under the pointer.
  const one = await openRoom(browser, baseURL, "one");
  // At rest it is room--sample-one (samples.capture.ts).
  await shoot(one, "bar--hover-toggle", { redo: (page) => page.getByRole("button", { name: "Watch Bia's screen" }).hover() });
  await shoot(one, "bar--hover-followed", { redo: (page) => people(page).getByRole("button", { name: "Caio", exact: true }).hover() });
  await shoot(one, "bar--focus-followed", {
    redo: async (page) => {
      await page.mouse.move(1200, 900);
      await page.keyboard.press("Shift");
      await people(page).getByRole("button", { name: "Caio", exact: true }).focus();
    },
  });
  await one.context().close();

  // Duda reconnecting, Edu and Fê not here.
  const plain = await openRoom(browser, baseURL, "");
  // At rest it is room--sample-three (samples.capture.ts); this script folds it into the rail.
  // Each blink at its other phase: Duda's red signal turned and her share glyph in ink, and
  // ON AIR's dot out.
  await shootPhase(plain, "bar--blink-other", 0.75);
  // In real time: two frames 600ms apart (half the glyph's and the signal's 1.2s blink),
  // so each is caught in both phases. Under reduced motion, two frames a second apart, the
  // same: nothing moves, the red phase held.
  await shootTimed(plain, "bar--blink-now", "bar--blink-600ms", 600);
  await plain.emulateMedia({ reducedMotion: "reduce" });
  await shootTimed(plain, "bar--reduced-motion", "bar--reduced-motion-1s", 1000);
  await plain.emulateMedia({ reducedMotion: null });

  // Folded into the rail.
  await plain.getByRole("button", { name: "Hide the bar" }).click();
  await expect(plain.getByRole("button", { name: "Show the bar" })).toBeVisible();
  await plain.mouse.move(1200, 900);
  await shoot(plain, "bar--rail");
  await shoot(plain, "bar--rail-hover", {
    redo: (page) => page.getByRole("button", { name: /^Follow Bia/ }).hover(),
  });
  await shoot(plain, "bar--rail-focus", { redo: focus((page) => page.getByRole("button", { name: /^Follow Bia/ })) });
  // Your avatar's menu, opened from the rail's foot: it opens to the right.
  await shoot(plain, "bar--rail-avatar-open", {
    redo: async (page) => {
      await openMenuInItsTheme(page);
    },
  });
  await plain.keyboard.press("Escape");
  await plain.getByRole("button", { name: "Show the bar" }).click();
  await plain.context().close();

  const followedRail = await openRoom(browser, baseURL, "one");
  await followedRail.getByRole("button", { name: "Hide the bar" }).click();
  await followedRail.mouse.move(1200, 900);
  await shoot(followedRail, "bar--rail-followed");
  await followedRail.context().close();

  // Your screen and webcam both live: two previews, a compact pair on a short window.
  const paired = await openRoom(browser, baseURL, "paired");
  await shoot(paired, "bar--own-paired");
  // On the laptop the list scrolls: scrolled to its end, Fê whole, and no ▼ tab.
  await shoot(paired, "bar--own-paired-end", { sizes: [SIZES[1]], redo: toTheEnd });
  await paired.context().close();

  // Portuguese: the longer share buttons and headings.
  const pt = await openRoom(browser, baseURL, "busy", "pt-BR");
  await shoot(pt, "bar--pt-BR-busy");
  await pt.getByRole("button", { name: "Ocultar a barra" }).click();
  await pt.mouse.move(1200, 900);
  await shoot(pt, "bar--pt-BR-rail");
  await pt.context().close();
  const ptPaired = await openRoom(browser, baseURL, "paired", "pt-BR");
  await shoot(ptPaired, "bar--pt-BR-own-paired");
  await shoot(ptPaired, "bar--pt-BR-own-paired-end", { sizes: [SIZES[1]], redo: toTheEnd });
  await ptPaired.context().close();
});
