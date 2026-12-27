import { expect, test, type Browser, type BrowserContext, type Locator, type Page } from "@playwright/test";
import { GIGABYTE, type CreateInviteAnswer, type UsageAnswer } from "../../src/shared/api.ts";
import type { FakeMediaControl } from "../../src/app/lib/media/fake-control.ts";
import { boardCovers, endRun, inBar, leave, SETUP_SECRET } from "./app.ts";

// The usage budget: the owner's warning strip at 80%, everyone's at 95%, the stopped
// stage at the limit, and the confirm that raises the budget again. The media is fake: the
// journey says what the owner's watching tab has received. Journeys share one instance, so
// the budget is set just above what earlier journeys used, and put back to 1,000 GB at the
// end. Member Rui is this file's alone.

const opened: BrowserContext[] = [];

test.afterEach(async () => {
  await leave(opened);
});

async function newBrowser(browser: Browser, baseURL: string | undefined): Promise<BrowserContext> {
  const context = await browser.newContext({ baseURL });
  // Its tabs report every 5 seconds, not once a minute, so the journey need not wait for them.
  await context.addInitScript(() => {
    (globalThis as { graeaeFakeMedia?: Partial<FakeMediaControl> }).graeaeFakeMedia = { reportEvery: 5_000 };
  });
  opened.push(context);
  return context;
}

/** Says what `page`'s media connection has received since it opened. */
async function received(page: Page, bytes: number) {
  await page.evaluate((bytes) => {
    (globalThis as unknown as { graeaeFakeMedia: FakeMediaControl }).graeaeFakeMedia.bytes = bytes;
  }, bytes);
}

/** One of the watch shortcuts, over the people in the bar. */
const shortcut = (page: Page, what: "webcams" | "everything" | "nothing") =>
  page
    .getByRole("group", { name: "Watch" })
    .getByRole("button", { name: { webcams: "Watch every webcam", everything: "Watch everything", nothing: "Watch nothing" }[what] });

async function screenshot(page: Page, name: string) {
  if (!process.env.GRAEAE_SCREENSHOTS) return;
  for (const colorScheme of ["dark", "light"] as const) {
    await page.evaluate(`document.documentElement.classList.toggle("dark", ${colorScheme === "dark"})`);
    // Past the colours' 150ms transitions and the strip's arrival.
    await page.waitForTimeout(400);
    await page.screenshot({ path: `${process.env.GRAEAE_SCREENSHOTS}/${name}-${colorScheme}.png` });
  }
  await page.evaluate(`document.documentElement.classList.toggle("dark", true)`);
}

