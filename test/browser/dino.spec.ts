import { expect, test, type Browser, type BrowserContext, type Page } from "@playwright/test";
import type { CreateInviteAnswer } from "../../src/shared/api.ts";
import { boardCovers, endRun, flashed, flashesOf, inBar, leave, SETUP_SECRET, watchFlashes } from "./app.ts";

// The dino game on the empty stage: what opens and closes it, what a share going live does to
// a run, and its night. The game itself is Chromium's (`src/app/lib/dino/chromium`), and only
// what graeae changed in it is covered, and the room's leaderboard, which the end of a run shows.
// Journeys share one instance, and so its leaderboard; these name their members Iggy, Jonah,
// Lena, Mirko and Oscar, whom no other journey uses.

/** What the journeys read and set in the running game, which the fake-media build leaves on the window. */
interface Game {
  playing: boolean;
  crashed: boolean;
  inverted: boolean;
  activated: boolean;
  playingIntro: boolean;
  distanceRan: number;
  checkForCollision: () => unknown;
}

const opened: BrowserContext[] = [];

test.afterEach(async () => {
  await leave(opened);
});

async function newBrowser(browser: Browser, baseURL: string | undefined): Promise<BrowserContext> {
  const context = await browser.newContext({ baseURL });
  opened.push(context);
  return context;
}

async function ownerInRoom(browser: Browser, baseURL: string | undefined) {
  const context = await newBrowser(browser, baseURL);
  const owner = await context.newPage();
  await owner.goto(`/setup#${SETUP_SECRET}`);
  await expect(surprise(owner)).toBeVisible();

  async function join(name: string): Promise<Page> {
    const made = await context.request.post("/api/owner/invites", { data: { name } });
    expect(made.status(), "the invite was refused").toBe(200);
    const { invite } = (await made.json()) as CreateInviteAnswer;
    const page = await (await newBrowser(browser, baseURL)).newPage();
    await page.goto(`/invite/${invite.code}`);
    await page.getByRole("button", { name: `Join as ${name}` }).click();
    await expect(page.getByRole("link", { name: `${name} · you` })).toBeVisible();
    return page;
  }

  return { owner, join };
}

const stageOf = (page: Page) => page.getByRole("main", { name: "Stage" });
const surprise = (page: Page) => stageOf(page).getByRole("button", { name: "Surprise me" });
const gameOf = (page: Page) => stageOf(page).getByRole("img", { name: "Dinosaur game" });

/** The leaderboard on `page`'s stage, which only the end of a run shows. */
const boardOf = (page: Page) => stageOf(page).getByRole("region", { name: "Leaderboard" });
const lineOf = (page: Page, name: string) => boardOf(page).getByRole("listitem").filter({ hasText: name });
/** What a screen reader hears at the end of a run. */
const heard = (page: Page) => stageOf(page).getByRole("status").filter({ hasText: "Game over" });
/** The points the game itself shows. */
const digits = (page: Page) => page.evaluate<number>("Number(globalThis.__dino.distanceMeter.digits.join(''))");

const read = <K extends keyof Game>(page: Page, what: K) =>
  page.evaluate((what) => (globalThis as unknown as { __dino: Game }).__dino[what], what) as Promise<Game[K]>;

const jumping = (page: Page) => page.evaluate<boolean>("globalThis.__dino.tRex.jumping");

/** How many times the page has asked for the game's code. */
const scripts = (page: Page) =>
  page.evaluate(() => performance.getEntriesByType("resource").filter((one) => /StageGame.*\.js/.test(one.name)).length);

/** The first run is past its opening, so nothing ahead has been met yet. */
async function running(page: Page) {
  await expect(gameOf(page)).toBeVisible();
  await expect.poll(async () => (await read(page, "activated")) && !(await read(page, "playingIntro"))).toBe(true);
  expect(await read(page, "playing")).toBe(true);
}

/** Lets the dinosaur run through whatever comes, or into the next thing. */
const untouchable = (page: Page, on: boolean) =>
  page.evaluate((on) => {
    const game = (globalThis as unknown as { __dino: Partial<Game> }).__dino;
    if (on) game.checkForCollision = () => null;
    else delete game.checkForCollision;
  }, on);

/** Ends the run now, as running into something does. */
const crash = async (page: Page) => {
  await page.evaluate(() => {
    const game = (globalThis as unknown as { __dino: { gameOver: () => void } & Game }).__dino;
    game.gameOver();
  });
  await expect.poll(() => read(page, "crashed")).toBe(true);
};

