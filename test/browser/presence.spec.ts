import { expect, test, type Browser, type BrowserContext, type Locator, type Page } from "@playwright/test";
import type { CreateInviteAnswer } from "../../src/shared/api.ts";
import { leave, SETUP_SECRET } from "./app.ts";

// Journeys share one instance, so members from other journeys may be in the room's
// "Not here" list too. This one names its member Edu, whom no other journey uses.

const opened: BrowserContext[] = [];

test.afterEach(async () => {
  await leave(opened);
});

async function newBrowser(browser: Browser, baseURL: string | undefined): Promise<BrowserContext> {
  const context = await browser.newContext({ baseURL });
  opened.push(context);
  return context;
}

test("two members see each other arrive, leave and come back in the bar", async ({ browser, baseURL }) => {
  const ownerContext = await newBrowser(browser, baseURL);
  const owner = await ownerContext.newPage();
  await owner.goto(`/setup#${SETUP_SECRET}`);
  await expect(owner.getByRole("heading", { name: "First room" })).toBeVisible();
  const room = owner.url();
  const ownerHere = owner.getByRole("region", { name: "Here" });
  const ownerAway = owner.getByRole("region", { name: "Not here" });
  await expect(ownerHere.getByRole("link", { name: /Owner/ })).toContainText("you");
  // A screen reader hears nothing as the room loads (who was here already is read with the bar).
  await expect(owner.getByRole("status").filter({ hasText: /\S/ })).toHaveCount(0);

  // The owner's invite, made the way the owner page makes it.
  const made = await ownerContext.request.post("/api/owner/invites", { data: { name: "Edu" } });
  expect(made.status(), "the invite was refused").toBe(200);
  const { invite } = (await made.json()) as CreateInviteAnswer;

  // Edu joins and lands in the room: each sees the other present.
  const eduContext = await newBrowser(browser, baseURL);
  const edu = await eduContext.newPage();
  await edu.goto(`/invite/${invite.code}`);
  await edu.getByRole("button", { name: "Join as Edu" }).click();
  await expect(edu).toHaveURL(room);
  const eduHere = edu.getByRole("region", { name: "Here" });
  await expect(eduHere.getByRole("link", { name: /Edu/ })).toContainText("you");
  await expect(eduHere.getByRole("button", { name: "Follow Owner" })).toBeVisible();
  await expect(ownerHere.getByRole("button", { name: "Follow Edu" })).toBeVisible();
  // Edu arriving is said to the owner's screen reader.
  await expect(owner.getByRole("status").filter({ hasText: "Edu is here" })).toHaveCount(1);
  await expect(ownerAway.getByText("Edu", { exact: true })).toHaveCount(0);

  // A second tab, then closing one of the two: Edu is listed once and still here.
  const second = await eduContext.newPage();
  await second.goto(room);
  await expect(second.getByRole("region", { name: "Here" }).getByRole("link", { name: /Edu/ })).toBeVisible();
  await expect(ownerHere.getByRole("button", { name: "Follow Edu" })).toHaveCount(1);
  await second.close();
  await expect(ownerHere.getByRole("button", { name: "Follow Edu" })).toBeVisible();

  // Closing the last tab moves Edu to "Not here" at once; coming back moves them up again.
  await edu.close();
  await expect(ownerAway.getByText("Edu", { exact: true })).toBeVisible();
  await expect(ownerHere.getByRole("button", { name: "Follow Edu" })).toHaveCount(0);
  const back = await eduContext.newPage();
  await back.goto(room);
  await expect(ownerHere.getByRole("button", { name: "Follow Edu" })).toBeVisible();

  // Edu's own name opens "You" over the room, so Edu stays here.
  await back.getByRole("link", { name: /Edu/ }).click();
  await expect(back).toHaveURL(/\/you$/);
  await expect(back.getByRole("dialog", { name: "You" })).toBeVisible();
  await expect(ownerHere.getByRole("button", { name: "Follow Edu" })).toBeVisible();
  await back.keyboard.press("Escape");
  await expect(back).toHaveURL(room);
  await expect(ownerHere.getByRole("button", { name: "Follow Edu" })).toBeVisible();

  // Navigating away within the app is a clean leave too: here, the browser's history
  // moving the page to an address with nothing there and back, since every link Edu has
  // out of the room opens over it.
  await back.evaluate("history.pushState(null, '', '/nowhere'); dispatchEvent(new PopStateEvent('popstate'))");
  await expect(back.getByRole("heading", { name: "Nothing here" })).toBeVisible();
  await expect(ownerAway.getByText("Edu", { exact: true })).toBeVisible();
  await back.goBack();
  await expect(ownerHere.getByRole("button", { name: "Follow Edu" })).toBeVisible();

  // The folded bar keeps the present members as initials.
  await foldBar(owner);
  await expect(owner.getByRole("button", { name: "Follow Edu" })).toHaveText("E");
});

