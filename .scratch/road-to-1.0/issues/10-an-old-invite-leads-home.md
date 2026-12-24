# 10: An old invite link leads a member home

Type: task
Status: ready-for-agent
Blocked by: none

Finding 5 of [A member's evening](../../../docs/research/a-members-evening.md): a member who opens their used invite reads "Nothing here" with no way on.

## Done when

- [x] "Nothing here" offers every visitor the same quiet link to `/`, except at `/` itself. A member lands
      where `/` takes them. A stranger's page and the answers behind it are the same as for any refused address,
      byte for byte: nothing tells a used invite from a wrong one.
- [ ] A journey or test for each line above, seen to fail without the change. `pnpm test`, `pnpm typecheck` and `pnpm lint` pass, and the surfaces that changed are captured and looked at, dark and light, in both sizes and on the phone.
- [x] `DESIGN.md` says what is now true, both catalogs have the words, and `CHANGELOG.md` has a line in a member's words.

## Comments

**24 December 2026, the build.**

What changed: "Nothing here" ends with "Been here before? Go to graeae" ("Já esteve aqui antes? Ir para o
graeae"), the same for everyone at every address but `/` (`NothingHere.svelte`). The instance is untouched, so
its answers are what they were.

Decided: the link loads `/` afresh rather than moving inside the app. Only the instance knows whether this
browser has a room, and it answers a member with the redirect they always get. Moved inside the app, the page
would have drawn the rooms' placeholders for a stranger before learning of the refusal, which ticket 45 of v1
ruled out.

Checked: `test/browser/nothing-here.spec.ts`. Every refused address says the same words, `/` says them without the
line, a stranger who presses the link sees nothing else on the way, and a member who opens their used invite
lands in their room. All but the one for `/`, whose page did not change, were seen to fail without the change (`scripts/without-fix.sh`). That
the answers match byte for byte is held by `test/nothing-here.test.ts` and `test/invites.test.ts`, as before.
Captures looked at: `nothing-here--*`, with a phone's now among them.

Left: nothing.

The full `pnpm test` is told in [ticket 06](06-what-a-stranger-or-a-forgotten-device-can-do.md): one journey of
ticket 05's fails, as it did before this ticket.
