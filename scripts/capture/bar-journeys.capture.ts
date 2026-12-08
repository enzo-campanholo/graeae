// The bar's states that need the app for real, on the fake-media build as Seam 2 runs it
// (see capture.config.ts): the first-time screen notice and the hand-over offer in each
// place they open (the bar's foot, beside the folded rail, the empty stage), and the
// sharer's two previews with their watchers and notes. Fake media has no pictures, so the
// previews show the share's kind; bar.capture.ts has them with pictures. The first theme
// listed is stored, as a member's choice, so Persona 4's copy shows with it.

import { expect, test, type Browser, type BrowserContext, type Page } from "@playwright/test";
import type { CreateInviteAnswer } from "../../src/shared/api.ts";
import type { FakeMediaControl } from "../../src/app/lib/media/fake-control.ts";
import type { StatsEntry } from "../../src/app/lib/media/sending.ts";
import { inBar, SETUP_SECRET } from "../../test/browser/app.ts";
import { shoot, THEMES } from "./shoot.ts";

type Fake = { graeaeFakeMedia: FakeMediaControl };

const opened: BrowserContext[] = [];

test.afterEach(async () => {
  await Promise.all(opened.splice(0).map((context) => context.close()));
});

async function newBrowser(browser: Browser, baseURL: string | undefined, locale = "en-US"): Promise<BrowserContext> {
  const context = await browser.newContext({ baseURL, locale, viewport: { width: 1920, height: 953 } });
  await context.addInitScript((theme) => localStorage.setItem("graeae:theme", theme), THEMES[0]!);
  opened.push(context);
  return context;
}

const stageOf = (page: Page) => page.getByRole("main", { name: "Stage" });
const screenButton = /^(Share|Broadcast|Compartilhar|Transmitir) (screen|tela)$/;
const webcamButton = /^(Share|Broadcast|Compartilhar|Transmitir) webcam$/;
const handOver = /^Your webcam is already (live|on air)$/;

/** Moves the pointer off the bar, so no hover lingers in a shot. */
const rest = (page: Page) => page.mouse.move(1200, 900);

function sent({ fps = 60, software = false } = {}): StatsEntry[] {
  const each = { powerEfficientEncoder: !software, qualityLimitationReason: "none" };
  return [
    { type: "media-source", kind: "video", framesPerSecond: fps },
    { type: "outbound-rtp", kind: "video", rid: "f", active: true, ...each },
    { type: "outbound-rtp", kind: "video", rid: "h", active: true, ...each },
  ];
}

