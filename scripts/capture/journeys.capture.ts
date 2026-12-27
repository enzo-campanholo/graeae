// The states `?sample` does not have, reached through real journeys on the fake-media
// build, as Seam 2 runs it. Fake media has no pictures, so tiles and previews here are
// empty; the room's look with pictures is in samples.capture.ts. One instance, started
// empty, and one long journey through it, since each state builds on the last.

import { expect, test, type Browser, type BrowserContext, type Page } from "@playwright/test";
import { GIGABYTE, type CreateInviteAnswer, type UsageAnswer } from "../../src/shared/api.ts";
import type { FakeMediaControl } from "../../src/app/lib/media/fake-control.ts";
import type { StatsEntry } from "../../src/app/lib/media/sending.ts";
import { endRun, inBar, SETUP_SECRET, SIDEWAYS, UPRIGHT } from "../../test/browser/app.ts";
import { shoot, SIZES } from "./shoot.ts";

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

/**
 * A new tab of `context` whose browser asks for Brazilian Portuguese, beside its English
 * tabs, so the journey's English steps go on as before.
 */
async function inPortuguese(context: BrowserContext): Promise<Page> {
  const page = await context.newPage();
  await page.addInitScript(() => {
    Object.defineProperty(Navigator.prototype, "languages", { get: () => ["pt-BR", "pt"] });
    Object.defineProperty(Navigator.prototype, "language", { get: () => "pt-BR" });
  });
  return page;
}

const stageOf = (page: Page) => page.getByRole("main", { name: "Stage" });
const hereOf = (page: Page) => page.getByRole("region", { name: "Here", exact: true });

async function shareWebcam(page: Page) {
  await inBar(page).getByRole("button", { name: "Share webcam" }).click();
  await expect(page.getByRole("button", { name: "Stop sharing your webcam" })).toBeVisible();
}

