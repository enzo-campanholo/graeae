import type { Page } from "@playwright/test";

// Seam 2: the whole app, built and running locally on an empty instance held in memory,
// driven by a real Chromium. These are the secrets that instance is started with.

export const SETUP_SECRET = "seam-2-setup-secret-0123456789abcdefghij";

export const SECRETS = {
  SETUP_SECRET,
  SFU_APP_ID: "seam-2-sfu-app-id",
  SFU_APP_SECRET: "seam-2-sfu-app-secret",
  TURN_KEY_ID: "seam-2-turn-key-id",
  TURN_KEY_TOKEN: "seam-2-turn-key-token",
};

/**
 * The bar of people, or the rail when it is folded. The share buttons are found in it,
 * since the empty stage offers sharing too, under the same names.
 */
export const inBar = (page: Page) => page.getByRole("complementary", { name: "People" });

/**
 * Waits for the page's own animations (a tile's arrival, a panel scaling in) to finish, so
 * what is measured or shot holds still. Endless animations, paused ones and scroll-driven
 * ones (the strip's fades, whose timeline never ends) would never finish, so they are not
 * waited for, and a cancelled one is as good as finished. One still running after
 * `timeout` ms throws, naming the animation and its element, where an unbounded wait would
 * sit until the test's own timeout and say nothing of what it waited on.
 */
export async function settled(page: Page, timeout = 10_000) {
  // A string, as these files have no DOM types.
  const running: string[] = await page.evaluate(`(async () => {
    const waiting = document.getAnimations().filter((animation) =>
      animation.timeline === document.timeline &&
      animation.playState !== "paused" &&
      animation.effect?.getTiming().iterations !== Infinity);
    await Promise.race([
      Promise.allSettled(waiting.map((animation) => animation.finished)),
      new Promise((resolve) => setTimeout(resolve, ${timeout})),
    ]);
    const name = (animation) => {
      const target = animation.effect?.target;
      const element = target ? target.localName + (target.id ? "#" + target.id : "") + [...target.classList].map((c) => "." + c).join("") : "(no element)";
      return (animation.animationName || animation.transitionProperty || animation.id || "an animation") + " on " + element;
    };
    return waiting.filter((animation) => animation.playState === "running" || animation.playState === "pending").map(name);
  })()`);
  if (running.length) throw new Error(`Still animating after ${timeout}ms: ${running.join("; ")}`);
}
