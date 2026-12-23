// The room on a phone (ticket 74), in a Chromium that emulates one: a narrow window, a touch
// screen, and a pointer that cannot hover and is coarse. 390x664 is an iPhone upright in its
// browser and 750x342 one held sideways; 360x560 is a small Android phone. Nothing in graeae
// asks which device it is, so an ability a phone lacks is taken from this browser before the
// page loads. The samples (`?sample`) stand in for a room where a journey needs no one else;
// the others are on the instance the journeys share, with members no other journey uses.

import { expect, test, type Browser, type BrowserContext, type BrowserContextOptions, type Page } from "@playwright/test";
import type { CreateInviteAnswer } from "../../src/shared/api.ts";
import { inBar, leave, SETUP_SECRET } from "./app.ts";

const UPRIGHT = { width: 390, height: 664 };
const SIDEWAYS = { width: 750, height: 342 };
const SMALL = { width: 360, height: 560 };
const PHONE = { viewport: UPRIGHT, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } satisfies BrowserContextOptions;

/** Two frames: what a scroll or a resize sets on the next one has landed. */
const FRAMES = "new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)))";
/** How far the page, or a box in it, scrolls sideways. */
const SIDEWAYS_SCROLL = "document.documentElement.scrollWidth - document.documentElement.clientWidth";
/** Every tile's arrival is over, so what is measured holds still. */
const settled = (page: Page) => page.evaluate("Promise.all(document.getAnimations().filter((one) => one.effect.getTiming().iterations !== Infinity).map((one) => one.finished)).then(() => undefined)");

const stageOf = (page: Page) => page.getByRole("main", { name: "Stage" });
const here = (page: Page) => page.getByRole("region", { name: "Here", exact: true });

const opened: BrowserContext[] = [];
test.afterEach(async () => {
  await leave(opened);
});

async function newPage(browser: Browser, baseURL: string | undefined, options: BrowserContextOptions = {}): Promise<Page> {
  const context = await browser.newContext({ baseURL, ...options });
  opened.push(context);
  return context.newPage();
}

/** The owner in the first room, on a phone unless told otherwise, and a way to bring in members who share their webcam. */
async function ownerInRoom(browser: Browser, baseURL: string | undefined, { options = PHONE as BrowserContextOptions, before = "" } = {}) {
  const owner = await newPage(browser, baseURL, options);
  if (before) await owner.addInitScript({ content: before });
  await owner.goto(`/setup#${SETUP_SECRET}`);
  await expect(owner.getByRole("heading", { name: "First room" })).toBeVisible();
  const room = owner.url();
  async function join(name: string, kinds: ("screen" | "webcam")[] = ["webcam"]): Promise<Page> {
    const made = await owner.request.post("/api/owner/invites", { data: { name } });
    expect(made.status(), "the invite was refused").toBe(200);
    const { invite } = (await made.json()) as CreateInviteAnswer;
    const page = await newPage(browser, baseURL);
    await page.goto(`/invite/${invite.code}`);
    await page.getByRole("button", { name: `Join as ${name}` }).click();
    await expect(page).toHaveURL(room);
    await expect(page.getByRole("link", { name: `${name} · you` })).toBeVisible();
    for (const kind of kinds) {
      await inBar(page).getByRole("button", { name: kind === "screen" ? "Share screen" : "Share webcam" }).click();
      if (kind === "screen") await page.getByRole("dialog", { name: "Before you pick" }).getByRole("button", { name: "Choose what to share" }).click();
      await expect(page.getByRole("button", { name: `Stop sharing your ${kind}` })).toBeVisible();
    }
    return page;
  }
  return { owner, join };
}

