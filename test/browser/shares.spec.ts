import { expect, test, type Browser, type BrowserContext, type Locator } from "@playwright/test";
import type { CreateInviteAnswer } from "../../src/shared/api.ts";
import { inBar, leave, SETUP_SECRET } from "./app.ts";

// A webcam share between two browsers. The media on both sides is fake: the page's media
// client captures nothing and the instance's media server is in memory, so this covers
// what each member sees, not pictures. Journeys share one instance; this one names its
// member Iara, whom no other journey uses.

const opened: BrowserContext[] = [];

test.afterEach(async () => {
  await leave(opened);
});

async function newBrowser(browser: Browser, baseURL: string | undefined): Promise<BrowserContext> {
  const context = await browser.newContext({ baseURL });
  opened.push(context);
  return context;
}

test("a webcam share goes live in one click, shows on the other member's bar, and stops", async ({
  browser,
  baseURL,
}) => {
  const ownerContext = await newBrowser(browser, baseURL);
  const owner = await ownerContext.newPage();
  await owner.goto(`/setup#${SETUP_SECRET}`);
  await expect(owner.getByRole("heading", { name: "First room" })).toBeVisible();
  const room = owner.url();
  const made = await ownerContext.request.post("/api/owner/invites", { data: { name: "Iara" } });
  expect(made.status(), "the invite was refused").toBe(200);
  const { invite } = (await made.json()) as CreateInviteAnswer;

  const iaraContext = await newBrowser(browser, baseURL);
  const iara = await iaraContext.newPage();
  // Her first request to start a share waits until the test lets it go, so "Starting…" holds.
  let release = () => {};
  let held = false;
  await iara.routeWebSocket(/\/api\/socket/, (socket) => {
    const instance = socket.connectToServer();
    socket.onMessage((message) => {
      const parsed = JSON.parse(String(message)) as { request?: { type: string } };
      if (!held && parsed.request?.type === "start") {
        held = true;
        release = () => instance.send(message);
        return;
      }
      instance.send(message);
    });
    instance.onMessage((message) => socket.send(message));
    socket.onClose((code, reason) => void instance.close({ code, reason }));
  });
  await iara.goto(`/invite/${invite.code}`);
  await iara.getByRole("button", { name: "Join as Iara" }).click();
  await expect(iara).toHaveURL(room);
  const ownerHere = owner.getByRole("region", { name: "Here" });
  await expect(ownerHere.getByRole("button", { name: "Follow Iara" })).toBeVisible();
  const iarasWebcam = ownerHere.getByRole("button", { name: "Watch Iara’s webcam" });
  await expect(iarasWebcam).toHaveCount(0);

  // One press, and no dialog: the share is live for both. This one is the empty stage's row,
  // pressed from the keyboard, so it keeps the focus while it starts.
  const stage = iara.getByRole("main", { name: "Stage" });
  await stage.getByRole("button", { name: "Share webcam" }).focus();
  await iara.keyboard.press("Enter");
  // Starting, the row and the bar's button dim what they show as an action that is off, but
  // never their focus ring, so neither is dimmed whole; live, they do not dim at all.
  const row = stage.getByRole("button", { name: "Starting…" });
  const starting = inBar(iara).getByRole("button", { name: "Starting…" });
  await expect(row).toBeFocused();
  await expect(starting).toBeVisible();
  type Styled = { getComputedStyle(node: unknown): { opacity: string } };
  type Holder = { querySelector(selector: string): unknown };
  const opacity = (button: Locator, inside?: string) =>
    button.evaluate(
      (element, inside) =>
        Number((globalThis as unknown as Styled).getComputedStyle(inside ? (element as Holder).querySelector(inside) : element).opacity),
      inside,
    );
  await expect.poll(() => opacity(row, ":scope > *")).toBeLessThan(1);
  await expect.poll(() => opacity(starting, "svg")).toBeLessThan(1);
  expect(await opacity(row)).toBe(1);
  expect(await opacity(starting)).toBe(1);
  // Under forced colours, which force the text's colour, an off button's words are GrayText,
  // the system's colour for what is off; a live one's are not.
  type Page = {
    getComputedStyle(node: unknown): { webkitTextFillColor: string; color: string };
    document: { createElement(tag: string): { style: { color: string } }; body: { append(node: unknown): void } };
  };
  const inGrayText = (button: Locator) =>
    button.evaluate((element) => {
      const page = globalThis as unknown as Page;
      const probe = page.document.createElement("span");
      probe.style.color = "GrayText";
      page.document.body.append(probe);
      const gray = page.getComputedStyle(probe).color;
      (probe as unknown as { remove(): void }).remove();
      return page.getComputedStyle(element).webkitTextFillColor === gray;
    });
  await iara.emulateMedia({ forcedColors: "active" });
  expect(await inGrayText(starting)).toBe(true);
  await expect.poll(() => held).toBe(true);
  release();
  await expect(iara.getByRole("img", { name: "Your webcam, with no picture" })).toBeVisible();
  await expect(iara.getByText("No one watching")).toBeVisible();
  // Live, the bar's button has gone (the foot's share says what is live), and the stage's row
  // stays, stating it, neither GrayText nor dimmed. The row kept the focus throughout.
  await expect(inBar(iara).getByRole("button", { name: /^(Share webcam|Starting…)$/ })).toHaveCount(0);
  const live = stage.getByRole("button", { name: "Webcam live" });
  await expect(live).toBeDisabled();
  await expect(live).toBeFocused();
  expect(await inGrayText(live)).toBe(false);
  // The bar folded, the rail's button stays where the bar's left, as an icon stating it the
  // same way.
  await iara.getByRole("button", { name: "Hide the bar" }).click();
  const railLive = iara.locator("#share-webcam");
  await expect(railLive).toHaveAccessibleName("Webcam live");
  expect(await inGrayText(railLive)).toBe(false);
  await iara.emulateMedia({ forcedColors: null });
  expect(await opacity(railLive)).toBe(1);
  expect(await opacity(railLive, "svg")).toBe(1);
  await iara.getByRole("button", { name: "Show the bar" }).click();
  await expect(inBar(iara)).toBeVisible();
  expect(await opacity(live)).toBe(1);
  expect(await opacity(live, "svg")).toBe(1);
  await expect(iarasWebcam).toBeVisible();
  await expect(owner.getByText("You’re not watching anything yet.")).toBeVisible();

  // Stop ends it for everyone.
  await iara.getByRole("button", { name: "Stop sharing your webcam" }).click();
  await expect(iara.getByRole("img", { name: "Your webcam, with no picture" })).toHaveCount(0);
  await expect(iarasWebcam).toHaveCount(0);
  await expect(inBar(iara).getByRole("button", { name: "Share webcam" })).toBeEnabled();
  await expect(owner.getByText("No one is sharing yet.")).toBeVisible();

  // Sharing again, then leaving: a clean leave ends the share too.
  await inBar(iara).getByRole("button", { name: "Share webcam" }).click();
  await expect(iarasWebcam).toBeVisible();
  await iara.close();
  await expect(iarasWebcam).toHaveCount(0);
  await expect(ownerHere.getByRole("button", { name: "Follow Iara" })).toHaveCount(0);
});