test("Space or its row opens the dino game, Escape or Close closes it, and a control keeps its own Space", async ({ browser, baseURL }) => {
  const { owner } = await ownerInRoom(browser, baseURL);
  await expect(surprise(owner)).toHaveAttribute("aria-keyshortcuts", "Space");
  await expect(surprise(owner).locator("kbd")).toHaveText("Space");

  // Its code is not on the page until it is asked for, and its licence comes with it.
  expect(await scripts(owner)).toBe(0);
  await owner.keyboard.press("Space");
  await running(owner);
  expect(await scripts(owner)).toBe(1);
  await expect(surprise(owner)).toHaveCount(0);
  const licence = await owner.locator("[data-licence]").getAttribute("data-licence");
  const notice = await owner.request.get(licence!);
  expect(notice.ok()).toBe(true);
  expect(await notice.text()).toContain("The Chromium Authors");

  await owner.keyboard.press("Escape");
  await expect(gameOf(owner)).toHaveCount(0);
  await expect(surprise(owner)).toBeVisible();

  // The row, from the keyboard: Space presses it, the game's own Space is a jump, and the focus
  // comes back to it.
  await surprise(owner).focus();
  await owner.keyboard.press("Space");
  await running(owner);
  await untouchable(owner, true);
  expect(await jumping(owner)).toBe(false);
  await owner.keyboard.down("Space");
  expect(await jumping(owner)).toBe(true);
  await owner.keyboard.up("Space");
  await owner.keyboard.press("Escape");
  await expect(surprise(owner)).toBeFocused();

  // By click, and closed by click.
  await surprise(owner).click();
  await running(owner);
  await stageOf(owner).getByRole("button", { name: "Close" }).click();
  await expect(gameOf(owner)).toHaveCount(0);

  // A Space on another control is that control's.
  await owner.getByRole("button", { name: "Hide the bar" }).focus();
  await owner.keyboard.press("Space");
  await expect(owner.getByRole("button", { name: "Show the bar" })).toBeVisible();
  await expect(gameOf(owner)).toHaveCount(0);
  await owner.getByRole("button", { name: "Show the bar" }).click();
});

test("with the keyboard shortcuts off, the row has no key and Space does nothing, but a click still opens it", async ({ browser, baseURL }) => {
  const { owner } = await ownerInRoom(browser, baseURL);
  await owner.evaluate(() => localStorage.setItem("graeae:shortcuts", "off"));
  await owner.reload();
  await expect(surprise(owner)).toBeVisible();
  await expect(surprise(owner)).not.toHaveAttribute("aria-keyshortcuts");
  await expect(surprise(owner).locator("kbd")).toHaveCount(0);
  await owner.keyboard.press("Space");
  // Nor is its code asked for, which is where opening it starts.
  await owner.evaluate("new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)))");
  expect(await scripts(owner)).toBe(0);
  await surprise(owner).click();
  await running(owner);
  await owner.keyboard.press("Escape");
  await expect(surprise(owner)).toBeVisible();
});

