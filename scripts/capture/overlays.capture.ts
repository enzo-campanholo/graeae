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

// An entrance's mid-frame (the confirm's slide, the avatar menu's, the list's stagger): once
// `selector` is on the page, every finite animation on it is paused `ms` into its run. Under
// reduced motion there is nothing to pause, and the still shows where it starts: settled.
const freezeAt = (selector: string, ms: number) => `new Promise((resolve) => {
  const started = performance.now();
  const tick = () => {
    if (!document.querySelector(${JSON.stringify(selector)})) {
      if (performance.now() - started > 3000) return resolve(false);
      return requestAnimationFrame(tick);
    }
    for (const animation of document.getAnimations()) {
      if (animation.effect?.getComputedTiming().iterations === Infinity) continue;
      animation.pause();
      animation.currentTime = ${ms};
    }
    resolve(true);
  };
  tick();
})`;
// The hover wipe's mid-frame: the transitions a hover starts, paused `ms` in. Under reduced
// motion none runs, and it resolves at once with the band already in.
const freezeHover = (ms: number) => `new Promise((resolve) => {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return resolve(true);
  document.addEventListener("transitionrun", () => requestAnimationFrame(() => {
    for (const animation of document.getAnimations()) {
      if (!(animation instanceof CSSTransition)) continue;
      animation.pause();
      animation.currentTime = ${ms};
    }
    resolve(true);
  }), { once: true });
  setTimeout(() => resolve(false), 3000);
})`;

/** A still of the wipe `act` plays, at each size: `before` puts the page back where `act` starts. */
const wipeStill = (page: Page, name: string, share: number, before: () => Promise<void>, act: () => Promise<void>) =>
  frame(page, name, freeze(share), before, act);

/** A still of whatever `act` sets moving, paused by `script`, at each size, in the page's own screenshot. */
async function frame(page: Page, name: string, script: string, before: () => Promise<void>, act: () => Promise<void>) {
  mkdirSync(DIR, { recursive: true });
  for (const size of SIZES) {
    await page.setViewportSize(size);
    await before();
    // The one a page load plays (a room coming in) is gone first.
    await expect(page.locator("[data-slot=crt-wipe]")).toHaveCount(0);
    await page.mouse.move(0, 0);
    const frozen = page.evaluate(script) as Promise<boolean>;
    await act();
    expect(await frozen, `${name}: nothing moved`).toBe(true);
    // Its own screenshot, as `shoot`'s would finish the paused animations first.
    await page.screenshot({ path: join(DIR, `${name}.persona4.${size.width}x${size.height}.png`), caret: "hide" });
    await page.evaluate(release);
    await expect(page.locator("[data-slot=crt-wipe]")).toHaveCount(0);
  }
  await page.setViewportSize(SIZES[0]);
}

