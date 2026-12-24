# The dino game's leaderboard

Status: ready-for-agent

The owner's request (24 December 2026): a leaderboard of the dinosaur game for each room. The owner
is away while it is built, so everything under "Decided by the orchestrator" is a guess the
owner has not seen, and is theirs to overturn.

## What it is

Each room has one **leaderboard**: the best run of each member with access to the room, highest
first. It shows with the dino game, on the stage, whenever no run is on.

## Decided by the orchestrator

- **One line per member,** their best run in this room, not a list of every run. Equal scores: the
  one reached first is higher.
- **Per room.** A run counts in the room it was played in and in no other.
- **Only runs that end by a crash count,** as with the game's own high score. Closing mid-run
  records nothing.
- **It starts empty.** The high score kept on a device (`graeae:dino`, the game's "HI") stays as it
  is, is not copied in, and resetting it by a click changes nothing on the leaderboard.
- **Live.** A new best reaches every tab in the room at once. It never shows during a run.
- **Kept with the member.** A new display name shows at once. Losing access to the room hides the
  member's line, and access given back brings it back with its score. Removing the member from the
  instance deletes their scores.
- **The score is the player's browser's word.** The instance checks only that it is a whole number
  in range and that the member may be in the room. This is a private group; proving a run is out
  of scope.
- **A run that ends while the connection is lost still counts:** the tab sends it once it has the
  room's state again, for as long as the room is open in it.
- **Few rows written** (ADR 0004): one write for a new best, none for a run that is not one.
- **Colour:** DESIGN.md's three colours keep their one meaning each, so first place has no gold and
  a new best no accent. Greys, tone, weight and place carry it.
- **"Surprise me" stays a surprise:** the empty stage's choices do not mention a leaderboard.

## Out of scope

Boards across rooms, weekly boards, a history of runs, clearing a board, telling members outside
the game that a score was beaten, and anything against cheating beyond the check above.

## Tickets

- 01: the instance keeps the leaderboard and tells the room.
- 02: three prototypes of how it looks; one is picked.
- 03: the leaderboard on the stage.
- 04: review, the test instance, and the handoff to the owner.
- 05: the design review's changes.
- 06: the look the owner chose, in the game's own lettering; it replaces what 03 and 05 built.

## Every agent on this

- Read `CLAUDE.md`, `CODING_STANDARDS.md`, `GLOSSARY.md` and `docs/agents/*.md` first.
- Work in your own worktree and commit on the branch your ticket names. Do not push, merge into
  `main`, deploy, or call Cloudflare. Do not touch `feat/persona4-theme`, `.references/` or other
  worktrees.
- Node runs only as `bash scripts/shell.sh '<command>'`. Never install a new dependency. A new
  worktree may need `pnpm install --frozen-lockfile` once.
- This machine has 7.5 GB of RAM and another agent may be running: start no subagents, run one
  heavy command at a time, and stop every server you start.
- The owner is away. Ask nothing: decide, and write down what you decided and why.
- Report what you saw. A check that failed or was skipped is said as such.
