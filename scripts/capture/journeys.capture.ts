// The states `?sample` does not have, reached through real journeys on the fake-media
// build, as Seam 2 runs it. Fake media has no pictures, so tiles and previews here are
// empty; the room's look with pictures is in samples.capture.ts. One instance, started
// empty, and one long journey through it, since each state builds on the last.

import { expect, test, type Browser, type BrowserContext, type Page } from "@playwright/test";
import { GIGABYTE, type CreateInviteAnswer, type UsageAnswer } from "../../src/shared/api.ts";
import type { FakeMediaControl } from "../../src/app/lib/media/fake-control.ts";
import type { StatsEntry } from "../../src/app/lib/media/sending.ts";
import { inBar, SETUP_SECRET } from "../../test/browser/app.ts";
import { shoot as shootIn, shootPhase, shootTimed, SIZES, THEMES, type ShootOptions } from "./shoot.ts";

/**
 * The journey is driven in Dark, whichever themes it shoots: each shot is taken in the
 * chosen themes, then the page goes back to Dark for the next step. Left in the first of
 * them, as `shoot` otherwise leaves a page, `GRAEAE_CAPTURE_THEMES=persona4` alone would put
 * the rest of the journey on Persona 4's copy (it follows the painted theme, see
 * `applyTheme`), where "Share screen" is "Broadcast screen" and its locators find nothing.
 */
const shoot = (page: Page, name: string, options: ShootOptions = {}) => shootIn(page, name, { rest: "dark", ...options });

type Fake = { graeaeFakeMedia: FakeMediaControl };

const opened: BrowserContext[] = [];

test.afterEach(async () => {
  await Promise.all(opened.flatMap((context) => context.pages().map((page) => page.close())));
  await Promise.all(opened.splice(0).map((context) => context.close()));
});

async function newBrowser(browser: Browser, baseURL: string | undefined): Promise<BrowserContext> {
  const context = await browser.newContext({ baseURL, viewport: { width: 1920, height: 953 } });
  // Its tabs report every 5 seconds, not once a minute, so the budget states come in time.
  await context.addInitScript(() => {
    (globalThis as { graeaeFakeMedia?: Partial<FakeMediaControl> }).graeaeFakeMedia = { reportEvery: 5_000 };
  });
  opened.push(context);
  return context;
}

const stageOf = (page: Page) => page.getByRole("main", { name: "Stage" });
const hereOf = (page: Page) => page.getByRole("region", { name: "Here", exact: true }); // base-copy: the journey is driven in Dark between shots

/**
 * Turns `page`'s browser language to `locale` and back, for a state's pt-BR shot: the same
 * tab, so the state shot is the same one. A second tab of the same member would take the
 * room from the first.
 */
const speak = (page: Page, locale: string) =>
  page.evaluate(`{
    Object.defineProperty(navigator, "languages", { get: () => [${JSON.stringify(locale)}], configurable: true });
    window.dispatchEvent(new Event("languagechange"));
  }`);

async function shareWebcam(page: Page) {
  await inBar(page).getByRole("button", { name: "Share webcam" }).click(); // base-copy: the journey is driven in Dark between shots
  await expect(page.getByRole("button", { name: "Stop sharing your webcam" })).toBeVisible();
}

/** Shares a screen through the first-time notice, on the fake picker's default: a tab with its sound. */
async function shareScreen(page: Page) {
  await inBar(page).getByRole("button", { name: "Share screen" }).click(); // base-copy: the journey is driven in Dark between shots
  await page.getByRole("dialog", { name: "Before you pick" }).getByRole("button", { name: "Choose what to share" }).click();
  await expect(page.getByRole("button", { name: "Stop sharing your screen" })).toBeVisible();
}

/** The browser's statistics of `page`'s live screen share, `count` readings 2 seconds apart from `from` seconds. */
async function readings(page: Page, count: number, entries: StatsEntry[], from: number) {
  await page.evaluate(
    ({ count, entries, from }) => {
      for (let i = 0; i < count; i++)
        (globalThis as unknown as Fake).graeaeFakeMedia.stats("screen", entries, (from + i * 2) * 1000);
    },
    { count, entries, from },
  );
}

