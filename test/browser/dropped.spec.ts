import { expect, test, type Browser, type BrowserContext, type Page } from "@playwright/test";
import type { CreateInviteAnswer } from "../../src/shared/api.ts";
import type { FakeMediaControl } from "../../src/app/lib/media/fake-control.ts";
import { inBar, leave, SETUP_SECRET } from "./app.ts";

// Media through dropped connections. A member's socket is routed through the test, which
// can hold its opening or stop passing anything either way, as on a dropped network. The
// media on both sides is fake. Members Kim, Kit, Ines, Juno, Nara, Rhea, Tove, Wren,
// Zadie, Zaira, Zelda, Zenon, Zilda, Zita, Zola, Zora and Zuri are this file's alone.

const opened: BrowserContext[] = [];

test.afterEach(async () => {
  await leave(opened);
});

async function newBrowser(browser: Browser, baseURL: string | undefined): Promise<BrowserContext> {
  const context = await browser.newContext({ baseURL });
  opened.push(context);
  return context;
}

/** The owner in the first room, and `name` invited and about to join from a page of their own. */
async function ownerAndInvited(browser: Browser, baseURL: string | undefined, name: string) {
  const ownerContext = await newBrowser(browser, baseURL);
  const owner = await ownerContext.newPage();
  await owner.goto(`/setup#${SETUP_SECRET}`);
  await expect(owner.getByRole("heading", { name: "First room" })).toBeVisible();
  const made = await ownerContext.request.post("/api/owner/invites", { data: { name } });
  expect(made.status(), "the invite was refused").toBe(200);
  const { invite } = (await made.json()) as CreateInviteAnswer;
  const memberContext = await newBrowser(browser, baseURL);
  const member = await memberContext.newPage();
  return { owner, room: owner.url(), member, code: invite.code };
}

/** A media message on its way: the instance's change or the page's request, by its type. */
type OnItsWay = { from: "instance" | "page"; type: string };

/**
 * Routes `page`'s sockets through the test. Each opens only once `opening` resolves, and
 * nothing passes either way while `online` is false, nor does a socket opened meanwhile
 * reach anything. With `cutAt`, the network goes dead just before the next such message
 * arrives, which is lost with it: its socket passes nothing again, and the instance never
 * hears it close, as on a real drop. `cut` settles then, and the network is back at once for
 * the next socket the page opens. The next `failedAnswers` answers to a pull are said to have
 * failed, and the page hears of no step of a replacement after one until it asks for another,
 * as when the media server fails them (the instance's side is in test/blocked.test.ts).
 * The next `failedReplacements` replacements the page asks for are said not to have been made,
 * and never reach the instance. `dropped` holds the word that a connection was let go of
 * until it resolves. `asked` is what the page has asked for in the media area, by type.
 * With `lateWatch`, the network goes dead at the page's next watch, which the instance acts on
 * only once the page is back: as when the media server is making the pull all the while.
 */
async function routed(page: Page) {
  let wasCut = () => {};
  const network = {
    online: true,
    opening: Promise.resolve(),
    cutAt: null as OnItsWay | null,
    /** How many answers the page has heard are taken. */
    answered: 0,
    failedAnswers: 0,
    failedReplacements: 0,
    dropped: Promise.resolve(),
    asked: [] as (string | undefined)[],
    lateWatch: false,
    cut: new Promise<void>((resolve) => (wasCut = resolve)),
  };
  let late: string | Buffer | null = null;
  await page.routeWebSocket(/\/api\/socket/, async (socket) => {
    await network.opening;
    if (!network.online) return;
    const instance = socket.connectToServer();
    let dead = false;
    let stopped = false;
    const passes = (from: OnItsWay["from"], message: string | Buffer) => {
      const { type, change, request } = JSON.parse(String(message)) as { type: string; change?: { type: string }; request?: { type?: string } };
      if (type === "media" && network.cutAt?.from === from && (change ?? request)?.type === network.cutAt.type) {
        network.cutAt = null;
        dead = true;
        wasCut();
      }
      if (from === "page" && network.lateWatch && type === "watching" && request?.type === "watch") {
        network.lateWatch = false;
        late = message;
        dead = true;
        wasCut();
      }
      if (from === "page" && type === "media") network.asked.push(request?.type);
      if (from === "page" && request?.type === "replace") {
        stopped = false;
        if (network.failedReplacements > 0) {
          network.failedReplacements--;
          socket.send(JSON.stringify({ type: "media", change: { type: "unavailable", connection: "receiving", reason: "failed" } }));
          return false;
        }
      }
      if (from === "instance" && change?.type === "dropped") {
        void network.dropped.then(() => socket.send(message));
        return false;
      }
      if (from === "instance" && change?.type === "answered" && network.failedAnswers > 0) {
        network.failedAnswers--;
        stopped = true;
        socket.send(JSON.stringify({ type, change: { ...change, failed: true } }));
        return false;
      }
      if (from === "instance" && type === "media" && stopped) return false;
      const passed = network.online && !dead;
      if (passed && change?.type === "answered") network.answered++;
      return passed;
    };
    socket.onMessage((message) => {
      if (passes("page", message)) instance.send(message);
    });
    instance.onMessage((message) => {
      if (passes("instance", message)) socket.send(message);
      if (!dead && late && (JSON.parse(String(message)) as { type: string }).type === "state") {
        instance.send(late);
        late = null;
      }
    });
    socket.onClose((code, reason) => {
      if (network.online && !dead) void instance.close({ code, reason });
    });
  });
  return network;
}

