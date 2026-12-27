// Media through dropped connections: a lost signaling connection does not interrupt
// media. A sharer's share stays live through the grace period and can gain viewers; a
// "reconnecting" mark shows on a share's icon when the lost tab is the one sending it; a
// tab that comes back after its grace period ran out learns its media connection is gone,
// so the page can rebuild what it watched and shared; and media that falters while the
// signaling connection is fine ends the tab's shares after 30 seconds. Time is the test's.

import { describe, expect, it, vi } from "vitest";
import { startInstance, type TestInstance } from "./harness.ts";
import {
  addMember,
  addSecondBrowser,
  connectMedia,
  FAKE_OFFER,
  FAKE_VIDEO_MID,
  setUpOwner,
  shareWebcam,
  startScreen,
  startWebcam,
  stopWatching,
  watch,
} from "./steps.ts";
import { openRoom, type Tab } from "./sockets.ts";

const SECOND = 1000;

/** Moves the clock on by `ms`, with each of `alive` beating every 5 seconds on the way. */
async function pass(instance: TestInstance, ms: number, alive: Tab<unknown>[]) {
  for (let left = ms; left > 0; left -= 5 * SECOND) {
    await instance.clock.advance(Math.min(left, 5 * SECOND));
    for (const tab of alive) await tab.heartbeat();
  }
}

/** The owner and Bia in the first room, each with a tab open; Bia shares her webcam and the owner watches it. */
async function biaSharing() {
  const instance = await startInstance();
  const owner = instance.browser();
  const room = await setUpOwner(owner);
  const { browser: bia } = await addMember(instance, owner, "Bia");
  const { tab: ownerTab } = await openRoom(owner, room);
  const { tab: biaTab, state } = await openRoom(bia, room);
  const biaId = state.people.you.id;
  await ownerTab.next(); // Bia arrived
  await shareWebcam(biaTab);
  await ownerTab.next(); // her webcam started
  const webcam = { member: biaId, kind: "webcam" as const };
  await connectMedia(ownerTab, "receiving");
  await watch(ownerTab, webcam);
  await biaTab.next(); // the owner is watching
  return { instance, owner, room, bia, biaId, webcam, ownerTab, biaTab };
}

/** The owner and Bia in the first room, she on her laptop, with nothing shared or watched. */
async function ownerAndBiasLaptop() {
  const instance = await startInstance();
  const owner = instance.browser();
  const room = await setUpOwner(owner);
  const { browser: bia } = await addMember(instance, owner, "Bia");
  const { tab: ownerTab } = await openRoom(owner, room);
  const { tab: laptop } = await openRoom(bia, room);
  await ownerTab.next(); // Bia arrived
  return { instance, owner, room, bia, ownerTab, laptop };
}

describe("a sharer whose connection drops", () => {
  it("keeps the share live and watched through the grace period, and it can gain viewers", async () => {
    const { instance, owner, room, webcam, ownerTab, biaTab } = await biaSharing();
    const { browser: caio } = await addMember(instance, owner, "Caio");
    const { tab: caioTab } = await openRoom(caio, room);
    await ownerTab.next(); // Caio arrived

    await biaTab.drop();
    await pass(instance, 20 * SECOND, [ownerTab, caioTab]);

    // Nobody stopped watching, and nothing ended: the room only hears Bia and her share are reconnecting.
    const marks = [expect.objectContaining({ type: "presence" }), { type: "shares", change: { type: "reconnecting", share: webcam } }];
    expect(ownerTab.queued().slice(-2)).toEqual(marks);
    expect(ownerTab.queued().filter((message) => message.type === "watching")).toEqual([]);
    expect(caioTab.queued()).toEqual(marks);
    caioTab.queued().forEach(() => void caioTab.next());
    await connectMedia(caioTab, "receiving");
    await watch(caioTab, webcam);
    expect(instance.media.connections()).toEqual([
      [expect.objectContaining({ mid: "0" })],
      [expect.objectContaining({ mid: expect.any(String) })],
      [expect.objectContaining({ mid: expect.any(String) })],
    ]);
  });
});

