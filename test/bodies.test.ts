// What a request may weigh. The instance reads a body whole into its memory, which every
// room shares, so one over a small limit is refused before that, whoever sends it.

import { describe, expect, it } from "vitest";
import { SETUP_SECRET, startInstance, type TestInstance } from "./harness.ts";
import { addressOf } from "./sockets.ts";
import { answer, createInvite, createRoom, setUpOwner } from "./steps.ts";

const KB = 1024;
const MB = 1024 * KB;

/** `body` as JSON and then spaces, which JSON allows, up to `bytes`. */
function padded(body: unknown, bytes: number): string {
  return JSON.stringify(body).padEnd(bytes, " ");
}

/** `text` as a body that does not give its length. */
function streamed(text: string): RequestInit {
  const body = new ReadableStream<Uint8Array>({
    start(controller) {
      controller.enqueue(new TextEncoder().encode(text));
      controller.close();
    },
  });
  return { body, duplex: "half" } as RequestInit;
}

/** A body of spaces with no length given, up to 64 MB, and how much of it has been taken. */
function endless(): { init: RequestInit; taken: () => number } {
  const chunk = new Uint8Array(64 * KB).fill(32);
  let taken = 0;
  const body = new ReadableStream<Uint8Array>({
    pull(controller) {
      if (taken >= 64 * MB) return controller.close();
      taken += chunk.length;
      controller.enqueue(chunk);
    },
  });
  return { init: { body, duplex: "half" } as RequestInit, taken: () => taken };
}

async function owned() {
  const instance = await startInstance();
  const owner = instance.browser();
  const room = addressOf(await setUpOwner(owner));
  return { instance, owner, room };
}

describe("a body over the limit", () => {
  it("is refused on every route that reads one, with its length given or not", async () => {
    const { owner, room } = await owned();

    for (const [method, address, body] of [
      ["POST", "/api/setup", { secret: SETUP_SECRET }],
      ["POST", "/api/me/name", { name: "Ana" }],
      ["POST", "/api/owner/invites", { name: "Bia" }],
      ["POST", "/api/owner/rooms", { name: "The den" }],
      ["PATCH", `/api/owner/rooms/${room}`, { name: "The den" }],
      ["PUT", "/api/owner/usage/reset-day", { day: 5 }],
      ["PUT", "/api/owner/usage/budget", { gigabytes: 5 }],
    ] as const) {
      const refused = await answer(await owner.fetch("/a-refused-address"));
      const over = padded(body, 17 * KB);
      expect(await answer(await owner.fetch(address, { method, body: over })), address).toEqual(refused);
      expect(await answer(await owner.fetch(address, { method, ...streamed(over) })), address).toEqual(refused);
      const under = padded(body, 15 * KB);
      expect((await owner.fetch(address, { method, body: under })).status, address).toBe(200);
      expect((await owner.fetch(address, { method, ...streamed(under) })).status, address).toBe(200);
    }
  });

  it("is refused by its length alone, and one that gives none is read no further than the limit", async () => {
    const { instance } = await owned();
    const refused = await answer(await instance.fetch("/a-refused-address"));

    const { init, taken } = endless();

    expect(await answer(await instance.fetch("/api/setup", { method: "POST", ...init }))).toEqual(refused);
    expect(taken()).toBeLessThan(4 * MB);
  });

  it("is a wrong secret where there is no owner yet, as any body that holds none", async () => {
    const instance = await startInstance();

    const tried = await instance.fetch("/api/setup", { method: "POST", body: padded({ secret: SETUP_SECRET }, 17 * KB) });

    expect(await tried.json()).toEqual({ problem: "wrong" });
  });

  it("clears the largest the app sends: a longest name in the widest letters, in hundreds of rooms", async () => {
    const { owner } = await owned();
    const name = "🦕".repeat(40);
    const rooms = [];
    for (let i = 0; i < 300; i++) rooms.push(await createRoom(owner, `Room ${i}`));

    expect((await createInvite(owner, { name, rooms })).status).toBe(200);
  });
});

describe("a page's batch of log lines", () => {
  const linesOf = (instance: TestInstance, event: string) => instance.logs().filter((line) => line.event === event);

  it("is taken at the most events it holds, each a long one", async () => {
    const { instance, owner } = await owned();
    const events = Array.from({ length: 200 }, (_, up) => ({ event: "test.long", up, stack: "x".repeat(4 * KB) }));

    const posted = await owner.fetch("/api/log", { method: "POST", body: JSON.stringify({ type: "events", events }) });

    expect(posted.status).toBe(204);
    expect(linesOf(instance, "test.long")).toHaveLength(200);
  });

  it("over its limit is let go of unread, with a line that says so, so the page does not send it again", async () => {
    const { instance, owner } = await owned();
    const { init, taken } = endless();

    expect((await owner.fetch("/api/log", { method: "POST", ...init })).status).toBe(204);
    expect((await owner.fetch("/api/log", { method: "POST", body: padded({ type: "events", events: [] }, MB + 1) })).status).toBe(204);

    expect(taken()).toBeLessThan(8 * MB);
    expect(linesOf(instance, "tab.batch")).toEqual([
      expect.objectContaining({ level: "warn", why: "too large", device: expect.any(String) }),
      expect.objectContaining({ level: "warn", why: "too large", bytes: MB + 1 }),
    ]);
  });
});
