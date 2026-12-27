// Changing what your live screen share shows (road-to-1.0 ticket 13): the button in the share's
// unit, the picker behind it, what its viewers keep, and what the sharer is told of its sound or
// of a picker that is refused. The fakes hold the picker; that the picture and the sound sent
// follow is the loopback's to show (test/loopback). The owner shares, to one viewer, Rafa.

import { expect, test, type Browser, type BrowserContext, type Page } from "@playwright/test";
import type { FakeMediaControl, FakePick } from "../../src/app/lib/media/fake-control.ts";
import type { CreateInviteAnswer } from "../../src/shared/api.ts";
import { inBar, leave, SETUP_SECRET } from "./app.ts";

type Fake = { graeaeFakeMedia: FakeMediaControl };

const TAB = { surface: "tab", audio: true } as const;
const WINDOW = { surface: "window", audio: true } as const;
const WHOLE = { surface: "screen", audio: false } as const;
const CLOSED = "cancel" as const;
const BY_SYSTEM = { name: "NotAllowedError", message: "Permission denied by system" };
const OTHER = { name: "AbortError", message: "no" };

const videoOnly = "Video only. No one hears this share.";
const unsent = "Video only, as this share started without sound. Stop and share again to send its sound.";
const systemLine = "Your system doesn’t let this browser capture the screen. Allow it in the system settings, then change again.";
const otherLine = "That didn’t start, so you’re still sharing the same thing. Try again.";

const opened: BrowserContext[] = [];
test.afterEach(async () => {
  await leave(opened);
});

/** The owner in the first room, who has read the notice before the picker unless `notice`. */
async function ownerInRoom(browser: Browser, baseURL: string | undefined, { notice = false } = {}) {
  const context = await browser.newContext({ baseURL });
  opened.push(context);
  if (!notice) await context.addInitScript('localStorage.setItem("graeae:screen-notice", "seen")');
  const page = await context.newPage();
  await page.goto(`/setup#${SETUP_SECRET}`);
  await expect(page.getByRole("heading", { name: "First room" })).toBeVisible();
  return page;
}

async function viewerOf(owner: Page, browser: Browser, baseURL: string | undefined) {
  const made = await owner.request.post("/api/owner/invites", { data: { name: "Rafa" } });
  const { invite } = (await made.json()) as CreateInviteAnswer;
  const context = await browser.newContext({ baseURL });
  opened.push(context);
  const viewer = await context.newPage();
  await viewer.goto(`/invite/${invite.code}`);
  await viewer.getByRole("button", { name: "Join as Rafa" }).click();
  await expect(viewer.getByRole("link", { name: "Rafa · you" })).toBeVisible();
  return viewer;
}

const media = <Key extends "surface" | "offers" | "screenAudio">(page: Page, key: Key) =>
  page.evaluate((key) => (globalThis as unknown as Fake).graeaeFakeMedia[key as Key], key);
const asked = (page: Page) => page.evaluate(() => (globalThis as unknown as Fake).graeaeFakeMedia.asked);
const picks = (page: Page, pick: FakePick) => page.evaluate((pick) => void ((globalThis as unknown as Fake).graeaeFakeMedia.picker = pick), pick);

const unit = (page: Page) => inBar(page).getByRole("figure").filter({ hasText: "Your screen" });
const notes = (page: Page) => unit(page).locator("[data-notes]");
const change = (page: Page) => unit(page).getByRole("button", { name: "Change what you share" });
const stop = (page: Page) => unit(page).getByRole("button", { name: "Stop sharing your screen" });
const audio = (page: Page, on: boolean) => unit(page).getByRole("button", { name: `Turn your screen audio ${on ? "off" : "on"}` });

async function share(page: Page, pick: FakePick) {
  await picks(page, pick);
  await inBar(page).getByRole("button", { name: "Share screen" }).click();
  await expect(stop(page)).toBeVisible();
}
async function changeTo(page: Page, pick: FakePick) {
  await picks(page, pick);
  await change(page).click();
}

