// A receiving connection left with an offer nobody will answer (ticket 68). The media
// server takes no other pull into a session until the browser answers its last offer, and
// closing the pulled tracks does not change that (`docs/media-server.md`). A pull closed
// before its offer reached the tab, outside a replacement, blocks the tab's connection:
// its watches play on, and the tab's next watch pulls nothing into it, but is refused as
// blocked, so the tab replaces the connection and asks again. So does an offer that did go
// to the tab and was never answered, or whose answer the media server failed (road to 1.0,
// ticket 05); and a tab with a share on its stage left so is told, to replace it at once.
// Tabs are driven only through their sockets; the fake media server plays the 406
// (`oneOfferAtATime`).

import { describe, expect, it, vi } from "vitest";
import type { LiveShare, ServerMessage } from "../src/shared/socket/index.ts";
import { startInstance, type TestInstance } from "./harness.ts";
import {
  addMember,
  addSecondBrowser,
  connectMedia,
  FAKE_ANSWER,
  FAKE_OFFER,
  FAKE_VIDEO_MID,
  setUpOwner,
  shareWebcam,
  startScreen,
  startWatching,
  startWebcam,
  stopWatching,
  stopWebcam,
  watch,
} from "./steps.ts";
import { openRoom, type Tab } from "./sockets.ts";

const SECOND = 1000;

/**
 * The owner watching Bia's screen, shared from her laptop with her webcam, which the
 * owner does not watch yet. The connections are made in order: the laptop's sending, the
 * owner's receiving. The media server takes no pull on a connection whose last offer is
 * unanswered, as the real one does.
 */
async function watchingBiasScreen() {
  const instance = await startInstance();
  instance.media.oneOfferAtATime();
  const owner = instance.browser();
  const room = await setUpOwner(owner);
  const { browser: bia } = await addMember(instance, owner, "Bia");
  const { tab: ownerTab } = await openRoom(owner, room);
  const { tab: laptop, state } = await openRoom(bia, room);
  await settle(ownerTab); // Bia arrived
  await shareWebcam(laptop);
  startScreen(laptop, { audio: null, video: "2" });
  expect(await laptop.next()).toMatchObject({ type: "media", change: { type: "published", kind: "screen" } });
  await settle(laptop);
  await settle(ownerTab);
  const biasWebcam: LiveShare = { member: state.people.you.id, kind: "webcam" };
  const biasScreen: LiveShare = { member: state.people.you.id, kind: "screen" };
  await connectMedia(ownerTab, "receiving");
  await watch(ownerTab, biasScreen);
  await settle(laptop); // the owner is watching it
  return { instance, owner, bia, room, ownerTab, laptop, biasWebcam, biasScreen };
}

/** Lets every request already sent reach the instance and be answered: a heartbeat's answer comes after them all. */
async function settle(tab: Tab) {
  await tab.heartbeat();
  while (tab.queued().length > 0) await tab.next();
}

/** Reads `tab`'s messages up to and including the first that `matches`, returning all of them. */
async function until(tab: Tab, matches: (message: ServerMessage) => boolean): Promise<ServerMessage[]> {
  const read: ServerMessage[] = [];
  for (;;) {
    const message = await tab.next();
    read.push(message);
    if (matches(message)) return read;
  }
}

const isMedia = (type: string) => (message: ServerMessage) => message.type === "media" && message.change.type === type;

/** Answers `tab`'s pulls until the replacement ends, `replaced` or, carrying nothing, `dropped`; every message it read on the way. */
async function answerUntilDone(tab: Tab): Promise<ServerMessage[]> {
  const read: ServerMessage[] = [];
  for (;;) {
    const message = await tab.next();
    read.push(message);
    if (isMedia("replaced")(message) || isMedia("dropped")(message)) return read;
    if (isMedia("pulled")(message)) tab.send({ type: "media", request: { type: "answer", answer: FAKE_ANSWER } });
  }
}

/**
 * Has `tab` watch `share` as the page does when its receiving connection is blocked: the
 * watch is refused as blocked, the tab replaces the connection, answering each step, and
 * asks again. Returns the shares the replacement pulled.
 */
async function watchPastTheBlock(tab: Tab, share: LiveShare): Promise<LiveShare[]> {
  startWatching(tab, share);
  expect(await tab.next()).toEqual({ type: "media", change: { type: "pull-refused", share, blocked: true } });
  tab.send({ type: "media", request: { type: "replace" } });
  expect(await tab.next()).toMatchObject({ type: "media", change: { type: "connected", connection: "receiving" } });
  const steps = await answerUntilDone(tab);
  expect(steps.at(-1)).toEqual({ type: "media", change: { type: "replaced" } });
  await watch(tab, share);
  return steps.flatMap((message) => (message.type === "media" && message.change.type === "pulled" ? [message.change.share] : []));
}

