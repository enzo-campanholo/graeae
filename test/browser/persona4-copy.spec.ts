import { expect, test, type Browser, type BrowserContext, type Page } from "@playwright/test";
import type { CreateInviteAnswer } from "../../src/shared/api.ts";
import { SETUP_SECRET } from "./app.ts";

// Persona 4's copy: a few words in a broadcast voice, in English and in Brazilian
// Portuguese, with decorative stamps beside them. Appearance and language switch it live,
// in either order, and every other appearance reads exactly as before. Journeys share one
// instance. Its member is Tais, whom no other journey uses.

const opened: BrowserContext[] = [];

test.afterEach(async () => {
  await Promise.all(opened.splice(0).map((context) => context.close()));
});

async function newBrowser(browser: Browser, baseURL: string | undefined): Promise<Page> {
  const context = await browser.newContext({ baseURL });
  opened.push(context);
  return context.newPage();
}

/** A stamp is decoration: on the page, but hidden from the accessibility tree. */
async function expectStamp(page: Page, text: string) {
  const stamp = page.getByText(text, { exact: true });
  await expect(stamp).toBeVisible();
  await expect(stamp).toHaveAttribute("aria-hidden", "true");
}

async function expectNoStamps(page: Page) {
  for (const text of ["TV", "SYSTEM", "ON AIR", "OFF AIR"]) {
    await expect(page.getByText(text, { exact: true })).toHaveCount(0);
  }
}

test("Persona 4 rewords the room live in English and Portuguese, with stamps beside, and Dark and Light read as before", async ({
  browser,
  baseURL,
}) => {
  const owner = await newBrowser(browser, baseURL);
  await owner.goto(`/setup#${SETUP_SECRET}`);
  await expect(owner.getByRole("heading", { name: "First room" })).toBeVisible();
  const made = await owner.request.post("/api/owner/invites", { data: { name: "Tais" } });
  expect(made.status(), "the invite was refused").toBe(200);
  const { invite } = (await made.json()) as CreateInviteAnswer;
  const tais = await newBrowser(browser, baseURL);
  await tais.goto(`/invite/${invite.code}`);
  await tais.getByRole("button", { name: "Join as Tais" }).click();
  await expect(tais).toHaveURL(owner.url());

  // Dark, as ever: the glossary's words and no stamps.
  const bar = tais.getByRole("complementary", { name: "People" });
  await expect(bar.getByRole("region", { name: "Here", exact: true })).toBeVisible(); // base-copy: this page is on the baseline copy
  await expect(bar.getByRole("button", { name: "Share screen" })).toBeVisible(); // base-copy: this page is on the baseline copy
  await expect(tais.getByRole("heading", { name: "No one is sharing yet." })).toBeVisible(); // base-copy: this page is on the baseline copy
  await expectNoStamps(tais);

  // Persona 4 from the avatar menu: the room rewords at once, and the stage is a TV.
  await bar.getByRole("button", { name: "You", exact: true }).click();
  await tais.getByRole("menu").getByRole("menuitemradio", { name: "Persona 4" }).click();
  await expect(bar.getByRole("region", { name: "Party", exact: true })).toBeVisible();
  await expect(bar.getByRole("button", { name: "Broadcast screen" })).toBeVisible();
  await expect(bar.getByRole("button", { name: "Broadcast webcam" })).toBeVisible();
  await expect(tais.getByRole("heading", { name: "No signal yet.", exact: true })).toBeVisible();
  await expectStamp(tais, "TV");
  // Names the server keeps are never reworded.
  await expect(bar.getByRole("heading", { name: "First room", exact: true })).toBeVisible();
  await expect(bar.getByText("Tais", { exact: true }).first()).toBeVisible();

  // Portuguese while Persona 4 is on: Persona 4's Portuguese, in one step.
  await tais.getByRole("menu").getByRole("menuitem", { name: "You" }).click();
  const you = tais.getByRole("dialog", { name: "You" });
  await expectStamp(tais, "SYSTEM");
  await expect(you.getByRole("heading", { name: "You", exact: true })).toBeVisible();
  await you.getByRole("radiogroup", { name: "Language" }).getByRole("radio", { name: "Português (Brasil)" }).click();
  await expect(tais.locator("html")).toHaveAttribute("lang", "pt-BR");
  const barPt = tais.getByRole("complementary", { name: "Pessoas" });
  await expect(barPt.getByRole("region", { name: "Equipe", exact: true })).toBeVisible();
  await expect(barPt.getByRole("button", { name: "Transmitir tela" })).toBeVisible();
  await expect(barPt.getByRole("button", { name: "Transmitir webcam" })).toBeVisible();
  await expect(tais.getByRole("heading", { name: "Sem sinal ainda.", exact: true })).toBeVisible();
  const youPt = tais.getByRole("dialog", { name: "Você" });
  await expect(youPt.getByRole("heading", { name: "Você", exact: true })).toBeVisible();
  await expectStamp(tais, "SYSTEM");

  // Escuro: the Portuguese glossary's words, and every stamp gone.
  await youPt.getByRole("radiogroup", { name: "Aparência" }).getByRole("radio", { name: "Escuro" }).click();
  await expect(tais.locator("html")).not.toHaveAttribute("data-theme");
  await expect(barPt.getByRole("region", { name: "Aqui", exact: true })).toBeVisible(); // base-copy: this page is on the baseline copy
  await expect(barPt.getByRole("button", { name: "Compartilhar tela" })).toBeVisible(); // base-copy: this page is on the baseline copy
  await expect(tais.getByRole("heading", { name: "Ninguém está compartilhando ainda." })).toBeVisible(); // base-copy: this page is on the baseline copy
  await expectNoStamps(tais);

  // Persona 4 again in Portuguese, then back to English and Light: each in one step.
  await youPt.getByRole("radiogroup", { name: "Aparência" }).getByRole("radio", { name: "Persona 4" }).click();
  await expect(barPt.getByRole("region", { name: "Equipe", exact: true })).toBeVisible();
  await youPt.getByRole("radiogroup", { name: "Idioma" }).getByRole("radio", { name: "English" }).click();
  await expect(bar.getByRole("region", { name: "Party", exact: true })).toBeVisible();
  await expect(tais.getByRole("heading", { name: "No signal yet.", exact: true })).toBeVisible();
  await you.getByRole("radiogroup", { name: "Appearance" }).getByRole("radio", { name: "Light" }).click();
  await expect(bar.getByRole("region", { name: "Here", exact: true })).toBeVisible(); // base-copy: this page is on the baseline copy
  await expect(bar.getByRole("button", { name: "Share screen" })).toBeVisible(); // base-copy: this page is on the baseline copy
  await expect(tais.getByRole("heading", { name: "No one is sharing yet." })).toBeVisible(); // base-copy: this page is on the baseline copy
  await expectNoStamps(tais);
});
