import { describe, expect, it } from "vitest";
import type { DeviceInviteAnswer } from "../src/shared/api.ts";
import type { LiveShare, ServerMessage } from "../src/shared/socket/index.ts";
import { SETUP_SECRET, startInstance, type TestBrowser } from "./harness.ts";
import { openRoom, type Tab } from "./sockets.ts";
import { addDevice, addMember, answer, connectMedia, pressJoin, setUpOwner, shareWebcam, useSetupSecret, watch } from "./steps.ts";

/** Reads `tab`'s messages until `wanted` arrives, and returns every message read on the way, `wanted` last. */
async function until(tab: Tab, wanted: (message: ServerMessage) => boolean): Promise<ServerMessage[]> {
  const read: ServerMessage[] = [];
  for (;;) {
    const message = await tab.next();
    read.push(message);
    if (wanted(message)) return read;
  }
}

/** What the setup page asks once the browser is the owner's, and again on "Check again". */
function checkMedia(browser: TestBrowser) {
  return browser.fetch("/api/owner/media-check", { method: "POST" });
}

/** What the setup page's form sends, with what is in its "Display name" field. */
function setUpNamed(browser: TestBrowser, name: unknown) {
  return browser.fetch("/api/setup", { method: "POST", body: JSON.stringify({ secret: SETUP_SECRET, name }) });
}

const THIRTY_ONE_CHARACTERS = "0123456789abcdef0123456789abcde";

const WRONG = [`${SETUP_SECRET}x`, SETUP_SECRET.slice(0, -1), SETUP_SECRET.toUpperCase(), ""];

describe("an instance with no owner yet", () => {
  it("leads every page address to the setup page, and still refuses everything else", async () => {
    const instance = await startInstance();

    for (const address of ["/", "/r/a-room", "/you", "/owner/people", "/invite/not-a-real-invite", "/a/b/c?d=e"]) {
      const led = await instance.fetch(address);
      expect(led.status, address).toBe(302);
      expect(led.headers.get("Location"), address).toBe("/setup");
    }
    const page = await instance.fetch("/setup");
    expect(page.status).toBe(200);
    const text = await page.text();
    expect(text).toContain('<div id="app"></div>');
    expect(text).not.toContain("data-refused");

    for (const [address, init] of [
      ["/api/rooms", {}],
      ["/api/setup", {}],
      ["/api/owner/media-check", { method: "POST" }],
      ["/assets/not-a-built-file.js", {}],
      ["/", { method: "POST" }],
      ["/setup", { method: "POST" }],
    ] as const) {
      expect((await instance.fetch(address, init)).status, address).toBe(404);
    }
    expect((await instance.openSocket("/api/socket/a-room")).socket).toBeNull();
  });

  it("is gone once there is an owner: the setup page is refused as any other address is", async () => {
    const instance = await startInstance();
    await setUpOwner(instance.browser());
    const refused = await answer(await instance.fetch("/api/rooms"));

    for (const address of ["/", "/setup", "/r/a-room", "/invite/not-a-real-invite"]) {
      expect(await answer(await instance.fetch(address)), address).toEqual(refused);
    }
  });
});

