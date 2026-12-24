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

- [ ] `/setup` has a "Display name" field under the secret, with the rules an invite's name has. Left empty, or
      with setup by `/setup#<secret>`, the name is "Owner" as today. Setup used again to get back in never
      renames the owner, and does not ask.
- [ ] The foot of the owner page's navigation has the release (`v0.1.3`), quiet, linked to the repository's
      releases in a new tab without a referrer. The address is one constant. It has a place on a phone too.
- [ ] The setup page's words match the dashboard's: "Rotate", not "change" (`whereToFix`, `secretUnusable`).
- [ ] A test or journey for each, seen to fail without the change. `pnpm test`, `pnpm typecheck` and `pnpm lint`
      pass, and the surfaces that changed are captured and looked at in both themes and both sizes.
- [ ] `DESIGN.md` is true, both catalogs have the words, and `CHANGELOG.md` has a line for each.
- [ ] `.scratch/agent-environment/issues/03-serve-the-build-stamp.md` says what the line now covers.
