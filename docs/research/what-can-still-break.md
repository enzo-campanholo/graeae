# What can still break

Researched 2026-12-24, against graeae's own code and tests at `6d0d8192` on `feat/road-to-1.0`, on the
fakes. Nothing ran on Cloudflare. [Ticket](../../.scratch/road-to-1.0/issues/03-what-can-still-break.md).

## Summary

Three defects are worth fixing before 1.0, all small. The other two can wait.

| # | Defect | How known | Size | Verdict |
| --- | --- | --- | --- | --- |
| 1 | An answer lost as the network drops leaves the tab unable to share or watch, or leaves a share live with nothing sent. Only a reload gets out. | Failing tests; two also in Chromium | M (four S parts) | **before 1.0** |
| 2 | An "Add a device" link outlives forgetting the device that made it, "Let back in" and the setup secret, for up to 10 minutes | Failing tests | S | **before 1.0** |
| 3 | A sending connection whose close failed once stays on record, and the tab can never share again without a reload | Failing test | S, with 1a | **before 1.0** |
| 4 | A retry that falls due while the same track is being closed runs the alarm in a tight loop until that close returns | Failing test | S | after |
| 5 | A stranger's request body is read whole into the Durable Object | Read in the code | S | after |

| `needs-triage` ticket | Verdict |
| --- | --- |
| [01, split `shares.ts`](../../.scratch/agent-environment/issues/01-split-shares-ts.md) | after |
| [02, design tokens agree](../../.scratch/agent-environment/issues/02-design-token-drift-check.md) | not |
| [03, serve the build stamp](../../.scratch/agent-environment/issues/03-serve-the-build-stamp.md) | after |
| [04, unique journey names](../../.scratch/agent-environment/issues/04-journey-member-names.md) | after |

