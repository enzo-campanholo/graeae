// Persona 4's overlays as their own appearance draws them (ticket 08): the owner page's
// sections busy with members, rooms, invites and usage, the confirms with their cursor,
// "You", the avatar menu, hover and keyboard focus on each, pt-BR, and stills of the CRT
// channel-switch wipe. The journeys shoot these surfaces in every theme, but driven in Dark,
// so a confirm there opens with Dark's focus and "You" shows Dark as the stored choice; here
// the owner has Persona 4 stored, and every shot is Persona 4's alone. It runs in the
// journeys project, on the fake-media build, and only when Persona 4 is among the themes.

import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { expect, test, type Browser, type BrowserContext, type Page } from "@playwright/test";
import { GIGABYTE, type CreateInviteAnswer, type CreateRoomAnswer, type UsageAnswer } from "../../src/shared/api.ts";
import { inBar, SETUP_SECRET } from "../../test/browser/app.ts";
import { DIR, shoot as shootIn, SIZES, THEMES, type ShootOptions } from "./shoot.ts";

test.skip(!THEMES.includes("persona4"), "Persona 4 is not among the themes being shot");
// A step that cannot happen fails in a minute, not at the test's end.
test.use({ actionTimeout: 60_000 });

const shoot = (page: Page, name: string, options: ShootOptions = {}) =>
  shootIn(page, name, { themes: ["persona4"], rest: "persona4", ...options });

const opened: BrowserContext[] = [];

test.afterEach(async () => {
  await Promise.all(opened.flatMap((context) => context.pages().map((page) => page.close())));
  await Promise.all(opened.splice(0).map((context) => context.close()));
});

async function newBrowser(browser: Browser, baseURL: string | undefined, options: { persona4?: boolean; reducedMotion?: "reduce"; storageState?: Awaited<ReturnType<BrowserContext["storageState"]>> } = {}) {
  const context = await browser.newContext({
    baseURL,
    viewport: SIZES[0],
    reducedMotion: options.reducedMotion,
    storageState: options.storageState,
  });
  if (options.persona4) await context.addInitScript(`localStorage.setItem("graeae:theme", "persona4")`);
  opened.push(context);
  return context;
}

/** As journeys.capture.ts: the same tab in another language, for a state's pt-BR shot. */
const speak = (page: Page, locale: string) =>
  page.evaluate(`{
    Object.defineProperty(navigator, "languages", { get: () => [${JSON.stringify(locale)}], configurable: true });
    window.dispatchEvent(new Event("languagechange"));
  }`);

/** The usage the owner page is shown, in GB, in place of the fake instance's few bytes. */
let usage = { used: 412, projected: 590, budget: 500 };
async function fakeUsage(page: Page) {
  await page.route("**/api/owner/usage", async (route) => {
    if (route.request().method() !== "GET") return route.fallback();
    const response = await route.fetch();
    const real = (await response.json()) as UsageAnswer;
    await route.fulfill({
      response,
      json: { ...real, used: usage.used * GIGABYTE, projected: usage.projected * GIGABYTE, budget: usage.budget * GIGABYTE },
    });
  });
}

// The wipe's stills: the sweep (and the reveal of a surface opening) paused at a share of
// its 240ms, as the Bible's `wipe=start|mid|end`. Started before the click that plays it,
// it waits for the wipe to mount and pauses it on its first frame.
const freeze = (share: number) => `new Promise((resolve) => {
  const started = performance.now();
  const tick = () => {
    if (!document.querySelector("[data-slot=crt-wipe]")) {
      if (performance.now() - started > 3000) return resolve(false);
      return requestAnimationFrame(tick);
    }
    for (const animation of document.getAnimations()) {
      const target = animation.effect?.target;
      if (!target || !(target.closest("[data-slot=crt-wipe]") || target.matches("[data-wipe]"))) continue;
      animation.pause();
      animation.currentTime = ${share} * 240;
    }
    resolve(true);
  };
  tick();
})`;
const release = `document.getAnimations().filter((animation) => animation.playState === "paused").forEach((animation) => animation.finish())`;

