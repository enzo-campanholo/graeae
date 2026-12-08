import { expect, test, type Browser, type BrowserContext, type Page } from "@playwright/test";
import type { CreateInviteAnswer } from "../../src/shared/api.ts";
import { SETUP_SECRET } from "./app.ts";

// Journeys share one instance. Its member is Lara, whom no other journey uses.

const opened: BrowserContext[] = [];

test.afterEach(async () => {
  await Promise.all(opened.splice(0).map((context) => context.close()));
});

/** A browser of its own with the given browser locale and nothing remembered. */
async function newBrowser(browser: Browser, baseURL: string | undefined, locale: string): Promise<Page> {
  const context = await browser.newContext({ baseURL, locale });
  opened.push(context);
  return context.newPage();
}

test("a Brazilian Portuguese browser sees pt-BR copy and can override it on the You page", async ({
  browser,
  baseURL,
}) => {
  const owner = await newBrowser(browser, baseURL, "pt-BR");
  await owner.goto(`/setup#${SETUP_SECRET}`);
  await expect(owner.locator("html")).toHaveAttribute("lang", "pt-BR");
  await expect(owner.getByRole("heading", { name: "First room" })).toBeVisible();
  const room = owner.url();

  // Owner page in pt-BR: sections, usage figures and currency formatting.
  await owner.getByRole("link", { name: "Página do dono" }).click();
  const ownerDialog = owner.getByRole("dialog", { name: "Dono" });
  await expect(ownerDialog.getByRole("heading", { name: "Pessoas", level: 1 })).toBeVisible();
  await ownerDialog.getByRole("link", { name: "Uso", exact: true }).click();
  await expect(ownerDialog.getByRole("heading", { name: "Uso", level: 1 })).toBeVisible();
  await expect(ownerDialog.getByRole("region", { name: "Este mês" }).getByLabel("Orçamento de uso")).toHaveText("1.000 GB");
  await expect(ownerDialog.getByLabel("Custo até agora")).toHaveText(/US\$\s?0,00/);
  await owner.keyboard.press("Escape");

  const made = await owner.request.post("/api/owner/invites", { data: { name: "Lara" } });
  expect(made.status(), "the invite was refused").toBe(200);
  const { invite } = (await made.json()) as CreateInviteAnswer;

  // A friend in a pt-BR browser joins through a pt-BR invite page and enters a pt-BR room.
  const lara = await newBrowser(browser, baseURL, "pt-BR");
  await lara.goto(`/invite/${invite.code}`);
  await expect(lara.locator("html")).toHaveAttribute("lang", "pt-BR");
  await lara.getByRole("button", { name: "Entrar como Lara" }).click();
  await expect(lara).toHaveURL(room);

  const bar = lara.getByRole("complementary", { name: "Pessoas" });
  await expect(bar.getByRole("region", { name: "Aqui" })).toBeVisible();
  const shareScreen = bar.getByRole("button", { name: "Compartilhar tela" });
  const shareWebcam = bar.getByRole("button", { name: "Compartilhar webcam" });
  await expect(shareScreen).toBeVisible();
  await expect(shareWebcam).toBeVisible();
  await expect(lara.getByRole("heading", { name: "Ninguém está compartilhando ainda." })).toBeVisible();

  // The longer pt-BR share buttons stay inside the 316px bar without overlapping each other.
  const barBox = (await bar.boundingBox())!;
  const screenBox = (await shareScreen.boundingBox())!;
  const webcamBox = (await shareWebcam.boundingBox())!;
  expect(screenBox.x).toBeGreaterThanOrEqual(barBox.x);
  expect(screenBox.x + screenBox.width).toBeLessThanOrEqual(barBox.x + barBox.width);
  expect(webcamBox.x).toBeGreaterThanOrEqual(barBox.x);
  expect(webcamBox.x + webcamBox.width).toBeLessThanOrEqual(barBox.x + barBox.width);
  const overlapsHorizontally = screenBox.x < webcamBox.x + webcamBox.width && webcamBox.x < screenBox.x + screenBox.width;
  const overlapsVertically = screenBox.y < webcamBox.y + webcamBox.height && webcamBox.y < screenBox.y + screenBox.height;
  expect(overlapsHorizontally && overlapsVertically, "share buttons overlap").toBe(false);

  // The first-time screen notice actions fit cleanly inside the 300px panel without overflow.
  await shareScreen.click();
  const notice = lara.getByRole("dialog", { name: "Antes de escolher" });
  await expect(notice).toBeVisible();
  await expect(notice.getByRole("button", { name: "Cancelar" })).toBeVisible();
  await expect(notice.getByRole("button", { name: "Escolher o que mostrar" })).toBeVisible();
  // Measured once it has arrived (it rises 4px as it fades in) and in one frame, as boxes read
  // one call apart can disagree by a pixel. In-page code is a string, as this file has no DOM
  // types: the panel, Cancel, then the action.
  type Box = { x: number; y: number; width: number };
  const [noticeBox, cancelBox, pickBox] = (await lara.evaluate(`(async () => {
    const panel = document.querySelector('[role="dialog"][aria-labelledby="screen-notice-title"]');
    await Promise.all(panel.getAnimations({ subtree: true }).map((animation) => animation.finished));
    return [panel, ...panel.querySelectorAll("button")].map((element) => {
      const box = element.getBoundingClientRect();
      return { x: box.x, y: box.y, width: box.width };
    });
  })()`)) as Box[];
  if (!noticeBox || !cancelBox || !pickBox) throw new Error("the notice lacks its two buttons");
  expect(cancelBox.x).toBeGreaterThanOrEqual(noticeBox.x);
  expect(pickBox.x + pickBox.width).toBeLessThanOrEqual(noticeBox.x + noticeBox.width);
  expect(cancelBox.y).toBe(pickBox.y);
  await notice.getByRole("button", { name: "Cancelar" }).click();

  // Opening "You" shows the language preference set to match the browser, with arrow-key support.
  await bar.getByRole("button", { name: "Você", exact: true }).click();
  await lara.getByRole("menu").getByRole("menuitem", { name: "Você" }).click();
  const you = lara.getByRole("dialog", { name: "Você" });
  await expect(you.getByRole("heading", { name: "Você" })).toBeVisible();
  const languageGroup = you.getByRole("radiogroup", { name: "Idioma" });
  const matchBrowser = languageGroup.getByRole("radio", { name: "Seguir navegador" });
  await expect(matchBrowser).toHaveAttribute("aria-checked", "true");
  await expect(matchBrowser).toHaveAttribute("tabindex", "0");
  await expect(languageGroup.getByRole("radio", { name: "English" })).toHaveAttribute("tabindex", "-1");
  await expect(languageGroup.getByRole("radio", { name: "Português (Brasil)" })).toHaveAttribute("lang", "pt-BR");

  // ArrowRight moves from Match browser to English, updating the whole UI and `<html lang>` live, and persists across reload.
  await matchBrowser.focus();
  await lara.keyboard.press("ArrowRight");
  await expect(lara.locator("html")).toHaveAttribute("lang", "en");
  const youEn = lara.getByRole("dialog", { name: "You" });
  await expect(youEn.getByRole("heading", { name: "You" })).toBeVisible();
  await expect(youEn.getByRole("radiogroup", { name: "Language" }).getByRole("radio", { name: "English" })).toHaveAttribute(
    "aria-checked",
    "true",
  );
  const barEn = lara.getByRole("complementary", { name: "People" });
  await expect(barEn).toBeVisible();
  const enScreenBox = (await barEn.getByRole("button", { name: "Share screen" }).boundingBox())!;
  const enWebcamBox = (await barEn.getByRole("button", { name: "Share webcam" }).boundingBox())!;
  expect(enScreenBox.y).toBe(enWebcamBox.y);

  await lara.reload();
  await expect(lara.locator("html")).toHaveAttribute("lang", "en");
  await expect(lara.getByRole("dialog", { name: "You" }).getByRole("heading", { name: "You" })).toBeVisible();

  // Returning to "Match browser" restores pt-BR immediately.
  await lara
    .getByRole("dialog", { name: "You" })
    .getByRole("radiogroup", { name: "Language" })
    .getByRole("radio", { name: "Match browser" })
    .click();
  await expect(lara.locator("html")).toHaveAttribute("lang", "pt-BR");
  await expect(lara.getByRole("dialog", { name: "Você" }).getByRole("heading", { name: "Você" })).toBeVisible();
});

test("Portuguese variants use pt-BR and unsupported browser locales fall back to English", async ({
  browser,
  baseURL,
}) => {
  const ptPt = await newBrowser(browser, baseURL, "pt-PT");
  await ptPt.goto("/does-not-exist");
  await expect(ptPt.locator("html")).toHaveAttribute("lang", "pt-BR");
  await expect(ptPt.getByRole("heading", { name: "Nada por aqui" })).toBeVisible();

  const french = await newBrowser(browser, baseURL, "fr-FR");
  await french.goto("/does-not-exist");
  await expect(french.locator("html")).toHaveAttribute("lang", "en");
  await expect(french.getByRole("heading", { name: "Nothing here" })).toBeVisible();
});
