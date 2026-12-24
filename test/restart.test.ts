// A restart of the instance mid-session, as a graeae update or a Cloudflare restart does.
// Every socket drops, and the fake media server keeps its tracks, as the real one would.
// Live shares and watching stay on record, everyone is treated as in their grace period,
// and a sweep closes whatever the media server holds that no record accounts for.

import { describe, expect, it, vi } from "vitest";
import type { LiveShare } from "../src/shared/socket/index.ts";
import { startInstance, type TestBrowser, type TestInstance } from "./harness.ts";
import { addMember, connectMedia, setUpOwner, shareWebcam, startScreen, startWatching, startWebcam, watch } from "./steps.ts";
import { openRoom, type Tab } from "./sockets.ts";

const SECOND = 1000;

/** Moves the clock on by `ms`, with each of `alive` beating every 5 seconds on the way. */
async function pass(instance: TestInstance, ms: number, alive: Tab[]) {
  for (let left = ms; left > 0; left -= 5 * SECOND) {
    await instance.clock.advance(Math.min(left, 5 * SECOND));
    for (const tab of alive) await tab.heartbeat();
  }
}

/** The owner watching Bia's webcam, each with a tab open on the first room. */
async function ownerWatchingBia() {
  const instance = await startInstance();
  const owner = instance.browser();
  const room = await setUpOwner(owner);
  const { browser: bia } = await addMember(instance, owner, "Bia");
  const { tab: ownerTab, state: ownerState } = await openRoom(owner, room);
  const { tab: biaTab, state: biaState } = await openRoom(bia, room);
  await ownerTab.next(); // Bia arrived
  await shareWebcam(biaTab);
  await ownerTab.next(); // her webcam went live
  const biasWebcam: LiveShare = { member: biaState.people.you.id, kind: "webcam" };
  await connectMedia(ownerTab, "receiving");
  await watch(ownerTab, biasWebcam);
  await biaTab.next(); // the owner is watching
  return { instance, owner, bia, room, ownerTabId: ownerTab.id, biaTabId: biaTab.id, biasWebcam, ownerId: ownerState.people.you.id, biaId: biasWebcam.member };
}

describe("a restart of the instance mid-session", () => {
  it("keeps everyone present, sharing and watching while they reconnect within the grace period", async () => {
    const { instance, owner, bia, room, ownerTabId, biaTabId, biasWebcam, ownerId, biaId } = await ownerWatchingBia();

    await instance.restart();
    await instance.clock.advance(2 * SECOND);
    const { tab: ownerTab, state: ownerState } = await openRoom(owner, room, { tab: ownerTabId });
    const { state: biaState } = await openRoom(bia, room, { tab: biaTabId });

    expect(ownerState.presence).toEqual({ present: [ownerId, biaId], reconnecting: [] });
    expect(ownerState.shares.live).toEqual([biasWebcam]);
    expect(ownerState.watching.stage).toEqual([biasWebcam]);
    expect(biaState.watching.watchers).toEqual([{ share: biasWebcam, members: [ownerId] }]);
    // Bia came back as the same member, so nobody heard her leave or arrive.
    await ownerTab.heartbeat();
    expect(ownerTab.queued()).toEqual([]);
    expect(instance.media.connections().map((tracks) => tracks.length)).toEqual([1, 1]);
  });

  it("cuts off as usual whoever is not back when the grace period runs out", async () => {
    const { instance, owner, room, ownerTabId, biasWebcam, biaId } = await ownerWatchingBia();

    await instance.restart();
    await instance.clock.advance(2 * SECOND);
    const { tab: ownerTab } = await openRoom(owner, room, { tab: ownerTabId });
    await pass(instance, 25 * SECOND, [ownerTab]);
    expect(ownerTab.queued()).toEqual([
      { type: "presence", change: { type: "reconnecting", member: biaId } },
      { type: "shares", change: { type: "reconnecting", share: biasWebcam } },
    ]);
    await ownerTab.next();
    await ownerTab.next();

    // 30 seconds from the restart.
    await pass(instance, 5 * SECOND, [ownerTab]);

    expect(ownerTab.queued()).toEqual([
      { type: "presence", change: { type: "left", member: biaId } },
      { type: "shares", change: { type: "ended", share: biasWebcam } },
      { type: "watching", change: { type: "unwatched", share: biasWebcam } },
    ]);
    expect(instance.media.connections().flat()).toEqual([]);
  });

  it("ends the watching of a share whose sharer is not back in time, for a viewer who is", async () => {
    const { instance, owner, room, ownerTabId, biasWebcam } = await ownerWatchingBia();

    await instance.restart();
    const { tab: ownerTab, state } = await openRoom(owner, room, { tab: ownerTabId });
    expect(state.watching.stage).toEqual([biasWebcam]);
    await pass(instance, 30 * SECOND, [ownerTab]);

    const { state: later } = await openRoom(owner, room);
    expect(later.shares.live).toEqual([]);
    expect(later.watching.stage).toEqual([]);
  });
});