/** `name` joined in the first room beside the owner, their sockets routed through the test. */
async function ownerAndRouted(browser: Browser, baseURL: string | undefined, name: string) {
  const { owner, room, member, code } = await ownerAndInvited(browser, baseURL, name);
  const network = await routed(member);
  await member.goto(`/invite/${code}`);
  await member.getByRole("button", { name: `Join as ${name}` }).click();
  await expect(member).toHaveURL(room);
  await expect(owner.getByRole("region", { name: "Here" }).getByRole("button", { name: `Follow ${name}` })).toBeVisible();
  return { owner, member, network };
}

test("a click on Share webcam before the room's socket has opened still shares", async ({ browser, baseURL }) => {
  const { owner, room, member: kim, code } = await ownerAndInvited(browser, baseURL, "Kim");
  await kim.goto(`/invite/${code}`);
  await kim.getByRole("button", { name: "Join as Kim" }).click();
  await expect(kim).toHaveURL(room);

  // A reload whose socket takes a moment to open: the button is there before the room is.
  const network = await routed(kim);
  let open = () => {};
  network.opening = new Promise((resolve) => (open = resolve));
  await kim.reload();
  await inBar(kim).getByRole("button", { name: "Share webcam" }).click();
  open();

  await expect(inBar(kim).getByRole("button", { name: "Stop sharing your webcam" })).toBeVisible();
  await expect(owner.getByRole("region", { name: "Here" }).getByRole("button", { name: "Watch Kim’s webcam" })).toBeVisible();

  // Pages close before their browsers, so each member leaves cleanly.
  await kim.close();
  await owner.close();
});

/** Reads the fake media client's control on `page`. */
function fake(page: Page): Promise<Pick<FakeMediaControl, "asked" | "connections">> {
  return page.evaluate(() => {
    const control = (globalThis as unknown as { graeaeFakeMedia: FakeMediaControl }).graeaeFakeMedia;
    return { asked: control.asked, connections: control.connections };
  });
}

