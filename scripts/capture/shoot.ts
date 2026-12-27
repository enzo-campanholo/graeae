// How `pnpm capture` takes a shot: the page as it stands, at each size and in each theme.

import { mkdirSync } from "node:fs";
import { join } from "node:path";
import type { Page } from "@playwright/test";
import { SIDEWAYS, UPRIGHT } from "../../test/browser/app.ts";

/** A maximised Chrome on a 1080p monitor (DESIGN.md's 1080p promise), and a small laptop. */
export const SIZES = [
  { width: 1920, height: 953 },
  { width: 1366, height: 768 },
] as const;

/** A phone in its browser, upright and sideways. */
export const PHONE_SIZES = [UPRIGHT, SIDEWAYS] as const;

export const THEMES = ["dark", "light"] as const;

export const ROOT = join(import.meta.dirname, "../../.review/captures");
export const LABEL = process.env.GRAEAE_CAPTURE || "current";
const DIR = join(ROOT, LABEL);

export interface ShootOptions {
  /** Puts back a state that resizing loses, such as the pointer over a tile. */
  redo?: (page: Page) => Promise<void>;
  /** The sizes it is taken at: a desktop's (`SIZES`) unless told otherwise. "as it is" leaves a window of its own as large as it is. */
  sizes?: readonly { width: number; height: number }[] | "as it is";
  /** The themes it is taken in: both, unless the page's own state goes with one (the dino game's night). */
  themes?: readonly (typeof THEMES)[number][];
}

/**
 * Saves `page` as `<name>.<theme>.<width>x<height>.png` for every size and theme, then
 * leaves it at the first size, dark. `name` is `<surface>--<state>`, as the contact sheet
 * groups by surface.
 */
export async function shoot(page: Page, name: string, { redo, sizes = SIZES, themes = THEMES }: ShootOptions = {}) {
  mkdirSync(DIR, { recursive: true });
  const own = sizes === "as it is";
  const taken = own ? [await page.evaluate<{ width: number; height: number }>("({ width: innerWidth, height: innerHeight })")] : sizes;
  for (const size of taken) {
    if (!own) await page.setViewportSize(size);
    for (const theme of themes) {
      // index.html reads the same class before first paint; toggling it keeps the page's state.
      await page.evaluate(`document.documentElement.classList.toggle("dark", ${theme === "dark"})`);
      if (redo) await redo(page);
      await page.evaluate("document.fonts.ready");
      // No wait for the colours' 150ms transitions or any 180–240ms arrival: with
      // animations disabled, the screenshot runs every finite transition and animation
      // to its end before it is taken.
      await page.screenshot({
        path: join(DIR, `${name}.${theme}.${size.width}x${size.height}.png`),
        animations: "disabled",
        caret: "hide",
      });
    }
  }
  if (!own) await page.setViewportSize(taken[0]!);
  await page.evaluate(`document.documentElement.classList.toggle("dark", true)`);
  if (redo) await redo(page);
}
