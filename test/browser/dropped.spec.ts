import { expect, test, type Browser, type BrowserContext, type Page } from "@playwright/test";
import type { CreateInviteAnswer } from "../../src/shared/api.ts";
import type { FakeMediaControl } from "../../src/app/lib/media/fake-control.ts";
import { inBar, leave, SETUP_SECRET } from "./app.ts";

// Media through dropped connections. A member's socket is routed through the test, which
// can hold its opening or stop passing anything either way, as on a dropped network. The
// media on both sides is fake. Members Kim, Hana, Ines, Rhea, Tove and
// Wren are this file's alone.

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
  return { owner, room: owner.url(), ...(await invited(browser, baseURL, owner, name)) };
}

/** `name` invited by `owner`, and about to join from a page of their own. */
async function invited(browser: Browser, baseURL: string | undefined, owner: Page, name: string) {
  const made = await owner.context().request.post("/api/owner/invites", { data: { name } });
  expect(made.status(), "the invite was refused").toBe(200);
  const { invite } = (await made.json()) as CreateInviteAnswer;
  const memberContext = await newBrowser(browser, baseURL);
  const member = await memberContext.newPage();
  return { member, code: invite.code };
}

/**
 * Routes `page`'s sockets through the test. Each opens only once `opening` resolves, and
 * nothing passes either way while `online` is false, nor does a socket opened meanwhile
 * reach anything.
 */
