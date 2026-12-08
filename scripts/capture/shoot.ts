// How `pnpm capture` takes a shot: the page as it stands, at each size and in each theme.

import { mkdirSync } from "node:fs";
import { isAbsolute, join, resolve } from "node:path";
import type { Page } from "@playwright/test";
import { settled } from "../../test/browser/app.ts";

/** A maximised Chrome on a 1080p monitor (DESIGN.md's 1080p promise), and a small laptop. */
export const SIZES = [
  { width: 1920, height: 953 },
  { width: 1366, height: 768 },
] as const;

const ALL_THEMES = ["dark", "light", "persona4"] as const;
export type Theme = (typeof ALL_THEMES)[number];

/**
 * The themes each shot is taken in: Dark and Light, or the list in
 * `GRAEAE_CAPTURE_THEMES` (comma-separated, from dark, light and persona4).
 */
export const THEMES: readonly Theme[] = (process.env.GRAEAE_CAPTURE_THEMES || "dark,light").split(",").map((name) => {
  const theme = ALL_THEMES.find((known) => known === name.trim());
  if (!theme) throw new Error(`GRAEAE_CAPTURE_THEMES: "${name}" is not one of ${ALL_THEMES.join(", ")}`);
  return theme;
});

export const ROOT = join(import.meta.dirname, "../../.impeccable/review/captures");
export const LABEL = process.env.GRAEAE_CAPTURE || "current";
/** Where the shots land: `GRAEAE_CAPTURE_DIR` when given, else the label's folder under ROOT. */
export const DIR = process.env.GRAEAE_CAPTURE_DIR
  ? isAbsolute(process.env.GRAEAE_CAPTURE_DIR)
    ? process.env.GRAEAE_CAPTURE_DIR
    : resolve(process.env.GRAEAE_CAPTURE_DIR)
  : join(ROOT, LABEL);

/**
 * Puts `theme` on the page as index.html does before first paint (`.dark`, or
 * `data-theme="persona4"`), so the page keeps its state. The stored choice is not changed,
 * so a shot whose controls show the choice opens its page with that choice stored. What
 * Persona 4 changes beyond colour follows the attribute all the same (`theme.persona4`
 * watches it): its copy, its stamps, its markup. So from here until the page is put back
 * in another theme, a locator names Persona 4's words ("Broadcast screen", not "Share
 * screen"), as `pnpm lint`'s scripts/check-locators.ts checks.
 */
export async function applyTheme(page: Page, theme: Theme) {
  await page.evaluate(`{
    const root = document.documentElement;
    root.classList.toggle("dark", ${theme === "dark"});
    if (${theme === "persona4"}) root.dataset.theme = "persona4";
    else delete root.dataset.theme;
  }`);
}

/**
 * Waits for the page's fonts, for at most `timeout` ms: `document.fonts.ready` alone has
 * no end if a font never arrives. Throws naming the faces still loading.
 */
export async function fontsLoaded(page: Page, timeout = 10_000) {
  const loading: string[] = await page.evaluate(`(async () => {
    await Promise.race([document.fonts.ready, new Promise((resolve) => setTimeout(resolve, ${timeout}))]);
    return [...document.fonts].filter((face) => face.status === "loading").map((face) => face.family + " " + face.weight);
  })()`);
  if (loading.length) throw new Error(`Fonts still loading after ${timeout}ms: ${loading.join(", ")}`);
}

export interface ShootOptions {
  /** The theme the page is left in, instead of the first of THEMES: a journey that is driven in Dark whichever themes it shoots. */
  rest?: Theme;
  /** Puts back a state that resizing loses, such as the pointer over a tile. */
  redo?: (page: Page) => Promise<void>;
  /**
   * Only these sizes: for a state that does not last through every shot, taken once per
   * size. Such a state is not put back afterwards.
   */
  sizes?: readonly (typeof SIZES)[number][];
  /** Only these of the themes being shot: for a state one theme alone has, not put back afterwards. */
  themes?: readonly Theme[];
}

/**
 * Saves `page` as `<name>.<theme>.<width>x<height>.png` for every size and theme, then
 * leaves it at the first size, in the first theme (or `rest`). `name` is
 * `<surface>--<state>`, as the contact sheet groups by surface. `redo` runs in each theme
 * in turn, Persona 4's copy included. Each wait before a shot is bounded and throws naming
 * the shot and what it waited on (fonts, or an animation: `settled`).
 */
export async function shoot(page: Page, name: string, { redo, rest, sizes, themes }: ShootOptions = {}) {
  mkdirSync(DIR, { recursive: true });
  for (const size of sizes ?? SIZES) {
    await page.setViewportSize(size);
    for (const theme of THEMES.filter((theme) => !themes || themes.includes(theme))) {
      await applyTheme(page, theme);
      if (redo) await redo(page);
      await fontsLoaded(page).catch((error: Error) => {
        throw new Error(`${name}.${theme}.${size.width}x${size.height}: ${error.message}`);
      });
      // Past the colours' 150ms transitions and any 180–240ms arrival.
      await page.waitForTimeout(350);
      await settled(page).catch((error: Error) => {
        throw new Error(`${name}.${theme}.${size.width}x${size.height}: ${error.message}`);
      });
      await page.screenshot({
        path: join(DIR, `${name}.${theme}.${size.width}x${size.height}.png`),
        animations: "disabled",
        caret: "hide",
      });
    }
  }
  await page.setViewportSize(SIZES[0]);
  await applyTheme(page, rest ?? THEMES[0]!);
  if (redo && !sizes && !themes) await redo(page);
}

/**
 * The page in Persona 4 at each size with every animation held at `at` of its first cycle
 * (0 to 1): shoot() freezes an animation at its start, which shows one phase of a blink
 * only. Skipped when Persona 4 is not among the themes being shot.
 */
export async function shootPhase(page: Page, name: string, at: number) {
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
export async function shootTimed(page: Page, first: string, second: string, gap: number) {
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
