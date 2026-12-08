import { expect, test, type Browser, type BrowserContext, type Locator, type Page } from "@playwright/test";
import type { CreateInviteAnswer } from "../../src/shared/api.ts";
import type { FakeMediaControl } from "../../src/app/lib/media/fake-control.ts";
import type { StatsEntry } from "../../src/app/lib/media/sending.ts";
import { settled, SETUP_SECRET } from "./app.ts";

// The room's bar and folded rail under Persona 4: a party roster and a broadcast desk that
// keep every promise the bar makes in Dark and Light. It stays 316px wide (the 1080p
// sizing promise), its share buttons sit whole inside it in English and Portuguese, a
// member not here still reads at 4.5:1, your own preview is a plain 16:9 picture, and the
// folded rail keeps its menu on screen. Journeys share one instance. Its members are Wren, Xavi,
// Yara, Zeca, Vitor and Ugo, whom no other journey uses.

const opened: BrowserContext[] = [];

test.afterEach(async () => {
  await Promise.all(opened.splice(0).map((context) => context.close()));
});

/** A maximised 1080p window, with Persona 4 already this device's appearance. */
async function newBrowser(browser: Browser, baseURL: string | undefined, locale = "en-US"): Promise<BrowserContext> {
  const context = await browser.newContext({ baseURL, locale, viewport: { width: 1920, height: 953 } });
  await context.addInitScript(() => localStorage.setItem("graeae:theme", "persona4"));
  opened.push(context);
  return context;
}

async function joinAs(owner: Page, browser: Browser, baseURL: string | undefined, name: string, locale?: string) {
  const made = await owner.request.post("/api/owner/invites", { data: { name } });
  expect(made.status(), "the invite was refused").toBe(200);
  const { invite } = (await made.json()) as CreateInviteAnswer;
  const page = await (await newBrowser(browser, baseURL, locale)).newPage();
  await page.goto(`/invite/${invite.code}`);
  // "Join as Wren", or "Entrar como Yara" in pt-BR.
  await page.getByRole("button", { name: new RegExp(` ${name}$`) }).click();
  await expect(page).toHaveURL(owner.url());
  return page;
}

/**
 * The names of the bar's rows that show in part: the list's visible edge (its box, less
 * whatever clips it) runs through them. Probed with hit tests just inside the row's top and
 * bottom: a whole row answers at both, a hidden one at neither.
 */
async function rowsShownInPart(page: Page): Promise<string[]> {
  // As a string: the page's DOM types are not this file's.
  return page.evaluate(`(() => {
    const list = document.querySelector('[data-slot="bar-people"]');
    const view = list.getBoundingClientRect();
    const cut = [];
    for (const row of list.querySelectorAll('[data-slot="person-row"]')) {
      const box = row.getBoundingClientRect();
      if (box.bottom <= view.top || box.top >= view.bottom) continue;
      const x = box.left + 40;
      const at = (y) => row.contains(document.elementFromPoint(x, y));
      const hitTop = at(box.top + 1);
      const hitBottom = at(box.bottom - 1);
      if (hitTop !== hitBottom) cut.push(row.textContent.trim());
    }
    return cut;
  })()`);
}

async function box(locator: Locator) {
  const found = await locator.boundingBox();
  expect(found, "not on the page").not.toBeNull();
  return found!;
}

/** Wholly inside the other box, to the pixel. */
async function expectInside(inner: Locator, outer: Locator) {
  const a = await box(inner);
  const b = await box(outer);
  expect(a.x).toBeGreaterThanOrEqual(b.x - 0.5);
  expect(a.y).toBeGreaterThanOrEqual(b.y - 0.5);
  expect(a.x + a.width).toBeLessThanOrEqual(b.x + b.width + 0.5);
  expect(a.y + a.height).toBeLessThanOrEqual(b.y + b.height + 0.5);
}

/**
 * Whether a button's label is cut short: its content reaches past the button's padding, or
 * something inside it overflows. (The button's own scrollWidth is no guide: a slab's back
 * plate is a pseudo-element offset to the right.)
 */
