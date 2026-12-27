import { expect, test, type Browser, type BrowserContext, type Locator, type Page } from "@playwright/test";
import type { CreateInviteAnswer } from "../../src/shared/api.ts";
import { leave, SETUP_SECRET } from "./app.ts";

// Journeys share one instance. Its members are Fia and Ari, whom no other journey uses.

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

test("a member renames themselves, adds a second browser, then forgets it while it is in the room", async ({
  browser,
  baseURL,
}) => {
  const owner = await newBrowser(browser, baseURL);
  await owner.goto(`/setup#${SETUP_SECRET}`);
  await expect(owner.getByRole("heading", { name: "First room" })).toBeVisible();
  const room = owner.url();
  const made = await owner.request.post("/api/owner/invites", { data: { name: "Fia" } });
  expect(made.status(), "the invite was refused").toBe(200);
  const { invite } = (await made.json()) as CreateInviteAnswer;

  const fiaRoom = await newBrowser(browser, baseURL);
  await fiaRoom.goto(`/invite/${invite.code}`);
  await fiaRoom.getByRole("button", { name: "Join as Fia" }).click();
  await expect(fiaRoom).toHaveURL(room);
  await expect(owner.getByRole("region", { name: "Here" }).getByRole("button", { name: "Follow Fia" })).toBeVisible();

  // Fia's own row opens "You" over the room, where the new name reaches the owner's bar at once.
  await fiaRoom.getByRole("region", { name: "Here" }).getByRole("link", { name: /Fia/ }).click();
  const fia = fiaRoom.getByRole("dialog", { name: "You" });
  await expect(fia.getByRole("heading", { name: "You" })).toBeVisible();
  await expect(fia.getByLabel("Your devices").getByRole("listitem")).toHaveCount(1);
  await expect(fia.getByLabel("Your devices")).toContainText("This device");
  await fia.getByRole("textbox", { name: "Display name" }).fill("Fia R.");
  await fia.getByRole("button", { name: "Save" }).click();
  await expect(fia.getByRole("button", { name: "Saved" })).toBeVisible();
  await expect(owner.getByText("Fia R.", { exact: true })).toBeVisible();
  // The room carries on under "You", so the owner still sees Fia here.
  await expect(owner.getByRole("region", { name: "Here" }).getByRole("button", { name: "Follow Fia R." })).toBeVisible();

  // Add a device: the link is on the clipboard and shown, and opens the same one-button page.
  await fia.getByRole("button", { name: "Add a device" }).click();
  const linkPanel = fia.getByRole("region", { name: "Link for another browser" });
  await expect(linkPanel.getByText("The link is on your clipboard")).toBeVisible();
  await expect(fia.getByText(/expires in 10\u00A0minutes/)).toBeVisible();
  const link = await fiaRoom.evaluate<string>("navigator.clipboard.readText()");
  expect(link).toMatch(/\/invite\/[A-Za-z0-9_-]{22}$/);
  await expect(linkPanel.getByText(link)).toBeVisible();

  const laptop = await newBrowser(browser, baseURL);
  await laptop.goto(link);
  await laptop.getByRole("button", { name: "Join as Fia R." }).click();
  await expect(laptop).toHaveURL(room);
  await expect(laptop.getByRole("region", { name: "Here" }).getByRole("link", { name: /Fia R\./ })).toContainText(
    "you",
  );
  await expect(owner.getByRole("region", { name: "Here" }).getByRole("button", { name: "Follow Fia R." })).toBeVisible();

  // Back on the first browser, the new device is listed and the used link is gone.
  await fia.evaluate("window.dispatchEvent(new Event('focus'))");
  const devices = fia.getByLabel("Your devices").getByRole("listitem");
  await expect(devices).toHaveCount(2);
  await expect(fia.getByLabel("Link for another browser")).toHaveCount(0);

  // Forgetting it closes its room at once: its page is "nothing here", and Fia stays here only
  // through the first browser, still in the room under "You".
  const other = devices.filter({ hasNotText: "This device" });
  const forget = other.getByRole("button", { name: /^Forget / });
  await expect(forget).toHaveAccessibleDescription(/^Last used/);
  // Forget asks first, in the row, with Keep holding the focus and when it was last used still shown.
  await forget.click();
  const keep = other.getByRole("button", { name: "Keep" });
  await expect(keep).toBeFocused();
  await expect(other).toContainText("Last used");
  await expect(forget).toHaveAccessibleDescription(/^Last used .+ Using it again takes a new invite\.$/);
  // Keep puts the row back, with the focus on its Forget.
  await keep.click();
  await expect(keep).toHaveCount(0);
  await expect(forget).toBeFocused();
  await forget.click();
  await expect(keep).toBeFocused();

  // When forgetting goes unanswered, the page asks what is there now, and the row keeps asking
  // and says so, with the focus still on its Forget. Pressed again while the page asks, it sends
  // nothing more, and Keep does nothing.
  let deletes = 0;
  await fiaRoom.route("**/api/me/devices/*", (route) => {
    deletes++;
    return route.abort();
  });
  let asking!: () => void;
  const asked = new Promise<void>((resolve) => (asking = resolve));
  let release!: () => void;
  const held = new Promise<void>((resolve) => (release = resolve));
  await fiaRoom.route("**/api/me", async (route) => {
    asking();
    await held;
    await route.continue();
  });
  await forget.click();
  await asked;
  await expect(forget).toBeFocused();
  await fiaRoom.keyboard.press("Enter");
  // Keep is off as long, so the row cannot stop asking before the page knows.
  await expect(keep).toHaveAttribute("aria-disabled", "true");
  await keep.dispatchEvent("click");
  release();
  await expect(other).toContainText("Couldn’t forget the device. Try again.");
  await expect(forget).toBeFocused();
  await expect(keep).toBeVisible();
  await expect(keep).not.toHaveAttribute("aria-disabled");
  expect(deletes).toBe(1);
  await fiaRoom.unroute("**/api/me/devices/*");
  await fiaRoom.unroute("**/api/me");

  // A link made meanwhile ends with the device, so it leaves the page too.
  await fia.getByRole("button", { name: "Add a device" }).click();
  await expect(linkPanel).toBeVisible();
  await forget.click();
  await expect(devices).toHaveCount(1);
  await expect(linkPanel).toHaveCount(0);
  await expect(laptop.getByRole("heading", { name: "Nothing here" })).toBeVisible();
  await expect(owner.getByRole("region", { name: "Here" }).getByRole("button", { name: "Follow Fia R." })).toHaveCount(1);
  await laptop.reload();
  await expect(laptop.getByRole("heading", { name: "Nothing here" })).toBeVisible();
});

