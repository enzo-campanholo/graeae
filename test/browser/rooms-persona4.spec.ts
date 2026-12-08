import { expect, test } from "@playwright/test";
import { SETUP_SECRET } from "./app.ts";
import { browsers } from "./persona4.ts";

// The list of rooms under Persona 4: a channel directory, working as the list always has
// (Design Bible §7, Pages and marks). It needs the two rooms rooms.spec.ts leaves, so it
// runs after it and the People journey, as its own project (see playwright.config.ts). It
// adds no member.

const newBrowser = browsers();

test("under Persona 4 the list of rooms is a channel directory that counts what is on air, and each channel still leads into its room", async ({
  browser,
  baseURL,
}) => {
  const ownerContext = await newBrowser(browser, baseURL, { theme: "persona4" });
  const owner = await ownerContext.newPage();
  await owner.goto(`/setup#${SETUP_SECRET}`);
  await expect(owner).toHaveURL(/\/$/);

  // The owner's webcam on air in First room, from a second tab.
  const sharing = await ownerContext.newPage();
  await sharing.goto("/");
  await sharing.getByRole("link", { name: /First room/ }).click();
  await sharing.getByRole("complementary", { name: "People" }).getByRole("button", { name: "Broadcast webcam" }).click();
  await expect(sharing.getByRole("button", { name: "Stop sharing your webcam" })).toBeVisible();

  const first = owner.getByRole("link", { name: /First room/ });
  const late = owner.getByRole("link", { name: /Late nights/ });
  await expect(owner.getByRole("heading", { name: "Channels" })).toBeVisible();
  await expect(first).toContainText("Owner");
  await expect(first).toContainText("1 share on air");
  await expect(late).toContainText("No one here");
  await expect(late).not.toContainText("on air");
  // The channel numbers are decoration, never part of a room's name.
  await expect(first).toHaveAccessibleName("First room Owner 1 share on air");
  // Its ambient field (the equalizer) is Persona 4's alone.
  await expect(owner.locator('[data-slot="p4-backdrop"]')).toHaveCount(1);
  await owner.evaluate(`delete document.documentElement.dataset.theme`);
  await expect(owner.getByRole("heading", { name: "Rooms" })).toBeVisible(); // base-copy: Persona 4 taken off the page, so the baseline copy is back
  await expect(owner.locator('[data-slot="p4-backdrop"]')).toHaveCount(0);
  await owner.evaluate(`document.documentElement.dataset.theme = "persona4"`);

  // Keyboard and pointer reach a channel as before.
  await late.focus();
  await owner.keyboard.press("Enter");
  await expect(owner.getByRole("heading", { name: "Late nights" })).toBeVisible();
  // The empty stage's standby set carries the room's own channel, the number the bar's
  // ribbon gives it: the second channel, not the first. Both are decoration, so read from
  // the page rather than by role.
  const ribbon = owner.locator('[data-slot="room-ribbon"] [data-slot="stamp"]');
  const standby = owner.locator('[data-slot="standby-channel"]');
  await expect(ribbon).toHaveText("CH-02");
  await expect(standby).toHaveText("CH-02");
  await owner.goBack();
  await first.click();
  await expect(owner.getByRole("heading", { name: "First room" })).toBeVisible();
});

test("under Persona 4 with reduced motion a channel lifts under the pointer at once, with no slide", async ({ browser, baseURL }) => {
  const owner = await (await newBrowser(browser, baseURL, { theme: "persona4", reducedMotion: "reduce" })).newPage();
  await owner.goto(`/setup#${SETUP_SECRET}`);
  await expect(owner.getByRole("heading", { name: "Channels" })).toBeVisible();
  await owner.getByRole("link", { name: /Late nights/ }).hover();
  // The link's colour still eases, as it does in every theme; only Persona 4's slide is gone.
  expect(
    await owner.evaluate(
      `document.getAnimations().filter((a) => a instanceof CSSTransition && a.transitionProperty === "transform").map((a) => a.effect?.target?.localName)`,
    ),
  ).toEqual([]);
});