function labelCut(locator: Locator): Promise<boolean> {
  return locator.evaluate((target) => {
    const page = globalThis as unknown as PageGlobals;
    const element = target as unknown as PageNode;
    const range = page.document.createRange();
    range.selectNodeContents(element);
    const content = range.getBoundingClientRect();
    const outer = element.getBoundingClientRect();
    const style = page.getComputedStyle(element);
    const left = outer.left + parseFloat(style.paddingLeft) - 1;
    const right = outer.right - parseFloat(style.paddingRight) + 1;
    const spills = content.left < left || content.right > right;
    return spills || [...element.querySelectorAll("*")].some((each) => each.scrollWidth > each.clientWidth + 1);
  });
}

// These run in the page; the tests' own types have no DOM, so they name what they use.
interface PageRect {
  left: number;
  right: number;
  top: number;
}
interface PageNode {
  tagName: string;
  className: string;
  parentElement: PageNode | null;
  scrollWidth: number;
  clientWidth: number;
  getBoundingClientRect(): PageRect;
  querySelectorAll(selector: string): Iterable<PageNode>;
}
interface PageGlobals {
  document: {
    createRange(): { selectNodeContents(node: PageNode): void; getBoundingClientRect(): PageRect; getClientRects(): Iterable<PageRect> };
  };
  getComputedStyle(node: PageNode): {
    paddingLeft: string;
    paddingRight: string;
    textOverflow: string;
    transform: string;
    rotate: string;
    scale: string;
    translate: string;
  };
}

/** Each share button whole inside the bar, apart from the other, and its label not cut short. */
async function expectShareButtonsFit(bar: Locator, names: [RegExp, RegExp]) {
  const buttons = names.map((name) => bar.getByRole("button", { name }));
  for (const button of buttons) {
    await expectInside(button, bar);
    expect(await labelCut(button), "a share button's label is cut short").toBe(false);
  }
  // Bible §7: the pair stacks, one per row, in both locales, so neither label ever has to squeeze.
  const [a, b] = [await box(buttons[0]!), await box(buttons[1]!)];
  expect(a.y + a.height, "the share buttons stack, Share screen above").toBeLessThanOrEqual(b.y + 0.5);
  expect(Math.abs(a.width - b.width), "the stacked share buttons are as wide as each other").toBeLessThan(1);
}

/**
 * The panel's choices sit whole, one under the other and as wide as each other, so a long
 * Portuguese label never wraps raggedly beside a short one, and the panel is in the window.
 */
async function expectPanelChoicesWhole(page: Page, panel: Locator) {
  const size = page.viewportSize()!;
  const whole = await box(panel);
  expect(whole.x).toBeGreaterThanOrEqual(0);
  expect(whole.x + whole.width).toBeLessThanOrEqual(size.width);
  expect(whole.y + whole.height, "the panel ends inside the window").toBeLessThanOrEqual(size.height);
  const title = panel.getByRole("heading");
  await expectInside(title, panel);
  expect(await labelCut(title), "the panel's nameplate title is cut short").toBe(false);
  const choices = await panel.getByRole("button").all();
  expect(choices.length).toBe(2);
  const boxes = [];
  for (const choice of choices) {
    await expectInside(choice, panel);
    expect(await labelCut(choice), "a choice's label is cut short").toBe(false);
    const lines = await choice.evaluate((target) => {
      const range = (globalThis as unknown as PageGlobals).document.createRange();
      range.selectNodeContents(target as unknown as PageNode);
      return new Set([...range.getClientRects()].map((rect) => Math.round(rect.top))).size;
    });
    expect(lines, "a choice's label wraps").toBe(1);
    boxes.push(await box(choice));
  }
  const [a, b] = boxes as [{ x: number; y: number; width: number; height: number }, { x: number; y: number; width: number; height: number }];
  expect(a.y + a.height, "the choices stack").toBeLessThanOrEqual(b.y + 0.5);
  expect(Math.abs(a.width - b.width), "the stacked choices are as wide as each other").toBeLessThan(1);
}

/**
 * The contrast a member sees between a piece of text and what is behind it, read from the
 * pixels on screen: the commonest colour in the text's box is its backing, and the pixel
 * furthest from it is the text itself, at the core of a stroke.
 */
