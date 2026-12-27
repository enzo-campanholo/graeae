// What the empty stage says of a share that left it, or never came to it, though its viewer did
// not let it go. The media is fake, and the owner's sockets go through the test where a journey
// loses an answer. Journeys share one instance; the members here are Queli, Raul, Tito, Ruth,
// Davi, Duda, Dora, Dina, Rute and Rick, whom no other journey uses.

import { expect, test, type Browser, type BrowserContext, type Page, type WebSocketRoute } from "@playwright/test";
import type { CreateInviteAnswer, PeopleAnswer, UsageAnswer } from "../../src/shared/api.ts";
import type { FakeMediaControl } from "../../src/app/lib/media/fake-control.ts";
import { HEARTBEAT, LOST_CLOSE_CODE as LOST } from "../../src/shared/socket/heartbeat.ts";
import { inBar, leave, SETUP_SECRET } from "./app.ts";

const opened: BrowserContext[] = [];
test.afterEach(async () => {
  await leave(opened);
});

interface Line {
  /** Nothing goes either way, as on a lost network. */
  cut: boolean;
  /** How many sockets that reached the instance the page has closed, or given up as lost. */
  closed: number;
  /** What becomes of the next requests to watch. */
  watch: "reaches the instance" | "is refused" | "is lost";
  /** How long each of the next offers takes to arrive, in milliseconds. */
  late: number[];
  /** The next such message is lost, and with it the network, or only the socket it was on. */
  loses: { message: "pulled" | "answer"; and: "the network" | "its socket" } | null;
  /** Tells the page of `share` moved to its new share by a hand-over, with an offer of its pull. */
  moves: (share: { member: string; kind: string }) => void;
  /** The next state has nothing on the stage, as one told while a hand-over moves its watch does. */
  movesWatch: boolean;
  /** No replacement connection can be made, as while the media server is failing. */
  noReplacement: boolean;
}

/** Puts `page`'s sockets through a line the test can cut. */
async function routed(page: Page): Promise<Line> {
  const line: Line = { cut: false, closed: 0, watch: "reaches the instance", late: [], loses: null, moves: () => {}, movesWatch: false, noReplacement: false };
  /** Whether `type` is the message the line loses, which takes the line or `socket` with it. */
  const lost = (type: string | undefined, socket: WebSocketRoute, instance: WebSocketRoute) => {
    if (!line.loses || type !== line.loses.message) return false;
    if (line.loses.and === "the network") line.cut = true;
    else void socket.close({ code: LOST });
    line.loses = null;
    void instance.close({ code: LOST });
    return true;
  };
  await page.routeWebSocket(/\/api\/socket/, (socket) => {
    if (line.cut) return;
    const instance = socket.connectToServer();
    line.moves = (share) => socket.send(JSON.stringify({ type: "media", change: { type: "moved", share, offer: "v=0 an offer", video: "9" } }));
    socket.onMessage((message) => {
      if (line.cut) return;
      const { type, request } = JSON.parse(String(message)) as { type: string; request?: { type: string; share?: unknown } };
      if (type === "watching" && request?.type === "watch" && line.watch !== "reaches the instance") {
        if (line.watch === "is refused") socket.send(JSON.stringify({ type: "media", change: { type: "pull-refused", share: request.share } }));
        return;
      }
      if (type === "media" && lost(request?.type, socket, instance)) return;
      if (type === "media" && request?.type === "replace" && line.noReplacement) {
        socket.send(JSON.stringify({ type: "media", change: { type: "unavailable", connection: "receiving", reason: "failed" } }));
        return;
      }
      instance.send(message);
    });
    let turn = Promise.resolve();
    instance.onMessage((message) => {
      if (line.cut) return;
      const { type, change } = JSON.parse(String(message)) as { type: string; change?: { type: string } };
      if (type === "state" && line.movesWatch) {
        line.movesWatch = false;
        const told = JSON.parse(String(message)) as { state: { watching: { stage: unknown[] } } };
        told.state.watching.stage = [];
        return socket.send(JSON.stringify(told));
      }
      // A late offer holds up what comes after it, but the page still hears that the line is up.
      if (type === HEARTBEAT.answer.type) return socket.send(message);
      if (lost(change?.type, socket, instance)) return;
      const wait = change?.type === "pulled" ? line.late.shift() : undefined;
      if (wait !== undefined) turn = turn.then(() => new Promise((resolve) => setTimeout(resolve, wait)));
      void turn.then(() => {
        if (!line.cut) socket.send(message);
      });
    });
    socket.onClose((code, reason) => {
      line.closed++;
      if (!line.cut) void instance.close({ code, reason });
    });
  });
  return line;
}