async function foldBar(page: Page) {
  await page.getByRole("button", { name: "Hide the bar" }).click();
  await expect(page.getByRole("button", { name: "Show the bar" })).toBeVisible();
}

test("a crowded bar's people and a focused share's strip fade only at an end with more beyond it, and a key brings what it reaches clear of the fade", async ({ browser, baseURL }) => {
  const context = await newBrowser(browser, baseURL);
  const page = await context.newPage();
  await page.setViewportSize({ width: 1366, height: 768 });
  // The crowded sample: 19 here and 12 not here, more than the bar shows.
  await page.goto("/r/den?sample=crowd");
  await page.evaluate("document.fonts.ready.then(() => undefined)");
  const people = page.locator("aside .people");
  await expect(people).toHaveAttribute("data-below", "");
  await expect(people).not.toHaveAttribute("data-above");
  // Scrolled to its end, again each try, as a late font or row can lengthen it after the scroll.
  await expect(async () => {
    await people.evaluate((list) => (list.scrollTop = list.scrollHeight));
    await expect(people).toHaveAttribute("data-above", "", { timeout: 1000 });
    await expect(people).not.toHaveAttribute("data-below", { timeout: 1000 });
  }).toPass();

  // A share focused, the rest go to the strip beneath it, which overflows here: the last picture
  // shows only in part, under the fade at the strip's end, and nothing fades at its start.
  await page.goto("/r/den?sample=busy");
  const stage = page.getByRole("main", { name: "Stage" });
  const first = stage.getByRole("figure").first();
  await first.hover();
  await first.getByRole("button", { name: /^Focus / }).click();
  await page.mouse.move(0, 0);
  const strip = stage.getByRole("list", { name: "Other shares" });
  const pictures = strip.getByRole("button", { name: /^Focus / });
  await expect(strip).toHaveAttribute("data-end", "");
  await expect(strip).not.toHaveAttribute("data-start");
  const place = (control: Locator) =>
    control.evaluate((element) => {
      const list = element.closest("ul")!;
      const box = element.getBoundingClientRect();
      const edges = list.getBoundingClientRect();
      return {
        start: Math.round(box.left - edges.left),
        end: Math.round(edges.right - box.right),
        fadesAtStart: list.hasAttribute("data-start"),
        fadesAtEnd: list.hasAttribute("data-end"),
        scrolled: list.scrollLeft,
        focused: element === element.ownerDocument.activeElement,
      };
    });
  const last = pictures.last();
  const partly = await place(last);
  expect(partly.end).toBeLessThan(0);
  // At least 20px of it shows, where the pointer presses below.
  expect(partly.start + 20).toBeLessThan(await strip.evaluate((list) => list.clientWidth));

  // A pointer pressed on that picture takes the focus but leaves the strip where it is, so the
  // picture does not move from under it. (Let go elsewhere, it focuses nothing.)
  const box = (await last.boundingBox())!;
  await page.mouse.move(box.x + 20, box.y + box.height / 2);
  await page.mouse.down();
  await expect(last).toBeFocused();
  expect((await place(last)).scrolled).toBe(0);
  await page.mouse.move(0, 0);
  await page.mouse.up();

  // Tab, then Shift+Tab, bring each control they reach in it whole into view, 20px clear of a fade.
  const clear = async () => {
    // The fade's attributes follow the scroll event, which Chrome fires a frame after the scroll.
    await page.evaluate("new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)))");
    const at = await place(page.locator(":focus"));
    expect(at.start).toBeGreaterThanOrEqual(at.fadesAtStart ? 20 : 0);
    expect(at.end).toBeGreaterThanOrEqual(at.fadesAtEnd ? 20 : 0);
  };
  await pictures.first().focus();
  for (let step = 0; step < 20 && !(await place(last)).focused; step++) {
    await page.keyboard.press("Tab");
    await clear();
  }
  await expect(last).toBeFocused();
  await expect(strip).toHaveAttribute("data-start", "");
  await expect(strip).not.toHaveAttribute("data-end");
  for (let step = 0; step < 20 && !(await place(pictures.first())).focused; step++) {
    await page.keyboard.press("Shift+Tab");
    await clear();
  }
  await expect(pictures.first()).toBeFocused();
  await expect(strip).not.toHaveAttribute("data-start");
});