async function contrastOnScreen(page: Page, text: Locator): Promise<number> {
  const png = (await text.screenshot({ animations: "disabled" })).toString("base64");
  return page.evaluate(`(async (data) => {
    const bytes = Uint8Array.from(atob(data), (c) => c.charCodeAt(0));
    const bitmap = await createImageBitmap(new Blob([bytes], { type: "image/png" }));
    const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
    const context = canvas.getContext("2d");
    context.drawImage(bitmap, 0, 0);
    const { data: pixels } = context.getImageData(0, 0, bitmap.width, bitmap.height);
    const channel = (value) => {
      const c = value / 255;
      return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    };
    const luminance = (i) => 0.2126 * channel(pixels[i]) + 0.7152 * channel(pixels[i + 1]) + 0.0722 * channel(pixels[i + 2]);
    const counts = new Map();
    for (let i = 0; i < pixels.length; i += 4) {
      const key = (pixels[i] << 16) | (pixels[i + 1] << 8) | pixels[i + 2];
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
    const commonest = [...counts].sort((a, b) => b[1] - a[1])[0][0];
    const backing = luminance(
      Array.from({ length: pixels.length / 4 }, (_, n) => n * 4).find(
        (i) => ((pixels[i] << 16) | (pixels[i + 1] << 8) | pixels[i + 2]) === commonest,
      ),
    );
    let best = 1;
    for (let i = 0; i < pixels.length; i += 4) {
      const [hi, lo] = [Math.max(backing, luminance(i)), Math.min(backing, luminance(i))];
      best = Math.max(best, (hi + 0.05) / (lo + 0.05));
    }
    return best;
  })(${JSON.stringify(png)})`);
}

test("under Persona 4 the bar keeps its width, its share buttons fit in English and Portuguese, and a member not here reads at 4.5:1", async ({
  browser,
  baseURL,
}) => {
  const owner = await (await newBrowser(browser, baseURL)).newPage();
  await owner.goto(`/setup#${SETUP_SECRET}`);
  await expect(owner.getByRole("heading", { name: "First room" })).toBeVisible();
  const bar = owner.getByRole("complementary", { name: "People" });
  await expect(bar.getByRole("region", { name: "Party", exact: true })).toBeVisible();

  // The 1080p promise: the bar is no wider than in Dark and Light.
  expect((await box(bar)).width).toBe(316);
  await expectShareButtonsFit(bar, [/^Broadcast screen$/, /^Broadcast webcam$/]);

  // Zeca comes and goes, so the owner's roster lists them as not here.
  const zeca = await joinAs(owner, browser, baseURL, "Zeca");
  await expect(bar.getByRole("button", { name: "Zeca" })).toBeVisible();
  await zeca.close();
  const away = bar.getByRole("region", { name: "Not here" }).getByText("Zeca", { exact: true });
  await expect(away).toBeVisible();
  expect(await contrastOnScreen(owner, away), "Zeca's name against the roster").toBeGreaterThanOrEqual(4.5);

  // Yara reads the room in Portuguese: the longer buttons still fit.
  const yara = await joinAs(owner, browser, baseURL, "Yara", "pt-BR");
  const barPt = yara.getByRole("complementary", { name: "Pessoas" });
  await expect(barPt.getByRole("region", { name: "Equipe", exact: true })).toBeVisible();
  expect((await box(barPt)).width).toBe(316);
  await expectShareButtonsFit(barPt, [/^Transmitir tela$/, /^Transmitir webcam$/]);

  // She follows the owner: the keyboard's ring still shows on the followed row's ink.
  const followed = barPt.getByRole("button", { name: /^Owner/ });
  await followed.click();
  await expect(followed).toHaveAttribute("aria-pressed", "true");
  await yara.mouse.move(1200, 900);
  await followed.blur();
  await settled(yara);
  const atRest = await followed.screenshot({ animations: "disabled" });
  await yara.keyboard.press("Shift");
  await followed.focus();
  const focused = await followed.screenshot({ animations: "disabled" });
  expect(focused.equals(atRest), "keyboard focus on the followed row does not show").toBe(false);
});