/** A still under reduced motion of the moment `script` freezes, at each size: what shows at once, with nothing to wait out. */
async function stillFrame(page: Page, name: string, script: string, before: () => Promise<void>, act: () => Promise<void>) {
  mkdirSync(DIR, { recursive: true });
  for (const size of SIZES) {
    await page.setViewportSize(size);
    await before();
    await page.mouse.move(0, 0);
    const frozen = page.evaluate(script);
    await act();
    await frozen;
    await expect(page.locator("[data-slot=crt-wipe]")).toHaveCount(0);
    await page.screenshot({ path: join(DIR, `${name}.persona4.${size.width}x${size.height}.png`), caret: "hide" });
    await page.evaluate(release);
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
  // "You" opening from the avatar menu: start, mid, end, settled.
  const avatar = owner.getByRole("button", { name: "You", exact: true });
  const menu = owner.getByRole("menu");
  const openYou = async (page: Page) => {
    await page.getByRole("button", { name: "You", exact: true }).click();
    await page.getByRole("menu").getByRole("menuitem", { name: "You" }).click();
  };
  for (const [state, share] of [["start", 0.3], ["mid", 0.5], ["end", 0.7]] as const)
    await wipeStill(owner, `wipe--you-opens-${state}`, share, toRoom, () => openYou(owner));
  await toRoom();
  await openYou(owner);
  await expect(owner.getByRole("dialog", { name: "You" }).getByRole("heading", { name: "You", level: 1 })).toBeVisible();
  await owner.mouse.move(0, 0);
  await shoot(owner, "wipe--you-opens-settled");
  // A room coming in while Lupe's webcam is on air in it: the static rides inside the sweep,
  // behind its yellow field, so it never lies over the picture (§5).
  const fromList = async () => {
    await owner.goto(new URL("/", room).href);
    await expect(owner.getByRole("link", { name: /^First room/ })).toBeVisible();
  };
  for (const [state, share] of [["mid", 0.5], ["end", 0.8]] as const)
    await wipeStill(owner, `wipe--room-live-${state}`, share, fromList, () => owner.getByRole("link", { name: /^First room/ }).click());
  await fromList();
  await owner.getByRole("link", { name: /^First room/ }).click();
  await expect(owner.getByRole("heading", { name: "First room" })).toBeVisible();
  await owner.mouse.move(0, 0);
  await shoot(owner, "wipe--room-live-settled");
  // A room's picture only arrives after its 240ms wipe has gone, so the watched picture's own
  // evidence is "You" opening over it: the picture ahead of the sweep stays clean.
  const watching = async () => {
    await owner.goto(room);
    await expect(owner.getByRole("heading", { name: "First room" })).toBeVisible();
    await expect(owner.locator("[data-slot=crt-wipe]")).toHaveCount(0);
    const watch = owner.getByRole("button", { name: "Watch Lupe's webcam" }).first();
    if (await watch.isVisible()) await watch.click();
    await expect(owner.getByRole("figure", { name: /^Lupe webcam/ })).toBeVisible();
    // A few frames in.
    await owner.waitForTimeout(1000);
  };
  for (const [state, share] of [["start", 0.3], ["mid", 0.5]] as const)
    await wipeStill(owner, `wipe--watching-you-opens-${state}`, share, watching, () => openYou(owner));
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
  // And each of the moves below, at the moment their mid-frame is taken: already settled.
  const stillOwner = still.getByRole("dialog", { name: "Owner" });
  const toStillPeople = async () => {
    await still.goto(new URL("/owner/people", room).href);
    await expect(stillOwner.getByRole("heading", { name: "People", level: 1 })).toBeVisible();
  };
  const toStillInvites = async () => {
    await still.goto(new URL("/owner/invites", room).href);
    await expect(stillOwner.getByRole("heading", { name: "Invites", level: 1 })).toBeVisible();
  };
  const toStillRoom = async () => {
    await still.goto(room);
    await expect(still.getByRole("heading", { name: "First room" })).toBeVisible();
  };
  await stillFrame(still, "wipe--you-opens-reduced-motion", freeze(0.5), toStillRoom, () => openYou(still));
  await stillFrame(still, "avatar-menu--p4-entrance-reduced-motion", freezeAt("[data-slot=avatar-menu]", 80), toStillRoom, () =>
    still.getByRole("button", { name: "You", exact: true }).click(),
  );
  await stillFrame(still, "owner--p4-stagger-reduced-motion", freezeAt("section[aria-label=Members] li", 100), toStillInvites, () =>
    stillOwner.getByRole("navigation", { name: "Owner page" }).getByRole("link", { name: "People" }).click(),
  );
  await stillFrame(still, "owner--p4-hover-wipe-reduced-motion", freezeHover(70), toStillPeople, () =>
    stillOwner.getByRole("region", { name: "Members" }).getByRole("button", { name: /^Dora\b/ }).hover(),
  );
  await stillFrame(
    still,
    "confirm--p4-entrance-reduced-motion",
    freezeAt("[role=alertdialog]", 120),
    async () => {
      await still.goto(new URL("/owner/usage", room).href);
      await expect(stillOwner.getByRole("heading", { name: "Usage", level: 1 })).toBeVisible();
    },
    async () => {
      const form = stillOwner.getByRole("form", { name: "Usage budget" });
      await form.getByRole("spinbutton", { name: "GB a month" }).fill("9999");
      await form.getByRole("button", { name: "Save" }).click();
    },
  );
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
  // The current section's own label under the keyboard: the chevron and the selection plate.
  await nav.getByRole("link", { name: "People" }).focus();
  await owner.keyboard.press("Tab");
  await owner.keyboard.press("Shift+Tab");
  await expect(nav.getByRole("link", { name: "People" })).toBeFocused();
  await shoot(owner, "owner--p4-nav-focus-current");
  // The picked row under the keyboard: its ring is yellow inside the ink bar.
  await row("Lupe").focus();
  await shoot(owner, "owner--p4-people-focus-picked");

  // The hover wipe and the list's stagger, mid-frame.
  const toPeople = async () => {
    await owner.goto(new URL("/owner/people", room).href);
    await expect(ownerDialog.getByRole("heading", { name: "People", level: 1 })).toBeVisible();
    // Past the rows' stagger.
    await owner.waitForTimeout(500);
  };
  await frame(owner, "owner--p4-hover-wipe-mid", freezeHover(70), toPeople, () => row("Dora").hover());
  await frame(
    owner,
    "owner--p4-stagger-mid",
    freezeAt("section[aria-label=Members] li", 200),
    async () => {
      await owner.goto(new URL("/owner/invites", room).href);
      await expect(ownerDialog.getByRole("heading", { name: "Invites", level: 1 })).toBeVisible();
    },
    () => nav.getByRole("link", { name: "People" }).click(),
  );

  await nav.getByRole("link", { name: "Rooms" }).click(); // base-copy: the owner section's name (owner.sections), which Persona 4 keeps
  await expect(ownerDialog.getByRole("heading", { name: "Rooms", level: 1 })).toBeVisible(); // base-copy: the owner section's name (owner.sections), which Persona 4 keeps
  await owner.mouse.move(0, 0);
  await shoot(owner, "owner--p4-rooms-on-air");
  // A room picked: its address, copy and rename, and its access; then renaming it.
  const roomsList = ownerDialog.getByRole("region", { name: "Every room" });
  await roomsList.getByRole("button", { name: /^Movie night/ }).click();
  const roomInspector = ownerDialog.getByRole("complementary", { name: "Movie night" });
  await owner.mouse.move(0, 0);
  await shoot(owner, "owner--p4-rooms-picked");
  await shoot(owner, "owner--p4-rooms-copy-hover", { redo: () => roomInspector.getByRole("button", { name: "Copy link" }).hover() });
  await owner.mouse.move(0, 0);
  await roomInspector.getByRole("button", { name: "Copy link" }).focus();
  await owner.keyboard.press("Tab");
  await expect(roomInspector.getByRole("button", { name: "Rename" })).toBeFocused();
  await shoot(owner, "owner--p4-rooms-rename-focus");
  // The picked room at rest in pt-BR: no button focused, no tooltip open.
  await owner.evaluate("document.activeElement?.blur()");
  await expect(roomInspector.getByRole("button", { name: "Rename" })).not.toBeFocused();
  await speak(owner, "pt-BR");
  await expect(owner.getByRole("tooltip")).toHaveCount(0);
  await shoot(owner, "owner--p4-rooms-picked-pt");
  await speak(owner, "en-US");
  await roomInspector.getByRole("button", { name: "Rename" }).click();
  await expect(roomInspector.getByRole("textbox", { name: "Room name" })).toBeFocused();
  await shoot(owner, "owner--p4-rooms-renaming");
  await speak(owner, "pt-BR");
  await shoot(owner, "owner--p4-rooms-renaming-pt");
  await speak(owner, "en-US");
  await roomInspector.getByRole("button", { name: "Cancel" }).click();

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
  await speak(owner, "pt-BR");
  await shoot(owner, "owner--p4-invites-focus-pt");
  await speak(owner, "en-US");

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
  const budgetField = budget.getByRole("spinbutton", { name: "GB a month" });
  // The settings' field and Save, under the pointer and the keyboard.
  await shoot(owner, "owner--p4-usage-field-hover", { redo: () => budgetField.hover() });
  await owner.mouse.move(0, 0);
  await budgetField.focus();
  await owner.keyboard.press("Shift+Tab");
  await owner.keyboard.press("Tab");
  await expect(budgetField).toBeFocused();
  await owner.keyboard.press("End");
  await owner.keyboard.press("Backspace");
  await owner.keyboard.type("5");
  await shoot(owner, "owner--p4-usage-field-focus");
  await owner.keyboard.press("Tab");
  await expect(budget.getByRole("button", { name: "Save" })).toBeFocused();
  await shoot(owner, "owner--p4-usage-save-focus");
  await shoot(owner, "owner--p4-usage-save-hover", { redo: () => budget.getByRole("button", { name: "Save" }).hover() });
  await owner.mouse.move(0, 0);

  await budgetField.fill("9999");
  await budget.getByRole("button", { name: "Save" }).click();
  await expect(owner.getByRole("alertdialog")).toBeVisible();
  await shoot(owner, "confirm--p4-raise");
  await owner.keyboard.press("ArrowRight");
  await shoot(owner, "confirm--p4-raise-cursor-on-raise");
  await owner.keyboard.press("ArrowLeft");
  await speak(owner, "pt-BR");
  await shoot(owner, "confirm--p4-raise-pt");
  await speak(owner, "en-US");
  await owner.keyboard.press("Escape");
  await expect(owner.getByRole("alertdialog")).toHaveCount(0);
  // The confirm's entrance, mid-slide.
  await frame(
    owner,
    "confirm--p4-entrance-mid",
    freezeAt("[role=alertdialog]", 120),
    async () => {
      await owner.goto(new URL("/owner/usage", room).href);
      await expect(ownerDialog.getByRole("heading", { name: "Usage", level: 1 })).toBeVisible();
    },
    async () => {
      await budgetField.fill("9999");
      await budget.getByRole("button", { name: "Save" }).click();
    },
  );
  await owner.keyboard.press("Escape");
  await expect(owner.getByRole("alertdialog")).toHaveCount(0);

  await nav.getByRole("link", { name: "People" }).click();
  await row("Marisol Albuquerque").click();
  const marisol = ownerDialog.getByRole("complementary", { name: "Marisol Albuquerque" });
  const confirm = owner.getByRole("alertdialog");
  // An untick asks first: the confirm as the pointer opens it, its cursor on Cancel. (The
  // raise above and the removal below open by pointer too: Save's and Remove's clicks.)
  await marisol.getByRole("checkbox", { name: /^First room/ }).click();
  await expect(confirm).toBeVisible();
  await owner.mouse.move(0, 0);
  await shoot(owner, "confirm--p4-untick-pointer");
  await speak(owner, "pt-BR");
  await shoot(owner, "confirm--p4-untick-pointer-pt");
  await speak(owner, "en-US");
  await confirm.getByRole("button", { name: "Cancel" }).click();
  await expect(confirm).toHaveCount(0);

  await marisol.getByRole("button", { name: "Remove from graeae" }).click();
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
  // Escape gives the focus back to Remove, its ring beside the slab before it.
  await owner.keyboard.press("Escape");
  await expect(confirm).toHaveCount(0);
  await expect(marisol.getByRole("button", { name: "Remove from graeae" })).toBeFocused();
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
  await shoot(owner, "you--p4-segment-hover", {
    redo: () => you.getByRole("radiogroup", { name: "Appearance" }).getByRole("radio", { name: "Light" }).hover(),
  });
  // The same hover on a resting row, the keyboard's focus nowhere in it: Language's segments.
  await owner.evaluate(`document.activeElement?.blur()`);
  await shoot(owner, "you--p4-segment-hover-resting", {
    redo: () => you.getByRole("radiogroup", { name: "Language" }).getByRole("radio", { checked: false }).first().hover(),
  });
  await owner.mouse.move(0, 0);

  // You's devices: the inline ask before forgetting this device, then the link for another.
  await tabs.getByRole("link", { name: "Devices" }).click();
  const yourDevices = you.getByRole("list", { name: "Your devices" });
  await yourDevices.getByRole("button", { name: "Forget" }).click();
  await expect(yourDevices.getByRole("button", { name: "Forget this device" })).toBeVisible();
  await owner.mouse.move(0, 0);
  await shoot(owner, "you--p4-forget-ask");
  await speak(owner, "pt-BR");
  await shoot(owner, "you--p4-forget-ask-pt");
  await speak(owner, "en-US");
  await yourDevices.getByRole("button", { name: "Keep" }).click();
  await expect(yourDevices.getByRole("button", { name: "Forget this device" })).toHaveCount(0);
  await you.getByRole("button", { name: "Add a device" }).click();
  await expect(you.getByRole("region", { name: "Link for another browser" })).toBeVisible();
  await owner.mouse.move(0, 0);
  await shoot(owner, "you--p4-device-link");
  await speak(owner, "pt-BR");
  await shoot(owner, "you--p4-device-link-pt");
  await speak(owner, "en-US");

  // ---- The avatar menu in the room, opening out over the stage: mid-entrance, by keyboard
  // (its cursor), and under the pointer in pt-BR.
  await frame(
    owner,
    "avatar-menu--p4-entrance-mid",
    freezeAt("[data-slot=avatar-menu]", 80),
    async () => {
      await owner.goto(room);
      await expect(owner.getByRole("heading", { name: "First room" })).toBeVisible();
    },
    () => avatar.click(),
  );
  await owner.keyboard.press("Escape");
  await expect(menu).toHaveCount(0);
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
  await expect(menu).toHaveCount(0);
  // One size at a time, opened afresh for each, as for the keyboard's.
  for (const size of SIZES) {
    // Opened by the pointer alone: the avatar, left focused by the keyboard, would hand its
    // :focus-visible on to the item the menu focuses, and draw the keyboard's bar.
    await owner.evaluate("document.activeElement?.blur()");
    await avatar.click();
    await expect(menu).toBeVisible();
    await speak(owner, "pt-BR");
    await shoot(owner, "avatar-menu--p4-pointer-pt", { sizes: [size], redo: () => menu.getByRole("menuitemradio").nth(1).hover() });
    await owner.keyboard.press("Escape");
    await expect(menu).toHaveCount(0);
    await speak(owner, "en-US");
  }

  // ---- The avatar menu elsewhere: from the list of rooms (opening down from the avatar at
  // its top right), and from the folded rail (opening right, over the stage), by pointer.
  await owner.goto(new URL("/", room).href);
  await expect(owner.getByRole("link", { name: /^First room/ })).toBeVisible();
  await avatar.click();
  await expect(menu).toBeVisible();
  await shoot(owner, "avatar-menu--p4-list");
  await owner.keyboard.press("Escape");
  await expect(menu).toHaveCount(0);
  await owner.goto(room);
  await expect(owner.getByRole("heading", { name: "First room" })).toBeVisible();
  await owner.keyboard.press("[");
  await expect(owner.getByRole("heading", { name: "First room" })).toBeHidden();
  await avatar.click();
  await expect(menu).toBeVisible();
  await shoot(owner, "avatar-menu--p4-rail");
  await owner.keyboard.press("Escape");
  await expect(menu).toHaveCount(0);
  await owner.keyboard.press("[");
  await expect(owner.getByRole("heading", { name: "First room" })).toBeVisible();
});
