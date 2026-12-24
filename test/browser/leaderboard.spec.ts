import { expect, test, type Browser, type BrowserContext, type Page, type WebSocketRoute } from "@playwright/test";
import type { CreateInviteAnswer } from "../../src/shared/api.ts";
import type { RoomView } from "../../src/shared/socket/index.ts";
import { leave, SETUP_SECRET } from "./app.ts";

// The room client's side of the leaderboard, over a connection that is lost and comes back.
// The game does not report its runs yet, so the journey hands them to the room client, which
// the fake-media build leaves on the window. It names its member Kiko, whom no other uses.

const opened: BrowserContext[] = [];

test.afterEach(async () => {
  await leave(opened);
});

async function newPage(browser: Browser, baseURL: string | undefined): Promise<Page> {
  const context = await browser.newContext({ baseURL });
  opened.push(context);
  return context.newPage();
}

type Room = { __room: { runEnded(score: number): boolean; view: RoomView | null } };

const runEnded = (page: Page, score: number) =>
  page.evaluate((score) => (globalThis as unknown as Room).__room.runEnded(score), score);

/** The scores on the leaderboard as `page` has it. */
const scores = (page: Page) =>
  page.evaluate(() => (globalThis as unknown as Room).__room.view?.leaderboard.entries.map((entry) => entry.score));

test("a run that ends while the connection is lost counts once it is back, and only the best of them is sent", async ({
  browser,
  baseURL,
}) => {
  const owner = await newPage(browser, baseURL);
  await owner.goto(`/setup#${SETUP_SECRET}`);
  await expect(owner.getByRole("heading", { name: "First room" })).toBeVisible();
  const made = await owner.context().request.post("/api/owner/invites", { data: { name: "Kiko" } });
  expect(made.status(), "the invite was refused").toBe(200);
  const { invite } = (await made.json()) as CreateInviteAnswer;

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
  await kiko.goto(`/invite/${invite.code}`);
  await kiko.getByRole("button", { name: "Join as Kiko" }).click();
  await expect(kiko.getByRole("heading", { name: "First room" })).toBeVisible();
  await expect.poll(() => scores(kiko)).toEqual([]);

  expect(await runEnded(kiko, 120)).toBe(true);
  await expect.poll(() => scores(owner)).toEqual([120]);
  await expect.poll(() => scores(kiko)).toEqual([120]);

  online = false;
  await open!.close({ code: 4000, reason: "lost" });
  await expect.poll(() => kiko.evaluate("globalThis.__room.synced")).toBe(false);
  expect(await runEnded(kiko, 200)).toBe(true);
  expect(await runEnded(kiko, 300)).toBe(true);
  expect(await runEnded(kiko, 250)).toBe(false);
  expect(await scores(owner)).toEqual([120]);

  online = true;
  await expect.poll(() => scores(owner), { timeout: 10_000 }).toEqual([300]);
  await expect.poll(() => scores(kiko)).toEqual([300]);
  expect(sent.map((message) => JSON.parse(message).request.score)).toEqual([120, 300]);
});
