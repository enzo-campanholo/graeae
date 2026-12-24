// What the room says of a share that did not start, ended or did not open, the room once the
// usage budget is used up, and the controls over a fullscreen picture: in both languages, and on
// a phone. Its own journey, on the instance as the others leave it, or an empty one
// (`--project news` alone).

import { expect, test, type Browser, type BrowserContext, type BrowserContextOptions, type Page } from "@playwright/test";
import type { CreateInviteAnswer, UsageAnswer } from "../../src/shared/api.ts";
import { GIGABYTE } from "../../src/shared/api.ts";
import type { FakeCamera, FakeError, FakeMediaControl } from "../../src/app/lib/media/fake-control.ts";
import { NO_CAPTURE, PHONE, SETUP_SECRET } from "../../test/browser/app.ts";
import { PHONE_SIZES, shoot, SIZES } from "./shoot.ts";

type Fake = { graeaeFakeMedia: FakeMediaControl };

const REFUSED = { name: "NotAllowedError", message: "Permission denied" };
const HELD = { name: "NotReadableError", message: "Could not start video source" };
const BY_SYSTEM = { name: "NotAllowedError", message: "Permission denied by system" };

const opened: BrowserContext[] = [];
test.afterEach(async () => {
  await Promise.all(opened.splice(0).map((context) => context.close()));
});

async function newPage(browser: Browser, options: BrowserContextOptions): Promise<Page> {
  const context = await browser.newContext({ viewport: { ...SIZES[0] }, ...options });
  await context.addInitScript(() => {
    (globalThis as { graeaeFakeMedia?: Partial<FakeMediaControl> }).graeaeFakeMedia = { reportEvery: 5_000 };
  });
  opened.push(context);
  return context.newPage();
}

const fails = (page: Page, what: "camera" | "picker", error: FakeError | null) =>
  page.evaluate(
    ({ what, error }) => {
      (globalThis as unknown as Fake).graeaeFakeMedia[what] = error as never;
    },
    { what, error },
  );

