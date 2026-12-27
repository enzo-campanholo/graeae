// Choosing the camera of your own live webcam (road-to-1.0 ticket 12): what the unit in the bar
// offers with one camera, two, more or a phone's, what a press does to the live share, and what
// is said when the other camera does not start. The fakes hold the cameras; that the picture sent
// follows is the loopback's to show (test/loopback). The owner is alone but for one viewer.

import { expect, test, type Browser, type BrowserContext, type BrowserContextOptions, type Page } from "@playwright/test";
import type { FakeCamera, FakeError, FakeMediaControl } from "../../src/app/lib/media/fake-control.ts";
import type { CreateInviteAnswer } from "../../src/shared/api.ts";
import { inBar, leave, PHONE, SETUP_SECRET, SIDEWAYS } from "./app.ts";

type Fake = { graeaeFakeMedia: FakeMediaControl };

const DESK: FakeCamera = { id: "id-desk", name: "Desk Cam", facing: null };
const LID: FakeCamera = { id: "id-lid", name: "Lid Cam", facing: null };
const OBS: FakeCamera = { id: "id-obs", name: "OBS Virtual Camera", facing: null };
const FRONT: FakeCamera = { id: "id-front", name: "camera2 1, facing front", facing: "front" };
const BACK: FakeCamera = { id: "id-back", name: "camera2 0, facing back", facing: "back" };
const WIDE: FakeCamera = { id: "id-wide", name: "camera2 2, facing back", facing: "back" };

const HELD = { name: "NotReadableError", message: "Could not start video source" };
const REFUSED = { name: "NotAllowedError", message: "Permission denied" };
const GONE = { name: "OverconstrainedError", message: "" };
const OTHER = { name: "TypeError", message: "no" };

const heldLine = "Another program may be using that camera. Close it, then switch again.";
const refusedLine = "graeae isn’t allowed to use that camera. Allow it in the address bar, then switch again.";
const missingLine = "That camera isn’t connected any more. Plug it in, then switch again.";
const anotherLine = "The camera you chose isn’t connected, so this is another one.";
const otherLine = "That camera didn’t start. Try again.";

const opened: BrowserContext[] = [];
test.afterEach(async () => {
  await leave(opened);
});

/** The owner in the first room, on a device with `cameras`, whose webcam preview draws a picture. */
async function ownerWith(browser: Browser, baseURL: string | undefined, cameras: FakeCamera[], { options = {}, oneCamera = false }: { options?: BrowserContextOptions; oneCamera?: boolean } = {}) {
  const context = await browser.newContext({ baseURL, ...options });
  opened.push(context);
  await context.addInitScript(
    ({ cameras, oneCamera }) => {
      const preview = `(() => {
        const canvas = document.createElement("canvas");
        canvas.getContext("2d").fillRect(0, 0, 10, 10);
        return canvas.captureStream();
      })()`;
      (globalThis as { graeaeFakeMedia?: Partial<FakeMediaControl> }).graeaeFakeMedia = { cameras, oneCamera, preview: () => (0, eval)(preview) };
    },
    { cameras, oneCamera },
  );
  const page = await context.newPage();
  await page.goto(`/setup#${SETUP_SECRET}`);
  await expect(page.getByRole("heading", { name: "First room" })).toBeVisible();
  return page;
}

const media = <Key extends "webcam" | "opened" | "offers">(page: Page, key: Key) =>
  page.evaluate((key) => (globalThis as unknown as Fake).graeaeFakeMedia[key as Key], key);
const plug = (page: Page, cameras: FakeCamera[]) => page.evaluate((cameras) => (globalThis as unknown as Fake).graeaeFakeMedia.plug(cameras), cameras);
const fails = (page: Page, error: FakeError | null) =>
  page.evaluate((error) => void ((globalThis as unknown as Fake).graeaeFakeMedia.camera = error), error);

const unit = (page: Page) => inBar(page).getByRole("figure").filter({ hasText: "Your webcam" });
const stop = (page: Page) => unit(page).getByRole("button", { name: "Stop sharing your webcam" });
const switches = (page: Page) => unit(page).getByRole("button", { name: /^Switch/ });
async function share(page: Page) {
  await inBar(page).getByRole("button", { name: "Share webcam" }).click();
  await expect(stop(page)).toBeVisible();
}

test("with one camera there is nothing to choose, and a second one plugged in brings the switch", async ({ browser, baseURL }) => {
  const page = await ownerWith(browser, baseURL, [DESK]);
  await share(page);
  await expect(switches(page)).toHaveCount(0);
  await plug(page, [DESK, LID]);
  await expect(switches(page)).toHaveAccessibleName("Switch to Lid Cam");
  await plug(page, [DESK]);
  await expect(switches(page)).toHaveCount(0);
  await expect(stop(page)).toBeVisible();
});

