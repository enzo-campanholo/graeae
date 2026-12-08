// The shared primitives in every variant, size and state, and the Appearance controls, in
// English and Portuguese, under `vite dev --mode fake-media` (see capture.config.ts). The
// primitives are drawn by the specimen in src/app/sample/specimen/, on the page's ground
// and, under Persona 4, on ink; states a pointer or the keyboard would make are forced
// through the DevTools protocol, so they sit side by side. The page opens with the first
// of the capture's themes stored, so the controls show it chosen. For a Persona 4 set:
//
//   GRAEAE_CAPTURE_THEMES=persona4 GRAEAE_CAPTURE_DIR=<folder> \
//     playwright test -c scripts/capture/capture.config.ts --project primitives

import { expect, test, type Browser, type CDPSession, type Locator, type Page } from "@playwright/test";
import { shoot, THEMES, type Theme } from "./shoot.ts";

const LANGUAGES = [
  { locale: "en-US", tag: "en", you: "You", appearance: "Appearance", light: "Light" },
  { locale: "pt-BR", tag: "pt-BR", you: "Você", appearance: "Aparência", light: "Claro" },
] as const;

type Forced = "hover" | "focus-visible" | "active";

/**
 * Holds `states` on every element `selector` matches, until the session is detached. Each
 * entry is a selector and the states to hold on it.
 */
async function force(page: Page, entries: readonly (readonly [string, readonly Forced[]])[]): Promise<CDPSession> {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("DOM.enable");
  await cdp.send("CSS.enable");
  const { root } = await cdp.send("DOM.getDocument", { depth: -1 });
  for (const [selector, states] of entries) {
    const { nodeIds } = await cdp.send("DOM.querySelectorAll", { nodeId: root.nodeId, selector });
    const forcedPseudoClasses = states.flatMap((state) => (state === "focus-visible" ? ["focus", "focus-visible"] : [state]));
    for (const nodeId of nodeIds) await cdp.send("CSS.forcePseudoState", { nodeId, forcedPseudoClasses });
  }
  return cdp;
}

/** The specimen's own marks: `data-force="hover"` and the rest. */
const SPECIMEN_STATES = (["hover", "focus-visible", "active"] as const).map(
  (state) => [`[data-force="${state}"]`, [state]] as const,
);

/** Focuses `target` as the keyboard would, so it matches `:focus-visible`. */
async function keyboardFocus(page: Page, target: Locator) {
  await page.keyboard.press("Shift");
  await target.focus();
}

async function open(browser: Browser, locale: string, path: string): Promise<Page> {
  const context = await browser.newContext({ locale, baseURL: test.info().project.use.baseURL });
  const theme = THEMES[0]!;
  await context.addInitScript((theme) => {
    localStorage.setItem("graeae:theme", theme);
    localStorage.removeItem("graeae:language");
  }, theme);
  const page = await context.newPage();
  await page.goto(path);
  await page.waitForLoadState("networkidle");
  return page;
}