async function routed(page: Page) {
  const network = { online: true, opening: Promise.resolve() };
  await page.routeWebSocket(/\/api\/socket/, async (socket) => {
    await network.opening;
    if (!network.online) return;
    const instance = socket.connectToServer();
    socket.onMessage((message) => {
      if (network.online) instance.send(message);
    });
    instance.onMessage((message) => {
      if (network.online) socket.send(message);
    });
    socket.onClose((code, reason) => {
      if (network.online) void instance.close({ code, reason });
    });
  });
  return network;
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

// Two waits of 30 seconds, the grace period and the end of a faltering share, pass at once:
// Ines's network drops as Wren's media connection fails. Neither watches the other.
test("a member whose connection drops keeps watching and sharing, and gets both back after the grace period; a sharer's tab stops restarting a failed media connection once the instance has ended its share", async ({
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
  await expect(ownerHere.getByRole("button", { name: "Ines" })).toBeVisible();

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

  // Wren shares a webcam too.
  const { member: wren, code: wrensCode } = await invited(browser, baseURL, owner, "Wren");
  await wren.goto(`/invite/${wrensCode}`);
  await wren.getByRole("button", { name: "Join as Wren" }).click();
  await expect(wren).toHaveURL(room);
  await inBar(wren).getByRole("button", { name: "Share webcam" }).click();
  await expect(inBar(wren).getByRole("button", { name: "Stop sharing your webcam" })).toBeVisible();
  const media = (act: (control: FakeMediaControl) => unknown) =>
    wren.evaluate(`(${act.toString()})(globalThis.graeaeFakeMedia)`) as Promise<unknown>;
  const restarts = () => media((control) => control.restarts) as Promise<number>;

  // Wren's media connection fails and stays down: no restart finds a path.
  await media((control) => (control.restartFails = true));
  await media((control) => control.fail("sending"));
  await expect(ownerHere.getByRole("button", { name: "Watch Wren’s webcam" })).toBeVisible();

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
  await expect(ownerHere.getByRole("button", { name: /^Ines/ })).toHaveCount(0, { timeout: 30_000 });
  await expect(inesPicture).toHaveCount(0);

  // After 30 seconds without a path, the instance has ended Wren's share. The connection is
  // gone, so nothing is restarted any more: counted here, and again at the end.
  await expect(inBar(wren).getByRole("button", { name: "Share webcam" })).toBeEnabled({ timeout: 45_000 });
  await expect(ownerHere.getByRole("button", { name: "Watch Wren’s webcam" })).toHaveCount(0);
  const tried = await restarts();
  expect(tried).toBeGreaterThanOrEqual(2);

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

  await wren.waitForTimeout(5_000);
  expect(await restarts()).toBe(tried);

  await wren.close();
  await ines.close();
  await owner.close();
});

test("a sharer whose network drops silently shows as reconnecting after about 10 seconds, and is back with her share, her media connection and her viewers", async ({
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
  const rheaRow = ownerHere.getByRole("button", { name: /^Rhea/ });
  await expect(rheaRow).not.toContainText("reconnecting");

  // Hana is there too and shares nothing, and drops with her.
  const { member: hana, code: hanasCode } = await invited(browser, baseURL, owner, "Hana");
  const hanasNetwork = await routed(hana);
  await hana.goto(`/invite/${hanasCode}`);
  await hana.getByRole("button", { name: "Join as Hana" }).click();
  await expect(hana).toHaveURL(room);
  const hanaRow = ownerHere.getByRole("button", { name: /^Hana/ });
  await expect(hanaRow).not.toContainText("reconnecting");

  // Her network drops the way a real one does: the instance never hears her socket close.
  // She is present and unmarked for the first few seconds; marked about 10 seconds after
  // the last heartbeat heard, which came up to 5 seconds before the drop.
  network.online = false;
  hanasNetwork.online = false;
  await rhea.waitForTimeout(4_000);
  await expect(rheaRow).not.toContainText("reconnecting");
  await expect(hanaRow).not.toContainText("reconnecting");
  await expect(rheaRow).toContainText("· reconnecting", { timeout: 15_000 });
  await expect(hanaRow).toContainText("· reconnecting", { timeout: 15_000 });
  await expect(ownerHere.getByRole("button", { name: "Stop watching Rhea’s webcam, reconnecting" })).toBeVisible();

  // The folded bar shows the mark too, in the avatar's name. Her tab keeps trying by
  // itself; once the network is back, the mark goes.
  await owner.getByRole("button", { name: "Hide the bar" }).click();
  await expect(owner.getByRole("button", { name: "Follow Rhea, sharing, reconnecting" })).toBeVisible();
  await expect(owner.getByRole("button", { name: "Follow Hana, reconnecting" })).toBeVisible();
  network.online = true;
  hanasNetwork.online = true;
  await expect(owner.getByRole("button", { name: "Follow Rhea, sharing", exact: true })).toBeVisible({ timeout: 15_000 });
  await expect(owner.getByRole("button", { name: "Follow Hana", exact: true })).toBeVisible({ timeout: 15_000 });
  await owner.getByRole("button", { name: "Show the bar" }).click();
  await expect(rheaRow).not.toContainText("reconnecting");
  await expect(hanaRow).not.toContainText("reconnecting");
  await expect(rhea.getByRole("region", { name: "Here" }).getByRole("button", { name: "Owner" })).toBeVisible();

  // Back in time, she is the same tab: the share, its connection and its viewer are as they were.
  // Exact, as the name while she is reconnecting begins the same way.
  await expect(ownerHere.getByRole("button", { name: "Stop watching Rhea’s webcam", exact: true })).toBeVisible();
  await expect(rhea.getByRole("main", { name: "Stage" }).getByText("Reconnecting…")).toHaveCount(0);
  await expect(inBar(rhea).getByRole("button", { name: "Stop sharing your webcam" })).toBeVisible();
  await expect(rhea.getByText("Owner watching")).toBeVisible();
  await expect(picture).toBeVisible();
  expect(await fake(rhea)).toMatchObject({ connections: { sending: 1, receiving: 0 } });

  await hana.close();
  await rhea.close();
  await owner.close();
});

test("a sharer's tab leaves a media connection that recovers by itself alone, and restarts one the browser gave up on, until a restart finds a path", async ({ browser, baseURL }) => {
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

  // It finds one: the tab says so by itself, with nothing restarted, and the share is as it was.
  await media((control) => control.recover("sending"));
  await expect.poll(() => sent).toContainEqual(recovered);
  expect(await restarts()).toBe(0);
  await expect(inBar(tove).getByRole("button", { name: "Stop sharing your webcam" })).toBeVisible();

  // It falters again, and this time the browser gives up: the tab restarts the connection, and tries again while no restart finds a path.
  sent.length = 0;
  await media((control) => (control.restartFails = true));
  await media((control) => control.falter("sending"));
  await expect.poll(() => sent).toContainEqual(faltering);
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