test("with two cameras one press takes the other, inside the share its viewer goes on watching", async ({ browser, baseURL }) => {
  const page = await ownerWith(browser, baseURL, [DESK, LID]);
  const made = await page.request.post("/api/owner/invites", { data: { name: "Camila" } });
  const { invite } = (await made.json()) as CreateInviteAnswer;
  const context = await browser.newContext({ baseURL });
  opened.push(context);
  const viewer = await context.newPage();
  await viewer.goto(`/invite/${invite.code}`);
  await viewer.getByRole("button", { name: "Join as Camila" }).click();
  await expect(page.getByRole("button", { name: /^Switch/ }), "nothing before it is live").toHaveCount(0);
  await share(page);
  await viewer.getByRole("main").getByRole("button", { name: /^Watch .*webcam$/ }).click();
  const tile = viewer.getByRole("main").getByRole("figure");
  await expect(tile).toHaveCount(1);
  await tile.evaluate((element) => element.setAttribute("data-kept", ""));
  await expect(unit(page).getByText("Camila watching")).toBeVisible();

  const offers = await media(page, "offers");
  await unit(page).getByRole("button", { name: "Switch to Lid Cam" }).click();
  await expect(unit(page).getByRole("button", { name: "Switch to Desk Cam" })).toBeVisible();
  expect(await media(page, "webcam")).toBe("id-lid");
  expect(await media(page, "offers"), "nothing is offered again").toBe(offers);
  await expect(unit(page).getByText("Camila watching")).toBeVisible();
  await expect(viewer.locator("#stage figure[data-kept]")).toHaveCount(1);

  // And back, from the keyboard, which keeps the control.
  await page.keyboard.press("Tab");
  await unit(page).getByRole("button", { name: "Switch to Desk Cam" }).focus();
  await page.keyboard.press("Enter");
  await expect(unit(page).getByRole("button", { name: "Switch to Lid Cam" })).toBeFocused();
  expect(await media(page, "webcam")).toBe("id-desk");
});

test("with three cameras they are listed by name, the live one ticked", async ({ browser, baseURL }) => {
  const page = await ownerWith(browser, baseURL, [DESK, LID, { ...OBS, name: "" }]);
  await share(page);
  await unit(page).getByRole("button", { name: "Switch camera" }).click();
  const menu = page.getByRole("menu");
  await expect(menu.getByRole("menuitemradio")).toHaveText(["Desk Cam", "Lid Cam", "Camera 3"]);
  await expect(menu.getByRole("menuitemradio", { checked: true })).toHaveText("Desk Cam");
  // A letter there goes to a name, not to the room's own keys: S would ask for a screen.
  await page.keyboard.press("s");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await menu.getByRole("menuitemradio", { name: "Lid Cam" }).click();
  await expect(menu).toHaveCount(0);
  await expect.poll(() => media(page, "webcam")).toBe("id-lid");
  await unit(page).getByRole("button", { name: "Switch camera" }).click();
  await expect(menu.getByRole("menuitemradio", { checked: true })).toHaveText("Lid Cam");
});

test("the choice is kept on the device, and one no longer there gives way until it is back, which the unit says", async ({ browser, baseURL }) => {
  const page = await ownerWith(browser, baseURL, [DESK, LID]);
  await share(page);
  expect(await media(page, "webcam")).toBe("id-desk");
  await switches(page).click();
  await expect.poll(() => media(page, "webcam")).toBe("id-lid");
  await stop(page).click();
  await expect(stop(page)).toHaveCount(0);

  await page.reload();
  await share(page);
  expect(await media(page, "webcam")).toBe("id-lid");
  await stop(page).click();
  await expect(stop(page)).toHaveCount(0);

  await plug(page, [DESK, OBS]);
  await share(page);
  expect(await media(page, "webcam")).toBe("id-desk");
  // Whoever chose a virtual camera to stay unseen is on the real one now.
  const notes = unit(page).locator("[data-notes]");
  await expect(notes).toHaveText(anotherLine);
  await notes.getByRole("button", { name: "Dismiss" }).click();
  await expect(notes).toHaveText("");
  await stop(page).click();
  await expect(stop(page)).toHaveCount(0);
  await share(page);
  await expect(notes).toHaveText(anotherLine);
  await switches(page).click();
  await expect(notes).toHaveText("");
  await switches(page).click();
  await expect.poll(() => media(page, "webcam")).toBe("id-desk");
  await stop(page).click();
  await expect(stop(page)).toHaveCount(0);
  await page.evaluate(() => localStorage.setItem("graeae:camera", "id-lid"));
  await page.reload();
  await expect(stop(page)).toHaveCount(0);

  await plug(page, [DESK, LID]);
  await share(page);
  expect(await media(page, "webcam")).toBe("id-lid");
  await expect(notes).toHaveText("");
});