describe("the setup secret", () => {
  it("on first use makes this browser the owner's device, in the first room", async () => {
    const instance = await startInstance();
    const browser = instance.browser();

    const setup = await useSetupSecret(browser, SETUP_SECRET);

    expect(setup.status).toBe(200);
    const { to } = await setup.json<{ to: string }>();
    expect(to).toMatch(/^\/r\/[a-z0-9]+$/);
    const room = to.slice("/r/".length);
    const opened = await browser.fetch(to);
    expect(opened.status).toBe(200);
    expect(await opened.text()).toContain('<div id="app"></div>');
    expect(await (await browser.fetch(`/api/rooms/${room}`)).json()).toEqual({
      room: { address: room, name: "First room" },
      me: { name: "Owner", owner: true },
    });
    expect(await (await browser.fetch("/api/rooms")).json()).toEqual({
      rooms: [{ address: room, name: "First room" }],
      me: { name: "Owner", owner: true },
    });
  });

  it("on first use gives the owner the display name sent with it, trimmed, with the rules an invite's has", async () => {
    for (const [name, shown] of [
      ["  Nora  ", "Nora"],
      ["🦕".repeat(40), "🦕".repeat(40)],
      // Left out, left empty, or no display name at all.
      [undefined, "Owner"],
      ["", "Owner"],
      ["   ", "Owner"],
      ["x".repeat(41), "Owner"],
      [42, "Owner"],
    ]) {
      const instance = await startInstance();
      const browser = instance.browser();

      expect((await setUpNamed(browser, name)).status).toBe(200);

      expect(await (await browser.fetch("/api/rooms")).json(), String(name)).toMatchObject({ me: { name: shown, owner: true } });
    }
  });

  it("used again never renames the owner, whatever name is sent with it", async () => {
    const instance = await startInstance();
    await setUpNamed(instance.browser(), "Nora");

    for (const name of [undefined, "", "Someone else"]) {
      const back = instance.browser();
      expect((await setUpNamed(back, name)).status).toBe(200);
      expect(await (await back.fetch("/api/me")).json()).toMatchObject({ name: "Nora", owner: true });
    }
  });

  it("used again makes this browser an owner device and forgets every other", async () => {
    const instance = await startInstance();
    const first = instance.browser();
    const to = await setUpOwner(first);
    const copied = instance.browser({ cookies: first.cookies() });
    expect((await copied.fetch(to)).status).toBe(200);

    const second = instance.browser();
    const again = await useSetupSecret(second, SETUP_SECRET);

    expect(again.status).toBe(200);
    expect(await again.json()).toEqual({ to, missing: [] });
    expect((await second.fetch(to)).status).toBe(200);
    expect((await first.fetch(to)).status).toBe(404);
    expect((await copied.fetch("/")).status).toBe(404);
  });

  it("used again ends the owner's unused \"Add a device\" links, and leaves the members' alone", async () => {
    const instance = await startInstance();
    const stolen = instance.browser();
    await setUpOwner(stolen);
    const { browser: bia } = await addMember(instance, stolen, "Bia");
    const { invite: kept } = await (await addDevice(stolen)).json<DeviceInviteAnswer>();
    const { invite: bias } = await (await addDevice(bia)).json<DeviceInviteAnswer>();
    const owner = instance.browser();

    await setUpOwner(owner);

    expect((await pressJoin(stolen, kept.code)).status).toBe(404);
    expect((await stolen.fetch("/api/owner/people")).status).toBe(404);
    const { invite: later } = await (await addDevice(owner)).json<DeviceInviteAnswer>();
    for (const code of [bias.code, later.code]) expect((await pressJoin(instance.browser(), code)).status).toBe(200);
  });

  it("used again cuts off every other owner device: its tabs close, and its shares and watching end", async () => {
    const instance = await startInstance();
    const stolen = instance.browser();
    const room = await setUpOwner(stolen);
    const { browser: bia } = await addMember(instance, stolen, "Bia");
    const { tab: onStolen, state } = await openRoom(stolen, room);
    const { tab: biaTab, state: biaState } = await openRoom(bia, room);
    const ownersWebcam: LiveShare = { member: state.people.you.id, kind: "webcam" };
    const biasWebcam: LiveShare = { member: biaState.people.you.id, kind: "webcam" };
    await until(onStolen, (message) => message.type === "presence");
    await shareWebcam(onStolen);
    await until(biaTab, (message) => message.type === "shares");
    await shareWebcam(biaTab);
    await until(onStolen, (message) => message.type === "shares");
    await connectMedia(biaTab, "receiving");
    await watch(biaTab, ownersWebcam);
    await until(onStolen, (message) => message.type === "watching" && message.change.type === "watchers");
    await connectMedia(onStolen, "receiving");
    await watch(onStolen, biasWebcam);
    await until(biaTab, (message) => message.type === "watching" && message.change.type === "watchers");

    expect((await useSetupSecret(instance.browser(), SETUP_SECRET)).status).toBe(200);

    expect(await onStolen.next()).toEqual({ type: "gone" });
    await onStolen.closed();
    const heard = await until(biaTab, (message) => message.type === "watching" && message.change.type === "watchers");
    expect(heard).toEqual(
      expect.arrayContaining([
        { type: "presence", change: { type: "left", member: ownersWebcam.member } },
        { type: "shares", change: { type: "ended", share: ownersWebcam } },
        { type: "watching", change: { type: "unwatched", share: ownersWebcam } },
        { type: "watching", change: { type: "watchers", share: biasWebcam, members: [] } },
      ]),
    );
    // Bia's own webcam is all that is left on the media server.
    expect(instance.media.connections().flat()).toHaveLength(1);
  });

  it("is taken only from the setup page's own request, never from an address", async () => {
    const instance = await startInstance();
    await setUpOwner(instance.browser());
    const refused = await answer(await instance.fetch("/a-refused-address"));

    const browser = instance.browser();
    const tries = [
      browser.fetch(`/setup?secret=${SETUP_SECRET}`),
      browser.fetch(`/setup/${SETUP_SECRET}`),
      browser.fetch(`/api/setup?secret=${SETUP_SECRET}`, { method: "POST" }),
      browser.fetch(`/api/setup/${SETUP_SECRET}`, { method: "POST" }),
      browser.fetch("/api/setup", { method: "GET" }),
    ];
    for (const tried of await Promise.all(tries)) expect(await answer(tried)).toEqual(refused);
    expect((await browser.fetch("/")).status).toBe(404);
  });

  it("says that a wrong secret is wrong while there is no owner, and makes nobody the owner", async () => {
    const instance = await startInstance();

    for (const secret of WRONG) {
      const browser = instance.browser();
      const tried = await useSetupSecret(browser, secret);
      expect(tried.status, secret).toBe(200);
      expect(await tried.json(), secret).toEqual({ problem: "wrong" });
      expect(browser.cookies(), secret).toBe("");
    }
    for (const body of ["", "not json", "{}", "null", '{"secret":42}']) {
      const tried = await instance.fetch("/api/setup", { method: "POST", body });
      expect(await tried.json(), body).toEqual({ problem: "wrong" });
    }
    expect((await instance.fetch("/")).headers.get("Location")).toBe("/setup");
  });

  it("refuses a wrong secret, once there is an owner, with the same page as any other refused address", async () => {
    const instance = await startInstance();
    await setUpOwner(instance.browser());
    const refused = await answer(await instance.fetch("/a-refused-address"));

    for (const secret of WRONG) {
      const browser = instance.browser();
      expect(await answer(await useSetupSecret(browser, secret))).toEqual(refused);
      expect((await browser.fetch("/")).status).toBe(404);
    }
    for (const body of ["", "not json", "{}", "null", '{"secret":42}']) {
      const tried = await instance.fetch("/api/setup", { method: "POST", body });
      expect(await answer(tried)).toEqual(refused);
    }
  });

  it.each([
    { setupSecret: undefined, is: "missing" },
    { setupSecret: "", is: "empty" },
    { setupSecret: THIRTY_ONE_CHARACTERS, is: "31 characters long" },
    { setupSecret: `  ${THIRTY_ONE_CHARACTERS}\n`, is: "31 characters long but for the spaces around it" },
  ])("refuses setup entirely when the instance's secret is $is, and says so", async ({ setupSecret }) => {
    const instance = await startInstance({ secrets: { SETUP_SECRET: setupSecret } });

    for (const offered of [setupSecret ?? "", SETUP_SECRET]) {
      const browser = instance.browser();
      expect(await (await useSetupSecret(browser, offered)).json()).toEqual({ problem: "unusable" });
      expect(browser.cookies()).toBe("");
    }
    expect((await instance.fetch("/")).headers.get("Location")).toBe("/setup");
  });

  it("ignores spaces around the secret, offered or deployed", async () => {
    const instance = await startInstance({ secrets: { SETUP_SECRET: ` ${SETUP_SECRET}\n` } });

    for (const offered of [SETUP_SECRET, `\t ${SETUP_SECRET} \n`]) {
      const browser = instance.browser();
      expect(await (await useSetupSecret(browser, offered)).json()).toMatchObject({ to: expect.stringMatching(/^\/r\//) });
      expect(JSON.stringify(instance.logs())).not.toContain(SETUP_SECRET);
    }
  });

  it("allows setup with a secret of exactly 32 characters", async () => {
    const secret = `${THIRTY_ONE_CHARACTERS}f`;
    const instance = await startInstance({ secrets: { SETUP_SECRET: secret } });

    expect((await useSetupSecret(instance.browser(), secret)).status).toBe(200);
  });

  it("names any other secret the deploy left unset, to someone holding the setup secret", async () => {
    const instance = await startInstance({ secrets: { SFU_APP_SECRET: undefined, TURN_KEY_ID: "" } });

    const setup = await useSetupSecret(instance.browser(), SETUP_SECRET);

    expect(await setup.json()).toEqual({
      to: expect.stringMatching(/^\/r\//),
      missing: ["SFU_APP_SECRET", "TURN_KEY_ID"],
    });
  });
});

describe("the media values, checked once a browser is the owner's", () => {
  it("are asked of the media server and the relay once each, and nothing is left behind", async () => {
    const instance = await startInstance();
    const owner = instance.browser();
    await setUpOwner(owner);
    expect(instance.media.calls("connect") + instance.media.calls("relayCredential")).toBe(0);

    const checked = await checkMedia(owner);

    expect(checked.status).toBe(200);
    expect(await checked.json()).toEqual({ missing: [], refused: [] });
    expect(instance.media.calls("connect")).toBe(1);
    // The shortest life Cloudflare gives a relay credential, and it goes to nobody.
    expect(instance.media.credentials().map((credential) => credential.ttlSeconds)).toEqual([60]);

    // Neither the usage count nor the sweep after a restart finds anything of it.
    expect(await (await owner.fetch("/api/owner/usage")).json()).toMatchObject({ used: 0 });
    await instance.restart();
    await owner.fetch("/api/rooms");
    await instance.clock.advance(24 * 60 * 60 * 1000);
    expect(instance.media.calls("tracks") + instance.media.calls("close")).toBe(0);
    expect(instance.media.credentials()).toHaveLength(1);
  });

  // As Cloudflare answers made-up values (docs/research/easier-deploying.md, section 3).
  it.each([
    { operation: "connect", status: 404, refused: ["media server"] },
    { operation: "connect", status: 401, refused: ["media server"] },
    { operation: "connect", status: 403, refused: ["media server"] },
    { operation: "relayCredential", status: 404, refused: ["relay"] },
    { operation: "relayCredential", status: 401, refused: ["relay"] },
  ] as const)("are named when Cloudflare refuses them: $refused with a $status", async ({ operation, status, refused }) => {
    const instance = await startInstance();
    const owner = instance.browser();
    const room = await setUpOwner(owner);
    instance.media.fail(operation, { status });

    expect(await (await checkMedia(owner)).json()).toEqual({ missing: [], refused });
    // The browser is the owner's all the same, and a later check asks again.
    expect((await owner.fetch(room)).status).toBe(200);
    expect(await (await checkMedia(owner)).json()).toEqual({ missing: [], refused: [] });
  });

  it("are not called wrong for a timeout, or a failure on Cloudflare's side", async () => {
    const instance = await startInstance();
    const owner = instance.browser();
    await setUpOwner(owner);

    for (const status of [undefined, 408, 429, 500, 503]) {
      instance.media.fail("connect", { status });
      instance.media.fail("relayCredential", { status });
      expect(await (await checkMedia(owner)).json(), String(status)).toEqual({ missing: [], refused: [] });
    }
  });

  it("are not asked about where one is missing, which is named instead", async () => {
    const instance = await startInstance({ secrets: { SFU_APP_SECRET: undefined, TURN_KEY_ID: " " } });
    const owner = instance.browser();
    await setUpOwner(owner);

    expect(await (await checkMedia(owner)).json()).toEqual({ missing: ["SFU_APP_SECRET", "TURN_KEY_ID"], refused: [] });
    expect(instance.media.calls("connect") + instance.media.calls("relayCredential")).toBe(0);
  });

  it("are checked for the owner alone", async () => {
    const instance = await startInstance();
    const owner = instance.browser();
    await setUpOwner(owner);
    const { browser: bia } = await addMember(instance, owner, "Bia");

    for (const other of [bia, instance.browser()]) {
      const refused = await answer(await other.fetch("/api/no-such-address"));
      expect(await answer(await checkMedia(other))).toEqual(refused);
    }
    expect((await owner.fetch("/api/owner/media-check")).status).toBe(404);
    expect(instance.media.calls("connect") + instance.media.calls("relayCredential")).toBe(0);
  });
});
