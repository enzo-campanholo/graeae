// Which release an instance runs, at the foot of the owner page's navigation, and the way to
// see whether there is a newer one. graeae itself asks GitHub nothing: only the press does.

import { expect, test, type BrowserContext } from "@playwright/test";
import { leave, PHONE, SETUP_SECRET, SIDEWAYS } from "./app.ts";

const RELEASES = "https://github.com/enzo-campanholo/graeae/releases";

const opened: BrowserContext[] = [];

test.afterEach(async () => {
  await leave(opened);
});

for (const [where, options] of [
  ["on a desktop", {}],
  ["on a phone", PHONE],
  ["on a phone held sideways", { ...PHONE, viewport: SIDEWAYS }],
] as const) {
  test(`the owner page names the release it runs, linked to graeae's releases, ${where}`, async ({ browser, baseURL }) => {
    const context = await browser.newContext({ baseURL, ...options });
    opened.push(context);
    // GitHub's part is played here, so the test calls nobody.
    const asked: { url: string; referer: string | undefined }[] = [];
    await context.route("https://github.com/**", async (route) => {
      asked.push({ url: route.request().url(), referer: (await route.request().allHeaders()).referer });
      await route.fulfill({ contentType: "text/html", body: "<title>Releases</title>" });
    });
    const owner = await context.newPage();
    await owner.goto(`/setup#${SETUP_SECRET}`);
    await expect(owner.getByRole("heading", { name: "First room" })).toBeVisible();
    await owner.goto("/owner/people");

    // The stamp of the build under test: a release's tag, with what follows it between releases.
    const release = owner.getByRole("dialog", { name: "Owner" }).getByRole("link", { name: /^(v\d+\.\d+\.\d+|[0-9a-f]{7,})\S*, graeae’s releases on GitHub$/ });
    // On a window too short for the navigation, it scrolls to the end under the pointer.
    await owner.getByRole("navigation", { name: "Owner page" }).getByRole("link", { name: "Rooms" }).hover();
    if (where.endsWith("sideways")) await owner.mouse.wheel(0, 400);
    await expect(release).toBeInViewport({ ratio: 1 });
    expect(asked).toEqual([]);

    const tab = context.waitForEvent("page");
    await release.click();
    const releases = await tab;
    await expect(releases).toHaveTitle("Releases");
    expect(asked).toEqual([{ url: RELEASES, referer: undefined }]);
    expect(await releases.evaluate("window.opener")).toBeNull();
    await expect(owner).toHaveURL(/\/owner\/people$/);
  });
}