describe("the mark on a share's icon", () => {
  it("shows after about 10 seconds when the tab sending it is lost, though another device of the sharer is heard", async () => {
    const { instance, owner, room, bia, webcam, ownerTab, biaTab } = await biaSharing();
    const { other: laptop } = await addSecondBrowser(instance, bia);
    const { tab: laptopTab } = await openRoom(laptop, room);
    await ownerTab.next(); // the laptop's device was added
    await biaTab.drop();

    await pass(instance, 9 * SECOND, [ownerTab, laptopTab]);
    expect(ownerTab.queued()).toEqual([]);
    await pass(instance, 1 * SECOND, [ownerTab, laptopTab]);

    // Bia is still heard on her laptop, so her name carries no mark: only the share does.
    expect(ownerTab.queued()).toEqual([{ type: "shares", change: { type: "reconnecting", share: webcam } }]);
    const { state } = await openRoom(owner, room);
    expect(state.shares.live).toEqual([{ ...webcam, reconnecting: true }]);
    expect(state.presence.reconnecting).toEqual([]);
  });

  it("goes when the sending tab reconnects in time, and the share is the same one, still watched", async () => {
    const { instance, owner, room, bia, webcam, ownerTab, biaTab } = await biaSharing();
    await biaTab.drop();
    await pass(instance, 12 * SECOND, [ownerTab]);
    await ownerTab.next(); // Bia is reconnecting
    expect(await ownerTab.next()).toEqual({ type: "shares", change: { type: "reconnecting", share: webcam } });

    const { tab: again, state } = await openRoom(bia, room, { tab: biaTab.id });

    expect(state.shares.live).toEqual([webcam]);
    expect(state.watching.watchers).toEqual([{ share: webcam, members: [expect.any(String)] }]);
    expect(await ownerTab.next()).toMatchObject({ type: "presence", change: { type: "reconnected" } });
    expect(await ownerTab.next()).toEqual({ type: "shares", change: { type: "reconnected", share: webcam } });
    await pass(instance, 60 * SECOND, [ownerTab, again]);
    expect(ownerTab.queued()).toEqual([]);
    expect((await openRoom(owner, room)).state.shares.live).toEqual([webcam]);
  });

  it("goes when the page reconnects naming its tab while the old socket is still open but silent, as on a real network", async () => {
    const { instance, owner, room, bia, webcam, ownerTab, biaTab } = await biaSharing();
    const tab = biaTab.id;
    expect(tab).toEqual(expect.any(String));
    // The network drops: nothing more from Bia's socket, though the instance never hears it close.
    await pass(instance, 15 * SECOND, [ownerTab]);
    await ownerTab.next(); // Bia is reconnecting
    expect(await ownerTab.next()).toEqual({ type: "shares", change: { type: "reconnecting", share: webcam } });

    const { tab: again, state } = await openRoom(bia, room, { tab });

    expect(again.received()[0]).toMatchObject({ type: "state", tab, media: { connected: ["sending"], sending: ["webcam"] } });
    expect(state.shares.live).toEqual([webcam]);
    expect(state.watching.watchers).toEqual([{ share: webcam, members: [expect.any(String)] }]);
    await biaTab.closed();
    expect(await ownerTab.next()).toMatchObject({ type: "presence", change: { type: "reconnected" } });
    expect(await ownerTab.next()).toEqual({ type: "shares", change: { type: "reconnected", share: webcam } });
    // The old socket's time running out ends nothing: the tab is the new socket's now.
    await pass(instance, 60 * SECOND, [ownerTab, again]);
    expect(ownerTab.queued()).toEqual([]);
    expect((await openRoom(owner, room)).state.shares.live).toEqual([webcam]);
  });

  it("stays with its tab when another device names that tab", async () => {
    const { owner, room, webcam, ownerTab, biaTab } = await biaSharing();
    const tab = biaTab.id;

    const { tab: other } = await openRoom(owner, room, { tab });

    expect(other.received()[0]).toMatchObject({ type: "state", media: { connected: [], sending: [] } });
    expect(other.received()[0]).not.toMatchObject({ tab });
    await biaTab.heartbeat();
    await ownerTab.heartbeat();
    expect(ownerTab.queued()).toEqual([]);
    expect((await openRoom(owner, room)).state.shares.live).toEqual([webcam]);
  });

  it("goes with the share when the grace period runs out", async () => {
    const { instance, owner, room, webcam, ownerTab, biaTab } = await biaSharing();
    await biaTab.drop();
    await pass(instance, 35 * SECOND, [ownerTab]);

    expect(ownerTab.queued()).toContainEqual({ type: "shares", change: { type: "ended", share: webcam } });
    expect(ownerTab.queued()).not.toContainEqual({ type: "shares", change: { type: "reconnected", share: webcam } });
    expect((await openRoom(owner, room)).state.shares.live).toEqual([]);
  });
});