async function ownerInRoom(browser: Browser, baseURL: string | undefined) {
  const context = await browser.newContext({ baseURL });
  opened.push(context);
  const owner = await context.newPage();
  const line = await routed(owner);
  await owner.goto(`/setup#${SETUP_SECRET}`);
  await expect(owner.getByRole("heading", { name: "First room" })).toBeVisible();
  const room = owner.url();

  /** A member who shares their webcam. */
  async function join(name: string) {
    const made = await context.request.post("/api/owner/invites", { data: { name } });
    expect(made.status(), "the invite was refused").toBe(200);
    const { invite } = (await made.json()) as CreateInviteAnswer;
    const theirs = await browser.newContext({ baseURL });
    opened.push(theirs);
    const page = await theirs.newPage();
    const line = await routed(page);
    await page.goto(`/invite/${invite.code}`);
    await page.getByRole("button", { name: `Join as ${name}` }).click();
    await expect(page.getByRole("link", { name: `${name} · you` })).toBeVisible();
    await shareWebcam(page);
    return { page, line };
  }
  return { context, owner, line, room, join };
}

async function shareWebcam(page: Page) {
  await inBar(page).getByRole("button", { name: "Share webcam" }).click();
  await expect(page.getByRole("button", { name: "Stop sharing your webcam" })).toBeVisible();
}

/** The parts of `page`'s room these journeys look at. */
function roomOf(page: Page) {
  const stage = page.getByRole("main", { name: "Stage" });
  return {
    stage,
    heading: (name: string) => stage.getByRole("heading", { name, exact: true }),
    watch: (name: string) => page.getByRole("region", { name: "Here" }).getByRole("button", { name: `Watch ${name}’s webcam` }),
    follow: (name: string) => page.getByRole("region", { name: "Here" }).getByRole("button", { name: `Follow ${name}` }),
    picture: (name: string) => stage.getByRole("img", { name: `${name}’s webcam, with no picture` }),
    said: (text: string) => page.getByRole("status").filter({ hasText: text }),
  };
}

/** Everything `page`'s status regions come to say from now on, in order. */
async function heard(page: Page): Promise<() => Promise<string>> {
  await page.evaluate(`window.__heard = []; new MutationObserver((changes) => {
    for (const { target } of changes) {
      const region = (target.nodeType === 1 ? target : target.parentElement)?.closest("p[role=status]");
      if (region?.textContent.trim()) window.__heard.push(region.textContent.trim());
    }
  }).observe(document.body, { subtree: true, childList: true, characterData: true }); undefined`);
  return () => page.evaluate<string>("window.__heard.join(' | ')");
}

const NOTHING = "You’re not watching anything yet.";

