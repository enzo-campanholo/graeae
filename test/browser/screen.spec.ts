import { expect, test, type Browser, type BrowserContext, type Page } from "@playwright/test";
import type { CreateInviteAnswer } from "../../src/shared/api.ts";
import type { FakeMediaControl, FakePick } from "../../src/app/lib/media/fake-control.ts";
import { inBar, leave, SETUP_SECRET, tooltipBesideDialog } from "./app.ts";

// Screen shares. The media on every side is fake: the page's media client captures
// nothing, and a journey tells it what the browser's picker returns and which browser
// family it is, through `window.graeaeFakeMedia`. So these cover what each member sees,
// not pictures or sound. Journeys share one instance; these name their members Mia, Oli
// and Pia, whom no other journey uses.

/** The page's global, as a journey reads it inside `page.evaluate`. */
type Fake = { graeaeFakeMedia: FakeMediaControl };

const opened: BrowserContext[] = [];

test.afterEach(async () => {
  await leave(opened);
});

async function newBrowser(browser: Browser, baseURL: string | undefined): Promise<BrowserContext> {
  const context = await browser.newContext({ baseURL });
  opened.push(context);
  return context;
}

/** The owner in the first room, and a way to bring members into it on a browser family. */
async function ownerInRoom(browser: Browser, baseURL: string | undefined) {
  const ownerContext = await newBrowser(browser, baseURL);
  const owner = await ownerContext.newPage();
  await owner.goto(`/setup#${SETUP_SECRET}`);
  await expect(owner.getByRole("heading", { name: "First room" })).toBeVisible();
  const room = owner.url();

  async function join(name: string, family: FakeMediaControl["browser"] = "chromium"): Promise<Page> {
    const made = await ownerContext.request.post("/api/owner/invites", { data: { name } });
    expect(made.status(), "the invite was refused").toBe(200);
    const { invite } = (await made.json()) as CreateInviteAnswer;
    const context = await newBrowser(browser, baseURL);
    // The browser family is fixed before the page's own scripts run.
    await context.addInitScript((browser) => {
      (globalThis as { graeaeFakeMedia?: Partial<FakeMediaControl> }).graeaeFakeMedia = { browser };
    }, family);
    const page = await context.newPage();
    await page.goto(`/invite/${invite.code}`);
    await page.getByRole("button", { name: `Join as ${name}` }).click();
    await expect(page).toHaveURL(room);
    await expect(page.getByRole("link", { name: `${name} · you` })).toBeVisible();
    return page;
  }

  return { owner, join };
}

/** What the browser's picker will return on `page`'s next screen share. */
async function picks(page: Page, pick: FakePick) {
  await page.evaluate((pick) => {
    (globalThis as unknown as Fake).graeaeFakeMedia.picker = pick;
  }, pick);
}

/** The browser's own "stop sharing" bar, or the shared tab or window closing. */
async function browserEndsScreen(page: Page) {
  await page.evaluate(() => (globalThis as unknown as Fake).graeaeFakeMedia.endScreen());
}

async function asked(page: Page) {
  return page.evaluate(() => (globalThis as unknown as Fake).graeaeFakeMedia.asked);
}