test("under Persona 4 your own preview is an upright 16:9 picture, the whole party reads beside two of them on a laptop, and the folded rail keeps its buttons and its menu on screen", async ({
  browser,
  baseURL,
}) => {
  const owner = await (await newBrowser(browser, baseURL)).newPage();
  await owner.goto(`/setup#${SETUP_SECRET}`);
  await expect(owner.getByRole("heading", { name: "First room" })).toBeVisible();
  const wren = await joinAs(owner, browser, baseURL, "Wren");
  const bar = wren.getByRole("complementary", { name: "People" });

  // Wren's webcam: the preview at the foot is 16:9, and nothing around it is slanted or skewed.
  await bar.getByRole("button", { name: "Broadcast webcam" }).click();
  await expect(bar.getByRole("button", { name: "Stop sharing your webcam" })).toBeVisible();
  const preview = bar.getByRole("img", { name: /webcam/i });
  const shape = await box(preview);
  expect(Math.abs(shape.width / shape.height - 16 / 9)).toBeLessThan(0.02);
  const turned = await preview.evaluate((target) => {
    const page = globalThis as unknown as PageGlobals;
    const found: string[] = [];
    for (let at: PageNode | null = target as unknown as PageNode; at; at = at.parentElement) {
      const style = page.getComputedStyle(at);
      if (style.transform !== "none" || style.rotate !== "none" || style.scale !== "none" || style.translate !== "none") {
        found.push(`${at.tagName}.${at.className}: ${style.transform} ${style.rotate} ${style.scale}`);
      }
    }
    return found;
  });
  expect(turned, "the preview or something around it is transformed").toEqual([]);

  // Wren's screen too, on a laptop: the two "on air" buttons sit side by side, whole.
  await wren.setViewportSize({ width: 1366, height: 768 });
  await bar.getByRole("button", { name: "Broadcast screen" }).click();
  await wren.getByRole("dialog", { name: "Before you pick" }).getByRole("button", { name: "Choose what to share" }).click();
  await expect(bar.getByRole("button", { name: "Stop sharing your screen" })).toBeVisible();
  const onAir = [bar.getByRole("button", { name: "Screen on air" }), bar.getByRole("button", { name: "Webcam on air" })];
  for (const button of onAir) {
    await expectInside(button, bar);
    expect(await labelCut(button), "an on-air button's label is cut short").toBe(false);
  }
  const [screenBox, webcamBox] = [await box(onAir[0]!), await box(onAir[1]!)];
  expect(Math.abs(screenBox.y - webcamBox.y), "the on-air pair sits on one row").toBeLessThan(1);

  // Xavi here too, and the 48 fps note under the pair: on the laptop the whole party still
  // reads, none of it under the foot, as in Dark.
  await joinAs(owner, browser, baseURL, "Xavi");
  await wren.evaluate(() => {
    const fake = (globalThis as unknown as { graeaeFakeMedia: FakeMediaControl }).graeaeFakeMedia;
    const each = { powerEfficientEncoder: false, qualityLimitationReason: "none" };
    const entries: StatsEntry[] = [
      { type: "media-source", kind: "video", framesPerSecond: 48 },
      { type: "outbound-rtp", kind: "video", rid: "f", active: true, ...each },
      { type: "outbound-rtp", kind: "video", rid: "h", active: true, ...each },
    ];
    for (let i = 0; i < 5; i++) fake.stats("screen", entries, i * 2000);
  });
  await expect(bar.getByText(/Capturing at 48 fps/)).toBeVisible();
  await settled(wren);
  const party = bar.getByRole("region", { name: "Party", exact: true });
  for (const row of [party.getByRole("button", { name: /^Owner/ }), party.getByRole("button", { name: /^Xavi/ }), party.getByRole("link", { name: /^Wren/ })]) {
    await expect(row, "a member of the party is cut off at the foot").toBeInViewport({ ratio: 1 });
  }
  // On a shorter window the list scrolls, and its visible edge falls between whole rows:
  // no row shows in part, at any height or scroll.
  for (const height of [560, 590, 620, 650, 680]) {
    await wren.setViewportSize({ width: 1366, height });
    await settled(wren);
    await expect.poll(() => rowsShownInPart(wren), { message: `rows cut by the list's edge at 1366x${height}` }).toEqual([]);
    await wren.locator('[data-slot="bar-people"]').evaluate((list) => list.scrollBy(0, 25));
    await settled(wren);
    await expect.poll(() => rowsShownInPart(wren), { message: `rows cut by the list's edge at 1366x${height}, scrolled` }).toEqual([]);
    await wren.locator('[data-slot="bar-people"]').evaluate((list) => list.scrollTo(0, 0));
  }
  await wren.setViewportSize({ width: 1920, height: 953 });

  // Folded: the rail is 64px, both share buttons sit in it, and the avatar menu opens on screen.
  await wren.getByRole("button", { name: "Hide the bar" }).click();
  const rail = wren.getByRole("complementary", { name: "People" });
  await expect(wren.getByRole("button", { name: "Show the bar" })).toBeVisible();
  expect((await box(rail)).width).toBe(64);
  await expectInside(rail.getByRole("button", { name: "Screen on air" }), rail);
  await expectInside(rail.getByRole("button", { name: "Webcam on air" }), rail);
  await rail.getByRole("button", { name: "You", exact: true }).click();
  const menu = wren.getByRole("menu");
  await expect(menu).toBeVisible();
  await expectInside(menu, wren.locator("body"));
});