/** The names of the tracks open on each media connection, oldest connection first. */
function names(instance: TestInstance): string[][] {
  return instance.media.connections().map((tracks) => tracks.map((track) => track.name));
}

/** The pulls the media server refused, by the instance's logs: none, when no 406 was ever asked for. */
function refusedPulls(instance: TestInstance) {
  return instance.logs().filter((line) => line.event === "media-server" && line.op === "pull" && line.ok === false);
}

/** The lines the instance wrote of `event`. */
function lines(instance: TestInstance, event: string) {
  return instance.logs().filter((line) => line.source === "instance" && line.event === event);
}

/** Bia's laptop starts its webcam again, and the owner hears it go live. */
async function webcamAgain(laptop: Tab, ownerTab: Tab) {
  startWebcam(laptop);
  await until(laptop, isMedia("published"));
  await until(ownerTab, (message) => message.type === "shares" && message.change.type === "started");
  await settle(laptop);
}

/**
 * Case A: the owner asks to watch Bia's webcam, and she stops it while the media server
 * makes the pull. The pull returns, with an offer the owner never gets.
 */
async function blockedByAnEndedShare() {
  const setup = await watchingBiasScreen();
  const { instance, ownerTab, laptop, biasWebcam } = setup;
  const pull = instance.media.hold("pull", { done: true });
  startWatching(ownerTab, biasWebcam);
  await pull.reached;
  stopWebcam(laptop);
  await until(ownerTab, (message) => message.type === "shares" && message.change.type === "ended");
  pull.release();
  expect(await ownerTab.next()).toEqual({ type: "media", change: { type: "pull-refused", share: biasWebcam } });
  await settle(laptop);
  return setup;
}

/** Checks the owner ends with both of Bia's shares on the stage, both pulled onto a new connection, and no pull refused. */
async function bothOnANewConnection(setup: Awaited<ReturnType<typeof watchingBiasScreen>>, ownerTab: Tab) {
  const { instance, owner, room, biasWebcam, biasScreen } = setup;
  // The old connection holds nothing; the newest, the replacement, holds both pulls.
  await vi.waitFor(() => expect(names(instance)[1]).toEqual([]));
  const sent = names(instance)[0]!;
  expect(names(instance).at(-1)!.toSorted()).toEqual(sent.toSorted());
  expect(refusedPulls(instance)).toEqual([]);
  await ownerTab.drop();
  const { state } = await openRoom(owner, room, { tab: ownerTab.id });
  expect(state.watching.stage).toEqual([biasScreen, biasWebcam]);
}

