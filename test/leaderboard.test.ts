// The dino game's leaderboard: each room's best run of each member with access to it, as
// the tabs on it are told. Tabs are driven only through their sockets and the instance's
// HTTP routes.

import { describe, expect, it } from "vitest";
import { applyMessage, type RoomView } from "../src/shared/socket/index.ts";
import { startInstance, type TestBrowser } from "./harness.ts";
import { addMember, addSecondBrowser, createRoom, setUpOwner, shareWebcam } from "./steps.ts";
import { addressOf, openRoom, type Tab } from "./sockets.ts";

/** An instance whose owner and Bia each have a tab open on its first room, with nothing left to read. */
async function ownerAndBia() {
  const instance = await startInstance();
  const owner = instance.browser();
  const room = await setUpOwner(owner);
  const { browser: bia } = await addMember(instance, owner, "Bia");
  const { tab: ownerTab, state } = await openRoom(owner, room);
  const { tab: biaTab, state: biaState } = await openRoom(bia, room);
  await ownerTab.next(); // Bia arrived
  return { instance, room, owner, ownerTab, ownerId: state.people.you.id, bia, biaTab, biaId: biaState.people.you.id };
}

/** What the page sends when a run of the dino game ends with `score`. */
function endRun(tab: Tab, score: number) {
  tab.send({ type: "leaderboard", request: { type: "ended", score } });
}

/** The leaderboard as `tab` has it: the state it opened with, and every change it has heard since. */
async function seenBy(tab: Tab) {
  await tab.heartbeat();
  return lines(tab.received().reduce<RoomView | null>(applyMessage, null)!);
}

/** What the owner page sends to give `member` access to `room` (PUT) or take it away (DELETE). */
async function setAccess(owner: TestBrowser, method: "PUT" | "DELETE", member: string, room: string) {
  const answer = await owner.fetch(`/api/owner/people/${member}/rooms/${addressOf(room)}`, { method });
  expect(answer.status).toBe(200);
}

/** A room's leaderboard, each line as its member and score. */
const lines = (state: RoomView) => state.leaderboard.entries.map(({ member, score }) => [member, score]);