test("under Persona 4 the room's name rides one ribbon with its channel, the room's place in the list, and a long name ends in an ellipsis inside the bar", async ({
  browser,
  baseURL,
}) => {
  const owner = await (await newBrowser(browser, baseURL)).newPage();
  await owner.goto(`/setup#${SETUP_SECRET}`);
  await expect(owner.getByRole("heading", { name: "First room" })).toBeVisible();
  const bar = owner.getByRole("complementary", { name: "People" });
  // The instance's one room is first on the list: channel 1.
  const stamp = bar.locator('[data-slot="room-ribbon"] [data-slot="stamp"]');
  await expect(stamp).toHaveText("CH-01");

  // Renamed to 40 characters (the longest a name may be), then back, so the instance keeps
  // one room for the journeys after this one (a second room changes where setup lands).
  const address = new URL(owner.url()).pathname.slice("/r/".length);
  const long = "The Midnight Channel late night show room".slice(0, 40);
  const rename = (name: string) => owner.request.patch(`/api/owner/rooms/${address}`, { data: { name } });
  expect((await rename(long)).status(), "the rename was refused").toBe(200);
  try {
    const heading = bar.getByRole("heading", { level: 1 });
    await expect(heading).toHaveText(long);
    await expect(stamp).toHaveText("CH-01");
    await expectInside(heading, bar);
    const oneLine = await heading.evaluate((target) => {
      const element = target as unknown as PageNode;
      const style = (globalThis as unknown as PageGlobals).getComputedStyle(element);
      return element.scrollWidth > element.clientWidth && style.textOverflow === "ellipsis";
    });
    expect(oneLine, "the long name is cut by an ellipsis on one line").toBe(true);
    expect((await box(heading)).height, "the ribbon stays one line high").toBeLessThan(48);
  } finally {
    expect((await rename("First room")).status()).toBe(200);
  }
});

test("under Persona 4 the first-time notice and the hand-over offer are dialogue boxes whose titles and choices sit whole, in the foot, beside the rail and on the stage, in English and Portuguese", async ({
  browser,
  baseURL,
}) => {
  const owner = await (await newBrowser(browser, baseURL)).newPage();
  await owner.goto(`/setup#${SETUP_SECRET}`);
  await expect(owner.getByRole("heading", { name: "First room" })).toBeVisible();
  const bar = owner.getByRole("complementary", { name: "People" });
  await bar.getByRole("button", { name: "Broadcast screen" }).click();
  const notice = owner.getByRole("dialog", { name: "Before you pick" });
  await expect(notice).toBeVisible();
  await settled(owner);
  await expectInside(notice, bar);
  await expectPanelChoicesWhole(owner, notice);
  await notice.getByRole("button", { name: "Cancel" }).click();

  // Vitor, in Portuguese, on a laptop: the longest labels, in all three places.
  const vitor = await joinAs(owner, browser, baseURL, "Vitor", "pt-BR");
  await vitor.setViewportSize({ width: 1366, height: 768 });
  const barPt = vitor.getByRole("complementary", { name: "Pessoas" });
  const noticePt = vitor.getByRole("dialog", { name: "Antes de escolher" });
  await barPt.getByRole("button", { name: "Transmitir tela" }).click();
  await expect(noticePt).toBeVisible();
  await settled(vitor);
  await expectInside(noticePt, barPt);
  await expectPanelChoicesWhole(vitor, noticePt);
  await noticePt.getByRole("button", { name: "Cancelar" }).click();

  await vitor.getByRole("main", { name: "Palco" }).getByRole("button", { name: "Transmitir tela" }).click();
  await expect(noticePt).toBeVisible();
  await settled(vitor);
  await expectPanelChoicesWhole(vitor, noticePt);
  await noticePt.getByRole("button", { name: "Cancelar" }).click();

  await vitor.getByRole("button", { name: "Ocultar a barra" }).click();
  await barPt.getByRole("button", { name: "Transmitir tela" }).click();
  await expect(noticePt).toBeVisible();
  await settled(vitor);
  await expectPanelChoicesWhole(vitor, noticePt);
  // Beside the rail it sits over the stage, so its choices take the pointer (a click fails
  // on a panel the stage paints over).
  await noticePt.getByRole("button", { name: "Cancelar" }).click({ timeout: 5_000 });
  await expect(noticePt).toBeHidden();

  // The hand-over offer, the longest title, in the bar's foot of a second tab while the
  // first sends the webcam.
  await bar.getByRole("button", { name: "Broadcast webcam" }).click();
  const stop = bar.getByRole("button", { name: "Stop sharing your webcam" });
  await expect(stop).toBeVisible();
  try {
    const second = await owner.context().newPage();
    await second.goto(owner.url());
    const secondBar = second.getByRole("complementary", { name: "People" });
    await secondBar.getByRole("button", { name: "Broadcast webcam" }).click();
    const offer = secondBar.getByRole("dialog", { name: "Your webcam is already on air" });
    await expect(offer).toBeVisible();
    await settled(second);
    await expectInside(offer, secondBar);
    await expectPanelChoicesWhole(second, offer);
    await offer.getByRole("button", { name: "Cancel" }).click();
    await second.close();
  } finally {
    await stop.click();
  }
});