test("a member whose connection drops keeps watching and sharing, and gets both back after the grace period", async ({
  browser,
  baseURL,
}) => {
  test.setTimeout(150_000);
  const { owner, room, member: ines, code } = await ownerAndInvited(browser, baseURL, "Ines");
  const network = await routed(ines);
  await ines.goto(`/invite/${code}`);
  await ines.getByRole("button", { name: "Join as Ines" }).click();
  await expect(ines).toHaveURL(room);
  const ownerHere = owner.getByRole("region", { name: "Here" });
  const ownerStage = owner.getByRole("main", { name: "Stage" });
  const inesStage = ines.getByRole("main", { name: "Stage" });
  await expect(ownerHere.getByRole("button", { name: "Follow Ines" })).toBeVisible();

  // Ines watches the owner's webcam, and shares a webcam and a screen; the owner watches Ines's webcam.
  await inBar(owner).getByRole("button", { name: "Share webcam" }).click();
  await ines.getByRole("region", { name: "Here" }).getByRole("button", { name: "Watch Owner’s webcam" }).click();
  const ownersPicture = inesStage.getByRole("img", { name: "Owner’s webcam, with no picture" });
  await expect(ownersPicture).toBeVisible();
  // She also watches the owner's screen, sent at two qualities, at 720p by choice.
  await owner.evaluate(() => {
    (globalThis as unknown as { graeaeFakeMedia: FakeMediaControl }).graeaeFakeMedia.twoQualities = true;
  });
  await inBar(owner).getByRole("button", { name: "Share screen" }).click();
  await owner.getByRole("dialog", { name: "Before you pick" }).getByRole("button", { name: "Choose what to share" }).click();
  await ines.getByRole("region", { name: "Here" }).getByRole("button", { name: "Watch Owner’s screen" }).click();
  const quality = inesStage.getByRole("radiogroup", { name: "Quality of Owner’s screen" });
  await quality.getByRole("radio", { name: "720p" }).click();
  await expect(quality.getByRole("radio", { name: "720p" })).toBeChecked();
  await inBar(ines).getByRole("button", { name: "Share webcam" }).click();
  await inBar(ines).getByRole("button", { name: "Share screen" }).click();
  await ines.getByRole("dialog", { name: "Before you pick" }).getByRole("button", { name: "Choose what to share" }).click();
  await expect(inBar(ines).getByRole("button", { name: "Stop sharing your webcam" })).toBeVisible();
  await expect(inBar(ines).getByRole("button", { name: "Stop sharing your screen" })).toBeVisible();
  await ownerHere.getByRole("button", { name: "Watch Ines’s webcam" }).click();
  const inesPicture = ownerStage.getByRole("img", { name: "Ines’s webcam, with no picture" });
  await expect(inesPicture).toBeVisible();
  await expect(ines.getByText("Owner watching")).toBeVisible();
  expect(await fake(ines)).toMatchObject({ connections: { sending: 1, receiving: 1 }, asked: [expect.anything()] });

  // Ines's network drops. Her stage keeps what it shows, and says so within a few seconds.
  network.online = false;
  const reconnecting = inesStage.getByText("Reconnecting…");
  await expect(reconnecting).toBeVisible({ timeout: 10_000 });
  await expect(ownersPicture).toBeVisible();

  // After about 10 seconds the owner sees the mark on each of Ines's shares, and keeps watching.
  await expect(ownerHere.getByRole("button", { name: "Stop watching Ines’s webcam, reconnecting" })).toBeVisible({
    timeout: 15_000,
  });
  await expect(ownerHere.getByRole("button", { name: "Watch Ines’s screen, reconnecting" })).toBeVisible();
  await expect(inesPicture).toBeVisible();
  if (process.env.GRAEAE_SCREENSHOTS) {
    for (const colorScheme of ["dark", "light"] as const) {
      for (const [who, page] of [["owner", owner], ["ines", ines]] as const) {
        // The app is dark unless "You" says otherwise, whatever the system prefers.
        await page.evaluate(`document.documentElement.classList.toggle("dark", ${colorScheme === "dark"})`);
        await page.screenshot({ path: `${process.env.GRAEAE_SCREENSHOTS}/reconnecting-${who}-${colorScheme}.png` });
      }
    }
  }

  // The grace period runs out: Ines leaves, and her shares end.
  await expect(ownerHere.getByRole("button", { name: /^Follow Ines/ })).toHaveCount(0, { timeout: 30_000 });
  await expect(inesPicture).toHaveCount(0);

  // Ines's network is back. Her stage is as it was, and her shares start again with no picker.
  network.online = true;
  await expect(reconnecting).toHaveCount(0, { timeout: 15_000 });
  await expect(ownersPicture).toBeVisible();
  await expect(quality.getByRole("radio", { name: "720p" })).toBeChecked();
  await expect(ownerHere.getByRole("button", { name: "Watch Ines’s webcam" })).toBeVisible();
  await expect(ownerHere.getByRole("button", { name: "Watch Ines’s screen" })).toBeVisible();
  await expect(inBar(ines).getByRole("button", { name: "Stop sharing your webcam" })).toBeVisible();
  await expect(inBar(ines).getByRole("button", { name: "Stop sharing your screen" })).toBeVisible();
  expect(await fake(ines)).toMatchObject({ connections: { sending: 2, receiving: 2 }, asked: [expect.anything()] });

  // Nobody who watched Ines's webcam before is carried over.
  await expect(inesPicture).toHaveCount(0);
  await expect(ines.getByText("Owner watching")).toHaveCount(0);
  await expect(ines.getByText("No one watching").first()).toBeVisible();

  await ines.close();
  await owner.close();
});

