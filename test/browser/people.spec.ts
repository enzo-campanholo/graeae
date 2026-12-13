import { expect, test, type Browser, type BrowserContext, type Locator } from "@playwright/test";
import { inBar, leave, SETUP_SECRET } from "./app.ts";

// The owner page's People section, with a second browser removed while it is present
// and sharing, and its share leaving the stage of the owner watching it.
// It needs the owner's two rooms, so it runs in the "several rooms" project after
// rooms.spec.ts (see playwright.config.ts). Its members are Jo and Nilo, whom no other journey uses.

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

/** About 2 seconds is the promise for a removal; a little slack for a loaded machine. */
const CUT_OFF_MS = 3_000;

test("the owner grants a room, then removes a present member from a room and from graeae", async ({
  browser,
  baseURL,
}) => {
  const ownerContext = await newBrowser(browser, baseURL);
  const admin = await ownerContext.newPage();
  await admin.goto(`/setup#${SETUP_SECRET}`);
  await expect(admin.getByRole("heading", { name: "Rooms" })).toBeVisible();

  // Jo is invited to the first room alone, and lands in it.
  await admin.goto("/owner/invites");
  const form = admin.getByRole("form", { name: "New invite" });
  await form.getByLabel("Display name").fill("Jo");
  await form.getByRole("button", { name: "Create and copy link" }).click();
  const link = (await admin.getByText(/\/invite\//).textContent())!.trim();
  const joContext = await newBrowser(browser, baseURL);
  const jo = await joContext.newPage();
  await jo.goto(link);
  await jo.getByRole("button", { name: "Join as Jo" }).click();
  await expect(jo.getByRole("heading", { name: "First room" })).toBeVisible();
  await expect(jo.getByRole("link", { name: "Rooms" })).toHaveCount(0);

  // The People section lists Jo, present; picked, Jo shows one room and one device.
  await admin.getByRole("navigation", { name: "Owner page" }).getByRole("link", { name: "People" }).click();
  const members = admin.getByRole("region", { name: "Members" });
  const joRow = members.getByRole("button", { name: /^Jo\b/ });
  await expect(joRow).toContainText("Here now");
  await joRow.click();
  const panel = admin.getByRole("complementary", { name: "Jo" });
  await expect(panel.getByText("Present in First room")).toBeVisible();
  await expect(panel.getByRole("listitem")).toHaveCount(3); // two rooms, one device

  // Ticking the second room grants it at once, and Jo's bar gains the link back.
  const second = panel.getByRole("checkbox", { name: /^Late nights/ });
  const first = panel.getByRole("checkbox", { name: /^First room/ });
  await second.click();
  await expect(second).toBeChecked();
  await expect(jo.getByRole("link", { name: "Rooms" })).toBeVisible();

  // Jo shares their webcam in the first room, and the owner watches it there.
  await inBar(jo).getByRole("button", { name: "Share webcam" }).click();
  await expect(jo.getByText("No one watching")).toBeVisible();
  const ownerRoom = await ownerContext.newPage();
  await ownerRoom.goto(jo.url());
  const stage = ownerRoom.getByRole("main", { name: "Stage" });
  const picture = stage.getByRole("img", { name: "Jo’s webcam, with no picture" });
  await ownerRoom.getByRole("region", { name: "Here" }).getByRole("button", { name: "Watch Jo’s webcam" }).click();
  await expect(picture).toBeVisible();
  await expect(jo.getByText("Owner watching")).toBeVisible();

  // Unticking the first room asks first; the tick stays until then, and Cancel keeps it.
  await first.click();
  const confirm = admin.getByRole("alertdialog", { name: "Remove Jo from First room?" });
  await expect(confirm).toContainText("Jo is in First room now.");
  await expect(confirm).toContainText("Within about 2 seconds");
  await expect(confirm).toContainText("Their webcam share there ends for everyone watching.");
  await expect(confirm).toContainText("They keep Late nights.");
  await expect(first).toBeChecked();
  // It takes the focus on Cancel, the safe way out.
  const cancel = confirm.getByRole("button", { name: "Cancel" });
  await expect(cancel).toBeFocused();
  await cancel.click();
  await expect(confirm).toBeHidden();
  await expect(first).toBeChecked();
  await expect(jo.getByRole("heading", { name: "First room" })).toBeVisible();

  // Opened from the keyboard, Cancel takes the focus too, and the confirm is there at once, so
  // its ring is whole from the first frame. Escape keeps the tick.
  await first.focus();
  await admin.keyboard.press("Space");
  await expect(cancel).toBeFocused();
  expect(await confirm.evaluate((panel) => panel.getAnimations().length)).toBe(0);
  await admin.keyboard.press("Escape");
  await expect(confirm).toBeHidden();
  await expect(first).toBeChecked();

  // The confirm asks the instance for everyone afresh. That answer is made now, with Jo still
  // in the first room, but held back until the removal is confirmed, so it lands last: older
  // than the removal, it changes nothing.
  let release!: () => void;
  const held = new Promise<void>((resolve) => (release = resolve));
  let fetched!: () => void;
  const made = new Promise<void>((resolve) => (fetched = resolve));
  let holding = true;
  await admin.route("**/api/owner/people", async (route) => {
    if (route.request().method() !== "GET" || !holding) return route.continue();
    holding = false;
    const response = await route.fetch();
    fetched();
    await held;
    await route.fulfill({ response });
  });

  // Confirmed, Jo's webcam leaves the owner's stage, and Jo's page there becomes "nothing here", with no message.
  await first.click();
  await made;
  await confirm.getByRole("button", { name: "Remove Jo", exact: true }).click();
  await expect(picture).toHaveCount(0, { timeout: CUT_OFF_MS });
  await expect(stage.getByText("No one is sharing yet.")).toBeVisible();
  await expect(jo.getByRole("heading", { name: "Nothing here" })).toBeVisible({ timeout: CUT_OFF_MS });
  await expect(confirm).toBeHidden();
  await expect(first).not.toBeChecked();
  await expect(second).toBeChecked();
  const late = admin.waitForResponse((response) => response.url().endsWith("/api/owner/people") && response.request().method() === "GET");
  release();
  await late;
  await admin.waitForTimeout(300);
  await expect(first).not.toBeChecked();
  await expect(panel.getByText("Present in First room")).toHaveCount(0);
  await admin.unroute("**/api/owner/people");

  // Jo goes to the room they kept. Removing them from graeae says what it means.
  await jo.goto("/");
  await expect(jo.getByRole("heading", { name: "Late nights" })).toBeVisible();
  await panel.getByRole("button", { name: "Remove from graeae" }).click();
  const final = admin.getByRole("alertdialog", { name: "Remove Jo from graeae?" });
  // The confirm asks the instance afresh, so it knows where Jo is now.
  await expect(final).toContainText("Jo is in Late nights now.");
  await expect(final).toContainText("They aren’t sharing anything.");
  await expect(final).toContainText("Their device is forgotten. Coming back takes a new invite.");
  await final.getByRole("button", { name: "Remove Jo", exact: true }).click();
  await expect(jo.getByRole("heading", { name: "Nothing here" })).toBeVisible({ timeout: CUT_OFF_MS });
  await expect(members.getByRole("button", { name: /^Jo\b/ })).toHaveCount(0);
  await expect(members.getByRole("status").filter({ hasText: "removed" })).toHaveText("You removed Jo from graeae. Their devices are forgotten.");

  // The browser is a stranger now, everywhere.
  await jo.goto("/you");
  await expect(jo.getByRole("heading", { name: "Nothing here" })).toBeVisible();

  // The owner's own entry has no untick and no "Remove from graeae".
  await members.getByRole("button", { name: /^Owner\b/ }).click();
  const own = admin.getByRole("complementary", { name: "Owner" });
  await expect(own.getByRole("checkbox", { name: /^First room/ })).toBeDisabled();
  await expect(own.getByRole("checkbox", { name: /^First room/ })).toBeChecked();
  await expect(own.getByRole("button", { name: "Remove from graeae" })).toHaveCount(0);
  await expect(own.getByRole("button", { name: "Let back in" })).toHaveCount(0);
});

test("the owner is warned beneath the list when a cut-off could not be confirmed", async ({ browser, baseURL }) => {
  const ownerContext = await newBrowser(browser, baseURL);
  const admin = await ownerContext.newPage();
  await admin.goto(`/setup#${SETUP_SECRET}`);
  // "Rooms" after the journey before; "First room" when this one runs alone.
  await expect(admin.getByRole("heading", { name: /^(Rooms|First room)$/ })).toBeVisible();
  // The fake media server behind this app cannot be made to fail from here, so the
  // instance's own answer gains what it says when closes have failed for a minute.
  await admin.route("**/api/owner/people", async (route) => {
    const response = await route.fetch();
    const answer = await response.json();
    await route.fulfill({ response, json: { ...answer, unconfirmed: [{ member: "jo", name: "Jo" }] } });
  });

  await admin.goto("/owner/people");

  const warning = admin.getByRole("region", { name: "Members" }).getByRole("status").filter({ hasText: "Still trying" });
  await expect(warning).toHaveText("Still trying to stop what Jo was sharing and watching.");
  if (process.env.GRAEAE_SCREENSHOTS) {
    for (const colorScheme of ["dark", "light"] as const) {
      // The app is dark unless "You" says otherwise, whatever the system prefers.
      await admin.evaluate(`document.documentElement.classList.toggle("dark", ${colorScheme === "dark"})`);
      await admin.screenshot({ path: `${process.env.GRAEAE_SCREENSHOTS}/unconfirmed-${colorScheme}.png` });
    }
  }
});

test("a 40-character unbroken name keeps both buttons inside the removal confirm", async ({ browser, baseURL }) => {
  const longName = "W".repeat(40);
  const ownerContext = await newBrowser(browser, baseURL);
  const admin = await ownerContext.newPage();
  await admin.setViewportSize({ width: 1366, height: 768 });
  await admin.goto(`/setup#${SETUP_SECRET}`);
  await expect(admin.getByRole("heading", { name: /^(Rooms|First room)$/ })).toBeVisible();
  await admin.route("**/api/owner/people", async (route) => {
    const response = await route.fetch();
    const answer = await response.json();
    const member = {
      id: "long-member",
      name: longName,
      owner: false,
      rooms: [],
      present: [],
      sharing: [],
      devices: [],
      lastVisit: null,
      letBackIn: null,
    };
    await route.fulfill({ response, json: { ...answer, people: [...answer.people, member] } });
  });

  await admin.goto("/owner/people");
  await admin.getByRole("region", { name: "Members" }).getByRole("button", { name: new RegExp(`^${longName}`) }).click();
  await admin.getByRole("complementary", { name: longName }).getByRole("button", { name: "Remove from graeae" }).click();

  const dialog = admin.getByRole("alertdialog", { name: `Remove ${longName} from graeae?` });
  await expect(dialog).toBeVisible();
  const dialogBox = (await dialog.boundingBox())!;
  expect(dialogBox.width).toBeLessThanOrEqual(441);
  expect(await dialog.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
  for (const button of [
    dialog.getByRole("button", { name: "Cancel" }),
    dialog.getByRole("button", { name: `Remove ${longName}`, exact: true }),
  ]) {
    const box = (await button.boundingBox())!;
    expect(box.x).toBeGreaterThanOrEqual(dialogBox.x);
    expect(box.x + box.width).toBeLessThanOrEqual(dialogBox.x + dialogBox.width + 0.5);
  }
});

test("a 40-character unbroken name gives way to its row's trailing words, in the lists and the inspector's ticks", async ({
  browser,
  baseURL,
}) => {
  const longName = "Q".repeat(40);
  const ownerContext = await newBrowser(browser, baseURL);
  const admin = await ownerContext.newPage();
  await admin.setViewportSize({ width: 1366, height: 768 });
  await admin.goto(`/setup#${SETUP_SECRET}`);
  await expect(admin.getByRole("heading", { name: /^(Rooms|First room)$/ })).toBeVisible();
  // A member with that name, present in the first room, beside the instance’s real ones.
  let firstRoom = "";
  await admin.route("**/api/owner/people", async (route) => {
    const response = await route.fetch();
    const answer = await response.json();
    const first = answer.rooms[0].address;
    firstRoom = answer.rooms[0].name;
    const member = {
      id: "long-present",
      name: longName,
      owner: false,
      rooms: [first],
      present: [first],
      sharing: [],
      devices: [],
      lastVisit: Date.now(),
      letBackIn: null,
    };
    await route.fulfill({ response, json: { ...answer, people: [...answer.people, member] } });
  });

  /** `words` sits whole inside `row`, not cut and not pushed past its end. */
  async function wholeInside(row: Locator, words: Locator) {
    const rowBox = (await row.boundingBox())!;
    const box = (await words.boundingBox())!;
    expect(box.width).toBeGreaterThan(0);
    expect(box.x + box.width).toBeLessThanOrEqual(rowBox.x + rowBox.width + 0.5);
    expect(await words.evaluate((node) => node.scrollWidth <= node.clientWidth)).toBe(true);
  }

  // People: the member's line keeps "Here now" at its end.
  await admin.goto("/owner/people");
  const line = admin.getByRole("region", { name: "Members" }).getByRole("button", { name: new RegExp(`^${longName}`) });
  await expect(line).toBeVisible();
  await wholeInside(line, line.getByText("Here now", { exact: true }));

  // Rooms: in the first room's inspector, the member's tick keeps "here" at its end.
  await admin.goto("/owner/rooms");
  await admin.getByRole("listitem").filter({ has: admin.getByText(firstRoom, { exact: true }) }).getByRole("button").click();
  const tick = admin.getByRole("complementary").locator("label").filter({ hasText: longName });
  await expect(tick).toBeVisible();
  await wholeInside(tick, tick.getByText("here", { exact: true }));
});

test("the owner forgets one of a member's two devices, asked first in its row", async ({ browser, baseURL }) => {
  const ownerContext = await newBrowser(browser, baseURL);
  const admin = await ownerContext.newPage();
  await admin.goto(`/setup#${SETUP_SECRET}`);
  await expect(admin.getByRole("heading", { name: /^(Rooms|First room)$/ })).toBeVisible();

  // Nilo, whom no other journey uses, joins on one browser and adds a second with a device link.
  const { rooms } = (await (await ownerContext.request.get("/api/owner/people")).json()) as { rooms: { address: string }[] };
  const made = await ownerContext.request.post("/api/owner/invites", { data: { name: "Nilo", rooms: [rooms[0]!.address] } });
  const { invite } = (await made.json()) as { invite: { code: string } };
  const phone = await newBrowser(browser, baseURL);
  expect((await phone.request.post(`/api/invites/${invite.code}`, { data: {} })).ok()).toBe(true);
  const deviceLink = (await (await phone.request.post("/api/me/devices", { data: {} })).json()) as { invite: { code: string } };
  const laptop = await newBrowser(browser, baseURL);
  expect((await laptop.request.post(`/api/invites/${deviceLink.invite.code}`, { data: {} })).ok()).toBe(true);

  await admin.goto("/owner/people");
  await admin.getByRole("region", { name: "Members" }).getByRole("button", { name: /^Nilo\b/ }).click();
  const devices = admin.getByRole("complementary", { name: "Nilo" }).getByRole("region", { name: "Devices" }).getByRole("listitem");
  await expect(devices).toHaveCount(2);

  // Forget asks first, in the row, with Keep holding the focus and when it was last used still shown.
  const row = devices.nth(1);
  const forget = row.getByRole("button", { name: /^Forget / });
  await forget.click();
  const keep = row.getByRole("button", { name: "Keep" });
  await expect(keep).toBeFocused();
  await expect(row).toContainText("Last used");
  await expect(forget).toHaveAccessibleDescription(/^Last used .+ Using it again takes a new invite\.$/);
  // Keep puts the row back, with the focus on its Forget.
  await keep.click();
  await expect(keep).toHaveCount(0);
  await expect(forget).toBeFocused();
  // Asked again and answered, the row goes and the focus moves to the Forget left.
  await forget.click();
  await expect(keep).toBeFocused();
  await forget.click();
  await expect(devices).toHaveCount(1);
  await expect(devices.first().getByRole("button", { name: /^Forget / })).toBeFocused();
});
