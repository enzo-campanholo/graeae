import { expect, test, type Browser, type BrowserContext, type Locator, type Page } from "@playwright/test";
import type { CreateInviteAnswer } from "../../src/shared/api.ts";
import type { FakeMediaControl } from "../../src/app/lib/media/fake-control.ts";
import type { StatsEntry } from "../../src/app/lib/media/sending.ts";
import { inBar, leave, SETUP_SECRET } from "./app.ts";

// The notes a sharer sees on their own share, and the share stepping down by itself on a
// weak upload. The media is fake: a journey feeds the page the browser's statistics of
// its live share, through `window.graeaeFakeMedia.stats`, at times counted from the
// share's start, and they go through the same rule as a real browser's. Journeys share
// one instance; these name their members Quim, Rosa, Tavi, Una, Val, Wim and Yara, whom no other journey uses.

/** The page's global, as a journey reads it inside `page.evaluate`. */
type Fake = { graeaeFakeMedia: FakeMediaControl };

const AT_48 = "Capturing at 48\u00A0fps. Windows limits capture on a 144\u00A0Hz monitor. Set it to 120\u00A0Hz for 60\u00A0fps.";
const UPLOAD = "Your upload is too slow for 1080p";
const SOFTWARE = "Encoded in software";

const opened: BrowserContext[] = [];

test.afterEach(async () => {
  await leave(opened);
});

async function newBrowser(browser: Browser, baseURL: string | undefined): Promise<BrowserContext> {
  const context = await browser.newContext({ baseURL });
  opened.push(context);
  return context;
}

/** The owner in the first room, and a way to bring members into it. */
async function ownerInRoom(browser: Browser, baseURL: string | undefined) {
  const ownerContext = await newBrowser(browser, baseURL);
  const owner = await ownerContext.newPage();
  await owner.goto(`/setup#${SETUP_SECRET}`);
  await expect(owner.getByRole("heading", { name: "First room" })).toBeVisible();
  const room = owner.url();

  async function join(name: string): Promise<Page> {
    const made = await ownerContext.request.post("/api/owner/invites", { data: { name } });
    expect(made.status(), "the invite was refused").toBe(200);
    const { invite } = (await made.json()) as CreateInviteAnswer;
    const page = await (await newBrowser(browser, baseURL)).newPage();
    await page.goto(`/invite/${invite.code}`);
    await page.getByRole("button", { name: `Join as ${name}` }).click();
    await expect(page).toHaveURL(room);
    await expect(page.getByRole("link", { name: `${name} · you` })).toBeVisible();
    return page;
  }

  return { owner, join };
}

/** Shares `page`'s screen, through the first-time notice. */
async function shareScreen(page: Page) {
  await inBar(page).getByRole("button", { name: "Share screen" }).click();
  await page.getByRole("dialog", { name: "Before you pick" }).getByRole("button", { name: "Choose what to share" }).click();
  await expect(inBar(page).getByRole("button", { name: "Stop sharing your screen" })).toBeVisible();
}

/**
 * The browser's statistics of `page`'s live screen share, read every 2 seconds from
 * `from` seconds after it started, `count` times, each giving `entries`.
 */
async function readings(page: Page, count: number, entries: StatsEntry[], from: number) {
  await page.evaluate(
    ({ count, entries, from }) => {
      for (let i = 0; i < count; i++)
        (globalThis as unknown as Fake).graeaeFakeMedia.stats("screen", entries, (from + i * 2) * 1000);
    },
    { count, entries, from },
  );
}

/** The two qualities of a Chromium screen share: 1080p (`f`) running or stopped, each limited by the upload or not. */
function sent({ fps = 60, limited = false, software = false, f = true } = {}): StatsEntry[] {
  const each = { powerEfficientEncoder: !software, qualityLimitationReason: limited ? "bandwidth" : "none" };
  return [
    { type: "media-source", kind: "video", framesPerSecond: fps },
    { type: "outbound-rtp", kind: "video", rid: "f", active: f, ...each },
    { type: "outbound-rtp", kind: "video", rid: "h", active: true, ...each },
  ];
}

/** Whether `page`'s screen share sends its 1080p quality, and how many offers the page has made. */
async function sending(page: Page) {
  return page.evaluate(() => {
    const fake = (globalThis as unknown as Fake).graeaeFakeMedia;
    return { full: fake.sent.screen?.encodings[0]?.active, offers: fake.offers };
  });
}