test("a share that ends as you watch it is named, until your next choice or a share comes back", async ({ browser, baseURL }) => {
  const { owner, line, join } = await ownerInRoom(browser, baseURL);
  const { heading, watch, follow, picture, said, stage } = roomOf(owner);
  const queli = await join("Queli");
  const raul = await join("Raul");
  const ended = heading("Queli’s webcam share ended.");

  // Stopped, with Raul's still live: the stage offers hers.
  await watch("Queli").click();
  await expect(picture("Queli")).toBeVisible();
  const words = await heard(owner);
  await queli.page.getByRole("button", { name: "Stop sharing your webcam" }).click();
  await expect(ended).toBeVisible();
  await expect(said("Queli’s webcam share ended.")).toHaveCount(1);
  await expect(stage.getByText("Pick a share to watch it, or watch everything.")).toBeVisible();

  // Shared again, it is still what happened, until it is back on the stage and let go of.
  await shareWebcam(queli.page);
  await expect(watch("Queli")).toBeVisible();
  await expect(ended).toBeVisible();
  // What changes in the room meanwhile does not say it again.
  await expect.poll(words).toContain("Queli’s webcam is live");
  expect((await words()).split("Queli’s webcam share ended.")).toHaveLength(2);
  await watch("Queli").click();
  await expect(picture("Queli")).toBeVisible();
  await owner.getByRole("button", { name: "Stop watching Queli’s webcam" }).first().click();
  await expect(heading(NOTHING)).toBeVisible();

  // The last to leave is named, not the first.
  await owner.getByRole("button", { name: "Watch everything" }).first().click();
  await expect(picture("Raul")).toBeVisible();
  await queli.page.getByRole("button", { name: "Stop sharing your webcam" }).click();
  await expect(picture("Queli")).toHaveCount(0);
  await raul.page.getByRole("button", { name: "Stop sharing your webcam" }).click();
  await expect(heading("Raul’s webcam share ended.")).toBeVisible();
  await expect(stage.getByText("Share your screen or webcam, and whoever is here can watch it.")).toBeVisible();
  // Let go of, nobody is.
  await owner.getByRole("button", { name: "Watch nothing" }).click();
  await expect(heading("No one is sharing yet.")).toBeVisible();

  // Following, the stage says of the member what it always has.
  await shareWebcam(raul.page);
  await follow("Raul").click();
  await expect(picture("Raul")).toBeVisible();
  await raul.page.getByRole("button", { name: "Stop sharing your webcam" }).click();
  await expect(heading("Raul isn’t sharing anything now.")).toBeVisible();

  // Ended while the viewer's own line was down.
  await shareWebcam(queli.page);
  await watch("Queli").click();
  await expect(picture("Queli")).toBeVisible();
  const { closed } = line;
  line.cut = true;
  await queli.page.getByRole("button", { name: "Stop sharing your webcam" }).click();
  await expect(owner.getByText("Reconnecting…")).toBeVisible({ timeout: 10_000 });
  // The line drops for good what a real network would send again on the same socket, so it comes
  // back only once the page has given that socket up.
  await expect.poll(() => line.closed).toBe(closed + 1);
  line.cut = false;
  await expect(ended).toBeVisible({ timeout: 10_000 });

  // A closed window.
  await shareWebcam(queli.page);
  await watch("Queli").click();
  await expect(picture("Queli")).toBeVisible();
  await queli.page.close();
  await expect(ended).toBeVisible();
});

test("a sharer whose connection is lost for good is named too, and with both your own shares live the stage asks for none", async ({ browser, baseURL }) => {
  test.setTimeout(75_000);
  const { owner, join } = await ownerInRoom(browser, baseURL);
  const { heading, watch, picture, stage } = roomOf(owner);

  await shareWebcam(owner);
  await expect(heading("Only you are sharing.")).toBeVisible();
  await expect(stage.getByText("Share your screen or webcam, and whoever is here can watch it.")).toBeVisible();
  await inBar(owner).getByRole("button", { name: "Share screen" }).click();
  await owner.getByRole("dialog", { name: "Before you pick" }).getByRole("button", { name: "Choose what to share" }).click();
  await expect(owner.getByRole("button", { name: "Stop sharing your screen" })).toBeVisible();
  await expect(heading("Only you are sharing.")).toBeVisible();
  await expect(stage.getByText("Whoever is here can watch what you share.")).toBeVisible();
  await expect(stage.getByText(/^Share your/)).toHaveCount(0);

  const tito = await join("Tito");
  await watch("Tito").click();
  await expect(picture("Tito")).toBeVisible();
  tito.line.cut = true;
  await expect(heading("Tito’s webcam share ended.")).toBeVisible({ timeout: 45_000 });
});