/** The owner and Bia, each with a tab open on the first room and its media connection made. */
async function ownerAndBia() {
  const instance = await startInstance();
  const owner = instance.browser();
  const room = await setUpOwner(owner);
  const { browser: bia } = await addMember(instance, owner, "Bia");
  const { tab: ownerTab, state: ownerState } = await openRoom(owner, room);
  const { tab: biaTab, state: biaState } = await openRoom(bia, room);
  await ownerTab.next(); // Bia arrived
  await connectMedia(biaTab, "sending");
  await connectMedia(ownerTab, "receiving");
  const biasWebcam: LiveShare = { member: biaState.people.you.id, kind: "webcam" };
  return { instance, owner, bia, room, ownerTab, biaTab, biasWebcam, ownerId: ownerState.people.you.id };
}

/** Has `tab`, whose media connection is made, start its webcam, and `other` hear it go live. */
async function goLive(tab: Tab, other: Tab) {
  startWebcam(tab);
  expect(await tab.next()).toMatchObject({ type: "media", change: { type: "published" } });
  expect(await tab.next()).toMatchObject({ type: "shares", change: { type: "started" } });
  expect(await other.next()).toMatchObject({ type: "shares", change: { type: "started" } });
}

describe("the sweep after a restart", () => {
  it("clears the record of a share the instance stopped in the middle of starting, before the media server heard of it", async () => {
    const { instance, bia, room, biaTab } = await ownerAndBia();
    const publish = instance.media.hold("publish");
    startWebcam(biaTab);
    await publish.reached;

    await instance.restart();
    const { tab: back, state } = await openRoom(bia, room, { tab: biaTab.id });

    expect(state.shares.live).toEqual([]);
    // Nothing of the half-made share is left to refuse a new one.
    await vi.waitFor(async () => {
      startWebcam(back);
      expect(await back.next()).toMatchObject({ type: "media", change: { type: "published" } });
    });
    expect(instance.media.connections().flat()).toHaveLength(1);
  });

  it("closes a share's track the media server made just as the instance stopped, which never went live", async () => {
    const { instance, bia, room, biaTab } = await ownerAndBia();
    const publish = instance.media.hold("publish", { done: true });
    startWebcam(biaTab);
    await publish.reached;
    expect(instance.media.connections().flat()).toHaveLength(1);

    await instance.restart();
    const { state } = await openRoom(bia, room);

    expect(state.shares.live).toEqual([]);
    await vi.waitFor(() => expect(instance.media.connections().flat()).toEqual([]));
  });

  it("closes a pull the media server made just as the instance stopped, and the share stays off the stage", async () => {
    const { instance, owner, room, ownerTab, biaTab, biasWebcam } = await ownerAndBia();
    // The media server takes no other pull into the owner's connection until the pull's offer is answered.
    instance.media.oneOfferAtATime();
    await goLive(biaTab, ownerTab);
    const pull = instance.media.hold("pull", { done: true });
    startWatching(ownerTab, biasWebcam);
    await pull.reached;
    expect(instance.media.connections().flat()).toHaveLength(2);

    await instance.restart();
    const { tab: back, state } = await openRoom(owner, room, { tab: ownerTab.id });

    expect(state.watching.stage).toEqual([]);
    await vi.waitFor(() => expect(instance.media.connections().map((tracks) => tracks.length)).toEqual([1, 0]));
    // And the owner can watch it afresh, on a new connection: the old one is blocked
    // by the offer nobody will answer, and carries nothing, so it is let go of.
    startWatching(back, biasWebcam);
    expect(await back.next()).toEqual({ type: "media", change: { type: "dropped", connection: "receiving" } });
    expect(await back.next()).toEqual({ type: "media", change: { type: "pull-refused", share: biasWebcam, blocked: true } });
    await connectMedia(back, "receiving");
    await watch(back, biasWebcam);
  });
});

