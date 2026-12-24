// What stays captured once a page is no longer in its room (the road to 1.0, fourth review): nothing.
// A camera or a screen left on behind "Nothing here", or behind another page, has no Stop. The fakes
// say what is captured; the members here are Caua, Cida and Cleo, whom no other journey uses.

import { expect, test, type Browser, type BrowserContext, type Page } from "@playwright/test";
import type { CreateInviteAnswer, PeopleAnswer } from "../../src/shared/api.ts";
import type { FakeMediaControl } from "../../src/app/lib/media/fake-control.ts";
import { inBar, leave, SETUP_SECRET } from "./app.ts";

type Fake = { graeaeFakeMedia: FakeMediaControl };

const opened: BrowserContext[] = [];
test.afterEach(async () => {
  await leave(opened);
});

/** `name` in the first room, by an invite, and the way the owner removes them. `held` stops the answer to their next media connection. */
async function memberIn(browser: Browser, baseURL: string | undefined, name: string) {
  const owners = await browser.newContext({ baseURL });
  opened.push(owners);
  const owner = await owners.newPage();
  await owner.goto(`/setup#${SETUP_SECRET}`);
  await expect(owner.getByRole("heading", { name: "First room" })).toBeVisible();
  const made = await owners.request.post("/api/owner/invites", { data: { name } });
  const { invite } = (await made.json()) as CreateInviteAnswer;

  const context = await browser.newContext({ baseURL });
  opened.push(context);
  await context.addInitScript('localStorage.setItem("graeae:screen-notice", "seen")');
  const page = await context.newPage();
  const line = { held: false };
  await page.routeWebSocket(/\/api\/socket/, (socket) => {
    const instance = socket.connectToServer();
    instance.onMessage((message) => {
      if (!(line.held && String(message).includes('"connected","connection"'))) socket.send(message);
    });
  });
  await page.goto(`/invite/${invite.code}`);
  await page.getByRole("button", { name: `Join as ${name}` }).click();
  await expect(page.getByRole("link", { name: `${name} · you` })).toBeVisible();

  const remove = async () => {
    const { people } = (await (await owners.request.get("/api/owner/people")).json()) as PeopleAnswer;
    const id = people.find((person) => person.name === name)!.id;
    expect((await owners.request.delete(`/api/owner/people/${id}`)).status()).toBe(204);
    await expect(page.getByRole("heading", { name: "Nothing here" })).toBeVisible({ timeout: 15_000 });
  };
  return { page, line, remove };
}

const captured = (page: Page) =>
  page.evaluate(() => {
    const { webcam, surface } = (globalThis as unknown as Fake).graeaeFakeMedia;
    return { webcam, surface };
  });
const NOTHING = { webcam: null, surface: null };
const press = (page: Page, kind: string) => inBar(page).getByRole("button", { name: `Share ${kind}` }).click();

test("a member removed while sharing is captured no more", async ({ browser, baseURL }) => {
  const { page, remove } = await memberIn(browser, baseURL, "Caua");
  for (const kind of ["screen", "webcam"]) {
    await press(page, kind);
    await expect(inBar(page).getByRole("button", { name: `Stop sharing your ${kind}` })).toBeVisible();
  }
  expect(await captured(page)).toEqual({ webcam: "a-webcam", surface: "tab" });
  await remove();
  await expect.poll(() => captured(page)).toEqual(NOTHING);
});

test("what a member picks after they were removed is let go of", async ({ browser, baseURL }) => {
  const { page, remove } = await memberIn(browser, baseURL, "Cida");
  await page.evaluate("graeaeFakeMedia.picking = () => new Promise((resolve) => (window.pickNow = resolve)); undefined");
  await press(page, "screen");
  await expect.poll(() => page.evaluate("typeof window.pickNow")).toBe("function");
  await remove();
  await page.evaluate("window.pickNow(); undefined");
  await expect.poll(() => captured(page)).toEqual(NOTHING);
  await page.waitForTimeout(500);
  expect(await captured(page)).toEqual(NOTHING);
});

test("leaving the room while a share waits for its connection turns the camera off", async ({ browser, baseURL }) => {
  const { page, line } = await memberIn(browser, baseURL, "Cleo");
  line.held = true;
  await press(page, "webcam");
  await expect.poll(() => captured(page)).toEqual({ webcam: "a-webcam", surface: null });
  // To another page of the app, without a reload, which would end it by itself. "You" opens over the room.
  await page.evaluate('history.pushState(null, "", "/elsewhere"); dispatchEvent(new PopStateEvent("popstate")); undefined');
  await expect(page.getByRole("heading", { name: "Nothing here" })).toBeVisible();
  await expect.poll(() => captured(page), { timeout: 3_000 }).toEqual(NOTHING);
});
