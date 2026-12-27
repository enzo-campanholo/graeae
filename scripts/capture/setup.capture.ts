// The setup page, on an instance with no owner yet and then as the owner's browser with
// media values to fix, then the owner page on a phone and "nothing here", in both languages.
// See capture.config.ts.

import { expect, test, type Page } from "@playwright/test";
import type { MediaCheckAnswer } from "../../src/shared/api.ts";
import { SETUP_SECRET } from "../../test/browser/app.ts";
import { PHONE_SIZES, shoot } from "./shoot.ts";

const LANGUAGES = [
  { locale: "en-US", suffix: "", field: "Setup secret", submit: "Set up", again: "Check again", refused: "Nothing here" },
  { locale: "pt-BR", suffix: "-pt-BR", field: "Segredo de configuração", submit: "Configurar", again: "Verificar de novo", refused: "Nada por aqui" },
] as const;

/** Has every check of the media values answer `found`: this instance runs on the fakes, which refuse nothing. */
async function checksFind(page: Page, found: MediaCheckAnswer) {
  await page.unroute("**/api/owner/media-check");
  await page.route("**/api/owner/media-check", (route) => route.fulfill({ json: found }));
}

for (const { locale, suffix, field, submit } of LANGUAGES) {
  test(`setup with no owner, ${locale}`, async ({ browser, baseURL }) => {
    const page = await (await browser.newContext({ baseURL, locale })).newPage();
    await page.goto("/");
    await expect(page.getByLabel(field)).toBeVisible();
    await shoot(page, `setup--no-owner${suffix}`);
    await shoot(page, `setup--phone${suffix}`, { sizes: PHONE_SIZES });

    await page.getByLabel(field).fill(`${SETUP_SECRET}x`);
    await page.getByRole("button", { name: submit }).click();
    await expect(page.getByLabel(field)).toHaveAttribute("aria-invalid", "true");
    await shoot(page, `setup--wrong-secret${suffix}`);

    // As an instance whose own secret is missing or short answers.
    await page.route("**/api/setup", (route) => route.fulfill({ json: { problem: "unusable" } }));
    await page.getByRole("button", { name: submit }).click();
    await expect(page.getByRole("alert")).toContainText("SETUP_SECRET");
    await shoot(page, `setup--secret-unusable${suffix}`);
    await page.context().close();
  });
}

for (const { locale, suffix, again } of LANGUAGES) {
  test(`setup with media values to fix, ${locale}`, async ({ browser, baseURL }) => {
    const page = await (await browser.newContext({ baseURL, locale })).newPage();
    await checksFind(page, { missing: [], refused: ["media server"] });
    await page.goto(`/setup#${SETUP_SECRET}`);
    const button = page.getByRole("button", { name: again });
    await expect(button).toBeVisible();
    await shoot(page, `setup--media-refused${suffix}`);

    await checksFind(page, { missing: ["TURN_KEY_ID", "TURN_KEY_TOKEN"], refused: ["media server"] });
    await button.click();
    await expect(page.getByRole("alert")).not.toBeEmpty();
    await shoot(page, `setup--media-refused-and-missing${suffix}`);
    await page.context().close();
  });
}

// The address holds no invite: what a member who opens their used one sees too.
for (const { locale, suffix, refused } of LANGUAGES) {
  test(`nothing here, ${locale}`, async ({ browser, baseURL }) => {
    const page = await (await browser.newContext({ baseURL, locale })).newPage();
    await page.goto("/invite/not-a-real-invite");
    await expect(page.getByRole("heading", { name: refused })).toBeVisible();
    await shoot(page, `nothing-here--invite${suffix}`);
    await shoot(page, `nothing-here--phone${suffix}`, { sizes: PHONE_SIZES });
    await page.context().close();
  });
}

for (const { locale, suffix } of LANGUAGES) {
  test(`the owner page, on a phone too, ${locale}`, async ({ browser, baseURL }) => {
    const page = await (await browser.newContext({ baseURL, locale })).newPage();
    await page.goto(`/setup#${SETUP_SECRET}`);
    await expect(page).toHaveURL(/\/r\//);
    await page.goto("/owner/invites");
    await expect(page.getByRole("dialog").getByRole("heading", { level: 1 })).toBeVisible();
    await shoot(page, `owner--foot${suffix}`);
    await shoot(page, `owner--phone${suffix}`, {
      sizes: PHONE_SIZES,
      redo: (page) => page.evaluate("document.querySelector('[role=dialog] aside').scrollTo(0, 1000)"),
    });
    await page.context().close();
  });
}