test("a screen share goes straight to the picker after a notice shown once, carries its sound, and ends every way", async ({
  browser,
  baseURL,
}) => {
  const { owner, join } = await ownerInRoom(browser, baseURL);
  const mia = await join("Mia");
  const here = owner.getByRole("region", { name: "Here" });
  const stage = owner.getByRole("main", { name: "Stage" });
  const miasScreen = here.getByRole("button", { name: "Watch Mia’s screen" });
  const shareScreen = inBar(mia).getByRole("button", { name: "Share screen" });
  const notice = mia.getByRole("dialog", { name: "Before you pick" });

  // The first time on this device, a short notice comes first: click 1 of 4.
  await shareScreen.click();
  await expect(notice).toContainText("A tab or a game’s window sends its sound. A whole screen is video only.");
  await expect(notice).not.toContainText("borderless");
  expect(await asked(mia), "the picker opened before the notice was read").toEqual([]);
  // Then the browser's picker, where the member picks a tab and presses Share: 2 more clicks.
  await notice.getByRole("button", { name: "Choose what to share" }).click();
  await expect(notice).toHaveCount(0);
  await expect(mia.getByRole("img", { name: "Your screen, with no picture" })).toBeVisible();
  await expect(inBar(mia).getByRole("button", { name: "Stop sharing your screen" })).toBeVisible();
  await expect(miasScreen).toBeVisible();
  // graeae asked for the picker's audio checkbox ticked, and for no toggle of its own.
  expect(await asked(mia)).toMatchObject([{ audioSelection: "preferred", systemAudio: "exclude" }]);

  // The sharer's own audio control.
  const audioOff = mia.getByRole("button", { name: "Turn your screen audio off" });
  await audioOff.click();
  await expect(mia.getByRole("button", { name: "Turn your screen audio on" })).toBeVisible();
  expect(await mia.evaluate(() => (globalThis as unknown as Fake).graeaeFakeMedia.screenAudio)).toBe(false);
  await mia.getByRole("button", { name: "Turn your screen audio on" }).click();
  await expect(audioOff).toBeVisible();
  expect(await mia.evaluate(() => (globalThis as unknown as Fake).graeaeFakeMedia.screenAudio)).toBe(true);

  // A name watches the screen and the webcam together. A share with sound says nothing of it.
  await inBar(mia).getByRole("button", { name: "Share webcam" }).click();
  await here.getByRole("button", { name: "Mia", exact: true }).click();
  await expect(stage.getByRole("img", { name: "Mia’s screen, with no picture" })).toBeVisible();
  await expect(stage.getByRole("img", { name: "Mia’s webcam, with no picture" })).toBeVisible();
  await expect(stage.getByText("video only")).toHaveCount(0);
  await expect(mia.getByText("Owner watching")).toHaveCount(2);

  // Stop ends it for everyone.
  await mia.getByRole("button", { name: "Stop sharing your screen" }).click();
  await expect(miasScreen).toHaveCount(0);
  await expect(stage.getByRole("img", { name: "Mia’s screen, with no picture" })).toHaveCount(0);

  // Afterwards, straight to the picker: no notice.
  await shareScreen.click();
  await expect(mia.getByRole("img", { name: "Your screen, with no picture" })).toBeVisible();
  await expect(notice).toHaveCount(0);
  // Following Mia, the owner gets the new screen by itself.
  await expect(stage.getByRole("img", { name: "Mia’s screen, with no picture" })).toBeVisible();

  // The browser's own "stop sharing" bar ends it too, as does closing the shared tab.
  await browserEndsScreen(mia);
  await expect(mia.getByRole("img", { name: "Your screen, with no picture" })).toHaveCount(0);
  await expect(stage.getByRole("img", { name: "Mia’s screen, with no picture" })).toHaveCount(0);
  await expect(shareScreen).toBeEnabled();

  // Closing the picker without picking shares nothing and says nothing.
  await picks(mia, "cancel");
  await shareScreen.click();
  await expect(shareScreen).toBeEnabled();
  await expect(mia.getByText("didn’t start")).toHaveCount(0);
  await expect(miasScreen).toHaveCount(0);

  // A whole screen is video only: one line tells the sharer, and viewers see "video only".
  await picks(mia, { surface: "screen", audio: false });
  await shareScreen.click();
  await expect(mia.getByText("Video only. No one hears this share.")).toBeVisible();
  await expect(mia.getByRole("button", { name: "Turn your screen audio off" })).toHaveCount(0);
  await expect(stage.getByRole("img", { name: "Mia’s screen, with no picture" })).toBeVisible();
  await expect(stage.getByText("video only")).toBeVisible();

  // One screen share per member: another tab of Mia's cannot start a second, only offer to take this one over.
  const second = await mia.context().newPage();
  await second.goto(owner.url());
  await inBar(second).getByRole("button", { name: "Share screen" }).click();
  const offer = second.getByRole("dialog", { name: "Your screen is already live" });
  await offer.getByRole("button", { name: "Cancel" }).click();
  await expect(offer).toHaveCount(0);
  expect(await asked(second)).toEqual([]);
  await second.close();

  // Leaving ends it.
  await mia.close();
  await expect(miasScreen).toHaveCount(0);
  await expect(stage.getByRole("img", { name: "Mia’s screen, with no picture" })).toHaveCount(0);
});

