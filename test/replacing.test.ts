// A replacement of a tab's receiving connection while something else happens to what it
// watches: a hand-over of a share it watches, an instance evicted between two steps, two
// answers to one step, and the tab leaving. A replacement pulls the tab's watches onto a
// new connection one step at a time, each a `pulled` the tab answers before the next, and
// every offer the tab gets in between is one of those steps. Tabs are driven only
// through their sockets; the fake media server shows which pulls are really open.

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
  stopWatching,
  stopWebcam,
  watch,
} from "./steps.ts";
import { openRoom, type Tab } from "./sockets.ts";

/**
 * The owner watching Bia's webcam, shared from her laptop, with her phone, another of
 * her devices, on the same room and ready to share. The connections are made in order:
 * the laptop's sending, the owner's receiving, the phone's sending. The media server takes
 * no pull on a connection whose last offer is unanswered, as the real one does.
 */
async function watchingBiaOnTwoDevices() {
  const instance = await startInstance();
  instance.media.oneOfferAtATime();
  const owner = instance.browser();
  const room = await setUpOwner(owner);
  const { browser: bia } = await addMember(instance, owner, "Bia");
  const { tab: ownerTab } = await openRoom(owner, room);
  const { tab: laptop, state } = await openRoom(bia, room);
  await settle(ownerTab); // Bia arrived
  await shareWebcam(laptop);
  await settle(ownerTab); // her webcam went live
  const share: LiveShare = { member: state.people.you.id, kind: "webcam" };
  await connectMedia(ownerTab, "receiving");
  await watch(ownerTab, share);
  const { other } = await addSecondBrowser(instance, bia);
  const { tab: phone } = await openRoom(other, room);
  await connectMedia(phone, "sending");
  await settle(ownerTab);
  await settle(laptop);
  const laptopsTrack = instance.media.connections()[0]![0]!.name;
  return { instance, owner, room, ownerTab, laptop, phone, share, laptopsTrack };
}

/**
 * Bia's webcam, shared from her laptop, watched by Caio and then by the owner, with her
 * phone on the same room and ready to share. The media server takes no pull on a
 * connection whose last offer is unanswered, as the real one does.
 */
async function watchedByCaioAndTheOwner() {
  const instance = await startInstance();
  instance.media.oneOfferAtATime();
  const owner = instance.browser();
  const room = await setUpOwner(owner);
  const { browser: bia } = await addMember(instance, owner, "Bia");
  const { browser: caio } = await addMember(instance, owner, "Caio");
  const { tab: ownerTab } = await openRoom(owner, room);
  const { tab: caioTab } = await openRoom(caio, room);
  const { tab: laptop, state } = await openRoom(bia, room);
  await shareWebcam(laptop);
  await settle(ownerTab);
  await settle(caioTab);
  const share: LiveShare = { member: state.people.you.id, kind: "webcam" };
  await connectMedia(caioTab, "receiving");
  await watch(caioTab, share);
  await connectMedia(ownerTab, "receiving");
  await watch(ownerTab, share);
  const { other } = await addSecondBrowser(instance, bia);
  const { tab: phone } = await openRoom(other, room);
  await connectMedia(phone, "sending");
  await settle(ownerTab);
  await settle(caioTab);
  await settle(laptop);
  return { instance, owner, room, ownerTab, caioTab, phone, share };
}

