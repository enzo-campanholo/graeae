// The room on a phone (ticket 74), in a Chromium that emulates one: a narrow window, a touch
// screen, and a pointer that cannot hover and is coarse. 390x664 is an iPhone upright in its
// browser and 750x342 one held sideways; 360x560 is a small Android phone. Nothing in graeae
// asks which device it is, so an ability a phone lacks is taken from this browser before the
// page loads. The samples (`?sample`) stand in for a room where a journey needs no one else;
// the others are on the instance the journeys share, with members no other journey uses.

import { expect, test, type Browser, type BrowserContext, type BrowserContextOptions, type Page } from "@playwright/test";
import type { CreateInviteAnswer } from "../../src/shared/api.ts";
import { boardCovers, endRun, inBar, leave, NO_CAPTURE, NO_FULLSCREEN, PHONE, SETUP_SECRET, SIDEWAYS, UPRIGHT } from "./app.ts";

const SMALL = { width: 360, height: 560 };

/** Two frames: what a scroll or a resize sets on the next one has landed. */
const FRAMES = "new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)))";
/** How far the page, or a box in it, scrolls sideways. */
const SIDEWAYS_SCROLL = "document.documentElement.scrollWidth - document.documentElement.clientWidth";
/** Every tile's arrival is over, so what is measured holds still. */
const settled = (page: Page) => page.evaluate("Promise.allSettled(document.getAnimations().filter((one) => one.effect.getTiming().iterations !== Infinity).map((one) => one.finished)).then(() => undefined)");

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

test.describe("the dino game's leaderboard", () => {
  test.use(PHONE);
  // Your first run in the room, alone and below the lines that fit, a new best on a leaderboard
  // that fits upright, one on a leaderboard that does not, and one among long names.
  for (const [variant, lines, score] of [["quiet-first", 1, 1300], ["quiet-last", 5, 1300], ["quiet", 5, 1300], ["quiet-crowd", 5, 1300], ["quiet-long", 5, 10432]] as const) {
    test(`comes with nothing moving, upright and sideways: ${variant}`, async ({ page }) => {
      for (const [viewport, count] of [[UPRIGHT, lines], [SIDEWAYS, Math.min(2, lines)]] as const) {
        await page.setViewportSize(viewport);
        await page.goto(`/r/den?sample=${variant}`);
        const stage = stageOf(page);
        await stage.getByRole("button", { name: "Surprise me" }).tap();
        const game = stage.getByRole("img", { name: "Dinosaur game" });
        const board = stage.getByRole("region", { name: "Leaderboard" });
        await page.waitForFunction("globalThis.__dino?.activated && !globalThis.__dino.playingIntro");
        await expect(board).toBeHidden();
        const look = async () => [(await game.boundingBox())!.y, (await stage.boundingBox())!.height];
        const during = await look();
        await endRun(page, score);
        await expect(board.getByRole("listitem").filter({ hasText: "Marta" })).toHaveText(new RegExp(`· you\\s*${score}$`));
        await expect(board.getByRole("listitem")).toHaveCount(count);
        await settled(page);
        expect(await look()).toEqual(during);
        expect(await boardCovers(page)).toEqual([]);
        expect(await page.evaluate(SIDEWAYS_SCROLL)).toBe(0);
      }
    });
  }
});