test("on Firefox the notice says a screen share is video only, and the collapsed rail still shares a screen", async ({
  browser,
  baseURL,
}) => {
  const { owner, join } = await ownerInRoom(browser, baseURL);
  const oli = await join("Oli", "firefox");
  const here = owner.getByRole("region", { name: "Here" });

  await oli.getByRole("button", { name: "Hide the bar" }).click();
  const rail = oli.getByRole("complementary", { name: "People" });
  await rail.getByRole("button", { name: "Share screen" }).click();
  const notice = oli.getByRole("dialog", { name: "Before you pick" });
  await expect(notice).toContainText(
    "In Firefox, a screen share is video only and may be less smooth. A Chromium browser such as Chrome sends sound too.",
  );
  await expect(notice).not.toContainText("A tab or a game’s window sends its sound");
  await notice.getByRole("button", { name: "Choose what to share" }).click();

  // Firefox is asked for no audio, so even a window comes back video only.
  await expect(here.getByRole("button", { name: "Watch Oli’s screen" })).toBeVisible();
  expect(await asked(oli)).toMatchObject([{ audio: false }]);
  await oli.getByRole("button", { name: "Show the bar" }).click();
  await expect(oli.getByText("Video only. No one hears this share.")).toBeVisible();
  await expect(inBar(oli).getByRole("button", { name: "Stop sharing your screen" })).toBeVisible();
});