test("a change goes out inside the share, whose viewer keeps fullscreen, focus, volume and mute; a closed picker changes nothing", async ({ browser, baseURL }) => {
  const owner = await ownerInRoom(browser, baseURL);
  const viewer = await viewerOf(owner, browser, baseURL);
  await share(owner, TAB);
  await inBar(owner).getByRole("button", { name: "Share webcam" }).click();
  await expect(inBar(owner).getByRole("button", { name: "Change what you share" }), "only the screen has it").toHaveCount(1);

  const stage = viewer.getByRole("main", { name: "Stage" });
  await viewer.getByRole("group", { name: "Watch" }).getByRole("button", { name: "Watch everything" }).click();
  await stage.getByRole("slider", { name: "Volume of Owner’s screen" }).fill("40");
  await stage.getByRole("button", { name: "Mute Owner’s screen" }).click();
  await stage.getByRole("button", { name: "Focus Owner’s screen" }).click();
  await expect(stage.getByRole("list", { name: "Other shares" }).getByRole("figure")).toHaveCount(1);
  const tile = stage.getByRole("figure").filter({ has: viewer.getByRole("img", { name: "Owner’s screen, with no picture" }) });
  await tile.getByRole("button", { name: "Show Owner’s screen fullscreen" }).click();
  await expect(tile.getByRole("button", { name: "Leave fullscreen" })).toHaveCount(1);
  await tile.evaluate((element) => element.setAttribute("data-kept", ""));

  const offers = await media(owner, "offers");
  const endBefore = await owner.evaluateHandle(() => (globalThis as unknown as Fake).graeaeFakeMedia.endScreen);
  await picks(owner, WINDOW);
  await change(owner).focus();
  await owner.keyboard.press("Enter");
  await expect.poll(() => media(owner, "surface")).toBe("window");
  expect(await media(owner, "offers"), "nothing is offered again").toBe(offers);
  // Asked for as a new share is.
  const requests = await asked(owner);
  expect(requests).toHaveLength(2);
  expect(requests[1]).toEqual(requests[0]);
  await expect(change(owner)).toBeFocused();
  await expect(unit(owner).getByText("Rafa watching")).toBeVisible();
  await expect(notes(owner)).toHaveText("");

  // Its viewer's tile is the one it was, as they left it.
  await expect(stage.locator("figure[data-kept]").getByRole("button", { name: "Leave fullscreen" })).toHaveCount(1);
  await viewer.keyboard.press("Escape");
  await expect(stage.locator("figure[data-kept]").getByRole("button", { name: "Unmute Owner’s screen" })).toHaveCount(1);
  await expect(stage.getByRole("slider", { name: "Volume of Owner’s screen" })).toHaveValue("40");
  await expect(stage.getByRole("list", { name: "Other shares" }).getByRole("figure")).toHaveCount(1);

  // A picker closed with no pick changes nothing and says nothing.
  await changeTo(owner, CLOSED);
  await expect.poll(async () => (await asked(owner)).length).toBe(3);
  await expect(change(owner)).toBeEnabled();
  await expect(notes(owner)).toHaveText("");
  expect(await media(owner, "surface")).toBe("window");

  // The browser's own bar for the window before does not end the share; the one for this does.
  await endBefore.evaluate((end) => (end as () => void)());
  await changeTo(owner, TAB);
  await expect.poll(() => media(owner, "surface")).toBe("tab");
  await expect(stage.locator("figure[data-kept]")).toHaveCount(1);
  await owner.evaluate(() => (globalThis as unknown as Fake).graeaeFakeMedia.endScreen());
  await expect(unit(owner)).toHaveCount(0);
  await expect(tile).toHaveCount(0);
});

test("the sound follows what is picked, stays off once turned off, and one the share cannot send is said", async ({ browser, baseURL }) => {
  const owner = await ownerInRoom(browser, baseURL);
  const viewer = await viewerOf(owner, browser, baseURL);
  const stage = viewer.getByRole("main", { name: "Stage" });
  await share(owner, TAB);
  await viewer.getByRole("group", { name: "Watch" }).getByRole("button", { name: "Watch everything" }).click();
  await expect(stage.getByRole("slider")).toHaveCount(1);

  await changeTo(owner, WHOLE);
  await expect(notes(owner)).toHaveText(videoOnly);
  await expect(audio(owner, true)).toHaveCount(0);
  await expect(audio(owner, false)).toHaveCount(0);
  await changeTo(owner, WINDOW);
  await expect(audio(owner, true)).toBeVisible();
  await expect(notes(owner)).toHaveText("");
  expect(await media(owner, "screenAudio")).toBe(true);

  await audio(owner, true).click();
  await changeTo(owner, WHOLE);
  await expect(notes(owner)).toHaveText(videoOnly);
  await changeTo(owner, TAB);
  await expect(audio(owner, false)).toBeVisible();
  expect(await media(owner, "screenAudio")).toBe(false);
  await audio(owner, false).click();
  expect(await media(owner, "screenAudio")).toBe(true);
  await stop(owner).click();
  await expect(unit(owner)).toHaveCount(0);

  // One that started without sound goes on without, whatever comes next.
  await share(owner, WHOLE);
  await expect(notes(owner)).toHaveText(videoOnly);
  await viewer.getByRole("group", { name: "Watch" }).getByRole("button", { name: "Watch everything" }).click();
  await expect(stage.getByText("video only")).toBeVisible();
  await changeTo(owner, TAB);
  await expect(notes(owner)).toHaveText(unsent);
  await expect(audio(owner, true)).toHaveCount(0);
  expect(await media(owner, "screenAudio")).toBeNull();
  await expect(stage.getByText("video only")).toBeVisible();
  await changeTo(owner, WHOLE);
  await expect(notes(owner)).toHaveText(videoOnly);
  // The way out it names.
  await stop(owner).click();
  await expect(unit(owner)).toHaveCount(0);
  await share(owner, TAB);
  await expect(audio(owner, true)).toBeVisible();
});