for (const language of LANGUAGES) {
  test(`the primitives, in ${language.tag}`, async ({ browser }) => {
    const page = await open(browser, language.locale, "/?sample");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    for (const ground of ["field", "ink"] as const) {
      // The ink ground is Persona 4's alone (its tokens.css puts the stage on ink): Dark and
      // Light paint the stage on their own ground, so their ink shot is the field's again.
      const themes: readonly Theme[] | undefined = ground === "ink" ? ["persona4"] : undefined;
      if (themes && !THEMES.some((theme) => themes.includes(theme))) continue;
      // `vite dev` serves the app's sources under /src/; in-page code is a string, as
      // these files have no DOM types.
      await page.evaluate(`import("/src/app/sample/specimen/show.ts").then((specimen) => specimen.show("${ground}"))`);
      await expect(page.locator("[data-slot=tooltip-content]")).toBeVisible();
      const cdp = await force(page, SPECIMEN_STATES);
      // One real keyboard focus, in the tight cluster.
      const real = page.locator('[data-cluster="real"] [data-slot="button"]').first();
      await shoot(page, `primitives--${ground}-${language.tag}`, { themes, redo: () => keyboardFocus(page, real) });
      await cdp.detach();
    }
    await page.context().close();
  });

  test(`the Appearance controls, in ${language.tag}`, async ({ browser }) => {
    // The "You" page's segmented controls: at rest, then Appearance with one choice under
    // the pointer and the keyboard on the chosen one, as Tab leaves it. One focus only.
    const you = await open(browser, language.locale, "/you?sample");
    const appearance = you.getByRole("radiogroup", { name: language.appearance });
    await expect(appearance).toBeVisible();
    await shoot(you, `appearance--you-rest-${language.tag}`);
    const cdp = await force(you, [
      [`[role=radiogroup][aria-label="${language.appearance}"] [role=radio][aria-checked=false]:first-child`, ["hover"]],
    ]);
    const chosen = appearance.getByRole("radio", { checked: true });
    await shoot(you, `appearance--you-states-${language.tag}`, { redo: () => keyboardFocus(you, chosen) });
    await cdp.detach();
    await you.context().close();

    // The avatar menu, open over the room: an item under the pointer, then reached by the keyboard.
    const room = await open(browser, language.locale, "/r/den?sample");
    const avatar = room.getByRole("complementary").getByRole("button", { name: language.you, exact: true }).first();
    await avatar.click();
    const menu = room.getByRole("menu");
    await expect(menu).toBeVisible();
    const light = menu.getByRole("menuitemradio", { name: language.light });
    await shoot(room, `appearance--menu-pointer-${language.tag}`, { redo: () => light.hover() });
    await room.keyboard.press("Escape");
    await expect(menu).toHaveCount(0);
    await room.mouse.move(0, 0);
    await avatar.focus();
    await room.keyboard.press("Enter");
    await expect(menu).toBeVisible();
    // Down to an appearance neither chosen nor the pointer's (the menu draws the keyboard's
    // item as the pointer's), then to the chosen one, above or below it: Dark comes first,
    // so a set whose first theme is dark has it chosen there.
    const arrowTo = async (test: string) => {
      for (const key of ["ArrowDown", "ArrowUp"])
        for (let step = 0; step < 8; step++) {
          if (await room.evaluate(`(() => { const item = document.activeElement; return !!item && (${test}); })()`)) return;
          await room.keyboard.press(key);
        }
    };
    await arrowTo(`item.getAttribute("aria-checked") === "false" && item.textContent.trim() !== ${JSON.stringify(language.light)}`);
    await expect(menu.getByRole("menuitemradio", { checked: false }).filter({ hasNotText: language.light }).first()).toBeFocused();
    await shoot(room, `appearance--menu-keyboard-${language.tag}`);
    await arrowTo(`item.getAttribute("aria-checked") === "true"`);
    await expect(menu.getByRole("menuitemradio", { checked: true })).toBeFocused();
    await shoot(room, `appearance--menu-keyboard-checked-${language.tag}`);
    await room.keyboard.press("Escape");
    // Closing the menu hands the focus back to the avatar, whose ring would stay in the
    // pointer shot below: drop it, as a click elsewhere would.
    await expect(menu).toHaveCount(0);
    await room.evaluate("document.activeElement?.blur()");

    // A real tooltip, with its key, beside the bar's Share screen: under the pointer, then
    // reached by the keyboard, with the cluster's inside ring.
    const share = room.getByRole("complementary").getByRole("button", { name: /Share screen|Compartilhar tela|Broadcast screen|Transmitir tela/ }).first();
    await shoot(room, `appearance--tooltip-${language.tag}`, {
      redo: async () => {
        await room.mouse.move(0, 0);
        await share.hover();
        await room.locator("[data-slot=tooltip-content]").first().waitFor({ timeout: 2000 }).catch(() => {});
      },
    });
    await room.mouse.move(0, 0);
    await shoot(room, `appearance--bar-focus-${language.tag}`, {
      redo: async () => {
        await keyboardFocus(room, share);
        await room.locator("[data-slot=tooltip-content]").first().waitFor({ timeout: 2000 }).catch(() => {});
      },
    });
    await room.context().close();
  });
}