test("pressed from the keyboard, the bar's Share webcam keeps the focus while it starts, then hands it to the share's Stop as it leaves", async ({
  browser,
  baseURL,
}) => {
  const context = await newBrowser(browser, baseURL);
  const owner = await context.newPage();
  // The first request to start a share waits until the test lets it go, so "Starting…" holds.
  let release = () => {};
  let held = false;
  await owner.routeWebSocket(/\/api\/socket/, (socket) => {
    const instance = socket.connectToServer();
    socket.onMessage((message) => {
      const parsed = JSON.parse(String(message)) as { request?: { type: string } };
      if (!held && parsed.request?.type === "start") {
        held = true;
        release = () => instance.send(message);
        return;
      }
      instance.send(message);
    });
    instance.onMessage((message) => socket.send(message));
    socket.onClose((code, reason) => void instance.close({ code, reason }));
  });
  await owner.goto(`/setup#${SETUP_SECRET}`);
  await expect(owner.getByRole("heading", { name: "First room" })).toBeVisible();

  const bar = inBar(owner);
  await bar.getByRole("button", { name: "Share webcam" }).focus();
  await owner.keyboard.press("Enter");
  // Starting, it stays where it was, off and holding the focus.
  const starting = bar.getByRole("button", { name: "Starting…" });
  await expect(starting).toBeFocused();
  await expect(starting).toHaveAttribute("aria-disabled", "true");
  await expect.poll(() => held).toBe(true);
  release();
  // Live, the bar offers only the screen, and the focus is on the new share's Stop, not the page.
  const stop = bar.getByRole("button", { name: "Stop sharing your webcam" });
  await expect(stop).toBeFocused();
  await expect(bar.getByRole("button", { name: /^(Share webcam|Starting…)$/ })).toHaveCount(0);
  await expect(bar.getByRole("button", { name: "Share screen" })).toBeVisible();
  // The share names itself in words, which forced colours would not wash out.
  await expect(bar.getByRole("figure").filter({ has: owner.getByRole("button", { name: "Stop sharing your webcam" }) })).toContainText("Your webcam");

  // Stopped from the keyboard, the button is back and holds the focus again.
  await owner.keyboard.press("Enter");
  await expect(bar.getByRole("button", { name: "Share webcam" })).toBeFocused();
});

