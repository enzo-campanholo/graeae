import { expect, test, type BrowserContext, type BrowserContextOptions, type Locator, type Page } from "@playwright/test";
import type { PeopleAnswer } from "../../src/shared/api.ts";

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

// A phone, as a desktop's Chromium imitates one: for the journeys, `pnpm capture` and
// `pnpm real-media --phone` alike.

/** A phone in its browser, held upright and sideways (an iPhone's sizes). */
export const UPRIGHT = { width: 390, height: 664 };
export const SIDEWAYS = { width: 750, height: 342 };

/** Upright, under a finger: a touch screen, and a pointer that is coarse and cannot hover. */
export const PHONE = { viewport: UPRIGHT, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } satisfies BrowserContextOptions;

/**
 * What a phone's browser may lack, each a script to run before the page's own: capturing a
 * screen (one a script has put on `mediaDevices` itself goes too), and fullscreen for elements.
 */
export const NO_CAPTURE = "delete navigator.mediaDevices?.getDisplayMedia; delete MediaDevices.prototype.getDisplayMedia;";
export const NO_FULLSCREEN = `
  for (const name of ["requestFullscreen", "webkitRequestFullscreen", "webkitRequestFullScreen"]) delete Element.prototype[name];
  for (const name of ["fullscreenEnabled", "webkitFullscreenEnabled", "exitFullscreen"]) delete Document.prototype[name];`;

/** Has a tap bring up the controls of the tile whose `picture` this is, unless one has: another would send them away again. */
export async function tapUpControls(picture: Locator) {
  if ((await picture.locator(".controls.tapped").count()) === 0) await picture.tap({ position: { x: 20, y: 60 } });
}

/**
 * The bar of people, or the rail when it is folded. The share buttons are found in it,
 * since the empty stage offers sharing too, under the same names.
 */
export const inBar = (page: Page) => page.getByRole("complementary", { name: "People" });
/**
 * Watches, from now, for the frame a dialog holding `text` first shows in; the answer it gives
 * once that dialog has come is whether a tooltip holding `tip` showed in that same frame, even
 * one still fading out. (Another tooltip may be fading out elsewhere, as one the pointer just
 * left.) Await it before what opens the dialog, then await what it returns.
 */
export async function tooltipBesideDialog(page: Page, text: string, tip: string): Promise<() => Promise<boolean>> {
  await page.evaluate(`window.__tooltipBesideDialog = new Promise((resolve) => {
    const look = () => {
      const dialog = [...document.querySelectorAll('[role="dialog"]')].find((one) => one.textContent.includes(${JSON.stringify(text)}));
      if (!dialog) return requestAnimationFrame(look);
      resolve([...document.querySelectorAll('[data-slot="tooltip-content"]')].some((one) => one.textContent.includes(${JSON.stringify(tip)}) && one.checkVisibility({ visibilityProperty: true })));
    };
    requestAnimationFrame(look);
  }); undefined`);
  return () => page.evaluate<boolean>("window.__tooltipBesideDialog");
}

/**
 * Watches, frame by frame, for the tooltip holding `opening` to show, and resolves with
 * whether a tooltip holding `closing` was still visible on that frame: false is one tooltip
 * at a time, the one shut by the other gone at once rather than fading under it. Await it
 * before what moves the pointer or the focus on, then await what it returns.
 */
export async function tooltipStillBeside(page: Page, opening: string, closing: string): Promise<() => Promise<boolean>> {
  await page.evaluate(`window.__tooltipStillBeside = new Promise((resolve) => {
    const tips = () => [...document.querySelectorAll('[data-slot="tooltip-content"]')];
    const look = () => {
      const open = tips().find((one) => one.textContent.includes(${JSON.stringify(opening)}) && one.dataset.state !== "closed" && one.checkVisibility({ visibilityProperty: true }));
      if (!open) return requestAnimationFrame(look);
      resolve(tips().some((one) => one.textContent.includes(${JSON.stringify(closing)}) && one.checkVisibility({ visibilityProperty: true })));
    };
    requestAnimationFrame(look);
  }); undefined`);
  return () => page.evaluate<boolean>("window.__tooltipStillBeside");
}