describe("the sweep at a cut-off", () => {
  it("closes a pulled track the media server made although it reported the pull failed", async () => {
    const { instance, ownerTab, biaTab, biasWebcam } = await ownerAndBia();
    await goLive(biaTab, ownerTab);
    instance.media.fail("pull", { done: true });
    startWatching(ownerTab, biasWebcam);
    expect(await ownerTab.next()).toEqual({ type: "media", change: { type: "pull-refused", share: biasWebcam } });

    // The owner's connection now carries nothing, so it is let go of: but not before the
    // stray track on it is closed.
    expect(await ownerTab.next()).toEqual({ type: "media", change: { type: "dropped", connection: "receiving" } });
    await vi.waitFor(() => expect(instance.media.connections().map((tracks) => tracks.length)).toEqual([1, 0]));
  });

  it("closes such a track at the cut-off when the connection is not let go of", async () => {
    const { instance, ownerTab, biaTab, biasWebcam } = await ownerAndBia();
    await goLive(biaTab, ownerTab);
    // Bia shares her screen too, and the owner watches it, so a refused watch leaves the
    // owner's receiving connection carrying something.
    startScreen(biaTab, { audio: null, video: "2" });
    expect(await biaTab.next()).toMatchObject({ type: "media", change: { type: "published" } });
    expect(await biaTab.next()).toMatchObject({ type: "shares", change: { type: "started" } });
    expect(await ownerTab.next()).toMatchObject({ type: "shares", change: { type: "started" } });
    await watch(ownerTab, { member: biasWebcam.member, kind: "screen" });
    instance.media.fail("pull", { done: true });
    startWatching(ownerTab, biasWebcam);
    expect(await ownerTab.next()).toEqual({ type: "media", change: { type: "pull-refused", share: biasWebcam } });
    expect(instance.media.connections().map((tracks) => tracks.length)).toEqual([2, 2]);

    await ownerTab.close();

    await vi.waitFor(() => expect(instance.media.connections().map((tracks) => tracks.length)).toEqual([2, 0]));
  });
});

describe("an empty media connection", () => {
  it("is left alone when its browser is cut off, and its record dropped", async () => {
    const { instance, owner, biaTab, biasWebcam } = await ownerAndBia();

    const removed = await owner.fetch(`/api/owner/people/${biasWebcam.member}`, { method: "DELETE" });
    expect(removed.status).toBe(204);
    expect(await biaTab.next()).toEqual({ type: "gone" });
    // The cut-off swept it, found nothing to close, and left the connection open.
    expect(instance.media.calls("tracks")).toBe(1);
    expect(instance.media.connections()).toEqual([[], []]);

    // No record of it is left: the sweep after a restart asks only about the owner's.
    await instance.restart();
    expect((await owner.fetch("/api/me")).status).toBe(200);
    await vi.waitFor(() => expect(instance.media.calls("tracks")).toBe(2));
    await owner.fetch("/api/me");
    expect(instance.media.calls("tracks")).toBe(2);
  });
});