The tests are [at the end](#the-tests). Each fails at `6d0d8192`, and none is in the suite. No fix below
has been tried: each is **[inferred]** from the code. How often each defect happens is **[inferred]** too.

## 1. An answer lost as the network drops

**The scene.** A member's Wi-Fi drops, or their machine stalls for a few seconds, in the second or so
after they press Share or Watch. The page gives the socket up after 4 seconds without a heartbeat's
answer and opens another as the same tab. The instance still held the old socket as open, so what it
sent there is gone. Ticket 22 measured that a real drop leaves the instance's end open. It covered the
answer to `connect`, but only for a socket the instance already knows is closed. Rare: the drop has to
land in that second. But it is an ordinary drop, and nothing on the page says a reload is the way out.

What happens depends on which answer was lost:

- **1a. `connected`.** The first press says "Your webcam share didn't start. Try again." The second says
  "Starting…" for as long as the page is open: the instance has the connection on record and answers a
  second `connect` with nothing. Watching fails the same way. **[measured]**, Seam 1 and Chromium.
  Cause: `connect` makes a new connection only when `unanswered` noted the old one
  (`src/instance/shares.ts:408`), and it is noted only when `isOpen` is false
  (`src/instance/instance.ts:556`). The page waits without a limit
  (`src/app/lib/room-client.svelte.ts:1092`). **[source]**
- **1b. `published`.** The page says the share didn't start and stops the camera, but the share is live
  for everyone else, who can watch it and get no picture. If its sharer presses Share again, graeae says
  the webcam is "live from another tab or device". "Share from here" is then refused, because that other
  tab is this one (`src/instance/shares.ts:713`). **[measured]**, Chromium. Cause: `rejoined` looks at the
  shares the page has, never at one in the instance's `media.sending` that it lacks
  (`src/app/lib/room-client.svelte.ts:720`). **[source]**
- **1c. `pulled`, or the page's answer to it.** The media server goes on waiting for an answer that never
  comes and refuses every pull on that connection (406, `docs/media-server.md`). The page asks again
  and is refused, without the `blocked` that would have it replace the connection (ticket 68). It stays
  so until the tab stops everything else it watches. A tab watching only that share recovers by itself.
  A lost `pulled` is **[measured]** at Seam 1. A lost answer is **[inferred]**: the page then has a
  picture, so it does not ask again, and the tile should stay black until its watcher stops and watches
  again, which then fails as above.
- **1d. The media server fails the answer** (an error, or its 10-second limit), with no network drop.
  The same block, by another way in: 3 of 3 later watches were refused. **[measured]**, Seam 1. Cause:
  `media.answer` logs the failure and tells the tab `answered` (`src/instance/instance.ts:481`). **[source]**

**Smallest change.** All in the instance, except 1b.

- 1a: a page asks for a connection only when it has none. So let `connect` forget an existing connection
  that carries nothing and is not in flight, and make a new one, whether or not it was noted. The
  `unanswered` list then has no use and can go. Where the old one still carries something, answer
  `unavailable` ("failed") instead of nothing, so the page says "Try again" rather than "Starting…".
- 1b: in `rejoined`, send `stop` for each kind in `media.sending` that the page has no share of.
- 1c and 1d: note on the receiving connection that an offer is out when `pulled` is sent, and clear it
  when an answer goes through. A `watch` or a replacement step that finds the note takes the path ticket
  68 built: `pull-refused` with `blocked`. For the black tile, `rejoined` must also stop and watch
  again a share whose answer it never heard confirmed.

**Files.** `src/instance/shares.ts`, `src/instance/instance.ts`, `src/app/lib/room-client.svelte.ts`, the
comment on `connect` in `src/shared/socket/media.ts`; `test/dropped.test.ts`, `test/blocked.test.ts`,
`test/browser/dropped.spec.ts`. The note may need a column, and so a migration, or a key as `UNANSWERED_KEY` is.

**Size** S for each part, M in all. **Risk:** low for 1a and 1b. Medium for 1c and 1d, which touch the replacement
steps: a note left behind would replace a healthy connection, which costs the watcher a short gap and no
more. **Verdict: before 1.0.** It is a state nothing gets out of. If time is short, do 1a and 1b first.

## 2. "Add a device" links outlive what should end them

**The scene.** A member loses a laptop, or signed in on a machine that is not theirs, and the owner or
the member forgets that device. Whoever has that browser pressed "Add a device" on the You page
beforehand and kept the link. For the rest of its 10 minutes the link signs them back in as that
member. It also survives "Let back in", and the setup secret, which `/setup` says signs the owner
out everywhere else: with the owner's browser, the link gives back the whole owner page. **[measured]**, Seam 1.

It takes someone acting on purpose, within 10 minutes, so it is rare. But forgetting a device, and the
setup secret after it, are what the product offers for this situation, and they don't hold.

**Cause.** Removing a member deletes their invites; `forgetDevice` (`src/instance/people.ts:489`) and
`newDevice` with `forgetOthers` (`:515`) delete only devices. **[source]** No ticket or spec line settles it.

**Smallest change.** Delete the member's pending `kind = 'device'` invites in both places. An invite does
not record which device made it, so forgetting any device ends all of that member's links: at worst they
press "Add a device" again. No migration. **Files:** `src/instance/people.ts`; the tests go beside the
others on devices and setup. **Size** S. **Risk:** low.
**Verdict: before 1.0.** It is a hole in who may do what, and it reaches the owner's account.

## 3. A sending connection stuck after a failed close

**The scene.** A member on the relay has their connection restarted after 11 hours, or the browser gave
the connection up. The restart fails and the page lets go of the connection (`reconnect`). The media server
fails that one close. The retry closes the track a second later, but the connection stays on record,
so the next `connect` gets no answer **[measured]**, Seam 1. The shares the page then starts again should
say "Starting…" until a reload **[inferred]**. It needs a failed restart and a failed close together, which is one
bad minute at Cloudflare. Rare.

**Cause.** `retry` forgets an emptied connection only when its tab is gone (`src/instance/shares.ts:1506`).
The comment in `reconnectMedia` (`src/instance/instance.ts:715`) knows of the silence. **[source]** A share whose
sending connection falters for 30 seconds and whose close fails goes the same way. **[inferred]**

**Smallest change.** 1a's: an empty connection is forgotten when the tab asks again. While the close still
fails, `unavailable` lets the page say so. **Files:** as 1a. **Size** S, nothing beyond 1a but its test.
**Verdict: before 1.0**, with 1.

## 4. A retry that spins the alarm

**The scene.** Cloudflare's media server is failing. A member's stop fails, so its retry is due in a
second. They close the tab, which starts another close of the same share, and that one hangs. The retry
falls due, finds the share being closed, and does nothing: it is neither confirmed nor put off. The
alarm is set for a moment already past and runs again at once. **[measured]**, Seam 1: 50 runs, the test's bound.

It ends when the hanging close returns, within its 10-second limit, and nobody sees anything. Each run
sets the alarm, which writes a row of the 100,000 a day (ADR 0004). How fast Cloudflare runs an overdue
alarm is **[unverified]**; at 100 a second it is about 1,000 rows each time.

**Smallest change.** In `retry` (`src/instance/shares.ts:1471`), put off a due retry whose record is in
`closingShares` or `closingWatches`. **Files:** `src/instance/shares.ts`, `src/instance/retries.ts`,
their test. **Size** S. **Risk:** low. **Verdict: after.** It ends by itself and costs members nothing.

## 5. A stranger's body is read whole

`POST /api/setup` takes a request from anyone and reads its JSON before checking the secret
(`src/instance/instance.ts:1102`). The room's Durable Object has 128 MB, and Cloudflare lets a free-plan
request carry up to 100 MB **[unverified]**. One such request might reset the object, which would drop every
socket in the room; members come back by themselves. **[inferred]** On the fakes a 20 MB body was read
and answered; nothing local enforces the memory limit, so I could not show the reset.

**Smallest change.** Refuse a body over a few KB before reading it, by `Content-Length` and by stopping
the read, in one helper for every route. **Files:** `src/instance/instance.ts` and one test. **Size** S.
**Risk:** low. **Verdict: after.** It takes a stranger set on harm, who can do worse for less: 100,000 plain
requests use up the free plan's day, and nothing in graeae can prevent that.

## The `needs-triage` tickets

- **01, split `shares.ts`: after.** It is 89,939 bytes and it slows whoever changes it, but no member
  gains anything. Findings 1, 3 and 4 all change this file, so a split now would collide with them. Do
  it when those are in.
- **02, a check that the tokens agree: not.** One of its three sources, `.impeccable/design.json`, was
  deleted in `c6f450b4`. The other two agree today: of 42 colours in `DESIGN.md`, 39 match `app.css`
  to the digit, and the 3 left are aliases there (`var(--eye)`, `var(--faint)`), which need reading, not
  matching. **[measured]** Close it.
- **03, serve the build stamp: after.** `--wait` already tells releases apart by the entry script, and the
  build is in the logs, on `instance.start` and `page.open`. **[source]** What is missing is a deployer
  being able to say which version they run. A line on the owner page would answer that better than a
  header, so rewrite the ticket that way first. S.
- **04, unique journey names: after.** The rule is already broken twice: Rui is in `budget.spec.ts` and
  `stage.spec.ts`, Xavi in `blocked.spec.ts` and `phone.spec.ts`, and two of those files say the name is
  theirs alone. **[source]** I know of no failure from it. A check that greps the names is S and helps
  only whoever writes journeys.

## Looked at and found sound

Read in the code, not tested again. **[source]**

- **Who may do what.** Every route and every socket request checks the device again. Owner routes refuse
  members. Invites are used once, expire, and are not used up by a preview. The cookie is `__Host-` and
  `SameSite=Lax`, which stops other sites acting as a member. The setup secret needs 32 characters and is
  compared in constant time.
- **Removal in the middle of something.** A member removed while a share, watch, connection or
  replacement is being made is checked again when the media server answers, and what was made is closed.
- **Races.** A hand-over against a replacement, a stop or the budget running out; a restart of the
  instance in the middle of a call; two tabs opened from one.
- **An evening of hours.** Timers, workers, listeners and statistics are released with what they serve;
  the log buffer holds 2,000 lines; captures end when the browser ends them.
- **The free plan.** The alarm does not chase heartbeats (ADR 0004), apart from finding 4. Usage counts a
  replaced connection once.
- **A new release under an open page.** The app loads no code later by `import()`, so an old page never
  asks for a file that is gone.

Known and left: ticket 64's "Left open", a replacement cut by a lost socket and then failing. It needs
two failures in a row, and this research adds nothing to it.

## The tests

Seam 1, run as `test/what-can-still-break.test.ts` with `pnpm exec vitest run`: 8 of 8 fail at `6d0d8192`.

```ts
import { runDurableObjectAlarm, runInDurableObject } from "cloudflare:test";
import { env } from "cloudflare:workers";
import { expect, it, vi } from "vitest";
import { INSTANCE_NAME } from "../src/instance/instance.ts";
import type { CreateInviteAnswer, DeviceInviteAnswer, MeAnswer } from "../src/shared/api.ts";
import type { LiveShare } from "../src/shared/socket/index.ts";
import { startInstance } from "./harness.ts";
import { openRoom, type Tab } from "./sockets.ts";
import * as s from "./steps.ts";

/** Reads everything the instance has sent `tab` so far. */
async function settle(tab: Tab) {
  await tab.heartbeat();
  while (tab.queued().length > 0) await tab.next();
}

/** The owner and Bia, each with a tab on the first room. */
async function two() {
  const instance = await startInstance();
  const owner = instance.browser();
  const room = await s.setUpOwner(owner);
  const { browser: bia } = await s.addMember(instance, owner, "Bia");
  const { tab: ownerTab } = await openRoom(owner, room);
  const { tab: biaTab, state } = await openRoom(bia, room);
  await settle(ownerTab);
  const webcam: LiveShare = { member: state.people.you.id, kind: "webcam" };
  const screen: LiveShare = { member: state.people.you.id, kind: "screen" };
  return { instance, owner, bia, room, ownerTab, biaTab, webcam, screen };
}

/** Bia shares both kinds, and the owner watches her screen. */
async function watchingOne() {
  const all = await two();
  all.instance.media.oneOfferAtATime();
  await s.shareWebcam(all.biaTab);
  s.startScreen(all.biaTab, { audio: null, video: "2" });
  await settle(all.biaTab);
  await settle(all.ownerTab);
  await s.connectMedia(all.ownerTab, "receiving");
  await s.watch(all.ownerTab, all.screen);
  return all;
}

it("1a: a tab whose `connected` was lost in a dead socket gets a connection when it asks again", async () => {
  const { bia, room, biaTab } = await two();
  await s.connectMedia(biaTab, "sending"); // the page never saw this answer
  const { tab: again } = await openRoom(bia, room, { tab: biaTab.id });
  await s.connectMedia(again, "sending"); // fails: no message within 2000ms
});

it("1c: a watch after a `pulled` lost in a dead socket is refused as blocked, so the tab replaces its connection", async () => {
  const { owner, room, ownerTab, webcam } = await watchingOne();
  s.startWatching(ownerTab, webcam);
  await settle(ownerTab); // the page never saw this offer
  const { tab: again } = await openRoom(owner, room, { tab: ownerTab.id });
  s.stopWatching(again, webcam); // what `rejoined` sends for a watch with no picture
  await settle(again);
  s.startWatching(again, webcam);
  expect(await again.next()).toMatchObject({ change: { type: "pull-refused", blocked: true } }); // fails: not blocked
});

it("1d: a watch after an answer the media server failed is refused as blocked", async () => {
  const { instance, ownerTab, webcam } = await watchingOne();
  instance.media.fail("renegotiate");
  await s.watch(ownerTab, webcam);
  s.stopWatching(ownerTab, webcam);
  await settle(ownerTab);
  for (let press = 0; press < 3; press++) {
    s.startWatching(ownerTab, webcam);
    expect.soft(await ownerTab.next()).toMatchObject({ change: { type: "pull-refused", blocked: true } }); // fails, 3 of 3
  }
});

it("2: a device invite dies with the device it was made on, when that device is forgotten", async () => {
  const { owner, bia, webcam } = await two();
  const { invite } = await (await s.addDevice(bia)).json<DeviceInviteAnswer>();
  const { devices } = await (await bia.fetch("/api/me")).json<MeAnswer>();
  await owner.fetch(`/api/owner/people/${webcam.member}/devices/${devices[0]!.id}`, { method: "DELETE" });
  expect((await bia.fetch("/api/me")).status).toBe(404);
  expect((await s.pressJoin(bia, invite.code)).status).toBe(404); // fails: 200
});

it("2: a device invite dies when the member is let back in", async () => {
  const { instance, owner, bia, webcam } = await two();
  const { invite } = await (await s.addDevice(bia)).json<DeviceInviteAnswer>();
  const back = await (
    await owner.fetch(`/api/owner/people/${webcam.member}/invite`, { method: "POST" })
  ).json<CreateInviteAnswer>();
  expect((await s.pressJoin(instance.browser(), back.invite.code)).status).toBe(200);
  expect((await bia.fetch("/api/me")).status).toBe(404);
  expect((await s.pressJoin(bia, invite.code)).status).toBe(404); // fails: 200
});

it("2: the owner's device invite dies when the setup secret is used", async () => {
  const { instance, owner } = await two();
  const { invite } = await (await s.addDevice(owner)).json<DeviceInviteAnswer>();
  expect((await s.useSetupSecret(instance.browser())).status).toBe(200);
  expect((await owner.fetch("/api/owner/people")).status).toBe(404);
  expect.soft((await s.pressJoin(owner, invite.code)).status).toBe(404); // fails: 200
  expect.soft((await owner.fetch("/api/owner/people")).status).toBe(404); // fails: 200
});

it("3: a tab makes a sending connection again once a close that failed has gone through", async () => {
  const { instance, biaTab } = await two();
  await s.shareWebcam(biaTab);
  instance.media.fail("close");
  biaTab.send({ type: "media", request: { type: "reconnect" } });
  await settle(biaTab);
  await instance.clock.advance(1500); // the retry closes the track
  await settle(biaTab);
  expect(instance.media.connections().flat()).toEqual([]);
  await s.connectMedia(biaTab, "sending"); // fails: no message within 2000ms
});

it("4: a due retry whose record is being closed does not run the alarm again and again", async () => {
  const { instance, biaTab } = await two();
  await s.shareWebcam(biaTab);
  instance.media.fail("close");
  s.stopWebcam(biaTab);
  await settle(biaTab);
  const held = instance.media.hold("close");
  await biaTab.close();
  await held.reached;
  vi.setSystemTime(Date.now() + 5_000);
  const stub = env.INSTANCE.getByName(INSTANCE_NAME);
  let runs = 0;
  for (; runs < 50; runs++) {
    const at = await runInDurableObject(stub, (_, state) => state.storage.getAlarm());
    if (at === null || at > Date.now()) break;
    await runDurableObjectAlarm(stub);
  }
  held.release();
  expect(runs).toBeLessThan(5); // fails: 50, the bound above
});
```

Seam 2, run as a spec in `test/browser` with `pnpm exec playwright test --project chromium --no-deps`:
2 of 2 fail. Its `room` cuts the member's network, both ways, just before a named answer arrives.

```ts
import { expect, test, type Browser, type BrowserContext } from "@playwright/test";
import type { CreateInviteAnswer } from "../../src/shared/api.ts";
import { inBar, leave, SETUP_SECRET } from "./app.ts";

const opened: BrowserContext[] = [];
test.afterEach(async () => {
  await leave(opened);
});

/** The owner in the first room and `name` in it too. `name`'s network goes dead just before the instance's next `cutAt` arrives, for `ms`. */
async function room(browser: Browser, baseURL: string | undefined, name: string, ms: number) {
  const ownerContext = await browser.newContext({ baseURL });
  const memberContext = await browser.newContext({ baseURL });
  opened.push(ownerContext, memberContext);
  const owner = await ownerContext.newPage();
  await owner.goto(`/setup#${SETUP_SECRET}`);
  await expect(owner.getByRole("heading", { name: "First room" })).toBeVisible();
  const made = await ownerContext.request.post("/api/owner/invites", { data: { name } });
  const { invite } = (await made.json()) as CreateInviteAnswer;
  const member = await memberContext.newPage();
  const net = { cutAt: null as string | null, online: true, cuts: 0 };
  await member.routeWebSocket(/\/api\/socket/, (socket) => {
    if (!net.online) return;
    const instance = socket.connectToServer();
    let dead = false;
    socket.onMessage((message) => {
      if (!dead) instance.send(message);
    });
    instance.onMessage((message) => {
      const parsed = JSON.parse(String(message)) as { change?: { type: string } };
      if (net.cutAt && parsed.change?.type === net.cutAt) {
        net.cutAt = null;
        net.cuts++;
        net.online = false;
        dead = true;
        setTimeout(() => (net.online = true), ms);
      }
      if (!dead) socket.send(message);
    });
    socket.onClose((code, reason) => {
      if (!dead) void instance.close({ code, reason });
    });
  });
  await member.goto(`/invite/${invite.code}`);
  await member.getByRole("button", { name: `Join as ${name}` }).click();
  await expect(member).toHaveURL(owner.url());
  await expect(owner.getByRole("region", { name: "Here" }).getByRole("button", { name })).toBeVisible();
  return { owner, member, net };
}

