import { expect, test, type Browser, type BrowserContext, type Locator, type Page } from "@playwright/test";
import type { CreateInviteAnswer } from "../../src/shared/api.ts";
import type { FakeMediaControl } from "../../src/app/lib/media/fake-control.ts";
import { inBar, settled, SETUP_SECRET } from "./app.ts";

// The stage under Persona 4: the same watching as every appearance, on a broadcast wall.
// The media on every side is fake, so these cover what the owner sees and where it sits,
// not pictures. Journeys share one instance; these name their members Mila, Remy, Kira,
// Lena and Odin, whom no other journey uses. The owner has Persona 4 stored on this
// device; the members keep the default appearance.

const opened: BrowserContext[] = [];

test.afterEach(async () => {
  // Pages first, so each member leaves cleanly and their shares end before the next journey.
  await Promise.all(opened.flatMap((context) => context.pages().map((page) => page.close())));
  await Promise.all(opened.splice(0).map((context) => context.close()));
});

async function newBrowser(browser: Browser, baseURL: string | undefined, persona4 = false): Promise<BrowserContext> {
  const context = await browser.newContext({ baseURL });
  if (persona4) await context.addInitScript(`localStorage.setItem("graeae:theme", "persona4")`);
  opened.push(context);
  return context;
}

/** The owner, under Persona 4, in the first room, and a way to bring members into it. */
async function ownerInRoom(browser: Browser, baseURL: string | undefined, viewport?: { width: number; height: number }) {
  const ownerContext = await newBrowser(browser, baseURL, true);
  const owner = await ownerContext.newPage();
  if (viewport) await owner.setViewportSize(viewport);
  await owner.goto(`/setup#${SETUP_SECRET}`);
  await expect(owner.getByRole("heading", { name: "First room" })).toBeVisible();
  await expect(owner.locator("html")).toHaveAttribute("data-theme", "persona4");
  const room = owner.url();

  /** A member joins from their own browser and shares what they are told to; `twoQualities`, a screen at two qualities. */
  async function join(name: string, shares: { webcam?: boolean; screen?: boolean; twoQualities?: boolean } = { webcam: true }): Promise<Page> {
    const made = await ownerContext.request.post("/api/owner/invites", { data: { name } });
    expect(made.status(), "the invite was refused").toBe(200);
    const { invite } = (await made.json()) as CreateInviteAnswer;
    const context = await newBrowser(browser, baseURL);
    if (shares.twoQualities)
      await context.addInitScript(() => {
        (globalThis as { graeaeFakeMedia?: Partial<FakeMediaControl> }).graeaeFakeMedia = { twoQualities: true };
      });
    const page = await context.newPage();
    await page.goto(`/invite/${invite.code}`);
    await page.getByRole("button", { name: `Join as ${name}` }).click();
    await expect(page).toHaveURL(room);
    await expect(page.getByRole("link", { name: `${name} · you` })).toBeVisible();
    if (shares.webcam) {
      await inBar(page).getByRole("button", { name: "Share webcam" }).click(); // base-copy: a member in their own browser, still in Dark
      await expect(page.getByRole("button", { name: "Stop sharing your webcam" })).toBeVisible();
    }
    if (shares.screen) {
      await inBar(page).getByRole("button", { name: "Share screen" }).click(); // base-copy: a member in their own browser, still in Dark
      await page.getByRole("dialog", { name: "Before you pick" }).getByRole("button", { name: "Choose what to share" }).click();
      await expect(page.getByRole("button", { name: "Stop sharing your screen" })).toBeVisible();
    }
    return page;
  }

  return { owner, join };
}

const stageOf = (page: Page) => page.getByRole("main", { name: "Stage" });

