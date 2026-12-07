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

export interface ShootOptions {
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
export async function shoot(page: Page, name: string, { redo, sizes, themes }: ShootOptions = {}) {
  mkdirSync(DIR, { recursive: true });
  for (const size of sizes ?? SIZES) {
    await page.setViewportSize(size);
    for (const theme of THEMES.filter((theme) => !themes || themes.includes(theme))) {
      await applyTheme(page, theme);
      if (redo) await redo(page);
      await page.evaluate("document.fonts.ready");
      // Past the colours' 150ms transitions and any 180–240ms arrival.
      await page.waitForTimeout(350);
      await page.screenshot({
        path: join(DIR, `${name}.${theme}.${size.width}x${size.height}.png`),
        animations: "disabled",
        caret: "hide",
      });
    }
  }
  await page.setViewportSize(SIZES[0]);
  await applyTheme(page, THEMES[0]!);
  if (redo && !sizes && !themes) await redo(page);
}