test("the gear and your own name open their pages over the room, so a live share and watching carry on", async ({
  browser,
  baseURL,
}) => {
  const { owner, join } = await ownerInRoom(browser, baseURL);
  const uma = await join("Uma");
  const room = owner.url();
  const sockets: string[] = [];
  owner.on("websocket", (socket) => sockets.push(new URL(socket.url()).pathname));

  // The owner shares a screen, and Uma watches it.
  await inBar(owner).getByRole("button", { name: "Share screen" }).click();
  const notice = owner.getByRole("dialog", { name: "Before you pick" });
  await notice.getByRole("button", { name: "Choose what to share" }).click();
  await expect(inBar(owner).getByRole("button", { name: "Stop sharing your screen" })).toBeVisible();
  await uma.getByRole("region", { name: "Here" }).getByRole("button", { name: "Watch Owner’s screen" }).click();
  const watched = uma.getByRole("main", { name: "Stage" }).getByRole("img", { name: "Owner’s screen, with no picture" });
  await expect(watched).toBeVisible();

  // The gear opens the owner page over the room, in the same tab, with the focus in it.
  const gear = owner.getByRole("link", { name: "Owner page" });
  await gear.click();
  const ownerPanel = owner.getByRole("dialog", { name: "Owner" });
  await expect(ownerPanel.getByRole("heading", { name: "People", level: 1 })).toBeVisible();
  await expect(owner).toHaveURL(/\/owner\/people$/);
  await expect(ownerPanel).toBeFocused();
  await expect(ownerPanel).toHaveAttribute("aria-modal", "true");
  expect(owner.context().pages()).toHaveLength(1);
  // The room is under it, out of reach: its keys do nothing meanwhile.
  await expect(owner.locator("[inert]").filter({ has: inBar(owner) })).toHaveCount(1);
  await owner.keyboard.press("[");
  // Uma still watches the owner's share.
  await expect(watched).toBeVisible();

  // Moving between sections, then the close button: back to the room past every step at
  // once, with the share still live, the focus back on the gear, and the bar as it was.
  await ownerPanel.getByRole("navigation", { name: "Owner page" }).getByRole("link", { name: "Invites" }).click();
  await expect(ownerPanel.getByRole("heading", { name: "Invites", level: 1 })).toBeVisible();
  await ownerPanel.getByRole("navigation", { name: "Owner page" }).getByRole("link", { name: "Rooms" }).click();
  await expect(ownerPanel.getByRole("heading", { name: "Rooms", level: 1 })).toBeVisible();
  await ownerPanel.getByRole("button", { name: "Close" }).click();
  await expect(ownerPanel).toHaveCount(0);
  await expect(owner).toHaveURL(room);
  await expect(inBar(owner).getByRole("button", { name: "Stop sharing your screen" })).toBeVisible();
  await expect(owner.getByRole("button", { name: "Hide the bar" })).toBeVisible();
  await expect(gear).toBeFocused();
  // Forward opens it again, one step at a time; Escape closes it. (The pointer that pressed
  // Close leaves first: still on it, it opens Close's tooltip, which Escape would close first.)
  await owner.goForward();
  await expect(ownerPanel.getByRole("heading", { name: "People", level: 1 })).toBeVisible();
  await owner.mouse.move(0, 0);
  await owner.keyboard.press("Escape");
  await expect(ownerPanel).toHaveCount(0);
  await expect(owner).toHaveURL(room);

  // With the pointer on Close, its tooltip open, the first Escape closes the tooltip alone and
  // the second the panel.
  await gear.click();
  await expect(ownerPanel.getByRole("heading", { name: "People", level: 1 })).toBeVisible();
  await ownerPanel.getByRole("button", { name: "Close" }).hover();
  const closeTip = owner.locator('[data-slot="tooltip-content"]:not([data-state="closed"])');
  await expect(closeTip).toHaveText(/^Close/);
  await owner.keyboard.press("Escape");
  await expect(closeTip).toHaveCount(0);
  await expect(ownerPanel).toBeVisible();
  await owner.keyboard.press("Escape");
  await expect(ownerPanel).toHaveCount(0);
  await expect(owner).toHaveURL(room);
  await owner.mouse.move(0, 0);

  // A confirm open in it takes Escape first.
  await gear.click();
  await ownerPanel.getByRole("region", { name: "Members" }).getByRole("button", { name: /^Uma\b/ }).click();
  await ownerPanel.getByRole("complementary", { name: "Uma" }).getByRole("checkbox", { name: /^First room/ }).click();
  const untick = owner.getByRole("alertdialog", { name: "Remove Uma from First room?" });
  await expect(untick).toBeVisible();
  await owner.keyboard.press("Escape");
  await expect(untick).toHaveCount(0);
  await expect(ownerPanel).toBeVisible();
  // Back closes it too.
  await owner.goBack();
  await expect(ownerPanel).toHaveCount(0);
  await expect(owner).toHaveURL(room);
  await expect(inBar(owner).getByRole("button", { name: "Stop sharing your screen" })).toBeVisible();
  // The room kept its one socket all along: opening and closing never reloaded it.
  expect(sockets.filter((path) => path === "/api/socket")).toHaveLength(0);

  // Uma's own name opens "You" over the room, with Uma's watching kept; a click on the
  // dimmed room closes it.
  await uma.getByRole("link", { name: "Uma · you" }).click();
  const youPanel = uma.getByRole("dialog", { name: "You" });
  await expect(youPanel.getByRole("heading", { name: "You" })).toBeVisible();
  await expect(uma).toHaveURL(/\/you$/);
  await expect(watched).toBeVisible();
  await uma.mouse.click(4, 4);
  await expect(youPanel).toHaveCount(0);
  await expect(uma).toHaveURL(room);
  await expect(uma.getByRole("region", { name: "Here" }).getByRole("button", { name: "Stop watching Owner’s screen" })).toBeVisible();
  await expect(watched).toBeVisible();

  // A reload keeps the overlay over the room, and closing still goes back to the room.
  await gear.click();
  await expect(ownerPanel.getByRole("heading", { name: "People", level: 1 })).toBeVisible();
  await owner.reload();
  await expect(ownerPanel.getByRole("heading", { name: "People", level: 1 })).toBeVisible();
  await expect(owner.locator("[inert]").getByRole("heading", { name: "First room" })).toHaveCount(1);
  await expect(owner).toHaveURL(/\/owner\/people$/);
  await ownerPanel.getByRole("button", { name: "Close" }).click();
  await expect(owner).toHaveURL(room);
  await expect(owner.getByRole("heading", { name: "First room" })).toBeVisible();

  // Opened fresh, it sits over what `/` shows: for Uma, with one room, that room. The
  // address stays the overlay's until it closes.
  const fresh = await uma.context().newPage();
  await fresh.goto("/you");
  await expect(fresh.getByRole("dialog", { name: "You" }).getByRole("heading", { name: "You" })).toBeVisible();
  await expect(fresh).toHaveURL(/\/you$/);
  await expect(fresh.locator("[inert]").getByRole("heading", { name: "First room" })).toHaveCount(1);
  await fresh.getByRole("dialog", { name: "You" }).getByRole("button", { name: "Close" }).click();
  await expect(fresh).toHaveURL(room);
  await expect(fresh.getByRole("region", { name: "Here" }).getByRole("link", { name: "Uma · you" })).toBeVisible();
});