test("a share going live leaves the run alone and is offered once it is over; watching it closes the game", async ({ browser, baseURL }) => {
  const { owner, join } = await ownerInRoom(browser, baseURL);
  const iggy = await join("Iggy");
  await owner.keyboard.press("Space");
  await running(owner);
  await untouchable(owner, true);

  await inBar(iggy).getByRole("button", { name: "Share webcam" }).click();
  const inBarOfOwner = owner.getByRole("region", { name: "Here" }).getByRole("button", { name: "Watch Iggy’s webcam" });
  await expect(inBarOfOwner).toBeVisible();
  const offered = stageOf(owner).getByRole("button", { name: "Watch Iggy, webcam" });
  expect(await read(owner, "playing")).toBe(true);
  await expect(offered).toHaveCount(0);

  await untouchable(owner, false);
  const before = (await gameOf(owner).boundingBox())!;
  await crash(owner);
  await expect(offered).toBeVisible();
  expect((await gameOf(owner).boundingBox())!.y, "the game stays where it was").toBeCloseTo(before.y, 0);
  // The leaderboard is over the game, clear of the offer under it, on a narrower stage too; on
  // one too short for both, held sideways as a phone is, the offer alone shows.
  const size = owner.viewportSize()!;
  await expect(boardOf(owner)).toBeVisible();
  const clear = () => expect(async () => expect(await boardCovers(owner)).toEqual([])).toPass({ timeout: 3_000 });
  await clear();
  await owner.setViewportSize({ width: 1024, height: 700 });
  await clear();
  const small = (await gameOf(owner).boundingBox())!;
  await owner.setViewportSize({ width: 750, height: 342 });
  await expect(boardOf(owner)).toHaveCount(0);
  await expect(offered).toBeVisible();
  // Where the offer does not fit under the game, the game gives way upwards, all of the offer
  // still shows, and the leaderboard goes before the game would cover it.
  for (const height of [620, 600, 580]) {
    await owner.setViewportSize({ width: 1280, height });
    await expect(async () => expect(await boardCovers(owner), `at 1280x${height}`).toEqual([])).toPass({ timeout: 3_000 });
  }
  await owner.setViewportSize({ width: 1280, height: 560 });
  await expect(stageOf(owner).getByRole("button", { name: "Watch everything" })).toBeInViewport({ ratio: 1 });
  await expect(boardOf(owner)).toHaveCount(0);
  await owner.setViewportSize(size);

  // Space plays again, and the offer goes for as long as the run lasts.
  await expect(async () => {
    await owner.keyboard.press("Space");
    expect(await read(owner, "crashed")).toBe(false);
  }).toPass();
  await expect(offered).toHaveCount(0);
  await owner.setViewportSize({ width: 1024, height: 700 });
  expect((await gameOf(owner).boundingBox())!.y, "the game stays where it was at 1024x700").toBeCloseTo(small.y, 0);
  await owner.setViewportSize(size);
  await crash(owner);
  await offered.click();
  await expect(gameOf(owner)).toHaveCount(0);
  await expect(stageOf(owner).getByRole("img", { name: "Iggy’s webcam, with no picture" })).toBeVisible();

  // Once the stage is empty again it offers the share, not the game, and Space opens nothing.
  await owner.getByRole("button", { name: "Watch nothing" }).click();
  await expect(offered).toBeVisible();
  await expect(gameOf(owner)).toHaveCount(0);
  await expect(surprise(owner)).toHaveCount(0);
  await owner.keyboard.press("Space");
  await owner.evaluate("new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)))");
  await expect(gameOf(owner)).toHaveCount(0);
});

test("the end of a run shows the room's leaderboard: each member's best, and a new one at once", async ({ browser, baseURL }) => {
  const { join } = await ownerInRoom(browser, baseURL);
  const lena = await join("Lena");
  const mirko = await join("Mirko");
  for (const page of [lena, mirko]) {
    await page.keyboard.press("Space");
    await running(page);
    await untouchable(page, true);
    await watchFlashes(page);
  }
  await expect(boardOf(lena)).toBeHidden();
  const before = (await gameOf(lena).boundingBox())!;

  // Lena's first run here is a new best. Mirko is still running, and sees no leaderboard.
  await endRun(lena, 512);
  await expect(lineOf(lena, "Lena")).toHaveText(/^\s*\d+(st|nd|rd|th)\s*Lena\s*· you\s*512$/);
  await flashed(lena, 3);
  await expect(heard(lena)).toHaveText(/^Game over\. 512\u00A0points, your new best in this room\. Your place on the leaderboard: \d+ of \d+\.$/);
  expect((await gameOf(lena).boundingBox())!.y, "the game stays where it was").toBe(before.y);
  expect(await read(mirko, "playing")).toBe(true);
  await expect(boardOf(mirko)).toBeHidden();

  // Mirko's run passes hers: his line goes over hers on both tabs, and hers does not flash again.
  await endRun(mirko, 900);
  await expect(lineOf(mirko, "Mirko")).toHaveText(/· you\s*900$/);
  await flashed(mirko, 3);
  const order = async (page: Page) => (await boardOf(page).getByRole("listitem").allTextContents()).flatMap((line) => /Lena|Mirko/.exec(line) ?? []);
  for (const page of [lena, mirko]) await expect.poll(() => order(page)).toEqual(["Mirko", "Lena"]);
  await expect(lineOf(lena, "Mirko")).toHaveText(/^\s*\d+(st|nd|rd|th)\s*Mirko\s*900$/);
  await flashed(lena, 3);

  // Lena's next run takes the leaderboard away, the game where it was. It is not her best, so
  // her line keeps the one before.
  await expect(async () => {
    await lena.keyboard.press("Enter");
    expect(await read(lena, "crashed")).toBe(false);
  }).toPass();
  await expect(boardOf(lena)).toBeHidden();
  expect((await gameOf(lena).boundingBox())!.y).toBe(before.y);
  await endRun(lena, 1);
  await expect(lineOf(lena, "Lena")).toHaveText(/^\s*\d+(st|nd|rd|th)\s*Lena\s*· you\s*512$/);
  await flashed(lena, 3);
  await expect(heard(lena)).toHaveText(/^Game over\. 1\u00A0point\. Your best in this room is 512\. Your place on the leaderboard: \d+ of \d+\.$/);

  // A run that ends in a frame of its own, as a player's does, counts the points on the screen.
  await expect(async () => {
    await mirko.keyboard.press("Enter");
    expect(await read(mirko, "crashed")).toBe(false);
  }).toPass();
  await untouchable(mirko, false);
  await mirko.evaluate("globalThis.__dino.distanceRan = 1234.4 / 0.025");
  await expect.poll(() => read(mirko, "crashed"), { timeout: 15_000 }).toBe(true);
  const shown = await digits(mirko);
  expect(shown).toBeGreaterThan(1234);
  await expect(lineOf(mirko, "Mirko")).toHaveText(new RegExp(`· you\\s*${shown}$`));
  await expect(lineOf(lena, "Mirko")).toHaveText(new RegExp(`Mirko\\s*${shown}$`));
});