test("what the room says of a share, and once the budget is used up", async ({ browser, baseURL }) => {
  test.setTimeout(480_000);
  const owner = await newPage(browser, { baseURL });
  await owner.goto(`/setup#${SETUP_SECRET}`);
  await expect(owner.getByRole("heading", { name: "First room" })).toBeVisible();
  const room = owner.url();
  const instance = owner.context().request;
  const setBudget = (gigabytes: number) => instance.put("/api/owner/usage/budget", { data: { gigabytes } });
  await setBudget(1_000);

  async function join(name: string, options: BrowserContextOptions = {}, before = ""): Promise<Page> {
    const made = await instance.post("/api/owner/invites", { data: { name } });
    const { invite } = (await made.json()) as CreateInviteAnswer;
    const page = await newPage(browser, { baseURL, ...options });
    if (before) await page.addInitScript({ content: before });
    await page.goto(`/invite/${invite.code}`);
    await page.locator("main button, form button").first().click();
    await expect(page).toHaveURL(room);
    return page;
  }
  const quiet = (page: Page) => page.mouse.move(0, 0);
  const sharer = await join("Bia");
  const start = async () => {
    await sharer.locator("#share-webcam").click();
    await expect(sharer.locator("#stop-webcam")).toBeVisible();
  };

  for (const [locale, mark, name] of [["en-US", "", "Otto"], ["pt-BR", "-pt-BR", "Rita"]] as const) {
    const page = await join(name, { locale });
    const stage = page.locator("#stage");

    // By the button pressed: under the stage's choices, in the bar, beside the rail.
    await fails(page, "camera", REFUSED);
    await page.locator("#stage-share-webcam").click();
    await expect(stage.locator("svg.lucide-circle-alert")).toBeVisible();
    await quiet(page);
    await shoot(page, `news--failed-stage${mark}`);
    await page.locator("#share-webcam").click();
    await quiet(page);
    await shoot(page, `news--failed-bar${mark}`);
    await page.locator("#bar-hide").click();
    await quiet(page);
    await shoot(page, `news--failed-rail${mark}`);
    // The tooltips beside it open over the same place.
    await shoot(page, `news--failed-rail-hover${mark}`, {
      redo: async (page) => {
        await quiet(page);
        await page.locator("#share-webcam").hover();
        await expect(page.locator('[data-slot="tooltip-content"]')).toBeVisible();
      },
    });
    await page.locator("#bar-show").click();
    await fails(page, "camera", HELD);
    await page.locator("#share-webcam").click();
    await quiet(page);
    await shoot(page, `news--failed-held${mark}`);
    await fails(page, "camera", null);
    const picker = await page.evaluate(() => (globalThis as unknown as Fake).graeaeFakeMedia.picker);
    await fails(page, "picker", BY_SYSTEM);
    await page.locator("#share-screen").click();
    await page.getByRole("dialog").getByRole("button").last().click();
    await quiet(page);
    await shoot(page, `news--failed-system${mark}`);
    await page.evaluate((picker) => void ((globalThis as unknown as Fake).graeaeFakeMedia.picker = picker), picker);

    // Everything of yours live, and nothing else to watch.
    await page.locator("#share-webcam").click();
    await page.locator("#share-screen").click();
    await expect(page.locator("#stop-screen")).toBeVisible();
    await expect(page.locator("#stop-webcam")).toBeVisible();
    await quiet(page);
    await shoot(page, `news--both-live${mark}`);
    await page.locator("#stop-screen").click();

    // Handed to another tab, with the bar folded in this one.
    await page.locator("#bar-hide").click();
    const other = await page.context().newPage();
    await other.goto(room);
    await other.locator("#share-webcam").click();
    await other.getByRole("dialog").getByRole("button").last().click();
    await quiet(page);
    await expect(page.locator("#share-screen")).toBeVisible();
    await page.waitForTimeout(500);
    await shoot(page, `news--handed-over-rail${mark}`);
    await other.close();
    await page.locator("#bar-show").click();

    // Focused, the way back says its key.
    await start();
    const watch = page.locator('[id^="watch-"][id$="-webcam"]').first();
    await watch.click();
    await expect(stage.locator("figure")).toHaveCount(1);
    await stage.locator("figure .picture").hover();
    await stage.locator("figure .controls button").first().click();
    await expect(stage.locator("figure.focused")).toHaveCount(1);
    await shoot(page, `news--focused-back${mark}`, {
      redo: async (page) => {
        await quiet(page);
        await page.locator("#stage figure .picture").hover();
        await page.locator("#stage figure .controls button").first().hover();
        await expect(page.locator('[data-slot="tooltip-content"]')).toBeVisible();
      },
    });

    // Watched, and ended by its sharer.
    await sharer.locator("#stop-webcam").click();
    await expect(stage.locator("figure")).toHaveCount(0);
    await quiet(page);
    await shoot(page, `news--ended${mark}`);
    await page.context().close();
  }

  // On a phone, whose browser captures no screen.
  for (const [locale, mark, name] of [["en-US", "", "Pia"], ["pt-BR", "-pt-BR", "Quito"]] as const) {
    const page = await join(name, { ...PHONE, locale }, NO_CAPTURE);
    await fails(page, "camera", REFUSED);
    await page.locator("#stage-share-webcam").tap();
    await expect(page.locator("#stage svg.lucide-circle-alert")).toBeVisible();
    await shoot(page, `phone--failed-stage${mark}`, { sizes: PHONE_SIZES });
    await page.locator("#share-webcam").tap();
    await expect(page.locator("#stage svg.lucide-circle-alert")).toHaveCount(0);
    await shoot(page, `phone--failed-bar${mark}`, {
      sizes: PHONE_SIZES,
      redo: async (page) => page.locator("#share-webcam").scrollIntoViewIfNeeded(),
    });
    await page.context().close();
  }

  // Refused by the instance: named, with what to do.
  const refused = await join("Ugo");
  await refused.routeWebSocket(/\/api\/socket/, (socket) => {
    const server = socket.connectToServer();
    socket.onMessage((message) => {
      const { type, request } = JSON.parse(String(message)) as { type: string; request?: { type: string; share?: unknown } };
      if (type === "watching" && request?.type === "watch") socket.send(JSON.stringify({ type: "media", change: { type: "pull-refused", share: request.share } }));
      else server.send(message);
    });
  });
  await refused.reload();
  await start();
  await refused.locator('[id^="watch-"][id$="-webcam"]').first().click();
  await expect(refused.getByRole("heading", { name: "Bia’s webcam didn’t open." })).toBeVisible();
  await quiet(refused);
  await shoot(refused, "news--did-not-open");

  // Used up: what would watch is off, and the stage gives the day it comes back.
  await owner.locator('[id^="watch-"][id$="-webcam"]').first().click();
  await expect(owner.locator("#stage figure")).toHaveCount(1);
  const { used } = (await (await instance.get("/api/owner/usage")).json()) as UsageAnswer;
  await owner.evaluate((bytes) => ((globalThis as unknown as Fake).graeaeFakeMedia.bytes = bytes), Math.max(used, GIGABYTE) + 2 * GIGABYTE);
  await expect
    .poll(async () => ((await (await instance.get("/api/owner/usage")).json()) as UsageAnswer).used, { timeout: 15_000 })
    .toBeGreaterThan(used + GIGABYTE);
  await setBudget(1);
  await expect(owner.getByRole("heading", { name: "This month’s usage budget is used up." })).toBeVisible({ timeout: 15_000 });
  await quiet(owner);
  await shoot(owner, "news--used-up-owner");
  const off = owner.locator('[id^="watch-"][id$="-webcam"]').first();
  await shoot(owner, "news--used-up-hover", {
    redo: async (page) => {
      await quiet(page);
      await off.hover();
      await expect(page.locator('[data-slot="tooltip-content"]')).toBeVisible();
    },
  });
  const pt = await join("Vera", { locale: "pt-BR" });
  await shoot(pt, "news--used-up-member-pt-BR");
  const ownerPt = await newPage(browser, { baseURL, locale: "pt-BR", storageState: await owner.context().storageState() });
  await ownerPt.goto(room);
  await expect(ownerPt.locator("#stage h2")).toBeVisible();
  await shoot(ownerPt, "news--used-up-owner-pt-BR");
  for (const [locale, mark, name] of [["en-US", "", "Xisto"], ["pt-BR", "-pt-BR", "Zilda"]] as const) {
    const phone = await join(name, { ...PHONE, locale }, NO_CAPTURE);
    await expect(phone.locator("#stage h2")).toBeVisible();
    await shoot(phone, `phone--used-up${mark}`, { sizes: PHONE_SIZES });
  }
  await setBudget(1_000);
});

