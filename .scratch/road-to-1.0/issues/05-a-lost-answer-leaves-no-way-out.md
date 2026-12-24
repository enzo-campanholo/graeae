# 05: An answer lost as the network drops leaves only a reload

Type: task
Status: ready-for-agent
Blocked by: none

Findings 1, 3 and 4 of [What can still break](../../../docs/research/what-can-still-break.md), which
has the scenes, the causes with their lines, the smallest changes and the failing tests. None of
those changes has been tried: where the code says otherwise, follow the code and write it down.

**Decided by the orchestrator, the owner's to overturn:**

- All four parts of finding 1 are built, not the first two alone: each is a state nothing gets out of.
- Finding 4 comes along, though its verdict was "after": it is small and in the same function.
- **No migration.** `feat/dino-leaderboard` brings the next one, and a note that an offer is out is
  state of the moment. Keep it as `UNANSWERED_KEY` is kept, or show here why that cannot work.

## Done when

- [ ] 1a: a page that asks for a connection whose old one carries nothing gets a new one. Where the old
      one carries something, the page is told, and says "Try again" rather than "Starting…".
- [ ] 1b: a share the instance holds for this tab and the page does not know of is stopped when the page
      comes back, and its sharer can share again.
- [ ] 1c and 1d: a watch on a connection still waiting for an answer is refused as `blocked`, and the
      replacement ticket 68 built follows. A picture whose answer was never confirmed does not stay black.
- [ ] A healthy connection is never replaced by mistake: a slow answer, two watches started together, a
      watch during a replacement (v1-build 62, 64, 66, 67, 68). A test for each that has none.
- [ ] 3: the tab shares again once a failed close has gone through.
- [ ] 4: a due retry whose record is being closed is put off, and does not run the alarm again at once.
- [ ] The findings' tests are in the suite, in the files they belong to, and pass; each was seen to fail
      without the fix (`scripts/without-fix.sh`).
- [ ] What the fix leaves unused is gone. `pnpm test`, `pnpm typecheck` and `pnpm lint` pass.
- [ ] `CHANGELOG.md` says it in a member's words, under the next release.