test("a sharer is told, on their own share alone, of capture stuck at 48 fps and of software encoding", async ({
  browser,
  baseURL,
}) => {
  const { owner, join } = await ownerInRoom(browser, baseURL);
  const quim = await join("Quim");
  const own = quim.getByRole("figure").filter({ has: quim.getByRole("button", { name: "Stop sharing your screen" }) });
  await expect(quim.getByText(AT_48)).toHaveCount(0);

  await shareScreen(quim);
  await owner.getByRole("region", { name: "Here" }).getByRole("button", { name: "Watch Quim’s screen" }).click();
  await expect(owner.getByRole("img", { name: "Quim’s screen, with no picture" })).toBeVisible();
  await expect(own).toBeVisible();
  await expect(quim.getByText(AT_48)).toHaveCount(0);

  // The capture settles near 48 fps: the note appears on the share, for its sharer alone.
  await readings(quim, 5, sent({ fps: 48 }), 0);
  await expect(own.getByText(AT_48)).toBeVisible();
  await expect(owner.getByText(AT_48)).toHaveCount(0);

  // The monitor is set to 120 Hz and the browser captures 60: the note goes by itself.
  await readings(quim, 5, sent({ fps: 60 }), 10);
  await expect(quim.getByText(AT_48)).toHaveCount(0);

  // Back at 48, it comes back; dismissed, it stays away while the capture stays at 48.
  await readings(quim, 5, sent({ fps: 48 }), 20);
  await expect(own.getByText(AT_48)).toBeVisible();
  await own.getByRole("button", { name: "Dismiss the note on 48\u00A0fps" }).click();
  await expect(quim.getByText(AT_48)).toHaveCount(0);
  await readings(quim, 5, sent({ fps: 48 }), 30);
  await expect(quim.getByText(AT_48)).toHaveCount(0);

  // Software encoding: a quiet line with nothing to dismiss, gone once the hardware takes over.
  await readings(quim, 1, sent({ fps: 60, software: true }), 40);
  await expect(own.getByText(SOFTWARE)).toBeVisible();
  await expect(own.getByRole("button", { name: /Dismiss/ })).toHaveCount(0);
  await expect(owner.getByText(SOFTWARE)).toHaveCount(0);
  await readings(quim, 1, sent({ fps: 60 }), 42);
  await expect(quim.getByText(SOFTWARE)).toHaveCount(0);

  // With the step-down switched off, as it is, a long spell the browser says is limited by
  // the upload changes nothing and tells nothing.
  const { offers } = await sending(quim);
  await readings(quim, 40, sent({ limited: true }), 44);
  await expect(quim.getByText(UPLOAD)).toHaveCount(0);
  expect(await sending(quim)).toEqual({ full: true, offers });
});

test("on a weak upload a share gives up 1080p, then 60 fps, steps back up, and never ends", async ({
  browser,
  baseURL,
}) => {
  const { owner, join } = await ownerInRoom(browser, baseURL);
  const rosa = await join("Rosa");
  const own = rosa.getByRole("figure").filter({ has: rosa.getByRole("button", { name: "Stop sharing your screen" }) });
  // Sent at two qualities, so the 1080p one is the first to stop, with the step-down
  // switched on (`STEP_DOWN`, off since the owner's check).
  await rosa.evaluate(() => {
    const fake = (globalThis as unknown as Fake).graeaeFakeMedia;
    fake.twoQualities = true;
    fake.stepDown = true;
  });
  await shareScreen(rosa);
  await owner.getByRole("region", { name: "Here" }).getByRole("button", { name: "Watch Rosa’s screen" }).click();
  await expect(owner.getByRole("img", { name: "Rosa’s screen, with no picture" })).toBeVisible();
  const { offers } = await sending(rosa);
  expect(await sending(rosa)).toEqual({ full: true, offers });

  // Once the share has settled, 12 readings within 30 seconds held back by the upload stop
  // 1080p, on the live share and with no new offer, and the sharer is told.
  await readings(rosa, 11, sent({ limited: true }), 10);
  expect(await sending(rosa)).toEqual({ full: true, offers });
  await readings(rosa, 1, sent({ limited: true }), 32);
  await expect(own.getByText(`${UPLOAD}, so this share is at 720p.`)).toBeVisible();
  expect(await sending(rosa)).toEqual({ full: false, offers });
  await expect(owner.getByText(UPLOAD)).toHaveCount(0);

  // Still limited once 720p has settled: frame rate drops to 30.
  await readings(rosa, 16, sent({ limited: true, f: false }), 34);
  await expect(own.getByText(`${UPLOAD}, so this share is at 720p and 30\u00A0fps.`)).toBeVisible();

  // The note never blocks: it is dismissed, and the share is still live and can be stopped.
  await own.getByRole("button", { name: "Dismiss the note on your upload" }).click();
  await expect(rosa.getByText(UPLOAD)).toHaveCount(0);
  await expect(own.getByRole("button", { name: "Stop sharing your screen" })).toBeEnabled();

  // However long it stays weak, the share stays live for its viewer.
  await readings(rosa, 30, sent({ limited: true, f: false }), 66);
  await expect(owner.getByRole("img", { name: "Rosa’s screen, with no picture" })).toBeVisible();

  // The upload recovers: 30 seconds later a step back up, and 30 more, 1080p again.
  await readings(rosa, 16, sent({ f: false }), 126);
  await readings(rosa, 16, sent({ f: false }), 158);
  await expect.poll(() => sending(rosa)).toEqual({ full: true, offers });
  await expect(rosa.getByText(UPLOAD)).toHaveCount(0);
  await expect(owner.getByRole("img", { name: "Rosa’s screen, with no picture" })).toBeVisible();
});

