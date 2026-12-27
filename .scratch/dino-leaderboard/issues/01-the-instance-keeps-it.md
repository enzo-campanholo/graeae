# 01: The instance keeps the leaderboard and tells the room

Type: task
Status: resolved
Blocked by: none

Branch: `feat/dino-leaderboard-instance`. Read `../spec.md` first.

The leaderboard as a new area of the signaling connection, stored by the instance and held by the
room client. Nothing on screen: ticket 03 draws it.

## Shape

Follow the areas that exist (`src/shared/socket/usage.ts` and `people.ts` are the nearest).

- `src/shared/socket/leaderboard.ts`: `LeaderboardState` holds one entry per member who has a best
  here (`member`, `score`, and what a tie needs), highest first; a change for one member's new
  best; a request that says a run ended with a score. One pure function gives the order, used by both sides. Wire it into `RoomView`, `applyMessage` and `requests.ts`.
- The score is the points the game shows (`getActualDistance`), not its raw distance.
- Migration `0011-…sql`: one row per member and room. Mind the rows written (ADR 0004): indexes
  count too.
- `src/instance/leaderboard.ts` owns the table. `instance.ts` only wires it.
- The state holds only members with access. Access given back must bring the line back for tabs
  already open: a tab that opened meanwhile has never heard that score. Removing a member
  deletes theirs.
- The room client (`src/app/lib/room-client.svelte.ts`) gets a way to report a finished run, which
  sends it only when it beats the member's own entry, and holds a run ended while the connection was lost until
  the next full state, sending it then if it still beats that entry.
- One log event for a new best, through `src/shared/log.ts`, and its line in `docs/logs.md` if
  that lists events.
- `GLOSSARY.md` gains **Leaderboard**, in the file's form.

## Done when

- [x] Seam 1 tests, written first (`/mattpocock-skills:tdd`), through sockets and HTTP only: a first
      score; a better one; a lower and an equal one, which change nothing and send nothing; a tie's
      order; two rooms apart; two tabs of one member; every tab in the room hears it; bad
      scores (negative, fractional, text, too large) are ignored; a rename; access taken and given
      back; a removed member; a restart keeps it.
- [x] The migration is tested on an instance that already holds earlier data, as `CLAUDE.md` says.
- [x] A test holds the rows: one write for a new best, none for a run that is not one.
- [x] The held run is tested at whatever seam the repo tests the room client.
- [ ] `pnpm typecheck`, `pnpm lint` and `pnpm test` pass, with counts. (All but one media timing test: see the handoff.)

## Comments

### Handoff, 80b40bd2

Written by the orchestrator: a rate limit stopped the agent that built this after its commit, before its
last test run and its report. The orchestrator read the code and ran the checks.

- **What changed:** the leaderboard is an area of the signaling connection
  (`src/shared/socket/leaderboard.ts`), stored by `src/instance/leaderboard.ts` in the table of
  migration 0011. `GLOSSARY.md` has **Leaderboard**.
- **For ticket 03:** `RoomClient.runEnded(score)` takes the points the game showed and returns whether it is
  the member's new best here, as far as the tab knows. `view.leaderboard.entries` is the list in
  order: `{ member, score, reachedAt }`, names in `view.people.members`. `__room` on the window is
  the room client in the fake-media build; the journey in `test/browser/leaderboard.spec.ts` uses
  it only because the game does not report its runs yet.
- **Decided here:** a run sent on a socket that turns out to be dead is sent again when the room's
  state comes without it. A score of 0 is allowed, and the most is 999,999, the most the game shows.
- **Checked:** typecheck and lint pass. Vitest 644 of 644. Browser, loopback and deploy 175 of 176.
- **The one failure is not this ticket's code** [inferred]: `test/loopback/loopback.spec.ts:139`, the sound's
  delay at 403 ms where the limit is 400. Nothing under `src/app/lib/media` or `test/loopback`
  changed here, and `.scratch/ui-skills/issues/05-accessibility.md` has the same line failing at 404
  before this feature. Alone, five times over, it failed once (409). Its cause is still not known.
  The same five on `main` are run under ticket 04, which also runs every test again.