test("Share screen names its key in a tooltip, as the rail's buttons do, not beside its label", async ({ browser, baseURL }) => {
  const { owner } = await ownerInRoom(browser, baseURL);
  const bar = owner.getByRole("complementary", { name: "People" });
  const shareScreen = bar.getByRole("button", { name: "Share screen", exact: true });

  // The label is the action alone, so it sits as "Share webcam"'s does; the key is announced.
  await expect(shareScreen).toBeVisible();
  await expect(shareScreen).toHaveAttribute("aria-keyshortcuts", "S");
  const tooltip = owner.locator('[data-slot="tooltip-content"]:not([data-state="closed"])').filter({ hasText: "Share screen" });
  await shareScreen.hover();
  await expect(shareScreen).toHaveAccessibleDescription("Share screen S");
  await expect(tooltip).toHaveCount(1);

  // The key does what the tooltip says, and the tooltip, open under the pointer, shuts as the
  // notice opens where it showed: gone on the notice's first frame, not fading out over it.
  const barFrame = await tooltipBesideDialog(owner, "Before you pick", "Share screen");
  await owner.keyboard.press("s");
  const notice = owner.getByRole("dialog", { name: "Before you pick" });
  await expect(notice).toBeVisible();
  await expect(tooltip).toHaveCount(0);
  expect(await barFrame()).toBe(false);
  await notice.getByRole("button", { name: "Cancel" }).click();
  await owner.mouse.move(0, 0);

  // Folded into the rail, it is an icon named the same way, with the same key, and its tooltip
  // shuts the same way.
  await owner.getByRole("button", { name: "Hide the bar" }).click();
  const railScreen = bar.getByRole("button", { name: "Share screen", exact: true });
  await expect(railScreen).toHaveAttribute("aria-keyshortcuts", "S");
  await railScreen.hover();
  await expect(railScreen).toHaveAccessibleDescription("Share screen S");
  await expect(tooltip).toHaveCount(1);
  const railFrame = await tooltipBesideDialog(owner, "Before you pick", "Share screen");
  await owner.keyboard.press("s");
  await expect(notice).toBeVisible();
  await expect(tooltip).toHaveCount(0);
  expect(await railFrame()).toBe(false);
});