test("1b: a share whose `published` was lost does not stay live with nothing sent", async ({ browser, baseURL }) => {
  test.setTimeout(90_000);
  const { owner, member, net } = await room(browser, baseURL, "Zelda", 6_000);
  net.cutAt = "published";
  await inBar(member).getByRole("button", { name: "Share webcam" }).click();
  await expect(member.getByText("Your webcam share didn’t start. Try again.")).toBeVisible({ timeout: 15_000 });
  await member.waitForTimeout(15_000); // the member's page is back on a socket of its own
  // Fails: the owner is still offered a webcam nobody sends.
  await expect.soft(owner.getByRole("button", { name: "Watch Zelda’s webcam" })).toHaveCount(0);
  // And the member cannot share: "live from another tab or device", and taking it over is refused.
  await inBar(member).getByRole("button", { name: "Share webcam" }).click();
  await member.getByRole("button", { name: "Share from here" }).click({ timeout: 5_000 });
  await expect(inBar(member).getByRole("button", { name: "Stop sharing your webcam" })).toBeVisible(); // fails
});

test("1a: a share whose `connected` was lost starts at the second press", async ({ browser, baseURL }) => {
  test.setTimeout(90_000);
  const { member, net } = await room(browser, baseURL, "Zoe", 6_000);
  net.cutAt = "connected";
  await inBar(member).getByRole("button", { name: "Share webcam" }).click();
  await expect(member.getByText("Your webcam share didn’t start. Try again.")).toBeVisible({ timeout: 15_000 });
  await member.waitForTimeout(15_000);
  await inBar(member).getByRole("button", { name: "Share webcam" }).click();
  // Fails: it says "Starting…" for as long as the page is open.
  await expect(inBar(member).getByRole("button", { name: "Stop sharing your webcam" })).toBeVisible({ timeout: 15_000 });
});
```