/**
 * The owner removes `member` while the cut-off's sweep waits on the media server for the
 * member's media connection, and the instance restarts before the cut-off forgets it:
 * the member's tab, whose device is gone, is never back.
 */
async function removedAsTheInstanceRestarts(instance: TestInstance, owner: TestBrowser, member: string) {
  const sweeping = instance.media.hold("tracks");
  const removed = await owner.fetch(`/api/owner/people/${member}`, { method: "DELETE" });
  expect(removed.status).toBe(204);
  await sweeping.reached;
  await instance.restart();
}

/** Wakes the restarted instance with a request of `browser`'s, and waits for its sweep after the restart to finish. */
async function sweptAfterRestart(instance: TestInstance, browser: TestBrowser) {
  const swept = () => instance.logs().filter((line) => line.event === "restart.swept").length;
  const before = swept();
  expect((await browser.fetch("/api/me")).status).toBe(200);
  await vi.waitFor(() => expect(swept()).toBe(before + 1));
}

/**
 * The owner sharing a webcam and a screen, and Bia watching the screen on her receiving
 * connection, which also carries a pull of the webcam the media server made although it
 * reported the pull failed: a track no record accounts for.
 */
async function biaWithAStrayPull() {
  const instance = await startInstance();
  const owner = instance.browser();
  const room = await setUpOwner(owner);
  const { browser: bia } = await addMember(instance, owner, "Bia");
  const { tab: ownerTab, state: ownerState } = await openRoom(owner, room);
  const { tab: biaTab, state: biaState } = await openRoom(bia, room);
  await ownerTab.next(); // Bia arrived
  await shareWebcam(ownerTab);
  await biaTab.next(); // the owner's webcam went live
  startScreen(ownerTab, { audio: null, video: "2" });
  expect(await ownerTab.next()).toMatchObject({ type: "media", change: { type: "published" } });
  expect(await ownerTab.next()).toMatchObject({ type: "shares", change: { type: "started" } });
  expect(await biaTab.next()).toMatchObject({ type: "shares", change: { type: "started" } });
  const ownersWebcam: LiveShare = { member: ownerState.people.you.id, kind: "webcam" };
  await connectMedia(biaTab, "receiving");
  await watch(biaTab, { member: ownersWebcam.member, kind: "screen" });
  instance.media.fail("pull", { done: true });
  startWatching(biaTab, ownersWebcam);
  expect(await biaTab.next()).toEqual({ type: "media", change: { type: "pull-refused", share: ownersWebcam } });
  expect(instance.media.connections().map((tracks) => tracks.length)).toEqual([2, 2]);
  return { instance, owner, biaId: biaState.people.you.id };
}