test("the one-key shortcuts turn off on “You”: then neither key does anything, or is named, until they are on again", async ({
  browser,
  baseURL,
}) => {
  const { owner } = await ownerInRoom(browser, baseURL);
  const bar = owner.getByRole("complementary", { name: "People" });
  const shareScreen = bar.getByRole("button", { name: "Share screen", exact: true });
  const hide = owner.getByRole("button", { name: "Hide the bar" });
  const notice = owner.getByRole("dialog", { name: "Before you pick" });
  const you = owner.getByRole("dialog", { name: "You" });
  const choice = you.getByRole("radiogroup", { name: "Keyboard shortcuts" });

  // On until turned off, on "You".
  await expect(hide).toHaveAttribute("aria-keyshortcuts", "[");
  await owner.getByRole("link", { name: "Owner · you" }).click();
  await expect(choice.getByRole("radio", { name: "On" })).toHaveAttribute("aria-checked", "true");
  await expect(choice).toHaveAccessibleDescription("In a room, single keys hide or show the bar, share your screen and open a surprise.");
  await choice.getByRole("radio", { name: "Off" }).click();
  await expect(choice.getByRole("radio", { name: "Off" })).toHaveAttribute("aria-checked", "true");
  await you.getByRole("button", { name: "Close" }).click();
  await expect(you).toHaveCount(0);

  // Off: neither key is named, and neither does a thing; still so after a reload.
  for (const pass of ["now", "after a reload"]) {
    if (pass !== "now") await owner.reload();
    await expect(shareScreen, pass).not.toHaveAttribute("aria-keyshortcuts");
    await expect(hide, pass).not.toHaveAttribute("aria-keyshortcuts");
    await shareScreen.hover();
    await expect(shareScreen, pass).toHaveAccessibleDescription("");
    await owner.mouse.move(0, 0);
    await owner.keyboard.press("s");
    await owner.keyboard.press("[");
    await expect(hide, pass).toBeVisible();
    await expect(notice, pass).toHaveCount(0);
  }

  // On again: both work.
  await owner.getByRole("link", { name: "Owner · you" }).click();
  await choice.getByRole("radio", { name: "On" }).click();
  await you.getByRole("button", { name: "Close" }).click();
  await expect(shareScreen).toHaveAttribute("aria-keyshortcuts", "S");
  await owner.keyboard.press("s");
  await expect(notice).toBeVisible();
  await notice.getByRole("button", { name: "Cancel" }).click();
  await owner.keyboard.press("[");
  const show = owner.getByRole("button", { name: "Show the bar" });
  await expect(show).toHaveAttribute("aria-keyshortcuts", "[");

  // The You menu goes with the side it was opened on.
  await show.click();
  await owner.getByRole("button", { name: "You", exact: true }).click();
  await expect(owner.getByRole("menu")).toBeVisible();
  await owner.keyboard.press("[");
  await expect(show).toBeFocused();
  await expect(owner.getByRole("menu")).toHaveCount(0);
});

test("a tab that watches share after share on one media connection gets every new one", async ({ browser, baseURL }) => {
  // Each pull leaves its media sections on the watcher's connection, so its answers grow
  // some 2,340 bytes a screen share with sound. A real tab's 28th answer outgrew what the
  // instance took, and its watches after that never came (ticket 56).
  test.setTimeout(120_000);
  const { owner, join } = await ownerInRoom(browser, baseURL);
  const ivo = await join("Ivo");
  const here = owner.getByRole("region", { name: "Here" });
  const picture = owner.getByRole("main", { name: "Stage" }).getByRole("img", { name: "Ivo’s screen, with no picture" });
  const shareScreen = inBar(ivo).getByRole("button", { name: "Share screen" });
  const watch = here.getByRole("button", { name: "Watch Ivo’s screen" });

  await shareScreen.click();
  await ivo.getByRole("dialog", { name: "Before you pick" }).getByRole("button", { name: "Choose what to share" }).click();
  for (let share = 1; share <= 32; share++) {
    await expect(watch, `share ${share} could not be watched`).toBeVisible();
    await watch.click();
    await expect(picture, `share ${share} was not watched`).toBeVisible();
    await ivo.getByRole("button", { name: "Stop sharing your screen" }).click();
    await expect(picture).toHaveCount(0);
    await shareScreen.click();
  }
});