test("the screen's way through the keyboard: Share screen hands the focus to its Stop as it leaves, and Stop hands it back", async ({
  browser,
  baseURL,
}) => {
  const context = await newBrowser(browser, baseURL);
  const owner = await context.newPage();
  await owner.goto(`/setup#${SETUP_SECRET}`);
  await expect(owner.getByRole("heading", { name: "First room" })).toBeVisible();

  const bar = inBar(owner);
  await bar.getByRole("button", { name: "Share screen" }).focus();
  await owner.keyboard.press("Enter");
  // What it asks first holds the focus on its way on.
  const go = owner.getByRole("dialog", { name: "Before you pick" }).getByRole("button", { name: "Choose what to share" });
  await expect(go).toBeFocused();
  await owner.keyboard.press("Enter");
  const stop = bar.getByRole("button", { name: "Stop sharing your screen" });
  await expect(stop).toBeFocused();
  // Live, the bar's Share screen has left; the webcam is still on offer.
  await expect(bar.getByRole("button", { name: /^(Share screen|Starting…)$/ })).toHaveCount(0);
  await expect(bar.getByRole("button", { name: "Share webcam" })).toBeVisible();

  await owner.keyboard.press("Enter");
  await expect(bar.getByRole("button", { name: "Share screen" })).toBeFocused();
});

/** Gives a control the focus as Tab would, ring and all, so a click on it next is a pointer's press on a keyboard-reached control. */
async function reachedByTab(control: Locator) {
  await control.focus();
  expect(await control.evaluate((element) => (element as unknown as { matches(selector: string): boolean }).matches(":focus-visible"))).toBe(true);
}
const FRAMES = "new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)))";

test("clicked, even once Tab has reached it, Share webcam lets the focus go as it leaves rather than parking it on Stop, and a clicked Stop does not hand it back", async ({
  browser,
  baseURL,
}) => {
  const context = await newBrowser(browser, baseURL);
  const owner = await context.newPage();
  await owner.goto(`/setup#${SETUP_SECRET}`);
  await expect(owner.getByRole("heading", { name: "First room" })).toBeVisible();

  const bar = inBar(owner);
  const share = bar.getByRole("button", { name: "Share webcam" });
  await reachedByTab(share);
  await share.click();
  const stop = bar.getByRole("button", { name: "Stop sharing your webcam" });
  await expect(stop).toBeVisible();
  await expect(bar.getByRole("button", { name: "Share webcam" })).toHaveCount(0);
  await owner.evaluate(FRAMES);
  await expect(stop).not.toBeFocused();

  await reachedByTab(stop);
  await stop.click();
  const back = bar.getByRole("button", { name: "Share webcam" });
  await expect(back).toBeVisible();
  await owner.evaluate(FRAMES);
  await expect(back).not.toBeFocused();
});

test("the screen's way with a pointer: \"Choose what to share\" clicked hands no focus to Stop, and a clicked Stop, Tab-reached, hands none back", async ({
  browser,
  baseURL,
}) => {
  const context = await newBrowser(browser, baseURL);
  const owner = await context.newPage();
  await owner.goto(`/setup#${SETUP_SECRET}`);
  await expect(owner.getByRole("heading", { name: "First room" })).toBeVisible();

  const bar = inBar(owner);
  // Opened from the keyboard, the notice's way on takes the focus; the press that starts the
  // share is the pointer's, on it.
  await reachedByTab(bar.getByRole("button", { name: "Share screen" }));
  await owner.keyboard.press("Enter");
  const go = owner.getByRole("dialog", { name: "Before you pick" }).getByRole("button", { name: "Choose what to share" });
  await expect(go).toBeFocused();
  await go.click();
  const stop = bar.getByRole("button", { name: "Stop sharing your screen" });
  await expect(stop).toBeVisible();
  await expect(bar.getByRole("button", { name: /^(Share screen|Starting…)$/ })).toHaveCount(0);
  await owner.evaluate(FRAMES);
  await expect(stop).not.toBeFocused();

  await reachedByTab(stop);
  await stop.click();
  const back = bar.getByRole("button", { name: "Share screen" });
  await expect(back).toBeVisible();
  await owner.evaluate(FRAMES);
  await expect(back).not.toBeFocused();
});