/** A Chromium screen share's two qualities as the browser reports them. */
function sent({ fps = 60, software = false } = {}): StatsEntry[] {
  const each = { powerEfficientEncoder: !software, qualityLimitationReason: "none" };
  return [
    { type: "media-source", kind: "video", framesPerSecond: fps },
    { type: "outbound-rtp", kind: "video", rid: "f", active: true, ...each },
    { type: "outbound-rtp", kind: "video", rid: "h", active: true, ...each },
  ];
}

test("every state of the room and the owner page the samples lack", async ({ browser, baseURL }) => {
  test.setTimeout(1_800_000);

  // A stranger: every address is "nothing here", a refused setup secret included.
  const stranger = await (await newBrowser(browser, baseURL)).newPage();
  await stranger.goto("/somewhere-else");
  await expect(stranger.getByRole("heading", { name: "Nothing here" })).toBeVisible();
  await shoot(stranger, "nothing-here--stranger");
  // Done with: each browser kept open adds a renderer under the agent's memory cap.
  await stranger.context().close();

  // Setup. This instance has every secret, so the answer gains two missing ones, as a
  // deploy without them would say; the owner is made all the same.
  const ownerContext = await newBrowser(browser, baseURL);
  await ownerContext.grantPermissions(["clipboard-read", "clipboard-write"]);
  const owner = await ownerContext.newPage();
  await owner.route("**/api/setup", async (route) => {
    const response = await route.fetch();
    await route.fulfill({ response, json: { ...(await response.json()), missing: ["TURN_KEY_ID", "TURN_KEY_TOKEN"] } });
  });
  await owner.goto(`/setup#${SETUP_SECRET}`);
  await expect(owner.getByRole("heading", { name: "This browser is yours, but secrets are missing" })).toBeVisible();
  await shoot(owner, "setup--secrets-missing");
  await owner.unroute("**/api/setup");
  await owner.getByRole("button", { name: "Go to the room" }).click();
  await expect(owner.getByRole("heading", { name: "First room" })).toBeVisible();
  const room = owner.url();
  // The click left the pointer over the stage: off it, so no card shows its hover.
  await owner.mouse.move(0, 0);
  await shoot(owner, "room--owner-alone");
  // Pressed on the empty stage, the first screen share asks there.
  await stageOf(owner).getByRole("button", { name: "Share screen" }).click(); // base-copy: the journey is driven in Dark between shots
  const stageNotice = stageOf(owner).getByRole("dialog", { name: "Before you pick" });
  await expect(stageNotice).toBeVisible();
  // The set steps down for the notice, which can bring a card under the pointer: off it.
  await owner.mouse.move(0, 0);
  await shoot(owner, "room--stage-notice");
  // The same note in Brazilian Portuguese, the longer copy.
  await speak(owner, "pt-BR");
  await expect(owner.getByRole("main", { name: "Palco" }).getByRole("dialog", { name: "Antes de escolher" })).toBeVisible();
  await shoot(owner, "room--stage-notice-ptbr");
  await speak(owner, "en");
  await stageNotice.getByRole("button", { name: "Cancel" }).click();
  // Sharing alone: the stage says only you are, then the webcam stops again.
  await shareWebcam(owner);
  await expect(stageOf(owner).getByRole("heading", { name: "Only you are sharing." })).toBeVisible();
  await shoot(owner, "room--only-you");
  await inBar(owner).getByRole("button", { name: "Stop sharing your webcam" }).click();
  await expect(inBar(owner).getByRole("button", { name: "Share webcam" })).toBeVisible(); // base-copy: the journey is driven in Dark between shots

  /** A member joins from their own browser. `gated` routes their socket through a switch that can go dead. */
  async function join(name: string, gated?: { online: boolean }): Promise<Page> {
    const made = await ownerContext.request.post("/api/owner/invites", { data: { name } });
    expect(made.status(), "the invite was refused").toBe(200);
    const { invite } = (await made.json()) as CreateInviteAnswer;
    const page = await (await newBrowser(browser, baseURL)).newPage();
    if (gated)
      await page.routeWebSocket(/\/api\/socket/, (socket) => {
        if (!gated.online) return;
        const instance = socket.connectToServer();
        socket.onMessage((message) => gated.online && instance.send(message));
        instance.onMessage((message) => gated.online && socket.send(message));
        socket.onClose((code, reason) => {
          if (gated.online) void instance.close({ code, reason });
        });
      });
    await page.goto(`/invite/${invite.code}`);
    await page.getByRole("button", { name: `Join as ${name}` }).click();
    // Slow when the machine is busy: the join can take several seconds on the dev server.
    await expect(page).toHaveURL(room, { timeout: 20_000 });
    await expect(page.getByRole("link", { name: `${name} · you` })).toBeVisible({ timeout: 20_000 });
    return page;
  }

  // Four members: Bia and Caio share screens with sound, Bia and Duda webcams.
  const bia = await join("Bia");
  await shareScreen(bia);
  await shareWebcam(bia);
  const caio = await join("Caio");
  await shareScreen(caio);
  const dudaLine = { online: true };
  const duda = await join("Duda", dudaLine);
  await shareWebcam(duda);
  await join("Eli");
  // The empty stage offers each live share.
  await expect(stageOf(owner).getByRole("button", { name: "Watch Duda's webcam" })).toBeVisible();
  await shoot(owner, "room--choices");

  // The owner's first screen share asks first.
  await inBar(owner).getByRole("button", { name: "Share screen" }).click(); // base-copy: the journey is driven in Dark between shots
  const notice = owner.getByRole("dialog", { name: "Before you pick" });
  await expect(notice).toBeVisible();
  await shoot(owner, "room--screen-notice");
  await notice.getByRole("button", { name: "Cancel" }).click();
  await shareWebcam(owner);

  // Following Eli, who shares nothing: the stage waits on them. Watching everything, next, ends it.
  const followEli = hereOf(owner).getByRole("button", { name: "Eli", exact: true });
  await followEli.click();
  await expect(followEli).toHaveAttribute("aria-pressed", "true");
  await expect(stageOf(owner).getByRole("button", { name: "Watch Duda's webcam" })).toHaveCount(0);
  await shoot(owner, "room--following-idle");

  // Watching everything: four shares, no pictures.
  const stage = stageOf(owner);
  await owner.getByRole("group", { name: "Watch" }).getByRole("button", { name: "Watch everything" }).click();
  await expect(stage.getByRole("figure")).toHaveCount(4);
  await owner.mouse.move(0, 0);
  await shoot(owner, "room--everything");

  // The hover pill on a screen with sound, beside another with sound: mute, volume, "Hear only".
  const biaScreen = stage
    .getByRole("figure")
    .filter({ has: owner.getByRole("img", { name: "Bia's screen, with no picture" }) });
  await shoot(owner, "room--hover-sound", { redo: () => biaScreen.hover() });
  await biaScreen.hover();
  await stage.getByRole("button", { name: "Mute Bia's screen" }).click();
  await owner.mouse.move(0, 0);
  await shoot(owner, "room--muted-caption");
  await biaScreen.hover();
  await stage.getByRole("button", { name: "Unmute Bia's screen" }).click();

  // Focused, with the strip, and the strip's smaller pill.
  await biaScreen.hover();
  await stage.getByRole("button", { name: "Focus Bia's screen" }).click();
  await expect(stage.getByRole("button", { name: "Back to the grid" })).toBeAttached();
  await owner.mouse.move(0, 0);
  await shoot(owner, "room--focus");
  const stripTile = stage.getByRole("figure").last();
  await shoot(owner, "room--focus-strip-hover", { redo: () => stripTile.hover() });
  await stage.getByRole("figure").first().hover();
  await stage.getByRole("button", { name: "Back to the grid" }).click();

  // The rail, with everyone in it.
  await owner.getByRole("button", { name: "Hide the bar" }).click();
  await expect(owner.getByRole("button", { name: "Show the bar" })).toBeVisible();
  await owner.mouse.move(0, 0);
  await shoot(owner, "room--rail");
  await owner.getByRole("button", { name: "Show the bar" }).click();

  // The sharer's side: own previews with their watchers, and the notes.
  const own = bia.getByRole("figure").filter({ has: bia.getByRole("button", { name: "Stop sharing your screen" }) });
  await expect(bia.getByText("Owner watching").first()).toBeVisible();
  await shoot(bia, "room--sharer");
  await readings(bia, 5, sent({ fps: 48, software: true }), 0);
  await expect(own.getByText(/Capturing at 48 fps/)).toBeVisible();
  await shoot(bia, "room--sharer-notes");

  // A second tab of Bia's, offered the webcam she shares from the first.
  const biaTab = await bia.context().newPage();
  await biaTab.goto(room);
  await expect(biaTab.getByRole("link", { name: "Bia · you" })).toBeVisible();
  await inBar(biaTab).getByRole("button", { name: "Share webcam" }).click(); // base-copy: the journey is driven in Dark between shots
  await expect(biaTab.getByRole("dialog", { name: "Your webcam is already live" })).toBeVisible(); // base-copy: the journey is driven in Dark between shots
  await shoot(biaTab, "room--handover-offer");
  await biaTab.getByRole("dialog", { name: "Your webcam is already live" }).getByRole("button", { name: "Cancel" }).click(); // base-copy: the journey is driven in Dark between shots
  await biaTab.close();

  // Duda's line goes dead: her own tab shows "Reconnecting…" after about 3 seconds, and the
  // others see her as reconnecting after about 10.
  dudaLine.online = false;
  await expect(duda.getByText("Reconnecting…")).toBeVisible({ timeout: 15_000 });
  await shoot(duda, "room--reconnecting-pill");
  // The pill's tick in motion: its square turns 45° a step, so it has two looks, upright
  // (the shot above, animations at their start) and a diamond, held here at its first step;
  // then two frames under reduced motion, where it holds still, upright.
  await shootPhase(duda, "room--reconnecting-pill-tick-diamond", 0.15);
  await duda.emulateMedia({ reducedMotion: "reduce" });
  await shootTimed(duda, "room--reconnecting-pill-reduced-motion", "room--reconnecting-pill-reduced-motion-450ms", 450);
  await duda.emulateMedia({ reducedMotion: null });
  await expect(hereOf(owner).getByRole("button", { name: /^Duda/ })).toContainText("· reconnecting", { timeout: 20_000 });
  await owner.mouse.move(0, 0);
  await shoot(owner, "room--member-reconnecting");
  dudaLine.online = true;
  await expect(hereOf(owner).getByRole("button", { name: /^Duda/ })).not.toContainText("reconnecting", { timeout: 15_000 });

  // The owner page over the busy room, from the gear, with everyone present.
  await inBar(owner).getByRole("link", { name: "Owner page" }).click();
  const members = owner.getByRole("region", { name: "Members" });
  await expect(members.getByRole("button", { name: /^Bia\b/ })).toContainText("Here now");
  await shoot(owner, "owner--people");
  await members.getByRole("button", { name: /^Bia\b/ }).click();
  const panel = owner.getByRole("complementary", { name: "Bia" });
  await expect(panel).toBeVisible();
  await shoot(owner, "owner--people-member");
  await panel.getByRole("checkbox", { name: /^First room/ }).click();
  const untick = owner.getByRole("alertdialog", { name: "Remove Bia from First room?" });
  await expect(untick).toBeVisible();
  await shoot(owner, "owner--untick-confirm");
  await untick.getByRole("button", { name: "Cancel" }).click();
  await panel.getByRole("button", { name: "Remove from graeae" }).click();
  const removal = owner.getByRole("alertdialog", { name: "Remove Bia from graeae?" });
  await expect(removal).toBeVisible();
  await shoot(owner, "owner--removal-modal");
  await removal.getByRole("button", { name: "Cancel" }).click();

  await owner.getByRole("navigation", { name: "Owner page" }).getByRole("link", { name: "Invites" }).click();
  const form = owner.getByRole("form", { name: "New invite" });
  await form.getByLabel("Display name").fill("Fê");
  await form.getByRole("button", { name: "Create and copy link" }).click();
  await expect(owner.getByText("Fê's link is on your clipboard")).toBeVisible();
  const link = (await owner.getByLabel("Invite link").textContent())!.trim();
  await shoot(owner, "owner--invites");

  await owner.getByRole("navigation", { name: "Owner page" }).getByRole("link", { name: "Rooms" }).click(); // base-copy: the journey is driven in Dark between shots
  await owner.getByLabel("Room name").fill("Late shift");
  await owner.getByRole("button", { name: "Create room" }).click();
  await expect(owner.getByRole("region", { name: "Every room" }).getByRole("listitem", { name: "Late shift" })).toBeVisible();
  await shoot(owner, "owner--rooms");

  await owner.getByRole("navigation", { name: "Owner page" }).getByRole("link", { name: "Usage" }).click();
  const budgetForm = owner.getByRole("form", { name: "Usage budget" });
  const budgetField = budgetForm.getByRole("spinbutton", { name: "GB a month" });
  await expect(budgetField).toHaveValue("1000");
  await shoot(owner, "owner--usage");
  await budgetField.fill("2000");
  await budgetForm.getByRole("button", { name: "Save" }).click();
  const raise = owner.getByRole("alertdialog");
  await expect(raise).toBeVisible();
  await shoot(owner, "owner--raise-confirm");
  await raise.getByRole("button", { name: "Cancel" }).click();
  // Gone before Escape, or a confirm still closing takes the key and the owner page stays.
  await expect(raise).toHaveCount(0);

  await owner.keyboard.press("Escape");
  await expect(owner.getByRole("dialog", { name: "Owner" })).toHaveCount(0);

  // "You" over the busy room, from the owner's own row.
  await hereOf(owner).getByRole("link", { name: /^Owner/ }).click();
  await expect(owner.getByRole("dialog", { name: "You" }).getByLabel("Your devices").getByRole("listitem")).not.toHaveCount(0);
  await shoot(owner, "you--owner");
  await owner.keyboard.press("Escape");
  await expect(owner.getByRole("dialog", { name: "You" })).toHaveCount(0);

  // The list of rooms, with real data: two rooms now, so the root lists them, and the
  // owner page and "You" over it.
  const admin = await ownerContext.newPage();
  await admin.goto("/");
  await expect(admin.getByRole("link", { name: /Late shift/ })).toBeVisible();
  await shoot(admin, "rooms--list");
  await admin.getByRole("link", { name: "Owner page" }).click();
  await expect(admin.getByRole("dialog", { name: "Owner" }).getByRole("heading", { name: "People" })).toBeVisible({ timeout: 20_000 });
  await shoot(admin, "owner--people-over-list");
  await admin.keyboard.press("Escape");
  await admin.getByRole("button", { name: "You", exact: true }).click();
  await admin.getByRole("menuitem", { name: "You" }).click();
  await expect(admin.getByRole("dialog", { name: "You" }).getByLabel("Your devices").getByRole("listitem")).not.toHaveCount(0, { timeout: 20_000 });
  await shoot(admin, "you--over-list");
  await admin.keyboard.press("Escape");
  await expect(admin.getByRole("dialog", { name: "You" })).toHaveCount(0);
  const fe = await (await newBrowser(browser, baseURL)).newPage();
  await fe.goto(link);
  await expect(fe.getByRole("button", { name: "Join as Fê" })).toBeVisible();
  await shoot(fe, "invite--fresh");
  // Done with: one browser fewer under the agent's memory cap, as the room stays busy.
  await fe.context().close();

  // Last, as it stops watching for everyone: the usage budget's strips and the stopped stage.
  const before = ((await (await ownerContext.request.get("/api/owner/usage")).json()) as UsageAnswer).used;
  const budget = Math.ceil(before / GIGABYTE) + 10;
  await admin.goto("/owner/usage");
  const adminBudget = admin.getByRole("form", { name: "Usage budget" });
  // Again until it holds: a fill before the page has its stored budget can be undone by it.
  await expect(async () => {
    await adminBudget.getByRole("spinbutton", { name: "GB a month" }).fill(String(budget));
    await adminBudget.getByRole("button", { name: "Save" }).click();
    await expect(admin.getByRole("region", { name: "This month" }).getByLabel("Usage budget")).toHaveText(
      `${budget.toLocaleString("en")} GB`,
      { timeout: 2_000 },
    );
  }).toPass({ timeout: 20_000 });
  const reach = (share: number) =>
    owner.evaluate((bytes) => ((globalThis as unknown as Fake).graeaeFakeMedia.bytes = bytes), Math.ceil(budget * share * GIGABYTE - before));
  const strip = (page: Page) => stageOf(page).getByRole("status").filter({ hasText: "usage budget" });

  // Each strip in Brazilian Portuguese too, the longer copy.
  const inPortuguese = async (page: Page, name: string, past: RegExp) => {
    await speak(page, "pt-BR");
    await expect(page.getByRole("main", { name: "Palco" }).getByRole("status").filter({ hasText: "orçamento de uso" })).toHaveText(past);
    await page.mouse.move(0, 0);
    await shoot(page, name);
    await speak(page, "en");
    await expect(stageOf(page)).toBeVisible();
  };

  await reach(0.82);
  await expect(strip(owner)).toHaveText(/past 80%/, { timeout: 15_000 });
  await owner.mouse.move(0, 0);
  await shoot(owner, "room--budget-80-owner");
  await inPortuguese(owner, "room--budget-80-owner-ptbr", /passou de 80%/);
  // The Usage section asks for its figures every so often; a reload asks at once.
  await admin.reload();
  await expect(admin.getByRole("region", { name: "This month" }).getByLabel("Used")).not.toHaveText("0 GB");
  await shoot(admin, "owner--usage-past-80");
  await reach(0.96);
  await expect(strip(caio)).toHaveText(/past 95%/, { timeout: 15_000 });
  await shoot(caio, "room--budget-95-member");
  await inPortuguese(caio, "room--budget-95-member-ptbr", /passou de 95%/);
  await expect(strip(owner)).toHaveText(/past 95%/, { timeout: 15_000 });
  await inPortuguese(owner, "room--budget-95-owner-ptbr", /passou de 95%/);
  // Both lanes at once: Duda's line goes dead under the 95% warning, on her empty stage, then
  // again while she watches everything. The grid does not always last through a cut (it
  // can go while the line is dead), so over the grid each size and theme is its own cut,
  // the grid held for a moment before the line goes, and checked again once shot: a cut
  // that lost it is cut again.
  await expect(strip(duda)).toHaveText(/past 95%/, { timeout: 15_000 });
  const dudaStage = stageOf(duda);
  const tiles = dudaStage.getByRole("figure");
  const cut = async (name: string, options: Pick<ShootOptions, "sizes" | "themes"> & { grid?: boolean } = {}) => {
    const { grid = false, ...only } = options;
    for (let attempt = 1; ; attempt++) {
      if (grid)
        await expect(async () => {
          if ((await tiles.count()) === 0) await dudaStage.getByRole("button", { name: "Watch everything" }).click({ timeout: 5_000 });
          await expect(tiles).not.toHaveCount(0);
          await duda.waitForTimeout(2_000);
          await expect(tiles).not.toHaveCount(0, { timeout: 100 });
        }).toPass({ timeout: 40_000 });
      dudaLine.online = false;
      await expect(duda.getByText("Reconnecting…")).toBeVisible({ timeout: 15_000 });
      await duda.mouse.move(0, 0);
      // Before the shot and after it: a grid there at both ends was there for it.
      let held = true;
      const holds = async () => void (held &&= (await tiles.count()) > 0);
      await shoot(duda, name, { ...only, redo: grid ? holds : undefined });
      if (grid) await holds();
      dudaLine.online = true;
      // Up to an unanswered heartbeat, the refusal check and the longest retry before the
      // next socket: about 14 seconds idle, more with four busy browsers.
      await expect(duda.getByText("Reconnecting…")).toBeHidden({ timeout: 45_000 });
      if (held) return;
      if (attempt === 3) throw new Error(`${name}: the grid went during the shot, three times`);
    }
  };
  await cut("room--reconnecting-budget");
  for (const size of SIZES) for (const theme of THEMES) await cut("room--reconnecting-budget-grid", { grid: true, sizes: [size], themes: [theme] });
  await reach(1.02);
  await expect(stageOf(owner).getByText("This month's usage budget is used up.")).toBeVisible({ timeout: 15_000 });
  await shoot(owner, "room--budget-used-up-owner");
  await expect(stageOf(caio).getByText("This month's usage budget is used up.")).toBeVisible();
  await shoot(caio, "room--budget-used-up-member");
});