test("a share the instance refuses, or that brings no picture in 15 seconds, is named with what to do", async ({ browser, baseURL }) => {
  test.setTimeout(90_000);
  const { context, owner, line, room, join } = await ownerInRoom(browser, baseURL);
  const { heading, watch, follow, picture, said, stage } = roomOf(owner);
  await join("Ruth");
  const unopened = "Ruth’s webcam didn’t open.";

  // Refused.
  line.watch = "is refused";
  await watch("Ruth").click();
  await expect(heading(unopened)).toBeVisible();
  await expect(said(unopened)).toHaveCount(1);
  await expect(stage.getByText("Pick it again to try once more.")).toBeVisible();
  // It is there to pick again, for a viewer who followed Ruth too, who is sharing.
  await follow("Ruth").click();
  await expect(heading(unopened)).toBeVisible();
  line.watch = "reaches the instance";
  await stage.getByRole("button", { name: "Watch Ruth, webcam" }).click();
  await expect(picture("Ruth")).toBeVisible();
  // One that has no picture to show is not one that never came.
  const since = Date.now();

  // In three more tabs of the owner's: a watch whose answer never comes, one that arrives with no
  // frame, and one that arrives so once the viewer has been told and has picked it again.
  const lost = await context.newPage();
  const lostLine = await routed(lost);
  const blank = await context.newPage();
  const slow = await context.newPage();
  const slowLine = await routed(slow);
  for (const page of [blank, slow]) {
    await page.addInitScript(() => {
      const { MediaStream } = globalThis as unknown as { MediaStream: new () => unknown };
      (globalThis as { graeaeFakeMedia?: Partial<FakeMediaControl> }).graeaeFakeMedia = { picture: () => new MediaStream() };
    });
  }
  await Promise.all([lost, blank, slow].map((page) => page.goto(room)));
  lostLine.watch = "is lost";
  slowLine.late = [20_000];
  for (const page of [lost, blank, slow]) {
    await roomOf(page).watch("Ruth").click();
    await expect(roomOf(page).stage.getByRole("figure")).toHaveCount(1);
  }
  await lost.waitForTimeout(12_000);
  for (const page of [lost, blank, slow]) await expect(roomOf(page).stage.getByRole("figure")).toHaveCount(1);
  await expect(roomOf(slow).heading(unopened)).toBeVisible({ timeout: 8_000 });
  await roomOf(slow).stage.getByRole("button", { name: "Watch Ruth, webcam" }).click();
  await expect(roomOf(slow).stage.getByRole("figure")).toHaveCount(1);
  for (const page of [lost, blank]) await expect(roomOf(page).heading(unopened)).toBeVisible({ timeout: 8_000 });
  await expect(blank.getByRole("region", { name: "Here" }).getByRole("button", { name: "Watch Ruth’s webcam" })).toBeVisible();
  expect(Date.now() - since).toBeGreaterThan(15_000);
  await expect(roomOf(slow).heading(unopened)).toBeVisible({ timeout: 25_000 });
  await expect(picture("Ruth")).toBeVisible();
});

const DIDNT_OPEN = /didn’t open/;

test("“Watch everything” gives each share its time from its own turn, and a watch never answered holds up the next no more than 25 seconds", async ({ browser, baseURL }) => {
  test.setTimeout(90_000);
  const { owner, line, join } = await ownerInRoom(browser, baseURL);
  const { picture, watch, stage } = roomOf(owner);
  await join("Davi");
  await join("Duda");
  const words = await heard(owner);

  // Within its 15 seconds each, though the second comes 21 seconds after the click.
  line.late = [11_000, 10_000];
  await owner.getByRole("button", { name: "Watch everything" }).first().click();
  await expect(picture("Davi")).toBeVisible({ timeout: 13_000 });
  await expect(picture("Duda")).toBeVisible({ timeout: 13_000 });
  expect(await words()).not.toMatch(DIDNT_OPEN);
  await owner.getByRole("button", { name: "Watch nothing" }).click();
  await expect(stage.getByRole("figure")).toHaveCount(0);

  line.watch = "is lost";
  await watch("Davi").click();
  await expect(stage.getByRole("figure")).toHaveCount(1);
  line.watch = "reaches the instance";
  await watch("Duda").click();
  await expect(picture("Duda")).toBeVisible({ timeout: 28_000 });
});

