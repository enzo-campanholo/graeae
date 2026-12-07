import { expect, test, type Browser, type BrowserContext, type Page } from "@playwright/test";
import type { CreateInviteAnswer } from "../../src/shared/api.ts";
import { inBar, SETUP_SECRET } from "./app.ts";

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

  /** A member joins from their own browser and shares what they are told to. */
  async function join(name: string, shares: { webcam?: boolean; screen?: boolean } = { webcam: true }): Promise<Page> {
    const made = await ownerContext.request.post("/api/owner/invites", { data: { name } });
    expect(made.status(), "the invite was refused").toBe(200);
    const { invite } = (await made.json()) as CreateInviteAnswer;
    const page = await (await newBrowser(browser, baseURL)).newPage();
    await page.goto(`/invite/${invite.code}`);
    await page.getByRole("button", { name: `Join as ${name}` }).click();
    await expect(page).toHaveURL(room);
    await expect(page.getByRole("link", { name: `${name} · you` })).toBeVisible();
    if (shares.webcam) {
      await inBar(page).getByRole("button", { name: "Share webcam" }).click();
      await expect(page.getByRole("button", { name: "Stop sharing your webcam" })).toBeVisible();
    }
    if (shares.screen) {
      await inBar(page).getByRole("button", { name: "Share screen" }).click();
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

/** Waits for the page's animations, such as a tile's arrival, to finish, so what is measured holds still. */
async function settled(page: Page) {
  await page.evaluate("Promise.all(document.getAnimations().map((animation) => animation.finished))");
}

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
  getComputedStyle(node: PageNode): { transform: string; filter: string; rotate: string; scale: string };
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
  await watch("Kira's webcam", "Kira's screen");
  await expect.poll(columns).toBe(3);
  await watch("Lena's webcam", "Lena's screen");
  await expect.poll(columns).toBe(4);
  await settled(owner);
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