describe("the leaderboard", () => {
  it("is empty until a run ends, then holds its member's score, which every tab in the room hears at once", async () => {
    const { room, owner, ownerTab, bia, biaTab, biaId } = await ownerAndBia();
    const { tab: biasOther, state } = await openRoom(bia, room);
    expect(state.leaderboard).toEqual({ entries: [] });

    endRun(biaTab, 312);

    const best = { type: "leaderboard", change: { type: "best", entry: expect.objectContaining({ member: biaId, score: 312 }) } };
    expect(await biaTab.next()).toEqual(best);
    expect(await biasOther.next()).toEqual(best);
    expect(await ownerTab.next()).toEqual(best);
    expect(lines((await openRoom(owner, room)).state)).toEqual([[biaId, 312]]);
  });

  it("takes a better run in the place of a member's last best", async () => {
    const { room, owner, ownerTab, biaTab, biaId } = await ownerAndBia();
    endRun(biaTab, 312);
    await ownerTab.next();

    endRun(biaTab, 313);

    expect(await ownerTab.next()).toMatchObject({ type: "leaderboard", change: { entry: { member: biaId, score: 313 } } });
    expect(lines((await openRoom(owner, room)).state)).toEqual([[biaId, 313]]);
  });

  it("neither changes nor says anything for a run that is lower than the member's best, or equal to it", async () => {
    const { instance, room, owner, ownerTab, biaTab } = await ownerAndBia();
    endRun(biaTab, 312);
    await biaTab.next();
    await ownerTab.next();
    const { state: before } = await openRoom(owner, room);
    await instance.clock.advance(1000);

    endRun(biaTab, 311);
    endRun(biaTab, 312);
    await biaTab.heartbeat();
    await ownerTab.heartbeat();

    expect(biaTab.queued()).toEqual([]);
    expect(ownerTab.queued()).toEqual([]);
    expect((await openRoom(owner, room)).state.leaderboard).toEqual(before.leaderboard);
  });

  it("is in the order of the scores, and of two that are equal the one reached first is higher", async () => {
    const { instance, room, owner, ownerTab, ownerId, biaTab, biaId } = await ownerAndBia();
    const { browser: caio } = await addMember(instance, owner, "Caio");
    const { tab: caioTab, state } = await openRoom(caio, room);
    const caioId = state.people.you.id;
    const { tab: watching } = await openRoom(caio, room);
    // Every run is one second after the last.
    const run = async (tab: Tab, score: number) => {
      endRun(tab, score);
      await tab.heartbeat();
      await instance.clock.advance(1000);
    };

    await run(ownerTab, 200);
    await run(caioTab, 500);
    await run(biaTab, 100);
    await run(biaTab, 200);

    const order = [
      [caioId, 500],
      [ownerId, 200],
      [biaId, 200],
    ];
    expect(lines((await openRoom(owner, room)).state)).toEqual(order);
    // A tab that heard each best as it came has them in the same order.
    expect(await seenBy(watching)).toEqual(order);
  });

  it("takes no notice of a score the game cannot show", async () => {
    const { instance, room, owner, ownerTab, biaTab, biaId } = await ownerAndBia();

    for (const score of [-1, 12.5, "312", 1_000_000, null, undefined, [312]]) endRun(biaTab, score as number);
    await biaTab.heartbeat();
    await ownerTab.heartbeat();

    expect(biaTab.queued()).toEqual([]);
    expect(ownerTab.queued()).toEqual([]);
    expect(lines((await openRoom(owner, room)).state)).toEqual([]);
    expect(instance.logs().filter((line) => line.level === "error")).toEqual([]);
    // The most its six digits hold is one.
    endRun(biaTab, 999_999);
    await biaTab.heartbeat();
    expect(lines((await openRoom(owner, room)).state)).toEqual([[biaId, 999_999]]);
  });

  it("leaves out a member without access to the room, and has their score again once access is given back", async () => {
    const { room, owner, ownerTab, ownerId, biaTab, biaId } = await ownerAndBia();
    endRun(ownerTab, 100);
    endRun(biaTab, 312);
    await biaTab.heartbeat();

    await setAccess(owner, "DELETE", biaId, room);

    expect(await seenBy(ownerTab)).toEqual([[ownerId, 100]]);
    // A tab opened meanwhile has never heard her score.
    const { tab: opened, state } = await openRoom(owner, room);
    expect(lines(state)).toEqual([[ownerId, 100]]);

    await setAccess(owner, "PUT", biaId, room);

    const both = [
      [biaId, 312],
      [ownerId, 100],
    ];
    expect(await seenBy(opened)).toEqual(both);
    expect(await seenBy(ownerTab)).toEqual(both);
    expect(lines((await openRoom(owner, room)).state)).toEqual(both);
  });

  it("loses a removed member's score for good, on every tab", async () => {
    const { instance, room, owner, ownerTab, ownerId, biaTab, biaId } = await ownerAndBia();
    endRun(ownerTab, 100);
    endRun(biaTab, 312);
    await biaTab.heartbeat();

    expect((await owner.fetch(`/api/owner/people/${biaId}`, { method: "DELETE" })).status).toBe(204);

    expect(await seenBy(ownerTab)).toEqual([[ownerId, 100]]);
    await instance.restart();
    expect(lines((await openRoom(owner, room)).state)).toEqual([[ownerId, 100]]);
  });

  it("takes no run from a tab whose member has just lost access, while its socket is still open", async () => {
    const { instance, room, owner, ownerTab, biaTab, biaId } = await ownerAndBia();
    // The tab hears it is gone only once the media server has closed what it shared.
    await shareWebcam(biaTab);
    const close = instance.media.hold("close");
    await setAccess(owner, "DELETE", biaId, room);
    await close.reached;

    endRun(biaTab, 312);
    await ownerTab.heartbeat();
    close.release();
    await biaTab.closed();
    await setAccess(owner, "PUT", biaId, room);

    expect(await seenBy(ownerTab)).toEqual([]);
    expect(lines((await openRoom(owner, room)).state)).toEqual([]);
  });

  it("keeps each room's own, and a run counts only in the room it was played in", async () => {
    const instance = await startInstance();
    const owner = instance.browser();
    const first = await setUpOwner(owner);
    const second = await createRoom(owner, "Late shift");
    const { tab: firstTab, state } = await openRoom(owner, first);
    const { tab: secondTab } = await openRoom(owner, second);
    const ownerId = state.people.you.id;

    endRun(firstTab, 500);
    endRun(secondTab, 90);
    await firstTab.heartbeat();
    await secondTab.heartbeat();

    expect(await seenBy(firstTab)).toEqual([[ownerId, 500]]);
    expect(await seenBy(secondTab)).toEqual([[ownerId, 90]]);
    expect(lines((await openRoom(owner, first)).state)).toEqual([[ownerId, 500]]);
    expect(lines((await openRoom(owner, second)).state)).toEqual([[ownerId, 90]]);
  });

  it("holds one best for a member, whichever of their tabs or devices played it", async () => {
    const { instance, room, ownerTab, bia, biaTab, biaId } = await ownerAndBia();
    const { other: laptop } = await addSecondBrowser(instance, bia);
    const { tab: laptopTab } = await openRoom(laptop, room);

    endRun(biaTab, 312);
    await biaTab.heartbeat();
    endRun(laptopTab, 200);
    await laptopTab.heartbeat();
    expect(await seenBy(ownerTab)).toEqual([[biaId, 312]]);

    endRun(laptopTab, 400);
    await laptopTab.heartbeat();
    for (const tab of [ownerTab, biaTab, laptopTab]) expect(await seenBy(tab)).toEqual([[biaId, 400]]);
  });

  it("follows a member through a new display name", async () => {
    const { room, owner, ownerTab, bia, biaTab, biaId } = await ownerAndBia();
    endRun(biaTab, 312);
    await biaTab.heartbeat();

    const renamed = await bia.fetch("/api/me/name", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: "Beatriz" }),
    });
    expect(renamed.status).toBe(200);

    await ownerTab.heartbeat();
    const seen = ownerTab.received().reduce<RoomView | null>(applyMessage, null)!;
    for (const view of [seen, (await openRoom(owner, room)).state]) {
      expect(lines(view)).toEqual([[biaId, 312]]);
      expect(view.people.members).toContainEqual({ id: biaId, name: "Beatriz" });
    }
  });

  it("is kept through a restart, with the time each score was reached", async () => {
    const { instance, room, owner, ownerTab, biaTab } = await ownerAndBia();
    endRun(biaTab, 312);
    await biaTab.heartbeat();
    await instance.clock.advance(1000);
    endRun(ownerTab, 312);
    await ownerTab.heartbeat();
    const { state: before } = await openRoom(owner, room);

    await instance.restart();

    const { state } = await openRoom(owner, room);
    expect(state.leaderboard.entries).toHaveLength(2);
    expect(state.leaderboard).toEqual(before.leaderboard);
  });

  it("leaves one line in the logs for a new best, and none for a run that is not one", async () => {
    const { instance, room, biaTab, biaId } = await ownerAndBia();

    endRun(biaTab, 312);
    endRun(biaTab, 300);
    await biaTab.heartbeat();

    expect(instance.logs().filter((line) => line.event === "leaderboard.best")).toEqual([
      expect.objectContaining({ source: "instance", member: biaId, tab: biaTab.id, room: addressOf(room), score: 312 }),
    ]);
  });
});