test("a sharer whose network drops silently for a few seconds keeps her share, her media connection and her viewers", async ({
  browser,
  baseURL,
}) => {
  test.setTimeout(60_000);
  const { owner, room, member: rhea, code } = await ownerAndInvited(browser, baseURL, "Rhea");
  const network = await routed(rhea);
  await rhea.goto(`/invite/${code}`);
  await rhea.getByRole("button", { name: "Join as Rhea" }).click();
  await expect(rhea).toHaveURL(room);
  const ownerHere = owner.getByRole("region", { name: "Here" });
  await inBar(rhea).getByRole("button", { name: "Share webcam" }).click();
  await expect(inBar(rhea).getByRole("button", { name: "Stop sharing your webcam" })).toBeVisible();
  await ownerHere.getByRole("button", { name: "Watch Rhea’s webcam" }).click();
  const picture = owner.getByRole("main", { name: "Stage" }).getByRole("img", { name: "Rhea’s webcam, with no picture" });
  await expect(picture).toBeVisible();
  await expect(rhea.getByText("Owner watching")).toBeVisible();

  // Her network drops the way a real one does: the instance never hears her socket close.
  network.online = false;
  await expect(ownerHere.getByRole("button", { name: "Stop watching Rhea’s webcam, reconnecting" })).toBeVisible({
    timeout: 15_000,
  });
  network.online = true;

  // Back in time, she is the same tab: the share, its connection and its viewer are as they were.
  // Exact, as the name while she is reconnecting begins the same way.
  await expect(ownerHere.getByRole("button", { name: "Stop watching Rhea’s webcam", exact: true })).toBeVisible({ timeout: 15_000 });
  await expect(rhea.getByRole("main", { name: "Stage" }).getByText("Reconnecting…")).toHaveCount(0);
  await expect(inBar(rhea).getByRole("button", { name: "Stop sharing your webcam" })).toBeVisible();
  await expect(rhea.getByText("Owner watching")).toBeVisible();
  await expect(picture).toBeVisible();
  expect(await fake(rhea)).toMatchObject({ connections: { sending: 1, receiving: 0 } });

  await rhea.close();
  await owner.close();
});

test("a sharer's tab tells the instance when its media connection falters and recovers", async ({ browser, baseURL }) => {
  const { owner, room, member: kit, code } = await ownerAndInvited(browser, baseURL, "Kit");
  const sent: string[] = [];
  kit.on("websocket", (socket) => socket.on("framesent", (frame) => sent.push(String(frame.payload))));
  await kit.goto(`/invite/${code}`);
  await kit.getByRole("button", { name: "Join as Kit" }).click();
  await expect(kit).toHaveURL(room);
  await inBar(kit).getByRole("button", { name: "Share webcam" }).click();
  await expect(inBar(kit).getByRole("button", { name: "Stop sharing your webcam" })).toBeVisible();

  await kit.evaluate(() => (globalThis as unknown as { graeaeFakeMedia: FakeMediaControl }).graeaeFakeMedia.falter("sending"));
  await expect.poll(() => sent).toContainEqual(JSON.stringify({ type: "media", request: { type: "faltering" } }));
  await kit.evaluate(() => (globalThis as unknown as { graeaeFakeMedia: FakeMediaControl }).graeaeFakeMedia.recover("sending"));
  await expect.poll(() => sent).toContainEqual(JSON.stringify({ type: "media", request: { type: "recovered" } }));
  await expect(inBar(kit).getByRole("button", { name: "Stop sharing your webcam" })).toBeVisible();

  await kit.close();
  await owner.close();
});