test("a fullscreen picture, its controls shown and gone", async ({ page }) => {
  await page.setViewportSize(SIZES[0]);
  await page.goto("/r/den?sample=one");
  const picture = page.locator("#stage .picture");
  await picture.dblclick();
  await expect.poll(() => page.evaluate("!!document.fullscreenElement")).toBe(true);
  await shoot(page, "news--fullscreen-moved", { sizes: [SIZES[0]], redo: async (page) => {
    await page.mouse.move(500, 500);
    await page.mouse.move(600, 520);
  } });
  await page.waitForTimeout(3_500);
  await shoot(page, "news--fullscreen-still", { sizes: [SIZES[0]] });
});

// Your own webcam's unit while the device has more than one camera (road-to-1.0 ticket 12).
test("the way to another camera, its menu, and one that did not start", async ({ browser, baseURL }) => {
  test.setTimeout(240_000);
  const two: FakeCamera[] = [
    { id: "id-lid", name: "Integrated Camera", facing: null },
    { id: "id-desk", name: "HD Pro Webcam C920", facing: null },
  ];
  const three: FakeCamera[] = [...two, { id: "id-obs", name: "OBS Virtual Camera", facing: null }];
  const phone: FakeCamera[] = [
    { id: "id-front", name: "camera2 1, facing front", facing: "front" },
    { id: "id-back", name: "camera2 0, facing back", facing: "back" },
  ];
  const tooltip = (page: Page) => page.locator('[data-slot="tooltip-content"]');
  // The camera switch, the control before Stop.
  const swap = (page: Page) => page.locator("aside figure:has(#stop-webcam) .controls button").first();

  for (const [locale, mark] of [["en-US", ""], ["pt-BR", "-pt-BR"]] as const) {
    const owner = await newPage(browser, { baseURL, locale });
    await owner.goto(`/setup#${SETUP_SECRET}`);
    await expect(owner.locator("#share-webcam")).toBeVisible();
    const plug = (page: Page, cameras: FakeCamera[]) => page.evaluate((cameras) => (globalThis as unknown as Fake).graeaeFakeMedia.plug(cameras), cameras);
    await plug(owner, two);
    await owner.locator("#share-webcam").click();
    await expect(owner.locator("#stop-webcam")).toBeVisible();
    await owner.mouse.move(0, 0);
    await shoot(owner, `camera--two${mark}`);
    await shoot(owner, `camera--two-hover${mark}`, {
      redo: async (page) => {
        await page.mouse.move(0, 0);
        await swap(page).hover();
        await expect(tooltip(page)).toBeVisible();
      },
    });
    await fails(owner, "camera", HELD);
    await swap(owner).click();
    await expect(owner.locator("aside figure svg.lucide-circle-alert")).toBeVisible();
    await owner.mouse.move(0, 0);
    await shoot(owner, `camera--failed${mark}`);
    await fails(owner, "camera", null);

    await plug(owner, three);
    await owner.mouse.move(0, 0);
    await swap(owner).click();
    await expect(owner.getByRole("menu")).toBeVisible();
    await shoot(owner, `camera--menu${mark}`, {
      // A resize closes nothing, but the menu follows its button on the next frame.
      redo: async (page) => {
        await page.waitForTimeout(100);
      },
    });
    await owner.keyboard.press("Escape");
    // Both of yours live, which step down on the smaller window.
    await owner.evaluate(() => (globalThis as unknown as { localStorage: { setItem(key: string, value: string): void } }).localStorage.setItem("graeae:screen-notice", "seen"));
    await owner.locator("#share-screen").click();
    await expect(owner.locator("#stop-screen")).toBeVisible();
    await owner.mouse.move(0, 0);
    await shoot(owner, `camera--both-live${mark}`);
    await owner.locator("#stop-screen").click();
    await owner.locator("#stop-webcam").click();
    await owner.context().close();

    const held = await newPage(browser, { baseURL, ...PHONE, locale });
    await held.addInitScript({ content: NO_CAPTURE });
    await held.goto(`/setup#${SETUP_SECRET}`);
    await expect(held.locator("#share-webcam")).toBeVisible();
    await plug(held, phone);
    await held.locator("#share-webcam").tap();
    await expect(held.locator("#stop-webcam")).toBeVisible();
    const down = { sizes: PHONE_SIZES, redo: (page: Page) => page.locator("#stop-webcam").evaluate((button) => button.scrollIntoView({ block: "center" })) };
    await shoot(held, `phone--camera${mark}`, down);
    // The back one alone: with neither left, the share would end.
    await plug(held, phone.map((camera) => (camera.facing === "back" ? { ...camera, fails: HELD } : camera)));
    await swap(held).tap();
    await expect(held.locator("aside figure svg.lucide-circle-alert")).toBeVisible();
    // As the page itself brings it into view.
    await shoot(held, `phone--camera-failed${mark}`, { ...down, redo: (page) => page.locator("aside figure [data-notes] > *").first().evaluate((note) => note.scrollIntoView({ block: "nearest" })) });
    await held.context().close();
  }
});