describe("a tab's media connection across a reconnect", () => {
  it("is not there for a tab that opens the room afresh", async () => {
    const { owner, room } = await biaSharing();
    const { tab } = await openRoom(owner, room);
    expect(tab.received()[0]).toMatchObject({ type: "state", media: { connected: [] } });
  });

  it("is still there for a tab that reconnects in time, which keeps its stage", async () => {
    const { instance, owner, room, webcam, ownerTab, biaTab } = await biaSharing();
    await ownerTab.drop();
    await pass(instance, 20 * SECOND, [biaTab]);

    const { tab: again, state } = await openRoom(owner, room, { tab: ownerTab.id });

    expect(again.received()[0]).toMatchObject({ type: "state", media: { connected: ["receiving"] } });
    expect(state.watching.stage).toEqual([webcam]);
  });

  it("is not there for a page opened afresh on the device while its lost tab is in its grace period, which can make one and watch", async () => {
    const { instance, owner, room, webcam, ownerTab, biaTab } = await biaSharing();
    await ownerTab.drop();
    await pass(instance, 5 * SECOND, [biaTab]);

    // A reload, or the tab opened again: the page holds nothing of the lost tab's.
    const { tab: fresh, state } = await openRoom(owner, room);

    expect(fresh.id).not.toEqual(ownerTab.id);
    expect(fresh.received()[0]).toMatchObject({ type: "state", media: { connected: [] } });
    expect(state.watching.stage).toEqual([]);
    await connectMedia(fresh, "receiving");
    await watch(fresh, webcam);
  });

  it("is gone for a tab that comes back after its grace period ran out, which can make a new one and watch again", async () => {
    const { instance, owner, room, webcam, ownerTab, biaTab } = await biaSharing();
    await ownerTab.drop();
    await pass(instance, 35 * SECOND, [biaTab]);

    const { tab: again, state } = await openRoom(owner, room);

    expect(again.received()[0]).toMatchObject({ type: "state", media: { connected: [] } });
    expect(state.watching.stage).toEqual([]);
    await connectMedia(again, "receiving");
    await watch(again, webcam);
  });

  it("is handed over again when the tab lost its socket while it was being made", async () => {
    const { instance, room, bia, biaTab } = await biaSharing();
    const { other: laptop } = await addSecondBrowser(instance, bia);
    const { tab: laptopTab } = await openRoom(laptop, room);
    const made = instance.media.hold("connect", { done: true });
    laptopTab.send({ type: "media", request: { type: "connect", connection: "receiving" } });
    await made.reached;
    await laptopTab.drop();
    made.release();
    await biaTab.heartbeat();

    const { tab: again } = await openRoom(laptop, room, { tab: laptopTab.id });
    expect(again.received()[0]).toMatchObject({ type: "state", media: { connected: ["receiving"] } });

    // It never heard the answer, so it asks again, and this time it hears one.
    const iceServers = await connectMedia(again, "receiving");
    expect(iceServers.length).toBeGreaterThan(0);
  });

  it("is made anew when its `connected` was lost in a socket the instance still held open", async () => {
    const { instance, room, bia } = await biaSharing();
    const { other: laptop } = await addSecondBrowser(instance, bia);
    const { tab: laptopTab } = await openRoom(laptop, room);
    // The network died just before: the page never sees this answer, and the instance hears nothing.
    await connectMedia(laptopTab, "sending");

    const { tab: again } = await openRoom(laptop, room, { tab: laptopTab.id });

    expect(await connectMedia(again, "sending")).toEqual(instance.media.credentials().at(-1)!.iceServers);
  });

  it("goes to the tab's new socket, made once, when the tab asks again while it is being made", async () => {
    const { instance, room, bia } = await biaSharing();
    const { other: laptop } = await addSecondBrowser(instance, bia);
    const { tab: laptopTab } = await openRoom(laptop, room);
    const connects = instance.media.calls("connect");
    const made = instance.media.hold("connect");
    laptopTab.send({ type: "media", request: { type: "connect", connection: "receiving" } });
    await made.reached;

    const { tab: again } = await openRoom(laptop, room, { tab: laptopTab.id });
    again.send({ type: "media", request: { type: "connect", connection: "receiving" } });
    await again.heartbeat();
    made.release();

    expect(await again.next()).toMatchObject({ type: "media", change: { type: "connected", connection: "receiving" } });
    await again.heartbeat();
    expect(again.queued().filter((message) => message.type === "media")).toEqual([]);
    expect(instance.media.calls("connect")).toBe(connects + 1);
  });

  it("is refused while the old one still carries something, which is left as it is", async () => {
    const { instance, owner, room, webcam, ownerTab, biaTab } = await biaSharing();
    const open = instance.media.connections();

    biaTab.send({ type: "media", request: { type: "connect", connection: "sending" } });
    expect(await biaTab.next()).toEqual({ type: "media", change: { type: "unavailable", connection: "sending", reason: "failed" } });
    ownerTab.send({ type: "media", request: { type: "connect", connection: "receiving" } });
    expect(await ownerTab.next()).toEqual({ type: "media", change: { type: "unavailable", connection: "receiving", reason: "failed" } });

    expect(instance.media.connections()).toEqual(open);
    expect((await openRoom(owner, room, { tab: ownerTab.id })).state).toMatchObject({ shares: { live: [webcam] }, watching: { stage: [webcam] } });
  });
});