describe("a receiving connection left with an offer nobody will answer", () => {
  it("is replaced on the next watch when the share ended while the media server made the pull", async () => {
    const setup = await blockedByAnEndedShare();
    const { instance, ownerTab, laptop, biasWebcam, biasScreen } = setup;
    expect(lines(instance, "media.blocked")).toEqual([
      expect.objectContaining({ why: "the share ended or the connection was replaced meanwhile", share: biasWebcam }),
    ]);

    await webcamAgain(laptop, ownerTab);
    expect(await watchPastTheBlock(ownerTab, biasWebcam)).toEqual([biasScreen]);

    // The replacement says why it was made.
    expect(lines(instance, "media.replacing")).toEqual([expect.objectContaining({ blocked: true })]);
    await bothOnANewConnection(setup, ownerTab);
  });

  it("is replaced on the next watch when the tab's socket dropped while the media server made the pull", async () => {
    const setup = await watchingBiasScreen();
    const { instance, owner, room, ownerTab, biasWebcam, biasScreen } = setup;
    const pull = instance.media.hold("pull", { done: true });
    startWatching(ownerTab, biasWebcam);
    await pull.reached;
    await ownerTab.drop();
    pull.release();
    await vi.waitFor(() => expect(lines(instance, "media.blocked")).toHaveLength(1));

    // Back within its grace period, on the same connection, with the screen still on the stage.
    const { tab: back, state } = await openRoom(owner, room, { tab: ownerTab.id });
    expect(state.watching.stage).toEqual([biasScreen]);
    expect(names(instance)[1]).toHaveLength(1);
    expect(await watchPastTheBlock(back, biasWebcam)).toEqual([biasScreen]);
    await bothOnANewConnection(setup, back);
  });

  it("is replaced on the next watch when a hand-over's new share ended while the move's pull was made", async () => {
    const setup = await watchingBiasScreen();
    const { instance, bia, room, ownerTab, laptop, biasWebcam, biasScreen } = setup;
    await watch(ownerTab, biasWebcam);
    await settle(laptop);
    const { other } = await addSecondBrowser(instance, bia);
    const { tab: phone } = await openRoom(other, room);
    await connectMedia(phone, "sending");
    await settle(ownerTab);
    await settle(laptop);

    // Bia hands her webcam over to her phone, and stops it there while the owner's move is pulled.
    const pull = instance.media.hold("pull", { done: true });
    phone.send({ type: "shares", request: { type: "start", kind: "webcam", offer: FAKE_OFFER, video: FAKE_VIDEO_MID, handOver: true } });
    await until(phone, isMedia("published"));
    await pull.reached;
    stopWebcam(phone);
    await vi.waitFor(() => expect(lines(instance, "share.ending")).toHaveLength(1));
    pull.release();
    await until(ownerTab, (message) => message.type === "watching" && message.change.type === "unwatched");
    expect(lines(instance, "media.blocked")).toEqual([
      expect.objectContaining({ why: "the new share ended while the watch was moved to it" }),
    ]);
    // The connection still carries the screen: kept, and nothing more is said.
    await ownerTab.heartbeat();
    expect(ownerTab.queued().filter((message) => message.type === "media")).toEqual([]);
    await settle(ownerTab);
    await settle(phone);

    await webcamAgain(phone, ownerTab);
    expect(await watchPastTheBlock(ownerTab, biasWebcam)).toEqual([biasScreen]);
    // The phone's webcam and the laptop's screen, both pulled onto the replacement.
    await vi.waitFor(() => expect(names(instance)[1]).toEqual([]));
    expect(names(instance).at(-1)!.toSorted()).toEqual([...names(instance)[0]!, ...names(instance)[2]!].toSorted());
    expect(refusedPulls(instance)).toEqual([]);
    await ownerTab.drop();
    const { state } = await openRoom(setup.owner, room, { tab: ownerTab.id });
    expect(state.watching.stage).toEqual([biasScreen, biasWebcam]);
  });

  it("is replaced on the next watch when the instance stopped while the media server made the pull", async () => {
    const setup = await watchingBiasScreen();
    const { instance, owner, room, ownerTab, biasWebcam, biasScreen } = setup;
    const pull = instance.media.hold("pull", { done: true });
    startWatching(ownerTab, biasWebcam);
    await pull.reached;

    await instance.restart();
    const { tab: back, state } = await openRoom(owner, room, { tab: ownerTab.id });
    expect(state.watching.stage).toEqual([biasScreen]);
    // The sweep closes the pull, and blocks the connection.
    await vi.waitFor(() => expect(lines(instance, "media.blocked")).toHaveLength(1));
    expect(names(instance)[1]).toHaveLength(1);

    expect(await watchPastTheBlock(back, biasWebcam)).toEqual([biasScreen]);
    await bothOnANewConnection(setup, back);
  });

  it("is replaced on a watch that comes before any sweep of the pull the instance stopped in", async () => {
    const setup = await watchingBiasScreen();
    const { instance, owner, room, ownerTab, biasWebcam, biasScreen } = setup;
    const pull = instance.media.hold("pull", { done: true });
    startWatching(ownerTab, biasWebcam);
    await pull.reached;
    const sweep = instance.media.hold("tracks");
    await instance.restart();
    const { tab: back } = await openRoom(owner, room, { tab: ownerTab.id });

    expect(await watchPastTheBlock(back, biasWebcam)).toEqual([biasScreen]);
    sweep.release();
    // Nothing is left on the old connection, the pull the instance never heard of among it.
    await bothOnANewConnection(setup, back);
  });

  it("is let go of on such a watch when it carries nothing else, and the tab makes a new one", async () => {
    const { instance, owner, room, ownerTab, laptop, biasWebcam, biasScreen } = await watchingBiasScreen();
    stopWatching(ownerTab, biasScreen);
    await until(ownerTab, (message) => message.type === "watching");
    await settle(laptop);
    const pull = instance.media.hold("pull", { done: true });
    startWatching(ownerTab, biasScreen);
    await pull.reached;
    const sweep = instance.media.hold("tracks");
    await instance.restart();
    const { tab: back } = await openRoom(owner, room, { tab: ownerTab.id });

    startWatching(back, biasWebcam);
    expect(await back.next()).toEqual({ type: "media", change: { type: "pull-refused", share: biasWebcam, blocked: true } });
    back.send({ type: "media", request: { type: "replace" } });
    expect((await answerUntilDone(back)).at(-1)).toEqual({ type: "media", change: { type: "dropped", connection: "receiving" } });
    await connectMedia(back, "receiving");
    await watch(back, biasWebcam);
    sweep.release();
    await vi.waitFor(() => expect(names(instance).slice(1).map((tracks) => tracks.length)).toEqual([0, 0, 1]));
    expect(refusedPulls(instance)).toEqual([]);
  });

  it("touches nothing until the next watch", async () => {
    const { instance, ownerTab, laptop } = await blockedByAnEndedShare();
    const screensPull = names(instance)[1];
    const connects = instance.media.calls("connect");

    for (let passed = 0; passed < 2 * 60 * SECOND; passed += 5 * SECOND) {
      await instance.clock.advance(5 * SECOND);
      await ownerTab.heartbeat();
      await laptop.heartbeat();
    }

    expect(ownerTab.queued()).toEqual([]);
    expect(instance.media.calls("connect")).toBe(connects);
    expect(names(instance)[1]).toEqual(screensPull);
    expect(lines(instance, "media.replacing")).toEqual([]);
  });

  it("is still replaced on the next watch after the instance is evicted", async () => {
    const setup = await blockedByAnEndedShare();
    const { instance, ownerTab, laptop, biasWebcam, biasScreen } = setup;

    await instance.evict();
    await webcamAgain(laptop, ownerTab);

    expect(await watchPastTheBlock(ownerTab, biasWebcam)).toEqual([biasScreen]);
    await bothOnANewConnection(setup, ownerTab);
  });

  it("is still replaced on the next watch after the instance restarts", async () => {
    const setup = await blockedByAnEndedShare();
    const { instance, owner, bia, room, ownerTab, laptop, biasWebcam, biasScreen } = setup;

    const swept = lines(instance, "restart.swept").length;
    await instance.restart();
    const { tab: back } = await openRoom(owner, room, { tab: ownerTab.id });
    const { tab: laptopBack } = await openRoom(bia, room, { tab: laptop.id });
    await vi.waitFor(() => expect(lines(instance, "restart.swept")).toHaveLength(swept + 1));
    await settle(back);
    await webcamAgain(laptopBack, back);

    expect(await watchPastTheBlock(back, biasWebcam)).toEqual([biasScreen]);
    await bothOnANewConnection(setup, back);
  });

  it("is no longer blocked once replaced for another reason", async () => {
    const { instance, ownerTab, laptop, biasWebcam } = await blockedByAnEndedShare();

    // The browser gives up on the connection, and the tab replaces it.
    ownerTab.send({ type: "media", request: { type: "replace" } });
    expect(await ownerTab.next()).toMatchObject({ type: "media", change: { type: "connected", connection: "receiving" } });
    await answerUntilDone(ownerTab);
    await webcamAgain(laptop, ownerTab);

    await watch(ownerTab, biasWebcam);
    expect(refusedPulls(instance)).toEqual([]);
  });

  it("is let go of when it carries nothing else, and the next watch makes a new one", async () => {
    const instance = await startInstance();
    instance.media.oneOfferAtATime();
    const owner = instance.browser();
    const room = await setUpOwner(owner);
    const { browser: bia } = await addMember(instance, owner, "Bia");
    const { tab: ownerTab } = await openRoom(owner, room);
    const { tab: laptop, state } = await openRoom(bia, room);
    await settle(ownerTab);
    await shareWebcam(laptop);
    await settle(ownerTab);
    const biasWebcam: LiveShare = { member: state.people.you.id, kind: "webcam" };
    await connectMedia(ownerTab, "receiving");
    const pull = instance.media.hold("pull", { done: true });
    startWatching(ownerTab, biasWebcam);
    await pull.reached;
    stopWebcam(laptop);
    await until(ownerTab, (message) => message.type === "shares" && message.change.type === "ended");
    pull.release();

    expect(await ownerTab.next()).toEqual({ type: "media", change: { type: "pull-refused", share: biasWebcam } });
    expect(await ownerTab.next()).toEqual({ type: "media", change: { type: "dropped", connection: "receiving" } });
    await webcamAgain(laptop, ownerTab);
    await connectMedia(ownerTab, "receiving");
    await watch(ownerTab, biasWebcam);
    expect(refusedPulls(instance)).toEqual([]);
  });

  it("is let go of on the next watch once its other watches have ended, and the tab makes a new one", async () => {
    const { instance, ownerTab, laptop, biasWebcam, biasScreen } = await blockedByAnEndedShare();
    // The owner stops watching the screen: its pull closes on the blocked connection.
    stopWatching(ownerTab, biasScreen);
    expect(await ownerTab.next()).toEqual({ type: "watching", change: { type: "unwatched", share: biasScreen } });
    await webcamAgain(laptop, ownerTab);

    startWatching(ownerTab, biasWebcam);
    expect(await ownerTab.next()).toEqual({ type: "media", change: { type: "dropped", connection: "receiving" } });
    expect(await ownerTab.next()).toEqual({ type: "media", change: { type: "pull-refused", share: biasWebcam, blocked: true } });
    await connectMedia(ownerTab, "receiving");
    await watch(ownerTab, biasWebcam);
    expect(refusedPulls(instance)).toEqual([]);
  });
});

