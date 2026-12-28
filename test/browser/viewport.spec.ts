// Widths the room, "You" and the owner page once broke at (ticket 09 of the UI pass): nothing
// scrolls the page sideways, nothing is pushed past its edge, and a tile's controls stay
// inside its picture. 640x400 and 683x384 are 1280x800 and 1366x768 at 200% zoom; 320 is a
// 1280px window at 400% (WCAG 1.4.10), where the stage goes above the bar and the owner's
// navigation above its section (a phone's own journeys are in phone.spec.ts). The room and "You" are the samples (`?sample`), which ask the
// instance nothing; the owner page is the owner's, on the instance the journeys share, as
// are the screen notice on an empty stage and the keyboard's walk through a grid that
// scrolls, whose members Oto, Uli, Bel and Nil no other journey uses.

import { expect, test, type Browser, type BrowserContext, type Page } from "@playwright/test";
import type { CreateInviteAnswer } from "../../src/shared/api.ts";
import { inBar, leave, SETUP_SECRET } from "./app.ts";

// Run in the page. Strings, since these files know no DOM.
/** Two frames: what a scroll or a resize sets on the next one (`scrollEdges`'s fade marks) has landed. */
const FRAMES = "new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)))";
const SIDEWAYS = "document.documentElement.scrollWidth - document.documentElement.clientWidth";
/** The controls on the stage's tiles that are rendered (a picture under 15rem has no volume). */
const RENDERED_CONTROLS = "[...document.querySelectorAll('main .controls button, main .controls input')].filter((control) => control.checkVisibility()).length";
/** Each control on a stage tile (shown or not until hover) that is not inside its picture, by name. */
const CUT_CONTROLS = `[...document.querySelectorAll('main figure')].flatMap((figure) => {
  const picture = figure.querySelector('.picture').getBoundingClientRect();
  return [...figure.querySelectorAll('.controls button, .controls input')]
    .filter((control) => {
      const r = control.getBoundingClientRect();
      return r.left < picture.left - 0.5 || r.right > picture.right + 0.5 || r.top < picture.top - 0.5 || r.bottom > picture.bottom + 0.5;
    })
    .map((control) => control.getAttribute('aria-label'));
})`;
/**
 * Where the focus is, if on a tile's control: whole on its picture, and clear of the fade at
 * whichever edge of the grid has more beyond it (its 2px ring at a 2px offset counted).
 */
const FOCUSED = `(() => {
  const control = document.activeElement;
  const picture = control.closest('figure')?.querySelector('.picture');
  if (!picture) return null;
  const area = control.closest('.area');
  const [c, p, a] = [control, picture, area].map((element) => element.getBoundingClientRect());
  return {
    name: control.getAttribute('aria-label'),
    visible: control.matches(':focus-visible'),
    onPicture: c.left >= p.left - 0.5 && c.right <= p.right + 0.5 && c.top >= p.top - 0.5 && c.bottom <= p.bottom + 0.5,
    clear: (!area.hasAttribute('data-above') || c.top - 4 >= a.top + 16 - 0.5) && (!area.hasAttribute('data-below') || c.bottom + 4 <= a.bottom - 16 + 0.5),
    scrolled: area.scrollTop,
  };
})()`;
interface Focused {
  name: string;
  visible: boolean;
  onPicture: boolean;
  clear: boolean;
  scrolled: number;
}
/** The focused control: which of its middle and corners something else covers, or the window cuts off. Null for none. */
const UNCOVERED = `(() => {
  const control = document.activeElement;
  if (!control || control === document.body) return null;
  const r = control.getBoundingClientRect();
  const points = { middle: [r.x + r.width / 2, r.y + r.height / 2], start: [r.x + 3, r.y + 3], end: [r.right - 3, r.bottom - 3] };
  return {
    name: control.getAttribute("aria-label") ?? control.textContent.trim(),
    inBar: !!control.closest("aside"),
    hidden: Object.entries(points).filter(([, [x, y]]) => {
      const top = document.elementFromPoint(x, y);
      return !top || !(control.contains(top) || top.contains(control));
    }).map(([name]) => name),
  };
})()`;
/** Boxes that scroll sideways where nothing should: every element but the focused share's strip. */
const SIDEWAYS_BOXES = `[...document.querySelectorAll('body *')]
  .filter((el) => /auto|scroll/.test(getComputedStyle(el).overflowX) && !el.classList.contains('scroll-fade-inline') && el.scrollWidth > el.clientWidth + 1)
  .map((el) => el.localName + (el.getAttribute('aria-label') ? ' ' + el.getAttribute('aria-label') : ''))`;