test("a line that another's passes does not flash again, be its flash over or not", async ({ browser, baseURL }) => {
  const { owner, join } = await ownerInRoom(browser, baseURL);
  const oscar = await join("Oscar");
  await watchFlashes(oscar);
  for (const page of [owner, oscar]) await page.keyboard.press("Space");
  const again = async (page: Page) => {
    await expect(async () => {
      await page.keyboard.press("Enter");
      expect(await read(page, "crashed")).toBe(false);
    }).toPass();
  };
  const first = (name: string) => expect(boardOf(oscar).getByRole("listitem").first()).toContainText(name);

  // Next to each other at the top, so that a pass swaps the two.
  await endRun(owner, 3000);
  await endRun(oscar, 4000);
  await first("Oscar");
  await flashed(oscar, 3);
  await again(owner);
  await endRun(owner, 5000);
  await first("Owner");
  await flashed(oscar, 3);

  for (const page of [owner, oscar]) await again(page);
  await watchFlashes(oscar);
  await endRun(oscar, 6000);
  await expect.poll(async () => (await flashesOf(oscar)).length).toBeGreaterThan(0);
  await endRun(owner, 7000);
  await first("Owner");
  expect((await flashesOf(oscar)).length, "the pass came before it was over").toBeLessThan(3);
  await oscar.waitForTimeout(2_000);
  expect((await flashesOf(oscar)).length).toBeLessThanOrEqual(3);
});

/** Opens the dino game in the quiet den's sample `variant`, does `during` in its first run and ends it with `score`. */
async function sampleOver(page: Page, variant: string, score: number, during = async () => {}) {
  await page.goto(`/r/den?sample=${variant}`);
  await expect(surprise(page)).toBeVisible();
  await page.keyboard.press("Space");
  await running(page);
  await untouchable(page, true);
  await expect(boardOf(page)).toBeHidden();
  await during();
  await endRun(page, score);
  await expect(boardOf(page)).toBeVisible();
}

