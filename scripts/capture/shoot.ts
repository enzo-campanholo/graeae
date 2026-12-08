// How `pnpm capture` takes a shot: the page as it stands, at each size and in each theme.

import { mkdirSync } from "node:fs";
import { isAbsolute, join, resolve } from "node:path";
import type { Page } from "@playwright/test";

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
 * `data-theme="persona4"`), so the page keeps its state. The theme store is not told:
 * a shot whose controls show the choice opens its page with that choice stored.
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

/**
 * Waits for the page's own animations (a tile's arrival, a panel scaling in) to finish, so
 * what is shot holds still. Endless animations and scroll-driven ones (the strip's fades,
 * whose timeline never ends) are not waited for, and one that is paused is not either. An
 * animation still running after `timeout` ms throws, naming what it is, rather than
 * leaving the test to its 30-minute timeout.
 */
export async function settled(page: Page, timeout = 10_000) {
  const running: string[] = await page.evaluate(`(async () => {
    const waiting = document.getAnimations().filter((animation) =>
      animation.timeline === document.timeline && animation.effect?.getTiming().iterations !== Infinity);
    await Promise.race([
      Promise.allSettled(waiting.map((animation) => animation.finished)),
      new Promise((resolve) => setTimeout(resolve, ${timeout})),
    ]);
    const name = (animation) => {
      const target = animation.effect?.target;
      const selector = target ? target.localName + (target.id ? "#" + target.id : "") + [...target.classList].map((c) => "." + c).join("") : "(no target)";
      return (animation.animationName ?? animation.transitionProperty ?? "animation") + " on " + selector;
    };
    return waiting.filter((animation) => animation.playState === "running" || animation.playState === "pending").map(name);
  })()`);
  if (running.length) throw new Error(`Still animating after ${timeout}ms: ${running.join("; ")}`);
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
 * leaves it at the first size, in the first theme. `name` is `<surface>--<state>`, as the
 * contact sheet groups by surface.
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