test("the avatar at the top of the bar opens You and sets the appearance, for a member and the owner", async ({
  browser,
  baseURL,
}) => {
  const owner = await newBrowser(browser, baseURL);
  await owner.goto(`/setup#${SETUP_SECRET}`);
  await expect(owner.getByRole("heading", { name: "First room" })).toBeVisible();
  const room = owner.url();
  const made = await owner.request.post("/api/owner/invites", { data: { name: "Ari" } });
  expect(made.status(), "the invite was refused").toBe(200);
  const { invite } = (await made.json()) as CreateInviteAnswer;
  const ari = await newBrowser(browser, baseURL);
  await ari.goto(`/invite/${invite.code}`);
  await ari.getByRole("button", { name: "Join as Ari" }).click();
  await expect(ari).toHaveURL(room);

  // Ari, a member with one room, has no gear: the avatar alone, whose menu names them.
  const bar = ari.getByRole("complementary", { name: "People" });
  await expect(bar.getByRole("link", { name: "Owner page" })).toHaveCount(0);
  await bar.getByRole("button", { name: "You", exact: true }).click();
  const menu = ari.getByRole("menu");
  await expect(menu).toContainText("Ari");
  await expect(menu.getByRole("menuitem", { name: "Owner page" })).toHaveCount(0);

  // The appearance changes here, in the room, and is kept for the "You" page.
  await expect(ari.locator("html")).toHaveClass(/\bdark\b/);
  await menu.getByRole("menuitemradio", { name: "Light" }).click();
  await expect(ari.locator("html")).not.toHaveClass(/\bdark\b/);
  await expect(menu.getByRole("menuitemradio", { name: "Light" })).toBeChecked();

  // "You" opens over the room, so Ari stays in it, and closing goes back to the avatar.
  await menu.getByRole("menuitem", { name: "You" }).click();
  await expect(ari).toHaveURL(/\/you$/);
  const you = ari.getByRole("dialog", { name: "You" });
  await expect(you.getByRole("radio", { name: "Light" })).toHaveAttribute("aria-checked", "true");
  // The "You" panel has no avatar of its own: its menu would lead to where you are.
  await expect(you.getByRole("button", { name: "You", exact: true })).toHaveCount(0);
  await expect(owner.getByRole("region", { name: "Here" }).getByRole("button", { name: "Follow Ari" })).toBeVisible();
  await ari.keyboard.press("Escape");
  await expect(you).toHaveCount(0);
  await expect(ari).toHaveURL(room);
  await expect(bar.getByRole("button", { name: "You", exact: true })).toBeFocused();

  // The owner keeps the gear beside the avatar, so the owner page stays one click away.
  const ownerBar = owner.getByRole("complementary", { name: "People" });
  await expect(ownerBar.getByRole("link", { name: "Owner page" })).toBeVisible();
  await ownerBar.getByRole("button", { name: "You", exact: true }).click();
  await expect(owner.getByRole("menu")).toContainText("Owner");
  await expect(owner.getByRole("menu").getByRole("menuitem", { name: "Owner page" })).toHaveCount(0);
  await owner.keyboard.press("Escape");

  // Folded, the avatar sits at the rail's foot with the same menu.
  await ownerBar.getByRole("button", { name: "Hide the bar" }).click();
  await owner.getByRole("complementary", { name: "People" }).getByRole("button", { name: "You", exact: true }).click();
  await expect(owner.getByRole("menu").getByRole("menuitem", { name: "You" })).toBeVisible();
});