describe("a share still starting when its tab loses its socket", () => {
  /** Bia's laptop, back on a new socket while the media server still registers the webcam it asked to share on the last one. */
  async function startingAcrossSockets({ fail = false } = {}) {
    const setup = await ownerAndBiasLaptop();
    const { instance, bia, room, laptop } = setup;
    await connectMedia(laptop, "sending");
    const publish = instance.media.hold("publish", { fail });
    startWebcam(laptop);
    await publish.reached;
    const { tab: back } = await openRoom(bia, room, { tab: laptop.id });
    expect(back.received()[0]).toMatchObject({ type: "state", media: { connected: ["sending"], sending: [] } });
    return { ...setup, publish, back };
  }

  it("never goes live, since its page gave it up, and the tab can share again on a new connection", async () => {
    for (const fail of [false, true]) {
      const { instance, ownerTab, publish, back } = await startingAcrossSockets({ fail });
      publish.release();

      // Not `refused`, which the page would take for the answer to a press since.
      expect(await back.next()).toEqual({ type: "media", change: { type: "dropped", connection: "sending" } });
      await ownerTab.heartbeat();
      expect(ownerTab.received().filter((message) => message.type === "shares")).toEqual([]);
      await vi.waitFor(() => expect(instance.media.connections().flat()).toEqual([]));

      await shareWebcam(back);
      expect(await ownerTab.next()).toMatchObject({ type: "shares", change: { type: "started" } });
    }
  });

  it("refuses a press made meanwhile, and nothing goes live by that name", async () => {
    const { instance, ownerTab, publish, back } = await startingAcrossSockets();
    startWebcam(back);
    expect(await back.next()).toEqual({ type: "media", change: { type: "refused", kind: "webcam" } });
    publish.release();
    expect(await back.next()).toEqual({ type: "media", change: { type: "dropped", connection: "sending" } });
    await ownerTab.heartbeat();
    expect(ownerTab.received().filter((message) => message.type === "shares")).toEqual([]);
    expect(instance.media.connections().flat()).toEqual([]);
  });

  it("leaves the member's other device sharing when it was to take over from there", async () => {
    const { instance, owner, room, webcam, bia, biaTab } = await biaSharing();
    const { other } = await addSecondBrowser(instance, bia);
    const { tab: phone } = await openRoom(other, room);
    await connectMedia(phone, "sending");
    const publish = instance.media.hold("publish");
    phone.send({ type: "shares", request: { type: "start", kind: "webcam", offer: FAKE_OFFER, video: FAKE_VIDEO_MID, handOver: true } });
    await publish.reached;
    const { tab: back } = await openRoom(other, room, { tab: phone.id });
    publish.release();

    expect(await back.next()).toEqual({ type: "media", change: { type: "dropped", connection: "sending" } });
    expect(biaTab.received().filter((message) => message.type === "media" && message.change.type === "handed-over")).toEqual([]);
    expect((await openRoom(owner, room)).state.shares.live).toEqual([webcam]);
  });
});