/**
 * The rule above each of the notes on `own`, in px, and the room under the last note's text.
 * For each rule: whether it is drawn (a 1px solid line in raised-2, which forced colours
 * turn to their own colour, as they do the probe it is matched against); how far its ends
 * fall short of the unit's outer edges (the unit's own edge alone, which forced colours
 * draw); the room between it and the text above it (the head's words, or the thumbnail's
 * row stepped down, or the note before) and the text below it (its note's); how far below it
 * its own note's close button starts (null for a quiet note); and whether every button in
 * the unit (the closes, Stop, the sound switch) keeps at least 2px clear of it (a close's
 * ring drawn half inside its edge, so 1px of that stays clear). The ends are worked out from the rule's offsets, not from what is
 * painted: they assume nothing between the note and the unit clips it (no `overflow` on the
 * notes or the caption).
 */
/**
 * What `rules` reads when the notes are ruled off as they should be: each rule edge to edge,
 * 6.5px from the text on either side, a dismissible note's close starting 2px under it and
 * every button at least 2px clear; the last note's text 9px above the unit's edge. `edge` is
 * the unit's own edge, which forced colours draw. The notes are listed by kind, top to
 * bottom: "x" dismissible, "-" quiet.
 */
const ruled = (kind: string, edge: number) => ({
  drawn: true,
  start: edge,
  end: edge,
  above: 6.5,
  below: 6.5,
  close: kind === "x" ? 2 : null,
  clear: true,
});
const ruledOff = (kinds: string, edge = 0) => ({ rules: [...kinds].map((kind) => ruled(kind, edge)), under: 9 + edge });

async function rules(own: Locator) {
  return own.evaluate((figure) => {
    const view = figure.ownerDocument.defaultView!;
    const round = (px: number) => Math.round(px * 10) / 10;
    const probe = figure.appendChild(figure.ownerDocument.createElement("span"));
    probe.style.color = "var(--raised-2)";
    const raised2 = view.getComputedStyle(probe).color;
    probe.remove();
    const unit = figure.getBoundingClientRect();
    // The head's box ends with its words' last line (taller than the head's least height).
    const head = figure.querySelector(".head")!.getBoundingClientRect();
    const preview = figure.querySelector(".preview")!.getBoundingClientRect();
    const compact = figure.parentElement!.hasAttribute("data-compact");
    let above = compact ? Math.max(head.bottom, preview.bottom) : head.bottom;
    const lines = (note: typeof figure) => {
      const text = note.querySelector("p") ?? note;
      const style = view.getComputedStyle(text);
      const box = text.getBoundingClientRect();
      return { top: box.top + parseFloat(style.paddingTop), bottom: box.bottom - parseFloat(style.paddingBottom) };
    };
    const buttons = [...figure.querySelectorAll("button")].map((button) => button.getBoundingClientRect());
    const notes = [...figure.querySelector("[data-notes]")!.children];
    const ruled = notes.map((note) => {
      const box = note.getBoundingClientRect();
      const text = lines(note);
      const close = note.querySelector("button")?.getBoundingClientRect();
      const rule = view.getComputedStyle(note, "::before");
      const top = box.top + parseFloat(rule.top);
      const measured = {
        drawn:
          rule.content !== "none" &&
          rule.borderTopStyle === "solid" &&
          rule.borderTopWidth === "1px" &&
          rule.borderTopColor === raised2,
        start: round(box.left + parseFloat(rule.left) - unit.left),
        end: round(unit.right - (box.right - parseFloat(rule.right))),
        above: round(top - above),
        below: round(text.top - (top + 1)),
        close: close ? round(close.top - (top + 1)) : null,
        clear: buttons.every((button) => Math.max(top - button.bottom, button.top - (top + 1)) >= 1.95),
      };
      above = text.bottom;
      return measured;
    });
    return { rules: ruled, under: notes.length ? round(unit.bottom - above) : null };
  });
}