test("a picker that is refused leaves the share as it is, and the unit says so until dismissed or the next press", async ({ browser, baseURL }) => {
  const owner = await ownerInRoom(browser, baseURL);
  await share(owner, TAB);
  for (const [error, line] of [[BY_SYSTEM, systemLine], [OTHER, otherLine]] as const) {
    await changeTo(owner, error);
    await expect(notes(owner)).toHaveText(line);
    expect(await media(owner, "surface")).toBe("tab");
    await expect(audio(owner, true)).toBeVisible();
  }
  await notes(owner).getByRole("button", { name: "Dismiss" }).focus();
  await owner.keyboard.press("Enter");
  await expect(notes(owner)).toHaveText("");
  await expect(stop(owner)).toBeFocused();

  await change(owner).click();
  await expect(notes(owner)).toHaveText(otherLine);
  await changeTo(owner, WINDOW);
  await expect(notes(owner)).toHaveText("");
  expect(await media(owner, "surface")).toBe("window");
});

test("while the picker is open Change is off, and Stop still ends the share, whatever is picked then", async ({ browser, baseURL }) => {
  const owner = await ownerInRoom(browser, baseURL);
  await share(owner, TAB);
  await owner.evaluate(() => {
    const page = globalThis as unknown as Fake & { pick: () => void };
    page.graeaeFakeMedia.picking = () => new Promise((resolve) => (page.pick = resolve));
  });
  await changeTo(owner, WINDOW);
  await expect(change(owner)).toHaveAttribute("aria-disabled", "true");
  await change(owner).click({ force: true });
  expect(await asked(owner), "one picker at a time").toHaveLength(2);
  await stop(owner).click();
  await expect(unit(owner)).toHaveCount(0);
  await owner.evaluate(() => (globalThis as unknown as { pick: () => void }).pick());
  await expect(inBar(owner).getByRole("button", { name: "Share screen" })).toBeEnabled();
  expect(await media(owner, "surface")).toBeNull();
});

test("the notice before the picker comes before a change too, once, and closing it changes nothing", async ({ browser, baseURL }) => {
  const owner = await ownerInRoom(browser, baseURL, { notice: true });
  const notice = owner.getByRole("dialog", { name: "Before you pick" });
  const goOn = notice.getByRole("button", { name: "Choose what to share" });
  const forget = () => owner.evaluate('localStorage.removeItem("graeae:screen-notice")');
  await inBar(owner).getByRole("button", { name: "Share screen" }).click();
  await goOn.click();
  await expect(stop(owner)).toBeVisible();
  // As where the browser keeps nothing between presses.
  await forget();
  await picks(owner, WINDOW);
  await change(owner).focus();
  await owner.keyboard.press("Enter");
  await expect(notice).toBeVisible();
  await owner.keyboard.press("Escape");
  await expect(notice).toHaveCount(0);
  await expect(change(owner)).toBeFocused();
  expect(await asked(owner)).toHaveLength(1);

  await change(owner).click();
  await goOn.click();
  await expect.poll(() => media(owner, "surface")).toBe("window");
  await expect(notice).toHaveCount(0);
  await changeTo(owner, TAB);
  await expect.poll(() => media(owner, "surface")).toBe("tab");

  // Stopped with the notice open, going on from it shares anew.
  await forget();
  await change(owner).click();
  await expect(notice).toBeVisible();
  await stop(owner).click();
  await expect(unit(owner)).toHaveCount(0);
  await goOn.click();
  await expect(stop(owner)).toBeVisible();
});