test("one to four members make one column over the game, five to eight a second, and yours is the last line from the ninth on", async ({ page }) => {
  // The shorter window has no room to spare, so whatever the leaderboard took would move the game.
  const sizes = [{ width: 1280, height: 580 }, { width: 1024, height: 700 }, { width: 1366, height: 768 }];
  const places = async () => {
    const found: number[] = [];
    for (const size of sizes) {
      await page.setViewportSize(size);
      await page.evaluate("new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)))");
      const y = (await gameOf(page).boundingBox())!.y;
      // Where it was before there was a leaderboard: over it, two fifths of the height it leaves.
      const usual = await page.evaluate<number>(`(() => {
        const [stage, game] = ["main .empty", "[data-licence]"].map((one) => document.querySelector(one).getBoundingClientRect());
        return stage.top + 4 + (stage.height - 8 - game.height) * 0.4;
      })()`);
      expect(y, `the game's place at ${size.width}x${size.height}`).toBeCloseTo(usual, 0);
      found.push(y);
      if (await boardOf(page).isVisible()) expect(await boardCovers(page), `at ${size.width}x${size.height}`).toEqual([]);
    }
    return found;
  };
  for (const [variant, score, columns, yours] of [
    ["quiet-eight", 61, [4, 4], /^\s*8th\s*Marta\s*· you\s*96$/],
    ["quiet-first", 842, [1], /^\s*1st\s*Marta\s*· you\s*842$/],
    ["quiet-four", 3187, [4], /^\s*3rd\s*Marta\s*· you\s*3187$/],
    ["quiet", 1300, [4, 2], /^\s*5th\s*Marta\s*· you\s*1300$/],
    ["quiet-crowd", 612, [4, 4], /^\s*20th\s*Marta\s*· you\s*612$/],
  ] as const) {
    let during: number[] = [];
    await sampleOver(page, variant, score, async () => void (during = await places()));
    expect(await places(), `${variant}: the game stays where it was`).toEqual(during);
    const boxes = await Promise.all((await boardOf(page).getByRole("listitem").all()).map(async (line) => (await line.boundingBox())!));
    const starts = [...new Set(boxes.map((box) => box.x))];
    expect(starts.map((x) => boxes.filter((box) => box.x === x).length), variant).toEqual(columns);
    // Read down, then across; a line every 28px, the last 28px over the game.
    const rows = columns[0]!;
    boxes.forEach((box, i) => expect(box.y - boxes[0]!.y, variant).toBeCloseTo((i % rows) * 28, 0));
    const game = (await gameOf(page).boundingBox())!;
    expect(game.y - (boxes[rows - 1]!.y + 28), variant).toBeCloseTo(28, 0);
    // Centred over it, the arrow apart.
    const middle = (boxes[0]!.x + boxes.at(-1)!.x + boxes.at(-1)!.width) / 2;
    const stage = (await stageOf(page).boundingBox())!;
    expect(middle, variant).toBeCloseTo(stage.x + stage.width / 2, 0);
    await expect(lineOf(page, "Marta")).toHaveText(yours);
  }
});

test("a new best flashes three times, twice a second, once a run, and not at all under reduced motion", async ({ page }) => {
  const watch = () => watchFlashes(page);
  await sampleOver(page, "quiet", 3187, watch);
  await flashed(page, 3);
  const [first, second, third] = await flashesOf(page);
  for (const apart of [second! - first!, third! - second!]) expect(apart, "never more than three a second").toBeGreaterThan(400);

  // Not as the window goes to a size with no room for the leaderboard and back.
  const size = page.viewportSize()!;
  await page.setViewportSize({ width: 1366, height: 400 });
  await expect(boardOf(page)).toHaveCount(0);
  await page.setViewportSize(size);
  await expect(boardOf(page)).toBeVisible();
  await flashed(page, 3);
  // Nor as reduced motion comes and goes.
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.waitForTimeout(100);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await flashed(page, 3);

  await page.emulateMedia({ reducedMotion: "reduce" });
  await sampleOver(page, "quiet", 3187, watch);
  await expect(lineOf(page, "Marta")).toHaveCSS("opacity", "1");
  await flashed(page, 0);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await flashed(page, 0);
});

/** In a picture of your line: how many colours it has, and how many pixels long the runs of the letters' own are, along the rows and down the columns. */
const runsIn = (page: Page, shot: Buffer) =>
  page.evaluate<{ colours: number; runs: number[] }>(`(async () => {
    const image = new Image();
    image.src = "data:image/png;base64,${shot.toString("base64")}";
    await image.decode();
    const { width, height } = image;
    const context = Object.assign(document.createElement("canvas"), { width, height }).getContext("2d");
    context.drawImage(image, 0, 0);
    const pixels = new Uint32Array(context.getImageData(0, 0, width, height).data.buffer);
    const [r, g, b] = getComputedStyle(document.querySelector("main .yours")).color.match(/\\d+/g).map(Number);
    const own = ((255 << 24) | (b << 16) | (g << 8) | r) >>> 0;
    const runs = new Set();
    const walk = (lines, length, at) => {
      for (let line = 0; line < lines; line++)
        for (let i = 0, run = 0; i <= length; i++) {
          if (i < length && pixels[at(line, i)] === own) run++;
          else if (run) runs.add(run), run = 0;
        }
    };
    walk(height, width, (y, x) => y * width + x);
    walk(width, height, (x, y) => y * width + x);
    return { colours: new Set(pixels).size, runs: [...runs] };
  })()`);