test("the bar's panels in each place, and the sharer's previews", async ({ browser, baseURL }) => {
  test.setTimeout(300_000);
  const ownerContext = await newBrowser(browser, baseURL);
  const owner = await ownerContext.newPage();
  await owner.goto(`/setup#${SETUP_SECRET}`);
  await expect(owner.getByRole("heading", { name: "First room" })).toBeVisible();
  const room = owner.url();
  const stage = stageOf(owner);

  // The first-time notice, on the empty stage, then in the bar's foot, then beside the rail.
  await stage.getByRole("button", { name: screenButton }).click();
  const notice = owner.getByRole("dialog", { name: "Before you pick" });
  await expect(stage.getByRole("dialog", { name: "Before you pick" })).toBeVisible();
  await rest(owner);
  // Shot as journeys.capture.ts's room--stage-notice; here it is only opened and cancelled.
  await notice.getByRole("button", { name: "Cancel" }).click();

  await inBar(owner).getByRole("button", { name: screenButton }).click();
  await expect(inBar(owner).getByRole("dialog", { name: "Before you pick" })).toBeVisible();
  await rest(owner);
  await shoot(owner, "bar--notice-foot");
  // A choice under the pointer (tint and underline) and under the keyboard (the ▶ cursor).
  const choice = (page: Page) => page.getByRole("dialog", { name: "Before you pick" }).getByRole("button").first();
  await shoot(owner, "bar--notice-choice-hover", { redo: (page) => choice(page).hover() });
  await shoot(owner, "bar--notice-choice-focus", {
    redo: async (page) => {
      await rest(page);
      await page.keyboard.press("Shift");
      await choice(page).focus();
    },
  });
  await notice.getByRole("button", { name: "Cancel" }).click();

  await owner.getByRole("button", { name: "Hide the bar" }).click();
  await inBar(owner).getByRole("button", { name: screenButton }).click();
  await expect(notice).toBeVisible();
  await rest(owner);
  await shoot(owner, "bar--notice-rail");
  await notice.getByRole("button", { name: "Cancel" }).click();
  await owner.getByRole("button", { name: "Show the bar" }).click();

  // A Portuguese member, while the stage is still empty: the notice in all three places.
  const ptMade = await ownerContext.request.post("/api/owner/invites", { data: { name: "Lia" } });
  const { invite: ptInvite } = (await ptMade.json()) as CreateInviteAnswer;
  const lia = await (await newBrowser(browser, baseURL, "pt-BR")).newPage();
  await lia.goto(`/invite/${ptInvite.code}`);
  await lia.getByRole("button", { name: "Entrar como Lia" }).click();
  await expect(lia).toHaveURL(room);
  const liaBar = lia.getByRole("complementary", { name: "Pessoas" });
  const aviso = lia.getByRole("dialog", { name: "Antes de escolher" });
  await liaBar.getByRole("button", { name: screenButton }).click();
  await expect(aviso).toBeVisible();
  await rest(lia);
  await shoot(lia, "bar--pt-BR-notice-foot");
  await aviso.getByRole("button", { name: "Cancelar" }).click();
  await lia.getByRole("main", { name: "Palco" }).getByRole("button", { name: screenButton }).click();
  await expect(aviso).toBeVisible();
  await rest(lia);
  await shoot(lia, "bar--pt-BR-notice-stage");
  await aviso.getByRole("button", { name: "Cancelar" }).click();
  await lia.getByRole("button", { name: "Ocultar a barra" }).click();
  await liaBar.getByRole("button", { name: screenButton }).click();
  await expect(aviso).toBeVisible();
  await rest(lia);
  await shoot(lia, "bar--pt-BR-notice-rail");
  await aviso.getByRole("button", { name: "Cancelar" }).click();
  await lia.getByRole("button", { name: "Mostrar a barra" }).click();
  // Her hand-over offer in the foot, the longest title, which wraps on the nameplate.
  await liaBar.getByRole("button", { name: webcamButton }).click();
  const liaStop = liaBar.getByRole("button", { name: "Parar de compartilhar sua webcam" });
  await expect(liaStop).toBeVisible();
  const liaSecond = await lia.context().newPage();
  await liaSecond.goto(room);
  const liaSecondBar = liaSecond.getByRole("complementary", { name: "Pessoas" });
  await liaSecondBar.getByRole("button", { name: webcamButton }).click();
  const oferta = liaSecondBar.getByRole("dialog", { name: /^Sua webcam já está (ao vivo|no ar)$/ });
  await expect(oferta).toBeVisible();
  await rest(liaSecond);
  await shoot(liaSecond, "bar--pt-BR-handover-foot");
  await oferta.getByRole("button", { name: "Cancelar" }).click();
  // And on the empty stage, and beside the folded rail.
  const ofertaAny = liaSecond.getByRole("dialog", { name: /^Sua webcam já está (ao vivo|no ar)$/ });
  await liaSecond.getByRole("main", { name: "Palco" }).getByRole("button", { name: webcamButton }).click();
  await expect(ofertaAny).toBeVisible();
  await rest(liaSecond);
  await shoot(liaSecond, "bar--pt-BR-handover-stage");
  await ofertaAny.getByRole("button", { name: "Cancelar" }).click();
  await liaSecond.getByRole("button", { name: "Ocultar a barra" }).click();
  await liaSecondBar.getByRole("button", { name: webcamButton }).click();
  await expect(ofertaAny).toBeVisible();
  await rest(liaSecond);
  await shoot(liaSecond, "bar--pt-BR-handover-rail");
  await ofertaAny.getByRole("button", { name: "Cancelar" }).click();
  await liaSecond.getByRole("button", { name: "Mostrar a barra" }).click();
  await liaSecond.close();
  await liaStop.click();
  await expect(liaBar.getByRole("button", { name: webcamButton })).toBeVisible();

  // The hand-over offer, in a second tab while the first sends the webcam: on the empty
  // stage, in the foot, beside the rail.
  await inBar(owner).getByRole("button", { name: webcamButton }).click();
  await expect(owner.getByRole("button", { name: "Stop sharing your webcam" })).toBeVisible();
  const second = await ownerContext.newPage();
  await second.goto(room);
  await expect(inBar(second).getByRole("button", { name: webcamButton })).toBeVisible();
  const offer = second.getByRole("dialog", { name: handOver });
  await stageOf(second).getByRole("button", { name: webcamButton }).click();
  await expect(stageOf(second).getByRole("dialog", { name: handOver })).toBeVisible();
  await rest(second);
  await shoot(second, "bar--handover-stage");
  await offer.getByRole("button", { name: "Cancel" }).click();

  await inBar(second).getByRole("button", { name: webcamButton }).click();
  await expect(inBar(second).getByRole("dialog", { name: handOver })).toBeVisible();
  await rest(second);
  await shoot(second, "bar--handover-foot");
  await offer.getByRole("button", { name: "Cancel" }).click();

  await second.getByRole("button", { name: "Hide the bar" }).click();
  await inBar(second).getByRole("button", { name: webcamButton }).click();
  await expect(offer).toBeVisible();
  await rest(second);
  await shoot(second, "bar--handover-rail");
  await offer.getByRole("button", { name: "Cancel" }).click();
  await second.close();

  // The owner's screen too, through the notice, watched by Rui, who follows the owner:
  // two previews in the owner's foot (a compact pair under 800px of height) with notes.
  await inBar(owner).getByRole("button", { name: screenButton }).click();
  await notice.getByRole("button", { name: "Choose what to share" }).click();
  await expect(owner.getByRole("button", { name: "Stop sharing your screen" })).toBeVisible();
  const made = await ownerContext.request.post("/api/owner/invites", { data: { name: "Rui" } });
  expect(made.status(), "the invite was refused").toBe(200);
  const { invite } = (await made.json()) as CreateInviteAnswer;
  const rui = await (await newBrowser(browser, baseURL)).newPage();
  await rui.goto(`/invite/${invite.code}`);
  await rui.getByRole("button", { name: "Join as Rui" }).click();
  await expect(rui).toHaveURL(room);
  await inBar(rui).getByRole("button", { name: /^Owner/ }).click();
  await expect(owner.getByText("Rui watching").first()).toBeVisible();
  await owner.evaluate(
    ({ entries }) => {
      for (let i = 0; i < 5; i++) (globalThis as unknown as Fake).graeaeFakeMedia.stats("screen", entries, i * 2000);
    },
    { entries: sent({ fps: 48, software: true }) },
  );
  await expect(owner.getByText(/Capturing at 48 fps/)).toBeVisible();
  await rest(owner);
  await shoot(owner, "bar--sharer-notes");
  await rest(rui);
  await shoot(rui, "bar--member-following");

  // The screen's audio switch, on (at rest it is bar--sharer-notes) and off, each under the
  // pointer and the keyboard.
  const audioSwitch = (page: Page) => inBar(page).getByRole("button", { name: /^Turn your screen audio (off|on)$/ });
  const keyTo = async (page: Page) => {
    await rest(page);
    await page.keyboard.press("Shift");
    await audioSwitch(page).focus();
  };
  await shoot(owner, "bar--audio-on-hover", { redo: (page) => audioSwitch(page).hover() });
  await shoot(owner, "bar--audio-on-focus", { redo: keyTo });
  await audioSwitch(owner).click();
  await expect(inBar(owner).getByRole("button", { name: "Turn your screen audio on" })).toBeVisible();
  await owner.evaluate("document.activeElement?.blur()");
  await rest(owner);
  await shoot(owner, "bar--audio-off");
  await shoot(owner, "bar--audio-off-hover", { redo: (page) => audioSwitch(page).hover() });
  await shoot(owner, "bar--audio-off-focus", { redo: keyTo });
  await audioSwitch(owner).click();
  await expect(inBar(owner).getByRole("button", { name: "Turn your screen audio off" })).toBeVisible();
  await owner.evaluate("document.activeElement?.blur()");
  await rest(owner);

  // The longest name a room may have (40 characters) on the ribbon: one line, an ellipsis.
  const address = new URL(room).pathname.slice("/r/".length);
  const renamed = await ownerContext.request.patch(`/api/owner/rooms/${address}`, {
    data: { name: "The Midnight Channel late night show roo" },
  });
  expect(renamed.status(), "the rename was refused").toBe(200);
  await expect(inBar(owner).getByRole("heading", { level: 1 })).toHaveText("The Midnight Channel late night show roo");
  await rest(owner);
  await shoot(owner, "bar--long-name");
});