test("under Persona 4 a share whose device has gone quiet keeps its cell whole: only the glyph blinks, and under reduced motion it holds the red phase", async ({
  browser,
  baseURL,
}) => {
  test.setTimeout(60_000);
  const owner = await (await newBrowser(browser, baseURL)).newPage();
  await owner.goto(`/setup#${SETUP_SECRET}`);
  await expect(owner.getByRole("heading", { name: "First room" })).toBeVisible();
  const made = await owner.request.post("/api/owner/invites", { data: { name: "Ugo" } });
  expect(made.status(), "the invite was refused").toBe(200);
  const { invite } = (await made.json()) as CreateInviteAnswer;

  // While `online` is false, nothing passes between Ugo's tab and the instance.
  const ugo = await (await newBrowser(browser, baseURL)).newPage();
  let online = true;
  await ugo.routeWebSocket(/\/api\/socket/, (page) => {
    if (!online) return;
    const instance = page.connectToServer();
    page.onMessage((message) => {
      if (online) instance.send(message);
    });
    instance.onMessage((message) => {
      if (online) page.send(message);
    });
    page.onClose((code, reason) => {
      if (online) void instance.close({ code, reason });
    });
  });
  await ugo.goto(`/invite/${invite.code}`);
  await ugo.getByRole("button", { name: "Join as Ugo" }).click();
  await expect(ugo).toHaveURL(owner.url());
  await ugo.getByRole("complementary", { name: "People" }).getByRole("button", { name: "Broadcast webcam" }).click();
  const bar = owner.getByRole("complementary", { name: "People" });
  await expect(bar.getByRole("button", { name: "Watch Ugo's webcam" })).toBeVisible();

  online = false;
  const cell = bar.getByRole("button", { name: "Watch Ugo's webcam, reconnecting" });
  await expect(cell).toBeVisible({ timeout: 20_000 });
  const look = () =>
    cell.evaluate((button) => {
      const page = globalThis as unknown as { getComputedStyle(node: unknown): { opacity: string; color: string } };
      const glyph = (button as unknown as { querySelector(selector: string): unknown }).querySelector(".p4-icon") ?? button;
      return { opacity: page.getComputedStyle(button).opacity, glyph: page.getComputedStyle(glyph).color };
    });
  // Across a whole blink (1.2s), the cell never fades; the glyph is red or ink, never between.
  const seen = [];
  for (let i = 0; i < 8; i++) {
    seen.push(await look());
    await owner.waitForTimeout(200);
  }
  for (const { opacity } of seen) expect(opacity, "the cell faded mid-blink").toBe("1");
  for (const { glyph } of seen) expect(["rgb(212, 1, 0)", "rgb(22, 22, 22)"]).toContain(glyph);
  // Under reduced motion it holds still in the red phase, the cell whole.
  await owner.emulateMedia({ reducedMotion: "reduce" });
  for (let i = 0; i < 2; i++) {
    expect(await look()).toEqual({ opacity: "1", glyph: "rgb(212, 1, 0)" });
    await owner.waitForTimeout(600);
  }
  online = true;
});