async function fits(page: Page) {
  await page.evaluate("document.fonts.ready");
  expect(await page.evaluate<number>(SIDEWAYS), "the page scrolls sideways").toBe(0);
  expect(await page.evaluate<string[]>(SIDEWAYS_BOXES), "a box scrolls sideways").toEqual([]);
}

const ZOOMED = [
  { width: 640, height: 400 },
  { width: 683, height: 384 },
];

test.describe("the room", () => {
  for (const viewport of [{ width: 320, height: 844 }, { width: 600, height: 768 }, ...ZOOMED]) {
    test(`fits at ${viewport.width}x${viewport.height}, every tile's controls on its picture`, async ({ page }) => {
      await page.setViewportSize(viewport);
      await page.goto("/r/den?sample=busy");
      const stage = page.getByRole("main", { name: "Stage" });
      await expect(stage.getByRole("figure")).toHaveCount(7);
      await fits(page);
      expect(await page.evaluate<string[]>(CUT_CONTROLS)).toEqual([]);
      // The stage keeps a width a picture can be watched at, beside the bar or under it.
      expect((await stage.boundingBox())!.width).toBeGreaterThanOrEqual(300);
      // At 200% zoom, no picture under 10rem: the grid takes fewer columns and scrolls.
      if (viewport.width >= 640)
        for (const width of await stage.locator(".picture").evaluateAll((pictures) => pictures.map((p) => p.getBoundingClientRect().width)))
          expect(width).toBeGreaterThanOrEqual(160);
    });
  }

  test("zoomed into a grid that scrolls, the grid lays out once at each size and raises no error", async ({ page }) => {
    // Every error the page raises, a "ResizeObserver loop" among them (which log.ts would send). Headless
    // Chromium has never raised that one, so the layouts below are the real guard.
    await page.addInitScript({ content: "globalThis.errors = []; addEventListener('error', (event) => errors.push(event.message));" });
    await page.setViewportSize({ width: 1366, height: 768 });
    await page.goto("/r/den?sample=busy");
    const area = page.getByRole("main", { name: "Stage" }).locator(".area");
    await expect(page.getByRole("main", { name: "Stage" }).getByRole("figure")).toHaveCount(7);
    await expect(area).not.toHaveClass(/scroll-fade/);
    // Each layout the grid takes, by the window's width: one a size, never a second a frame
    // later (as when a scrollbar's gutter appears and drops a column).
    await page.evaluate(`(() => {
      const element = document.querySelector('main .area');
      const layouts = (globalThis.layouts = []);
      new MutationObserver(() => {
        const style = getComputedStyle(element);
        layouts.push(innerWidth + ' ' + style.getPropertyValue('--cols') + ' ' + style.getPropertyValue('--scrolling'));
      }).observe(element, { attributes: true, attributeFilter: ['style', 'class'] });
    })()`);
    // From 100% straight to each zoomed size, as a zoom does: 683x384 leaves the grid 335px,
    // room for two 160px columns but for one once a scrollbar takes its 15px.
    for (const { width, height } of [
      { width: 833, height: 469 },
      { width: 700, height: 394 },
      { width: 683, height: 384 },
      { width: 640, height: 400 },
    ]) {
      await page.setViewportSize({ width: 1366, height: 768 });
      await page.evaluate(FRAMES);
      await page.setViewportSize({ width, height });
      await expect(area).toHaveClass(/scroll-fade/);
      await page.evaluate(FRAMES);
      await page.evaluate(FRAMES);
    }
    const layouts = await page.evaluate<string[]>("[...new Set(layouts)]");
    const widths = layouts.map((layout) => layout.split(" ")[0]);
    expect(layouts.filter((_, i) => widths.indexOf(widths[i]) !== i), `layouts: ${layouts.join(", ")}`).toEqual([]);
    expect(await page.evaluate<string[]>("errors")).toEqual([]);
  });

  test("at 320, the stage goes above the bar, which is never folded there, and the focus never lands under it", async ({ page }) => {
    await page.addInitScript({ content: "localStorage.setItem('graeae:rail', '1')" });
    await page.setViewportSize({ width: 320, height: 844 });
    await page.goto("/r/den?sample=busy");
    const bar = page.getByRole("complementary", { name: "People" });
    const stage = page.getByRole("main", { name: "Stage" });
    await expect(bar.getByRole("region", { name: "Here", exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: /^(Hide|Show) the bar$/ })).toHaveCount(0);
    await page.keyboard.press("[");
    await expect(bar.getByRole("region", { name: "Here", exact: true })).toBeVisible();
    const [above, under] = [(await stage.boundingBox())!, (await bar.boundingBox())!];
    expect(under.y).toBeGreaterThanOrEqual(above.y + above.height);
    await fits(page);

    // Every control, both ways: the bar's first, as the document has it, then the stage's.
    // Each is in the window, with nothing over its middle or its corners.
    const everyControl = await page.evaluate<number>(
      `[...document.querySelectorAll("a[href], button, input, [tabindex='0']")].filter((one) => one.tabIndex >= 0 && one.checkVisibility() && !one.closest("[inert]")).length`,
    );
    expect(everyControl).toBeGreaterThan(30);
    for (const key of ["Tab", "Shift+Tab"]) {
      const reached = new Set<string>();
      for (let step = 0; step < everyControl; step++) {
        await page.keyboard.press(key);
        await page.evaluate(FRAMES);
        const here = await page.evaluate<{ name: string; hidden: string[]; inBar: boolean } | null>(UNCOVERED);
        if (!here) break;
        expect(here.hidden, `${key} to ${here.name}`).toEqual([]);
        if (key === "Tab" && step === 1) expect(here.inBar, "the bar comes first").toBe(true);
        reached.add(`${step} ${here.name}`);
      }
      expect(reached.size, key).toBeGreaterThanOrEqual(everyControl - 1);
    }
    // Wide again, the rail is as it was left.
    await page.setViewportSize({ width: 1366, height: 768 });
    await expect(page.getByRole("button", { name: "Show the bar" })).toBeVisible();
  });

  test("a narrow window under 30rem high, as at 400% zoom, scrolls the stage away with the page", async ({ page }) => {
    for (const viewport of [{ width: 320, height: 256 }, { width: 342, height: 192 }]) {
      await page.setViewportSize(viewport);
      await page.goto("/r/den?sample=one");
      const stage = page.getByRole("main", { name: "Stage" });
      const picture = (await stage.locator(".picture").boundingBox())!;
      expect(picture.y).toBeGreaterThanOrEqual(0);
      expect(picture.y + picture.height).toBeLessThanOrEqual(viewport.height);
      await fits(page);
      await inBar(page).getByRole("button", { name: "Share screen" }).focus();
      await page.evaluate(FRAMES);
      const moved = (await stage.boundingBox())!;
      expect(moved.y + moved.height).toBeLessThanOrEqual(0);
    }
  });

  test("the rail's tooltip wraps a long unbroken name and its tags inside the window", async ({ page }) => {
    // 640 is the narrowest window with a rail.
    for (const viewport of [{ width: 640, height: 400 }, { width: 1366, height: 768 }]) {
      await page.setViewportSize(viewport);
      await page.goto("/r/den?sample=busy");
      // Folded once, the rail stays folded across the reload.
      const fold = page.getByRole("button", { name: /^(Hide|Show) the bar$/ });
      await expect(fold).toBeVisible();
      if ((await fold.textContent())?.includes("Hide") || (await fold.getAttribute("aria-label")) === "Hide the bar") await fold.click();
      await expect(page.getByRole("button", { name: "Show the bar" })).toBeVisible();
      // Duda shares and is reconnecting; her name is made 40 characters long where the tooltip shows it.
      await page.getByRole("button", { name: "Follow Duda, sharing, reconnecting" }).hover();
      const tip = page.locator('[data-slot="tooltip-content"]:not([data-state="closed"])');
      await expect(tip).toHaveText("Duda · sharing · reconnecting");
      await tip.locator("bdi").evaluate((name) => (name.textContent = "AlexandrinaVasconcelosCavalcantiNogueira"));
      await page.evaluate(FRAMES);
      const box = (await tip.boundingBox())!;
      expect(box.x + box.width, `${viewport.width}: past the window`).toBeLessThanOrEqual(viewport.width);
      expect(await tip.evaluate((content) => content.scrollWidth <= content.clientWidth), `${viewport.width}: past the tooltip`).toBe(true);
      await fits(page);
    }
  });

  test("at 683x384, your shares' notes scroll in the foot before the people give up their heading and three rows", async ({ page }) => {
    await page.setViewportSize({ width: 683, height: 384 });
    // The crowded sample: 20 here, and both your shares live, the screen with all four notes.
    await page.goto("/r/den?sample=crowd");
    await page.evaluate("document.fonts.ready.then(() => undefined)");
    const bar = page.getByRole("complementary", { name: "People" });
    const stop = bar.getByRole("button", { name: "Stop sharing your screen" });
    await expect(stop).toBeVisible();
    await page.evaluate(FRAMES);
    const measured = await page.evaluate<{ people: number; floor: number; given: string; footScrolls: boolean }>(`(() => {
      const people = document.querySelector("aside .people");
      const foot = document.querySelector("aside .foot");
      const style = getComputedStyle(people);
      const px = (name) => parseFloat(style.getPropertyValue(name));
      return {
        people: people.clientHeight,
        floor: px("--control-sm") + 3 * px("--row") + 1.75 * parseFloat(getComputedStyle(document.documentElement).fontSize),
        given: people.style.getPropertyValue("--people-min"),
        footScrolls: foot.scrollHeight > foot.clientHeight,
      };
    })()`);
    // The people keep their floor whole; the foot is what scrolls, the first share's notes past its end.
    expect(measured.given).toBe("");
    expect(measured.people).toBeGreaterThanOrEqual(measured.floor - 0.5);
    expect(measured.footScrolls).toBe(true);
    // The first share's preview and Stop are whole in the foot as it opens.
    const [foot, stopBox] = [(await page.locator("aside .foot").boundingBox())!, (await stop.boundingBox())!];
    expect(stopBox.y + stopBox.height).toBeLessThanOrEqual(foot.y + foot.height + 0.5);
    await fits(page);
  });

  test("at 683x384, one share with no notes sits whole in the foot, 8px above the share buttons, and nothing scrolls for the space between", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 683, height: 384 });
    // Your webcam alone, with no notes.
    await page.goto("/r/den?sample=none");
    await page.evaluate("document.fonts.ready.then(() => undefined)");
    const bar = page.getByRole("complementary", { name: "People" });
    await expect(bar.getByRole("button", { name: "Stop sharing your webcam" })).toBeVisible();
    await page.evaluate(FRAMES);
    const measured = await page.evaluate<{ scrolls: boolean; unitToFoot: number; footToButtons: number }>(`(() => {
      const foot = document.querySelector("aside .foot");
      const unit = foot.querySelector("figure");
      const buttons = document.getElementById("share-screen");
      return {
        scrolls: foot.scrollHeight > foot.clientHeight,
        unitToFoot: foot.getBoundingClientRect().bottom - unit.getBoundingClientRect().bottom,
        footToButtons: buttons.getBoundingClientRect().top - foot.getBoundingClientRect().bottom,
      };
    })()`);
    expect(measured.scrolls).toBe(false);
    expect(measured.unitToFoot).toBeCloseTo(0, 0);
    expect(measured.footToButtons).toBeCloseTo(8, 0);
    await fits(page);
  });

  test("alone, the stage's Share screen opens its tooltip clear of the hint above and of Share webcam below", async ({ page }) => {
    for (const size of [
      { width: 1366, height: 768 },
      { width: 683, height: 384 },
      { width: 320, height: 844 },
    ]) {
      await page.setViewportSize(size);
      await page.goto("/r/den?sample=quiet");
      await page.evaluate("document.fonts.ready.then(() => undefined)");
      const stage = page.getByRole("main");
      const hint = stage.getByText("Share your screen or webcam, and whoever is here can watch it.");
      const screen = stage.getByRole("button", { name: "Share screen" });
      const webcam = stage.getByRole("button", { name: "Share webcam" });
      await screen.focus();
      const tip = page.locator('[data-slot="tooltip-content"]:not([data-state="closed"])').filter({ hasText: "Share screen" });
      await expect(tip).toBeVisible();
      await page.evaluate(FRAMES);
      const [hintBox, tipBox, webcamBox] = [(await hint.boundingBox())!, (await tip.boundingBox())!, (await webcam.boundingBox())!];
      expect(tipBox.y, `${size.width}x${size.height}: the tooltip covers the hint`).toBeGreaterThanOrEqual(hintBox.y + hintBox.height);
      expect(tipBox.y + tipBox.height, `${size.width}x${size.height}: the tooltip covers Share webcam`).toBeLessThanOrEqual(webcamBox.y);
    }
  });

  test("with no share of yours, the empty foot takes no height and the share buttons take no space above them", async ({ page }) => {
    await page.setViewportSize({ width: 683, height: 384 });
    await page.goto("/r/den?sample=quiet");
    await page.evaluate("document.fonts.ready.then(() => undefined)");
    await expect(page.getByRole("complementary", { name: "People" }).getByRole("button", { name: "Share screen" })).toBeVisible();
    await page.evaluate(FRAMES);
    const foot = await page.evaluate<{ height: number; actionsPadding: string }>(`(() => ({
      height: document.querySelector("aside .foot").getBoundingClientRect().height,
      actionsPadding: getComputedStyle(document.querySelector("aside .actions")).paddingTop,
    }))()`);
    expect(foot.height).toBe(0);
    expect(foot.actionsPadding).toBe("0px");
  });
});