test("a sharer's tab restarts a media connection the browser gave up on, until a restart finds a path", async ({ browser, baseURL }) => {
  const { owner, room, member: tove, code } = await ownerAndInvited(browser, baseURL, "Tove");
  const sent: string[] = [];
  tove.on("websocket", (socket) => socket.on("framesent", (frame) => sent.push(String(frame.payload))));
  await tove.goto(`/invite/${code}`);
  await tove.getByRole("button", { name: "Join as Tove" }).click();
  await expect(tove).toHaveURL(room);
  await inBar(tove).getByRole("button", { name: "Share webcam" }).click();
  await expect(inBar(tove).getByRole("button", { name: "Stop sharing your webcam" })).toBeVisible();
  await owner.getByRole("region", { name: "Here" }).getByRole("button", { name: "Watch Tove’s webcam" }).click();
  await expect(tove.getByText("Owner watching")).toBeVisible();
  const media = (act: (control: FakeMediaControl) => unknown) =>
    tove.evaluate(`(${act.toString()})(globalThis.graeaeFakeMedia)`) as Promise<unknown>;
  const restarts = () => media((control) => control.restarts) as Promise<number>;
  const faltering = JSON.stringify({ type: "media", request: { type: "faltering" } });
  const recovered = JSON.stringify({ type: "media", request: { type: "recovered" } });

  // The browser looking for another path by itself is left to it.
  await media((control) => control.falter("sending"));
  await expect.poll(() => sent).toContainEqual(faltering);
  await tove.waitForTimeout(1_500);
  expect(await restarts()).toBe(0);

  // The browser gives up: the tab restarts the connection, and tries again while no restart finds a path.
  await media((control) => (control.restartFails = true));
  await media((control) => control.fail("sending"));
  await expect.poll(restarts, { timeout: 10_000 }).toBeGreaterThanOrEqual(2);
  expect(sent).not.toContainEqual(recovered);

  // The network is back: the next restart finds a path, and nothing was ended or carried anywhere.
  await media((control) => (control.restartFails = false));
  await expect.poll(() => sent, { timeout: 10_000 }).toContainEqual(recovered);
  await expect(inBar(tove).getByRole("button", { name: "Stop sharing your webcam" })).toBeVisible();
  await expect(tove.getByText("Owner watching")).toBeVisible();
  expect(await media((control) => control.connections)).toEqual({ sending: 1, receiving: 0 });
  const settled = await restarts();
  await tove.waitForTimeout(2_000);
  expect(await restarts()).toBe(settled);

  await tove.close();
  await owner.close();
});

test("a sharer's tab stops restarting a failed media connection once the instance has ended its share", async ({ browser, baseURL }) => {
  test.setTimeout(90_000);
  const { owner, room, member: wren, code } = await ownerAndInvited(browser, baseURL, "Wren");
  await wren.goto(`/invite/${code}`);
  await wren.getByRole("button", { name: "Join as Wren" }).click();
  await expect(wren).toHaveURL(room);
  await inBar(wren).getByRole("button", { name: "Share webcam" }).click();
  await expect(inBar(wren).getByRole("button", { name: "Stop sharing your webcam" })).toBeVisible();
  const media = (act: (control: FakeMediaControl) => unknown) =>
    wren.evaluate(`(${act.toString()})(globalThis.graeaeFakeMedia)`) as Promise<unknown>;
  const restarts = () => media((control) => control.restarts) as Promise<number>;

  // The network stays down: no restart finds a path, and after 30 seconds the instance ends the share.
  await media((control) => (control.restartFails = true));
  await media((control) => control.fail("sending"));
  await expect(owner.getByRole("region", { name: "Here" }).getByRole("button", { name: "Watch Wren’s webcam" })).toBeVisible();
  await expect(inBar(wren).getByRole("button", { name: "Share webcam" })).toBeEnabled({ timeout: 45_000 });
  await expect(owner.getByRole("region", { name: "Here" }).getByRole("button", { name: "Watch Wren’s webcam" })).toHaveCount(0);

  // The connection is gone, so nothing is restarted any more.
  const tried = await restarts();
  expect(tried).toBeGreaterThanOrEqual(2);
  await wren.waitForTimeout(5_000);
  expect(await restarts()).toBe(tried);

  await wren.close();
  await owner.close();
});

