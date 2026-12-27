// The first setup of an instance: it has no owner until the last journey here, so these run
// before every other journey (`playwright.config.ts`), in this order.

import { expect, test, type Page } from "@playwright/test";
import { SETUP_SECRET } from "./app.ts";

test.describe.configure({ mode: "serial" });

const fieldOf = (page: Page) => page.getByLabel("Setup secret");
const setUp = (page: Page) => page.getByRole("button", { name: "Set up" });

for (const address of ["/", "/r/a-room", "/owner/people", "/invite/not-a-real-invite", "/setup"]) {
  test(`with no owner yet, ${address} asks for the setup secret`, async ({ page }) => {
    await page.goto(address);

    await expect(page).toHaveURL(/\/setup$/);
    await expect(page.getByRole("heading", { name: "Set up graeae" })).toBeVisible();
    await expect(page).toHaveTitle("Setup · graeae");
    await expect(fieldOf(page)).toBeVisible();
  });
}

test("a wrong setup secret says so and keeps the field, typed or in the address", async ({ page }) => {
  await page.goto("/");
  await setUp(page).click();
  await expect(page.getByText("Paste the setup secret.", { exact: true })).toBeVisible();
  await expect(fieldOf(page)).toBeFocused();

  await fieldOf(page).fill(`${SETUP_SECRET}x`);
  await expect(page.getByText("Paste the setup secret.", { exact: true })).toHaveCount(0);
  await setUp(page).click();
  const wrong = "That’s not the setup secret. Copy it again from where you keep it.";
  await expect(fieldOf(page)).toHaveAccessibleDescription(wrong);
  await expect(fieldOf(page)).toHaveValue(`${SETUP_SECRET}x`);
  await expect(fieldOf(page)).toBeFocused();

  await page.goto("about:blank");
  await page.goto(`/setup#${SETUP_SECRET}x`);
  await expect(fieldOf(page)).toHaveAccessibleDescription(wrong);
  await expect(page).toHaveURL(/\/setup$/);
});

test("an instance whose own setup secret is missing or short says so, and where to change it", async ({ page }) => {
  // This instance's secret is a good one, so the answer of one with a short secret stands in.
  await page.route("**/api/setup", (route) => route.fulfill({ json: { problem: "unusable" } }));
  await page.goto("/");
  await fieldOf(page).fill("short");
  await setUp(page).click();

  await expect(page.getByRole("alert")).toContainText("SETUP_SECRET is missing or shorter than 32\u00A0characters");
  await expect(page.getByRole("alert")).toContainText("Settings › Variables and Secrets, press Rotate");
  // The names stay as they are when a browser translates the page.
  await expect(page.getByRole("alert").locator("[translate=no]")).toHaveText(["SETUP_SECRET", ".secrets"]);
  await expect(fieldOf(page)).toBeVisible();
});

test("a setup that gets no answer can be tried again", async ({ page }) => {
  await page.route("**/api/setup", (route) => route.abort());
  await page.goto(`/setup#${SETUP_SECRET}`);

  await expect(page.getByRole("alert")).toHaveText("Couldn’t reach graeae. Check your connection and try again.");
  await expect(setUp(page)).toBeEnabled();
});

test.describe("in Brazilian Portuguese", () => {
  test.use({ locale: "pt-BR" });

  test("the setup page asks for the setup secret and says when it is wrong", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { name: "Configurar o graeae" })).toBeVisible();
    await page.getByLabel("Segredo de configuração").fill("errado");
    await page.getByRole("button", { name: "Configurar" }).click();
    await expect(page.getByText("Esse não é o segredo de configuração. Copie de novo de onde você guardou.")).toBeVisible();
  });
});

test("pasting the setup secret, spaces and all, lands in the first room, under the name typed", async ({ page }) => {
  const addresses: string[] = [];
  page.on("request", (request) => addresses.push(request.url()));
  await page.goto("/");
  await fieldOf(page).fill(` ${SETUP_SECRET} `);
  const name = page.getByRole("textbox", { name: "Display name" });
  await expect(name).toHaveAccessibleDescription("The name everyone in your rooms sees. Left empty, it’s “Owner”.");
  await name.fill("Nora");
  await name.press("Enter");

  await expect(page).toHaveURL(/\/r\/[a-z0-9]+$/);
  await expect(page.getByRole("heading", { name: "First room" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Owner page" })).toBeVisible();
  await expect(page.getByRole("region", { name: "Here" }).getByRole("link", { name: /Nora/ })).toBeVisible();
  // The journeys after this one know the owner by the name of one who left the field empty.
  expect((await page.request.post("/api/me/name", { data: { name: "Owner" } })).status()).toBe(200);
  expect(addresses.filter((address) => address.includes(SETUP_SECRET))).toEqual([]);

  // Setup is over: a browser the instance does not know is told nothing any more.
  const stranger = await page.context().browser()!.newContext();
  const other = await stranger.newPage();
  await other.goto(new URL("/setup", page.url()).href);
  await expect(other.getByRole("heading", { name: "Nothing here" })).toBeVisible();
  await stranger.close();
});