// In a Chromium of its own, on a screen as dense as that: Playwright's `deviceScaleFactor` puts
// boxes on whole pixels of the page and only then scales them, which no real screen does.
for (const density of [1, 1.25, 1.5, 1.75]) {
  test(`on a screen of ${density}x every cell of the lettering is as large as the others, with no blur`, async ({ playwright, baseURL }) => {
    const dense = await playwright.chromium.launch({
      executablePath: process.env.GRAEAE_CHROMIUM || undefined,
      args: [`--force-device-scale-factor=${density}`, "--window-size=1500,800"],
    });
    try {
      const page = await (await dense.newContext({ baseURL, viewport: null, locale: "en-US" })).newPage();
      await sampleOver(page, "quiet-eight", 3187);
      expect(await page.evaluate("devicePixelRatio")).toBe(density);
      const line = lineOf(page, "Marta");
      await expect(line).toHaveCSS("opacity", "1");
      await page.evaluate("Promise.all(document.querySelector('main .yours').getAnimations().map((one) => one.finished)).then(() => undefined)");
      const cell = Math.round(2 * density);
      expect((await line.locator("path").last().boundingBox())!.height * density).toBeCloseTo(7 * cell, 0);
      expect((await line.boundingBox())!.height, "a line has room for the marks").toBeCloseTo(Math.max(28, (13 * cell) / density), 1);
      // Wherever between two of the screen's pixels it starts: a centred line is often half way.
      const at = async () => (await line.boundingBox())!.x * density;
      const start = await at();
      for (const part of [0, 0.25, 0.48, 0.5, 0.52, 0.75]) {
        const by = (Math.ceil(start) + part - start) / density;
        await boardOf(page).evaluate((board, by) => {
          board.style.position = "relative";
          board.style.left = board.style.top = `${by}px`;
        }, by);
        const off = (await at()) - Math.ceil(start) - part;
        expect(Math.abs(off), "it is where it was put").toBeLessThan(0.04);
        // With room around it, so that no letter is cut by the picture's edge.
        const box = (await line.boundingBox())!;
        const clip = { x: Math.floor(box.x) - 4, y: Math.floor(box.y), width: Math.ceil(box.width) + 8, height: Math.ceil(box.height) };
        const { colours, runs } = await runsIn(page, await page.screenshot({ clip }));
        expect(colours, "the stage, the letters and the dots, and nothing between them").toBe(3);
        expect(runs.length).toBeGreaterThan(3);
        expect(runs.filter((run) => run % cell), `${part} of a pixel in`).toEqual([]);
      }
    } finally {
      await dense.close();
    }
  });
}

test("a name cut short on the leaderboard opens whole, for the pointer and the keyboard, and the game keeps its Space", async ({ page }) => {
  await sampleOver(page, "quiet-long", 10432);
  const name = "AlexandrinaVasconcelosCavalcantiNogueira";
  const tip = (text: string) => page.locator('[data-slot="tooltip-content"]').filter({ hasText: text });
  await lineOf(page, name).locator(".name").hover();
  await expect(tip(name)).toBeVisible();
  await page.mouse.move(0, 0);
  await expect(tip(name)).toHaveCount(0);

  // The keyboard goes from Close to the two names that are cut.
  await stageOf(page).getByRole("button", { name: "Close" }).focus();
  await page.keyboard.press("Tab");
  await expect(tip(name)).toBeVisible();
  await page.keyboard.press("Tab");
  await expect(tip("Constança")).toBeVisible();
  await expect(async () => {
    await page.keyboard.press("Space");
    expect(await read(page, "crashed")).toBe(false);
  }).toPass();
  await expect(boardOf(page)).toBeHidden();
  await expect(tip("Constança")).toHaveCount(0);
});

test("a name the lettering cannot draw is written whole on its line, or cut to it, with the dots after it", async ({ page }) => {
  await sampleOver(page, "quiet-scripts", 96);
  // Drawn: nothing is written. Written: in the app's own face, as it was typed.
  for (const name of ["Çağrı Şen", "Nguyễn Tuấn", "Marta"]) await expect(lineOf(page, name).locator(".written")).toHaveCount(0);
  for (const name of ["Владимир", "محمد عبد الرحمن الشريف", "山田太郎", "Zé 🦖"]) await expect(lineOf(page, name).locator(".written")).toHaveText(name);
  for (const line of await boardOf(page).getByRole("listitem").all()) {
    const { height, clear } = await line.evaluate((line) => {
      const written = line.querySelector(".written");
      const dots = line.querySelector(".dots")!.getBoundingClientRect();
      return { height: line.getBoundingClientRect().height, clear: !written || (written.getBoundingClientRect().right <= dots.left && dots.width > 0) };
    });
    expect(height).toBe(28);
    expect(clear, "the dots start after the name").toBe(true);
  }
  const long = "Александра Константинопольская-Мира";
  await lineOf(page, long).locator(".name").hover();
  await expect(page.locator('[data-slot="tooltip-content"]').filter({ hasText: long })).toBeVisible();
  expect(await boardCovers(page)).toEqual([]);
});

