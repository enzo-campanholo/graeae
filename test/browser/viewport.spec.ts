// Widths the room, "You" and the owner page once broke at (ticket 09 of the UI pass): nothing
// scrolls the page sideways, nothing is pushed past its edge, and a tile's controls stay
// inside its picture. 640x400 and 683x384 are 1280x800 and 1366x768 at 200% zoom; 320 is a
// 1280px window at 400% (WCAG 1.4.10), where the bar and the owner's navigation go above
// what they squeezed. The room and "You" are the samples (`?sample`), which ask the
// instance nothing; the owner page is the owner's, on the instance the journeys share.

import { expect, test, type Page } from "@playwright/test";
import { SETUP_SECRET } from "./app.ts";

// Run in the page. Strings, since these files know no DOM.
const SIDEWAYS = "document.documentElement.scrollWidth - document.documentElement.clientWidth";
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
    });
  }

  test("at 320, the bar goes above the stage, and the rail stays beside it", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 844 });
    await page.goto("/r/den?sample=busy");
    const bar = page.getByRole("complementary", { name: "People" });
    const stage = page.getByRole("main", { name: "Stage" });
    const [above, under] = [(await bar.boundingBox())!, (await stage.boundingBox())!];
    expect(under.y).toBeGreaterThanOrEqual(above.y + above.height);
    await page.getByRole("button", { name: "Hide the bar" }).click();
    const [rail, beside] = [(await bar.boundingBox())!, (await stage.boundingBox())!];
    expect(beside.x).toBeGreaterThanOrEqual(rail.x + rail.width);
    await fits(page);
  });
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
