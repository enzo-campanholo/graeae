import { expect, test, type Browser, type BrowserContext } from "@playwright/test";
import { closingTooltipPointer, leave, SETUP_SECRET, tooltipStillBeside } from "./app.ts";

// This journey gives the owner a second room, after which the root address shows the
// owner the list instead of going straight in. It therefore runs after every other
// journey, as its own project (see playwright.config.ts). Its member is Gil, whom no
// other journey uses.

const opened: BrowserContext[] = [];

test.afterEach(async () => {
  await leave(opened);
});

async function newBrowser(browser: Browser, baseURL: string | undefined): Promise<BrowserContext> {
  const context = await browser.newContext({ baseURL });
  opened.push(context);
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  return context;
}

test("the owner makes and renames rooms, and a member with two finds them on the list", async ({ browser, baseURL }) => {
  const ownerContext = await newBrowser(browser, baseURL);
  const owner = await ownerContext.newPage();
  await owner.goto(`/setup#${SETUP_SECRET}`);
  await expect(owner.getByRole("heading", { name: "First room" })).toBeVisible();
  const firstPath = new URL(owner.url()).pathname;
  // With one room, the bar has no link back to a list.
  await expect(owner.getByRole("link", { name: "Rooms" })).toHaveCount(0);

  // The owner page's Rooms section opens on the new room's form; picking a room shows its fixed address.
  const admin = await ownerContext.newPage();
  await admin.goto("/owner/rooms");
  await expect(admin.getByRole("heading", { name: "Rooms", exact: true })).toBeVisible();
  const every = admin.getByRole("region", { name: "Every room" });
  await expect(admin.getByRole("form", { name: "New room" })).toBeVisible();
  await every.getByRole("listitem").filter({ hasText: "First room" }).getByRole("button").click();
  await expect(admin.getByRole("complementary", { name: "First room" }).getByText(/\/r\//)).toHaveText(
    new RegExp(`${firstPath}$`),
  );

  // Making a room: it is listed and shown, and the owner's open room gains the link back at once.
  await every.getByRole("button", { name: "New room" }).click();
  // Created with no name, the form says what it needs and puts the focus in the field.
  await admin.getByRole("button", { name: "Create room" }).click();
  await expect(admin.getByLabel("Room name")).toBeFocused();
  await expect(admin.getByText("Give the room a name.")).toBeVisible();
  // Enter in the field, where the focus is already, says it aloud instead.
  await admin.getByLabel("Room name").press("Enter");
  await expect(admin.getByRole("status").filter({ hasText: "Give the room a name." })).toHaveCount(1);
  await admin.getByLabel("Room name").fill("Late shift");
  await admin.getByRole("button", { name: "Create room" }).click();
  await expect(every.getByRole("listitem").filter({ hasText: "Late shift" })).toBeVisible();
  const late = admin.getByRole("complementary", { name: "Late shift" });
  const lateAddress = (await late.getByText(/\/r\//).textContent())!.trim();
  await expect(owner.getByRole("link", { name: "Rooms" })).toBeVisible();

  // Escape while renaming puts the name back and the focus on Rename, and the owner page stays open.
  await late.getByRole("button", { name: "Rename" }).click();
  await late.getByRole("textbox", { name: "Room name" }).fill("Typo");
  await late.getByRole("textbox", { name: "Room name" }).press("Escape");
  await expect(late.getByRole("button", { name: "Rename" })).toBeFocused();
  await expect(admin.getByRole("heading", { name: "Rooms", exact: true })).toBeVisible();
  // So does Escape from the form's buttons: the whole form takes it before the page.
  for (const button of ["Save", "Cancel"]) {
    await late.getByRole("button", { name: "Rename" }).click();
    await late.getByRole("textbox", { name: "Room name" }).fill("Typo");
    await late.getByRole("button", { name: button }).focus();
    await admin.keyboard.press("Escape");
    await expect(late.getByRole("button", { name: "Rename" }), button).toBeFocused();
    await expect(late.getByRole("heading", { name: "Late shift" }), button).toBeVisible();
  }
  // A tooltip open over the page takes Escape first, and the page stays (WCAG 1.4.13).
  const tooltip = admin.locator('[data-slot="tooltip-content"]:not([data-state="closed"])');
  await late.getByRole("button", { name: "Copy link" }).hover();
  await expect(tooltip).toBeVisible();
  await admin.keyboard.press("Escape");
  await expect(tooltip).toHaveCount(0);
  await expect(admin.getByRole("heading", { name: "Rooms", exact: true })).toBeVisible();
  // Pointed from Copy link on to Rename, one tooltip at a time: the one shut by the other
  // opening goes at once rather than fading out under it. Left with none opening, it fades.
  await admin.mouse.move(0, 0);
  await late.getByRole("button", { name: "Copy link" }).hover();
  await expect(tooltip).toHaveText("Copy link");
  const stillBeside = await tooltipStillBeside(admin, "Rename", "Copy link");
  await late.getByRole("button", { name: "Rename" }).hover();
  expect(await stillBeside()).toBe(false);
  await expect(tooltip).toHaveText("Rename");
  // Fading out, it already takes no pointer, though bits-ui sets `pointer-events: auto` on it inline.
  const pointer = await closingTooltipPointer(admin, "Rename");
  await admin.mouse.move(0, 0);
  expect(await pointer()).toEqual(["none", "none"]);
  await expect(tooltip).toHaveCount(0);

  // Renaming it keeps its address.
  await late.getByRole("button", { name: "Rename" }).click();
  await late.getByRole("textbox", { name: "Room name" }).fill("Night shift");
  await late.getByRole("textbox", { name: "Room name" }).press("Enter");
  const night = admin.getByRole("complementary", { name: "Night shift" });
  await expect(night.getByText(/\/r\//)).toHaveText(lateAddress);
  await expect(every.getByRole("listitem").filter({ hasText: "Night shift" })).toBeVisible();
  await expect(every.getByRole("listitem")).toHaveCount(2);
  const nightPath = lateAddress.slice(lateAddress.indexOf("/r/"));

  // Gil's invite, with both rooms ticked.
  await admin.getByRole("link", { name: "Invites" }).click();
  // Another section of the owner page: its heading takes the focus.
  await expect(admin.getByRole("heading", { name: "Invites", level: 1 })).toBeFocused();
  const form = admin.getByRole("form", { name: "New invite" });
  await form.getByLabel("Display name").fill("Gil");
  await form.getByRole("checkbox", { name: "Night shift" }).click();
  await form.getByRole("button", { name: "Create and copy link" }).click();
  const link = (await admin.getByText(/\/invite\//).textContent())!.trim();

  // Gil joins and lands on the list of rooms, which shows who is present in each.
  const gilContext = await newBrowser(browser, baseURL);
  const gil = await gilContext.newPage();
  await gil.goto(link);
  await gil.getByRole("button", { name: "Join as Gil" }).click();
  await expect(gil).toHaveURL(/\/$/);
  await expect(gil.getByRole("heading", { name: "Rooms" })).toBeVisible();
  const firstLine = gil.getByRole("link", { name: /First room/ });
  const nightLine = gil.getByRole("link", { name: /Night shift/ });
  await expect(firstLine).toContainText("Owner");
  await expect(nightLine).toContainText("No one here");
  await expect(gil.getByRole("link", { name: "Owner page" })).toHaveCount(0);
  // Gil's avatar names Gil and leads to "You", in this tab, as the list's links do.
  await gil.getByRole("button", { name: "You", exact: true }).click();
  await expect(gil.getByRole("menu")).toContainText("Gil");
  await expect(gil.getByRole("menu").getByRole("menuitem", { name: "You" })).toHaveAttribute("href", "/you");
  await expect(gil.getByRole("menu").getByRole("menuitem", { name: "You" })).not.toHaveAttribute("target");
  await gil.keyboard.press("Escape");

  // The list is live, and looking at it makes Gil present nowhere. The owner's room tab
  // moving to Night shift shows there; First room keeps the owner through the owner
  // page's tab, opened fresh while First room was the only one, so it is under it.
  await expect(owner.getByRole("region", { name: "Not here" }).getByText("Gil", { exact: true })).toBeVisible();
  await owner.goto(nightPath);
  await expect(nightLine).toContainText("Owner");
  await expect(firstLine).toContainText("Owner");
  await expect(nightLine).not.toContainText("Gil");
  await expect(firstLine).not.toContainText("Gil");

  // Into a room from the list: the bar links back, and a rename arrives live.
  await nightLine.click();
  await expect(gil.getByRole("heading", { name: "Night shift" })).toBeVisible();
  await expect(owner.getByRole("region", { name: "Here" }).getByRole("button", { name: "Follow Gil" })).toBeVisible();
  await admin.getByRole("navigation", { name: "Owner page" }).getByRole("link", { name: "Rooms" }).click();
  await every.getByRole("listitem").filter({ hasText: "Night shift" }).getByRole("button").click();
  await night.getByRole("button", { name: "Rename" }).click();
  await night.getByRole("textbox", { name: "Room name" }).fill("Late nights");
  await night.getByRole("button", { name: "Save" }).click();
  await expect(gil.getByRole("heading", { name: "Late nights" })).toBeVisible();
  await expect(owner.getByRole("heading", { name: "Late nights" })).toBeVisible();

  await gil.getByRole("link", { name: "Rooms" }).click();
  await expect(gil).toHaveURL(/\/$/);
  await expect(gil.getByRole("link", { name: /Late nights/ })).toContainText("Owner");

  // The owner's list carries the gear.
  await owner.goto("/");
  await expect(owner.getByRole("heading", { name: "Rooms" })).toBeVisible();
  await expect(owner.getByRole("link", { name: /Late nights/ })).toContainText("No one here");
  await expect(owner.getByRole("link", { name: "Owner page" })).toBeVisible();

  // Access, from the room's side: a room shows everyone with a tick for who has it.
  await admin.getByRole("navigation", { name: "Owner page" }).getByRole("link", { name: "Rooms" }).click();
  await every.getByRole("listitem").filter({ hasText: "First room" }).getByRole("button").click();
  const first = admin.getByRole("complementary", { name: "First room" });
  const gilHas = first.getByRole("checkbox", { name: /^Gil/ });
  await expect(gilHas).toBeChecked();
  await expect(first.getByRole("checkbox", { name: /^Owner/ })).toBeDisabled();

  // Unticking asks first, as from People, and the tick goes only once confirmed.
  await gilHas.click();
  const confirm = admin.getByRole("alertdialog", { name: "Remove Gil from First room?" });
  await expect(confirm).toContainText("Gil is not in First room now.");
  await expect(confirm).toContainText("They keep Late nights.");
  await expect(gilHas).toBeChecked();
  await confirm.getByRole("button", { name: "Remove Gil", exact: true }).click();
  await expect(gilHas).not.toBeChecked();

  // Ticking gives it back at once.
  await gilHas.click();
  await expect(gilHas).toBeChecked();
  await gil.goto("/");
  await expect(gil.getByRole("link", { name: /First room/ })).toBeVisible();

  // With every room taken away, the list says so and who can change it; the first room
  // given back takes Gil straight into it.
  await gilHas.click();
  await confirm.getByRole("button", { name: "Remove Gil", exact: true }).click();
  await expect(gilHas).not.toBeChecked();
  await every.getByRole("listitem").filter({ hasText: "Late nights" }).getByRole("button").click();
  const lateNights = admin.getByRole("complementary", { name: "Late nights" });
  await lateNights.getByRole("checkbox", { name: /^Gil/ }).click();
  await admin
    .getByRole("alertdialog", { name: "Remove Gil from Late nights?" })
    .getByRole("button", { name: "Remove Gil", exact: true })
    .click();
  await expect(lateNights.getByRole("checkbox", { name: /^Gil/ })).not.toBeChecked();
  await gil.goto("/");
  await expect(gil.getByRole("heading", { name: "No rooms yet" })).toBeVisible();
  await expect(gil.getByText("Ask the owner for access to a room. Once you have it, it opens here.")).toBeVisible();
  await every.getByRole("listitem").filter({ hasText: "First room" }).getByRole("button").click();
  await gilHas.click();
  await expect(gil.getByRole("heading", { name: "First room" })).toBeVisible();
});

test("long room names and 6 or 7+ long present names wrap cleanly without ellipsis swallowing the overflow count", async ({
  browser,
  baseURL,
}) => {
  for (const [locale, expectedOthers] of [
    ["en-US", "and 3\u00A0others"],
    ["pt-BR", "e mais\u00A03"],
  ] as const) {
    const context = await browser.newContext({ baseURL, locale, viewport: { width: 1366, height: 768 } });
    opened.push(context);
    const page = await context.newPage();
    await page.goto("/?sample=long-rooms");

    const sixRow = page.getByRole("link", { name: /Weekend strategy & late-night watch room/ });
    await expect(sixRow).toContainText("Bernardo Figueiredo Tavares");

    const eightRow = page.getByRole("link", { name: /Friday night raids/ });
    await expect(eightRow).toContainText("Constança Medeiros Peixoto");
    await expect(eightRow).toContainText(expectedOthers);

    const unbrokenRow = page.getByRole("link", { name: /SupercalifragilisticexpialidociousRoomsX/ });
    await expect(unbrokenRow).toContainText("AlexandrinaVasconcelosCavalcantiNogueira");

    // Nothing clips behind an ellipsis, no row overflows horizontally, and the 6- and
    // 8-name rows actually wrap past the 64px single-line height.
    for (const [label, row, mustWrap] of [
      ["six-name row", sixRow, true],
      ["eight-name row", eightRow, true],
      ["unbroken row", unbrokenRow, false],
    ] as const) {
      const check = await row.evaluate((el) => {
        const view = el.ownerDocument.defaultView!;
        const spans = [...el.querySelectorAll("span")];
        const clipped = spans.some((span) => view.getComputedStyle(span).textOverflow === "ellipsis");
        return {
          clipped,
          fits: el.scrollWidth <= el.clientWidth + 0.5,
          height: el.getBoundingClientRect().height,
        };
      });
      expect(check.clipped, `${locale} ${label}: ellipsis must not truncate wrapped room rows`).toBe(false);
      expect(check.fits, `${locale} ${label}: room row must not overflow horizontally`).toBe(true);
      if (mustWrap) {
        expect(check.height, `${locale} ${label}: expected wrapping taller than 64px`).toBeGreaterThan(64);
      }
    }
    expect(await page.evaluate<boolean>("document.documentElement.scrollWidth <= document.documentElement.clientWidth")).toBe(true);

    // Narrow the viewport enough to force the 40-character unbroken room and member names
    // to break across lines rather than overflow.
    await page.setViewportSize({ width: 320, height: 768 });
    const narrowCheck = await unbrokenRow.evaluate((el) => ({
      fits: el.scrollWidth <= el.clientWidth + 0.5,
      height: el.getBoundingClientRect().height,
    }));
    expect(narrowCheck.fits, `${locale} unbroken row at 320px: must not overflow horizontally`).toBe(true);
    expect(narrowCheck.height, `${locale} unbroken row at 320px: unbroken names must break across lines`).toBeGreaterThan(64);
    expect(await page.evaluate<boolean>("document.documentElement.scrollWidth <= document.documentElement.clientWidth")).toBe(true);
  }
});

test("while the list of rooms loads, its placeholder rows wait in the panel the rooms then fill, so the panel does not move", async ({
  browser,
  baseURL,
}) => {
  const context = await newBrowser(browser, baseURL);
  const page = await context.newPage();
  // The first journey left the owner two rooms, so the root address shows the list.
  await page.goto(`/setup#${SETUP_SECRET}`);
  await expect(page.getByRole("heading", { name: "Rooms" })).toBeVisible();

  // The list's socket opens, and what it sends waits until the test lets it go.
  let release = () => {};
  const held: (string | Buffer)[] = [];
  await page.routeWebSocket(/\/api\/socket/, (socket) => {
    const instance = socket.connectToServer();
    let holding = true;
    instance.onMessage((message) => (holding ? held.push(message) : socket.send(message)));
    release = () => {
      holding = false;
      for (const message of held.splice(0)) socket.send(message);
    };
  });
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Rooms" })).toBeVisible();
  const list = page.locator("main ul").first();
  const placeholders = list.locator(":scope > li[aria-hidden='true']");
  await expect(placeholders).toHaveCount(3);

  /** Where the panel is, whether it has its own tone, and whether every row is inside it. */
  const panel = () =>
    list.evaluate((ul) => {
      const box = ul.getBoundingClientRect();
      const rows = [...ul.children].map((row) => row.getBoundingClientRect());
      return {
        x: box.x,
        y: box.y,
        width: box.width,
        toned: ul.ownerDocument.defaultView!.getComputedStyle(ul).backgroundColor !== "rgba(0, 0, 0, 0)",
        inside: rows.every((row) => row.left >= box.left && row.right <= box.right && row.top >= box.top && row.bottom <= box.bottom),
      };
    });
  const loading = await panel();
  expect(loading.toned).toBe(true);
  expect(loading.inside).toBe(true);

  await expect.poll(() => held.length).toBeGreaterThan(0);
  release();
  await expect(list.getByRole("link", { name: /First room/ })).toBeVisible();
  await expect(placeholders).toHaveCount(0);
  const loaded = await panel();
  expect(loaded).toEqual(loading);
});
