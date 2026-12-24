# 14: The owner has a name from the start, and can see which release runs

Type: task
Status: ready-for-agent
Blocked by: 06

Findings 2, 3 and 5 of [The first impression](../../../docs/research/the-first-impression.md): friends meet
"Owner" in "First room", and nothing says which release an instance runs.

**Decided by the orchestrator, the owner's to overturn:**

- No call to GitHub, from the instance or from a browser: today neither calls anyone but Cloudflare, and
  ending that is the owner's decision. The finding has the design if they want it.
- The setup form asks for a display name and not for a room's name. One field is what every invite has.

## Done when

- [x] `/setup` has a "Display name" field under the secret, with the rules an invite's name has. Left empty, or
      with setup by `/setup#<secret>`, the name is "Owner" as today. Setup used again to get back in never
      renames the owner, and does not ask.
- [x] The foot of the owner page's navigation has the release (`v0.1.3`), quiet, linked to the repository's
      releases in a new tab without a referrer. The address is one constant. It has a place on a phone too.
- [x] The setup page's words match the dashboard's: "Rotate", not "change" (`whereToFix`, `secretUnusable`).
- [ ] A test or journey for each, seen to fail without the change. `pnpm test`, `pnpm typecheck` and `pnpm lint`
      pass, and the surfaces that changed are captured and looked at in both themes and both sizes.
- [x] `DESIGN.md` is true, both catalogs have the words, and `CHANGELOG.md` has a line for each.
- [x] `.scratch/agent-environment/issues/03-serve-the-build-stamp.md` says what the line now covers.

## Comments

**24 December 2026, the build.**

What changed:

- The setup form has "Display name" under the secret, with the line "The name everyone in your rooms sees.
  Left empty, it's "Owner"." `POST /api/setup` takes `name` beside `secret`, and only as the owner is made.
- The foot of the owner page's navigation has the build's stamp, linked to the releases. The address and the
  stamp are in `src/app/lib/release.ts`.
- The setup page says "press Rotate", in both languages.
- On a window too short for it, the owner page's navigation now scrolls on its own. On a phone held sideways its
  foot was cut off with no way to reach it, the usage meter's figures included, before this ticket too.

Decided:

- A name the form cannot send (over 40 characters, or not text) makes an "Owner" rather than failing the setup:
  whoever holds the secret should get in, and the You page changes the name.
- The stamp shows as it is, so a build between releases reads `v0.1.3-32-gaaa1d38e`. A build made outside a git
  checkout has none, and shows no line.
- Where a secret is not there at all there is nothing to rotate, so the words are "press Rotate (or add it)".

Checked: two tests in `test/setup.test.ts`, one in `test/i18n.test.ts`, the last journey of
`first-setup.spec.ts`, and `test/browser/release.spec.ts` on a desktop and on a phone both ways up, with
GitHub's part played by the test. All were seen to fail without the change. Captures looked at: `setup--*`, `owner--foot*`, `owner--phone*`.

For ticket 15, the guides must now say:

- step "Set it up": the form asks for a display name too, and `/setup#<secret>` does not;
- rename "First room" under Rooms before inviting anyone (the finding's sentence, now for the room alone);
- where to read the release (the foot of the owner page's navigation), and Watch › Custom › Releases on GitHub;
- INSTALL's list of what a wrong media secret shows, if it quotes the setup page's words.

For the orchestrator: the spec's line on setup (`.scratch/v1-build/spec.md`, "The setup secret") says it "asks for the
setup secret in one field". There are two fields now. I left the spec alone.

The full `pnpm test` is told in [ticket 06](06-what-a-stranger-or-a-forgotten-device-can-do.md): one journey of
ticket 05's fails, as it did before this ticket.