/**
 * Starts watching for the tooltip holding `text` to begin closing: as it is marked closed, its
 * fade is paused (so a slow renderer cannot miss it) and, while it still shows, the
 * `pointer-events` of it and of the floating wrapper around it are read; then the fade goes on.
 * Call the result once the tooltip has been left.
 */
export async function closingTooltipPointer(page: Page, text: string): Promise<() => Promise<string[] | null>> {
  await page.evaluate(`window.__closingTooltipPointer = new Promise((resolve) => {
    const closed = new MutationObserver(() => {
      const closing = [...document.querySelectorAll('[data-slot="tooltip-content"][data-state="closed"]')].find(
        (one) => one.textContent.includes(${JSON.stringify(text)}),
      );
      if (!closing) return;
      closed.disconnect();
      const fades = document.getAnimations();
      fades.forEach((one) => one.pause());
      const shows = closing.checkVisibility({ opacityProperty: true, visibilityProperty: true });
      resolve(shows ? [closing, closing.parentElement].map((one) => getComputedStyle(one).pointerEvents) : null);
      fades.forEach((one) => one.play());
    });
    closed.observe(document.body, { subtree: true, attributes: true, attributeFilter: ["data-state"] });
    setTimeout(() => (closed.disconnect(), resolve(null)), 2000);
  }); undefined`);
  return () => page.evaluate<string[] | null>("window.__closingTooltipPointer");
}

/**
 * Ends the dino game's run on `page` now, with `score` on it, as running into something does: no
 * test can play it to a given score. The fake-media build leaves the game on the window.
 */
export async function endRun(page: Page, score: number) {
  await page.waitForFunction("globalThis.__dino?.activated && !globalThis.__dino.playingIntro && !globalThis.__dino.crashed");
  await page.evaluate(`{
    const game = globalThis.__dino;
    game.distanceRan = ${score} * 40;
    game.canvasCtx.clearRect(425, 0, 175, 22);
    game.distanceMeter.achievement = false;
    game.distanceMeter.update(0, game.distanceRan);
    game.gameOver();
  }`);
}

/** Starts the next run of the dino game on `page`, once the pause after a crash lets `key`. */
export async function runAgain(page: Page, key = "Enter") {
  await expect(async () => {
    await page.keyboard.press(key);
    expect(await page.evaluate("globalThis.__dino.crashed")).toBe(false);
  }).toPass();
}

/** Two frames: what a scroll or a resize sets on the next one has landed. */
export const FRAMES = "new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)))";

/**
 * What the leaderboard on `page`'s stage lies over, or is cut by: nothing, wherever it goes and
 * whatever else is on the stage. It is measured as drawn, with your arrow and the names' marks,
 * and with the names that are written, once a resize just before has landed: until then the
 * lines are those of the last size.
 */
export const boardCovers = (page: Page) =>
  page.evaluate<string[]>(`(async () => {
    await ${FRAMES};
    const main = document.querySelector("main");
    const others = [...main.querySelectorAll("[data-licence], .keys, button, .note, :scope > :first-child > *")];
    const holds = main.querySelector(".empty").getBoundingClientRect();
    const drawn = [...main.querySelectorAll("section li path:last-child, section li .written")].filter((one) => one.checkVisibility({ visibilityProperty: true }));
    const found = drawn.length ? [] : ["no lines"];
    for (const line of drawn.map((one) => one.getBoundingClientRect())) {
      if (line.top < holds.top || line.left < holds.left || line.right > holds.right || (innerWidth >= 640 && line.bottom > holds.bottom)) found.push("the stage's edge");
      for (const other of others) {
        const box = other.getBoundingClientRect();
        if (line.left < box.right && line.right > box.left && line.top < box.bottom && line.bottom > box.top) found.push(other.className || other.textContent);
      }
    }
    return [...new Set(found)];
  })()`);

