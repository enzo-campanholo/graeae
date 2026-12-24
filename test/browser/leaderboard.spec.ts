import { expect, test, type Browser, type BrowserContext, type Page, type WebSocketRoute } from "@playwright/test";
import type { CreateInviteAnswer } from "../../src/shared/api.ts";
import { boardCovers, endRun, leave, SETUP_SECRET } from "./app.ts";

// The dino game's leaderboard over a connection that is lost and comes back: what it shows is
// what the instance has said, and a run it has not heard of waits. The rest of what it does is in
// `dino.spec.ts`. Its members are Kiko and Zeno, whom no other journey uses.

const opened: BrowserContext[] = [];

test.afterEach(async () => {
  await leave(opened);
});

async function newPage(browser: Browser, baseURL: string | undefined): Promise<Page> {
  const context = await browser.newContext({ baseURL });
  opened.push(context);
  return context.newPage();
}

/** The owner's page in the room, and an invite's address for `name`. */
async function ownerWithInvite(browser: Browser, baseURL: string | undefined, name: string) {
  const owner = await newPage(browser, baseURL);
  await owner.goto(`/setup#${SETUP_SECRET}`);
  await expect(owner.getByRole("heading", { name: "First room" })).toBeVisible();
  const made = await owner.context().request.post("/api/owner/invites", { data: { name } });
  expect(made.status(), "the invite was refused").toBe(200);
  const { invite } = (await made.json()) as CreateInviteAnswer;
  return { owner, invite: `/invite/${invite.code}` };
}

const stageOf = (page: Page) => page.getByRole("main", { name: "Stage" });
const lineOf = (page: Page, name: string) =>
  stageOf(page).getByRole("region", { name: "Leaderboard" }).getByRole("listitem").filter({ hasText: name });
/** `name`'s line flashes, as it does for the new best a run has just ended with. */
const flashes = (page: Page, name: string) => expect(lineOf(page, name)).toHaveCSS("animation-name", /flash$/);
const heard = (page: Page, text: string) => stageOf(page).getByRole("status").filter({ hasText: text });

/** Another run on `page`, over at once with `score`. */
async function runAgain(page: Page, score: number) {
  await expect(async () => {
    await page.keyboard.press("Enter");
    expect(await page.evaluate("globalThis.__dino.crashed")).toBe(false);
  }).toPass();
  await endRun(page, score);
}

test("a run that ends while the connection is lost counts once it is back, and only the best of them is sent", async ({
  browser,
  baseURL,
}) => {
  const { owner, invite } = await ownerWithInvite(browser, baseURL, "Kiko");

  // While `online` is false every socket Kiko's tab opens is closed at once, as lost.
  const kiko = await newPage(browser, baseURL);
  let online = true;
  let open: WebSocketRoute | undefined;
  const sent: string[] = [];
  await kiko.routeWebSocket(/\/api\/socket/, (page) => {
    if (!online) return void page.close({ code: 4000, reason: "lost" });
    open = page;
    const instance = page.connectToServer();
    page.onMessage((message) => {
      if (String(message).startsWith('{"type":"leaderboard"')) sent.push(String(message));
      instance.send(message);
    });
  });
  await kiko.goto(invite);
  await kiko.getByRole("button", { name: "Join as Kiko" }).click();
  await expect(kiko.getByRole("heading", { name: "First room" })).toBeVisible();

  // The owner's own run is over, so the leaderboard stays on their stage throughout.
  for (const [page, score] of [[owner, 5], [kiko, 120]] as const) {
    await page.keyboard.press("Space");
    await endRun(page, score);
  }
  await expect(lineOf(owner, "Kiko")).toHaveText(/Kiko\s*120$/);
  await expect(lineOf(kiko, "Kiko")).toHaveText(/Kiko\s*· you\s*120$/);
  await flashes(kiko, "Kiko");

  online = false;
  await open!.close({ code: 4000, reason: "lost" });
  await expect(stageOf(kiko).getByText("Reconnecting…")).toBeVisible({ timeout: 10_000 });
  await runAgain(kiko, 200);
  await runAgain(kiko, 300);
  // His new best is said, but not his place, which the instance has not said; his line waits too.
  await expect(heard(kiko, "300")).toHaveText("Game over. 300\u00A0points, your new best in this room.");
  await expect(lineOf(kiko, "Kiko")).toHaveText(/· you\s*120$/);
  await runAgain(kiko, 250);
  await expect(heard(kiko, "250")).toHaveText("Game over. 250\u00A0points, not a new best in this room.");
  await expect(lineOf(owner, "Kiko")).toHaveText(/Kiko\s*120$/);

  // "Reconnecting…" is over the stage's top all the while, and never over the leaderboard, which
  // gives up lines to it, then all of them, as the window gets shorter; nor is anything else.
  const size = kiko.viewportSize()!;
  for (const height of [760, 680, 620, 580, 540, 500]) {
    await kiko.setViewportSize({ width: 1280, height });
    await expect(async () => expect(await boardCovers(kiko), `at 1280x${height}`).toEqual([])).toPass({ timeout: 3_000 });
  }
  await expect(stageOf(kiko).getByText("Reconnecting…")).toBeVisible();
  await kiko.setViewportSize({ width: 1280, height: 440 });
  await expect(lineOf(kiko, "Kiko")).toHaveCount(0);
  await kiko.setViewportSize(size);

  online = true;
  await expect(lineOf(owner, "Kiko")).toHaveText(/Kiko\s*300$/, { timeout: 10_000 });
  await expect(lineOf(kiko, "Kiko")).toHaveText(/· you\s*300$/);
  expect(sent.map((message) => JSON.parse(message).request.score)).toEqual([120, 300]);

  // A last run that is his best: once the instance has it, his place is heard after all.
  await expect(stageOf(kiko).getByText("Reconnecting…")).toHaveCount(0);
  online = false;
  await open!.close({ code: 4000, reason: "lost" });
  await expect(stageOf(kiko).getByText("Reconnecting…")).toBeVisible({ timeout: 10_000 });
  await runAgain(kiko, 400);
  await expect(heard(kiko, "400")).toHaveText("Game over. 400\u00A0points, your new best in this room.");
  online = true;
  await expect(heard(kiko, "400")).toHaveText(/your new best in this room\. Your place on the leaderboard: \d+ of \d+\.$/, { timeout: 10_000 });

  // The game's own region, the one that has just said his place.
  await kiko.evaluate(`{
    const region = [...document.querySelectorAll("main [role=status]")].find((region) => region.textContent.includes("400"));
    globalThis.spoken = [];
    new MutationObserver(() => globalThis.spoken.push(region.textContent)).observe(region, { childList: true, characterData: true, subtree: true });
  }`);

  // He does better in another tab: his line follows, and nothing more is said of the run here.
  const other = await kiko.context().newPage();
  await other.goto(new URL(kiko.url()).pathname);
  await expect(stageOf(other).getByRole("button", { name: "Surprise me" })).toBeVisible();
  await other.keyboard.press("Space");
  await endRun(other, 500);
  await expect(lineOf(kiko, "Kiko")).toHaveText(/· you\s*500$/);
  await kiko.waitForTimeout(1_500);
  const spoken = await kiko.evaluate<string[]>("globalThis.spoken");
  expect(spoken.filter((text) => text.includes("Game over"))).toEqual([]);
});