/** Shares a screen through the first-time notice, on the fake picker's default: a tab with its sound. */
async function shareScreen(page: Page) {
  await inBar(page).getByRole("button", { name: "Share screen" }).click();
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
  test.setTimeout(480_000);

  const ownerContext = await newBrowser(browser, baseURL);
  await ownerContext.grantPermissions(["clipboard-read", "clipboard-write"]);
  const owner = await ownerContext.newPage();
  await owner.goto(`/setup#${SETUP_SECRET}`);
  await expect(owner.getByRole("heading", { name: "First room" })).toBeVisible();
  const room = owner.url();
  await shoot(owner, "room--owner-alone");

  // A stranger: every address is "nothing here", now that there is an owner.
  const stranger = await (await newBrowser(browser, baseURL)).newPage();
  await stranger.goto("/somewhere-else");
  await expect(stranger.getByRole("heading", { name: "Nothing here" })).toBeVisible();
  await shoot(stranger, "nothing-here--stranger");

  // Pressed on the empty stage, the first screen share asks there.
  await stageOf(owner).getByRole("button", { name: "Share screen" }).click();
  const stageNotice = stageOf(owner).getByRole("dialog", { name: "Before you pick" });
  await expect(stageNotice).toBeVisible();
  await shoot(owner, "room--stage-notice");
  await stageNotice.getByRole("button", { name: "Cancel" }).click();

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
    await expect(page).toHaveURL(room);
    await expect(page.getByRole("link", { name: `${name} · you` })).toBeVisible();
    return page;
  }

  // The dino game, with "Reconnecting…" over the end of a run and its leaderboard.
  const bia = await join("Bia");
  await bia.keyboard.press("Space");
  await endRun(bia, 4820);
  await bia.keyboard.press("Escape");
  const eliLine = { online: true };
  const eli = await join("Eli", eliLine);
  await eli.keyboard.press("Space");
  await endRun(eli, 1977);
  await expect(stageOf(eli).getByRole("listitem")).toHaveCount(2);
  eliLine.online = false;
  await expect(stageOf(eli).getByText("Reconnecting…")).toBeVisible({ timeout: 15_000 });
  await shoot(eli, "room--dino-reconnecting", { sizes: [...SIZES, { width: 1366, height: 560 }, { width: 1024, height: 700 }, UPRIGHT] });
  eliLine.online = true;
  await expect(stageOf(eli).getByText("Reconnecting…")).toHaveCount(0, { timeout: 15_000 });
  await eli.keyboard.press("Escape");

  // With a share gone live meanwhile: it is offered at the end of the run, under the keys, and the
  // leaderboard is over the game.
  await stageOf(owner).getByRole("button", { name: "Surprise me" }).click();
  await owner.waitForFunction("globalThis.__dino?.activated");
  await owner.evaluate("globalThis.__dino.checkForCollision = () => null");
  await shareScreen(bia);
  await endRun(owner, 3187);
  await expect(stageOf(owner).getByRole("button", { name: "Watch Bia, screen" })).toBeVisible();
  await owner.waitForTimeout(2_000);
  await shoot(owner, "room--dino-share-live", { sizes: [...SIZES, { width: 1024, height: 700 }, UPRIGHT, SIDEWAYS] });
  await owner.setViewportSize(SIZES[0]);
  await owner.keyboard.press("Escape");
  await owner.mouse.move(0, 0);

  // Four members: Bia and Caio share screens with sound, Bia and Duda webcams.
  await shareWebcam(bia);
  const caio = await join("Caio");
  await shareScreen(caio);
  const dudaLine = { online: true };
  const duda = await join("Duda", dudaLine);
  await shareWebcam(duda);
  // The empty stage offers each live share.
  await expect(stageOf(owner).getByRole("button", { name: "Watch Duda, webcam" })).toBeVisible();
  await shoot(owner, "room--choices");

  // The owner's first screen share asks first.
  await inBar(owner).getByRole("button", { name: "Share screen" }).click();
  const notice = owner.getByRole("dialog", { name: "Before you pick" });
  await expect(notice).toBeVisible();
  await shoot(owner, "room--screen-notice");
  await notice.getByRole("button", { name: "Cancel" }).click();
  await shareWebcam(owner);

  // Watching everything: four shares, no pictures.
  const stage = stageOf(owner);
  await owner.getByRole("group", { name: "Watch" }).getByRole("button", { name: "Watch everything" }).click();
  await expect(stage.getByRole("figure")).toHaveCount(4);
  await owner.mouse.move(0, 0);
  await shoot(owner, "room--everything");

  // The hover pill on a screen with sound, beside another with sound: mute, volume, "Hear only".
  const biaScreen = stage
    .getByRole("figure")
    .filter({ has: owner.getByRole("img", { name: "Bia’s screen, with no picture" }) });
  await shoot(owner, "room--hover-sound", { redo: () => biaScreen.hover() });
  await biaScreen.hover();
  await stage.getByRole("button", { name: "Mute Bia’s screen" }).click();
  await owner.mouse.move(0, 0);
  await shoot(owner, "room--muted-caption");
  await biaScreen.hover();
  await stage.getByRole("button", { name: "Unmute Bia’s screen" }).click();

  // Focused, with the strip, and the strip's smaller pill.
  await biaScreen.hover();
  await stage.getByRole("button", { name: "Focus Bia’s screen" }).click();
  await expect(stage.getByRole("button", { name: "Show watched shares" })).toBeAttached();
  await owner.mouse.move(0, 0);
  await shoot(owner, "room--focus");
  const stripTile = stage.getByRole("figure").last();
  await shoot(owner, "room--focus-strip-hover", { redo: () => stripTile.hover() });
  await stage.getByRole("figure").first().hover();
  await stage.getByRole("button", { name: "Show watched shares" }).click();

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
  await expect(own.getByText(/Capturing at 48\u00A0fps/)).toBeVisible();
  await shoot(bia, "room--sharer-notes");

  // A second tab of Bia's, offered the webcam she shares from the first.
  const biaTab = await bia.context().newPage();
  await biaTab.goto(room);
  await expect(biaTab.getByRole("link", { name: "Bia · you" })).toBeVisible();
  await inBar(biaTab).getByRole("button", { name: "Share webcam" }).click();
  await expect(biaTab.getByRole("dialog", { name: "Your webcam is already live" })).toBeVisible();
  await shoot(biaTab, "room--handover-offer");
  await biaTab.getByRole("dialog", { name: "Your webcam is already live" }).getByRole("button", { name: "Cancel" }).click();
  await biaTab.close();

  // Duda's line goes dead: her own tab shows "Reconnecting…" after about 3 seconds, and the
  // others see her as reconnecting after about 10.
  dudaLine.online = false;
  await expect(duda.getByText("Reconnecting…")).toBeVisible({ timeout: 15_000 });
  await shoot(duda, "room--reconnecting-pill");
  await expect(hereOf(owner).getByRole("button", { name: /^Follow Duda/ })).toContainText("· reconnecting", { timeout: 20_000 });
  // The pointer leaves "Hide the bar", where the click on "Show the bar" left it, and its
  // tooltip closes.
  await owner.mouse.move(0, 0);
  await expect(owner.locator('[data-slot="tooltip-content"]')).toHaveCount(0);
  await shoot(owner, "room--member-reconnecting");
  dudaLine.online = true;
  await expect(hereOf(owner).getByRole("button", { name: /^Follow Duda/ })).not.toContainText("reconnecting", { timeout: 15_000 });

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
  await expect(owner.getByText("Fê’s link is on your clipboard")).toBeVisible();
  const link = (await owner.getByText(/\/invite\//).textContent())!.trim();
  await shoot(owner, "owner--invites");

  await owner.getByRole("navigation", { name: "Owner page" }).getByRole("link", { name: "Rooms" }).click();
  await owner.getByLabel("Room name").fill("Late shift");
  await owner.getByRole("button", { name: "Create room" }).click();
  await expect(owner.getByRole("region", { name: "Every room" }).getByRole("listitem").filter({ hasText: "Late shift" })).toBeVisible();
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
  await expect(admin.getByRole("dialog", { name: "Owner" }).getByRole("heading", { name: "People" })).toBeVisible();
  await shoot(admin, "owner--people-over-list");
  await admin.keyboard.press("Escape");
  await admin.getByRole("button", { name: "You", exact: true }).click();
  await admin.getByRole("menuitem", { name: "You" }).click();
  await expect(admin.getByRole("dialog", { name: "You" }).getByLabel("Your devices").getByRole("listitem")).not.toHaveCount(0);
  await shoot(admin, "you--over-list");
  await admin.keyboard.press("Escape");
  await expect(admin.getByRole("dialog", { name: "You" })).toHaveCount(0);

  // The owner page in Brazilian Portuguese, from a tab whose browser asks for it: the
  // member's inspector, Usage and the raise confirm, whose words run longest.
  const ownerPt = await inPortuguese(ownerContext);
  await ownerPt.goto("/owner/people");
  await ownerPt.getByRole("region", { name: "Membros" }).getByRole("button", { name: /^Bia\b/ }).click();
  await expect(ownerPt.getByRole("complementary", { name: "Bia" })).toBeVisible();
  await shoot(ownerPt, "owner--pt-BR-people-member");
  await ownerPt.goto("/owner/usage");
  const budgetPt = ownerPt.getByRole("form", { name: "Orçamento de uso" });
  await expect(budgetPt.getByRole("spinbutton", { name: "GB por mês" })).toHaveValue("1000");
  await shoot(ownerPt, "owner--pt-BR-usage");
  await budgetPt.getByRole("spinbutton", { name: "GB por mês" }).fill("2000");
  await budgetPt.getByRole("button", { name: "Salvar" }).click();
  const raisePt = ownerPt.getByRole("alertdialog");
  await expect(raisePt).toContainText("Isso pode somar até");
  await shoot(ownerPt, "owner--pt-BR-raise-confirm");
  await raisePt.getByRole("button", { name: "Cancelar" }).click();
  await ownerPt.close();

  const fe = await (await newBrowser(browser, baseURL)).newPage();
  await fe.goto(link);
  await expect(fe.getByRole("button", { name: "Join as Fê" })).toBeVisible();
  await shoot(fe, "invite--fresh");

  // Last, as it stops watching for everyone: the usage budget's strips and the stopped stage.
  const before = ((await (await ownerContext.request.get("/api/owner/usage")).json()) as UsageAnswer).used;
  const budget = Math.ceil(before / GIGABYTE) + 10;
  await admin.goto("/owner/usage");
  const adminBudget = admin.getByRole("form", { name: "Usage budget" });
  await adminBudget.getByRole("spinbutton", { name: "GB a month" }).fill(String(budget));
  await adminBudget.getByRole("button", { name: "Save" }).click();
  await expect(admin.getByRole("region", { name: "This month" }).getByLabel("Usage budget")).toHaveText(
    `${budget.toLocaleString("en")} GB`,
  );
  const reach = (share: number) =>
    owner.evaluate((bytes) => ((globalThis as unknown as Fake).graeaeFakeMedia.bytes = bytes), Math.ceil(budget * share * GIGABYTE - before));
  const strip = (page: Page) => stageOf(page).getByRole("status").filter({ hasText: "usage budget" });

  // Under 80%: the soft fill, the dashed stretch to where the month is heading, and track left over.
  await reach(0.2);
  await expect(async () => {
    await admin.reload();
    await expect(admin.getByRole("region", { name: "This month" }).getByLabel("Used")).not.toHaveText("0 GB", { timeout: 1_000 });
  }).toPass({ timeout: 15_000 });
  await shoot(admin, "owner--usage-under-80");

  await reach(0.82);
  await expect(strip(owner)).toHaveText(/past 80%/, { timeout: 15_000 });
  await owner.mouse.move(0, 0);
  await shoot(owner, "room--budget-80-owner");
  // The Usage section asks for its figures every so often; a reload asks at once.
  await admin.reload();
  await expect(admin.getByRole("region", { name: "This month" }).getByLabel("Used")).not.toHaveText("0 GB");
  await shoot(admin, "owner--usage-past-80");
  await reach(0.96);
  await expect(strip(caio)).toHaveText(/past 95%/, { timeout: 15_000 });
  await shoot(caio, "room--budget-95-member");
  // The same strip in Brazilian Portuguese, from a second tab of Caio's.
  const caioPt = await inPortuguese(caio.context());
  await caioPt.goto(room);
  await expect(caioPt.getByRole("main", { name: "Palco" }).getByRole("status").filter({ hasText: "orçamento de uso" })).toHaveText(/passou de 95%/, {
    timeout: 15_000,
  });
  await caioPt.mouse.move(0, 0);
  await shoot(caioPt, "room--pt-BR-budget-95-member");
  await caioPt.close();
  await reach(1.02);
  await expect(stageOf(owner).getByText("This month’s usage budget is used up.")).toBeVisible({ timeout: 15_000 });
  await shoot(owner, "room--budget-used-up-owner");
  await expect(stageOf(caio).getByText("This month’s usage budget is used up.")).toBeVisible();
  await shoot(caio, "room--budget-used-up-member");
});
