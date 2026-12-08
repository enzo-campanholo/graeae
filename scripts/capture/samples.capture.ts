// The room and the plain pages with the made-up data of `?sample`, whose shares draw
// pictures, under `vite dev --mode fake-media`. See capture.config.ts.

import { expect, test, type Locator, type Page } from "@playwright/test";
import { shoot } from "./shoot.ts";

const stageOf = (page: Page) => page.getByRole("main", { name: "Stage" });

/** Opens `path` with the sample `variant` and waits for its page to draw. */
async function open(page: Page, path: string, variant = "") {
  await page.goto(`${path}?sample${variant ? `=${variant}` : ""}`);
  await page.waitForLoadState("networkidle");
}

/**
 * Puts the keyboard's focus on `target` as a Tab would: back one stop and forward again, so
 * it shows its `:focus-visible` ring, with the pointer off the page's controls.
 */
async function tabTo(page: Page, target: Locator) {
  await page.mouse.move(0, 0);
  await target.focus();
  await page.keyboard.press("Shift+Tab");
  await page.keyboard.press("Tab");
}

/** Scrolls the focused share's strip to its end, as a viewer would to reach its last tile. */
async function stripToEnd(page: Page) {
  await page.locator('[data-slot="stage-strip"]').evaluate((strip) => strip.scrollTo({ left: strip.scrollWidth, behavior: "instant" }));
}