/** A still of the wipe `act` plays, at each size: `before` puts the page back where `act` starts. */
async function wipeStill(page: Page, name: string, share: number, before: () => Promise<void>, act: () => Promise<void>) {
  mkdirSync(DIR, { recursive: true });
  for (const size of SIZES) {
    await page.setViewportSize(size);
    await before();
    // The one a page load plays (a room coming in) is gone first.
    await expect(page.locator("[data-slot=crt-wipe]")).toHaveCount(0);
    await page.mouse.move(0, 0);
    const frozen = page.evaluate(freeze(share)) as Promise<boolean>;
    await act();
    expect(await frozen, `${name}: no wipe played`).toBe(true);
    // Its own screenshot, as `shoot`'s would finish the paused animations first.
    await page.screenshot({ path: join(DIR, `${name}.persona4.${size.width}x${size.height}.png`), caret: "hide" });
    await page.evaluate(release);
    await expect(page.locator("[data-slot=crt-wipe]")).toHaveCount(0);
  }
  await page.setViewportSize(SIZES[0]);
}

test("Persona 4's owner page, You, confirms, avatar menu and CRT wipe", async ({ browser, baseURL }) => {
  test.setTimeout(900_000);

  const ownerContext = await newBrowser(browser, baseURL, { persona4: true });
  await ownerContext.grantPermissions(["clipboard-read", "clipboard-write"]);
  const owner = await ownerContext.newPage();
  await fakeUsage(owner);
  await owner.goto(`/setup#${SETUP_SECRET}`);
  // Alone, setup lands in the only room; after journeys.capture.ts, which adds one, on the list.
  const firstRoom = owner.getByRole("heading", { name: "First room" });
  const listed = owner.getByRole("link", { name: /^First room/ });
  await expect(firstRoom.or(listed)).toBeVisible();
  if (await listed.isVisible()) await listed.click();
  await expect(firstRoom).toBeVisible();
  const room = owner.url();
  // After the journey, whose last states use the budget up, so Lupe's share can go on air.
  expect((await owner.request.put("/api/owner/usage/budget", { data: { gigabytes: 50_000 } })).ok()).toBe(true);

  // Two more rooms, members in them, and two invites nobody has used yet.
  const rooms: string[] = [new URL(room).pathname.split("/").pop()!];
  for (const name of ["Movie night", "Racing league"]) {
    const made = await owner.request.post("/api/owner/rooms", { data: { name } });
    rooms.push(((await made.json()) as CreateRoomAnswer).room.address);
  }
  async function joinAs(name: string, where: string[], keep = false) {
    const made = await owner.request.post("/api/owner/invites", { data: { name, rooms: where } });
    const { invite } = (await made.json()) as CreateInviteAnswer;
    const page = await (await newBrowser(browser, baseURL)).newPage();
    await page.goto(`/invite/${invite.code}`);
    await page.getByRole("button", { name: `Join as ${name}` }).click();
    await expect(page).not.toHaveURL(/\/invite\//);
    if (!keep) await page.context().close();
    return page;
  }
  const lupe = await joinAs("Lupe", [rooms[0]!, rooms[1]!], true);
  await joinAs("Dora", [rooms[1]!]);
  await joinAs("Marisol Albuquerque", [rooms[0]!, rooms[1]!, rooms[2]!]);
  // Lupe stays, sharing her webcam, so the first room is on air.
  await lupe.goto(room);
  await expect(lupe.getByRole("link", { name: "Lupe · you" })).toBeVisible();
  await inBar(lupe).getByRole("button", { name: "Share webcam" }).click(); // base-copy: Lupe is in Dark, her stored appearance
  await expect(lupe.getByRole("button", { name: "Stop sharing your webcam" })).toBeVisible();
  for (const name of ["Ivy", "Joaquim Bittencourt"]) await owner.request.post("/api/owner/invites", { data: { name, rooms: rooms.slice(1) } });

  // ---- The CRT wipe: owner page opening (start, mid, end, settled), a section changing, a room coming in.
  const gear = owner.getByRole("link", { name: "Owner page" });
  const ownerDialog = owner.getByRole("dialog", { name: "Owner" });
  const toRoom = async () => {
    if (owner.url() !== room) await owner.goto(room);
    await expect(owner.getByRole("heading", { name: "First room" })).toBeVisible();
  };
  for (const [state, share] of [["start", 0.3], ["mid", 0.5], ["end", 0.7]] as const)
    await wipeStill(owner, `wipe--owner-opens-${state}`, share, toRoom, () => gear.click());
  await toRoom();
  await gear.click();
  await expect(ownerDialog.getByRole("heading", { name: "People", level: 1 })).toBeVisible();
  await owner.mouse.move(0, 0);
  await shoot(owner, "wipe--owner-opens-settled");
  const nav = ownerDialog.getByRole("navigation", { name: "Owner page" });
  await wipeStill(
    owner,
    "wipe--section-changes-mid",
    0.5,
    async () => {
      await owner.goto(new URL("/owner/people", room).href);
      await expect(ownerDialog.getByRole("heading", { name: "People", level: 1 })).toBeVisible();
    },
    () => nav.getByRole("link", { name: "Rooms" }).click(), // base-copy: the owner section's name (owner.sections), which Persona 4 keeps
  );
  await wipeStill(
    owner,
    "wipe--room-comes-in-mid",
    0.5,
    async () => {
      await owner.goto(new URL("/", room).href);
      await expect(owner.getByRole("link", { name: /Racing league/ })).toBeVisible();
    },
    () => owner.getByRole("link", { name: /Racing league/ }).click(),
  );
  // Reduced motion: the owner page opens with no wipe at all.
  const still = await (await newBrowser(browser, baseURL, { persona4: true, reducedMotion: "reduce", storageState: await ownerContext.storageState() })).newPage();
  await fakeUsage(still);
  for (const size of SIZES) {
    await still.setViewportSize(size);
    await still.goto(room);
    await still.getByRole("link", { name: "Owner page" }).click();
    await expect(still.getByRole("dialog", { name: "Owner" })).toBeVisible();
    await expect(still.locator("[data-slot=crt-wipe]")).toHaveCount(0);
    await still.mouse.move(0, 0);
    await still.screenshot({ path: join(DIR, `wipe--reduced-motion.persona4.${size.width}x${size.height}.png`), caret: "hide" });
  }
  await still.context().close();

  // ---- The owner page, busy.
  await owner.goto(new URL("/owner/people", room).href);
  await expect(ownerDialog.getByRole("heading", { name: "People", level: 1 })).toBeVisible();
  const members = ownerDialog.getByRole("region", { name: "Members" });
  const row = (name: string) => members.getByRole("button", { name: new RegExp(`^${name}\\b`) });
  await row("Lupe").click();
  await owner.mouse.move(0, 0);
  await shoot(owner, "owner--p4-people-member");
  await shoot(owner, "owner--p4-people-hover", { redo: () => row("Dora").hover() });
  await owner.mouse.move(0, 0);
  await row("Lupe").focus();
  await owner.keyboard.press("Tab");
  await shoot(owner, "owner--p4-people-focus");
  await shoot(owner, "owner--p4-nav-hover", { redo: () => nav.getByRole("link", { name: "Usage" }).hover() });
  await owner.mouse.move(0, 0);
  await nav.getByRole("link", { name: "Invites" }).focus();
  await owner.keyboard.press("Shift+Tab");
  await owner.keyboard.press("Tab");
  await shoot(owner, "owner--p4-nav-focus");

  await nav.getByRole("link", { name: "Rooms" }).click(); // base-copy: the owner section's name (owner.sections), which Persona 4 keeps
  await expect(ownerDialog.getByRole("heading", { name: "Rooms", level: 1 })).toBeVisible(); // base-copy: the owner section's name (owner.sections), which Persona 4 keeps
  await owner.mouse.move(0, 0);
  await shoot(owner, "owner--p4-rooms-on-air");

  await nav.getByRole("link", { name: "Invites" }).click();
  await expect(ownerDialog.getByRole("heading", { name: "Invites", level: 1 })).toBeVisible();
  await owner.mouse.move(0, 0);
  await shoot(owner, "owner--p4-invites");
  const pending = ownerDialog.getByRole("listitem", { name: "Ivy" });
  await shoot(owner, "owner--p4-invites-hover", { redo: () => pending.getByRole("button", { name: "Copy link" }).hover() });
  await owner.mouse.move(0, 0);
  await pending.getByRole("button", { name: "Copy link" }).focus();
  await owner.keyboard.press("Tab");
  await expect(pending.getByRole("button", { name: "Cancel invite" })).toBeFocused();
  await shoot(owner, "owner--p4-invites-focus");

  await nav.getByRole("link", { name: "Usage" }).click();
  await expect(ownerDialog.getByRole("heading", { name: "Usage", level: 1 })).toBeVisible();
  await owner.mouse.move(0, 0);
  await shoot(owner, "owner--p4-usage-past-80");
  usage = { used: 160, projected: 380, budget: 500 };
  await owner.reload();
  await expect(ownerDialog.getByRole("region", { name: "This month" }).getByRole("meter")).toHaveAttribute("aria-valuenow", "160");
  await owner.mouse.move(0, 0);
  await shoot(owner, "owner--p4-usage-ok");
  usage = { used: 486, projected: 655, budget: 500 };
  await owner.reload();
  await expect(ownerDialog.getByRole("region", { name: "This month" }).getByRole("meter")).toHaveAttribute("aria-valuenow", "486");
  await owner.mouse.move(0, 0);
  await shoot(owner, "owner--p4-usage-past-95");
  await speak(owner, "pt-BR");
  await shoot(owner, "owner--p4-usage-past-95-pt");
  await speak(owner, "en-US");

  // ---- The confirms: the raise (its cursor on Cancel), then a removal.
  const budget = ownerDialog.getByRole("form", { name: "Usage budget" });
  await budget.getByRole("spinbutton", { name: "GB a month" }).fill("9999");
  await budget.getByRole("button", { name: "Save" }).click();
  await expect(owner.getByRole("alertdialog")).toBeVisible();
  await shoot(owner, "confirm--p4-raise");
  await owner.keyboard.press("Escape");
  await expect(owner.getByRole("alertdialog")).toHaveCount(0);

  await nav.getByRole("link", { name: "People" }).click();
  await row("Marisol Albuquerque").click();
  await ownerDialog.getByRole("complementary", { name: "Marisol Albuquerque" }).getByRole("button", { name: "Remove from graeae" }).click();
  const confirm = owner.getByRole("alertdialog");
  await expect(confirm.getByRole("button", { name: "Cancel" })).toBeFocused();
  await owner.mouse.move(0, 0);
  await shoot(owner, "confirm--p4-remove");
  await shoot(owner, "confirm--p4-remove-hover", { redo: () => confirm.getByRole("button", { name: "Remove", exact: true }).hover() });
  await owner.mouse.move(0, 0);
  await owner.keyboard.press("ArrowRight");
  await shoot(owner, "confirm--p4-remove-cursor-on-remove");
  await owner.keyboard.press("ArrowLeft");
  await speak(owner, "pt-BR");
  await shoot(owner, "confirm--p4-remove-pt");
  await speak(owner, "en-US");
  await owner.keyboard.press("Escape");
  await expect(confirm).toHaveCount(0);
  await speak(owner, "pt-BR");
  await owner.mouse.move(0, 0);
  await shoot(owner, "owner--p4-people-pt");
  await speak(owner, "en-US");

  // ---- You, with Persona 4 the stored choice.
  await owner.goto(new URL("/you", room).href);
  const you = owner.getByRole("dialog", { name: "You" });
  await expect(you.getByRole("heading", { name: "You", level: 1 })).toBeVisible();
  await owner.mouse.move(0, 0);
  await shoot(owner, "you--p4");
  const tabs = you.getByRole("navigation", { name: "Sections" });
  await shoot(owner, "you--p4-tab-hover", { redo: () => tabs.getByRole("link", { name: "Devices" }).hover() });
  await owner.mouse.move(0, 0);
  await tabs.getByRole("link", { name: "Appearance" }).click();
  await you.getByRole("radiogroup", { name: "Appearance" }).getByRole("radio", { checked: true }).focus();
  await owner.keyboard.press("Shift+Tab");
  await owner.keyboard.press("Tab");
  await shoot(owner, "you--p4-appearance-focus");
  await speak(owner, "pt-BR");
  await shoot(owner, "you--p4-appearance-focus-pt");
  await speak(owner, "en-US");

  // ---- The avatar menu in the room: by keyboard (its cursor), then under the pointer.
  await toRoom();
  const avatar = owner.getByRole("button", { name: "You", exact: true });
  const menu = owner.getByRole("menu");
  await avatar.focus();
  await owner.keyboard.press("Enter");
  await expect(menu).toBeVisible();
  await owner.keyboard.press("ArrowDown");
  await shoot(owner, "avatar-menu--p4-keyboard", { sizes: [SIZES[0]] });
  await owner.keyboard.press("Escape");
  await avatar.focus();
  await owner.keyboard.press("Enter");
  await owner.keyboard.press("ArrowDown");
  await shoot(owner, "avatar-menu--p4-keyboard", { sizes: [SIZES[1]] });
  await owner.keyboard.press("Escape");
});