test("the invite page fits at 320 with a 40-character name, Join's label wrapping whole inside the column", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 844 });
  await page.goto("/invite/sample?sample=long-rooms");
  const join = page.getByRole("button", { name: "Join as AlexandrinaVasconcelosCavalcantiNogueira" });
  await expect(join).toBeVisible();
  await fits(page);
  const box = (await join.boundingBox())!;
  expect(box.x).toBeGreaterThanOrEqual(24);
  expect(box.x + box.width).toBeLessThanOrEqual(320 - 24);
  expect(await join.evaluate((button) => button.scrollWidth <= button.clientWidth && button.scrollHeight <= button.clientHeight)).toBe(true);
});

test("“You” fits at 320", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 844 });
  await page.goto("/you?sample");
  await expect(page.getByRole("heading", { name: "You" })).toBeVisible();
  await fits(page);
});

test("the owner page fits at 320 and 639, its navigation above the section", async ({ page }) => {
  await page.goto(`/setup#${SETUP_SECRET}`);
  await expect(page.getByRole("heading", { name: "First room" })).toBeVisible();
  for (const viewport of [
    { width: 320, height: 844 },
    { width: 639, height: 800 },
  ]) {
    await page.setViewportSize(viewport);
    await page.goto("/owner/invites");
    const heading = page.getByRole("heading", { name: "Invites" });
    await expect(heading).toBeVisible();
    await fits(page);
    const nav = (await page.getByRole("navigation", { name: "Owner page" }).boundingBox())!;
    const section = (await heading.boundingBox())!;
    expect(section.y).toBeGreaterThan(nav.y + nav.height);
    // The form keeps the width of the panel, not a sliver beside the navigation.
    expect((await page.getByLabel("Display name").boundingBox())!.width).toBeGreaterThan(viewport.width / 2);
  }
});