test("Stop pressed from the keyboard, slow to be answered, leaves the focus where the member has since clicked", async ({ browser, baseURL }) => {
  const context = await newBrowser(browser, baseURL);
  const owner = await context.newPage();
  // The first request to stop a share waits until the test lets it go, so the share stays "stopping".
  let release = () => {};
  let held = false;
  await owner.routeWebSocket(/\/api\/socket/, (socket) => {
    const instance = socket.connectToServer();
    socket.onMessage((message) => {
      const parsed = JSON.parse(String(message)) as { request?: { type: string } };
      if (!held && parsed.request?.type === "stop") {
        held = true;
        release = () => instance.send(message);
        return;
      }
      instance.send(message);
    });
    instance.onMessage((message) => socket.send(message));
    socket.onClose((code, reason) => void instance.close({ code, reason }));
  });
  await owner.goto(`/setup#${SETUP_SECRET}`);
  await expect(owner.getByRole("heading", { name: "First room" })).toBeVisible();

  const bar = inBar(owner);
  await bar.getByRole("button", { name: "Share webcam" }).click();
  const stop = bar.getByRole("button", { name: "Stop sharing your webcam" });
  await stop.focus();
  await owner.keyboard.press("Enter");
  await expect(stop).toHaveAttribute("aria-disabled", "true");
  // Meanwhile the member clicks a blank spot of the bar's header, which leaves the focus on the
  // page, then the instance answers.
  await owner.mouse.click(150, 30);
  expect(await owner.evaluate("document.activeElement === document.body")).toBe(true);
  await expect.poll(() => held).toBe(true);
  release();
  const back = bar.getByRole("button", { name: "Share webcam" });
  await expect(back).toBeVisible();
  await owner.evaluate(FRAMES);
  await expect(back).not.toBeFocused();
});

test("S pressed on a focused Share screen, the notice already seen, hands the focus to its Stop, after pointer presses before it", async ({
  browser,
  baseURL,
}) => {
  const context = await newBrowser(browser, baseURL);
  const owner = await context.newPage();
  await owner.goto(`/setup#${SETUP_SECRET}`);
  await expect(owner.getByRole("heading", { name: "First room" })).toBeVisible();

  // A first share by pointer reads the notice and leaves the last press a pointer's.
  const bar = inBar(owner);
  await bar.getByRole("button", { name: "Share screen" }).click();
  await owner.getByRole("dialog", { name: "Before you pick" }).getByRole("button", { name: "Choose what to share" }).click();
  const stop = bar.getByRole("button", { name: "Stop sharing your screen" });
  await stop.click();
  const share = bar.getByRole("button", { name: "Share screen" });
  await expect(share).toBeVisible();

  // Focused with no input of its own (after a pointer's press, so with no ring), the button is
  // left by the shortcut, which starts the share with no click at all: the key is what counts.
  await share.focus();
  await owner.keyboard.press("s");
  await expect(owner.getByRole("dialog", { name: "Before you pick" })).toHaveCount(0);
  await expect(stop).toBeFocused();
});

test("clicked, then left and come back to with the keyboard while it starts, Share webcam hands the focus to its Stop", async ({
  browser,
  baseURL,
}) => {
  const context = await newBrowser(browser, baseURL);
  const owner = await context.newPage();
  // The first request to start a share waits until the test lets it go, so "Starting…" holds.
  let release = () => {};
  let held = false;
  await owner.routeWebSocket(/\/api\/socket/, (socket) => {
    const instance = socket.connectToServer();
    socket.onMessage((message) => {
      const parsed = JSON.parse(String(message)) as { request?: { type: string } };
      if (!held && parsed.request?.type === "start") {
        held = true;
        release = () => instance.send(message);
        return;
      }
      instance.send(message);
    });
    instance.onMessage((message) => socket.send(message));
    socket.onClose((code, reason) => void instance.close({ code, reason }));
  });
  await owner.goto(`/setup#${SETUP_SECRET}`);
  await expect(owner.getByRole("heading", { name: "First room" })).toBeVisible();

  const bar = inBar(owner);
  await bar.getByRole("button", { name: "Share webcam" }).click();
  const starting = bar.getByRole("button", { name: "Starting…" });
  await expect(starting).toHaveAttribute("aria-disabled", "true");
  await owner.keyboard.press("Shift+Tab");
  await expect(starting).not.toBeFocused();
  await owner.keyboard.press("Tab");
  await expect(starting).toBeFocused();
  await expect.poll(() => held).toBe(true);
  release();
  await expect(bar.getByRole("button", { name: "Stop sharing your webcam" })).toBeFocused();
});

test("the notice opened by a pointer and gone on from with Enter hands the focus to Share screen's Stop", async ({ browser, baseURL }) => {
  const context = await newBrowser(browser, baseURL);
  const owner = await context.newPage();
  await owner.goto(`/setup#${SETUP_SECRET}`);
  await expect(owner.getByRole("heading", { name: "First room" })).toBeVisible();

  const bar = inBar(owner);
  await bar.getByRole("button", { name: "Share screen" }).click();
  const go = owner.getByRole("dialog", { name: "Before you pick" }).getByRole("button", { name: "Choose what to share" });
  await expect(go).toBeFocused();
  await owner.keyboard.press("Enter");
  await expect(bar.getByRole("button", { name: "Stop sharing your screen" })).toBeFocused();
});