test("a share on its way as the connection is lost is back with it, and is never said not to have opened", async ({ browser, baseURL }) => {
  test.setTimeout(90_000);
  const { owner, line, join } = await ownerInRoom(browser, baseURL);
  const { picture, watch, stage } = roomOf(owner);
  await join("Dora");
  const words = await heard(owner);

  // Its socket alone, with the offer: the next one is there at once.
  line.loses = { message: "pulled", and: "its socket" };
  await watch("Dora").click();
  await expect.poll(() => line.loses).toBe(null);
  await expect(picture("Dora")).toBeVisible({ timeout: 15_000 });
  expect(await words()).not.toMatch(DIDNT_OPEN);
  await owner.getByRole("button", { name: "Watch nothing" }).click();
  await expect(stage.getByRole("figure")).toHaveCount(0);

  // The network, for longer than a share has to open.
  const shows = (stream: boolean) =>
    owner.evaluate(`graeaeFakeMedia.picture = ${stream ? "() => new MediaStream()" : "undefined"}; undefined`);
  await shows(true);
  line.loses = { message: "answer", and: "the network" };
  await watch("Dora").click();
  await expect(owner.getByText("Reconnecting…")).toBeVisible({ timeout: 10_000 });
  await owner.waitForTimeout(13_000);
  await expect(stage.getByRole("figure")).toHaveCount(1);
  await shows(false);
  line.cut = false;
  await expect(picture("Dora")).toBeVisible({ timeout: 20_000 });
  expect(await words()).not.toMatch(DIDNT_OPEN);
});

test("what the usage budget stops is not said to have failed to open", async ({ browser, baseURL }) => {
  const { context, owner, join } = await ownerInRoom(browser, baseURL);
  const { picture, watch, stage } = roomOf(owner);
  await join("Dina");
  await owner.addInitScript(() => {
    (globalThis as { graeaeFakeMedia?: Partial<FakeMediaControl> }).graeaeFakeMedia = { reportEvery: 1_000 };
  });
  await owner.reload();
  await watch("Dina").click();
  await expect(picture("Dina")).toBeVisible();
  const words = await heard(owner);
  const budget = async (gigabytes: number) =>
    expect((await context.request.put("/api/owner/usage/budget", { data: { gigabytes } })).status()).toBe(200);
  const used = ((await (await context.request.get("/api/owner/usage")).json()) as UsageAnswer).used;
  try {
    // Just above what earlier journeys used, which one report then goes past.
    const limit = Math.ceil(used / 1e9) + 1;
    await budget(limit);
    await owner.evaluate(`graeaeFakeMedia.bytes = ${limit * 1e9 - used + 1e8}; undefined`);
    await expect(stage.getByText("This month’s usage budget is used up.")).toBeVisible({ timeout: 15_000 });
    expect(await words()).not.toMatch(DIDNT_OPEN);
  } finally {
    await budget(1_000);
  }
});

test("a share a hand-over moves as its watcher's socket opens again is on the stage", async ({ browser, baseURL }) => {
  const { context, owner, line, join } = await ownerInRoom(browser, baseURL);
  const { picture, watch, heading } = roomOf(owner);
  await join("Rute");
  await watch("Rute").click();
  await expect(picture("Rute")).toBeVisible();
  const { people } = (await (await context.request.get("/api/owner/people")).json()) as PeopleAnswer;
  const share = { member: people.find(({ name }) => name === "Rute")!.id, kind: "webcam" };

  line.movesWatch = true;
  line.loses = { message: "answer", and: "its socket" };
  line.moves(share);
  await expect(heading(NOTHING)).toBeVisible({ timeout: 10_000 });
  line.moves(share);
  await expect(picture("Rute")).toBeVisible();
});

test("a share waiting for a connection the media server cannot make is said not to have opened, and opens once it can", async ({ browser, baseURL }) => {
  test.setTimeout(90_000);
  const { owner, line, join } = await ownerInRoom(browser, baseURL);
  const { picture, watch, heading, stage } = roomOf(owner);
  await join("Rick");
  await owner.evaluate("graeaeFakeMedia.picture = () => new MediaStream(); undefined");
  line.noReplacement = true;
  line.loses = { message: "answer", and: "its socket" };
  await watch("Rick").click();
  await owner.waitForTimeout(16_000);
  // Its replacement had its time too: it may only have been slow.
  await expect(stage.getByRole("figure")).toHaveCount(1);
  await expect(heading("Rick’s webcam didn’t open.")).toBeVisible({ timeout: 25_000 });

  await owner.evaluate("graeaeFakeMedia.picture = undefined; undefined");
  line.noReplacement = false;
  await watch("Rick").click();
  await expect(picture("Rick")).toBeVisible({ timeout: 15_000 });
});