test("a sharer's notes are ruled off from the head and from each other, across the whole unit, and no rule outstays its note", async ({
  browser,
  baseURL,
}) => {
  const { join } = await ownerInRoom(browser, baseURL);
  const tavi = await join("Tavi");
  const own = tavi.getByRole("figure").filter({ has: tavi.getByRole("button", { name: "Stop sharing your screen" }) });
  const notes = own.locator("[data-notes]");
  await shareScreen(tavi);
  await expect(own).toBeVisible();

  // One note: a rule between the head and it, from one edge of the unit to the other, with
  // the same room above and below it.
  await readings(tavi, 5, sent({ fps: 48 }), 0);
  await expect(own.getByText(AT_48)).toBeVisible();
  await expect.poll(() => rules(own)).toEqual(ruledOff("x"));

  // Two: another between the first and the quiet one under it, nothing under the last.
  await readings(tavi, 1, sent({ fps: 48, software: true }), 10);
  await expect(own.getByText(SOFTWARE)).toBeVisible();
  await expect.poll(() => rules(own)).toEqual(ruledOff("x-"));

  // Right to left, the unit mirrored, the rules still meet both its edges.
  await own.evaluate((figure) => (figure.ownerDocument.documentElement.dir = "rtl"));
  await expect.poll(() => rules(own)).toEqual(ruledOff("x-"));
  await own.evaluate((figure) => figure.ownerDocument.documentElement.removeAttribute("dir"));

  // The first dismissed: its rule goes with it, and the one left is ruled off from the head.
  await own.getByRole("button", { name: "Dismiss the note on 48 fps" }).click();
  await expect(tavi.getByText(AT_48)).toHaveCount(0);
  await expect.poll(() => rules(own)).toEqual(ruledOff("-"));

  // The last gone: no rule left under the head, and no room kept for one.
  await readings(tavi, 5, sent({ fps: 60 }), 12);
  await expect(tavi.getByText(SOFTWARE)).toHaveCount(0);
  expect(await rules(own)).toEqual({ rules: [], under: null });
  expect(await notes.evaluate((element) => element.getBoundingClientRect().height)).toBe(0);

  // Stepped down, with the webcam live too: the rules run under the whole thumbnail's row,
  // still edge to edge.
  await inBar(tavi).getByRole("button", { name: "Share webcam" }).click();
  await expect(inBar(tavi).getByRole("button", { name: "Stop sharing your webcam" })).toBeVisible();
  await expect(own.locator("xpath=..")).toHaveAttribute("data-compact", "");
  await readings(tavi, 5, sent({ fps: 48, software: true }), 22);
  await expect(own.getByText(AT_48)).toBeVisible();
  await expect(own.getByText(SOFTWARE)).toBeVisible();
  await expect.poll(() => rules(own)).toEqual(ruledOff("x-"));

  // Under forced colours, which drop the tone, the rules stay, meeting the unit's own edge.
  await tavi.emulateMedia({ forcedColors: "active" });
  await expect.poll(() => rules(own)).toEqual(ruledOff("x-", 1));
  await tavi.emulateMedia({ forcedColors: null });
});

test("at 1080p, two notes on a sharer's screen leave both their shares whole, with room to spare", async ({ browser, baseURL }) => {
  const { join } = await ownerInRoom(browser, baseURL);
  const una = await join("Una");
  // Five here, as in the capture of a sharer's notes: the bar keeps the people five rows
  // before the shares step down, whoever else has come and gone.
  for (const name of ["Val", "Wim", "Yara"]) await join(name);
  await expect(inBar(una).getByRole("region", { name: "Here" }).getByRole("button", { name: "Follow Yara" })).toBeVisible();
  const own = una.getByRole("figure").filter({ has: una.getByRole("button", { name: "Stop sharing your screen" }) });
  // 8px shorter than 1920x953 (the browser's height at 1080p), so a share whose notes took
  // the last 8px of the bar's room would step down here.
  await una.setViewportSize({ width: 1920, height: 945 });
  await shareScreen(una);
  await inBar(una).getByRole("button", { name: "Share webcam" }).click();
  await expect(inBar(una).getByRole("button", { name: "Stop sharing your webcam" })).toBeVisible();
  await readings(una, 5, sent({ fps: 48, software: true }), 0);
  await expect(own.getByText(AT_48)).toBeVisible();
  await expect(own.getByText(SOFTWARE)).toBeVisible();
  // The whole ruling, which holds only once both notes have arrived and settled; then two
  // frames, the bar measuring a frame after the notes change and stepping the shares down in
  // the next, so the check below cannot pass before the bar has decided.
  await expect.poll(() => rules(own), "the notes ruled off at 1080p").toEqual(ruledOff("x-"));
  await una.evaluate("new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)))");
  await expect(own.locator("xpath=.."), "both shares whole, the notes within the bar's 8px to spare").not.toHaveAttribute("data-compact");
});