test("the owner page under 40rem keeps 8px of its panel at each side of its content", async ({ page }) => {
  await page.goto(`/setup#${SETUP_SECRET}`);
  await expect(page.getByRole("heading", { name: "First room" })).toBeVisible();
  await page.setViewportSize({ width: 320, height: 844 });
  await page.goto("/owner/people");
  await expect(page.getByRole("heading", { name: "People" })).toBeVisible();
  const panel = page.getByRole("dialog", { name: "Owner" });
  // It grows as it opens, and the two boxes are read one after the other.
  await panel.evaluate((element) => Promise.all(element.getAnimations().map((one: { finished: Promise<unknown> }) => one.finished)));
  const [outer, content] = [(await panel.boundingBox())!, (await panel.getByRole("main").boundingBox())!];
  expect(Math.round(content.x - outer.x)).toBe(8);
  expect(Math.round(outer.x + outer.width - (content.x + content.width))).toBe(8);
});

const opened: BrowserContext[] = [];
test.afterEach(async () => {
  await leave(opened);
});

async function newPage(browser: Browser, baseURL: string | undefined): Promise<Page> {
  const context = await browser.newContext({ baseURL });
  opened.push(context);
  return context.newPage();
}

/** The owner, alone in the first room at `viewport`. */
async function ownerAt(browser: Browser, baseURL: string | undefined, viewport: { width: number; height: number }) {
  const owner = await newPage(browser, baseURL);
  await owner.setViewportSize(viewport);
  await owner.goto(`/setup#${SETUP_SECRET}`);
  await expect(owner.getByRole("heading", { name: "First room" })).toBeVisible();
  return owner;
}

