// A share that did not start, and one now sent from another device: the line that says so, where
// its button was pressed, and what a screen reader hears of it. The fakes fail a capture with the
// errors Chromium does. The owner alone is in the room, in one tab or two.

import { expect, test, type BrowserContext, type Page } from "@playwright/test";
import type { FakeError, FakeMediaControl } from "../../src/app/lib/media/fake-control.ts";
import { inBar, leave, PHONE, SETUP_SECRET } from "./app.ts";

type Fake = { graeaeFakeMedia: FakeMediaControl };

const REFUSED = { name: "NotAllowedError", message: "Permission denied" };
const MISSING = { name: "NotFoundError", message: "Requested device not found" };
const HELD = { name: "NotReadableError", message: "Could not start video source" };
const BY_SYSTEM = { name: "NotAllowedError", message: "Permission denied by system" };
const OTHER = { name: "AbortError", message: "Timeout starting video source" };

const refusedLine = "graeae isn’t allowed to use your camera. Allow it in the address bar, then share again.";
const missingLine = "No camera found. Plug one in, then share again.";
const heldLine = "Another program may be using your camera. Close it, then share again.";
const todaysLine = "Your webcam share didn’t start. Try again.";
const handedOver = "Now sharing from your other device.";

const opened: BrowserContext[] = [];
test.afterEach(async () => {
  await leave(opened);
});

const cameraFails = (page: Page, error: FakeError | null) =>
  page.evaluate((error) => void ((globalThis as unknown as Fake).graeaeFakeMedia.camera = error), error);
const pickerFails = (page: Page, error: FakeError) =>
  page.evaluate((error) => void ((globalThis as unknown as Fake).graeaeFakeMedia.picker = error), error);

const stageOf = (page: Page) => page.getByRole("main", { name: "Stage" });
/** The line itself, not what a screen reader is told of it. */
const line = (page: Page, text: string) => page.locator("p:not([role=status] *):not([role=status])").filter({ hasText: text });

/** The owner in the room, with everything the page's live regions say from now on kept, each time it changes. */
async function ownerInRoom(open: () => Promise<Page>) {
  const page = await open();
  await page.goto(`/setup#${SETUP_SECRET}`);
  await expect(page.getByRole("heading", { name: "First room" })).toBeVisible();
  await page.evaluate(`(() => {
    window.__heard = [];
    const last = new Map();
    const read = () => {
      for (const region of document.querySelectorAll("[role=status], [role=alert], [aria-live]")) {
        const text = region.textContent.trim();
        if (last.get(region) !== text && text) window.__heard.push(text);
        last.set(region, text);
      }
    };
    read();
    window.__heard = [];
    new MutationObserver(read).observe(document.body, { subtree: true, childList: true, characterData: true });
  })()`);
  /** How many times a screen reader has been told a text holding `text`. */
  const heard = (text: string) => page.evaluate<number>(`window.__heard.filter((one) => one.includes(${JSON.stringify(text)})).length`);
  return { page, heard };
}

test("a refused, a missing and a held camera each have their own line in the bar, heard once, and anything else keeps today's", async ({ browser, baseURL }) => {
  const context = await browser.newContext({ baseURL });
  opened.push(context);
  const { page, heard } = await ownerInRoom(() => context.newPage());
  const share = inBar(page).getByRole("button", { name: "Share webcam" });
  let before: string | null = null;
  for (const [error, text] of [[REFUSED, refusedLine], [MISSING, missingLine], [HELD, heldLine], [OTHER, todaysLine]] as const) {
    await cameraFails(page, error);
    await share.click();
    await expect(inBar(page).getByText(text)).toBeVisible();
    if (before) await expect(line(page, before)).toHaveCount(0);
    await expect.poll(() => heard(text)).toBe(1);
    before = text;
  }
  // The same reason a second time is heard again: a press that changed nothing on screen would seem lost.
  await share.click();
  await expect.poll(() => heard(todaysLine)).toBe(2);
  // Mended, it shares, and the line goes.
  await cameraFails(page, null);
  await share.click();
  await expect(page.getByRole("button", { name: "Stop sharing your webcam" })).toBeVisible();
  await expect(line(page, todaysLine)).toHaveCount(0);
});

test("the system refusing a screen is said, and a closed picker still is not", async ({ browser, baseURL }) => {
  const context = await browser.newContext({ baseURL });
  opened.push(context);
  const { page, heard } = await ownerInRoom(() => context.newPage());
  await page.evaluate(`localStorage.setItem("graeae:screen-notice", "seen")`);
  const share = inBar(page).getByRole("button", { name: "Share screen" });
  await pickerFails(page, REFUSED);
  await share.click();
  await expect.poll(() => page.evaluate(() => (globalThis as unknown as Fake).graeaeFakeMedia.asked.length)).toBe(1);
  await page.waitForTimeout(300);
  await expect(share).toBeEnabled();
  expect(await heard("system")).toBe(0);
  await pickerFails(page, BY_SYSTEM);
  await share.click();
  await expect(inBar(page).getByText("Your system doesn’t let this browser capture the screen. Allow it in the system settings, then share again.")).toBeVisible();
  await expect.poll(() => heard("Your system")).toBe(1);
});