/** Has `tab` ask to replace its receiving connection, as the page does, and answers each step. Returns the shares it pulled, once `replaced`. */
async function replace(tab: Tab): Promise<LiveShare[]> {
  tab.send({ type: "media", request: { type: "replace" } });
  expect(await tab.next()).toMatchObject({ type: "media", change: { type: "connected", connection: "receiving" } });
  const steps = await answerUntilDone(tab);
  expect(steps.at(-1)).toEqual({ type: "media", change: { type: "replaced" } });
  return steps.flatMap((message) => (message.type === "media" && message.change.type === "pulled" ? [message.change.share] : []));
}

/** What the full state `tab` got first says of its media connections. */
const mediaOf = (tab: Tab) => (tab.received()[0] as Extract<ServerMessage, { type: "state" }>).media;

/** The owner asks to watch Bia's webcam, and gets the offer, which is left unanswered. */
async function offered() {
  const setup = await watchingBiasScreen();
  startWatching(setup.ownerTab, setup.biasWebcam);
  expect(await setup.ownerTab.next()).toMatchObject({ type: "media", change: { type: "pulled", share: setup.biasWebcam } });
  await setup.ownerTab.next(); // watched
  return setup;
}

describe("a receiving connection whose last offer reached the tab, or was sent to it, and was never answered", () => {
  it("is said to be so to the tab back on a new socket, whose replacement has every share on its stage", async () => {
    const setup = await offered();
    const { instance, owner, room, ownerTab, biasWebcam, biasScreen } = setup;
    // The offer, or its answer, went into a socket the instance still holds open.
    const { tab: back, state } = await openRoom(owner, room, { tab: ownerTab.id });

    expect(mediaOf(back)).toEqual({ connected: ["receiving"], sending: [], unanswered: true });
    expect(state.watching.stage).toEqual([biasScreen, biasWebcam]);
    expect(await replace(back)).toEqual([biasScreen, biasWebcam]);
    expect(lines(instance, "media.replacing")).toEqual([expect.objectContaining({ blocked: true })]);
    await bothOnANewConnection(setup, back);
  });

  it("is replaced on the next watch, after a restart of the instance too", async () => {
    for (const restarted of [false, true]) {
      const setup = await offered();
      const { instance, owner, room, ownerTab, biasWebcam, biasScreen } = setup;
      if (restarted) await instance.restart();
      const { tab: back } = await openRoom(owner, room, { tab: ownerTab.id });
      // The tab lets go of the webcam, whose answer it gave up on, and watches it again.
      stopWatching(back, biasWebcam);
      expect(await back.next()).toEqual({ type: "watching", change: { type: "unwatched", share: biasWebcam } });

      expect(await watchPastTheBlock(back, biasWebcam)).toEqual([biasScreen]);
      await bothOnANewConnection(setup, back);
    }
  });

  it("is let go of on the next watch when it carries nothing else, and the tab makes a new one", async () => {
    const { instance, owner, room, ownerTab, biasWebcam, biasScreen } = await offered();
    const { tab: back } = await openRoom(owner, room, { tab: ownerTab.id });
    stopWatching(back, biasScreen);
    stopWatching(back, biasWebcam);
    await settle(back);
    expect(mediaOf((await openRoom(owner, room, { tab: ownerTab.id })).tab), "nothing on the stage waits for a picture").toEqual({
      connected: ["receiving"],
      sending: [],
    });
    const { tab: again } = await openRoom(owner, room, { tab: ownerTab.id });

    startWatching(again, biasWebcam);
    expect(await again.next()).toEqual({ type: "media", change: { type: "dropped", connection: "receiving" } });
    expect(await again.next()).toEqual({ type: "media", change: { type: "pull-refused", share: biasWebcam, blocked: true } });
    await connectMedia(again, "receiving");
    await watch(again, biasWebcam);
    expect(refusedPulls(instance)).toEqual([]);
  });

  it("is left alone when the answer went through and only `answered` was lost", async () => {
    const { instance, owner, room, ownerTab, biasScreen } = await offered();
    ownerTab.send({ type: "media", request: { type: "answer", answer: FAKE_ANSWER } });
    await settle(ownerTab); // the page never saw it

    const { tab: back } = await openRoom(owner, room, { tab: ownerTab.id });
    expect(mediaOf(back)).toEqual({ connected: ["receiving"], sending: [] });
    stopWatching(back, biasScreen);
    await settle(back);
    await watch(back, biasScreen);
    expect(refusedPulls(instance)).toEqual([]);
  });

  it("is left alone while a slow answer is on its way to the media server, and a watch waits for it", async () => {
    const { instance, owner, room, ownerTab, biasScreen } = await offered();
    const answer = instance.media.hold("renegotiate");
    ownerTab.send({ type: "media", request: { type: "answer", answer: FAKE_ANSWER } });
    await answer.reached;

    const { tab: back } = await openRoom(owner, room, { tab: ownerTab.id });
    expect(mediaOf(back)).toEqual({ connected: ["receiving"], sending: [] });
    stopWatching(back, biasScreen);
    await settle(back);
    startWatching(back, biasScreen);
    await back.heartbeat();
    expect(back.queued()).toEqual([]);
    answer.release();

    expect(await back.next()).toEqual({ type: "media", change: { type: "answered" } });
    expect(await back.next()).toMatchObject({ type: "media", change: { type: "pulled", share: biasScreen } });
    expect(refusedPulls(instance)).toEqual([]);
  });

  it("is left alone when the tab answers on its new socket after all", async () => {
    const { instance, owner, room, ownerTab, biasScreen } = await offered();
    const { tab: back } = await openRoom(owner, room, { tab: ownerTab.id });
    back.send({ type: "media", request: { type: "answer", answer: FAKE_ANSWER } });
    expect(await back.next()).toEqual({ type: "media", change: { type: "answered" } });
    stopWatching(back, biasScreen);
    await settle(back);

    await watch(back, biasScreen);
    expect(refusedPulls(instance)).toEqual([]);
  });

  it("is said to be so for a hand-over's offer once its socket is gone, and replaced on the next watch", async () => {
    const setup = await watchingBiasScreen();
    const { instance, owner, bia, room, ownerTab, biasWebcam, biasScreen } = setup;
    await watch(ownerTab, biasWebcam);
    const { other } = await addSecondBrowser(instance, bia);
    const { tab: phone } = await openRoom(other, room);
    await connectMedia(phone, "sending");
    phone.send({ type: "shares", request: { type: "start", kind: "webcam", offer: FAKE_OFFER, video: FAKE_VIDEO_MID, handOver: true } });
    await until(ownerTab, isMedia("moved"));

    const { tab: back } = await openRoom(owner, room, { tab: ownerTab.id });
    expect(mediaOf(back)).toMatchObject({ unanswered: true });
    stopWatching(back, biasWebcam);
    await settle(back);
    expect(await watchPastTheBlock(back, biasWebcam)).toEqual([biasScreen]);
    expect(refusedPulls(instance)).toEqual([]);
  });
});

