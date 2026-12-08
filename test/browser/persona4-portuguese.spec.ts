import { expect, test, type Browser, type BrowserContext, type Locator, type Page } from "@playwright/test";
import type { CreateInviteAnswer } from "../../src/shared/api.ts";
import { inBar, settled, SETUP_SECRET } from "./app.ts";

// Persona 4 end to end in Brazilian Portuguese, on a laptop: the stage's pictures stay
// upright 16:9 with their pt-BR captions and controls apart, focused as in the grid, the
// bar's list says "more below" only while a row is below, and Seguir sistema puts the
// baseline back. Journeys share one instance; these name their members Teodora
// Albuquerque Vasconcelos, Bento, Caetano and Joana, whom no other journey uses. The owner
// has Persona 4 stored on this device; the members keep the default appearance and English.

const opened: BrowserContext[] = [];

test.afterEach(async () => {
  await Promise.all(opened.flatMap((context) => context.pages().map((page) => page.close())));
  await Promise.all(opened.splice(0).map((context) => context.close()));
});

const LAPTOP = { width: 1366, height: 768 };
/** The owner's bar of people, in pt-BR. */
const pessoas = (page: Page) => page.getByRole("complementary", { name: "Pessoas" });
const TEODORA = "Teodora Albuquerque Vasconcelos";

async function newBrowser(browser: Browser, baseURL: string | undefined, options: { persona4?: boolean; locale?: string } = {}) {
  const context = await browser.newContext({ baseURL, locale: options.locale ?? "en-US", viewport: LAPTOP });
  if (options.persona4) await context.addInitScript(`localStorage.setItem("graeae:theme", "persona4")`);
  opened.push(context);
  return context;
}

/** The owner, under Persona 4 and in pt-BR, in the first room, and a way to bring members into it. */
async function ownerInRoom(browser: Browser, baseURL: string | undefined) {
  const ownerContext = await newBrowser(browser, baseURL, { persona4: true, locale: "pt-BR" });
  const owner = await ownerContext.newPage();
  await owner.goto(`/setup#${SETUP_SECRET}`);
  await expect(owner.getByRole("heading", { name: "First room" })).toBeVisible();
  await expect(owner.locator("html")).toHaveAttribute("data-theme", "persona4");
  await expect(owner.locator("html")).toHaveAttribute("lang", "pt-BR");
  const room = owner.url();

  async function join(name: string, shares: { webcam?: boolean; screen?: boolean } = {}): Promise<Page> {
    const made = await ownerContext.request.post("/api/owner/invites", { data: { name } });
    expect(made.status(), "the invite was refused").toBe(200);
    const { invite } = (await made.json()) as CreateInviteAnswer;
    const page = await (await newBrowser(browser, baseURL)).newPage();
    await page.goto(`/invite/${invite.code}`);
    await page.getByRole("button", { name: `Join as ${name}` }).click();
    await expect(page).toHaveURL(room);
    if (shares.webcam) {
      await inBar(page).getByRole("button", { name: "Share webcam" }).click(); // base-copy: a member in their own browser, in Dark
      await expect(page.getByRole("button", { name: "Stop sharing your webcam" })).toBeVisible();
    }
    if (shares.screen) {
      await inBar(page).getByRole("button", { name: "Share screen" }).click(); // base-copy: a member in their own browser, in Dark
      await page.getByRole("dialog", { name: "Before you pick" }).getByRole("button", { name: "Choose what to share" }).click();
      await expect(page.getByRole("button", { name: "Stop sharing your screen" })).toBeVisible();
    }
    return page;
  }

  return { owner, join };
}

interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

const overlaps = (a: Box, b: Box) => a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
const inside = (a: Box, b: Box) => a.x >= b.x - 0.5 && a.y >= b.y - 0.5 && a.x + a.width <= b.x + b.width + 0.5 && a.y + a.height <= b.y + b.height + 0.5;

// These run in the page; the tests' own types have no DOM, so they name what they use.
interface PageNode {
  tagName: string;
  parentElement: PageNode | null;
  scrollWidth: number;
  clientWidth: number;
  contains(node: unknown): boolean;
  getBoundingClientRect(): { left: number; top: number; right: number; bottom: number };
}
interface PageGlobals {
  getComputedStyle(node: PageNode, pseudo?: string): { transform: string; filter: string; rotate: string; scale: string; textOverflow: string; content: string };
  document: { elementFromPoint(x: number, y: number): unknown };
}