test("under forced colours, each choice on You keeps its 2px focus ring when the keyboard reaches it, and its options stay put", async ({
  browser,
  baseURL,
}) => {
  const owner = await newBrowser(browser, baseURL);
  await owner.goto(`/setup#${SETUP_SECRET}`);
  await expect(owner.getByRole("heading", { name: "First room" })).toBeVisible();
  await owner.getByRole("link", { name: "Owner · you" }).click();
  const you = owner.getByRole("dialog", { name: "You" });
  await expect(you).toBeVisible();
  await owner.emulateMedia({ forcedColors: "active" });
  // Measured once the dialog has finished opening, so only the focus could move an option.
  await owner.evaluate("Promise.all(document.getAnimations().map((animation) => animation.finished))");

  type Styled = { getComputedStyle(node: unknown, pseudo?: string): Record<string, string> };
  /** How an option is drawn: its outline (the focus), the edge inside it (the choice), and where it sits. */
  const look = (option: Locator) =>
    option.evaluate((element) => {
      const styled = (globalThis as unknown as Styled).getComputedStyle;
      const style = styled(element);
      const edge = styled(element, "::after");
      const box = element.getBoundingClientRect();
      return {
        chosen: element.getAttribute("aria-checked") === "true",
        focus: style.outlineStyle === "none" ? "none" : `${style.outlineStyle} ${style.outlineWidth}`,
        edge: edge.content === "none" ? "none" : `${edge.borderTopStyle} ${edge.borderTopWidth}`,
        x: box.left,
        width: box.width,
      };
    });

  // From the control before them, Tab goes into each group at its chosen option and out again.
  await you.getByRole("button", { name: "Add a device" }).focus();
  const groups = ["Appearance", "Language", "Keyboard shortcuts"];
  for (const [at, name] of groups.entries()) {
    const options = you.getByRole("radiogroup", { name }).getByRole("radio");
    const chosen = you.getByRole("radiogroup", { name }).getByRole("radio", { checked: true });
    const resting = await Promise.all((await options.all()).map(look));
    await owner.keyboard.press("Tab");
    await expect(chosen).toBeFocused();
    const focused = await Promise.all((await options.all()).map(look));
    const chosenAt = resting.findIndex((option) => option.chosen);
    // Focused, the 2px ring, as anywhere else; the edge inside it says it is chosen.
    expect(focused[chosenAt], name).toMatchObject({ focus: "solid 2px", edge: "solid 1px" });
    expect(resting[chosenAt], name).toMatchObject({ focus: "none", edge: "solid 1px" });
    // The other options draw neither, and nothing moves when the focus comes.
    for (const [index, option] of focused.entries()) {
      if (index !== chosenAt) expect(option, name).toMatchObject({ focus: "none", edge: "none" });
      expect({ x: option.x, width: option.width }, name).toEqual({ x: resting[index]?.x, width: resting[index]?.width });
    }
    if (at === groups.length - 1) await owner.keyboard.press("Shift+Tab");
    else await owner.keyboard.press("Tab");
    await expect(chosen).not.toBeFocused();
    expect(await look(chosen), name).toMatchObject({ focus: "none", edge: "solid 1px" });
    if (at < groups.length - 1) await owner.keyboard.press("Shift+Tab");
  }
});