describe("an answer the media server fails", () => {
  it("is said to the tab, whose next watch is refused as blocked until it replaces the connection", async () => {
    const setup = await offered();
    const { instance, ownerTab, biasWebcam, biasScreen } = setup;
    instance.media.fail("renegotiate");
    ownerTab.send({ type: "media", request: { type: "answer", answer: FAKE_ANSWER } });
    expect(await ownerTab.next()).toEqual({ type: "media", change: { type: "answered", failed: true } });
    stopWatching(ownerTab, biasWebcam);
    await settle(ownerTab);

    for (let press = 0; press < 3; press++) {
      startWatching(ownerTab, biasWebcam);
      expect(await ownerTab.next()).toEqual({ type: "media", change: { type: "pull-refused", share: biasWebcam, blocked: true } });
    }
    expect(await watchPastTheBlock(ownerTab, biasWebcam)).toEqual([biasScreen]);
    await bothOnANewConnection(setup, ownerTab);
  });

  it("has the next watch refused as blocked when the offer was a hand-over's too", async () => {
    const setup = await watchingBiasScreen();
    const { instance, bia, room, ownerTab, biasWebcam, biasScreen } = setup;
    const { other } = await addSecondBrowser(instance, bia);
    const { tab: phone } = await openRoom(other, room);
    await connectMedia(phone, "sending");
    await settle(ownerTab);
    await watch(ownerTab, biasWebcam);
    phone.send({ type: "shares", request: { type: "start", kind: "webcam", offer: FAKE_OFFER, video: FAKE_VIDEO_MID, handOver: true } });
    await until(ownerTab, isMedia("moved"));
    instance.media.fail("renegotiate");
    ownerTab.send({ type: "media", request: { type: "answer", answer: FAKE_ANSWER } });
    expect(await ownerTab.next()).toEqual({ type: "media", change: { type: "answered", failed: true } });
    stopWatching(ownerTab, biasWebcam);
    await settle(ownerTab);

    expect(await watchPastTheBlock(ownerTab, biasWebcam)).toEqual([biasScreen]);
    expect(refusedPulls(instance)).toEqual([]);
  });

  it("stops the replacement it was a step of, which loses no share, and the next one pulls them all", async () => {
    const setup = await watchingBiasScreen();
    const { instance, ownerTab, biasWebcam, biasScreen } = setup;
    await watch(ownerTab, biasWebcam);
    ownerTab.send({ type: "media", request: { type: "replace" } });
    await until(ownerTab, isMedia("pulled"));
    instance.media.fail("renegotiate");
    ownerTab.send({ type: "media", request: { type: "answer", answer: FAKE_ANSWER } });

    expect(await ownerTab.next()).toEqual({ type: "media", change: { type: "answered", failed: true } });
    await ownerTab.heartbeat();
    expect(ownerTab.queued()).toEqual([]);
    expect(await replace(ownerTab)).toEqual([biasScreen, biasWebcam]);
    await bothOnANewConnection(setup, ownerTab);
  });

  /** A replacement whose first step's answer the media server failed, and no other can be made after it. */
  async function noNewerReplacement() {
    const setup = await watchingBiasScreen();
    const { instance, ownerTab, laptop, biasScreen } = setup;
    ownerTab.send({ type: "media", request: { type: "replace" } });
    await until(ownerTab, isMedia("pulled"));
    instance.media.fail("renegotiate");
    ownerTab.send({ type: "media", request: { type: "answer", answer: FAKE_ANSWER } });
    await until(ownerTab, isMedia("answered"));
    await noOther(instance, ownerTab);
    await settle(laptop);
    return { ...setup, watched: biasScreen };
  }

  it("leaves the tab on the replacement it was a step of while no other can be made: a watch then pulls nothing onto the connection before it", async () => {
    const setup = await noNewerReplacement();
    const { instance, ownerTab, biasWebcam, biasScreen } = setup;
    const open = names(instance);
    for (let press = 0; press < 2; press++) {
      startWatching(ownerTab, biasWebcam);
      expect(await ownerTab.next()).toEqual({ type: "media", change: { type: "pull-refused", share: biasWebcam, blocked: true } });
      await noOther(instance, ownerTab);
    }
    expect(names(instance).slice(0, open.length)).toEqual(open);

    expect(await watchPastTheBlock(ownerTab, biasWebcam)).toEqual([biasScreen]);
    await bothOnANewConnection(setup, ownerTab);
  });

  it("has the share that step was of watched again after it was let go of, while no other replacement can be made", async () => {
    const { instance, ownerTab, watched } = await noNewerReplacement();
    stopWatching(ownerTab, watched);
    expect(await ownerTab.next()).toEqual({ type: "watching", change: { type: "unwatched", share: watched } });
    startWatching(ownerTab, watched);
    expect(await ownerTab.next()).toEqual({ type: "media", change: { type: "pull-refused", share: watched, blocked: true } });
    // The replacement carries nothing, so the tab makes a new one.
    ownerTab.send({ type: "media", request: { type: "replace" } });
    await until(ownerTab, isMedia("dropped"));
    await connectMedia(ownerTab, "receiving");
    await watch(ownerTab, watched);
    expect(refusedPulls(instance)).toEqual([]);
  });

  it("leaves a share handed over meanwhile to the next replacement, never moved onto the connection the tab has left", async () => {
    const setup = await watchingBiasScreen();
    const { instance, bia, room, ownerTab, laptop, biasWebcam, biasScreen } = setup;
    await watch(ownerTab, biasWebcam);
    await settle(laptop);
    ownerTab.send({ type: "media", request: { type: "replace" } });
    await until(ownerTab, isMedia("pulled"));
    instance.media.fail("renegotiate");
    ownerTab.send({ type: "media", request: { type: "answer", answer: FAKE_ANSWER } });
    await until(ownerTab, isMedia("answered"));
    await noOther(instance, ownerTab);

    const { other } = await addSecondBrowser(instance, bia);
    const { tab: phone } = await openRoom(other, room);
    await connectMedia(phone, "sending");
    phone.send({ type: "shares", request: { type: "start", kind: "webcam", offer: FAKE_OFFER, video: FAKE_VIDEO_MID, handOver: true } });
    await until(phone, isMedia("published"));
    await until(laptop, isMedia("handed-over"));
    await vi.waitFor(() => expect(lines(instance, "handover.moved")).toHaveLength(1));
    await ownerTab.heartbeat();
    expect(ownerTab.queued().filter((message) => message.type === "media" || message.type === "watching")).toEqual([]);

    ownerTab.send({ type: "media", request: { type: "replace" } });
    const steps = await answerUntilDone(ownerTab);
    expect(steps.flatMap((message) => (message.type === "media" && message.change.type === "pulled" ? [message.change.share] : []))).toEqual(
      expect.arrayContaining([biasScreen, biasWebcam]),
    );
    expect(steps.at(-1)).toEqual({ type: "media", change: { type: "replaced" } });
    expect(refusedPulls(instance)).toEqual([]);
  });
});

