import { expect, test, type Browser, type BrowserContext, type Page } from "@playwright/test";
import { leave, SETUP_SECRET } from "./app.ts";

const opened: BrowserContext[] = [];

test.afterEach(async () => {
  await leave(opened);
});

/** A browser of its own, with nothing remembered, that may use the clipboard. */
async function newBrowser(browser: Browser, baseURL: string | undefined): Promise<Page> {
  const context = await browser.newContext({ baseURL });
  opened.push(context);
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  return context.newPage();
}

test("an invite, from the owner page to the new member standing in the room", async ({ browser, baseURL }) => {
  const inRoom = await newBrowser(browser, baseURL);
  await inRoom.goto(`/setup#${SETUP_SECRET}`);
  await expect(inRoom.getByRole("heading", { name: "First room" })).toBeVisible();
  const room = inRoom.url();

  // The gear opens the owner page over the room, in the same tab; its Invites section holds the form.
  await inRoom.getByRole("link", { name: "Owner page" }).click();
  const owner = inRoom;
  const panel = owner.getByRole("dialog", { name: "Owner" });
  await expect(owner).toHaveURL(/\/owner\/people$/);
  await panel.getByRole("link", { name: "Invites" }).click();
  await expect(panel.getByRole("heading", { name: "Invites" })).toBeVisible();

  const form = owner.getByRole("form", { name: "New invite" });
  await expect(form.getByRole("checkbox", { name: "First room" })).toBeChecked();
  // Created with nothing filled in, the form says what it needs and puts the focus in the name.
  await form.getByRole("checkbox", { name: "First room" }).click();
  await form.getByRole("button", { name: "Create and copy link" }).click();
  await expect(form.getByLabel("Display name")).toBeFocused();
  await expect(form.getByText("Type their name.")).toBeVisible();
  await expect(form.getByText("Pick at least one room.")).toBeVisible();
  await form.getByRole("checkbox", { name: "First room" }).click();
  await expect(form.getByText("Pick at least one room.")).toHaveCount(0);
  await form.getByLabel("Display name").fill("Bia");
  await form.getByRole("button", { name: "Create and copy link" }).click();

  // The new invite takes the form's place beside the list: its link is on the clipboard
  // at the press, and shown with a way to copy it again.
  const made = owner.getByRole("complementary", { name: "Bia" });
  await expect(made).toContainText("Bia’s link is on your clipboard");
  const link = await clipboard(owner);
  expect(link).toMatch(/\/invite\/[A-Za-z0-9_-]{22}$/);
  await expect(made.getByText(/\/invite\//)).toHaveText(link);
  await expect(made.getByRole("button", { name: "Copy again" })).toBeVisible();
  await expect(form).toHaveCount(0);

  const pending = owner.getByRole("region", { name: "Pending invites" });
  const row = pending.getByRole("listitem").filter({ hasText: "Bia" });
  await expect(row).toContainText("First room");
  await expect(row).toContainText("7 days left");

  // "New invite" brings the form back, empty; picking the invite shows it again, to copy.
  await pending.getByRole("button", { name: "New invite" }).click();
  await expect(form.getByLabel("Display name")).toHaveValue("");
  await row.getByRole("button").click();
  await owner.evaluate("navigator.clipboard.writeText('')");
  await made.getByRole("button", { name: "Copy again" }).click();
  await expect.poll(() => clipboard(owner)).toBe(link);

  // The invited person sees one button, and the press takes them into the room.
  const bia = await newBrowser(browser, baseURL);
  const unreached = "Couldn’t reach graeae. Check your connection and try again.";
  // An invite that never loads, as no answer or as an error from on the way, is not "Nothing
  // here": the page says graeae could not be reached and loads it again on "Try again".
  for (const fail of ["abort", 503] as const) {
    // The first load fails at once; one after it waits to be let go, so the page can be seen asking.
    let letGo = () => {};
    let held = 0;
    await bia.route("**/api/invites/*", async (route) => {
      if (route.request().method() !== "GET") return route.fallback();
      if (held++ > 0) await new Promise<void>((resolve) => (letGo = resolve));
      return fail === "abort" ? route.abort() : route.fulfill({ status: fail, body: "" });
    });
    await bia.goto(link);
    await expect(bia.getByRole("alert"), String(fail)).toHaveText(unreached);
    await expect(bia.getByRole("heading", { name: "Nothing here" })).toHaveCount(0);
    // Tried again and still not reached, the page stays as it was: its alert empties while it
    // tries, so the second failure is said again, and nothing moves, Try again least of all.
    const again = bia.getByRole("button", { name: "Try again" });
    const before = await again.boundingBox();
    await again.click();
    await expect(again).toHaveAttribute("aria-disabled", "true");
    await expect(bia.getByRole("alert"), String(fail)).toHaveText("");
    expect(await again.boundingBox(), String(fail)).toEqual(before);
    await expect.poll(() => held, String(fail)).toBe(2);
    letGo();
    await expect(again).not.toHaveAttribute("aria-disabled");
    await expect(bia.getByRole("alert"), String(fail)).toHaveText(unreached);
    expect(await again.boundingBox(), String(fail)).toEqual(before);
    await bia.unrouteAll();
    // Reached, Join takes its place and the focus it held.
    await again.click();
    await expect(bia.getByRole("button", { name: "Join as Bia" })).toBeFocused();
    await expect(bia.getByRole("alert")).toHaveText("");
  }
  // A press that gets no answer at all, or an error on the way, uses nothing up: the page says
  // so and keeps Join. Pressed again, the line empties while it asks and Join stays where it is.
  const join = bia.getByRole("button", { name: "Join as Bia" });
  let joinAt: Awaited<ReturnType<typeof join.boundingBox>> = null;
  for (const fail of ["abort", 502] as const) {
    let letGo = () => {};
    let asked = 0;
    await bia.route("**/api/invites/*", async (route) => {
      if (route.request().method() !== "POST") return route.fallback();
      asked++;
      await new Promise<void>((resolve) => (letGo = resolve));
      return fail === "abort" ? route.abort() : route.fulfill({ status: fail, body: "" });
    });
    await join.click();
    await expect(join).toHaveAttribute("aria-disabled", "true");
    await expect(bia.getByRole("alert"), String(fail)).toHaveText("");
    if (joinAt) expect(await join.boundingBox(), String(fail)).toEqual(joinAt);
    await expect.poll(() => asked, String(fail)).toBe(1);
    letGo();
    await expect(bia.getByRole("alert"), String(fail)).toHaveText(unreached);
    await expect(join).not.toHaveAttribute("aria-disabled");
    if (joinAt) expect(await join.boundingBox(), String(fail)).toEqual(joinAt);
    joinAt = await join.boundingBox();
    await bia.unrouteAll();
  }
  await join.click();
  await expect(bia).toHaveURL(room);
  await expect(bia.getByRole("heading", { name: "First room" })).toBeVisible();
  await expect(bia.getByRole("link", { name: /Bia/ })).toContainText("you");
  await expect(bia.getByRole("link", { name: "Owner page" })).toHaveCount(0);

  // Remembered from now on, and not let into the owner page.
  await bia.goto("/");
  await expect(bia).toHaveURL(room);
  await bia.goto("/owner/invites");
  await expect(bia.getByRole("heading", { name: "Nothing here" })).toBeVisible();

  // The invite is used up: it shows nothing here, and is no longer waiting.
  const late = await newBrowser(browser, baseURL);
  await late.goto(link);
  await expect(late.getByRole("heading", { name: "Nothing here" })).toBeVisible();
  await owner.reload();
  await expect(pending.getByText("No unused invites.", { exact: false })).toBeVisible();
});

test("the owner cancels an invite, and its link shows nothing here", async ({ browser, baseURL }) => {
  const owner = await newBrowser(browser, baseURL);
  await owner.goto(`/setup#${SETUP_SECRET}`);
  await expect(owner.getByRole("heading", { name: "First room" })).toBeVisible();
  await owner.goto("/owner/invites");

  await owner.getByLabel("Display name").fill("Caio");
  await owner.getByRole("button", { name: "Create and copy link" }).click();
  const link = (await owner.getByText(/\/invite\//).textContent())!.trim();
  const pending = owner.getByRole("region", { name: "Pending invites" });
  await owner.getByRole("complementary", { name: "Caio" }).getByRole("button", { name: "Cancel invite" }).click();

  // Gone from the list, and the form is back beside it.
  await expect(pending.getByRole("listitem")).toHaveCount(0);
  await expect(owner.getByText(/\/invite\//)).toHaveCount(0);
  await expect(owner.getByRole("form", { name: "New invite" })).toBeVisible();
  const caio = await newBrowser(browser, baseURL);
  await caio.goto(link);
  await expect(caio.getByRole("heading", { name: "Nothing here" })).toBeVisible();
});

/** What is on the clipboard of the browser `page` is in. */
function clipboard(page: Page): Promise<string> {
  // Evaluated in the page, as text: the tests' own types are the Workers runtime's.
  return page.evaluate<string>("navigator.clipboard.readText()");
}