describe("a media connection no tab is left to use", () => {
  it("is swept once after a restart, then forgotten", async () => {
    const { instance, owner, biasWebcam } = await ownerAndBia();
    await removedAsTheInstanceRestarts(instance, owner, biasWebcam.member);

    await sweptAfterRestart(instance, owner);
    // The cut-off's, then the owner's and Bia's.
    expect(instance.media.calls("tracks")).toBe(3);

    // The next restart asks about the owner's alone, whose tab is in its grace period.
    await instance.restart();
    await sweptAfterRestart(instance, owner);
    expect(instance.media.calls("tracks")).toBe(4);
  });

  it("is kept when the media server cannot be asked about it, and asked about after the next restart", async () => {
    const { instance, owner, biasWebcam } = await ownerAndBia();
    await removedAsTheInstanceRestarts(instance, owner, biasWebcam.member);
    instance.media.fail("tracks");
    instance.media.fail("tracks");

    await sweptAfterRestart(instance, owner);
    expect(instance.logs().filter((line) => line.event === "sweep.skipped")).toHaveLength(2);

    await instance.restart();
    await sweptAfterRestart(instance, owner);
    // The owner's and Bia's, asked again.
    expect(instance.media.calls("tracks")).toBe(5);

    await instance.restart();
    await sweptAfterRestart(instance, owner);
    expect(instance.media.calls("tracks")).toBe(6);
  });

  it("is forgotten once the sweep has closed the track on it no record accounts for", async () => {
    const { instance, owner, biaId } = await biaWithAStrayPull();
    await removedAsTheInstanceRestarts(instance, owner, biaId);

    await sweptAfterRestart(instance, owner);
    expect(instance.media.connections().map((tracks) => tracks.length)).toEqual([2, 0]);
    expect(instance.media.calls("tracks")).toBe(3);

    await instance.restart();
    await sweptAfterRestart(instance, owner);
    expect(instance.media.calls("tracks")).toBe(4);
  });

  it("is kept while the close of such a track fails, and forgotten once a try closes it", async () => {
    const { instance, owner, biaId } = await biaWithAStrayPull();
    await removedAsTheInstanceRestarts(instance, owner, biaId);
    instance.media.fail("close");
    instance.media.fail("close");

    await sweptAfterRestart(instance, owner);
    expect(instance.media.connections().map((tracks) => tracks.length)).toEqual([2, 1]);
    // Still on record: the next restart asks about it again, and its close fails again.
    await instance.restart();
    await sweptAfterRestart(instance, owner);
    expect(instance.media.calls("tracks")).toBe(5);
    expect(instance.media.connections().map((tracks) => tracks.length)).toEqual([2, 1]);

    // The close is tried again, and succeeds.
    await instance.clock.advance(5 * SECOND);
    expect(instance.media.connections().map((tracks) => tracks.length)).toEqual([2, 0]);
    await instance.restart();
    await sweptAfterRestart(instance, owner);
    expect(instance.media.calls("tracks")).toBe(6);
  });

  it("is forgotten once a sweep finds gone a track whose close waits to be tried again", async () => {
    const { instance, owner, biaId } = await biaWithAStrayPull();
    await removedAsTheInstanceRestarts(instance, owner, biaId);
    // The media server closes the track but its answer is lost: the close waits to be tried again.
    instance.media.fail("close", { done: true });

    await sweptAfterRestart(instance, owner);
    expect(instance.media.connections().map((tracks) => tracks.length)).toEqual([2, 0]);
    expect(instance.media.calls("tracks")).toBe(3);
    const closes = instance.media.calls("close");

    // The next sweep finds nothing left on it, though the close was never tried again.
    await instance.restart();
    await sweptAfterRestart(instance, owner);
    expect(instance.media.calls("tracks")).toBe(5);
    expect(instance.media.calls("close")).toBe(closes);

    await instance.restart();
    await sweptAfterRestart(instance, owner);
    expect(instance.media.calls("tracks")).toBe(6);
  });
});