describe("media that falters while the signaling connection is fine", () => {
  const faltering = { type: "media", request: { type: "faltering" } } as const;
  const recovered = { type: "media", request: { type: "recovered" } } as const;

  it("keeps the share live for 30 seconds while the browser tries to recover, then ends it", async () => {
    const { instance, owner, room, webcam, ownerTab, biaTab } = await biaSharing();
    biaTab.send(faltering);
    await biaTab.heartbeat();

    await pass(instance, 30 * SECOND - 1, [ownerTab, biaTab]);
    expect(ownerTab.queued()).toEqual([]);
    expect((await openRoom(owner, room)).state.shares.live).toEqual([webcam]);

    await instance.clock.advance(1);
    await ownerTab.heartbeat();
    expect(ownerTab.queued()).toEqual([
      { type: "shares", change: { type: "ended", share: webcam } },
      { type: "watching", change: { type: "unwatched", share: webcam } },
    ]);
    expect(await biaTab.next()).toEqual({ type: "shares", change: { type: "ended", share: webcam } });
    expect(await biaTab.next()).toEqual({ type: "watching", change: { type: "watchers", share: webcam, members: [] } });
    await vi.waitFor(() => expect(instance.media.connections().flat()).toEqual([]));

    // Its media connection failed and now carries nothing: the instance lets go of it, and the tab makes a new one.
    expect(await biaTab.next()).toEqual({ type: "media", change: { type: "dropped", connection: "sending" } });
    await shareWebcam(biaTab);
    expect(instance.media.credentials()).toHaveLength(3);
  });

  it("leaves what the tab watches alone, and keeps its media connection for it", async () => {
    const { instance, owner, room, webcam, ownerTab, biaTab } = await biaSharing();
    ownerTab.send(faltering);
    await pass(instance, 35 * SECOND, [ownerTab, biaTab]);

    // The owner shares nothing, so nothing ends, and the owner still watches Bia's webcam.
    expect(ownerTab.queued()).toEqual([]);
    expect(biaTab.queued()).toEqual([]);
    const { tab: again } = await openRoom(owner, room, { tab: ownerTab.id });
    expect(again.received()[0]).toMatchObject({ media: { connected: ["receiving"] } });
    stopWatching(again, webcam);
    expect(await again.next()).toEqual({ type: "watching", change: { type: "unwatched", share: webcam } });
  });

  it("leaves the share alone when the browser recovers in time", async () => {
    const { instance, owner, room, webcam, ownerTab, biaTab } = await biaSharing();
    biaTab.send(faltering);
    await pass(instance, 20 * SECOND, [ownerTab, biaTab]);
    biaTab.send(recovered);
    await biaTab.heartbeat();

    await pass(instance, 60 * SECOND, [ownerTab, biaTab]);

    expect(ownerTab.queued()).toEqual([]);
    expect((await openRoom(owner, room)).state.shares.live).toEqual([webcam]);
  });

  it("counts 30 seconds afresh when it falters again after recovering", async () => {
    const { instance, owner, room, webcam, ownerTab, biaTab } = await biaSharing();
    biaTab.send(faltering);
    await pass(instance, 20 * SECOND, [ownerTab, biaTab]);
    biaTab.send(recovered);
    biaTab.send(faltering);
    await pass(instance, 20 * SECOND, [ownerTab, biaTab]);

    expect(ownerTab.queued()).toEqual([]);
    expect((await openRoom(owner, room)).state.shares.live).toEqual([webcam]);
  });

  it("drops the connection as its shares end, however long the closes take, and leaves alone the one the tab makes next", async () => {
    const { instance, biaTab, ownerTab } = await biaSharing();
    biaTab.send({ type: "media", request: { type: "faltering" } });
    await pass(instance, 25 * SECOND, [biaTab, ownerTab]);
    const close = instance.media.hold("close");
    const passing = pass(instance, 5 * SECOND, [biaTab, ownerTab]);
    await close.reached;

    await vi.waitFor(() => expect(biaTab.queued()).toContainEqual({ type: "media", change: { type: "dropped", connection: "sending" } }));
    while (biaTab.queued().length > 0) await biaTab.next();
    await shareWebcam(biaTab);
    close.release();
    await passing;

    await vi.waitFor(() => expect(instance.media.connections().map((tracks) => tracks.length)).toEqual([0, 0, 1]));
    await biaTab.heartbeat();
    expect(biaTab.queued().filter((message) => message.type === "media")).toEqual([]);
  });

  it("counts no 30 seconds against the connection made after one that faltered was let go of", async () => {
    const { instance, owner, room, bia, ownerTab } = await biaSharing();
    const { other } = await addSecondBrowser(instance, bia);
    const { tab: phone } = await openRoom(other, room);
    await connectMedia(phone, "sending");
    phone.send({ type: "media", request: { type: "faltering" } });
    await phone.heartbeat();
    // Its only share is refused, so the connection goes, and with it what faltered.
    instance.media.fail("publish");
    startScreen(phone, { audio: null, video: "1" });
    expect(await phone.next()).toEqual({ type: "media", change: { type: "refused", kind: "screen" } });
    expect(await phone.next()).toEqual({ type: "media", change: { type: "dropped", connection: "sending" } });
    await connectMedia(phone, "sending");
    startScreen(phone, { audio: null, video: "1" });
    expect(await phone.next()).toMatchObject({ type: "media", change: { type: "published", kind: "screen" } });

    await pass(instance, 35 * SECOND, [phone, ownerTab]);
    expect(phone.queued().filter((message) => message.type === "media")).toEqual([]);
    expect((await openRoom(owner, room)).state.shares.live).toHaveLength(1);
  });

  it("can be left while a hand-over closes the share on it, and the tab makes another at once", async () => {
    const { instance, room, bia, biaTab } = await biaSharing();
    const { other } = await addSecondBrowser(instance, bia);
    const { tab: phone } = await openRoom(other, room);
    await connectMedia(phone, "sending");
    const close = instance.media.hold("close");
    phone.send({ type: "shares", request: { type: "start", kind: "webcam", offer: FAKE_OFFER, video: FAKE_VIDEO_MID, handOver: true } });
    await close.reached;

    biaTab.send({ type: "media", request: { type: "reconnect" } });
    await vi.waitFor(() => expect(biaTab.queued()).toContainEqual({ type: "media", change: { type: "dropped", connection: "sending" } }));
    while (biaTab.queued().length > 0) await biaTab.next();
    expect((await connectMedia(biaTab, "sending")).length).toBeGreaterThan(0);
    close.release();
  });
});