test("a watcher's tab replaces a receiving connection the browser gave up on, and keeps watching", async ({ browser, baseURL }) => {
  const { owner, room, member: juno, code } = await ownerAndInvited(browser, baseURL, "Juno");
  const sent: string[] = [];
  juno.on("websocket", (socket) => socket.on("framesent", (frame) => sent.push(String(frame.payload))));
  await juno.goto(`/invite/${code}`);
  await juno.getByRole("button", { name: "Join as Juno" }).click();
  await expect(juno).toHaveURL(room);
  await inBar(owner).getByRole("button", { name: "Share webcam" }).click();
  await juno.getByRole("region", { name: "Here" }).getByRole("button", { name: "Watch Owner’s webcam" }).click();
  const picture = juno.getByRole("main", { name: "Stage" }).getByRole("img", { name: "Owner’s webcam, with no picture" });
  await expect(picture).toBeVisible();
  await expect(owner.getByText("Juno watching")).toBeVisible();
  const media = (act: (control: FakeMediaControl) => unknown) =>
    juno.evaluate(`(${act.toString()})(globalThis.graeaeFakeMedia)`) as Promise<unknown>;

  // A receiving connection that falters says nothing: the 30-second rule is the sending connection's.
  await media((control) => control.falter("receiving"));
  await juno.waitForTimeout(1_000);
  expect(sent.filter((frame) => frame.includes('"faltering"'))).toEqual([]);

  // The browser gives up on it: the tab replaces it, and the owner's webcam moves over.
  await media((control) => control.fail("receiving"));
  await expect.poll(() => media((control) => control.replacements), { timeout: 10_000 }).toBe(1);
  expect(sent).toContainEqual(JSON.stringify({ type: "media", request: { type: "replace" } }));
  expect(await media((control) => [control.connections, control.restarts])).toEqual([{ sending: 0, receiving: 2 }, 0]);
  await expect(picture).toBeVisible();
  await expect(owner.getByText("Juno watching")).toBeVisible();
  await expect(juno.getByRole("main", { name: "Stage" }).getByText("Reconnecting…")).toHaveCount(0);
  await juno.waitForTimeout(2_000);
  expect(await media((control) => control.replacements)).toBe(1);

  await juno.close();
  await owner.close();
});

test("a share whose connection's answer was lost with the network starts at the second press", async ({ browser, baseURL }) => {
  test.setTimeout(60_000);
  const { owner, member: zora, network } = await ownerAndRouted(browser, baseURL, "Zora");
  const share = inBar(zora).getByRole("button", { name: "Share webcam" });

  network.cutAt = { from: "instance", type: "connected" };
  await share.click();
  await network.cut;
  await expect(inBar(zora).getByText("Your webcam share didn’t start. Try again.")).toBeVisible({ timeout: 15_000 });
  // It says so as the socket is lost: pressed before the next one is there, nothing can go out.
  await expect(zora.getByRole("main", { name: "Stage" }).getByText("Reconnecting…")).toHaveCount(0, { timeout: 15_000 });
  await share.click();

  await expect(inBar(zora).getByRole("button", { name: "Stop sharing your webcam" })).toBeVisible({ timeout: 15_000 });
  await expect(owner.getByRole("region", { name: "Here" }).getByRole("button", { name: "Watch Zora’s webcam" })).toBeVisible();

  await zora.close();
  await owner.close();
});

test("a share whose `published` was lost with the network ends once its sharer is back, who can share again", async ({ browser, baseURL }) => {
  test.setTimeout(60_000);
  const { owner, member: zelda, network } = await ownerAndRouted(browser, baseURL, "Zelda");
  const watch = owner.getByRole("region", { name: "Here" }).getByRole("button", { name: "Watch Zelda’s webcam" });
  const share = inBar(zelda).getByRole("button", { name: "Share webcam" });

  network.cutAt = { from: "instance", type: "published" };
  await share.click();
  await network.cut;
  // Live for the owner, with nothing sent, until Zelda's page is back on a socket.
  await expect(watch).toBeVisible();
  await expect(inBar(zelda).getByText("Your webcam share didn’t start. Try again.")).toBeVisible({ timeout: 15_000 });
  await expect(watch).toHaveCount(0, { timeout: 15_000 });

  // The next goes out on a connection of its own: the first one's never had a browser on it.
  await share.click();
  await expect(inBar(zelda).getByRole("button", { name: "Stop sharing your webcam" })).toBeVisible();
  await expect(watch).toBeVisible();
  expect(await fake(zelda)).toMatchObject({ connections: { sending: 2 } });

  await zelda.close();
  await owner.close();
});