/** What the leaderboard shows in each frame from now on, and every arrival on it, in `globalThis.frames` and `arrivals`. */
const WATCH_BOARD = `(() => {
  const board = document.querySelector("main section[aria-labelledby]");
  globalThis.frames = [];
  globalThis.arrivals = [];
  const game = globalThis.__dino;
  let ended = null;
  board.addEventListener("animationstart", (event) => globalThis.arrivals.push(event.target.tagName));
  const look = () => {
    if (!board.isConnected) return;
    if (game.crashed) {
      ended ??= performance.now();
      const seen = getComputedStyle(board).visibility === "visible";
      globalThis.frames.push({ after: performance.now() - ended, text: seen ? board.innerText.replace(/\\s+/g, " ") : null });
    } else ended = null;
    requestAnimationFrame(look);
  };
  look();
})()`;

test("your old line does not show for a run that is a new best while the instance is answering, nor for long when no answer comes", async ({
  browser,
  baseURL,
}) => {
  const { invite } = await ownerWithInvite(browser, baseURL, "Zeno");
  const zeno = await newPage(browser, baseURL);
  // The instance's word of the leaderboard takes `delay` to come, or waits for `answer`.
  let delay: number | null = 0;
  let answer = () => {};
  await zeno.routeWebSocket(/\/api\/socket/, (page) => {
    const instance = page.connectToServer();
    instance.onMessage((message) => {
      if (!String(message).startsWith('{"type":"leaderboard"') || delay === 0) return page.send(message);
      if (delay === null) answer = () => page.send(message);
      else setTimeout(() => page.send(message), delay);
    });
  });
  await zeno.goto(invite);
  await zeno.getByRole("button", { name: "Join as Zeno" }).click();
  await expect(zeno.getByRole("heading", { name: "First room" })).toBeVisible();
  await zeno.keyboard.press("Space");
  await endRun(zeno, 100);
  await expect(lineOf(zeno, "Zeno")).toHaveText(/· you\s*100$/);
  await flashes(zeno, "Zeno");
  await zeno.evaluate(WATCH_BOARD);
  type Frame = { after: number; text: string | null };
  const frames = () => zeno.evaluate<Frame[]>("globalThis.frames");
  const reset = () => zeno.evaluate("globalThis.frames.length = globalThis.arrivals.length = 0");

  // An answer in time: the first the board shows is the new best. On a machine so busy that the
  // answer is late after all, the old line may show, but only once the wait is over.
  delay = 120;
  await zeno.keyboard.press("Enter");
  await zeno.waitForFunction("!globalThis.__dino.crashed");
  await reset();
  await endRun(zeno, 200);
  await expect(lineOf(zeno, "Zeno")).toHaveText(/· you\s*200$/);
  await flashes(zeno, "Zeno");
  const old = (await frames()).filter((frame) => frame.text?.includes("you 100") && frame.after < 280);
  expect(old).toEqual([]);

  // No answer: what there is shows, and when the answer comes the line changes where it is,
  // rather than going and arriving again.
  delay = null;
  await zeno.keyboard.press("Enter");
  await zeno.waitForFunction("!globalThis.__dino.crashed");
  await reset();
  await endRun(zeno, 300);
  await expect(lineOf(zeno, "Zeno")).toHaveText(/· you\s*200$/);
  expect((await frames()).filter((frame) => frame.text !== null && frame.after < 280)).toEqual([]);
  answer();
  await expect(lineOf(zeno, "Zeno")).toHaveText(/· you\s*300$/);
  await flashes(zeno, "Zeno");
  await expect.poll(() => zeno.evaluate("globalThis.arrivals")).toEqual(["LI"]);
});
