# 06: A forgotten device's link, and a stranger's large request

Type: task
Status: ready-for-agent
Blocked by: 05

Findings 2 and 5 of [What can still break](../../../docs/research/what-can-still-break.md), which has
the scenes, the causes with their lines, and the failing tests for finding 2.

**Decided by the orchestrator, the owner's to overturn:**

- Forgetting any device ends all of that member's unused "Add a device" links, since a link does not
  record which device made it. At worst they press "Add a device" again.
- Finding 5 comes along, though its verdict was "after": one small helper removes a way for a stranger
  to reset the room in the middle of an evening.

## Done when

- [x] A member's unused "Add a device" links end when one of their devices is forgotten, by them or by
      the owner, when they are let back in, and, for the owner, when the setup secret is used. A link
      made afterwards works.
- [x] A request body over a small limit is refused before it is read whole, on every route that reads
      one, with or without a `Content-Length`. The limit clears the largest body the app itself sends,
      the log lines included, with room to spare.
- [ ] Tests for both, seen to fail without the fix. `pnpm test`, `pnpm typecheck`, `pnpm lint` pass.
- [x] `CHANGELOG.md` has a line for each, and INSTALL's "Getting back in as the owner" is still true.

## Comments

**24 December 2026, the build.**

What changed:

- Forgetting a device, by its member or by the owner, deletes that member's unused "Add a device" links. So
  do the press of a "Let back in" invite, for that member, and the setup secret, for the owner
  (`endDeviceInvites` in `src/instance/people.ts`). No migration.
- The link shown on the You page leaves it when a device is forgotten, since it no longer works
  (`devicesAre` in `You.svelte`).
- Every body is read through `src/instance/body.ts`: 16 KB on the seven routes that take JSON, and the 1 MB
  a batch of log lines already had. It goes by `Content-Length` first, then by what has arrived.

Decided:

- A body over the limit is answered as one that is not JSON was: refused, or, at setup with no owner yet,
  "wrong secret".
- A batch of log lines over 1 MB is still answered 204, now unread, with the `tab.batch` line. A refusal
  would make the page keep it and send it again.
- A browser that swaps its own old device for a new one, by pressing an invite, does not end that member's
  links. Nobody forgot a device there, and the ticket does not name it.

Checked: `test/bodies.test.ts`, and one test each in `you`, `people` (two) and `setup`, all seen to fail without
the change but for the two that hold the limits' lower side; the journey in `you.spec.ts`, RED through
`scripts/without-fix.sh`. By hand, on the local build over HTTP: 60 MB sent to `/api/setup` with a length and
without was answered in about 20 ms, before it had all been sent, and the instance carried on. **[measured]**

The first full run failed two of `test/migrations.test.ts`: a first setup looked for links to end, on a schema
from before links. A real instance migrates before it answers anything, so it could not happen there, but an
owner made just now has nothing to forget, and it no longer looks.

Left: Cloudflare's own handling of a large body in front of the instance is not tried, as nothing was
deployed. workerd prints one "Can't read from request stream after response has been sent" in a green run
of `bodies.test.ts`: it is the sender's side of a body refused early. INSTALL's "Getting back in as the
owner" is true as it stands, and more so than before.

**The full run, on `3332b189`.** 652 Vitest tests passed. Of the Playwright tests, 175 passed and 1 failed, which
kept 12 from running; those 12 passed on their own afterwards. Typecheck and lint pass. The one that fails is
ticket 05's, `dropped.spec.ts:402` ("a share whose connection's answer was lost with the network starts at the
second press"). It failed 3 times of 3 on its own, and 3 of 3 on `8a5fb80d`, before these tickets. **[measured]** In
the full run's trace its second press came 118 ms before the page's socket was back, so nothing was sent and the
page said "Try again" once more. The criterion that asks for a green `pnpm test` stays open for that alone.
