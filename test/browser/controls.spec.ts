// A tile's controls under a mouse: when they show over the picture, and when they and the
// pointer leave it. Under a touch they are in phone.spec.ts. The sample (`?sample=one`: Caio's
// screen, alone on the stage) stands in for a room where no one else is needed; the last
// journey is on the instance the journeys share, with a member, Ilma, no other journey uses.

import { expect, test, type BrowserContext, type Page } from "@playwright/test";
import type { CreateInviteAnswer } from "../../src/shared/api.ts";
import { inBar, leave, NO_FULLSCREEN, SETUP_SECRET } from "./app.ts";

const opened: BrowserContext[] = [];
test.afterEach(async () => {
  await leave(opened);
});

/** What a member sees of the stage's one tile: whether its controls show, and whether the pointer does over its picture. */
function seen(page: Page) {
  const picture = page.getByRole("main", { name: "Stage" }).locator(".picture");
  const expectBoth = (controls: "shown" | "gone", pointer: "shown" | "gone") =>
    expect
      .poll(() =>
        picture.evaluate((element) => {
          // Read as text, since the journeys' types have no DOM.
          const { getComputedStyle, document } = globalThis as unknown as {
            getComputedStyle: (element: unknown) => { opacity: string; cursor: string };
            document: { elementsFromPoint: (x: number, y: number) => unknown[] };
          };
          const inside = element as unknown as { querySelector: (selector: string) => unknown };
          return {
            controls: getComputedStyle(inside.querySelector(".controls")).opacity === "1" ? "shown" : getComputedStyle(inside.querySelector(".controls")).opacity === "0" ? "gone" : "between",
            pointer: getComputedStyle(element).cursor === "none" && getComputedStyle(document.elementsFromPoint(300, 300)[0]).cursor === "none" ? "gone" : "shown",
          };
        }),
      )
      .toEqual({ controls, pointer });
  return { picture, expectBoth };
}

for (const { by, before } of [
  { by: "the screen", before: "" },
  { by: "the window, where the browser has no fullscreen for elements", before: NO_FULLSCREEN },
]) {
  test(`a picture filling ${by} loses its controls and the pointer after 3 seconds without movement, until a movement or a key`, async ({ page }) => {
    if (before) await page.addInitScript({ content: before });
    await page.clock.install();
    await page.goto("/r/den?sample=one");
    const { picture, expectBoth } = seen(page);
    const tile = page.getByRole("main", { name: "Stage" }).getByRole("figure");
    await picture.hover();
    await expectBoth("shown", "shown");
    // In the grid they stay as long as the pointer is on the picture.
    await page.clock.runFor(10_000);
    await expectBoth("shown", "shown");

    await tile.getByRole("button", { name: "Show Caio’s screen fullscreen" }).click();
    await expect(tile.getByRole("button", { name: "Leave fullscreen" })).toHaveCount(1);
    await page.mouse.move(400, 400);
    await page.clock.runFor(2_500);
    await expectBoth("shown", "shown");
    await page.clock.runFor(1_000);
    await expectBoth("gone", "gone");

    // A movement brings both back, and the 3 seconds count from the last one.
    await page.mouse.move(420, 400);
    await expectBoth("shown", "shown");
    await page.clock.runFor(2_000);
    await page.mouse.move(440, 400);
    await page.clock.runFor(2_000);
    await expectBoth("shown", "shown");
    await page.clock.runFor(1_500);
    await expectBoth("gone", "gone");

    // A move that goes nowhere, as a browser may send of a pointer that lies still, is none.
    await page.mouse.move(440, 400);
    await expectBoth("gone", "gone");

    // So does a key, whatever it does; the focus a mouse press left on a control holds nothing.
    await page.keyboard.press("ArrowUp");
    await expectBoth("shown", "shown");
    await page.clock.runFor(3_500);
    await expectBoth("gone", "gone");

    // Resting on the controls holds both.
    await tile.getByRole("button", { name: "Leave fullscreen" }).hover();
    await expectBoth("shown", "shown");
    await page.clock.runFor(10_000);
    await expectBoth("shown", "shown");
    await page.mouse.move(400, 400);
    await page.clock.runFor(3_500);
    await expectBoth("gone", "gone");

    // So does the keyboard's focus in them.
    await page.keyboard.press("Shift+Tab");
    await page.keyboard.press("Tab");
    await expect(tile.getByRole("button", { name: "Leave fullscreen" })).toBeFocused();
    await page.clock.runFor(10_000);
    await expectBoth("shown", "shown");

    // Left, the picture is one of the grid's again.
    await page.keyboard.press("Enter");
    await expect(tile.getByRole("button", { name: "Show Caio’s screen fullscreen" })).toHaveCount(1);
    await picture.hover();
    await page.clock.runFor(10_000);
    await expectBoth("shown", "shown");
  });
}