describe("a tab that had left before the instance started again", () => {
  /** The owner's page opened now: whether Bia is present in it, and what it hears in the 45 seconds after. */
  async function biaSeenAfresh(instance: TestInstance, owner: TestBrowser, room: string, biaId: string) {
    const { tab, state } = await openRoom(owner, room);
    await pass(instance, 45 * SECOND, [tab]);
    const heard = tab.received().filter((message) => message.type === "presence" || message.type === "shares");
    await tab.close();
    return { present: state.presence.present.includes(biaId), live: state.shares.live, heard };
  }

  it.each(["restart", "evict"] as const)("is not present again for a share whose close never goes through, at any later start (%s)", async (how) => {
    const { instance, owner, room, ownerTabId, biaTabId, biaId, bia } = await ownerWatchingBia();
    const { tab: ownerTab } = await openRoom(owner, room, { tab: ownerTabId });
    const { tab: biaTab } = await openRoom(bia, room, { tab: biaTabId });
    for (let i = 0; i < 40; i++) instance.media.fail("close");
    await biaTab.close();
    await pass(instance, 60 * SECOND, [ownerTab]);
    await ownerTab.close();

    for (let start = 0; start < 2; start++) {
      await instance[how]();
      expect(await biaSeenAfresh(instance, owner, room, biaId)).toEqual({ present: false, live: [], heard: [] });
    }
    // Its record is kept, and closed once the media server answers.
    expect(instance.media.connections()[0]).toHaveLength(1);
    while (instance.media.queued("close") > 0) await instance.clock.advance(300 * SECOND);
    await instance.clock.advance(300 * SECOND);
    await vi.waitFor(() => expect(instance.media.connections().flat()).toEqual([]));
  });

  it("has what was left of its cut-off done at once, and is present to nobody", async () => {
    const { instance, owner, room, ownerTabId, biaId } = await ownerWatchingBia();
    const { tab: ownerTab } = await openRoom(owner, room, { tab: ownerTabId });
    await ownerTab.heartbeat();
    // The instance stops as the first close of Bia's removal is under way.
    const close = instance.media.hold("close");
    expect((await owner.fetch(`/api/owner/people/${biaId}`, { method: "DELETE" })).status).toBe(204);
    await close.reached;
    await instance.restart();

    await sweptAfterRestart(instance, owner);
    expect(instance.media.connections().flat()).toEqual([]);
    expect(await biaSeenAfresh(instance, owner, room, biaId)).toMatchObject({ present: false, live: [] });
  });

  it("no longer watches what it watched as it left, though the instance stopped before that was closed", async () => {
    const { instance, owner, bia, room, ownerTabId, biaTabId, biasWebcam } = await ownerWatchingBia();
    const { tab: biaTab } = await openRoom(bia, room, { tab: biaTabId });
    const { tab: ownerTab } = await openRoom(owner, room, { tab: ownerTabId });
    const close = instance.media.hold("close");
    void ownerTab.close();
    await close.reached;
    await biaTab.heartbeat();
    await instance.restart();
    const { tab: back, state } = await openRoom(bia, room, { tab: biaTabId });

    expect(state.presence.present).toEqual([biasWebcam.member]);
    await vi.waitFor(() => expect(instance.media.connections().map((tracks) => tracks.length)).toEqual([1, 0]));
    await back.heartbeat();
    expect((await openRoom(bia, room, { tab: biaTabId })).state).toMatchObject({ shares: { live: [biasWebcam] }, watching: { watchers: [] } });
  });
});

describe("a media connection of a tab in its grace period after a restart", () => {
  it("is kept by the sweep, for the tab to share on when it is back", async () => {
    const { instance, bia, room, biaTab } = await ownerAndBia();

    await instance.restart();
    await sweptAfterRestart(instance, bia);
    const { tab: back } = await openRoom(bia, room, { tab: biaTab.id });

    startWebcam(back);
    expect(await back.next()).toMatchObject({ type: "media", change: { type: "published" } });
  });

  it("is kept when the tab is back before the sweep has finished with it", async () => {
    const { instance, owner, bia, room, biaTab } = await ownerAndBia();
    const sweeping = instance.media.hold("tracks");

    await instance.restart();
    const swept = sweptAfterRestart(instance, owner);
    await sweeping.reached;
    const { tab: back } = await openRoom(bia, room, { tab: biaTab.id });
    sweeping.release();
    await swept;

    startWebcam(back);
    expect(await back.next()).toMatchObject({ type: "media", change: { type: "published" } });
  });
});

describe("the sweep", () => {
  it("never runs by the clock alone", async () => {
    const { instance, ownerTab, biaTab, biasWebcam } = await ownerAndBia();
    await goLive(biaTab, ownerTab);
    await watch(ownerTab, biasWebcam);

    await pass(instance, 10 * 60 * SECOND, [ownerTab, biaTab]);

    expect(instance.media.calls("tracks")).toBe(0);
  });
});
