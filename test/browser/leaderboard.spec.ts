import { expect, test, type Browser, type BrowserContext, type Page, type WebSocketRoute } from "@playwright/test";
import type { CreateInviteAnswer } from "../../src/shared/api.ts";
import { endRun, leave, SETUP_SECRET } from "./app.ts";

// The dino game's leaderboard over a connection that is lost and comes back: what it shows is
// what the instance has said, and a run it has not heard of waits. The rest of what it does is in
// `dino.spec.ts`. It names its member Kiko, whom no other journey uses.

const opened: BrowserContext[] = [];

test.afterEach(async () => {
  await leave(opened);
});

async function newPage(browser: Browser, baseURL: string | undefined): Promise<Page> {
  const context = await browser.newContext({ baseURL });
  opened.push(context);
  return context.newPage();
}

const stageOf = (page: Page) => page.getByRole("main", { name: "Stage" });
const lineOf = (page: Page, name: string) =>
  stageOf(page).getByRole("region", { name: "Leaderboard" }).getByRole("listitem").filter({ hasText: name });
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

  // The owner's own run is over, so the leaderboard stays on their stage throughout.
  for (const [page, score] of [[owner, 5], [kiko, 120]] as const) {
    await page.keyboard.press("Space");
    await endRun(page, score);
  }
  await expect(lineOf(owner, "Kiko")).toHaveText(/Kiko\s*120$/);
  await expect(lineOf(kiko, "Kiko")).toHaveText(/· new best\s*120$/);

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