/**
 * Counts from now on how often your line on `page`'s leaderboard goes away and comes back, as it
 * flashes, by looking at it in every frame.
 */
export const watchFlashes = (page: Page) =>
  page.evaluate<void>(`(() => {
    const watched = "flashes" in globalThis;
    globalThis.flashes = [];
    if (watched) return;
    let away = false;
    const look = () => {
      const line = document.querySelector("main section .yours");
      const gone = !!line && getComputedStyle(line).opacity === "0";
      if (gone && !away) globalThis.flashes.push(performance.now());
      away = gone;
      requestAnimationFrame(look);
    };
    look();
  })()`);
/** When each flash since `watchFlashes` began, in milliseconds. */
export const flashesOf = (page: Page) => page.evaluate<number[]>("globalThis.flashes");
/** Your line has flashed `times` since `watchFlashes`, and does not again. */
export async function flashed(page: Page, times: number) {
  await expect.poll(async () => (await flashesOf(page)).length).toBe(times);
  // Longer than one more would take to start: it waits for the leaderboard's own fade.
  await page.waitForTimeout(700);
  expect(await flashesOf(page), "it flashes no more than that").toHaveLength(times);
}

/** How long the instance keeps a lost member present and sharing, waiting for them to come back (`GRACE_MS`), and a margin. */
const LEFT_WITHIN_MS = 40_000;

/**
 * Ends a journey on the instance every journey shares, so the next starts with no one
 * sharing. Each page first goes to a blank one, so its socket closes cleanly and its member
 * leaves at once, rather than being lost and kept sharing for `GRACE_MS`; then, asked as the
 * owner by whichever browser is theirs, the instance is polled until no one shares or is
 * present, which answers at once when every socket closed cleanly; then the browsers close,
 * even when the poll gives up. A journey with no owner's browser has no one to ask (nor one
 * that has forgotten the owner's own device), and only closes.
 */
export async function leave(opened: BrowserContext[]): Promise<void> {
  const contexts = opened.splice(0);
  const pages = contexts.flatMap((context) => context.pages());
  await Promise.all(pages.map((page) => page.goto("about:blank").catch(() => undefined)));
  await Promise.all(pages.map((page) => page.close()));
  const owner = await ownerOf(contexts);
  try {
    if (owner) {
      // The wait is the instance's, not the journey's: it gets time of its own.
      test.info().setTimeout(test.info().timeout + LEFT_WITHIN_MS + 5_000);
      await expect
        .poll(() => stillThere(owner), { timeout: LEFT_WITHIN_MS, intervals: [50, 100, 250, 500] })
        .toEqual([]);
    }
  } finally {
    await Promise.all(contexts.map((context) => context.close()));
  }
}

/** The browser of the journey's that the instance takes for the owner's, if there is one. */
async function ownerOf(contexts: BrowserContext[]): Promise<BrowserContext | undefined> {
  for (const context of contexts) {
    const answer = await context.request.get("/api/owner/people").catch(() => null);
    if (answer?.ok()) return context;
  }
  return undefined;
}

/**
 * Each share still live on the instance, as "Name kind in room", and each member still
 * present, as "Name present in room": every page of the journey has left, so a member still
 * there is a lost tab in its grace period, whose leaving would be announced in the next journey.
 */
async function stillThere(owner: BrowserContext): Promise<string[]> {
  const answer = await owner.request.get("/api/owner/people");
  if (!answer.ok()) return [`no answer (${answer.status()})`];
  const { people } = (await answer.json()) as PeopleAnswer;
  return people.flatMap((person) => [
    ...person.sharing.map((share) => `${person.name} ${share.kind} in ${share.room}`),
    ...person.present.map((room) => `${person.name} present in ${room}`),
  ]);
}