test("the room, with pictures", async ({ page }) => {
  await open(page, "/r/den", "busy");
  const stage = stageOf(page);
  await expect(page.getByRole("region", { name: "Here", exact: true })).toBeVisible(); // base-copy: a fresh page, in Dark until the first shot
  await expect(stage.getByRole("figure")).toHaveCount(7);
  await shoot(page, "room--sample-busy");

  // The hover pill on a picture.
  const tile = stage.getByRole("figure").first();
  await shoot(page, "room--sample-hover", { redo: () => tile.hover() });
  // Its quality, folded into a chip on a narrow tile: Persona 4 alone, as Dark and Light keep
  // the segments, with no chip to open. The chip under the keyboard; opened, the pointer on
  // its last row; opened from the keyboard, the cursor on its middle row.
  const chip = tile.getByRole("button", { name: /^Quality of / });
  await shoot(page, "room--sample-hover-quality-keyboard", {
    themes: ["persona4"],
    redo: () => tabTo(page, chip),
  });
  await shoot(page, "room--sample-hover-quality-menu", {
    themes: ["persona4"],
    redo: async () => {
      await page.keyboard.press("Escape");
      await tile.hover();
      // Opened by the pointer alone: the chip, left focused by the keyboard, would hand its
      // :focus-visible on to the row the menu focuses, and draw the keyboard's bar.
      await page.evaluate("document.activeElement?.blur()");
      await chip.click();
      await page.getByRole("menuitemradio", { name: "720p" }).hover();
    },
  });
  await shoot(page, "room--sample-hover-quality-menu-keyboard", {
    themes: ["persona4"],
    redo: async () => {
      await page.keyboard.press("Escape");
      await tabTo(page, chip);
      await page.keyboard.press("Enter");
      await expect(page.getByRole("menuitemradio", { name: "720p" })).toBeVisible();
      await page.keyboard.press("ArrowDown");
    },
  });
  await page.keyboard.press("Escape");
  await page.evaluate("document.activeElement?.blur()");

  // One share focused, the rest in the strip beneath it.
  await tile.hover();
  await tile.getByRole("button", { name: /^Focus / }).click();
  await expect(stage.getByRole("button", { name: "Back to the grid" })).toBeAttached();
  await page.mouse.move(0, 0);
  await shoot(page, "room--sample-focus");
  // The strip scrolled to its end, the last tile under the keyboard: the left fade shows, the
  // right one goes.
  const last = stage.getByRole("list").getByRole("button", { name: /^Focus / }).last();
  await shoot(page, "room--sample-focus-end", {
    redo: async () => {
      await tabTo(page, last);
      await stripToEnd(page);
    },
  });
  await page.evaluate("document.activeElement?.blur()");

  // Four screens with everything a caption and the controls carry: sound refused until a
  // click, a muted one, two qualities, one at 720p, one video only, Caio followed.
  await open(page, "/r/den", "tags");
  const tagged = stageOf(page);
  await expect(tagged.getByRole("figure")).toHaveCount(4);
  await page.mouse.move(0, 0);
  await shoot(page, "room--sample-tags");
  const bia = tagged.getByRole("figure").first();
  await shoot(page, "room--sample-tags-hover", { redo: () => bia.hover() });
  // A tile's control under the keyboard: its controls show, the ring on that one.
  await shoot(page, "room--sample-tags-keyboard", { redo: () => tabTo(page, bia.getByRole("button", { name: /^Focus / })) });
  await page.evaluate("document.activeElement?.blur()");
  // Bia's focused: the other three in the strip, with their tags, one hovered.
  await bia.hover();
  await bia.getByRole("button", { name: /^Focus / }).click();
  await expect(tagged.getByRole("button", { name: "Back to the grid" })).toBeAttached();
  await page.mouse.move(0, 0);
  await shoot(page, "room--sample-tags-focus");
  const inStrip = tagged.getByRole("list").getByRole("figure").nth(1);
  await shoot(page, "room--sample-tags-strip-hover", { redo: () => inStrip.hover() });
  // The keyboard on Edu's thumbnail, beside Caio's, which is followed: two marks, two looks.
  // Then on Caio's: followed and under the keyboard at once.
  const thumb = (name: string) => tagged.getByRole("list").getByRole("button", { name: `Focus ${name}'s screen` });
  await shoot(page, "room--sample-tags-strip-keyboard", { redo: () => tabTo(page, thumb("Edu")) });
  await shoot(page, "room--sample-tags-strip-keyboard-followed", { redo: () => tabTo(page, thumb("Caio")) });
  await page.evaluate("document.activeElement?.blur()");

  await open(page, "/r/den");
  await expect(stageOf(page).getByRole("figure")).toHaveCount(3);
  await shoot(page, "room--sample-three");

  await open(page, "/r/den", "one");
  await expect(stageOf(page).getByRole("figure")).toHaveCount(1);
  await shoot(page, "room--sample-one");

  await open(page, "/r/den", "none");
  await shoot(page, "room--sample-none");
  // The keyboard on a pick, then on Watch everything.
  const empty = stageOf(page);
  await shoot(page, "room--sample-none-keyboard", { redo: () => tabTo(page, empty.getByRole("button", { name: /^Watch \w+'s/ }).first()) });
  await shoot(page, "room--sample-none-keyboard-everything", {
    redo: () => tabTo(page, empty.getByRole("button", { name: "Watch everything" })),
  });
  await page.evaluate("document.activeElement?.blur()");

  // The rail: the bar folded.
  await open(page, "/r/den");
  await page.getByRole("button", { name: "Hide the bar" }).click();
  await expect(page.getByRole("button", { name: "Show the bar" })).toBeVisible();
  await shoot(page, "room--sample-rail");
  await page.getByRole("button", { name: "Show the bar" }).click();
});

test.describe("in Brazilian Portuguese", () => {
  test.use({ locale: "pt-BR" });

  // The stage's longest words: the heading that counts the shares on air, the picks and
  // Watch everything, the captions' tags in the grid and in the strip.
  test("the stage, with pictures", async ({ page }) => {
    const stage = page.getByRole("main", { name: "Palco" });
    await open(page, "/r/den", "none");
    await expect(stage.getByRole("button", { name: "Assistir a tudo" })).toBeVisible();
    await page.mouse.move(0, 0);
    await shoot(page, "room--sample-none-ptbr");

    await open(page, "/r/den", "tags");
    await expect(stage.getByRole("figure")).toHaveCount(4);
    await page.mouse.move(0, 0);
    await shoot(page, "room--sample-tags-ptbr");
    const bia = stage.getByRole("figure").first();
    await shoot(page, "room--sample-tags-hover-ptbr", { redo: () => bia.hover() });
    await bia.hover();
    await bia.getByRole("button", { name: /^Focar / }).click();
    await expect(stage.getByRole("button", { name: "Voltar para a grade" })).toBeAttached();
    await page.mouse.move(0, 0);
    await shoot(page, "room--sample-tags-focus-ptbr");

    await open(page, "/r/den", "busy");
    await expect(stage.getByRole("figure")).toHaveCount(7);
    const first = stage.getByRole("figure").first();
    await shoot(page, "room--sample-hover-ptbr", { redo: () => first.hover() });
    await shoot(page, "room--sample-hover-quality-menu-ptbr", {
      themes: ["persona4"],
      redo: async () => {
        await page.keyboard.press("Escape");
        await first.hover();
        await page.evaluate("document.activeElement?.blur()");
        await first.getByRole("button", { name: /^Qualidade / }).click();
        await page.getByRole("menuitemradio", { name: "720p" }).hover();
      },
    });
    await page.keyboard.press("Escape");
    await first.hover();
    await first.getByRole("button", { name: /^Focar / }).click();
    await page.mouse.move(0, 0);
    await shoot(page, "room--sample-focus-ptbr");

    // A long name cut on a narrow tile beside the longest tags, "sem som" and "só imagem".
    await open(page, "/r/den", "busy-long");
    await expect(stage.getByRole("figure")).toHaveCount(7);
    await page.mouse.move(0, 0);
    await shoot(page, "room--sample-long-ptbr");
    const eduardo = stage.getByRole("figure").filter({ hasText: "Eduardo" });
    await shoot(page, "room--sample-long-hover-ptbr", { redo: () => eduardo.hover() });
  });
});

test("the plain pages, with made-up data", async ({ page }) => {
  await open(page, "/");
  await expect(page.getByRole("heading", { name: "Rooms" })).toBeVisible(); // base-copy: a fresh page, in Dark until the first shot
  await shoot(page, "rooms--sample");

  await open(page, "/you");
  await expect(page.getByRole("heading", { name: "You" })).toBeVisible();
  await shoot(page, "you--sample");

  await open(page, "/invite/sample");
  await expect(page.getByRole("button", { name: /^Join as / })).toBeVisible();
  await shoot(page, "invite--sample");
});

// The pages outside a room (Persona 4's ticket 09), in English and Portuguese: the list of
// rooms at its busiest, under the pointer and the keyboard; the invite, setup with secrets
// missing and Nothing here, each with its button under the pointer and the keyboard.
for (const locale of ["en-US", "pt-BR"] as const) {
  const suffix = locale === "pt-BR" ? "-ptbr" : "";
  test.describe(`the pages outside a room, ${locale}`, () => {
    test.use({ locale });

    test("the list of rooms, the invite, setup and Nothing here", async ({ page }) => {
      await open(page, "/", "busy");
      const rows = page.getByRole("main").getByRole("link");
      await expect(rows).toHaveCount(6);
      await page.mouse.move(0, 0);
      await shoot(page, `rooms--busy${suffix}`);
      await shoot(page, `rooms--busy-hover${suffix}`, { redo: () => rows.nth(2).hover() });
      await shoot(page, `rooms--busy-keyboard${suffix}`, { redo: () => tabTo(page, rows.nth(0)) });
      await page.evaluate("document.activeElement?.blur()");

      const button = page.getByRole("main").getByRole("button");
      await open(page, "/invite/sample");
      await expect(button).toBeVisible();
      await page.mouse.move(0, 0);
      // In English the invite at rest is the plain pages' invite--sample.
      if (suffix) await shoot(page, `invite--entry${suffix}`);
      await shoot(page, `invite--entry-hover${suffix}`, { redo: () => button.hover() });
      await shoot(page, `invite--entry-keyboard${suffix}`, { redo: () => tabTo(page, button) });

      // Setup on the samples' server: the answer is made up, two secrets missing.
      await page.route("**/api/setup", (route) => route.fulfill({ json: { to: "/r/den", missing: ["TURN_KEY_ID", "TURN_KEY_TOKEN"] } }));
      await page.goto("/setup?sample#made-up-secret");
      await expect(button).toBeVisible();
      await page.mouse.move(0, 0);
      // In English setup at rest is the journeys' setup--secrets-missing.
      if (suffix) await shoot(page, `setup--missing${suffix}`);
      await shoot(page, `setup--missing-hover${suffix}`, { redo: () => button.hover() });
      // A key pressed, then the focus put on the button, so it shows its keyboard ring: Tab
      // alone, from this page's one control, leaves the page.
      await shoot(page, `setup--missing-keyboard${suffix}`, {
        redo: async () => {
          await page.mouse.move(0, 0);
          await page.keyboard.press("Shift");
          await button.focus();
        },
      });
      await page.unroute("**/api/setup");

      await open(page, "/somewhere-else");
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      // In English it is the journeys' nothing-here--stranger.
      if (suffix) await shoot(page, `nothing-here--entry${suffix}`);

      // The list with access to no room, and with more rooms than the window holds; the
      // sample list in Portuguese (in English it is rooms--sample, above).
      await open(page, "/", "empty");
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await shoot(page, `rooms--empty${suffix}`);
      await open(page, "/", "many");
      await expect(rows).toHaveCount(14);
      await page.mouse.move(0, 0);
      await shoot(page, `rooms--many${suffix}`);
      // Scrolled to its end: the last rows beside the equalizer, which stays clear of them.
      await shoot(page, `rooms--many-end${suffix}`, {
        redo: async () => {
          await rows.last().evaluate((row) => row.scrollIntoView({ block: "end", behavior: "instant" }));
          await page.evaluate("window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' })");
        },
      });
      if (suffix) {
        await open(page, "/");
        await expect(rows).toHaveCount(3);
        await shoot(page, `rooms--sample${suffix}`);
      }

      // The invite for the longest display name there can be, at rest and under the keyboard.
      await open(page, "/invite/sample", "long-name");
      await expect(button).toBeVisible();
      await page.mouse.move(0, 0);
      await shoot(page, `invite--long-name${suffix}`);
      await shoot(page, `invite--long-name-keyboard${suffix}`, {
        redo: async () => {
          await page.mouse.move(0, 0);
          await page.keyboard.press("Shift");
          await button.focus();
        },
      });

      // Loading, where these pages show it (past the hold-back, `hold-back.ts`), and an invite
      // the instance refuses, which is Nothing here. Wordless, so in English only. The
      // invite's loading is setup's (one `Loading` on the night), and this server refuses an
      // invite's address from the first frame (no `?sample`), so setup's stands for both.
      if (!suffix) {
        await open(page, "/", "loading");
        await expect(page.locator('[data-slot="channels"] > li').first()).toBeVisible();
        await page.waitForTimeout(1000);
        await shoot(page, "rooms--loading");

        await page.route("**/api/setup", () => {});
        await page.goto("/setup#made-up-secret");
        await expect(page.getByRole("status")).toBeVisible();
        await page.waitForTimeout(1000);
        await shoot(page, "setup--working");
        await page.unroute("**/api/setup");

        await page.route("**/api/invites/**", (route) => route.fulfill({ status: 404, body: "" }));
        await page.goto("/invite/gone");
        await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
        await shoot(page, "invite--refused");
        await page.unroute("**/api/invites/**");
      }
    });
  });
}
