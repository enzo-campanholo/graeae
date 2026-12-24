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

- [ ] A member's unused "Add a device" links end when one of their devices is forgotten, by them or by
      the owner, when they are let back in, and, for the owner, when the setup secret is used. A link
      made afterwards works.
- [ ] A request body over a small limit is refused before it is read whole, on every route that reads
      one, with or without a `Content-Length`. The limit clears the largest body the app itself sends,
      the log lines included, with room to spare.
- [ ] Tests for both, seen to fail without the fix. `pnpm test`, `pnpm typecheck`, `pnpm lint` pass.
- [ ] `CHANGELOG.md` has a line for each, and INSTALL's "Getting back in as the owner" is still true.