test("a camera that does not start leaves the live one, and the unit says why, until dismissed or the next press", async ({ browser, baseURL }) => {
  const page = await ownerWith(browser, baseURL, [DESK, LID]);
  await share(page);
  const notes = unit(page).locator("[data-notes]");
  await expect(notes).toHaveAttribute("aria-live", "polite");
  for (const [error, text] of [[HELD, heldLine], [REFUSED, refusedLine], [GONE, missingLine], [OTHER, otherLine]] as const) {
    await fails(page, error);
    await switches(page).click();
    await expect(notes).toHaveText(text);
    expect(await media(page, "webcam")).toBe("id-desk");
    await expect(switches(page)).toHaveAccessibleName("Switch to Lid Cam");
  }
  // Closed from the keyboard, the focus goes on to Stop.
  await notes.getByRole("button", { name: "Dismiss" }).focus();
  await page.keyboard.press("Enter");
  await expect(notes).toHaveText("");
  await expect(stop(page)).toBeFocused();

  await switches(page).click();
  await expect(notes).toHaveText(otherLine);
  await fails(page, null);
  await switches(page).click();
  await expect(notes).toHaveText("");
  expect(await media(page, "webcam")).toBe("id-lid");
});

test("unplugging the camera switched to ends the share, and unplugging the one before does not", async ({ browser, baseURL }) => {
  const page = await ownerWith(browser, baseURL, [DESK, LID]);
  await share(page);
  await switches(page).click();
  await expect.poll(() => media(page, "webcam")).toBe("id-lid");
  await plug(page, [LID]);
  await expect(switches(page)).toHaveCount(0);
  await expect(stop(page)).toBeVisible();
  await plug(page, [DESK]);
  await expect(stop(page)).toHaveCount(0);
  await expect(inBar(page).getByRole("button", { name: "Share webcam" })).toBeVisible();
});

test("a phone goes between front and back, one camera at a time, and mirrors only the front", async ({ browser, baseURL }) => {
  const page = await ownerWith(browser, baseURL, [FRONT, BACK, WIDE], { options: PHONE, oneCamera: true });
  await inBar(page).getByRole("button", { name: "Share webcam" }).tap();
  await expect(stop(page)).toBeVisible();
  const mirrored = () => unit(page).locator("video").evaluate((video) => (globalThis as unknown as { getComputedStyle(of: unknown): { scale: string } }).getComputedStyle(video).scale);
  expect(await mirrored()).toBe("-1 1");

  const turn = unit(page).getByRole("button", { name: "Switch to the back camera" });
  const [box, beside] = [(await turn.boundingBox())!, (await stop(page).boundingBox())!];
  expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(44);
  expect(box.x + box.width).toBeLessThanOrEqual(beside.x);
  await turn.tap();
  await expect(unit(page).getByRole("button", { name: "Switch to the front camera" })).toBeVisible();
  // Refused while the front one was on, then opened once that was let go of.
  expect(await media(page, "opened")).toEqual(["id-front", "id-back", "id-back"]);
  expect(await media(page, "webcam")).toBe("id-back");
  expect(await mirrored()).toBe("none");

  // The back one again next time, whatever its id is by then.
  await stop(page).tap();
  await expect(stop(page)).toHaveCount(0);
  await plug(page, [FRONT, { ...BACK, id: "id-back-anew" }]);
  await inBar(page).getByRole("button", { name: "Share webcam" }).tap();
  await expect(unit(page).getByRole("button", { name: "Switch to the front camera" })).toBeVisible();
  expect(await media(page, "webcam")).toBe("id-back-anew");
});

test("on a phone whose other camera fails, the one let go of is taken back; with none left the share ends and the bar says so", async ({ browser, baseURL }) => {
  const page = await ownerWith(browser, baseURL, [FRONT, { ...BACK, fails: HELD }], { options: PHONE, oneCamera: true });
  await inBar(page).getByRole("button", { name: "Share webcam" }).tap();
  const turn = unit(page).getByRole("button", { name: "Switch to the back camera" });
  // Held sideways the bar's foot scrolls, and the line comes into view by itself.
  await page.setViewportSize(SIDEWAYS);
  await turn.tap();
  await expect(unit(page).getByText(heldLine)).toBeInViewport({ ratio: 1 });
  expect(await media(page, "opened")).toEqual(["id-front", "id-back", "id-back", "id-front"]);
  expect(await media(page, "webcam")).toBe("id-front");

  await page.evaluate((fails) => {
    const fake = (globalThis as unknown as Fake).graeaeFakeMedia;
    fake.cameras = fake.cameras.map((camera) => ({ ...camera, fails }));
  }, HELD);
  await turn.tap();
  await expect(unit(page)).toHaveCount(0);
  await expect(inBar(page).getByText("Another program may be using your camera. Close it, then share again.")).toBeVisible();
  await expect(inBar(page).getByRole("button", { name: "Share webcam" })).toBeVisible();
});