test.describe("held upright", () => {
  test.use(PHONE);

  for (const viewport of [UPRIGHT, SMALL]) {
    test(`at ${viewport.width}x${viewport.height}, one share is whole, with the people under it, on the first screen`, async ({ page }) => {
      await page.setViewportSize(viewport);
      await page.goto("/r/den?sample=one");
      await settled(page);
      const picture = (await stageOf(page).locator(".picture").boundingBox())!;
      expect(picture.y).toBeGreaterThanOrEqual(0);
      expect(picture.y).toBeLessThanOrEqual(20);
      // As wide as the window, less 20px at each side, at 16:9.
      expect(picture.width).toBeCloseTo(viewport.width - 40, 0);
      expect(picture.height).toBeCloseTo((picture.width * 9) / 16, 0);
      const stage = (await stageOf(page).boundingBox())!;
      expect(stage.height, "the stage is as tall as what it holds").toBeCloseTo(12 + picture.height + 32 + 12, 0);
      const first = (await here(page).getByRole("button", { name: "Bia", exact: true }).boundingBox())!;
      expect(first.y).toBeGreaterThan(stage.y + stage.height);
      expect(first.y + first.height).toBeLessThanOrEqual(viewport.height);
      expect(await page.evaluate(SIDEWAYS_SCROLL)).toBe(0);
    });

    test(`at ${viewport.width}x${viewport.height}, seven shares scroll inside the stage, which stays while the people scroll under it`, async ({ page }) => {
      await page.setViewportSize(viewport);
      await page.goto("/r/den?sample=busy");
      const stage = stageOf(page);
      await expect(stage.getByRole("figure")).toHaveCount(7);
      const before = (await stage.boundingBox())!;
      expect(before.height).toBeLessThanOrEqual(viewport.height * 0.6 + 1);
      expect(before.height).toBeGreaterThan(viewport.height * 0.55);
      const area = stage.locator(".area");
      expect(await area.evaluate((grid) => grid.scrollHeight > grid.clientHeight)).toBe(true);
      await area.evaluate((grid) => (grid.scrollTop = grid.scrollHeight));
      await page.evaluate(FRAMES);
      const last = (await stage.getByRole("figure").last().boundingBox())!;
      expect(last.y + last.height).toBeLessThanOrEqual(before.y + before.height);
      // The last of the bar, on the page scrolled to its end, with the stage where it was.
      await page.evaluate("window.scrollTo(0, document.documentElement.scrollHeight)");
      await page.evaluate(FRAMES);
      expect((await stage.boundingBox())!.y).toBeCloseTo(before.y, 0);
      const share = (await inBar(page).getByRole("button", { name: "Share screen" }).boundingBox())!;
      expect(share.y).toBeGreaterThan(before.y + before.height);
      expect(share.y + share.height).toBeLessThanOrEqual(viewport.height);
      expect(await page.evaluate(SIDEWAYS_SCROLL)).toBe(0);
    });
  }

  test("an empty stage, and the dino game on it, are as tall as what they hold, and scroll nothing inside", async ({ page }) => {
    await page.goto("/r/den?sample=quiet");
    const stage = stageOf(page);
    const inner = () => stage.locator(".empty").evaluate((empty) => empty.scrollHeight - empty.clientHeight);
    await expect(stage.getByRole("button", { name: "Surprise me" })).toBeVisible();
    expect(await inner()).toBe(0);
    expect((await stage.boundingBox())!.height).toBeLessThan(UPRIGHT.height * 0.6);
    await stage.getByRole("button", { name: "Surprise me" }).tap();
    await expect(stage.getByRole("button", { name: "Close" })).toBeVisible();
    await settled(page);
    expect(await inner()).toBe(0);
    const [box, close] = [(await stage.boundingBox())!, (await stage.getByRole("button", { name: "Close" }).boundingBox())!];
    expect(close.y + close.height).toBeLessThanOrEqual(box.y + box.height);
    expect(await page.evaluate(SIDEWAYS_SCROLL)).toBe(0);
  });
});

test("turning the phone sideways and back keeps every picture playing, in the same video", async ({ browser, baseURL }) => {
  const { owner, join } = await ownerInRoom(browser, baseURL, { before: PICTURES });
  await join("Tainá");
  await join("Ubi");
  await stageOf(owner).getByRole("button", { name: "Watch everything" }).tap();
  await expect(stageOf(owner).locator("video")).toHaveCount(2);
  const playing = () => expect.poll(() => owner.evaluate("[...document.querySelectorAll('main video')].map((video) => !video.paused && video.readyState >= 2)")).toEqual([true, true]);
  await playing();
  await owner.evaluate(`(() => {
    window.kept = [...document.querySelectorAll("main video")];
    window.stopped = 0;
    for (const video of window.kept) for (const type of ["pause", "emptied", "loadstart", "waiting"]) video.addEventListener(type, () => window.stopped++);
  })()`);
  const above = async () => (await stageOf(owner).boundingBox())!.y < (await inBar(owner).boundingBox())!.y;
  expect(await above()).toBe(true);
  for (const viewport of [SIDEWAYS, UPRIGHT]) {
    await owner.setViewportSize(viewport);
    await owner.evaluate(FRAMES);
    expect(await above()).toBe(viewport === UPRIGHT);
    await playing();
    expect(await owner.evaluate("[...document.querySelectorAll('main video')].every((video, i) => video === window.kept[i])")).toBe(true);
    expect(await owner.evaluate("window.stopped")).toBe(0);
  }
});

/** Every share this tab watches arrives with a moving picture, drawn here. */
const PICTURES = `window.graeaeFakeMedia = { picture: () => {
  const canvas = document.createElement("canvas");
  canvas.width = 320; canvas.height = 180;
  const pen = canvas.getContext("2d");
  let hue = 0;
  setInterval(() => { pen.fillStyle = "hsl(" + (hue += 3) + " 60% 50%)"; pen.fillRect(0, 0, 320, 180); }, 50);
  return canvas.captureStream(20);
} };`;