describe("a sharer who returns after the grace period ran out", () => {
  it("can start the share again on a new media connection, and nobody who watched it before is carried over", async () => {
    const { instance, owner, room, bia, webcam, ownerTab, biaTab } = await biaSharing();
    await biaTab.drop();
    await pass(instance, 35 * SECOND, [ownerTab]);
    expect(ownerTab.queued()).toContainEqual({ type: "watching", change: { type: "unwatched", share: webcam } });

    const { tab: again, state } = await openRoom(bia, room);
    expect(again.received()[0]).toMatchObject({ media: { connected: [] } });
    expect(state.shares.live).toEqual([]);
    await shareWebcam(again);

    await again.heartbeat();
    expect(again.queued()).toEqual([]);
    const { state: ownerState } = await openRoom(owner, room);
    expect(ownerState.shares.live).toEqual([webcam]);
    expect((await openRoom(bia, room)).state.watching.watchers).toEqual([]);
  });

  it("finds the share live from another device if they started it there meanwhile, and cannot start a second", async () => {
    const { instance, room, bia, biaId, ownerTab, biaTab } = await biaSharing();
    const { other: laptop } = await addSecondBrowser(instance, bia);
    await biaTab.drop();
    await pass(instance, 35 * SECOND, [ownerTab]);
    const { tab: laptopTab } = await openRoom(laptop, room);
    await shareWebcam(laptopTab);

    const { tab: again, state } = await openRoom(bia, room);
    expect(state.shares.live).toEqual([{ member: biaId, kind: "webcam" }]);
    await connectMedia(again, "sending");
    startWebcam(again);
    expect(await again.next()).toEqual({ type: "media", change: { type: "refused", kind: "webcam" } });
  });
});
