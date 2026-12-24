# 01: The instance keeps the leaderboard and tells the room

Type: task
Status: ready-for-agent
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

- [ ] Seam 1 tests, written first (`/mattpocock-skills:tdd`), through sockets and HTTP only: a first
      score; a better one; a lower and an equal one, which change nothing and send nothing; a tie's
      order; two rooms apart; two tabs of one member; every tab in the room hears it; bad
      scores (negative, fractional, text, too large) are ignored; a rename; access taken and given
      back; a removed member; a restart keeps it.
- [ ] The migration is tested on an instance that already holds earlier data, as `CLAUDE.md` says.
- [ ] A test holds the rows: one write for a new best, none for a run that is not one.
- [ ] The held run is tested at whatever seam the repo tests the room client.
- [ ] `pnpm typecheck`, `pnpm lint` and `pnpm test` pass, with counts.
