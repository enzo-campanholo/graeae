// The room and the plain pages with the made-up data of `?sample`, whose shares draw
// pictures, in the fake-media build. See capture.config.ts.

import { expect, test, type Page } from "@playwright/test";
import { PHONE_SIZES, shoot, type ShootOptions } from "./shoot.ts";

const stageOf = (page: Page) => page.getByRole("main", { name: "Stage" });

/** Opens `path` with the sample `variant` and waits for its page to draw. */
async function open(page: Page, path: string, variant = "") {
  await page.goto(`${path}?sample${variant ? `=${variant}` : ""}`);
  await page.waitForLoadState("networkidle");
}

/** Scrolls each of `selectors` to its `end`, then waits two frames for its edge fades to follow. */
function scrolled(end: "top" | "bottom", ...selectors: string[]) {
  return async (page: Page) => {
    for (const selector of selectors) {
      await page.locator(selector).evaluate((element, end) => {
        element.scrollTop = end === "top" ? 0 : element.scrollHeight;
      }, end);
    }
    await page.evaluate("new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)))");
  };
}

test("the room, with pictures", async ({ page }) => {
  await open(page, "/r/den", "busy");
  const stage = stageOf(page);
  await expect(page.getByRole("region", { name: "Here", exact: true })).toBeVisible();
  await expect(stage.getByRole("figure")).toHaveCount(7);
  await shoot(page, "room--sample-busy");

  // The hover pill on a picture.
  const tile = stage.getByRole("figure").first();
  await shoot(page, "room--sample-hover", { redo: () => tile.hover() });

  // One share focused, the rest in the strip beneath it.
  await tile.hover();
  await tile.getByRole("button", { name: /^Focus / }).click();
  await expect(stage.getByRole("button", { name: "Show watched shares" })).toBeAttached();
  await page.mouse.move(0, 0);
  await shoot(page, "room--sample-focus");

  await open(page, "/r/den");
  await expect(stageOf(page).getByRole("figure")).toHaveCount(3);
  await shoot(page, "room--sample-three");

  await open(page, "/r/den", "one");
  await expect(stageOf(page).getByRole("figure")).toHaveCount(1);
  await shoot(page, "room--sample-one");

  await open(page, "/r/den", "none");
  await shoot(page, "room--sample-none");

  // No one sharing, beside a full bar: the empty stage offers sharing.
  await open(page, "/r/den", "quiet");
  await expect(stageOf(page).getByRole("button", { name: "Share webcam" })).toBeVisible();
  await shoot(page, "room--sample-quiet");

  // The dino game, crashed at once and its restart button's turn over, so every shot has the
  // same frame but for the clouds.
  await page.keyboard.press("Space");
  await page.waitForFunction("globalThis.__dino?.activated && !globalThis.__dino.playingIntro");
  await page.evaluate("globalThis.__dino.gameOver()");
  await page.waitForTimeout(2_000);
  await shoot(page, "room--sample-dino");

  // Rows that hold a watched icon beside one that is not, at rest and with Bia's row hovered.
  await open(page, "/r/den", "mixed");
  await expect(stageOf(page).getByRole("figure")).toHaveCount(5);
  await shoot(page, "room--sample-mixed");
  const bia = page.getByRole("region", { name: "Here", exact: true }).getByText("Bia", { exact: true });
  await shoot(page, "room--sample-mixed-hover", { redo: () => bia.hover() });
  await page.mouse.move(0, 0);

  // Your screen and webcam both live, one watcher a name with no space in it: on a short
  // window the two shares step down to rows.
  await open(page, "/r/den", "sharing");
  await expect(page.locator("aside figure")).toHaveCount(2);
  await shoot(page, "room--sample-sharing");

  // A full evening: 20 here, 12 away, your two shares live with their notes. The bar's list,
  // the rail and, at 1366x768, the foot have more than they show, and fade only at an end with
  // more beyond it: each is shot scrolled to its top and to its bottom.
  await open(page, "/r/den", "crowd");
  await expect(stageOf(page).getByRole("figure")).toHaveCount(6);
  await shoot(page, "room--sample-crowd", { redo: scrolled("top", "aside .people", "aside .foot") });
  await shoot(page, "room--sample-crowd-end", { redo: scrolled("bottom", "aside .people", "aside .foot") });
  await page.getByRole("button", { name: "Hide the bar" }).click();
  await page.mouse.move(0, 0);
  await shoot(page, "room--sample-crowd-rail", { redo: scrolled("top", "aside ul.scroll-fade") });
  await shoot(page, "room--sample-crowd-rail-end", { redo: scrolled("bottom", "aside ul.scroll-fade") });
  await page.getByRole("button", { name: "Show the bar" }).click();

  // The rail: the bar folded.
  await open(page, "/r/den");
  await page.getByRole("button", { name: "Hide the bar" }).click();
  const showBar = page.getByRole("button", { name: "Show the bar" });
  await expect(showBar).toBeVisible();
  // The pointer stays on the button, so the shot has its tooltip, which opens after 400ms.
  await expect(showBar).toHaveAccessibleDescription(/^Show the bar/);
  await shoot(page, "room--sample-rail");
  await page.getByRole("button", { name: "Show the bar" }).click();
});