test("under Persona 4 the empty stage counts the shares on air, offers each of them, and Watch everything brings exactly those", async ({
  browser,
  baseURL,
}) => {
  const { owner, join } = await ownerInRoom(browser, baseURL);
  const stage = stageOf(owner);
  await expect(stage.getByRole("heading", { name: "No signal yet." })).toBeVisible();

  // Your own share is on air, but it is not one to watch.
  await inBar(owner).getByRole("button", { name: "Broadcast webcam" }).click();
  await expect(owner.getByRole("button", { name: "Stop sharing your webcam" })).toBeVisible();
  await expect(stage.getByRole("heading", { name: "Only you are sharing." })).toBeVisible();

  await join("Mila", { webcam: true, screen: true });
  await join("Remy");
  // One count, three picks and "Watch everything" for the same three shares.
  await expect(stage.getByRole("heading", { name: "3 shares on air" })).toBeVisible();
  const picks = stage.getByRole("button", { name: /^Watch \w+'s (screen|webcam)$/ });
  await expect(picks).toHaveCount(3);
  await expect(stage.getByRole("button", { name: "Watch Mila's screen" })).toBeVisible();
  await expect(stage.getByRole("button", { name: "Watch Mila's webcam" })).toBeVisible();
  await expect(stage.getByRole("button", { name: "Watch Remy's webcam" })).toBeVisible();
  const everything = stage.getByRole("button", { name: "Watch everything" });
  await expect(everything).toContainText("3 shares");

  await everything.click();
  await expect(stage.getByRole("figure")).toHaveCount(3);
  for (const picture of ["Mila's screen", "Mila's webcam", "Remy's webcam"])
    await expect(stage.getByRole("img", { name: `${picture}, with no picture` })).toBeVisible();
});

interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

const overlaps = (a: Box, b: Box) => a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;

// These run in the page; the tests' own types have no DOM, so they name what they use.
interface PageNode {
  tagName: string;
  parentElement: PageNode | null;
}
interface PageGlobals {
  getComputedStyle(node: PageNode): { transform: string; filter: string; rotate: string; scale: string; fontSize: string; opacity: string };
  document: { elementFromPoint(x: number, y: number): unknown };
}

test("under Persona 4 a watched picture keeps its 16:9 size and shape, nothing sits on it, and the grid packs as ever", async ({
  browser,
  baseURL,
}) => {
  // Four members share seven things before anything is watched, which takes a while.
  test.setTimeout(120_000);
  // A maximised browser on a 1080p monitor.
  const { owner, join } = await ownerInRoom(browser, baseURL, { width: 1920, height: 953 });
  await join("Remy");
  for (const name of ["Mila", "Kira", "Lena"]) await join(name, { webcam: true, screen: true });

  const stage = stageOf(owner);
  const party = owner.getByRole("region", { name: "Party", exact: true });
  const picture = (share: string) => stage.getByRole("img", { name: `${share}, with no picture` });
  // Queried within each figure, so from the page, not the stage.
  const tileOf = (share: string) => stage.getByRole("figure").filter({ has: owner.getByRole("img", { name: `${share}, with no picture` }) });
  const watch = async (...shares: string[]) => {
    for (const share of shares) await party.getByRole("button", { name: `Watch ${share}` }).click();
    for (const share of shares) await expect(picture(share)).toBeVisible();
  };

  /** How many shares sit side by side in the stage's top row. */
  async function columns(): Promise<number> {
    const boxes = await Promise.all((await stage.getByRole("figure").all()).map((tile) => tile.boundingBox()));
    const top = Math.min(...boxes.map((box) => box!.y));
    return boxes.filter((box) => Math.abs(box!.y - top) < 2).length;
  }

  /** The share's picture: its box, and whether it or anything holding it is transformed or filtered. */
  const shape = (share: string) =>
    picture(share).evaluate((element) => {
      const page = globalThis as unknown as PageGlobals;
      const bent: string[] = [];
      for (let at: PageNode | null = element as unknown as PageNode; at; at = at.parentElement) {
        const style = page.getComputedStyle(at);
        if (style.transform !== "none" || style.filter !== "none" || style.rotate !== "none" || style.scale !== "none")
          bent.push(at.tagName);
      }
      const { x, y, width, height } = element.getBoundingClientRect();
      return { box: { x, y, width, height }, bent };
    });

  /** What is on top at the picture's middle and near each of its corners: the picture itself, or something over it. */
  const uncovered = (share: string) =>
    picture(share).evaluate((element) => {
      const page = globalThis as unknown as PageGlobals;
      const { left, top, right, bottom } = element.getBoundingClientRect();
      const points: [number, number][] = [
        [(left + right) / 2, (top + bottom) / 2],
        [left + 3, top + 3],
        [right - 3, top + 3],
        [left + 3, bottom - 3],
        [right - 3, bottom - 3],
      ];
      return points.every(([x, y]) => {
        const hit = page.document.elementFromPoint(x, y);
        return !!hit && (hit === (element as unknown) || element.contains(hit as never));
      });
    });

  // One share: 16:9, unbent, and as large as the default appearance shows it.
  await watch("Remy's webcam");
  expect(await columns()).toBe(1);
  await settled(owner);
  const persona4 = await shape("Remy's webcam");
  expect(persona4.bent, "nothing transforms or filters the picture").toEqual([]);
  expect(persona4.box.width / persona4.box.height).toBeCloseTo(16 / 9, 2);

  // The controls show on the caption's row, never on the picture.
  await tileOf("Remy's webcam").hover();
  const stop = stage.getByRole("button", { name: "Stop watching Remy's webcam" });
  await expect(stop).toBeVisible();
  for (const control of await tileOf("Remy's webcam").getByRole("button").all())
    expect(overlaps((await control.boundingBox())!, persona4.box), `${await control.getAttribute("aria-label")} sits on the picture`).toBe(
      false,
    );
  expect(await uncovered("Remy's webcam")).toBe(true);

  // Dark, for the size the picture has without Persona 4's chrome.
  await owner.mouse.move(0, 0);
  await inBar(owner).getByRole("button", { name: "You", exact: true }).click();
  await owner.getByRole("menu").getByRole("menuitemradio", { name: "Dark" }).click();
  await expect(owner.locator("html")).not.toHaveAttribute("data-theme");
  await owner.keyboard.press("Escape");
  await settled(owner);
  const dark = await shape("Remy's webcam");
  expect(persona4.box.width).toBeGreaterThanOrEqual(dark.box.width - 0.5);
  expect(persona4.box.height).toBeGreaterThanOrEqual(dark.box.height - 0.5);
  await inBar(owner).getByRole("button", { name: "You", exact: true }).click();
  await owner.getByRole("menu").getByRole("menuitemradio", { name: "Persona 4" }).click();
  await expect(owner.locator("html")).toHaveAttribute("data-theme", "persona4");
  await owner.keyboard.press("Escape");

  // Two columns up to four shares, three up to six, four beyond, each picture 16:9.
  await watch("Mila's webcam", "Mila's screen");
  await expect.poll(columns).toBe(2);
  await settled(owner);
  // Limited by its height, a grid still leaves the follow ring (17px out of a tile) whole,
  // 8px or more under the window's top; and the captions in a row stand level, a screen with
  // sound (whose controls hold a volume) beside a webcam without.
  const huds = await Promise.all(
    (await stage.getByRole("figure").all()).map(async (tile) => ({
      tile: (await tile.boundingBox())!,
      hud: (await tile.locator('[data-slot="tile-hud"]').boundingBox())!,
    })),
  );
  for (const { tile } of huds) expect(tile.y, "the follow ring clears the window's top").toBeGreaterThanOrEqual(17 + 8);
  for (const a of huds)
    for (const b of huds)
      if (Math.abs(a.tile.y - b.tile.y) < 1) expect(Math.abs(a.hud.y - b.hud.y), "captions in a row stand level").toBeLessThan(0.5);
  await watch("Kira's webcam", "Kira's screen");
  await expect.poll(columns).toBe(3);
  await watch("Lena's webcam", "Lena's screen");
  await expect.poll(columns).toBe(4);
  await settled(owner);
  // Only a single share's gutter gives way: a grid's sets keep 40px of stage from the bar and
  // the window's edge (each bezel 8px out of its tile).
  const bar = (await inBar(owner).boundingBox())!;
  for (const tile of await stage.getByRole("figure").all()) {
    const box = (await tile.boundingBox())!;
    expect(box.x - (bar.x + bar.width), "the set is 40px clear of the bar").toBeGreaterThanOrEqual(48 - 0.5);
    expect(1920 - (box.x + box.width), "the set is 40px clear of the window's edge").toBeGreaterThanOrEqual(48 - 0.5);
  }
  for (const share of ["Remy's webcam", "Mila's screen", "Kira's webcam", "Lena's screen"]) {
    const { box, bent } = await shape(share);
    expect(bent).toEqual([]);
    expect(box.width / box.height).toBeCloseTo(16 / 9, 1);
    expect(await uncovered(share)).toBe(true);
  }

  // Focused, over a strip of the rest, which a click on one refocuses; back to the grid from its caption.
  await tileOf("Remy's webcam").hover();
  await stage.getByRole("button", { name: "Focus Remy's webcam" }).click();
  const strip = stage.getByRole("list", { name: "Other shares" });
  await expect(strip.getByRole("listitem")).toHaveCount(6);
  await strip.getByRole("button", { name: "Focus Mila's screen" }).click();
  await expect(strip.getByRole("button", { name: "Focus Remy's webcam" })).toBeVisible();
  await settled(owner);
  const focused = await shape("Mila's screen");
  expect(focused.bent).toEqual([]);
  expect(focused.box.width / focused.box.height).toBeCloseTo(16 / 9, 2);
  await tileOf("Mila's screen").hover();
  await stage.getByRole("button", { name: "Back to the grid" }).click();
  await expect(strip).toHaveCount(0);
  await expect.poll(columns).toBe(4);

  // Fullscreen and back from the tile's own controls.
  const fills = async () => {
    const box = await picture("Kira's webcam").boundingBox();
    return !!box && box.width === 1920 && box.height === 953;
  };
  await tileOf("Kira's webcam").hover();
  await stage.getByRole("button", { name: "Show Kira's webcam fullscreen" }).click();
  await expect.poll(fills).toBe(true);
  await picture("Kira's webcam").hover();
  await stage.getByRole("button", { name: "Leave fullscreen" }).click();
  await expect.poll(fills).toBe(false);
});

// What the caption carries, each a box that must stay whole and uncovered.
const CAPTION_TEXT = '[data-slot="tile-name"], [data-slot="tile-kind"] > svg, [data-slot="tile-kind-word"], [data-slot="tile-tag"]';

test("under Persona 4 on a laptop the tiles clear the bar and the window, and a narrow tile's controls cover none of its caption", async ({
  browser,
  baseURL,
}) => {
  test.setTimeout(120_000);
  const { owner, join } = await ownerInRoom(browser, baseURL, { width: 1366, height: 768 });
  await join("Remy");
  // Mila's screen goes out at two qualities: its tile offers the choice too.
  await join("Mila", { webcam: true, screen: true, twoQualities: true });
  for (const name of ["Kira", "Lena"]) await join(name, { webcam: true, screen: true });
  const stage = stageOf(owner);
  await stage.getByRole("button", { name: "Watch everything" }).click();
  await expect(stage.getByRole("figure")).toHaveCount(7);
  await expect(stage.getByRole("img", { name: /, with no picture$/ })).toHaveCount(7);
  await settled(owner);

  // 40px of stage between the bar and each set (its bezel 8px out of the tile), and the
  // followed ring (9px out of the bezel) inside the window.
  const bar = (await inBar(owner).boundingBox())!;
  for (const tile of await stage.getByRole("figure").all()) {
    const box = (await tile.boundingBox())!;
    expect(box.x - (bar.x + bar.width), "the set is 40px clear of the bar").toBeGreaterThanOrEqual(48 - 0.5);
    expect(1366 - (box.x + box.width), "the followed ring stays in the window").toBeGreaterThanOrEqual(17);
  }

  /** The boxes of a tile's caption text and of its controls, and whether its kind shows whole. */
  async function caption(tile: Locator) {
    // What a part hides (the kind's word, in the strip) has no box.
    const boxes = async (parts: Locator[]) => (await Promise.all(parts.map((part) => part.boundingBox()))).filter((box) => box !== null);
    const text = await boxes(await tile.locator(CAPTION_TEXT).all());
    const strip = tile.locator('[data-slot="tile-controls"]');
    const controls = await boxes([...(await strip.getByRole("button").all()), ...(await strip.getByRole("slider").all())]);
    const whole = await tile.locator('[data-slot="tile-kind"]').evaluate((kind) => kind.scrollWidth <= kind.clientWidth + 1);
    return { text, controls, whole };
  }

  // At rest, every caption in the top row is as tall as the next, Mila's with its choice of
  // quality too: no tile reserves a taller row for its controls.
  await owner.mouse.move(0, 0);
  const rest = await Promise.all(
    (await stage.getByRole("figure").all()).map(async (tile) => ({
      tile: (await tile.boundingBox())!,
      caption: (await tile.locator('[data-slot="tile-caption"]').boundingBox())!,
    })),
  );
  const top = Math.min(...rest.map(({ tile }) => tile.y));
  const heights = rest.filter(({ tile }) => Math.abs(tile.y - top) < 1).map(({ caption }) => caption.height);
  expect(Math.max(...heights) - Math.min(...heights), "the top row's captions are one height").toBeLessThan(0.5);

  // Four columns: the hovered tile offers mute, its quality and stop watching, beside its
  // caption, not on it, on one line.
  const mila = stage.getByRole("figure").filter({ has: owner.getByRole("img", { name: "Mila's screen, with no picture" }) });
  await mila.hover();
  const chip = mila.getByRole("button", { name: "Quality of Mila's screen: Auto" });
  await expect(chip).toBeVisible();
  await expect(mila.getByRole("radiogroup")).toHaveCount(0);
  await expect(mila.getByRole("button", { name: "Mute Mila's screen" })).toBeVisible();
  await expect(mila.getByRole("button", { name: "Stop watching Mila's screen" })).toBeVisible();
  const picture = (await mila.getByRole("img").boundingBox())!;
  const grid = await caption(mila);
  expect(grid.whole, "the kind is whole").toBe(true);
  expect(grid.controls.length, "the tile offers its controls").toBeGreaterThanOrEqual(3);
  const tops = grid.controls.map((control) => control.y + control.height / 2);
  expect(Math.max(...tops) - Math.min(...tops), "one line holds the controls").toBeLessThan(8);
  for (const control of grid.controls) {
    expect(overlaps(control, picture), "a control sits on the picture").toBe(false);
    expect(control.x + control.width, "a control runs out of the window").toBeLessThanOrEqual(1366);
    for (const part of grid.text) expect(overlaps(control, part), "a control covers the caption").toBe(false);
  }

  // The quality, folded into one chip, opens its three values and takes the one chosen.
  await chip.click();
  const menu = owner.getByRole("menu");
  await expect(menu.getByRole("menuitemradio")).toHaveText(["Auto", "1080p", "720p"]);
  await expect(menu.getByRole("menuitemradio", { name: "Auto" })).toBeChecked();
  // The menu is outside the tile, and the pointer on it, but the controls stay, the chip it
  // hangs from among them.
  await menu.getByRole("menuitemradio", { name: "720p" }).hover();
  await expect
    .poll(() => mila.locator('[data-slot="tile-controls"]').evaluate((element) => (globalThis as unknown as PageGlobals).getComputedStyle(element as unknown as PageNode).opacity))
    .toBe("1");
  await menu.getByRole("menuitemradio", { name: "720p" }).click();
  await expect(menu).toHaveCount(0);
  await mila.hover();
  await expect(mila.getByRole("button", { name: "Quality of Mila's screen: 720p" })).toBeVisible();

  // Focused: each tile in the strip keeps its kind's icon and its tags at 12px or more, and its
  // controls cover none of it.
  await stage.getByRole("button", { name: "Focus Mila's screen" }).click();
  const strip = stage.getByRole("list", { name: "Other shares" });
  await expect(strip.getByRole("listitem")).toHaveCount(6);
  await settled(owner);
  for (const item of await strip.getByRole("listitem").all()) {
    await expect(item.locator('[data-slot="tile-kind"] > svg')).toBeVisible();
    for (const tag of await item.locator('[data-slot="tile-tag"]').all())
      expect(
        Number.parseFloat(await tag.evaluate((element) => (globalThis as unknown as PageGlobals).getComputedStyle(element as unknown as PageNode).fontSize)),
      ).toBeGreaterThanOrEqual(12);
  }
  const first = strip.getByRole("listitem").first();
  await first.scrollIntoViewIfNeeded();
  await first.hover();
  const thumbnail = await caption(first);
  expect(thumbnail.whole, "the kind is whole in the strip").toBe(true);
  expect(thumbnail.controls.length, "the strip tile offers its controls").toBeGreaterThanOrEqual(2);
  for (const control of thumbnail.controls)
    for (const part of thumbnail.text) expect(overlaps(control, part), "a control covers the strip's caption").toBe(false);
});

test("under Persona 4 the empty stage keeps the first-time notice and its buttons in the window, on a laptop and on a monitor", async ({
  browser,
  baseURL,
}) => {
  const { owner } = await ownerInRoom(browser, baseURL, { width: 1366, height: 768 });
  const stage = stageOf(owner);
  await expect(stage.getByRole("heading", { name: "No signal yet." })).toBeVisible();
  // Pressed on the empty stage, the first screen share asks there, under the cards.
  await stage.getByRole("button", { name: "Broadcast screen" }).click();
  const notice = stage.getByRole("dialog", { name: "Before you pick" });
  await expect(notice).toBeVisible();
  for (const size of [
    { width: 1366, height: 768 },
    { width: 1920, height: 953 },
  ]) {
    await owner.setViewportSize(size);
    await settled(owner);
    // As the room opens, with nothing scrolled: the focus the notice's way on takes would
    // scroll it into sight, but the room should show it without.
    await notice.evaluate((element) => {
      for (let node = element as unknown as { scrollTop: number; parentElement: unknown } | null; node; node = node.parentElement as typeof node)
        node.scrollTop = 0;
    });
    // Its last button whole, with room under it, and the standby set above the cards.
    const last = (await notice.getByRole("button").last().boundingBox())!;
    expect(last.y + last.height, `at ${size.width}x${size.height} the notice's last button is in the window`).toBeLessThanOrEqual(size.height - 12);
    const set = (await stage.locator('[data-slot="standby-set"]').boundingBox())!;
    const cards = (await stage.getByRole("button", { name: "Broadcast screen" }).boundingBox())!;
    expect(set.y, `at ${size.width}x${size.height} the set stays in the window`).toBeGreaterThanOrEqual(0);
    expect(set.y + set.height, `at ${size.width}x${size.height} the set stands over the cards`).toBeLessThan(cards.y);
  }
});