// Your own screen's unit, whose share changes to another source (road-to-1.0 ticket 13).
test("changing what a live screen share shows, and what its unit then says", async ({ browser, baseURL }) => {
  test.setTimeout(240_000);
  const BY_SYSTEM = { name: "NotAllowedError", message: "Permission denied by system" };
  const cameras: FakeCamera[] = [
    { id: "id-lid", name: "Integrated Camera", facing: null },
    { id: "id-desk", name: "HD Pro Webcam C920", facing: null },
  ];
  // The control before Stop.
  const change = (page: Page) => page.locator("aside figure:has(#stop-screen) .controls button:nth-last-child(2)");
  for (const [locale, mark] of [["en-US", ""], ["pt-BR", "-pt-BR"]] as const) {
    const owner = await newPage(browser, { baseURL, locale });
    await owner.addInitScript('localStorage.setItem("graeae:screen-notice", "seen")');
    await owner.goto(`/setup#${SETUP_SECRET}`);
    const picks = (pick: FakeMediaControl["picker"]) => owner.evaluate((pick) => void ((globalThis as unknown as Fake).graeaeFakeMedia.picker = pick), pick);
    const note = owner.locator("aside figure:has(#stop-screen) [data-notes] > *");
    await owner.locator("#share-screen").click();
    await expect(owner.locator("#stop-screen")).toBeVisible();
    await owner.mouse.move(0, 0);
    await shoot(owner, `change--sound${mark}`);
    await shoot(owner, `change--hover${mark}`, {
      redo: async (page) => {
        await page.mouse.move(0, 0);
        await change(page).hover();
        await expect(page.locator('[data-slot="tooltip-content"]')).toBeVisible();
      },
    });
    await picks(BY_SYSTEM);
    await change(owner).click();
    await expect(note).toBeVisible();
    await owner.mouse.move(0, 0);
    await shoot(owner, `change--refused${mark}`);
    await picks({ surface: "tab", audio: true });
    await change(owner).click();
    await expect(note).toHaveCount(0);
    // Both of yours live, each with every button it can have: on the smaller window they step down.
    await owner.evaluate((cameras) => (globalThis as unknown as Fake).graeaeFakeMedia.plug(cameras), cameras);
    await owner.locator("#share-webcam").click();
    await expect(owner.locator("#stop-webcam")).toBeVisible();
    await owner.mouse.move(0, 0);
    await shoot(owner, `change--both-live${mark}`);
    await picks(BY_SYSTEM);
    await change(owner).click();
    await expect(note).toBeVisible();
    await owner.mouse.move(0, 0);
    await shoot(owner, `change--refused-both${mark}`);
    await owner.locator("#stop-screen").click();
    await picks({ surface: "screen", audio: false });
    await owner.locator("#share-screen").click();
    await expect(note).toBeVisible();
    await picks({ surface: "tab", audio: true });
    await change(owner).click();
    await owner.mouse.move(0, 0);
    await shoot(owner, `change--unsent-both${mark}`);
    await owner.locator("#stop-webcam").click();
    await expect(owner.locator("#stop-webcam")).toHaveCount(0);
    await owner.mouse.move(0, 0);
    await shoot(owner, `change--unsent${mark}`);
    await owner.context().close();
  }
});