// The room on a phone, upright and sideways, under a finger, in a browser that cannot capture a
// screen, as an Android phone's cannot.
test.describe("on a phone", () => {
  test.use({ viewport: PHONE_SIZES[0], isMobile: true, hasTouch: true, deviceScaleFactor: 2 });

  test("the room", async ({ page }) => {
    const phone: ShootOptions = { sizes: PHONE_SIZES };
    await page.addInitScript({ content: "delete MediaDevices.prototype.getDisplayMedia;" });

    await open(page, "/r/den", "one");
    await expect(stageOf(page).getByRole("figure")).toHaveCount(1);
    await shoot(page, "phone--one", phone);
    // Its controls, as a tap brings them up.
    const picture = stageOf(page).locator(".picture").first();
    const controls = picture.locator(".controls");
    const tapped = async () => {
      if (!(await controls.evaluate((pill) => pill.classList.contains("tapped")))) await picture.tap({ position: { x: 20, y: 60 } });
    };
    await shoot(page, "phone--one-controls", { ...phone, redo: tapped });

    await open(page, "/r/den", "busy");
    await expect(stageOf(page).getByRole("figure")).toHaveCount(7);
    await shoot(page, "phone--seven", phone);
    await shoot(page, "phone--seven-controls", { ...phone, redo: tapped });
    // The page at its end, the people gone under the stage.
    await shoot(page, "phone--seven-end", { ...phone, redo: (page) => page.evaluate("window.scrollTo(0, document.documentElement.scrollHeight)") });
    // One focused, over the strip.
    await tapped();
    await picture.getByRole("button", { name: /^Focus / }).tap();
    await expect(stageOf(page).getByRole("list", { name: "Other shares" })).toBeVisible();
    await shoot(page, "phone--focus", phone);

    await open(page, "/r/den", "quiet");
    await expect(stageOf(page).getByRole("button", { name: "Share webcam" })).toBeVisible();
    await shoot(page, "phone--empty", phone);

    // Your webcam live, at the bar's foot.
    await open(page, "/r/den", "none");
    const stop = page.getByRole("button", { name: "Stop sharing your webcam" });
    await expect(stop).toBeVisible();
    await shoot(page, "phone--webcam-live", { ...phone, redo: () => stop.evaluate((button) => button.scrollIntoView({ block: "end" })) });
  });

  // What a member's system asks for, and the longer words.
  for (const { name, media, locale } of [
    { name: "contrast", media: { contrast: "more" } },
    { name: "forced-colours", media: { forcedColors: "active" } },
    { name: "still", media: { reducedMotion: "reduce" } },
    { name: "pt-BR", media: {}, locale: "pt-BR" },
  ] as const) {
    test.describe(name, () => {
      if (locale) test.use({ locale });
      test("the room", async ({ page }) => {
        const phone: ShootOptions = { sizes: PHONE_SIZES };
        await page.addInitScript({ content: "delete MediaDevices.prototype.getDisplayMedia;" });
        await page.emulateMedia(media);
        await open(page, "/r/den", "busy");
        const pictures = page.getByRole("main").locator(".picture");
        await expect(pictures).toHaveCount(7);
        await shoot(page, `phone--seven-${name}`, {
          ...phone,
          redo: async () => {
            const controls = pictures.first().locator(".controls");
            if (!(await controls.evaluate((pill) => pill.classList.contains("tapped")))) await pictures.first().tap({ position: { x: 20, y: 60 } });
          },
        });
        await open(page, "/r/den", "quiet");
        await expect(page.getByRole("main").getByRole("button", { name: /webcam/i })).toBeVisible();
        await shoot(page, `phone--empty-${name}`, phone);
      });
    });
  }
});

test("the plain pages, with made-up data", async ({ page }) => {
  await open(page, "/");
  await expect(page.getByRole("heading", { name: "Rooms" })).toBeVisible();
  await shoot(page, "rooms--sample");

  await open(page, "/you");
  await expect(page.getByRole("heading", { name: "You" })).toBeVisible();
  await shoot(page, "you--sample");

  await open(page, "/invite/sample");
  await expect(page.getByRole("button", { name: /^Join as / })).toBeVisible();
  await shoot(page, "invite--sample");
});

test("the plain pages, with no room or long names", async ({ page }) => {
  await open(page, "/", "no-rooms");
  await expect(page.getByText("No rooms yet")).toBeVisible();
  await shoot(page, "rooms--sample-no-rooms");

  await open(page, "/", "long-rooms");
  await expect(page.getByText("and 3\u00A0others")).toBeVisible();
  await shoot(page, "rooms--sample-long");
});

// The same pages in Brazilian Portuguese, the browser's language here, since the longer
// words are what a layout has to make room for.
test.describe("in Brazilian Portuguese", () => {
  test.use({ locale: "pt-BR" });

  test("the room and the plain pages", async ({ page }) => {
    await open(page, "/r/den", "busy");
    await expect(page.getByRole("main", { name: "Palco" }).getByRole("figure")).toHaveCount(7);
    await shoot(page, "room--pt-BR-sample-busy");

    await open(page, "/r/den", "none");
    await expect(page.getByText("Você ainda não está assistindo a nada.")).toBeVisible();
    await shoot(page, "room--pt-BR-sample-none");

    await open(page, "/r/den", "sharing");
    await expect(page.locator("aside figure")).toHaveCount(2);
    await shoot(page, "room--pt-BR-sample-sharing");

    await open(page, "/");
    await expect(page.getByRole("heading", { name: "Salas" })).toBeVisible();
    await shoot(page, "rooms--pt-BR-sample");

    await open(page, "/", "no-rooms");
    await expect(page.getByText("Nenhuma sala ainda")).toBeVisible();
    await shoot(page, "rooms--pt-BR-sample-no-rooms");

    await open(page, "/", "long-rooms");
    await expect(page.getByText("e mais\u00A03")).toBeVisible();
    await shoot(page, "rooms--pt-BR-sample-long");

    await open(page, "/you");
    await expect(page.getByRole("heading", { name: "Você" })).toBeVisible();
    await shoot(page, "you--pt-BR-sample");

    await open(page, "/invite/sample");
    await expect(page.getByRole("heading", { name: "Seu convite para o graeae" })).toBeVisible();
    await shoot(page, "invite--pt-BR-sample");
  });
});
