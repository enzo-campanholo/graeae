// Setup on an instance that has its owner: the way back in, and the check of the media
// values. The first setup of all is in `first-setup.spec.ts`.

import { expect, test, type Page } from "@playwright/test";
import type { MediaCheckAnswer } from "../../src/shared/api.ts";
import { SETUP_SECRET } from "./app.ts";

test("the setup secret makes this browser the owner's, landing in the first room", async ({ page }) => {
  const addresses: string[] = [];
  const bodies: string[] = [];
  page.on("request", (request) => {
    // What a request's address carries to the instance: never the part after `#`.
    const { pathname, search } = new URL(request.url());
    addresses.push(pathname + search);
    bodies.push(request.postData() ?? "");
  });

  await page.goto(`/setup#${SETUP_SECRET}`);

  await expect(page).toHaveURL(/\/r\/[a-z0-9]+$/);
  await expect(page.getByRole("heading", { name: "First room" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Owner page" })).toBeVisible();
  await expect(page.getByText("No one is sharing yet.")).toBeVisible();
  expect(addresses.filter((address) => address.includes(SETUP_SECRET))).toEqual([]);
  expect(bodies.filter((body) => body.includes(SETUP_SECRET))).toHaveLength(1);

  // From now on the browser is remembered: the root address goes straight into the room.
  const room = page.url();
  await page.goto("/");
  await expect(page).toHaveURL(room);
  await expect(page.getByRole("heading", { name: "First room" })).toBeVisible();
});

test("a wrong setup secret shows nothing here", async ({ page }) => {
  await page.goto(`/setup#${SETUP_SECRET}x`);

  await expect(page.getByRole("heading", { name: "Nothing here" })).toBeVisible();
  await expect(page).toHaveURL(/\/setup$/);
});

test("a browser the instance does not remember gets nothing here at the root address", async ({ page }) => {
  await page.goto("/");

  await expect(page.getByRole("heading", { name: "Nothing here" })).toBeVisible();
});

/** Has each check of the media values answer the next of `answers`, "no answer" being none at all, and the last of them from then on. */
async function mediaChecks(page: Page, ...answers: (MediaCheckAnswer | "no answer")[]) {
  await page.route("**/api/owner/media-check", async (route) => {
    const answer = answers.length > 1 ? answers.shift()! : answers[0]!;
    if (answer === "no answer") await route.abort();
    else await route.fulfill({ json: answer });
  });
}

test("a media value Cloudflare refuses is named at setup, and checked again until it is right", async ({ page }) => {
  const mediaRefused: MediaCheckAnswer = { missing: ["TURN_KEY_TOKEN"], refused: ["media server"] };
  await mediaChecks(page, mediaRefused, mediaRefused, "no answer", { missing: [], refused: [] });

  await page.goto(`/setup#${SETUP_SECRET}`);

  await expect(page.getByRole("heading", { name: "This browser is yours, but sharing won’t work yet" })).toBeVisible();
  await expect(page).toHaveTitle("Secrets to fix · graeae");
  const server = page.getByRole("listitem").filter({ has: page.getByRole("heading", { name: "Media server" }) });
  await expect(server.getByRole("listitem")).toHaveText(["SFU_APP_ID", "SFU_APP_SECRET"]);
  await expect(server).toContainText("Cloudflare refuses these.");
  await expect(server).toContainText("can take a minute");
  await expect(server.getByRole("link")).toHaveAttribute("href", "https://dash.cloudflare.com/?to=/:account/realtime/sfu");
  const relay = page.getByRole("listitem").filter({ has: page.getByRole("heading", { name: "Relay" }) });
  await expect(relay.getByRole("listitem")).toHaveText(["TURN_KEY_TOKEN"]);
  await expect(relay).toContainText("This secret isn’t set.");
  await expect(relay.getByRole("link")).toHaveAttribute("href", "https://dash.cloudflare.com/?to=/:account/realtime/turn");
  await expect(page.getByText("Settings › Variables and Secrets")).toBeVisible();

  const again = page.getByRole("button", { name: "Check again" });
  await again.click();
  await expect(page.getByRole("alert")).toHaveText("Checked again. Sharing still won’t work.");
  await again.click();
  await expect(page.getByRole("alert")).toHaveText("Couldn’t reach graeae. Check your connection and try again.");
  await again.click();
  await expect(page.getByRole("heading", { name: "First room" })).toBeVisible();
});

test("the media values can be left for later: the browser is the owner's already", async ({ page }) => {
  await mediaChecks(page, { missing: [], refused: ["relay"] });

  await page.goto(`/setup#${SETUP_SECRET}`);

  const relay = page.getByRole("listitem").filter({ has: page.getByRole("heading", { name: "Relay" }) });
  await expect(relay.getByRole("listitem")).toHaveText(["TURN_KEY_ID", "TURN_KEY_TOKEN"]);
  await expect(page.getByText("can take a minute")).toHaveCount(0);
  await page.getByRole("link", { name: "Go to the room" }).click();
  await expect(page.getByRole("link", { name: "Owner page" })).toBeVisible();
});

test("a check of the media values that gets no answer holds nobody up", async ({ page }) => {
  await mediaChecks(page, "no answer");

  await page.goto(`/setup#${SETUP_SECRET}`);

  await expect(page.getByRole("heading", { name: "First room" })).toBeVisible();
});

test("a slow check of the media values holds setup up for about 3 seconds, and its late answer changes nothing", async ({ page }) => {
  let answer = () => {};
  const late = new Promise<void>((resolve) => (answer = resolve));
  await page.route("**/api/owner/media-check", async (route) => {
    await late;
    await route.fulfill({ json: { missing: [], refused: ["relay"] } satisfies MediaCheckAnswer });
  });

  await page.goto(`/setup#${SETUP_SECRET}`);

  await expect(page.getByRole("heading", { name: "First room" })).toBeVisible({ timeout: 5_000 });
  const answered = page.waitForResponse("**/api/owner/media-check");
  answer();
  await answered;
  await page.evaluate("new Promise((done) => setTimeout(done, 200))");
  await expect(page.getByRole("heading", { name: "First room" })).toBeVisible();
  await expect(page).toHaveURL(/\/r\/[a-z0-9]+$/);
});

test.describe("in Brazilian Portuguese", () => {
  test.use({ locale: "pt-BR" });

  test("a refused media value is named, with where to fix it", async ({ page }) => {
    await mediaChecks(page, { missing: [], refused: ["media server"] });

    await page.goto(`/setup#${SETUP_SECRET}`);

    await expect(page.getByRole("heading", { name: "Este navegador é seu, mas ainda não dá para compartilhar" })).toBeVisible();
    await expect(page.getByText("A Cloudflare recusa estes segredos.")).toBeVisible();
    await expect(page.getByRole("link", { name: "Abrir Serverless SFU no painel" })).toBeVisible();
    await page.getByRole("button", { name: "Verificar de novo" }).click();
    await expect(page.getByRole("alert")).toHaveText("Verificado de novo. Ainda não dá para compartilhar.");
  });
});