/** The panel the share buttons open first, whole in the window, which scrolls nowhere sideways. */
async function noticeInWindow(page: Page) {
  const notice = page.getByRole("dialog", { name: "Before you pick" });
  await expect(notice).toBeVisible();
  await notice.evaluate((element) => element.scrollIntoView({ block: "nearest" }));
  await fits(page);
  const box = (await notice.boundingBox())!;
  const { width, height } = page.viewportSize()!;
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width).toBeLessThanOrEqual(width);
  expect(box.y + box.height).toBeLessThanOrEqual(height);
}

test("the screen notice keeps within the empty stage at 640x400 and at 320, beside the rail at 640x400, and in the bar at 320", async ({ browser, baseURL }) => {
  const owner = await ownerAt(browser, baseURL, { width: 640, height: 400 });
  await owner.getByRole("main", { name: "Stage" }).getByRole("button", { name: "Share screen" }).click();
  await noticeInWindow(owner);
  await owner.keyboard.press("Escape");
  await owner.getByRole("button", { name: "Hide the bar" }).click();
  await inBar(owner).getByRole("button", { name: "Share screen" }).click();
  await noticeInWindow(owner);

  const narrow = await ownerAt(browser, baseURL, { width: 320, height: 844 });
  await narrow.getByRole("main", { name: "Stage" }).getByRole("button", { name: "Share screen" }).click();
  await noticeInWindow(narrow);
  // It takes its own room under the choices: the stage, as tall as what it holds, scrolls nothing.
  expect(await narrow.evaluate("(({ scrollHeight, clientHeight }) => scrollHeight - clientHeight)(document.querySelector('main .empty'))")).toBe(0);
  await narrow.keyboard.press("Escape");
  await inBar(narrow).getByRole("button", { name: "Share screen" }).click();
  await noticeInWindow(narrow);
});