test("a share pressed in the bar mid-run closes the game at once", async ({ browser, baseURL }) => {
  const { owner, join } = await ownerInRoom(browser, baseURL);
  const jonah = await join("Jonah");
  await owner.keyboard.press("Space");
  await running(owner);
  await untouchable(owner, true);
  await inBar(jonah).getByRole("button", { name: "Share webcam" }).click();
  await owner.getByRole("region", { name: "Here" }).getByRole("button", { name: "Watch Jonah’s webcam" }).click();
  await expect(gameOf(owner)).toHaveCount(0);
  await expect(stageOf(owner).getByRole("img", { name: "Jonah’s webcam, with no picture" })).toBeVisible();
});

test("the game waits under an overlay, its night turns the stage alone, and its high score is kept", async ({ browser, baseURL }) => {
  const { owner } = await ownerInRoom(browser, baseURL);
  await owner.keyboard.press("Space");
  await running(owner);
  await untouchable(owner, true);

  // "You" over the room: the game stands still, takes no key, and its Escape closes only "You".
  await owner.getByRole("link", { name: /· you$/ }).click();
  await expect(owner.getByRole("heading", { name: "You", exact: true })).toBeVisible();
  await expect.poll(() => read(owner, "playing")).toBe(false);
  const stood = await read(owner, "distanceRan");
  await owner.keyboard.press("ArrowUp");
  expect(await read(owner, "distanceRan")).toBe(stood);
  await owner.keyboard.press("Escape");
  await expect(owner.getByRole("heading", { name: "You", exact: true })).toHaveCount(0);
  await expect(gameOf(owner)).toBeVisible();
  await expect.poll(() => read(owner, "playing")).toBe(true);
  // The keys are the game's again, though "You" gave the focus back to its link.
  await expect(stageOf(owner)).toBeFocused();

  // The same under the You menu, and while the screen notice asks: Escape closes each alone.
  const menu = owner.getByRole("menu");
  await owner.getByRole("button", { name: "You", exact: true }).click();
  await expect(menu).toBeVisible();
  await expect.poll(() => read(owner, "playing")).toBe(false);
  await owner.keyboard.press("Escape");
  await expect(menu).toHaveCount(0);
  await expect.poll(() => read(owner, "playing")).toBe(true);
  await expect(stageOf(owner)).toBeFocused();
  await owner.keyboard.press("s");
  const asks = owner.getByRole("dialog", { name: "Before you pick" });
  await expect(asks).toBeVisible();
  await expect.poll(() => read(owner, "playing")).toBe(false);
  await owner.keyboard.press("Escape");
  await expect(asks).toHaveCount(0);
  await expect(gameOf(owner)).toBeVisible();
  await expect.poll(() => read(owner, "playing")).toBe(true);

  // And while the tab is away.
  const away = (type: "blur" | "focus") => owner.evaluate(`window.dispatchEvent(new Event("${type}"))`);
  await away("blur");
  expect(await read(owner, "playing")).toBe(false);
  await away("focus");
  expect(await read(owner, "playing")).toBe(true);

  // Night comes at 700 points, on the stage alone.
  const [day, ground] = ["rgb(17, 17, 19)", "rgb(11, 11, 12)"];
  await expect(stageOf(owner)).toHaveCSS("background-color", day);
  await owner.evaluate(() => {
    (globalThis as unknown as { __dino: Game }).__dino.distanceRan = 695 / 0.025;
  });
  await expect.poll(() => read(owner, "inverted")).toBe(true);
  await expect(stageOf(owner)).toHaveCSS("background-color", "rgb(255, 255, 255)");
  await expect(owner.locator("body")).toHaveCSS("background-color", ground);

  await untouchable(owner, false);
  await crash(owner);
  const kept = Number(await owner.evaluate(() => localStorage.getItem("graeae:dino")));
  expect(kept).toBeGreaterThanOrEqual(695 / 0.025);

  // A higher one, kept by another tab since this game was opened, is not lost to a lower.
  await owner.evaluate((best) => localStorage.setItem("graeae:dino", String(best)), kept * 2);
  await owner.keyboard.press("Enter");
  await owner.evaluate((score) => ((globalThis as unknown as { __dino: Game }).__dino.distanceRan = score), kept + 1000);
  await crash(owner);
  expect(await owner.evaluate(() => localStorage.getItem("graeae:dino"))).toBe(String(kept * 2));

  // Closed at night, the stage is its own again, and the next game knows the score.
  await owner.keyboard.press("Escape");
  await expect(stageOf(owner)).toHaveCSS("background-color", day);
  await owner.reload();
  await expect(surprise(owner)).toBeVisible();
  await owner.keyboard.press("Space");
  await running(owner);
  expect(await owner.evaluate(() => (globalThis as unknown as { __dino: { highestScore: number } }).__dino.highestScore)).toBe(kept * 2);
});