test("a second share whose `published` was lost with the network ends alone, and the first carries on", async ({ browser, baseURL }) => {
  test.setTimeout(60_000);
  const { owner, member: nara, network } = await ownerAndRouted(browser, baseURL, "Nara");
  const here = owner.getByRole("region", { name: "Here" });
  await inBar(nara).getByRole("button", { name: "Share webcam" }).click();
  await here.getByRole("button", { name: "Watch Nara’s webcam" }).click();
  const watched = here.getByRole("button", { name: "Stop watching Nara’s webcam", exact: true });
  await expect(watched).toBeVisible();

  network.cutAt = { from: "instance", type: "published" };
  await inBar(nara).getByRole("button", { name: "Share screen" }).click();
  await nara.getByRole("dialog", { name: "Before you pick" }).getByRole("button", { name: "Choose what to share" }).click();
  await network.cut;
  const screen = here.getByRole("button", { name: "Watch Nara’s screen" });
  await expect(screen).toBeVisible();
  await expect(screen).toHaveCount(0, { timeout: 20_000 });

  await expect(watched).toBeVisible();
  await expect(inBar(nara).getByRole("button", { name: "Stop sharing your webcam" })).toBeVisible();
  await inBar(nara).getByRole("button", { name: "Share screen" }).click();
  await expect(screen).toBeVisible();
  expect(await fake(nara)).toMatchObject({ connections: { sending: 1 } });

  await nara.close();
  await owner.close();
});

/** `name` watching the owner's webcam, whose screen is live too, with their sockets routed through the test. */
async function watchingTheWebcam(browser: Browser, baseURL: string | undefined, name: string) {
  const setup = await ownerAndRouted(browser, baseURL, name);
  const { owner, member, network } = setup;
  await inBar(owner).getByRole("button", { name: "Share webcam" }).click();
  await inBar(owner).getByRole("button", { name: "Share screen" }).click();
  await owner.getByRole("dialog", { name: "Before you pick" }).getByRole("button", { name: "Choose what to share" }).click();
  const here = member.getByRole("region", { name: "Here" });
  await here.getByRole("button", { name: "Watch Owner’s webcam" }).click();
  const stage = member.getByRole("main", { name: "Stage" });
  const pictures = {
    webcam: stage.getByRole("img", { name: "Owner’s webcam, with no picture" }),
    screen: stage.getByRole("img", { name: "Owner’s screen, with no picture" }),
  };
  await expect(pictures.webcam).toBeVisible();
  // Its picture is there before the word on its answer, which is not the one these journeys lose.
  await expect.poll(() => network.answered).toBe(1);
  const made = () =>
    member.evaluate(() => {
      const { connections, replacements } = (globalThis as unknown as { graeaeFakeMedia: FakeMediaControl }).graeaeFakeMedia;
      return { receiving: connections.receiving, replacements };
    });
  return { ...setup, watchScreen: here.getByRole("button", { name: "Watch Owner’s screen" }), pictures, made };
}

for (const { name, what, cutAt } of [
  { name: "Zilda", what: "whose offer was lost with the network", cutAt: { from: "instance", type: "pulled" } },
  { name: "Zuri", what: "whose answer was lost with the network", cutAt: { from: "page", type: "answer" } },
  { name: "Zita", what: "whose offer comes only after the network was lost and is back", cutAt: null },
] as const) {
  test(`a watch ${what} has its picture once the page is back, on a new connection`, async ({ browser, baseURL }) => {
    test.setTimeout(60_000);
    const { owner, member, network, watchScreen, pictures, made } = await watchingTheWebcam(browser, baseURL, name);

    if (cutAt) network.cutAt = cutAt;
    else network.lateWatch = true;
    await watchScreen.click();
    await network.cut;

    await expect.poll(made, { timeout: 20_000 }).toEqual({ receiving: 2, replacements: 1 });
    await expect(pictures.screen).toBeVisible();
    await expect(pictures.webcam).toBeVisible();
    await expect(owner.getByText(`${name} watching`).first()).toBeVisible();
    // Once is enough.
    await member.waitForTimeout(3_000);
    expect(await made()).toEqual({ receiving: 2, replacements: 1 });

    await member.close();
    await owner.close();
  });
}

