// Persona 4's icons, marks and avatars, on their review sheet (src/app/sample/specimen/
// Sheet.svelte), under `vite dev --mode fake-media` (see capture.config.ts): all 30 icons
// in every state, the TV mark, the loading screen frame by frame and the tab icon, the
// party badges in every state. Then the room with the sample's people, for the avatars
// and icons in place, and hover on the bar's yellow. Under Dark and Light the sheet shows
// the Lucide icons and the grey mark. For a Persona 4 set:
//
//   GRAEAE_CAPTURE_THEMES=persona4 GRAEAE_CAPTURE_DIR=<folder> \
//     playwright test -c scripts/capture/capture.config.ts --project marks

import { expect, test } from "@playwright/test";
import { shoot, THEMES } from "./shoot.ts";

test("Persona 4's icons, marks and avatars", async ({ page }) => {
  await page.context().addInitScript((theme) => localStorage.setItem("graeae:theme", theme), THEMES[0]!);
  await page.goto("/?sample");
  await page.waitForLoadState("networkidle");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  for (const view of ["icons", "marks", "avatars"] as const) {
    await page.evaluate(`import("/src/app/sample/specimen/show.ts").then((sheet) => sheet.showSheet("${view}"))`);
    await expect(page.locator(`[data-view="${view}"]`)).toBeVisible();
    // The real loading screen shows once its 300ms hold-back has passed.
    if (view === "marks") await expect(page.getByRole("status").first()).toBeVisible();
    await shoot(page, `persona4-${view}--sheet`);
  }

  await page.goto("/r/den?sample=busy");
  await page.waitForLoadState("networkidle");
  // The bar's people region: "Here", or "Party" under Persona 4's copy.
  await expect(page.getByRole("region", { name: /^(Here|Party)$/ })).toBeVisible();
  await shoot(page, "persona4-avatars--room");

  // Hover on the bar's own yellow: two ghost icon buttons, a watch shortcut and the bar
  // header's "Hide the bar", with its tooltip.
  await shoot(page, "persona4-icons--hover-ghost", {
    redo: (page) => page.getByRole("group", { name: "Watch" }).getByRole("button", { pressed: false }).first().hover(),
  });
  await shoot(page, "persona4-icons--hover-header", {
    redo: (page) => page.getByRole("button", { name: "Hide the bar" }).hover(),
  });
});