test("the warnings, the stop at the usage budget, and the confirm that raises it", async ({ browser, baseURL }) => {
  test.setTimeout(120_000);
  const ownerContext = await newBrowser(browser, baseURL);
  const owner = await ownerContext.newPage();
  await owner.goto(`/setup#${SETUP_SECRET}`);
  await expect(owner.getByRole("heading", { name: "First room" })).toBeVisible();
  const made = await ownerContext.request.post("/api/owner/invites", { data: { name: "Rui" } });
  expect(made.status(), "the invite was refused").toBe(200);
  const { invite } = (await made.json()) as CreateInviteAnswer;
  const rui = await (await newBrowser(browser, baseURL)).newPage();
  await rui.goto(`/invite/${invite.code}`);
  await rui.getByRole("button", { name: "Join as Rui" }).click();
  await expect(rui).toHaveURL(owner.url());
  await inBar(rui).getByRole("button", { name: "Share webcam" }).click();
  await expect(inBar(rui).getByRole("button", { name: "Stop sharing your webcam" })).toBeVisible();

  const ownerStage = owner.getByRole("main", { name: "Stage" });
  const ruiStage = rui.getByRole("main", { name: "Stage" });
  const watchRui = owner.getByRole("region", { name: "Here" }).getByRole("button", { name: "Watch Rui’s webcam" });
  const picture = ownerStage.getByRole("img", { name: "Rui’s webcam, with no picture" });
  await watchRui.click();
  await expect(picture).toBeVisible();

  // The budget, set just above what earlier journeys used: lowering it asks nothing.
  const admin = await ownerContext.newPage();
  await admin.goto("/owner/usage");
  const before = ((await (await ownerContext.request.get("/api/owner/usage")).json()) as UsageAnswer).used;
  const budget = Math.ceil(before / GIGABYTE) + 10;
  const form = admin.getByRole("form", { name: "Usage budget" });
  const field = form.getByRole("spinbutton", { name: "GB a month" });
  try {
    await expect(field).toHaveValue("1000");
    await expect(form.getByText("$0.00 a month")).toBeVisible();
    await field.fill(String(budget));
    await form.getByRole("button", { name: "Save" }).click();
    await expect(admin.getByRole("region", { name: "This month" }).getByLabel("Usage budget")).toHaveText(
      `${budget.toLocaleString("en")} GB`,
    );
    await expect(admin.getByRole("alertdialog")).toHaveCount(0);

    /** Has the owner's watching tab take the month to `share` of the budget, with no margin on top. */
    const reach = (share: number) => received(owner, Math.ceil(budget * share * GIGABYTE - before));

    // 80%: the owner's strip, with the way to Usage; Rui hears nothing.
    await reach(0.82);
    const ownerStrip = ownerStage.getByRole("status").filter({ hasText: "usage budget" });
    await expect(ownerStrip).toHaveText(/Usage is past 80% of this month’s usage budget\./, { timeout: 15_000 });
    await expect(ownerStrip.getByRole("link", { name: "Usage" })).toHaveAttribute("href", "/owner/usage");
    // It opens Usage over the room, as the gear opens the owner page, so the owner's
    // shares and watching carry on under it.
    await ownerStrip.getByRole("link", { name: "Usage" }).click();
    await expect(owner.getByRole("dialog", { name: "Owner" }).getByRole("heading", { name: "Usage", level: 1 })).toBeVisible();
    await owner.keyboard.press("Escape");
    await expect(owner.getByRole("dialog", { name: "Owner" })).toHaveCount(0);
    await expect(rui.getByText(/usage/i)).toHaveCount(0);
    await expect(picture).toBeVisible();
    await screenshot(owner, "budget-80");

    // 95%: everyone's strip, which says what happens at the limit.
    await reach(0.96);
    const ruiStrip = ruiStage.getByRole("status").filter({ hasText: "usage budget" });
    await expect(ruiStrip).toHaveText(
      /Usage is past 95% of this month’s usage budget\. Watching stops for everyone when it runs out\./,
      { timeout: 15_000 },
    );
    await expect(ruiStrip.getByRole("link")).toHaveCount(0);
    await expect(ownerStrip).toHaveText(/past 95%/);
    await expect(picture).toBeVisible();
    await screenshot(rui, "budget-95");

    // Over a finished run of the dino game, the strip never lies over the leaderboard, which gives
    // up lines to it, then all of them.
    const size = rui.viewportSize()!;
    await ruiStage.getByRole("button", { name: "Surprise me" }).click();
    await endRun(rui, 77);
    const board = ruiStage.getByRole("region", { name: "Leaderboard" });
    await expect(board).toBeVisible();
    for (const height of [720, 640, 580, 520]) {
      await rui.setViewportSize({ width: 1280, height });
      await expect(async () => expect(await boardCovers(rui), `at 1280x${height}`).toEqual([])).toPass({ timeout: 3_000 });
    }
    await rui.setViewportSize({ width: 1280, height: 440 });
    await expect(board).toHaveCount(0);
    await rui.setViewportSize(size);
    await rui.keyboard.press("Escape");

    // The limit: the watching stops, the stage says why, and Rui's share stays live.
    await reach(1.02);
    await expect(ownerStage.getByText("This month’s usage budget is used up.")).toBeVisible({ timeout: 15_000 });
    // With the day watching comes back, the one Usage gives for the reset.
    const { until } = (await (await ownerContext.request.get("/api/owner/usage")).json()) as UsageAnswer;
    const back = new Date(until).toLocaleDateString("en-GB", { day: "numeric", month: "long", timeZone: "UTC" });
    const ownerLine = `Watching comes back on ${back}, or as soon as you raise the budget. Shares stay live.`;
    const memberLine = `Watching comes back on ${back}, or as soon as the owner raises the budget. Shares stay live.`;
    // As it happens, it is said too: the empty stage is not a region.
    await expect(
      owner.getByRole("status").filter({ hasText: `This month’s usage budget is used up. ${ownerLine}` }),
    ).toHaveCount(1);
    await expect(picture).toHaveCount(0);
    await expect(ownerStage.getByText(ownerLine)).toBeVisible();
    await expect(ownerStage.getByRole("link", { name: "Raise it in Usage" })).toHaveAttribute("href", "/owner/usage");
    await ownerStage.getByRole("link", { name: "Raise it in Usage" }).click();
    await expect(owner.getByRole("dialog", { name: "Owner" }).getByRole("heading", { name: "Usage", level: 1 })).toBeVisible();
    await owner.getByRole("dialog", { name: "Owner" }).getByRole("button", { name: "Close" }).click();
    await expect(owner.getByRole("dialog", { name: "Owner" })).toHaveCount(0);
    await expect(ruiStage.getByText("This month’s usage budget is used up.")).toBeVisible();
    await expect(ruiStage.getByText(memberLine)).toBeVisible();
    // The icons and shortcuts of the bar are off and look it, none lit; the focus still reaches one.
    const watches = [watchRui, ...(["webcams", "everything", "nothing"] as const).map((what) => shortcut(owner, what))];
    const looks = (button: Locator) => button.locator("svg").evaluate((icon) => (globalThis as unknown as { getComputedStyle: (element: unknown) => { opacity: string } }).getComputedStyle(icon).opacity);
    for (const button of watches) {
      await expect(button).toHaveAttribute("aria-disabled", "true");
      await expect(button).toHaveAttribute("aria-pressed", "false");
      expect(await looks(button)).toBe("0.4");
    }
    await watchRui.focus();
    await expect(watchRui).toBeFocused();
    await expect(ownerStage.getByRole("status").filter({ hasText: "usage budget" })).toHaveCount(0);
    await expect(inBar(rui).getByRole("button", { name: "Stop sharing your webcam" })).toBeVisible();
    // A new watch is refused: the stage stays as it is, with not even a moment of the
    // share on its way, nor the icon lit.
    const flashed = await owner.evaluate(`(async () => {
      document.querySelector('[aria-label="Watch Rui’s webcam"]').click();
      await new Promise((resolve) => setTimeout(resolve, 0));
      return !!document.querySelector('[aria-label="Rui’s webcam, connecting"], [aria-label="Stop watching Rui’s webcam"]');
    })()`);
    expect(flashed, "the refused watch showed on the stage").toBe(false);
    await owner.waitForTimeout(1_000);
    await expect(picture).toHaveCount(0);
    await screenshot(owner, "budget-used-up");
    await screenshot(rui, "budget-used-up-member");

    // Raising it takes one confirm that names the most it can add; Cancel changes nothing.
    await admin.reload();
    await field.fill("2000");
    await expect(form.getByText("Up to $50.00 a month")).toBeVisible();
    await form.getByRole("button", { name: "Save" }).click();
    const confirm = admin.getByRole("alertdialog", { name: "Raise the usage budget to 2,000 GB?" });
    await expect(confirm).toBeVisible();
    await expect(confirm).toContainText("This can add up to $50.00 a month to your Cloudflare bill.");
    await screenshot(admin, "budget-confirm");
    await confirm.getByRole("button", { name: "Cancel" }).click();
    await expect(confirm).toHaveCount(0);
    await expect(admin.getByRole("region", { name: "This month" }).getByLabel("Usage budget")).toHaveText(
      `${budget.toLocaleString("en")} GB`,
    );
    await form.getByRole("button", { name: "Save" }).click();
    await admin.getByRole("alertdialog").getByRole("button", { name: "Raise to 2,000 GB" }).click();
    await expect(admin.getByRole("alertdialog")).toHaveCount(0);
    await expect(admin.getByRole("region", { name: "This month" }).getByLabel("Usage budget")).toHaveText("2,000 GB");
    await screenshot(admin, "budget-usage");

    // Watching is allowed again at once.
    await expect(ownerStage.getByText("This month’s usage budget is used up.")).toHaveCount(0);
    for (const button of watches) {
      await expect(button).not.toHaveAttribute("aria-disabled");
      expect(await looks(button)).toBe("1");
    }
    await expect(ruiStage.getByText("This month’s usage budget is used up.")).toHaveCount(0);
    await watchRui.click();
    await expect(picture).toBeVisible();

    // Setting it below what is used says so before it is saved, and stops watching at once.
    // At 2,000 GB the month is under both warnings, so this goes straight from no warning to
    // used up, and that is said as well, to Rui in a member's words.
    await expect(rui.getByRole("status").filter({ hasText: "usage budget" })).toHaveCount(0);
    await field.fill(String(budget - 5));
    await expect(form.getByRole("status")).toHaveText(/Members have already used that much\. Saving it stops watching\s+for everyone\./);
    await form.getByRole("button", { name: "Save" }).click();
    await expect(ownerStage.getByText("This month’s usage budget is used up.")).toBeVisible({ timeout: 10_000 });
    await expect(
      rui.getByRole("status").filter({
        hasText: `This month’s usage budget is used up. ${memberLine}`,
      }),
    ).toHaveCount(1);
    await expect(picture).toHaveCount(0);
  } finally {
    // Back to 1,000 GB for the journeys after this one.
    await ownerContext.request.put("/api/owner/usage/budget", { data: { gigabytes: 1_000 } });
  }
  await expect(ownerStage.getByText("This month’s usage budget is used up.")).toHaveCount(0);
  await expect(ownerStage.getByRole("status").filter({ hasText: "usage budget" })).toHaveCount(0);
});