test("a watch whose answer went through keeps its connection when only the word of it was lost with the network", async ({ browser, baseURL }) => {
  test.setTimeout(60_000);
  const { owner, member: zenon, network, watchScreen, pictures, made } = await watchingTheWebcam(browser, baseURL, "Zenon");
  let states = 0;
  zenon.on("websocket", () => states++);

  network.cutAt = { from: "instance", type: "answered" };
  await watchScreen.click();
  await network.cut;
  await expect.poll(() => states, { timeout: 15_000 }).toBeGreaterThan(0);
  await zenon.waitForTimeout(3_000);

  await expect(pictures.screen).toBeVisible();
  await expect(pictures.webcam).toBeVisible();
  expect(await made()).toEqual({ receiving: 1, replacements: 0 });

  // Two watches asked for together, one after the other on the one connection.
  const only = zenon.getByRole("region", { name: "Here" });
  await only.getByRole("button", { name: "Stop watching Owner’s screen" }).click();
  await only.getByRole("button", { name: "Stop watching Owner’s webcam" }).click();
  await expect(pictures.webcam).toHaveCount(0);
  await only.getByRole("button", { name: "Watch Owner’s webcam" }).click();
  await watchScreen.click();
  await expect(pictures.webcam).toBeVisible();
  await expect(pictures.screen).toBeVisible();
  expect(await made()).toEqual({ receiving: 1, replacements: 0 });

  await zenon.close();
  await owner.close();
});

test("a watch whose answer the media server failed replaces its connection, and again when a step of that fails", async ({ browser, baseURL }) => {
  test.setTimeout(60_000);
  const { owner, member: zaira, network, watchScreen, pictures, made } = await watchingTheWebcam(browser, baseURL, "Zaira");

  // The watch's own answer, then that of the first replacement's first step.
  network.failedAnswers = 2;
  await watchScreen.click();

  await expect.poll(made, { timeout: 15_000 }).toEqual({ receiving: 3, replacements: 2 });
  await expect(pictures.screen).toBeVisible();
  await expect(pictures.webcam).toBeVisible();
  await zaira.waitForTimeout(3_000);
  expect(await made()).toEqual({ receiving: 3, replacements: 2 });

  await zaira.close();
  await owner.close();
});

test("a replacement cut short by the network is asked for again until one is made", async ({ browser, baseURL }) => {
  test.setTimeout(60_000);
  const { owner, member: zola, network, pictures, made } = await watchingTheWebcam(browser, baseURL, "Zola");

  // Zola's page is on the new connection by then, and never hears that it is done.
  network.cutAt = { from: "instance", type: "replaced" };
  await zola.evaluate(() => (globalThis as unknown as { graeaeFakeMedia: FakeMediaControl }).graeaeFakeMedia.fail("receiving"));
  await network.cut;
  network.failedReplacements = 1;

  await expect.poll(made, { timeout: 20_000 }).toEqual({ receiving: 3, replacements: 2 });
  await expect(pictures.webcam).toBeVisible();
  await zola.waitForTimeout(3_000);
  expect(await made()).toEqual({ receiving: 3, replacements: 2 });

  await zola.close();
  await owner.close();
});

test("a share pressed while the page lets go of one it never heard go live starts on the new connection", async ({ browser, baseURL }) => {
  test.setTimeout(60_000);
  const { owner, member: zadie, network } = await ownerAndRouted(browser, baseURL, "Zadie");
  const share = inBar(zadie).getByRole("button", { name: "Share webcam" });
  let heard = () => {};
  network.dropped = new Promise((resolve) => (heard = resolve));

  network.cutAt = { from: "instance", type: "published" };
  await share.click();
  await network.cut;
  await expect.poll(() => network.asked, { timeout: 15_000 }).toContain("reconnect");
  await share.click();
  heard();

  await expect(inBar(zadie).getByRole("button", { name: "Stop sharing your webcam" })).toBeVisible();
  await expect(owner.getByRole("region", { name: "Here" }).getByRole("button", { name: "Watch Zadie’s webcam" })).toBeVisible();
  await expect(zadie.getByText("Your webcam share didn’t start. Try again.")).toHaveCount(0);
  expect(await fake(zadie)).toMatchObject({ connections: { sending: 2 } });

  await zadie.close();
  await owner.close();
});