test("beside the folded rail a failed share is said, stays through a fold without being heard again, and can be dismissed", async ({ browser, baseURL }) => {
  const context = await browser.newContext({ baseURL });
  opened.push(context);
  const { page, heard } = await ownerInRoom(() => context.newPage());
  await page.getByRole("button", { name: "Hide the bar" }).click();
  await cameraFails(page, REFUSED);
  await inBar(page).getByRole("button", { name: "Share webcam" }).focus();
  await page.keyboard.press("Enter");
  const note = inBar(page).getByText(refusedLine);
  await expect(note).toBeVisible();
  await expect(note).toBeInViewport({ ratio: 1 });
  await expect.poll(() => heard(refusedLine)).toBe(1);
  await page.getByRole("button", { name: "Show the bar" }).click();
  await expect(note).toBeVisible();
  await page.getByRole("button", { name: "Hide the bar" }).click();
  await expect(note).toBeVisible();
  await page.waitForTimeout(300);
  expect(await heard(refusedLine)).toBe(1);

  // The tooltips open beside the rail too, and none lies over it: not the pressed button's, under the pointer.
  for (const name of ["Share screen", "Share webcam", "You"]) {
    await inBar(page).getByRole("button", { name, exact: true }).hover();
    const tip = page.locator('[data-slot="tooltip-content"]');
    await expect(tip).toHaveText(new RegExp(`^${name}`));
    const [over, under] = [(await tip.boundingBox())!, (await inBar(page).locator("div:has(> button[aria-label=Dismiss])").boundingBox())!];
    expect(over.y >= under.y + under.height || over.y + over.height <= under.y, `${name}’s tooltip lies over the note`).toBe(true);
  }

  // Closed from the keyboard, the focus goes to the button that shares again.
  await inBar(page).getByRole("button", { name: "Dismiss" }).focus();
  await page.keyboard.press("Enter");
  await expect(note).toHaveCount(0);
  await expect(inBar(page).getByRole("button", { name: "Share webcam" })).toBeFocused();
});

test("a failure of a press on the empty stage is said under its choices, moving none, and goes to the bar once the stage offers no sharing", async ({ browser, baseURL }) => {
  const context = await browser.newContext({ baseURL });
  opened.push(context);
  const { page, heard } = await ownerInRoom(() => context.newPage());
  const stage = stageOf(page);
  const choice = stage.getByRole("button", { name: "Share webcam" });
  await cameraFails(page, HELD);
  // The font's own widths move the choices by a fraction of a pixel as it comes in.
  await page.evaluate("document.fonts.ready.then(() => undefined)");
  const was = await choice.boundingBox();
  await choice.click();
  await expect(stage.getByText(heldLine)).toBeVisible();
  await expect(inBar(page).getByText(heldLine)).toHaveCount(0);
  expect(await choice.boundingBox()).toEqual(was);
  await expect.poll(() => heard(heldLine)).toBe(1);

  // Pressed in the bar, it is said in the bar.
  await inBar(page).getByRole("button", { name: "Share webcam" }).click();
  await expect(inBar(page).getByText(heldLine)).toBeVisible();
  await expect(stage.getByText(heldLine)).toHaveCount(0);
});

test("\"Now sharing from your other device\" shows beside the rail and is heard once", async ({ browser, baseURL }) => {
  const context = await browser.newContext({ baseURL });
  opened.push(context);
  const { page, heard } = await ownerInRoom(() => context.newPage());
  await page.getByRole("button", { name: "Hide the bar" }).click();
  await inBar(page).getByRole("button", { name: "Share webcam" }).click();
  await expect(inBar(page).getByRole("button", { name: "Webcam live" })).toBeVisible();
  const other = await context.newPage();
  await other.goto(page.url());
  await other.getByRole("button", { name: "Show the bar" }).click();
  await inBar(other).getByRole("button", { name: "Share webcam" }).click();
  await other.getByRole("dialog", { name: "Your webcam is already live" }).getByRole("button", { name: "Share from here" }).click();
  await expect(inBar(page).getByText(handedOver)).toBeVisible();
  await expect.poll(() => heard(handedOver)).toBe(1);
  await inBar(page).getByRole("button", { name: "Dismiss" }).click();
  await expect(line(page, handedOver)).toHaveCount(0);
});

test("on a phone each is said by the button pressed, in the bar or under the stage's choices", async ({ browser, baseURL }) => {
  const context = await browser.newContext({ baseURL, ...PHONE });
  opened.push(context);
  const { page } = await ownerInRoom(() => context.newPage());
  await cameraFails(page, REFUSED);
  await stageOf(page).getByRole("button", { name: "Share webcam" }).tap();
  await expect(stageOf(page).getByText(refusedLine)).toBeInViewport({ ratio: 1 });
  await inBar(page).getByRole("button", { name: "Share webcam" }).tap();
  await expect(inBar(page).getByText(refusedLine)).toBeInViewport({ ratio: 1 });
  await expect(stageOf(page).getByText(refusedLine)).toHaveCount(0);
});