/** The picture's box, whether it or anything holding it is bent, and whether anything sits on its middle or corners. */
const shape = (picture: Locator) =>
  picture.evaluate((element) => {
    const page = globalThis as unknown as PageGlobals;
    const node = element as unknown as PageNode;
    let bent = false;
    for (let at: PageNode | null = node; at; at = at.parentElement) {
      const style = page.getComputedStyle(at);
      if (style.transform !== "none" || style.filter !== "none" || style.rotate !== "none" || style.scale !== "none") bent = true;
    }
    const { left, top, right, bottom } = node.getBoundingClientRect();
    const points: [number, number][] = [
      [(left + right) / 2, (top + bottom) / 2],
      [left + 3, top + 3],
      [right - 3, top + 3],
      [left + 3, bottom - 3],
      [right - 3, bottom - 3],
    ];
    const uncovered = points.every(([x, y]) => {
      const hit = page.document.elementFromPoint(x, y);
      return !!hit && (hit === node || node.contains(hit));
    });
    return { box: { x: left, y: top, width: right - left, height: bottom - top }, bent, uncovered };
  });

/** A tile's caption, its parts, and its controls' boxes; what a part hides has no box. */
async function caption(tile: Locator) {
  const boxes = async (parts: Locator[]) => (await Promise.all(parts.map((part) => part.boundingBox()))).filter((box) => box !== null);
  const parts = await boxes(
    await tile.locator('[data-slot="tile-name"], [data-slot="tile-kind"] > svg, [data-slot="tile-kind-word"], [data-slot="tile-tag"]').all(),
  );
  const strip = tile.locator('[data-slot="tile-controls"]');
  const controls = await boxes([...(await strip.getByRole("button").all()), ...(await strip.getByRole("slider").all())]);
  return { parts, controls, whole: (await tile.boundingBox())! };
}

test("under Persona 4 in Portuguese on a laptop the pictures stay upright 16:9, a long name and the longest tags stay apart from the controls, focused too, and Seguir sistema brings the baseline back", async ({
  browser,
  baseURL,
}) => {
  test.setTimeout(150_000);
  const { owner, join } = await ownerInRoom(browser, baseURL);
  await join(TEODORA, { webcam: true, screen: true });
  await join("Bento", { webcam: true, screen: true });
  await join("Caetano", { webcam: true });

  const stage = owner.getByRole("main", { name: "Palco" });
  // Persona 4's Portuguese copy, live: the empty stage counts what is on air.
  await expect(stage.getByRole("heading", { name: "5 transmissões no ar" })).toBeVisible();
  await expect(pessoas(owner).getByRole("button", { name: "Transmitir tela" })).toBeVisible();
  await stage.getByRole("button", { name: "Assistir a tudo" }).click();
  await expect(stage.getByRole("img", { name: /, sem imagem$/ })).toHaveCount(5);
  await settled(owner);

  // Every picture upright, 16:9 and uncovered, its set clear of the bar and in the window.
  const bar = (await pessoas(owner).boundingBox())!;
  for (const picture of await stage.getByRole("img", { name: /, sem imagem$/ }).all()) {
    const { box, bent, uncovered } = await shape(picture);
    expect(bent, "nothing transforms or filters a picture").toBe(false);
    expect(box.width / box.height).toBeCloseTo(16 / 9, 1);
    expect(uncovered, "something sits on a picture").toBe(true);
    expect(box.x, "a picture runs under the bar").toBeGreaterThanOrEqual(bar.x + bar.width);
    expect(box.x + box.width, "a picture runs out of the window").toBeLessThanOrEqual(LAPTOP.width);
  }

  // Teodora's screen, muted from its own controls, takes the "sem som" tag: the longest
  // name beside the longest tag. Hovered, the controls cover none of the caption, the tag
  // shows whole, and the name, cut where it must be, ends in an ellipsis inside the tile.
  const tile = stage.getByRole("figure").filter({ has: owner.getByRole("img", { name: `Tela de ${TEODORA}, sem imagem` }) });
  await tile.hover();
  await tile.getByRole("button", { name: `Silenciar a tela de ${TEODORA}` }).click();
  await expect(tile.locator('[data-slot="tile-tag"]')).toHaveText("sem som");
  await tile.hover();
  await expect(tile.getByRole("button", { name: `Parar de assistir à tela de ${TEODORA}` })).toBeVisible();
  await settled(owner);
  const grid = await caption(tile);
  expect(grid.controls.length, "the tile offers its controls").toBeGreaterThanOrEqual(2);
  for (const part of grid.parts) expect(inside(part, grid.whole), "a caption part runs out of its tile").toBe(true);
  for (const control of grid.controls) {
    expect(inside(control, grid.whole), "a control runs out of its tile").toBe(true);
    for (const part of grid.parts) expect(overlaps(control, part), "a control covers the caption").toBe(false);
  }
  const tag = await tile.locator('[data-slot="tile-tag"]').evaluate((element) => {
    const node = element as unknown as PageNode;
    return node.scrollWidth <= node.clientWidth + 1;
  });
  expect(tag, "the tag shows whole").toBe(true);
  const name = await tile.locator('[data-slot="tile-name"]').evaluate((element) => {
    const node = element as unknown as PageNode;
    return { cut: node.scrollWidth > node.clientWidth + 1, ellipsis: (globalThis as unknown as PageGlobals).getComputedStyle(node).textOverflow };
  });
  if (name.cut) expect(name.ellipsis, "a cut name ends in an ellipsis").toBe("ellipsis");

  // Focused: the picture keeps its shape, and in the strip each tile's controls cover none
  // of its caption.
  await tile.getByRole("button", { name: `Focar a tela de ${TEODORA}` }).click();
  const strip = stage.getByRole("list", { name: "Outros compartilhamentos" }); // base-copy: the strip's label, which Persona 4 leaves; the checker matches the count's plural
  await expect(strip.getByRole("listitem")).toHaveCount(4);
  await settled(owner);
  const focused = await shape(stage.getByRole("img", { name: `Tela de ${TEODORA}, sem imagem` }));
  expect(focused.bent).toBe(false);
  expect(focused.box.width / focused.box.height).toBeCloseTo(16 / 9, 2);
  expect(focused.uncovered).toBe(true);
  for (const item of await strip.getByRole("listitem").all()) {
    await item.scrollIntoViewIfNeeded();
    await item.hover();
    const small = await caption(item);
    for (const control of small.controls)
      for (const part of small.parts) expect(overlaps(control, part), "a control covers the strip's caption").toBe(false);
  }
  await tile.hover();
  await stage.getByRole("button", { name: "Voltar para a grade" }).click();
  await expect(strip).toHaveCount(0);

  // Seguir sistema from the avatar menu: the baseline's look and words, the pictures as they were.
  await owner.mouse.move(0, 0);
  await pessoas(owner).getByRole("button", { name: "Você", exact: true }).click();
  await owner.getByRole("menu").getByRole("menuitemradio", { name: "Seguir sistema" }).click();
  await expect(owner.locator("html")).not.toHaveAttribute("data-theme");
  await owner.keyboard.press("Escape");
  await expect(pessoas(owner).getByRole("button", { name: "Compartilhar tela" })).toBeVisible(); // base-copy: Seguir sistema is on, so the baseline copy is back
  await expect(stage.getByRole("img", { name: /, sem imagem$/ })).toHaveCount(5);
  await settled(owner);
  for (const picture of await stage.getByRole("img", { name: /, sem imagem$/ }).all()) {
    const { box, uncovered } = await shape(picture);
    expect(box.width / box.height).toBeCloseTo(16 / 9, 1);
    expect(uncovered).toBe(true);
  }
});