/** What the page sends to share its webcam from here, stopping it on the member's other device. */
function handOver(tab: Tab) {
  tab.send({ type: "shares", request: { type: "start", kind: "webcam", offer: FAKE_OFFER, video: FAKE_VIDEO_MID, handOver: true } });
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

/** The names of the tracks open on each media connection, oldest connection first. */
function names(instance: TestInstance): string[][] {
  return instance.media.connections().map((tracks) => tracks.map((track) => track.name));
}

describe("a hand-over during a replacement of the watcher's receiving connection", () => {
  it("reaches the watcher as one of the replacement's steps, never as a move in between", async () => {
    const { instance, owner, room, ownerTab, phone, share, laptopsTrack } = await watchingBiaOnTwoDevices();
    ownerTab.send({ type: "media", request: { type: "replace" } });
    expect(await ownerTab.next()).toMatchObject({ type: "media", change: { type: "connected", connection: "receiving" } });
    expect(await ownerTab.next()).toMatchObject({ type: "media", change: { type: "pulled", share } });

    // Bia hands her webcam over to her phone while the owner has yet to answer.
    handOver(phone);
    await until(phone, isMedia("published"));
    await settle(phone);
    ownerTab.send({ type: "media", request: { type: "answer", answer: FAKE_ANSWER } });
    const heard = await answerUntilDone(ownerTab);

    expect(heard.filter(isMedia("moved"))).toEqual([]);
    expect(heard.filter(isMedia("pulled"))).toEqual([{ type: "media", change: expect.objectContaining({ type: "pulled", share }) }]);
    const phonesTrack = names(instance)[2]![0]!;
    await vi.waitFor(() => expect(names(instance)[1]).toEqual([]));
    // The replacement holds one pull, of the phone's share, and nothing holds the laptop's.
    expect(names(instance)[3]).toEqual([phonesTrack]);
    expect(names(instance).flat()).not.toContain(laptopsTrack);
    await ownerTab.drop();
    const { state } = await openRoom(owner, room, { tab: ownerTab.id });
    expect(state.watching.stage).toEqual([share]);
  });

  it("pulls the new share as a step of the replacement when the move's pull to the old connection returns after the replacement began", async () => {
    const { instance, owner, room, ownerTab, phone, share, laptopsTrack } = await watchingBiaOnTwoDevices();
    // The move's pull, onto the owner's receiving connection, waits for the media server.
    const pull = instance.media.hold("pull");
    handOver(phone);
    await pull.reached;
    ownerTab.send({ type: "media", request: { type: "replace" } });
    await until(ownerTab, isMedia("connected"));
    // The replacement waits for the hand-over to be done.
    await ownerTab.heartbeat();
    expect(ownerTab.queued()).toEqual([]);

    // The move's pull returns to a connection being replaced: closed, and the new share is the replacement's to pull.
    pull.release();
    const heard = await answerUntilDone(ownerTab);
    expect(heard.filter((message) => message.type === "media").map((message) => message.type === "media" && message.change.type)).toEqual([
      "pulled",
      "answered",
      "replaced",
    ]);
    expect(heard[0]).toMatchObject({ type: "media", change: { type: "pulled", share } });

    // The offer was the new connection's, and it has the answer; the old one holds nothing.
    const phonesTrack = names(instance)[2]![0]!;
    await vi.waitFor(() => expect(names(instance)[1]).toEqual([]));
    expect(names(instance)[3]).toEqual([phonesTrack]);
    expect(instance.media.answers()[3]).toEqual([FAKE_ANSWER]);
    expect(names(instance).flat()).not.toContain(laptopsTrack);
    await ownerTab.drop();
    const { state } = await openRoom(owner, room, { tab: ownerTab.id });
    expect(state.watching.stage).toEqual([share]);
  });

  it("goes on to pull the new share when the replacement's pull of the old one returns after the hand-over", async () => {
    const { instance, owner, room, ownerTab, phone, share, laptopsTrack } = await watchingBiaOnTwoDevices();
    // The media server makes the replacement's pull of the laptop's share, and its answer is slow.
    const pull = instance.media.hold("pull", { done: true });
    ownerTab.send({ type: "media", request: { type: "replace" } });
    await until(ownerTab, isMedia("connected"));
    await pull.reached;

    // The hand-over ends that share, and puts the phone's on the stage for the replacement to pull.
    handOver(phone);
    await until(phone, isMedia("published"));
    await vi.waitFor(() => expect(instance.logs().map((line) => line.event)).toContain("handover.done"));
    pull.release();

    // The tab is still replacing: it hears the next step, not nothing. That pull's share
    // has gone, but the media server pulls nothing more there until the tab answers it;
    // then the replacement pulls the phone's share.
    const pulled = (await until(ownerTab, isMedia("pulled"))).at(-1);
    expect(pulled).toMatchObject({ type: "media", change: { type: "pulled", share } });
    ownerTab.send({ type: "media", request: { type: "answer", answer: FAKE_ANSWER } });
    const heard = await answerUntilDone(ownerTab);
    expect(heard.at(-1)).toEqual({ type: "media", change: { type: "replaced" } });
    expect(heard.filter(isMedia("pulled"))).toEqual([{ type: "media", change: expect.objectContaining({ type: "pulled", share }) }]);
    expect(heard.filter(isMedia("moved"))).toEqual([]);
    expect(instance.media.answers()[3]).toEqual([FAKE_ANSWER, FAKE_ANSWER]);

    const phonesTrack = names(instance)[2]![0]!;
    await vi.waitFor(() => expect(names(instance)[1]).toEqual([]));
    expect(names(instance)[3]).toEqual([phonesTrack]);
    expect(names(instance).flat()).not.toContain(laptopsTrack);
    await ownerTab.drop();
    const { state } = await openRoom(owner, room, { tab: ownerTab.id });
    expect(state.watching.stage).toEqual([share]);
  });

  it("keeps the share on the watcher's stage when the replacement's pull of the old one fails because the hand-over closed it", async () => {
    const { instance, owner, room, ownerTab, phone, share, laptopsTrack } = await watchingBiaOnTwoDevices();
    // The media server takes the pull only once the laptop's tracks are closed, and fails it.
    const pull = instance.media.hold("pull");
    ownerTab.send({ type: "media", request: { type: "replace" } });
    await until(ownerTab, isMedia("connected"));
    await pull.reached;
    handOver(phone);
    await until(phone, isMedia("published"));
    await vi.waitFor(() => expect(instance.logs().map((line) => line.event)).toContain("handover.done"));
    pull.release();

    const heard = await until(ownerTab, isMedia("pulled"));
    expect(heard.at(-1)).toMatchObject({ type: "media", change: { type: "pulled", share } });
    ownerTab.send({ type: "media", request: { type: "answer", answer: FAKE_ANSWER } });
    heard.push(...(await answerUntilDone(ownerTab)));
    expect(heard.at(-1)).toEqual({ type: "media", change: { type: "replaced" } });
    // The share never left the stage: the hand-over carries it, under its one name.
    expect(heard).not.toContainEqual({ type: "watching", change: { type: "unwatched", share } });

    const phonesTrack = names(instance)[2]![0]!;
    await vi.waitFor(() => expect(names(instance)[1]).toEqual([]));
    expect(names(instance)[3]).toEqual([phonesTrack]);
    expect(names(instance).flat()).not.toContain(laptopsTrack);
    await ownerTab.drop();
    const { state } = await openRoom(owner, room, { tab: ownerTab.id });
    expect(state.watching.stage).toEqual([share]);
  });

  it.each([
    { when: "begins", shown: "the replacement begins" },
    { when: "pull returns", shown: "the replacement's pull of it returns" },
  ])("waits for the hand-over, then pulls the new share as one more step, when $shown while the hand-over closes the old share", async ({ when }) => {
    const { instance, owner, room, ownerTab, phone, share, laptopsTrack } = await watchingBiaOnTwoDevices();
    const pull = when === "pull returns" ? instance.media.hold("pull", { done: true }) : null;
    if (pull) {
      ownerTab.send({ type: "media", request: { type: "replace" } });
      await until(ownerTab, isMedia("connected"));
      await pull.reached;
    }
    // The hand-over's close of the laptop's tracks waits for the media server.
    const ownTracks = instance.media.hold("close");
    handOver(phone);
    await ownTracks.reached;
    const heard: ServerMessage[] = [];
    if (pull) {
      // Its share is going, but the tab answers the pull all the same: the media server
      // pulls nothing more onto the replacement until it does.
      pull.release();
      heard.push(...(await until(ownerTab, isMedia("pulled"))));
      ownerTab.send({ type: "media", request: { type: "answer", answer: FAKE_ANSWER } });
      await vi.waitFor(() => expect(instance.logs()).toContainEqual(expect.objectContaining({ event: "watch.ended", wasWatching: false })));
    } else {
      ownerTab.send({ type: "media", request: { type: "replace" } });
      heard.push(...(await until(ownerTab, isMedia("connected"))));
    }
    // The replacement is not done while the hand-over is under way.
    await ownerTab.heartbeat();
    expect(instance.logs().map((line) => line.event)).not.toContain("media.replaced");
    ownTracks.release();

    // The share stays on the stage: the hand-over puts the new one there, and the replacement pulls it.
    heard.push(...(await answerUntilDone(ownerTab)));
    expect(heard).not.toContainEqual({ type: "watching", change: { type: "unwatched", share } });
    const changes = heard.flatMap((message) => (message.type === "media" && message.change.type !== "connected" ? [message.change.type] : []));
    expect(changes).toEqual(pull ? ["pulled", "answered", "pulled", "answered", "replaced"] : ["pulled", "answered", "replaced"]);

    const phonesTrack = names(instance)[2]![0]!;
    await vi.waitFor(() => expect(names(instance)[1]).toEqual([]));
    expect(names(instance)[3]).toEqual([phonesTrack]);
    expect(instance.media.answers()[3]).toEqual(pull ? [FAKE_ANSWER, FAKE_ANSWER] : [FAKE_ANSWER]);
    expect(names(instance).flat()).not.toContain(laptopsTrack);
    await ownerTab.drop();
    const { state } = await openRoom(owner, room, { tab: ownerTab.id });
    expect(state.watching.stage).toEqual([share]);
  });

  it("waits for the hand-over, then pulls the new share as one more step, when its pull of the old share returns while the old pull closes", async () => {
    const { instance, owner, room, ownerTab, phone, share, laptopsTrack } = await watchingBiaOnTwoDevices();
    const pull = instance.media.hold("pull", { done: true });
    ownerTab.send({ type: "media", request: { type: "replace" } });
    await until(ownerTab, isMedia("connected"));
    await pull.reached;

    // The hand-over closes the laptop's tracks, then the owner's old pull of them, which waits.
    const [ownTracks, ownersPull] = [instance.media.hold("close"), instance.media.hold("close")];
    handOver(phone);
    await ownTracks.reached;
    ownTracks.release();
    await ownersPull.reached;
    // The replacement's pull returns to find the laptop's share gone: the tab answers it all the same.
    pull.release();
    const heard = await until(ownerTab, isMedia("pulled"));
    ownerTab.send({ type: "media", request: { type: "answer", answer: FAKE_ANSWER } });
    await vi.waitFor(() => expect(instance.logs()).toContainEqual(expect.objectContaining({ event: "watch.ended", wasWatching: false })));
    await ownerTab.heartbeat();
    expect(instance.logs().map((line) => line.event)).not.toContain("media.replaced");
    ownersPull.release();

    // The tab hears the new share as the replacement's next step, then the replacement end.
    heard.push(...(await answerUntilDone(ownerTab)));
    expect(heard.filter((message) => message.type === "media").map((message) => message.type === "media" && message.change.type)).toEqual([
      "pulled",
      "answered",
      "pulled",
      "answered",
      "replaced",
    ]);

    const phonesTrack = names(instance)[2]![0]!;
    await vi.waitFor(() => expect(names(instance)[1]).toEqual([]));
    expect(names(instance)[3]).toEqual([phonesTrack]);
    expect(instance.media.answers()[3]).toEqual([FAKE_ANSWER, FAKE_ANSWER]);
    expect(names(instance).flat()).not.toContain(laptopsTrack);
    await ownerTab.drop();
    const { state } = await openRoom(owner, room, { tab: ownerTab.id });
    expect(state.watching.stage).toEqual([share]);
  });

  it("takes the share off the watcher's stage when the new one ends while the old pull closes", async () => {
    const { instance, owner, room, ownerTab, phone, share } = await watchingBiaOnTwoDevices();
    ownerTab.send({ type: "media", request: { type: "replace" } });
    await until(ownerTab, isMedia("connected"));
    await until(ownerTab, isMedia("pulled"));

    // The hand-over closes the laptop's tracks, then the owner's pull of them, which waits.
    const [ownTracks, ownersPull] = [instance.media.hold("close"), instance.media.hold("close")];
    handOver(phone);
    await ownTracks.reached;
    ownTracks.release();
    await ownersPull.reached;
    stopWebcam(phone);
    await until(phone, (message) => message.type === "shares" && message.change.type === "ended");
    ownersPull.release();
    await vi.waitFor(() => expect(instance.logs().map((line) => line.event)).toContain("handover.done"));

    // The watcher hears at once, not at the replacement's next step.
    await ownerTab.heartbeat();
    expect(ownerTab.queued()).toContainEqual({ type: "watching", change: { type: "unwatched", share } });
    ownerTab.send({ type: "media", request: { type: "answer", answer: FAKE_ANSWER } });
    const heard = await answerUntilDone(ownerTab);
    expect(heard.filter(isMedia("pulled"))).toEqual([]);
    expect(heard.at(-1)).toEqual({ type: "media", change: { type: "dropped", connection: "receiving" } });
    await vi.waitFor(() => expect(names(instance).flat()).toEqual([]));
    await ownerTab.drop();
    const { state } = await openRoom(owner, room, { tab: ownerTab.id });
    expect(state.watching.stage).toEqual([]);
  });

  it("waits for the hand-over, then lets go of a replacement that ends carrying nothing once the move of its one share fails", async () => {
    const { instance, owner, room, ownerTab, phone, share } = await watchingBiaOnTwoDevices();
    // The hand-over's close of the laptop's tracks waits for the media server, and the replacement begins meanwhile.
    const ownTracks = instance.media.hold("close");
    handOver(phone);
    await ownTracks.reached;
    ownerTab.send({ type: "media", request: { type: "replace" } });
    const heard = await until(ownerTab, isMedia("connected"));
    await ownerTab.heartbeat();
    // The phone's share is pulled for the owner as the hand-over carries it on, and the media server fails it.
    const pull = instance.media.hold("pull", { fail: true });
    ownTracks.release();
    await pull.reached;
    pull.release();

    // The replacement carried nothing in the end: no browser ever joins it, so it is let go of.
    heard.push(...(await until(ownerTab, isMedia("dropped"))));
    expect(heard.at(-1)).toEqual({ type: "media", change: { type: "dropped", connection: "receiving" } });
    expect(heard).toContainEqual({ type: "watching", change: { type: "unwatched", share, failed: true } });
    expect(heard.filter(isMedia("replaced"))).toEqual([]);
    await ownerTab.drop();
    const { state } = await openRoom(owner, room, { tab: ownerTab.id });
    expect(state.watching.stage).toEqual([]);
  });

  it("keeps the share on the stage of a watcher whose replacement is made while the hand-over moves another watcher", async () => {
    const { instance, owner, room, ownerTab, phone, share } = await watchedByCaioAndTheOwner();
    // Caio watched first, so the hand-over moves him first, and the media server is slow to pull for him.
    const caiosMove = instance.media.hold("pull", { done: true });
    handOver(phone);
    await caiosMove.reached;
    ownerTab.send({ type: "media", request: { type: "replace" } });
    const heard = await until(ownerTab, isMedia("connected"));
    await ownerTab.heartbeat();
    caiosMove.release();

    // The owner's watch is moved as one of the replacement's steps, and never leaves the stage.
    heard.push(...(await answerUntilDone(ownerTab)));
    expect(heard).not.toContainEqual({ type: "watching", change: { type: "unwatched", share } });
    expect(heard.at(-1)).toEqual({ type: "media", change: { type: "replaced" } });
    expect(heard.filter(isMedia("pulled"))).toEqual([{ type: "media", change: expect.objectContaining({ type: "pulled", share }) }]);
    expect(heard.filter(isMedia("moved"))).toEqual([]);
    await ownerTab.drop();
    const { state } = await openRoom(owner, room, { tab: ownerTab.id });
    expect(state.watching.stage).toEqual([share]);
  });

  it("keeps the share on the watcher's stage for the next replacement when the one that was to pull it is given up and no other can be made", async () => {
    const { instance, owner, room, ownerTab, phone, share } = await watchingBiaOnTwoDevices();
    ownerTab.send({ type: "media", request: { type: "replace" } });
    await until(ownerTab, isMedia("connected"));
    await until(ownerTab, isMedia("pulled"));
    handOver(phone);
    await until(phone, isMedia("published"));
    await settle(phone);

    // The tab asks again, as on its next socket, and the media server makes nothing.
    instance.media.fail("connect");
    ownerTab.send({ type: "media", request: { type: "replace" } });
    const heard = await until(ownerTab, isMedia("unavailable"));
    expect(heard).not.toContainEqual({ type: "watching", change: { type: "unwatched", share } });

    // It asks once more, as it does until one is made.
    ownerTab.send({ type: "media", request: { type: "replace" } });
    const steps = await answerUntilDone(ownerTab);
    expect(steps.filter(isMedia("pulled"))).toMatchObject([{ change: { share } }]);
    expect(steps.at(-1)).toEqual({ type: "media", change: { type: "replaced" } });
    await ownerTab.drop();
    const { state } = await openRoom(owner, room, { tab: ownerTab.id });
    expect(state.watching.stage).toEqual([share]);
  });
});

/** The owner watching Bia's webcam and her screen, and Caio on the room too. */
async function watchingTwoOfBias() {
  const instance = await startInstance();
  const owner = instance.browser();
  const room = await setUpOwner(owner);
  const { browser: bia } = await addMember(instance, owner, "Bia");
  const { browser: caio } = await addMember(instance, owner, "Caio");
  const { tab: ownerTab } = await openRoom(owner, room);
  const { tab: biaTab, state } = await openRoom(bia, room);
  const { tab: caioTab } = await openRoom(caio, room);
  await settle(biaTab); // Caio arrived
  await shareWebcam(biaTab);
  startScreen(biaTab, { audio: null, video: "1" });
  await until(biaTab, (message) => message.type === "shares");
  await settle(ownerTab);
  const webcam: LiveShare = { member: state.people.you.id, kind: "webcam" };
  const screen: LiveShare = { member: state.people.you.id, kind: "screen" };
  await connectMedia(ownerTab, "receiving");
  await watch(ownerTab, webcam);
  await watch(ownerTab, screen);
  await settle(biaTab);
  await settle(caioTab);
  return { instance, owner, room, ownerTab, biaTab, caioTab, webcam, screen };
}

describe("an instance evicted during a replacement", () => {
  it("goes on with the next step when the tab answers, its socket kept open", async () => {
    const { instance, owner, room, ownerTab, caioTab, webcam, screen } = await watchingTwoOfBias();
    const oldPulls = [...names(instance)[1]!].sort();
    ownerTab.send({ type: "media", request: { type: "replace" } });
    await until(ownerTab, isMedia("connected"));
    const [first] = await until(ownerTab, isMedia("pulled"));

    await instance.evict();
    // Caio's tab is lost while the instance is away, so it wakes to sweep every connection.
    await caioTab.drop();
    await settle(ownerTab);
    await vi.waitFor(() => expect(instance.logs().filter((line) => line.event === "restart.swept")).toHaveLength(2));
    expect(instance.logs().filter((line) => line.event === "sweep.closed" || line.event === "sweep.gone")).toEqual([]);
    ownerTab.send({ type: "media", request: { type: "answer", answer: FAKE_ANSWER } });
    const rest = await answerUntilDone(ownerTab);

    const pulled = [first!, ...rest]
      .filter(isMedia("pulled"))
      .map((message) => message.type === "media" && message.change.type === "pulled" && message.change.share);
    expect(pulled).toEqual(expect.arrayContaining([webcam, screen]));
    expect(pulled).toHaveLength(2);
    await vi.waitFor(() => expect(names(instance)[1]).toEqual([]));
    expect([...names(instance)[2]!].sort()).toEqual(oldPulls);
    await ownerTab.drop();
    const { state } = await openRoom(owner, room, { tab: ownerTab.id });
    expect(state.watching.stage).toEqual(expect.arrayContaining([webcam, screen]));
  });
});

describe("an instance that stops as a replacement closes the old pulls", () => {
  it("closes the rest of them once it is back, so what the tab watches is charged once", async () => {
    const { instance, owner, room, ownerTab, webcam, screen } = await watchingTwoOfBias();
    const answer = { type: "media" as const, request: { type: "answer" as const, answer: FAKE_ANSWER } };
    ownerTab.send({ type: "media", request: { type: "replace" } });
    await until(ownerTab, isMedia("pulled"));
    ownerTab.send(answer);
    await until(ownerTab, isMedia("pulled"));
    const close = instance.media.hold("close");
    ownerTab.send(answer);
    await close.reached;
    await instance.restart();

    const { tab: back, state } = await openRoom(owner, room, { tab: ownerTab.id });
    expect(state.watching.stage).toEqual([webcam, screen]);
    await vi.waitFor(() => expect(names(instance).slice(1).map((tracks) => tracks.length)).toEqual([0, 2]));
    // Each old pull's watch is over for the count too, and its connection off the record.
    expect(instance.logs().filter((line) => line.event === "watch.ended")).toHaveLength(2);
    await back.close();
  });
});

describe("the steps of a replacement", () => {
  it("begin once the tab has heard the replacement is made, whatever it answers before", async () => {
    const { instance, ownerTab, share } = await watchingBiaOnTwoDevices();
    const pulls = instance.media.calls("pull");
    const credential = instance.media.hold("relayCredential");
    ownerTab.send({ type: "media", request: { type: "replace" } });
    await credential.reached;
    ownerTab.send({ type: "media", request: { type: "answer", answer: FAKE_ANSWER } });
    expect(await ownerTab.next()).toEqual({ type: "media", change: { type: "answered" } });
    credential.release();

    expect(await ownerTab.next()).toMatchObject({ type: "media", change: { type: "connected", connection: "receiving" } });
    expect(await ownerTab.next()).toMatchObject({ type: "media", change: { type: "pulled", share } });
    ownerTab.send({ type: "media", request: { type: "answer", answer: FAKE_ANSWER } });
    await answerUntilDone(ownerTab);
    expect(instance.media.calls("pull")).toBe(pulls + 1);
  });

  it("go one at a time: two answers during one step start one pull", async () => {
    const { instance, ownerTab, webcam, screen } = await watchingTwoOfBias();
    ownerTab.send({ type: "media", request: { type: "replace" } });
    await until(ownerTab, isMedia("connected"));
    const [first] = await until(ownerTab, isMedia("pulled"));
    const pulls = instance.media.calls("pull");

    const pull = instance.media.hold("pull");
    ownerTab.send({ type: "media", request: { type: "answer", answer: FAKE_ANSWER } });
    ownerTab.send({ type: "media", request: { type: "answer", answer: FAKE_ANSWER } });
    expect(await ownerTab.next()).toEqual({ type: "media", change: { type: "answered" } });
    expect(await ownerTab.next()).toEqual({ type: "media", change: { type: "answered" } });
    await pull.reached;
    pull.release();
    const [second] = await until(ownerTab, isMedia("pulled"));
    // Each share once, one per step.
    const shares = [first, second].map((message) => message?.type === "media" && message.change.type === "pulled" && message.change.share);
    expect(shares).toEqual(expect.arrayContaining([webcam, screen]));
    ownerTab.send({ type: "media", request: { type: "answer", answer: FAKE_ANSWER } });
    expect(await answerUntilDone(ownerTab)).toEqual([
      { type: "media", change: { type: "answered" } },
      { type: "media", change: { type: "replaced" } },
    ]);

    expect(instance.media.calls("pull")).toBe(pulls + 1);
    await vi.waitFor(() => expect(names(instance)[1]).toEqual([]));
    expect(names(instance)[2]).toHaveLength(2);
  });
});

describe("a replacement given up for another on the tab's next socket", () => {
  /** The owner's tab back on a new socket, and asking for another replacement, once the last one's `call` is held. */
  async function askedForAnother(call: "renegotiate" | "connect" | "close", { fail = false } = {}) {
    const setup = await watchingTwoOfBias();
    const { instance, owner, room, ownerTab, webcam, screen } = setup;
    instance.media.oneOfferAtATime();
    const connects = instance.media.calls("connect");
    const answer = { type: "media" as const, request: { type: "answer" as const, answer: FAKE_ANSWER } };
    // Answered up to its last step where it is the close of the old pulls that is held.
    const late = call === "close" ? null : instance.media.hold(call, { fail });
    ownerTab.send({ type: "media", request: { type: "replace" } });
    if (call !== "connect") await until(ownerTab, isMedia("pulled"));
    if (call === "renegotiate") ownerTab.send(answer);
    if (call === "close") {
      ownerTab.send(answer);
      await until(ownerTab, isMedia("pulled"));
    }
    const held = late ?? instance.media.hold("close");
    if (call === "close") ownerTab.send(answer);
    await held.reached;
    const { tab: back } = await openRoom(owner, room, { tab: ownerTab.id });
    // So the new one's own call to the media server is still under way as the last one's returns.
    const made = call === "connect" ? instance.media.hold("connect") : null;
    back.send({ type: "media", request: { type: "replace" } });
    if (made) await made.reached;
    else await until(back, isMedia("pulled"));
    const pulls = instance.media.calls("pull");
    /** Lets the last one's call return, and gives what the tab hears of it. */
    const returned = async () => {
      const calls = () => instance.logs().filter((line) => line.event === "media-server" && line.op === call).length;
      const before = calls();
      held.release();
      await vi.waitFor(() => expect(calls()).toBeGreaterThan(before));
      await settleTheInstance(back);
      return back.queued().filter((message) => message.type === "media");
    };
    /** Goes on with the new one until it is done, and gives the shares it pulled after its first. */
    const goOn = async () => {
      if (!made) back.send(answer);
      made?.release();
      const read = await answerUntilDone(back);
      expect(read.at(-1)).toEqual({ type: "media", change: { type: "replaced" } });
      expect(read.filter((message) => isMedia("unavailable")(message) || isMedia("answered")(message) && "failed" in (message as { change: object }).change)).toEqual([]);
      const { state } = await openRoom(owner, room, { tab: ownerTab.id });
      expect(state.watching.stage).toEqual([webcam, screen]);
      expect(instance.logs().filter((line) => line.event === "media-server" && line.op === "pull" && line.ok === false)).toEqual([]);
      return read;
    };
    return { ...setup, connects, back, pulls, returned, goOn };
  }

  /** Lets what the media server has just returned be acted on, and told to `tab`. */
  async function settleTheInstance(tab: Tab) {
    for (let beat = 0; beat < 5; beat++) await tab.heartbeat();
  }

  it.each([false, true])("is not told of its last answer, which starts no step of the new one (failed: %s)", async (fail) => {
    const { instance, pulls, returned, goOn } = await askedForAnother("renegotiate", { fail });
    expect(await returned()).toEqual([]);
    expect(instance.media.calls("pull")).toBe(pulls);
    await goOn();
  });

  it("is not told that the last one could not be made, while the new one is being made", async () => {
    const { returned, goOn } = await askedForAnother("connect", { fail: true });
    expect(await returned()).toEqual([]);
    await goOn();
  });

  it.each([false, true])("is not told what became of the last one before it asks for the new one either (failed: %s)", async (fail) => {
    const { instance, owner, room, ownerTab, webcam, screen } = await watchingTwoOfBias();
    const made = instance.media.hold("connect", { fail });
    ownerTab.send({ type: "media", request: { type: "replace" } });
    await made.reached;
    const { tab: back } = await openRoom(owner, room, { tab: ownerTab.id });
    const line = fail ? "media.unavailable" : "media.connected";
    const before = instance.logs().filter(({ event }) => event === line).length;
    made.release();
    await vi.waitFor(() => expect(instance.logs().filter(({ event }) => event === line).length).toBeGreaterThan(before));
    await settleTheInstance(back);
    expect(back.queued().filter((message) => message.type === "media")).toEqual([]);

    back.send({ type: "media", request: { type: "replace" } });
    expect(await back.next()).toMatchObject({ type: "media", change: { type: "connected", connection: "receiving" } });
    expect((await answerUntilDone(back)).at(-1)).toEqual({ type: "media", change: { type: "replaced" } });
    expect((await openRoom(owner, room, { tab: ownerTab.id })).state.watching.stage).toEqual([webcam, screen]);
  });

  it("is not told that the last one is done, while it answers the new one's steps", async () => {
    const { returned, goOn } = await askedForAnother("close");
    expect(await returned()).toEqual([]);
    await goOn();
  });
});

describe("a share the tab stops watching as its replacement finishes", () => {
  it.each([false, true])("is off the stage once its close returns, and can be watched again (the close fails first: %s)", async (fail) => {
    const { instance, owner, room, ownerTab, webcam, screen } = await watchingTwoOfBias();
    instance.media.oneOfferAtATime();
    const answer = { type: "media" as const, request: { type: "answer" as const, answer: FAKE_ANSWER } };
    ownerTab.send({ type: "media", request: { type: "replace" } });
    await until(ownerTab, isMedia("pulled"));
    ownerTab.send(answer);
    await until(ownerTab, isMedia("pulled"));
    // Both are on the new connection, and the old pull's close is under way as the last answer comes.
    const close = instance.media.hold("close", { fail });
    stopWatching(ownerTab, webcam);
    await close.reached;
    if (fail) {
      close.release();
      await vi.waitFor(() => expect(instance.logs().some((line) => line.event === "watch.close-failed")).toBe(true));
    }
    ownerTab.send(answer);
    await until(ownerTab, isMedia("replaced"));
    close.release();
    // Told once: before the replacement is done, where its end tries the failed close again.
    const unwatched = { type: "watching", change: { type: "unwatched", share: webcam } };
    await vi.waitFor(() => expect(ownerTab.received().filter((message) => message.type === "watching").slice(-1)).toEqual([unwatched]));
    await settle(ownerTab);

    await watch(ownerTab, webcam);
    await ownerTab.drop();
    expect((await openRoom(owner, room, { tab: ownerTab.id })).state.watching.stage).toEqual([screen, webcam]);
    await vi.waitFor(() => expect(names(instance).slice(1).map((tracks) => tracks.length)).toEqual([0, 2]));
  });
});

describe("a replacement given up while the media server pulls onto it", () => {
  const answer = { type: "media" as const, request: { type: "answer" as const, answer: FAKE_ANSWER } };

  /** The owner's tab, back on another socket and asking again, with the first replacement's pull held: it fails, or returns, on `release`. */
  async function givenUp({ fail }: { fail: boolean }) {
    const { instance, owner, room, ownerTab, share } = await watchingBiaOnTwoDevices();
    const pull = instance.media.hold("pull", { fail });
    ownerTab.send({ type: "media", request: { type: "replace" } });
    await pull.reached;
    const { tab: back } = await openRoom(owner, room, { tab: ownerTab.id });
    const ends = instance.logs().filter(({ event }) => event === "watch.refused" || event === "watch.ended").length;
    /** The held pull is over, and the instance has done what it does of it. */
    const over = async () => {
      pull.release();
      await vi.waitFor(() => expect(instance.logs().filter(({ event }) => event === "watch.refused" || event === "watch.ended").length).toBeGreaterThan(ends));
      await back.heartbeat();
    };
    return { instance, owner, room, back, share, over };
  }

  it.each([{ second: "done" }, { second: "under way" }] as const)("takes nothing off the stage when that pull fails late, the second replacement $second", async ({ second }) => {
    const { owner, room, back, share, over } = await givenUp({ fail: true });
    back.send({ type: "media", request: { type: "replace" } });
    await until(back, isMedia("pulled"));
    if (second === "under way") await over();
    back.send(answer);
    await until(back, isMedia("replaced"));
    if (second === "done") await over();
    await settle(back);
    expect(back.received().filter((message) => message.type === "watching")).toEqual([]);
    expect((await openRoom(owner, room, { tab: back.id })).state.watching.stage).toEqual([share]);
  });

  it.each([{ fail: true }, { fail: false }])("answers a watch of the share it was pulling (that pull fails: $fail)", async ({ fail }) => {
    const { instance, back, share, over } = await givenUp({ fail });
    back.send({ type: "watching", request: { type: "unwatch", share } });
    await until(back, (message) => message.type === "watching" && message.change.type === "unwatched");
    back.send({ type: "media", request: { type: "replace" } });
    await until(back, isMedia("replaced"));

    startWatching(back, share);
    await until(back, isMedia("pulled"));
    back.send(answer);
    await until(back, (message) => message.type === "watching" && message.change.type === "watched");
    await over();
    await settle(back);
    expect(back.received().filter((message) => message.type === "watching").map((message) => message.change.type)).toEqual(["unwatched", "watched"]);
    // The owner's one pull, and Bia's track.
    await vi.waitFor(() => expect(instance.media.connections().flat()).toHaveLength(2));
  });
});

describe("a tab that leaves during a replacement", () => {
  /** How the owner's tab goes, once the replacement has reached `when`. */
  const ways = [
    { when: "pulled", how: "close" },
    { when: "pulled", how: "grace" },
    { when: "pull", how: "close" },
    { when: "connect", how: "close" },
  ] as const;

  it.each(ways)("leaves no replacement connection on record and no pull on it, gone by $how at its $when", async ({ when, how }) => {
    const { instance, owner, room, ownerTab, biaTab } = await watchingTwoOfBias();
    const held = when === "pulled" ? null : instance.media.hold(when);
    ownerTab.send({ type: "media", request: { type: "replace" } });
    if (held) await held.reached;
    else {
      await until(ownerTab, isMedia("connected"));
      await until(ownerTab, isMedia("pulled"));
    }

    if (how === "close") await ownerTab.close();
    else {
      await ownerTab.drop();
      for (let passed = 0; passed < 40_000; passed += 5000) {
        await instance.clock.advance(5000);
        await biaTab.heartbeat();
      }
    }
    // The call held returns to find the tab gone: the replacement it made, or the pull, is closed.
    const returned = { pull: "watch.ended", connect: "media.connected", pulled: null }[when];
    const before = instance.logs().filter((line) => line.event === returned).length;
    held?.release();
    if (returned) await vi.waitFor(() => expect(instance.logs().filter((line) => line.event === returned).length).toBeGreaterThan(before));

    await vi.waitFor(() => expect(names(instance).slice(1).flat()).toEqual([]));
    // Only Bia's tab has a media connection on record: the instance, started again, finds no other.
    await settle(biaTab);
    await instance.restart();
    await openRoom(owner, room);
    const restored = instance.logs().filter((line) => line.event === "restart.restored").at(-1);
    expect(restored).toMatchObject({ recorded: 1 });
  });
});