describe("a replacement cut short by a lost socket", () => {
  it("is still the connection the tab is on while no other can be made, whatever it carries by then", async () => {
    for (const when of ["the first step's pull", "the first step's answer"] as const) {
      const setup = await watchingBiasScreen();
      const { instance, owner, room, ownerTab, laptop, biasWebcam, biasScreen } = setup;
      const pull = when === "the first step's pull" ? instance.media.hold("pull", { done: true }) : null;
      ownerTab.send({ type: "media", request: { type: "replace" } });
      await until(ownerTab, isMedia("connected"));
      if (pull) await pull.reached;
      else await until(ownerTab, isMedia("pulled"));
      await ownerTab.drop();
      pull?.release();
      await settle(laptop);

      const { tab: back } = await openRoom(owner, room, { tab: ownerTab.id });
      await noOther(instance, back);
      startWatching(back, biasWebcam);
      expect(await back.next(), when).toEqual({ type: "media", change: { type: "pull-refused", share: biasWebcam, blocked: true } });
      expect(await watchPastTheBlock(back, biasWebcam)).toEqual([biasScreen]);
      expect(refusedPulls(instance)).toEqual([]);
    }
  });

  it("takes no watch when its tab never heard of it, which replaces it and watches after all", async () => {
    for (const lost of ["while it was made", "while its first step was pulled"] as const) {
      const setup = await watchingBiasScreen();
      const { instance, owner, room, ownerTab, laptop, biasWebcam, biasScreen } = setup;
      const held = instance.media.hold(lost === "while it was made" ? "connect" : "pull", { done: true });
      ownerTab.send({ type: "media", request: { type: "replace" } });
      await held.reached;
      // The tab is back before the media server has answered.
      const { tab: back } = await openRoom(owner, room, { tab: ownerTab.id });
      held.release();
      // The replacement is made, and what was pulled onto it is closed.
      await vi.waitFor(() => expect(lines(instance, "media.connected").filter((line) => line.replacement)).toHaveLength(1));
      if (lost === "while its first step was pulled") await vi.waitFor(() => expect(lines(instance, "watch.ended")).toHaveLength(1));
      await settle(laptop);
      await settle(back);

      expect(await watchPastTheBlock(back, biasWebcam), lost).toEqual([biasScreen]);
      await bothOnANewConnection(setup, back);
    }
  });

  it("leaves no pull open on it when another takes its place while its step is pulled", async () => {
    const setup = await watchingBiasScreen();
    const { instance, owner, room, ownerTab, biasScreen } = setup;
    const pull = instance.media.hold("pull", { done: true });
    ownerTab.send({ type: "media", request: { type: "replace" } });
    await pull.reached;
    const { tab: back } = await openRoom(owner, room, { tab: ownerTab.id });
    expect(await replace(back)).toEqual([biasScreen]);
    pull.release();
    await vi.waitFor(() => expect(names(instance).slice(1).map((tracks) => tracks.length)).toEqual([0, 0, 1]));
  });
});

/** Asks for a replacement that the media server fails to make. */
async function noOther(instance: TestInstance, tab: Tab) {
  instance.media.fail("connect");
  tab.send({ type: "media", request: { type: "replace" } });
  expect(await tab.next()).toEqual({ type: "media", change: { type: "unavailable", connection: "receiving", reason: "failed" } });
}