test("under Persona 4 the bar's list shows its ▼ tab while a row lies below its edge, and not while every row is in view", async ({
  browser,
  baseURL,
}) => {
  const { owner, join } = await ownerInRoom(browser, baseURL);
  await join("Joana");
  await expect(pessoas(owner).getByText("Joana", { exact: true })).toBeVisible();
  await settled(owner);

  const list = owner.locator('[data-slot="bar-people"]');
  /** The ▼ tab: Persona 4 draws it on the foot's strip, as decoration. */
  const tab = () =>
    owner.locator('[data-slot="bar-foot"]').evaluate((element) => (globalThis as unknown as PageGlobals).getComputedStyle(element as unknown as PageNode, "::after").content);
  /** How far the list's last row ends above (+) or below (−) its visible bottom. */
  const room = () =>
    list.evaluate((element) => {
      const node = element as unknown as PageNode & { querySelectorAll(selector: string): Iterable<PageNode> };
      const rows = [...node.querySelectorAll('[data-slot="person-row"], h2')];
      return node.getBoundingClientRect().bottom - Math.max(...rows.map((row) => row.getBoundingClientRect().bottom));
    });

  // Every row in view, the list's own padding still below them: no tab.
  for (let tries = 0; tries < 6; tries++) {
    const spare = await room();
    if (spare > 1 && spare < 8) break;
    await owner.setViewportSize({ width: LAPTOP.width, height: Math.round(owner.viewportSize()!.height - spare + 4) });
    await settled(owner);
  }
  const spare = await room();
  expect(spare, "the last row ends just above the list's edge").toBeGreaterThan(1);
  expect(spare).toBeLessThan(8);
  await expect.poll(tab, "every row is in view, yet the list says more is below").toBe("none");

  // The last row below the edge: the tab.
  await owner.setViewportSize({ width: LAPTOP.width, height: owner.viewportSize()!.height - 60 });
  await expect.poll(tab, "a row is below, yet the list does not say so").not.toBe("none");
});