test("at 683x384, five watched shares with two audible screens: Tab and Shift+Tab reach each control whole on its picture, clear of the fade", async ({
  browser,
  baseURL,
}) => {
  const owner = await ownerAt(browser, baseURL, { width: 683, height: 384 });
  const room = owner.url();
  async function join(name: string): Promise<Page> {
    const made = await owner.request.post("/api/owner/invites", { data: { name } });
    expect(made.status(), "the invite was refused").toBe(200);
    const { invite } = (await made.json()) as CreateInviteAnswer;
    const page = await newPage(browser, baseURL);
    await page.goto(`/invite/${invite.code}`);
    await page.getByRole("button", { name: `Join as ${name}` }).click();
    await expect(page).toHaveURL(room);
    await expect(page.getByRole("link", { name: `${name} · you` })).toBeVisible();
    return page;
  }
  const share = async (page: Page, kind: "screen" | "webcam") => {
    await inBar(page).getByRole("button", { name: kind === "screen" ? "Share screen" : "Share webcam" }).click();
    if (kind === "screen") await page.getByRole("dialog", { name: "Before you pick" }).getByRole("button", { name: "Choose what to share" }).click();
    await expect(page.getByRole("button", { name: `Stop sharing your ${kind}` })).toBeVisible();
  };
  const oto = await join("Oto");
  await share(oto, "screen");
  await share(oto, "webcam");
  await share(await join("Uli"), "screen");
  await share(await join("Bel"), "webcam");
  await share(await join("Nil"), "webcam");

  const stage = owner.getByRole("main", { name: "Stage" });
  await expect(owner.getByRole("region", { name: "Here" }).getByRole("button", { name: "Watch Nil’s webcam" })).toBeVisible();
  await owner.getByRole("group", { name: "Watch" }).getByRole("button", { name: "Watch everything" }).click();
  await expect(stage.getByRole("figure")).toHaveCount(5);
  await expect(stage.getByRole("button", { name: "Hear only Oto’s screen" })).toBeAttached();
  expect(await owner.evaluate<string[]>(CUT_CONTROLS)).toEqual([]);
  for (const width of await stage.locator(".picture").evaluateAll((pictures) => pictures.map((p) => p.getBoundingClientRect().width)))
    expect(width).toBeGreaterThanOrEqual(160);

  const where = () => owner.evaluate<Focused | null>(FOCUSED);
  await owner.getByRole("link", { name: "Skip to the stage" }).focus();
  await owner.keyboard.press("Enter");
  const reached: string[] = [];
  let scrolled = 0;
  for (const key of ["Tab", "Shift+Tab"]) {
    for (let step = 0; step < 40; step++) {
      await owner.keyboard.press(key);
      await owner.evaluate(FRAMES);
      const here = await where();
      if (!here) break;
      expect(here, `${key} to ${here.name}`).toMatchObject({ visible: true, onPicture: true, clear: true });
      reached.push(`${key} ${here.name}`);
      scrolled = Math.max(scrolled, here.scrolled);
    }
  }
  // Every control of the five tiles, both ways, and the grid scrolled to reach them.
  const controls = await owner.evaluate<number>(RENDERED_CONTROLS);
  expect(controls).toBeGreaterThanOrEqual(20);
  expect(reached.filter((step) => step.startsWith("Tab "))).toHaveLength(controls);
  expect(reached.filter((step) => step.startsWith("Shift+Tab "))).toHaveLength(controls);
  expect(scrolled).toBeGreaterThan(0);
});