test.describe("a name cut short on the leaderboard", () => {
  test.use(PHONE);
  test("opens whole at a tap, drawn or written, and closes at one elsewhere", async ({ page }) => {
    for (const [variant, name] of [["quiet-long", "AlexandrinaVasconcelosCavalcantiNogueira"], ["quiet-scripts", "محمد عبد الرحمن الشريف"]] as const) {
      await page.goto(`/r/den?sample=${variant}`);
      const stage = stageOf(page);
      await stage.getByRole("button", { name: "Surprise me" }).tap();
      await endRun(page, 10432);
      await settled(page);
      const line = stage.getByRole("listitem").filter({ hasText: name });
      const tip = page.locator('[data-slot="tooltip-content"]').filter({ hasText: name });
      await line.locator(".name").tap();
      await expect(tip).toBeVisible();
      await page.getByRole("heading", { name: "The den" }).tap();
      await expect(tip).toHaveCount(0);
    }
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

test("a stage that grows never hides the control the keyboard is on", async ({ browser, baseURL }) => {
  const { owner, join } = await ownerInRoom(browser, baseURL);
  for (const name of ["Iracema", "Nuno", "Pilar"]) await join(name);
  // Short enough that the page scrolls whoever else has been in the room, and still over 30rem.
  await owner.setViewportSize({ width: 390, height: 500 });
  const icon = (name: string) => inBar(owner).getByRole("button", { name: `Watch ${name}’s webcam` });
  const frame = stageOf(owner).locator("..");
  /** From the page's end, the keyboard goes back up to `name`'s icon, which stops just under the stage, and presses it. */
  async function watchByKeyboard(name: string) {
    const share = icon(name);
    await owner.evaluate("window.scrollTo(0, document.documentElement.scrollHeight)");
    await inBar(owner).getByRole("button", { name: "Share screen" }).focus();
    for (let press = 0; press < 40 && !(await share.evaluate(IN_PAGE.focused)); press++) await owner.keyboard.press("Shift+Tab");
    await expect(share).toBeFocused();
    await owner.keyboard.press("Enter");
  }
  const clear = async (what: string) => {
    await owner.evaluate(FRAMES);
    const stage = (await frame.boundingBox())!;
    const focused = (await owner.locator(":focus").boundingBox())!;
    expect(stage.y, `${what}: the stage is at the window's top`).toBeCloseTo(0, 0);
    expect(focused.y, `${what}: the focus is under the stage's foot`).toBeGreaterThanOrEqual(stage.y + stage.height);
    expect(focused.y + focused.height, `${what}: and on the screen`).toBeLessThanOrEqual(500);
  };

  // From an empty stage, scrolled away with the page, to its first picture.
  await watchByKeyboard("Iracema");
  await expect(stageOf(owner).getByRole("figure")).toHaveCount(1);
  await clear("the first picture");
  await watchByKeyboard("Nuno");
  await expect(stageOf(owner).getByRole("figure")).toHaveCount(2);
  // The third picture takes a second row of the grid.
  const before = (await frame.boundingBox())!.height;
  await watchByKeyboard("Pilar");
  await expect(stageOf(owner).getByRole("figure")).toHaveCount(3);
  await owner.evaluate(FRAMES);
  expect((await frame.boundingBox())!.height).toBeGreaterThan(before + 100);
  await clear("a second row");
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

/** Read in the page of the element each is given. Strings, since these files know no DOM. */
const inPage = <T>(body: string) => new Function("element", `return ${body}`) as (element: unknown) => T;
const IN_PAGE = {
  controls: inPage<string>("getComputedStyle(element).opacity + ' ' + getComputedStyle(element).pointerEvents"),
  touchAction: inPage<string>("getComputedStyle(element).touchAction"),
  /** The one filled button's fill (`--primary-fill`). */
  filled: inPage<boolean>(`(() => {
    const probe = document.createElement("div");
    probe.style.background = "var(--primary-fill)";
    document.body.append(probe);
    const primary = getComputedStyle(probe).backgroundColor;
    probe.remove();
    return getComputedStyle(element).backgroundColor === primary;
  })()`),
  /** It fills the window, with nothing over its corners or its middle. */
  onTop: inPage<boolean>(`[[2, 2], [innerWidth - 2, 2], [2, innerHeight - 2], [innerWidth - 2, innerHeight - 2], [innerWidth / 2, innerHeight / 2]]
    .every(([x, y]) => element.contains(document.elementFromPoint(x, y)))`),
  focused: inPage<boolean>("element === document.activeElement"),
  fills: inPage<boolean>("element.getBoundingClientRect().height === innerHeight"),
};

/** The controls over a tile: whether they show, and whether a touch reaches them. */
const controlsOf = (page: Page, share: string) => {
  const tile = stageOf(page).locator(`figure[data-tile="${share}"]`);
  return {
    tile,
    picture: tile.locator(".picture"),
    shown: (value: boolean) =>
      expect
        .poll(() => tile.locator(".controls").evaluate(IN_PAGE.controls))
        .toBe(value ? "1 auto" : "0 none"),
  };
};

test.describe("a tile's controls under a touch", () => {
  test.use(PHONE);

  test("are out of the way at rest, shown by a tap that presses none, and hidden by another or after about 3 seconds", async ({ page }) => {
    await page.clock.install();
    await page.goto("/r/den?sample=one");
    const { tile, picture, shown } = controlsOf(page, "caio-screen");
    await shown(false);
    // A screen reader still finds them.
    await expect(tile.getByRole("button", { name: "Show Caio’s screen fullscreen" })).toHaveCount(1);
    await page.clock.runFor(500);

    // Tapped right where Focus is: they show, and Focus is not pressed.
    const focus = (await tile.getByRole("button", { name: "Focus Caio’s screen" }).boundingBox())!;
    await page.touchscreen.tap(focus.x + focus.width / 2, focus.y + focus.height / 2);
    await page.clock.runFor(200);
    await shown(true);
    await expect(stageOf(page).getByRole("button", { name: "Show watched shares" })).toHaveCount(0);
    // Another tap hides them.
    await picture.tap({ position: { x: 40, y: 150 } });
    await page.clock.runFor(200);
    await shown(false);
    // So do 3 seconds, counted from the last press.
    await picture.tap({ position: { x: 40, y: 150 } });
    await page.clock.runFor(2_500);
    await shown(true);
    await page.clock.runFor(1_000);
    await shown(false);
    // Shown, a tap on one presses it.
    await picture.tap({ position: { x: 40, y: 150 } });
    await page.clock.runFor(200);
    await tile.getByRole("button", { name: "Focus Caio’s screen" }).tap();
    await expect(stageOf(page).getByRole("button", { name: "Show watched shares" })).toHaveCount(1);
  });

  test("never hide while one has the keyboard's focus or is held", async ({ page }) => {
    await page.clock.install();
    await page.goto("/r/den?sample=one");
    const { tile, picture, shown } = controlsOf(page, "caio-screen");
    await page.getByRole("link", { name: "Skip to the stage" }).focus();
    await page.keyboard.press("Enter");
    await page.keyboard.press("Tab");
    await expect(tile.getByRole("button", { name: "Focus Caio’s screen" })).toBeFocused();
    await page.clock.runFor(10_000);
    await shown(true);
    await page.keyboard.press("Shift+Tab");
    await shown(false);
    // Held down, as a volume being dragged is.
    await picture.tap({ position: { x: 40, y: 150 } });
    await page.clock.runFor(200);
    const button = tile.getByRole("button", { name: "Show Caio’s screen fullscreen" });
    await button.dispatchEvent("pointerdown", { pointerType: "touch", bubbles: true });
    await page.clock.runFor(10_000);
    await shown(true);
    await button.dispatchEvent("pointerup", { pointerType: "touch", bubbles: true });
    await page.clock.runFor(3_500);
    await shown(false);
  });

  test("are none in the strip, where a tap focuses the share, and a double tap never zooms the page", async ({ page }) => {
    await page.goto("/r/den?sample");
    const { tile, picture, shown } = controlsOf(page, "bia-screen");
    await picture.tap({ position: { x: 20, y: 80 } });
    await shown(true);
    await tile.getByRole("button", { name: "Focus Bia’s screen" }).tap();
    const strip = stageOf(page).getByRole("list", { name: "Other shares" });
    await expect(strip.getByRole("figure")).toHaveCount(2);
    for (const controls of await strip.locator(".controls").all()) await expect(controls).toBeHidden();
    await strip.getByRole("button", { name: "Focus Caio’s screen" }).tap();
    await expect(strip.getByRole("button", { name: "Focus Bia’s screen" })).toBeVisible();
    // A double tap does no more than two taps: no zoom, and no fullscreen, as a double-click is.
    const focused = controlsOf(page, "caio-screen");
    await settled(page);
    await focused.shown(false);
    const box = (await focused.picture.boundingBox())!;
    for (let tap = 0; tap < 2; tap++) await page.touchscreen.tap(box.x + 20, box.y + 80);
    await page.evaluate(FRAMES);
    await focused.shown(false);
    expect(await page.evaluate("[visualViewport.scale, document.fullscreenElement]")).toEqual([1, null]);
    // The strip and the focused share still fit the stage's limit.
    expect((await stageOf(page).boundingBox())!.height).toBeLessThanOrEqual(UPRIGHT.height * 0.6 + 1);
    // `manipulation` keeps panning and pinching, and gives up the double tap's zoom.
    for (const each of await stageOf(page).locator(".picture").all())
      expect(await each.evaluate(IN_PAGE.touchAction)).toBe("manipulation");
  });
});

/**
 * Every control inside `root` that is drawn: those a touch does not reach across 44x44px, and
 * each two whose areas overlap. Each is scrolled into view, and a touch at the middle, the edges
 * and the corners (rounded, by 6px) of its area must land on it, a pixel spared for the browser's rounding.
 */
const TOUCH = (root: string) => `(async () => {
  const controls = [...document.querySelectorAll(${JSON.stringify(root)} + " :is(a[href], button, input, [role=menuitem], [role=menuitemradio])")]
    .filter((one) => one.checkVisibility({ visibilityProperty: true }) && !one.closest("[inert], .sr-only, [href='#stage']") && getComputedStyle(one).pointerEvents !== "none");
  const name = (one) => one.getAttribute("aria-label") ?? one.textContent.trim();
  const found = [];
  for (const one of controls) {
    one.scrollIntoView({ block: "nearest" });
    await new Promise((done) => requestAnimationFrame(done));
    const r = one.getBoundingClientRect();
    if (r.width < 43.9 || r.height < 43.9) found.push(name(one) + ": " + r.width + "x" + r.height);
    const [x, y] = [r.x + r.width / 2, r.y + r.height / 2];
    for (const [dx, dy] of [[0, 0], [-21, 0], [21, 0], [0, -21], [0, 21], [-20, -20], [20, -20], [-20, 20], [20, 20]]) {
      const hit = document.elementFromPoint(x + dx, y + dy);
      if (!hit || !(one === hit || one.contains(hit))) found.push(name(one) + ": a touch " + dx + "," + dy + " from its middle lands on " + (hit ? name(hit).slice(0, 40) || hit.className : "nothing"));
    }
    for (const other of controls) {
      // The people scroll under the stage: what lies over what there is told by the touches above.
      if (other === one || one.closest("main") !== other.closest("main")) continue;
      const o = other.getBoundingClientRect();
      if (Math.min(r.right, o.right) - Math.max(r.x, o.x) > 0.5 && Math.min(r.bottom, o.bottom) - Math.max(r.y, o.y) > 0.5) found.push(name(one) + " overlaps " + name(other));
    }
  }
  return { count: controls.length, found: [...new Set(found)] };
})()`;

/** Shows the controls of every tile in the grid or focused, and holds them shown. */
async function showControls(page: Page) {
  for (const picture of await stageOf(page).locator("figure:not(.strip) .picture").all()) {
    await picture.scrollIntoViewIfNeeded();
    const size = (await picture.boundingBox())!;
    await picture.tap({ position: { x: 10, y: size.height - 10 } });
    await picture.locator(".controls button").last().dispatchEvent("pointerdown", { pointerType: "touch", bubbles: true });
  }
}

async function touchable(page: Page, what: string, root = "body", least = 1) {
  await settled(page);
  const { count, found } = await page.evaluate<{ count: number; found: string[] }>(TOUCH(root));
  expect(found, what).toEqual([]);
  expect(count, what).toBeGreaterThanOrEqual(least);
}

test.describe("under a touch", () => {
  test.use(PHONE);

  test("every control in the room answers across 44px, and none overlaps another", async ({ page }) => {
    for (const viewport of [UPRIGHT, SMALL, SIDEWAYS]) {
      await page.setViewportSize(viewport);
      const at = `${viewport.width}x${viewport.height}`;
      // Seven shares, the people with their icons, your webcam.
      await page.goto("/r/den?sample=busy");
      await showControls(page);
      await touchable(page, `${at}, seven shares`, "body", 30);
      await page.goto("/r/den?sample=one");
      await showControls(page);
      await touchable(page, `${at}, one share`);
      // The You menu.
      await page.getByRole("button", { name: "You", exact: true }).tap();
      await touchable(page, `${at}, the You menu`, "[role=menu]", 4);
      // Both your shares live, with every note.
      await page.goto("/r/den?sample=crowd");
      await touchable(page, `${at}, your shares with their notes`, "aside", 30);
      // The empty stage, and the game's keys on it.
      await page.goto("/r/den?sample=quiet");
      await touchable(page, `${at}, no one sharing`);
      await stageOf(page).getByRole("button", { name: "Surprise me" }).tap();
      await expect(stageOf(page).getByRole("button", { name: "Close" })).toBeVisible();
      await touchable(page, `${at}, the game`, "main");
      await page.goto("/r/den?sample=none");
      await touchable(page, `${at}, shares to watch`);
    }
    // The rail, on a phone held sideways.
    await page.goto("/r/den?sample=busy");
    await page.getByRole("button", { name: "Hide the bar" }).tap();
    await touchable(page, "the rail", "aside", 7);
  });

  test("on a picture under 15rem wide, only Focus, Fullscreen and Stop, on one line; the sound comes with Focus", async ({ browser, baseURL }) => {
    const { owner, join } = await ownerInRoom(browser, baseURL);
    await join("Wanda", ["screen", "webcam"]);
    await join("Yago", ["screen"]);
    const stage = stageOf(owner);
    await stage.getByRole("button", { name: "Watch everything" }).tap();
    await expect(stage.getByRole("figure")).toHaveCount(3);
    await settled(owner);
    await showControls(owner);
    const wanda = stage.getByRole("figure").filter({ has: owner.getByRole("button", { name: "Focus Wanda’s screen" }) });
    expect((await wanda.locator(".picture").boundingBox())!.width).toBeLessThan(240);
    const drawn = wanda.locator(".controls :is(button, input):visible");
    await expect(drawn).toHaveCount(3);
    const tops = await drawn.evaluateAll((all) => all.map((one) => Math.round(one.getBoundingClientRect().y)));
    expect(new Set(tops).size).toBe(1);
    await touchable(owner, "two tiles side by side", "main", 9);

    await wanda.getByRole("button", { name: "Focus Wanda’s screen" }).tap();
    await showControls(owner);
    await expect(stage.getByRole("button", { name: "Mute Wanda’s screen" })).toBeVisible();
    await expect(stage.getByRole("slider", { name: "Volume of Wanda’s screen" })).toBeVisible();
    await expect(stage.getByRole("button", { name: "Hear only Wanda’s screen" })).toBeVisible();
    await touchable(owner, "the focused share, with sound", "main", 8);

    // What a press of Share screen asks first, in the bar.
    await inBar(owner).getByRole("button", { name: "Share screen" }).tap();
    await touchable(owner, "the notice", "[role=dialog]", 2);
  });
});

test.describe("where the browser cannot capture a screen", () => {
  test.use(PHONE);

  test("Share screen is offered nowhere, S does nothing, and Share webcam is the filled button", async ({ browser, baseURL }) => {
    const { owner } = await ownerInRoom(browser, baseURL, { before: NO_CAPTURE });
    const none = () => expect(owner.getByRole("button", { name: /Share screen|Screen live/ })).toHaveCount(0);
    const filled = (page: Page) => page.locator("#share-webcam").evaluate(IN_PAGE.filled);
    await none();
    await expect(stageOf(owner).getByText("Share your webcam, and whoever is here can watch it.")).toBeVisible();
    expect(await filled(owner)).toBe(true);
    await owner.keyboard.press("s");
    await owner.evaluate(FRAMES);
    await expect(owner.getByRole("dialog")).toHaveCount(0);

    // The rail, on the phone turned sideways, and Portuguese.
    await owner.setViewportSize(SIDEWAYS);
    await owner.getByRole("button", { name: "Hide the bar" }).tap();
    await none();
    expect(await filled(owner)).toBe(true);
    await owner.getByRole("button", { name: "Show the bar" }).tap();
    await owner.setViewportSize(UPRIGHT);

    // Your webcam live, no share button is left, and the stage offers none.
    await inBar(owner).getByRole("button", { name: "Share webcam" }).tap();
    await expect(owner.getByRole("button", { name: "Stop sharing your webcam" })).toBeVisible();
    await expect(owner.locator("#share-webcam")).toHaveCount(0);
    await none();
    await owner.getByRole("button", { name: "Stop sharing your webcam" }).tap();
    await expect(inBar(owner).getByRole("button", { name: "Share webcam" })).toBeVisible();

    const pt = await newPage(browser, baseURL, { ...PHONE, locale: "pt-BR" });
    await pt.addInitScript({ content: NO_CAPTURE });
    await pt.goto("/r/den?sample=quiet");
    await expect(pt.getByText("Compartilhe sua webcam para quem estiver aqui assistir.")).toBeVisible();
    await expect(pt.getByRole("button", { name: "Compartilhar tela" })).toHaveCount(0);

    // "You" says what the keys do, sharing a screen not among them.
    await owner.goto("/you");
    await expect(owner.getByRole("radiogroup", { name: "Keyboard shortcuts" })).toHaveAccessibleDescription("In a room, single keys hide or show the bar and open a surprise.");
    await pt.goto("/you?sample");
    await expect(pt.getByRole("radiogroup", { name: "Atalhos de teclado" })).toHaveAccessibleDescription("Em uma sala, teclas únicas ocultam ou mostram a barra e abrem uma surpresa.");
  });
});

test.describe("where the browser has no fullscreen for elements", () => {
  test.use(PHONE);

  test("the same button fills the window with the picture and leaves again, from the grid, a grid that has scrolled, and the focused share", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.addInitScript({ content: NO_FULLSCREEN });
    for (const viewport of [UPRIGHT, SIDEWAYS]) {
      await page.setViewportSize(viewport);
      await page.goto("/r/den?sample=busy");
      await settled(page);
      for (const [from, share] of [["the grid", "bia-screen"], ["a scrolled grid", "duda-screen"], ["the focused share", "edu-screen"]] as const) {
        const what = `${viewport.width}x${viewport.height}, ${from}`;
        const { tile, picture, shown } = controlsOf(page, share);
        await picture.scrollIntoViewIfNeeded();
        const show = async () => {
          const box = (await picture.boundingBox())!;
          await page.touchscreen.tap(box.x + 12, box.y + box.height - 12);
          await shown(true);
        };
        if (from === "the focused share") {
          await show();
          await tile.getByRole("button", { name: /^Focus / }).tap();
          await expect(stageOf(page).getByRole("list", { name: "Other shares" })).toBeVisible();
          await settled(page);
        }
        const was = await picture.boundingBox();
        const scrolled = await page.evaluate("[document.querySelector('main .area').scrollTop, scrollY]");
        for (const leave of ["the button", "Escape"]) {
          await show();
          await tile.getByRole("button", { name: /fullscreen$/ }).tap();
          expect(await picture.boundingBox(), what).toEqual({ x: 0, y: 0, ...viewport });
          // Nothing clips it or lies over it, and it is on the letterbox.
          expect(await picture.evaluate(IN_PAGE.onTop), what).toBe(true);
          await expect(tile.getByRole("button", { name: "Leave fullscreen" })).toHaveCount(1);
          if (leave === "Escape") await page.keyboard.press("Escape");
          else await tile.getByRole("button", { name: "Leave fullscreen" }).tap();
          expect(await picture.boundingBox(), `${what}, left by ${leave}`).toEqual(was);
          expect(await page.evaluate("[document.querySelector('main .area').scrollTop, scrollY]"), what).toEqual(scrolled);
          // At rest again before the next.
          await page.touchscreen.tap(was!.x + 12, was!.y + was!.height - 12);
          await shown(false);
        }
      }
    }
    expect(errors).toEqual([]);
  });
});

test("filling the window never restarts the picture, and the focus moving off it leaves", async ({ browser, baseURL }) => {
  const { owner, join } = await ownerInRoom(browser, baseURL, { before: `${PICTURES}${NO_FULLSCREEN}` });
  await join("Zeca");
  await stageOf(owner).getByRole("button", { name: "Watch Zeca, webcam" }).tap();
  const video = stageOf(owner).locator("video");
  await expect.poll(() => video.evaluate((one) => !(one as unknown as { paused: boolean }).paused)).toBe(true);
  await owner.evaluate(`(() => {
    window.kept = document.querySelector("main video");
    window.stopped = 0;
    for (const type of ["pause", "emptied", "loadstart"]) window.kept.addEventListener(type, () => window.stopped++);
  })()`);
  const fullscreen = stageOf(owner).getByRole("button", { name: /fullscreen$/i });
  const fills = () => stageOf(owner).locator(".picture").evaluate(IN_PAGE.fills);
  await stageOf(owner).locator(".picture").tap({ position: { x: 20, y: 150 } });
  await fullscreen.tap();
  expect(await fills()).toBe(true);
  // A tap on the picture alone does not leave.
  await owner.touchscreen.tap(100, 500);
  expect(await fills()).toBe(true);
  await inBar(owner).getByRole("button", { name: "Share webcam" }).focus();
  await expect.poll(fills).toBe(false);
  expect(await owner.evaluate("window.kept === document.querySelector('main video') && !window.kept.paused && window.stopped === 0")).toBe(true);
});

test("where a video keeps its volume at 1, at once or a moment later, there is no slider, and mute works", async ({ browser, baseURL }) => {
  // iPhones: older ones ignore a volume set, and from iOS 15 it reads back changed until the next tick.
  const STUCK = "Object.defineProperty(HTMLMediaElement.prototype, 'volume', { get: () => 1, set: () => {} });";
  const REVERTS = "{ const set = new WeakMap(); Object.defineProperty(HTMLMediaElement.prototype, 'volume', { get() { return set.get(this) ?? 1; }, set(to) { set.set(this, to); setTimeout(() => set.delete(this)); } }); }";
  const { owner, join } = await ownerInRoom(browser, baseURL, { before: STUCK });
  await join("Xavi", ["screen"]);
  await join("Ziza", ["screen"]);
  for (const volume of [STUCK, REVERTS]) {
    const page = volume === STUCK ? owner : await (async () => {
      const again = await owner.context().newPage();
      await again.addInitScript({ content: REVERTS });
      await again.goto(owner.url());
      return again;
    })();
    const stage = stageOf(page);
    await stage.getByRole("button", { name: "Watch everything" }).tap();
    await expect(stage.getByRole("figure")).toHaveCount(2);
    await showControls(page);
    await stage.getByRole("button", { name: "Focus Xavi’s screen" }).tap();
    await showControls(page);
    await expect(stage.getByRole("slider")).toHaveCount(0);
    await expect(stage.getByRole("button", { name: "Hear only Xavi’s screen" })).toBeVisible();
    await stage.getByRole("button", { name: "Mute Xavi’s screen" }).tap();
    await expect(stage.getByRole("button", { name: "Unmute Xavi’s screen" })).toBeVisible();
  }
});

/** A stand-in for the browser's wake lock, which lets go of it by itself while the page is hidden, as the real one does. */
const WAKE_LOCK = `
  window.wake = { asked: 0, held: 0 };
  let shown = "visible";
  const locks = new Set();
  Object.defineProperty(Document.prototype, "visibilityState", { get: () => shown });
  Object.defineProperty(Document.prototype, "hidden", { get: () => shown === "hidden" });
  window.show = (value) => {
    shown = value ? "visible" : "hidden";
    if (!value) for (const lock of [...locks]) void lock.release();
    document.dispatchEvent(new Event("visibilitychange"));
  };
  Object.defineProperty(Navigator.prototype, "wakeLock", { get: () => ({
    request: async () => {
      window.wake.asked++;
      if (window.refuse) throw new DOMException("Not now", "NotAllowedError");
      const lock = Object.assign(new EventTarget(), { released: false, release: async () => { if (lock.released) return; lock.released = true; locks.delete(lock); window.wake.held--; } });
      locks.add(lock);
      window.wake.held++;
      return lock;
    },
  }) });`;

test("the screen stays on while this tab watches or sends a share, asked again on return, and never with a mouse", async ({ browser, baseURL }) => {
  const errors: string[] = [];
  const { owner, join } = await ownerInRoom(browser, baseURL, { before: WAKE_LOCK });
  owner.on("pageerror", (error) => errors.push(error.message));
  const wake = (page: Page) => expect.poll(() => page.evaluate("JSON.stringify(window.wake)"));
  await join("Yuri");
  await wake(owner).toBe('{"asked":0,"held":0}');
  const nothing = here(owner).getByRole("button", { name: "Watch nothing" });
  // Watching.
  await stageOf(owner).getByRole("button", { name: "Watch Yuri, webcam" }).tap();
  await wake(owner).toBe('{"asked":1,"held":1}');
  await owner.evaluate("window.show(false)");
  await wake(owner).toBe('{"asked":1,"held":0}');
  await owner.evaluate("window.show(true)");
  await wake(owner).toBe('{"asked":2,"held":1}');
  // Sending too asks for no second one, and keeps it once the watch is over.
  await inBar(owner).getByRole("button", { name: "Share webcam" }).tap();
  await expect(owner.getByRole("button", { name: "Stop sharing your webcam" })).toBeVisible();
  await nothing.tap();
  await wake(owner).toBe('{"asked":2,"held":1}');
  await owner.getByRole("button", { name: "Stop sharing your webcam" }).tap();
  await wake(owner).toBe('{"asked":2,"held":0}');
  await owner.evaluate("window.show(false), window.show(true)");
  await wake(owner).toBe('{"asked":2,"held":0}');
  // A refusal is let be.
  await owner.evaluate("window.refuse = true");
  await stageOf(owner).getByRole("button", { name: "Watch Yuri, webcam" }).tap();
  await wake(owner).toBe('{"asked":3,"held":0}');
  expect(errors).toEqual([]);

  // With a mouse, a monitor sleeps as it always did.
  const desk = await owner.context().browser()!.newContext({ baseURL, storageState: await owner.context().storageState() });
  opened.push(desk);
  const mouse = await desk.newPage();
  await mouse.addInitScript({ content: WAKE_LOCK });
  await mouse.goto(owner.url());
  await stageOf(mouse).getByRole("button", { name: "Watch Yuri, webcam" }).click();
  await expect(stageOf(mouse).getByRole("figure")).toHaveCount(1);
  await mouse.evaluate("window.show(false), window.show(true)");
  await wake(mouse).toBe('{"asked":0,"held":0}');
});