test("in the grid a mouse press on a control does not hold them once the pointer leaves, and the keyboard's focus does", async ({ page }) => {
  await page.goto("/r/den?sample=one");
  const { picture, expectBoth } = seen(page);
  const tile = page.getByRole("main", { name: "Stage" }).getByRole("figure");
  // Back and Focus stay in the pill; pressed with the mouse, the control in their place takes no focus of its own.
  await picture.hover();
  const fullscreen = tile.getByRole("button", { name: /fullscreen$/i });
  await fullscreen.click();
  await expect(fullscreen).toHaveAccessibleName("Leave fullscreen");
  await fullscreen.click();
  await expect(fullscreen).toHaveAccessibleName("Show Caio’s screen fullscreen");
  await expect(fullscreen).toBeFocused();
  await inBar(page).getByRole("link", { name: "Marta · you" }).hover();
  await expectBoth("gone", "shown");

  await page.getByRole("link", { name: "Skip to the stage" }).focus();
  await page.keyboard.press("Enter");
  await page.keyboard.press("Tab");
  await expect(tile.getByRole("button", { name: "Focus Caio’s screen" })).toBeFocused();
  await expectBoth("shown", "shown");
});

test("a held volume keeps them, and no key opens something behind a fullscreen picture", async ({ browser, baseURL }) => {
  const context = await browser.newContext({ baseURL });
  opened.push(context);
  const owner = await context.newPage();
  await owner.goto(`/setup#${SETUP_SECRET}`);
  await expect(owner.getByRole("heading", { name: "First room" })).toBeVisible();
  const made = await context.request.post("/api/owner/invites", { data: { name: "Ilma" } });
  const { invite } = (await made.json()) as CreateInviteAnswer;
  const ilmaContext = await browser.newContext({ baseURL });
  opened.push(ilmaContext);
  const ilma = await ilmaContext.newPage();
  await ilma.goto(`/invite/${invite.code}`);
  await ilma.getByRole("button", { name: "Join as Ilma" }).click();
  await expect(ilma.getByRole("link", { name: "Ilma · you" })).toBeVisible();
  await inBar(ilma).getByRole("button", { name: "Share screen" }).click();
  await ilma.getByRole("dialog", { name: "Before you pick" }).getByRole("button", { name: "Choose what to share" }).click();

  await owner.getByRole("region", { name: "Here" }).getByRole("button", { name: "Watch Ilma’s screen" }).click();
  const { picture, expectBoth } = seen(owner);
  const volume = owner.getByRole("slider", { name: "Volume of Ilma’s screen" });

  // In the grid, dragged off the picture and held.
  await volume.hover();
  await owner.mouse.down();
  await owner.mouse.move(20, 400, { steps: 4 });
  await owner.waitForTimeout(500);
  await expectBoth("shown", "shown");
  await owner.mouse.up();
  await expectBoth("gone", "shown");

  // Fullscreen, off the pill and held still.
  await picture.dblclick({ position: { x: 300, y: 300 } });
  await expect(owner.getByRole("button", { name: "Leave fullscreen" })).toHaveCount(1);
  await volume.hover();
  await owner.mouse.down();
  await owner.mouse.move(400, 400, { steps: 4 });
  await owner.waitForTimeout(3_800);
  await expectBoth("shown", "shown");
  // Let go, they have their 3 seconds.
  await owner.mouse.up();
  await owner.waitForTimeout(1_000);
  await expectBoth("shown", "shown");
  await expectBoth("gone", "gone");

  // The first press of S on a device opens the notice before the picker, and "[" folds the bar: neither, behind the picture.
  await owner.keyboard.press("s");
  await owner.keyboard.press("[");
  await owner.waitForTimeout(300);
  await owner.keyboard.press("Escape");
  if (await owner.getByRole("button", { name: "Leave fullscreen" }).count()) await picture.dblclick({ position: { x: 300, y: 300 } });
  await expect(owner.getByRole("button", { name: "Show Ilma’s screen fullscreen" })).toHaveCount(1);
  await expect(owner.getByRole("dialog")).toHaveCount(0);
  await expect(owner.getByRole("button", { name: "Hide the bar" })).toBeVisible();
  // Out of fullscreen, S asks as ever.
  await owner.keyboard.press("s");
  await expect(owner.getByRole("dialog", { name: "Before you pick" })).toBeVisible();
});