test("a game whose code does not load says so, and the choices stay", async ({ browser, baseURL }) => {
  const { owner } = await ownerInRoom(browser, baseURL);
  await owner.route(/StageGame.*\.js/, (route) => route.abort());
  await owner.keyboard.press("Space");
  await expect(stageOf(owner).getByText("Couldn’t load it. Reload the page to try again.")).toBeVisible();
  await expect(surprise(owner)).toBeVisible();
});

/** How many times the game updates in 10 frames of the screen. */
const updates = (page: Page) =>
  page.evaluate<number>(`(async () => {
    const { tRex } = globalThis.__dino;
    let calls = 0;
    const update = tRex.update;
    tRex.update = function (...args) { calls++; return update.apply(this, args); };
    for (let i = 0; i < 10; i++) await new Promise((done) => requestAnimationFrame(done));
    delete tRex.update;
    return calls;
  })()`);

function expectAbout(count: number, expected: number) {
  expect(count).toBeGreaterThanOrEqual(expected - 2);
  expect(count).toBeLessThanOrEqual(expected + 2);
}

test("the first run speeds up twice as fast as the next, as in Chrome, and a game closed in its first jump leaves nothing running", async ({ browser, baseURL }) => {
  const { owner } = await ownerInRoom(browser, baseURL);
  // As in Firefox on a computer with no touch screen, where a run could not be started again.
  await owner.evaluate("delete globalThis.TouchEvent");
  await owner.keyboard.press("Space");
  await expect(gameOf(owner)).toBeVisible();
  // Paused in its first jump, it starts it again; coming back is heard twice, and counts once.
  await owner.evaluate(`for (const type of ["blur", "focus", "focus"]) window.dispatchEvent(new Event(type))`);
  await running(owner);
  // Two updates a frame, then one, give or take the frame it is read in.
  expectAbout(await updates(owner), 20);
  // Into the first thing that comes: the run ends in a frame of its own, as a player's does.
  await expect.poll(() => read(owner, "crashed"), { timeout: 15_000 }).toBe(true);
  await owner.keyboard.press("Enter");
  expect(await read(owner, "crashed")).toBe(false);
  expectAbout(await updates(owner), 10);
  await owner.keyboard.press("Escape");

  await owner.keyboard.press("Space");
  await expect(gameOf(owner)).toBeVisible();
  expect(await read(owner, "activated")).toBe(false);
  await owner.keyboard.press("Escape");
  await expect(gameOf(owner)).toHaveCount(0);
  expect(await updates(owner)).toBe(0);
});

test("a game opened with the focus elsewhere waits for it, and a pause holds its opening too", async ({ browser, baseURL }) => {
  const { owner } = await ownerInRoom(browser, baseURL);
  await owner.evaluate("document.hasFocus = () => false");
  await owner.keyboard.press("Space");
  await expect(gameOf(owner)).toBeVisible();
  expect(await read(owner, "playing")).toBe(false);

  // Back, and away again while the ground is being uncovered, which is over in 400ms.
  await owner.evaluate(`delete document.hasFocus; window.dispatchEvent(new Event("focus"))`);
  await owner.evaluate(`(async () => {
    while (!globalThis.__dino.playingIntro) await new Promise((done) => requestAnimationFrame(done));
    window.dispatchEvent(new Event("blur"));
  })()`);
  const width = (await gameOf(owner).boundingBox())!.width;
  await owner.waitForTimeout(600);
  expect(await read(owner, "playingIntro")).toBe(true);
  expect((await gameOf(owner).boundingBox())!.width).toBe(width);
  await owner.evaluate(`window.dispatchEvent(new Event("focus"))`);
  await running(owner);
  expect((await gameOf(owner).boundingBox())!.width).toBeGreaterThan(width);
});
